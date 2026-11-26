-- Verificação não destrutiva. No SQL Editor, auth.uid() é nulo: não chame o RPC como usuário anônimo.
select p.proname,p.prosecdef as security_definer,pg_get_function_identity_arguments(p.oid) as arguments from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='sonorum_admin_directory';
select indexname,indexdef from pg_indexes where schemaname='public' and indexname in ('sonorum_profiles_created_idx','sonorum_roles_role_idx');
select tablename,policyname,roles,cmd from pg_policies where schemaname='public' and tablename in ('profiles','user_roles','course_events','course_gallery') order by tablename,policyname;
select conname,pg_get_constraintdef(oid) from pg_constraint where conname in ('sonorum_event_archive_check','sonorum_gallery_archive_check');
