-- V23: paginação do acervo, preservando RLS e as regras da query 08.
BEGIN;
CREATE INDEX IF NOT EXISTS instruments_name_id_v23 ON public.instruments(name,id);
CREATE INDEX IF NOT EXISTS sonorum_news_published_id_v23 ON public.sonorum_news(published_at DESC,id DESC) WHERE status='published';
CREATE INDEX IF NOT EXISTS sonorum_news_updated_id_v23 ON public.sonorum_news(updated_at DESC,id DESC);
CREATE OR REPLACE FUNCTION public.sonorum_catalog_page_v23(p_page integer DEFAULT 0,p_search text DEFAULT '',p_category text DEFAULT 'all',p_availability text DEFAULT 'all')
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 WITH params AS (
  SELECT least(10000,greatest(0,coalesce(p_page,0))) AS page,
         lower(left(btrim(coalesce(p_search,'')),100)) AS term
 ), busy AS MATERIALIZED (
  SELECT instrument_id FROM public.sonorum_instrument_busy()
 ), visible AS MATERIALIZED (
  SELECT i.id,i.name,i.category,i.asset_code,i.location,i.status,(b.instrument_id IS NOT NULL) AS is_busy
  FROM public.instruments i LEFT JOIN busy b ON b.instrument_id=i.id
 ), filtered AS MATERIALIZED (
  SELECT v.id,v.name,v.is_busy FROM visible v CROSS JOIN params p
  WHERE (coalesce(p_category,'all')='all' OR v.category=p_category)
    AND (p.term='' OR strpos(lower(concat_ws(' ',v.name,v.asset_code,v.category,v.location)),p.term)>0)
    AND (coalesce(p_availability,'all')='all'
      OR (p_availability='free' AND v.status='available' AND NOT v.is_busy)
      OR (p_availability='busy' AND (v.status<>'available' OR v.is_busy)))
 ), page_ids AS (
  SELECT * FROM filtered ORDER BY name,id LIMIT 12 OFFSET (SELECT page*12 FROM params)
 ), page_rows AS (
  SELECT i.id,i.asset_code,i.name,i.category,i.conservation,i.photo_url,i.location,i.description,i.status,i.created_at,i.updated_at,p.is_busy,
    EXISTS(SELECT 1 FROM public.instrument_loans l WHERE l.instrument_id=i.id AND l.student_id=(SELECT auth.uid()) AND l.status='pending') AS own_pending
  FROM page_ids p JOIN public.instruments i ON i.id=p.id
 )
 SELECT jsonb_build_object(
  'instruments',coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.name,r.id) FROM page_rows r),'[]'::jsonb),
  'page',(SELECT page FROM params),'size',12,'total',(SELECT count(*) FROM filtered),
  'has_more',(SELECT count(*) FROM filtered)>(SELECT (page+1)*12 FROM params),
  'categories',coalesce((SELECT jsonb_agg(DISTINCT category ORDER BY category) FROM visible),'[]'::jsonb),
  'metrics',jsonb_build_object('total',(SELECT count(*) FROM visible),'available',(SELECT count(*) FROM visible WHERE status='available' AND NOT is_busy),'busy',(SELECT count(*) FROM visible WHERE is_busy),
  'my_active',(SELECT count(*) FROM public.instrument_loans l WHERE l.student_id=(SELECT auth.uid()) AND l.status IN ('pending','approved','checked_out')))
 );
$$;
REVOKE ALL ON FUNCTION public.sonorum_catalog_page_v23(integer,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.sonorum_catalog_page_v23(integer,text,text,text) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
