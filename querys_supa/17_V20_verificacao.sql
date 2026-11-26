-- Somente leitura. Confere a migração; não substitui testes com contas diferentes.
select to_regclass('public.sonorum_video_comments') as tabela_comentarios;
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check from pg_policies
where schemaname='public' and ((tablename='sonorum_videos' and cmd in ('DELETE','ALL')) or tablename='sonorum_video_comments') order by tablename,policyname;
select relname,relrowsecurity from pg_class where oid in ('public.sonorum_video_comments'::regclass,'public.sonorum_videos'::regclass);
select grantee, column_name, privilege_type from information_schema.column_privileges where table_schema='public' and table_name='sonorum_video_comments' and grantee in ('authenticated','anon') and privilege_type='INSERT';
