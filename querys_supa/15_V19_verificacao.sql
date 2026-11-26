select to_regclass('public.sonorum_videos') as videos, to_regclass('public.sonorum_video_library') as biblioteca;
select column_name,data_type from information_schema.columns where table_schema='public' and table_name='sonorum_videos' order by ordinal_position;
select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='sonorum-videoaulas';
select schemaname,tablename,policyname,cmd from pg_policies where (schemaname='public' and tablename in ('sonorum_videos','sonorum_video_library')) or (schemaname='storage' and policyname like 'sonorum_video_storage_%') order by schemaname,tablename,policyname;
