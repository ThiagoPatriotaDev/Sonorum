-- V21: incremental; no data or policies removed. Run after 14/16.
begin;
create index if not exists sonorum_videos_date_v21 on public.sonorum_videos(created_at desc,id desc);
create index if not exists sonorum_videos_instrument_format_date_v21 on public.sonorum_videos(instrument_id,video_format,created_at desc,id desc);
create index if not exists sonorum_video_library_date_v21 on public.sonorum_video_library(user_id,kind,touched_at desc,video_id desc);
create extension if not exists pg_trgm with schema extensions;
set local search_path=public,extensions,pg_catalog;
create index if not exists sonorum_videos_title_trgm_v21 on public.sonorum_videos using gin(title gin_trgm_ops);
commit;
analyze public.sonorum_videos;
analyze public.sonorum_video_library;
