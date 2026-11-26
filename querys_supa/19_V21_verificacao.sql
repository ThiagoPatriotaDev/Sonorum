select tablename,indexname,indexdef from pg_indexes where schemaname='public' and indexname like '%v21' order by tablename,indexname;
select schemaname,tablename,policyname,cmd from pg_policies where schemaname='public' and tablename in ('sonorum_scores','sonorum_video_library','sonorum_videos') order by tablename,policyname;
