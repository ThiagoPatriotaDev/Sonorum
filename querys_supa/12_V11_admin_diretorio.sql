-- V11: diretório paginado. Executar após 01–11; não altera contas nem conteúdo.
begin;
create index if not exists sonorum_profiles_created_idx on public.profiles(created_at desc,id);
create index if not exists sonorum_roles_role_idx on public.user_roles(role,user_id);
-- SECURITY INVOKER: conserva RLS existente e não acessa auth.users.
create or replace function public.sonorum_admin_directory(p_search text default '', p_role text default 'student', p_page integer default 1, p_size integer default 20, p_sort text default 'recent', p_days integer default 0) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare result jsonb; n integer; page_no integer; term text;
begin
 if auth.uid() is null or not private.sonorum_has_role(array['admin']) then raise exception 'Acesso restrito' using errcode='42501'; end if;
 if p_role not in ('all','student','teacher','staff','coordinator','admin') or p_sort not in ('recent','oldest','name') or coalesce(p_days,-1) not in (0,7,30,90) then raise exception 'Filtro inválido' using errcode='22023'; end if;
 n := greatest(1,least(coalesce(p_size,20),50)); page_no := greatest(1,least(coalesce(p_page,1),100000)); term := lower(left(trim(coalesce(p_search,'')),100));
 with matched as materialized (
   select p.id,p.display_name as name,r.role,p.created_at as "createdAt" from public.profiles p join public.user_roles r on r.user_id=p.id
   where (p_role='all' or r.role=p_role) and (p_days=0 or p.created_at >= now()-make_interval(days=>p_days)) and (term='' or strpos(lower(p.display_name),term)>0 or p.id::text=term)
 ), selected as (
   select * from matched order by case when p_sort='name' then lower(name) end, case when p_sort='oldest' then "createdAt" end asc, case when p_sort='recent' then "createdAt" end desc,id
   limit n offset ((page_no-1)*n)
 ) select jsonb_build_object('users',coalesce((select jsonb_agg(to_jsonb(s) order by case when p_sort='name' then lower(s.name) end,case when p_sort='oldest' then s."createdAt" end asc,case when p_sort='recent' then s."createdAt" end desc,s.id) from selected s),'[]'::jsonb),'total',(select count(*) from matched),'page',page_no,'pageSize',n,'counts',(select coalesce(jsonb_object_agg(role,num),'{}'::jsonb) from (select role,count(*) num from matched group by role) a)) into result;
 return result;
end; $$;
revoke all on function public.sonorum_admin_directory(text,text,integer,integer,text,integer) from public,anon,authenticated;
grant execute on function public.sonorum_admin_directory(text,text,integer,integer,text,integer) to authenticated;
-- Arquivamento lógico: preserva os registros e nunca publica um item arquivado.
alter table public.course_events add column if not exists archived_at timestamptz;
alter table public.course_gallery add column if not exists archived_at timestamptz;
do $$ begin
 if not exists(select 1 from pg_constraint where conname='sonorum_event_archive_check' and conrelid='public.course_events'::regclass) then alter table public.course_events add constraint sonorum_event_archive_check check(archived_at is null or status='draft'); end if;
 if not exists(select 1 from pg_constraint where conname='sonorum_gallery_archive_check' and conrelid='public.course_gallery'::regclass) then alter table public.course_gallery add constraint sonorum_gallery_archive_check check(archived_at is null or status='draft'); end if;
end; $$;
commit;
