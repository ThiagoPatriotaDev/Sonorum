-- V19: executar DEPOIS de 01 e 02. Preserva publicações YouTube existentes.
begin;
alter table public.sonorum_videos alter column youtube_id drop not null;
alter table public.sonorum_videos add column if not exists media_path text;
alter table public.sonorum_videos add column if not exists thumbnail_path text;
alter table public.sonorum_videos add column if not exists duration_seconds integer;
alter table public.sonorum_videos add column if not exists video_format text not null default 'lesson';
alter table public.sonorum_videos add column if not exists allow_download boolean not null default false;
alter table public.sonorum_videos add column if not exists rights_confirmed_at timestamptz;
alter table public.sonorum_videos drop constraint if exists sonorum_video_source_v19;
alter table public.sonorum_videos add constraint sonorum_video_source_v19 check (
 (youtube_id is not null and media_path is null and thumbnail_path is null and video_format='lesson' and duration_seconds is null and not allow_download)
 or (youtube_id is null and media_path is not null and media_path in (author_id::text||'/'||id::text||'/video.mp4',author_id::text||'/'||id::text||'/video.webm')
 and (thumbnail_path is null or thumbnail_path=author_id::text||'/'||id::text||'/cover.jpg')
 and rights_confirmed_at is not null
 and duration_seconds is not null and duration_seconds between 1 and 14400
 and (video_format='lesson' or (video_format='short' and duration_seconds<=180)))
);
create index if not exists sonorum_videos_format_date_v19 on public.sonorum_videos(video_format,created_at desc,id desc);
create index if not exists sonorum_videos_author_date_v19 on public.sonorum_videos(author_id,created_at desc,id desc);
create index if not exists sonorum_videos_instrument_date_v19 on public.sonorum_videos(instrument_id,created_at desc,id desc);
create index if not exists sonorum_videos_media_path_v19 on public.sonorum_videos(media_path) where media_path is not null;
create index if not exists sonorum_videos_thumbnail_path_v19 on public.sonorum_videos(thumbnail_path) where thumbnail_path is not null;
-- Objeto privado: mídia nativa só é consultada por usuários autenticados.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('sonorum-videoaulas','sonorum-videoaulas',false,52428800,array['video/mp4','video/webm','image/jpeg'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
-- Sem concessão de UPDATE: não é possível sobrescrever mídia publicada.
drop policy if exists sonorum_video_storage_insert_v19 on storage.objects;
create policy sonorum_video_storage_insert_v19 on storage.objects for insert to authenticated with check (
 bucket_id='sonorum-videoaulas' and (storage.foldername(name))[1]=(select auth.uid())::text
 and array_length(storage.foldername(name),1)=2 and (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 and storage.filename(name) in ('video.mp4','video.webm','cover.jpg')
);
drop policy if exists sonorum_video_storage_read_v19 on storage.objects;
create policy sonorum_video_storage_read_v19 on storage.objects for select to authenticated using (
 bucket_id='sonorum-videoaulas' and ((storage.foldername(name))[1]=(select auth.uid())::text
 or exists(select 1 from public.sonorum_videos v where v.media_path=storage.objects.name or v.thumbnail_path=storage.objects.name))
);
drop policy if exists sonorum_video_storage_delete_v19 on storage.objects;
create policy sonorum_video_storage_delete_v19 on storage.objects for delete to authenticated using (
 bucket_id='sonorum-videoaulas' and (storage.foldername(name))[1]=(select auth.uid())::text
 and not exists(select 1 from public.sonorum_videos v where v.media_path=storage.objects.name or v.thumbnail_path=storage.objects.name)
);
-- Substitui a política pública anterior; links legados continuam públicos.
drop policy if exists sonorum_videos_public_read on public.sonorum_videos;
create policy sonorum_videos_public_read on public.sonorum_videos for select to anon using(youtube_id is not null);
drop policy if exists sonorum_videos_signed_read_v19 on public.sonorum_videos;
create policy sonorum_videos_signed_read_v19 on public.sonorum_videos for select to authenticated using(true);
drop policy if exists sonorum_videos_owner_insert on public.sonorum_videos;
create policy sonorum_videos_owner_insert on public.sonorum_videos for insert to authenticated with check (
 author_id=(select auth.uid()) and (youtube_id is not null or (
 exists(select 1 from storage.objects o where o.bucket_id='sonorum-videoaulas' and o.name=media_path)
 and (thumbnail_path is null or exists(select 1 from storage.objects o where o.bucket_id='sonorum-videoaulas' and o.name=thumbnail_path))
 ))
);
-- Mantém trigger de autoria da query 02; nunca recebe papel confiável do cliente.
create table if not exists public.sonorum_video_library (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 video_id uuid not null references public.sonorum_videos(id) on delete cascade,
 kind text not null check(kind in ('history','liked','later','download')),
 touched_at timestamptz not null default now(),
 primary key(user_id,video_id,kind)
);
create index if not exists sonorum_video_library_date_v19 on public.sonorum_video_library(user_id,kind,touched_at desc,video_id);
alter table public.sonorum_video_library enable row level security;
revoke all on public.sonorum_video_library from public,anon,authenticated;
grant select,insert,update,delete on public.sonorum_video_library to authenticated;
drop policy if exists sonorum_video_library_owner_v19 on public.sonorum_video_library;
create policy sonorum_video_library_owner_v19 on public.sonorum_video_library for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
commit;
