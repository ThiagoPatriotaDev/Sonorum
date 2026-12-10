-- V23: preencher somente imagens ausentes da carga V22, sem recriar registros.
-- Os endereços apontam para o frontend já publicado; após o deploy os arquivos estarão disponíveis.
-- Imagens ilustrativas, não fotografias documentais dos eventos ou dos exemplares físicos.
BEGIN;
DO $images$
DECLARE actor uuid; i integer; filename text;
        base text := 'https://sonorum-seven.vercel.app/images/';
BEGIN
 SELECT user_id INTO actor FROM public.user_roles WHERE role IN ('admin','coordinator') ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END,user_id LIMIT 1;
 IF actor IS NULL THEN RAISE EXCEPTION 'Não há administrador ou coordenador cadastrado.'; END IF;
 PERFORM set_config('request.jwt.claim.sub',actor::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated')::text,true);
 FOR i IN 1..20 LOOP
   filename:=(ARRAY['instruments/violao.webp','instruments/violino.webp','instruments/teclado.webp','instruments/flauta.webp','instruments/baixo.webp','instruments/bateria.webp','instruments/saxofone.webp','acervo/clarinete.svg','acervo/violoncelo.svg','acervo/pandeiro.svg'])[(i-1)%10+1];
   UPDATE public.instruments SET photo_url=base||filename
   WHERE id=md5('sonorum-v22-sql:instrument:'||i)::uuid AND coalesce(btrim(photo_url),'')='';
 END LOOP;
 UPDATE public.sonorum_news n SET cover_url=base||'news/'||c.filename||'.webp'
 FROM (VALUES ('sonorum-v22-fig-2027','festival'),('sonorum-v22-molotov-2026','molotov'),('sonorum-v22-virtuosi-2026','virtuosi'),('sonorum-v22-jazz-day-2026','jazz'),('sonorum-v22-grammy-classico-2026','classica'),('sonorum-v22-alceu-fig-2026','cultura'),('sonorum-v22-dia-da-musica','musica')) c(slug,filename)
 WHERE n.id=md5('sonorum-v22-sql:news:'||c.slug)::uuid AND coalesce(btrim(n.cover_url),'')='';
END $images$;
COMMIT;
SELECT count(*) AS instrumentos_com_imagem FROM public.instruments WHERE coalesce(photo_url,'')<>'';
SELECT count(*) AS noticias_com_capa FROM public.sonorum_news WHERE coalesce(cover_url,'')<>'';
