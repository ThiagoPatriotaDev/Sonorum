-- V20. Executar depois da query 14 da V19. Não apaga dados existentes.
begin;
-- A V7 permitia também admin/coordinator. Agora somente o autor na aplicação.
drop policy if exists sonorum_videos_owner_delete on public.sonorum_videos;
create policy sonorum_videos_owner_delete on public.sonorum_videos for delete to authenticated
using (author_id=(select auth.uid()));
-- Defesa adicional contra outras políticas permissivas de DELETE existentes.
drop policy if exists sonorum_videos_delete_guard_v20 on public.sonorum_videos;
create policy sonorum_videos_delete_guard_v20 on public.sonorum_videos as restrictive for delete to authenticated
using (author_id=(select auth.uid()));
revoke delete on public.sonorum_videos from public,anon;

create table if not exists public.sonorum_video_comments (
 id uuid primary key default gen_random_uuid(),
 video_id uuid not null references public.sonorum_videos(id) on delete cascade,
 author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 author_name text not null default 'Estudante Sonorum',
 body text not null check(char_length(btrim(body)) between 1 and 1000),
 created_at timestamptz not null default now()
);
create index if not exists sonorum_video_comments_video_date_v20 on public.sonorum_video_comments(video_id,created_at desc,id desc);
create index if not exists sonorum_video_comments_author_v20 on public.sonorum_video_comments(author_id);
-- O cliente não fornece autor, nome, papel, data ou id. O perfil próprio é legível pela RLS da query 01.
create or replace function private.sonorum_comment_author_v20() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if (select auth.uid()) is null or new.author_id is distinct from (select auth.uid()) then
  raise exception 'Autor inválido' using errcode='42501';
 end if;
 new.author_name := coalesce((select p.display_name from public.profiles p where p.id=new.author_id),'Estudante Sonorum');
 new.body := btrim(new.body);
 return new;
end;
$$;
revoke all on function private.sonorum_comment_author_v20() from public,anon,authenticated;
drop trigger if exists sonorum_comment_author_v20 on public.sonorum_video_comments;
create trigger sonorum_comment_author_v20 before insert on public.sonorum_video_comments
for each row execute function private.sonorum_comment_author_v20();
alter table public.sonorum_video_comments enable row level security;
revoke all on public.sonorum_video_comments from public,anon,authenticated;
grant select,delete on public.sonorum_video_comments to authenticated;
grant insert(video_id,body) on public.sonorum_video_comments to authenticated;
drop policy if exists sonorum_comments_read_v20 on public.sonorum_video_comments;
create policy sonorum_comments_read_v20 on public.sonorum_video_comments for select to authenticated
using (exists(select 1 from public.sonorum_videos v where v.id=video_id));
drop policy if exists sonorum_comments_insert_v20 on public.sonorum_video_comments;
create policy sonorum_comments_insert_v20 on public.sonorum_video_comments for insert to authenticated
with check (author_id=(select auth.uid()) and exists(select 1 from public.sonorum_videos v where v.id=video_id));
drop policy if exists sonorum_comments_delete_v20 on public.sonorum_video_comments;
create policy sonorum_comments_delete_v20 on public.sonorum_video_comments for delete to authenticated
using (author_id=(select auth.uid()));
commit;
