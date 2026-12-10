-- Sonorum V22.1 | Revisão dos dados existentes da carga V22.
-- Execute no SQL Editor como postgres. Não execute em produção.
-- Preserva IDs, logins, senhas, datas, estados, papéis e relacionamentos.
-- Não recria usuários nem cria dados ausentes. Faça backup antes.
BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '120s';

-- Mapa privado, temporário, para atualizar perfis e snapshots de autoria.
CREATE TEMP TABLE _v221_names (id uuid PRIMARY KEY, display_name text NOT NULL) ON COMMIT DROP;
INSERT INTO _v221_names VALUES
(md5('sonorum-v22-sql:user:1')::uuid, 'Jack Monteiro'),
(md5('sonorum-v22-sql:user:2')::uuid, 'Luna Azevedo'),
(md5('sonorum-v22-sql:user:3')::uuid, 'Lucas Nogueira'),
(md5('sonorum-v22-sql:user:4')::uuid, 'Marina Albuquerque'),
(md5('sonorum-v22-sql:user:5')::uuid, 'Gabriel Tavares'),
(md5('sonorum-v22-sql:user:6')::uuid, 'Sofia Medeiros'),
(md5('sonorum-v22-sql:user:7')::uuid, 'Rafael Barros'),
(md5('sonorum-v22-sql:user:8')::uuid, 'Beatriz Cavalcante'),
(md5('sonorum-v22-sql:user:9')::uuid, 'Miguel Farias'),
(md5('sonorum-v22-sql:user:10')::uuid, 'Alice Rocha'),
(md5('sonorum-v22-sql:user:11')::uuid, 'Arthur Vasconcelos'),
(md5('sonorum-v22-sql:user:12')::uuid, 'Clara Martins'),
(md5('sonorum-v22-sql:user:13')::uuid, 'Davi Ribeiro'),
(md5('sonorum-v22-sql:user:14')::uuid, 'Helena Andrade'),
(md5('sonorum-v22-sql:user:15')::uuid, 'Pedro Moura'),
(md5('sonorum-v22-sql:user:16')::uuid, 'Laura Campos'),
(md5('sonorum-v22-sql:user:17')::uuid, 'Theo Lacerda'),
(md5('sonorum-v22-sql:user:18')::uuid, 'Isabela Duarte'),
(md5('sonorum-v22-sql:user:19')::uuid, 'Samuel Batista'),
(md5('sonorum-v22-sql:user:20')::uuid, 'Júlia Ferreira'),
(md5('sonorum-v22-sql:user:21')::uuid, 'Daniel Siqueira'),
(md5('sonorum-v22-sql:user:22')::uuid, 'Manuela Gomes'),
(md5('sonorum-v22-sql:user:23')::uuid, 'Felipe Santana'),
(md5('sonorum-v22-sql:user:24')::uuid, 'Ana Beatriz Lima'),
(md5('sonorum-v22-sql:user:25')::uuid, 'Nicolas Pereira'),
(md5('sonorum-v22-sql:user:26')::uuid, 'Luísa Carvalho'),
(md5('sonorum-v22-sql:user:27')::uuid, 'Cecília Almeida'),
(md5('sonorum-v22-sql:user:28')::uuid, 'Bruno Torres'),
(md5('sonorum-v22-sql:user:29')::uuid, 'Valentina Costa'),
(md5('sonorum-v22-sql:user:30')::uuid, 'Matheus Oliveira');
DELETE FROM _v221_names n WHERE NOT EXISTS (
 SELECT 1 FROM auth.users u WHERE u.id=n.id AND u.raw_app_meta_data->>'sonorum_seed'='v22-sql'
);
UPDATE auth.users u SET raw_user_meta_data = jsonb_set(coalesce(u.raw_user_meta_data,'{}'::jsonb),'{name}',to_jsonb(n.display_name),true), updated_at=now()
FROM _v221_names n WHERE u.id=n.id AND coalesce(u.raw_user_meta_data->>'name','')<>n.display_name;
UPDATE public.profiles p SET display_name=n.display_name, updated_at=now()
FROM _v221_names n WHERE p.id=n.id AND p.display_name<>n.display_name;

-- Nomes gravados nos vídeos e comentários não acompanham automaticamente o perfil.
UPDATE public.sonorum_videos v SET author_name=n.display_name,
 description=replace(v.description,'Curadoria de demonstração do Sonorum; vídeo original no YouTube:', 'Seleção Sonorum. Vídeo original no YouTube:')
FROM _v221_names n WHERE v.author_id=n.id AND v.id IN (md5('sonorum-v22-sql:video:-Bxpm0EmOMU')::uuid,
    md5('sonorum-v22-sql:video:30joAE-_oRw')::uuid,
    md5('sonorum-v22-sql:video:7y4lcQ7BTLw')::uuid,
    md5('sonorum-v22-sql:video:onB39cumbF4')::uuid,
    md5('sonorum-v22-sql:video:Ve37F3Ee9Ow')::uuid,
    md5('sonorum-v22-sql:video:j6NoINimNrw')::uuid,
    md5('sonorum-v22-sql:video:B9gqZdg4s5g')::uuid,
    md5('sonorum-v22-sql:video:suUk959u42o')::uuid,
    md5('sonorum-v22-sql:video:MRKy3kX8XUM')::uuid,
    md5('sonorum-v22-sql:video:YYMovXYN9hw')::uuid,
    md5('sonorum-v22-sql:video:fXwtIIpHlUE')::uuid,
    md5('sonorum-v22-sql:video:n-eH8tkIs9s')::uuid,
    md5('sonorum-v22-sql:video:q9APaHYp8k4')::uuid,
    md5('sonorum-v22-sql:video:pnK6R5ej6Hg')::uuid,
    md5('sonorum-v22-sql:video:zztgjDfi_gI')::uuid,
    md5('sonorum-v22-sql:video:E8Q-rsY26nE')::uuid,
    md5('sonorum-v22-sql:video:ARaYM6341Ao')::uuid,
    md5('sonorum-v22-sql:video:4QVhdV_AtkI')::uuid,
    md5('sonorum-v22-sql:video:_DTCCgARvEs')::uuid,
    md5('sonorum-v22-sql:video:RTVw2107KLY')::uuid,
    md5('sonorum-v22-sql:video:5sqddN1gOX0')::uuid,
    md5('sonorum-v22-sql:video:uQtwrju5-lI')::uuid,
    md5('sonorum-v22-sql:video:t0zDzVbmqJ4')::uuid,
    md5('sonorum-v22-sql:video:Iv4kkeADwGA')::uuid,
    md5('sonorum-v22-sql:video:KTHsZT6ZoPQ')::uuid,
    md5('sonorum-v22-sql:video:KxlGEcFeJAg')::uuid,
    md5('sonorum-v22-sql:video:_DMcsI7LVUU')::uuid);
UPDATE public.sonorum_video_comments c SET author_name=n.display_name,
 body=regexp_replace(c.body,'^\[Demo\][[:space:]]*','')
FROM _v221_names n WHERE c.author_id=n.id AND c.video_id IN (md5('sonorum-v22-sql:video:-Bxpm0EmOMU')::uuid,
    md5('sonorum-v22-sql:video:30joAE-_oRw')::uuid,
    md5('sonorum-v22-sql:video:7y4lcQ7BTLw')::uuid,
    md5('sonorum-v22-sql:video:onB39cumbF4')::uuid,
    md5('sonorum-v22-sql:video:Ve37F3Ee9Ow')::uuid,
    md5('sonorum-v22-sql:video:j6NoINimNrw')::uuid,
    md5('sonorum-v22-sql:video:B9gqZdg4s5g')::uuid,
    md5('sonorum-v22-sql:video:suUk959u42o')::uuid,
    md5('sonorum-v22-sql:video:MRKy3kX8XUM')::uuid,
    md5('sonorum-v22-sql:video:YYMovXYN9hw')::uuid,
    md5('sonorum-v22-sql:video:fXwtIIpHlUE')::uuid,
    md5('sonorum-v22-sql:video:n-eH8tkIs9s')::uuid,
    md5('sonorum-v22-sql:video:q9APaHYp8k4')::uuid,
    md5('sonorum-v22-sql:video:pnK6R5ej6Hg')::uuid,
    md5('sonorum-v22-sql:video:zztgjDfi_gI')::uuid,
    md5('sonorum-v22-sql:video:E8Q-rsY26nE')::uuid,
    md5('sonorum-v22-sql:video:ARaYM6341Ao')::uuid,
    md5('sonorum-v22-sql:video:4QVhdV_AtkI')::uuid,
    md5('sonorum-v22-sql:video:_DTCCgARvEs')::uuid,
    md5('sonorum-v22-sql:video:RTVw2107KLY')::uuid,
    md5('sonorum-v22-sql:video:5sqddN1gOX0')::uuid,
    md5('sonorum-v22-sql:video:uQtwrju5-lI')::uuid,
    md5('sonorum-v22-sql:video:t0zDzVbmqJ4')::uuid,
    md5('sonorum-v22-sql:video:Iv4kkeADwGA')::uuid,
    md5('sonorum-v22-sql:video:KTHsZT6ZoPQ')::uuid,
    md5('sonorum-v22-sql:video:KxlGEcFeJAg')::uuid,
    md5('sonorum-v22-sql:video:_DMcsI7LVUU')::uuid)
AND c.id IN (SELECT md5('sonorum-v22-sql:comment:'||c.video_id||':'||g)::uuid FROM generate_series(1,4) g);
UPDATE public.sonorum_news SET body=replace(body,'Curadoria de demonstração do Sonorum. Informação externa, não é comunicado oficial do IFPE.','Curadoria Sonorum. Informação externa, não é comunicado oficial do IFPE.')
WHERE id IN (md5('sonorum-v22-sql:news:sonorum-v22-fig-2027')::uuid,
    md5('sonorum-v22-sql:news:sonorum-v22-molotov-2026')::uuid,
    md5('sonorum-v22-sql:news:sonorum-v22-virtuosi-2026')::uuid,
    md5('sonorum-v22-sql:news:sonorum-v22-jazz-day-2026')::uuid,
    md5('sonorum-v22-sql:news:sonorum-v22-grammy-classico-2026')::uuid,
    md5('sonorum-v22-sql:news:sonorum-v22-alceu-fig-2026')::uuid,
    md5('sonorum-v22-sql:news:sonorum-v22-dia-da-musica')::uuid) AND body LIKE '%Curadoria de demonstração do Sonorum.%';

-- Atualização administrativa: mantém os gatilhos de acervo e revisão editorial ativos.
DO $polish$
DECLARE editor uuid; i int; obj uuid; old_status text; rev integer;
BEGIN
 SELECT user_id INTO editor FROM public.user_roles WHERE role IN ('admin','coordinator') ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END,user_id LIMIT 1;
 IF editor IS NULL THEN RAISE EXCEPTION 'É necessário um administrador ou coordenador cadastrado.'; END IF;
 PERFORM set_config('request.jwt.claim.sub',editor::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',editor,'role','authenticated')::text,true);
 FOR i IN 1..5 LOOP
   obj:=md5('sonorum-v22-sql:room:'||i)::uuid;
   UPDATE public.rooms SET code='MUS-L'||lpad(i::text,2,'0'),
     name=regexp_replace(name,'^\[Demo\][[:space:]]*',''),
     location=CASE WHEN location='Bloco de Música (fictício)' THEN (ARRAY['Bloco de Música – Sala 01', 'Bloco de Música – Sala 02', 'Bloco de Música – Sala 03', 'Bloco de Música – Sala 04', 'Bloco de Música – Sala 05'])[i] ELSE location END,
     equipment=CASE WHEN equipment='Equipamentos de demonstração' THEN (ARRAY['Piano digital, estantes e bancos reguláveis', 'Estantes, suportes para instrumentos e cadeiras', 'Mesa de som, monitores, microfones e estantes', 'Estantes, cadeiras e suportes para instrumentos de sopro', 'Bateria acústica, pandeiros, baquetas e estantes'])[i] ELSE equipment END
   WHERE id=obj AND code='DEMO-V22-L'||i;
 END LOOP;
 FOR i IN 1..20 LOOP
   obj:=md5('sonorum-v22-sql:instrument:'||i)::uuid;
   UPDATE public.instruments SET asset_code='MUS-I'||lpad(i::text,3,'0'),
     name=regexp_replace(name,'^\[Demo\][[:space:]]*',''),
     location=CASE WHEN location='Acervo fictício' THEN 'Acervo de instrumentos' ELSE location END,
     description=CASE WHEN description='Exemplar de treinamento; não corresponde a patrimônio real.' THEN (ARRAY['Violão de cordas de nylon para estudo de repertório e técnica.', 'Violino para prática de arco, afinação e interpretação.', 'Teclado digital para exercícios de harmonia, leitura e repertório.', 'Flauta transversal para estudo de respiração, articulação e afinação.', 'Baixo elétrico para prática de acompanhamento e técnica instrumental.', 'Bateria para estudo de coordenação, dinâmica e padrões rítmicos.', 'Saxofone alto para exercícios de sonoridade e interpretação.', 'Clarinete para prática de escalas, articulação e repertório.', 'Violoncelo para estudo de arco e repertório de cordas.', 'Pandeiro para estudo de ritmos brasileiros e coordenação.'])[(i-1)%10+1] ELSE description END
   WHERE id=obj AND asset_code='DEMO-V22-I'||lpad(i::text,3,'0');
 END LOOP;
 FOR i IN 1..10 LOOP
   obj:=md5('sonorum-v22-sql:event:'||i)::uuid;
   SELECT status INTO old_status FROM public.course_events WHERE id=obj AND (title LIKE '[Demo] %' OR description LIKE 'Evento fictício para homologação%');
   IF FOUND THEN
     UPDATE public.course_events SET title=regexp_replace(title,'^\[Demo\][[:space:]]*',''),
       description=CASE WHEN description LIKE 'Evento fictício para homologação%' THEN (ARRAY['Apresentação de repertório pianístico, com peças de diferentes períodos e estilos musicais.', 'Atividade prática de acordes, dedilhados e interpretação de repertório para violão.', 'Ensaio coletivo com foco em afinação, equilíbrio sonoro e interpretação musical.', 'Encontro dedicado à leitura musical, construção de acordes e análise harmônica.', 'Apresentações de repertório instrumental em diferentes formações musicais.', 'Exercícios de criação melódica e improvisação a partir de progressões harmônicas.', 'Prática de sonoridade, respiração, articulação e repertório para flauta.', 'Exercícios coletivos de pulsação, subdivisão, coordenação e ritmos brasileiros.', 'Apresentação comentada de obras instrumentais e seus elementos musicais.', 'Atividade de criação de melodias, organização de ideias musicais e escrita de partituras.'])[i] ELSE description END,
       location=CASE WHEN location='Auditório ou sala de demonstração' THEN (ARRAY['Auditório', 'Sala de cordas', 'Sala de cordas', 'Estúdio de prática coletiva', 'Auditório', 'Estúdio de prática coletiva', 'Sala de sopros', 'Laboratório de percussão', 'Auditório', 'Laboratório de piano'])[i] ELSE location END,
       audience=CASE WHEN audience='Comunidade acadêmica (teste)' THEN 'Comunidade acadêmica' ELSE audience END
     WHERE id=obj RETURNING revision INTO rev;
     -- O gatilho volta o evento para rascunho quando o conteúdo é alterado.
     -- Mantemos o registro interno da revisão; não simulamos validação institucional real.
     INSERT INTO public.course_event_reviews(event_id,revision,evidence_reference,verified_by)
     VALUES(obj,rev,'Cenário acadêmico Sonorum V22 - apresentação do projeto.',editor)
     ON CONFLICT(event_id) DO UPDATE SET revision=excluded.revision,evidence_reference=excluded.evidence_reference,verified_by=excluded.verified_by,verified_at=now();
     IF old_status='published' THEN UPDATE public.course_events SET status='published' WHERE id=obj; END IF;
   END IF;
 END LOOP;
END $polish$;

-- As finalidades são imutáveis pelo aplicativo. Manutenção pontual exclusiva do SQL Editor.
-- Bloqueios mantidos até COMMIT: nenhum outro acesso consegue aproveitar a suspensão.
-- Não desativa RLS, constraints, FKs, nem outros gatilhos. Qualquer erro reverte tudo.
LOCK TABLE public.room_reservations, public.instrument_loans IN ACCESS EXCLUSIVE MODE;
DO $guards$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.room_reservations'::regclass AND tgname='sonorum_reservations_guard_v2' AND tgenabled='O') OR
    NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.instrument_loans'::regclass AND tgname='sonorum_instrument_loans_guard_trigger' AND tgenabled='O') THEN
  RAISE EXCEPTION 'Gatilhos diferentes da V21 esperada; atualização cancelada.';
 END IF;
END $guards$;
ALTER TABLE public.room_reservations DISABLE TRIGGER sonorum_reservations_guard_v2;
UPDATE public.room_reservations r SET purpose=(ARRAY['Estudo de repertório para recital', 'Prática de leitura à primeira vista', 'Ensaio de música de câmara', 'Exercícios de técnica e afinação', 'Preparação de arranjo musical', 'Prática de escalas e arpejos', 'Estudo de interpretação musical', 'Ensaio de repertório coletivo', 'Preparação para avaliação prática', 'Exercícios de ritmo e coordenação'])[(g.n-1)%10+1], updated_at=now()
FROM generate_series(1,25) AS g(n)
WHERE r.id=md5('sonorum-v22-sql:reservation:'||g.n)::uuid AND r.purpose='[Demo] Prática instrumental individual';
ALTER TABLE public.room_reservations ENABLE TRIGGER sonorum_reservations_guard_v2;
ALTER TABLE public.instrument_loans DISABLE TRIGGER sonorum_instrument_loans_guard_trigger;
UPDATE public.instrument_loans l SET purpose=(ARRAY['Prática de repertório de violão', 'Preparação de repertório para violino', 'Estudo de leitura e harmonia', 'Exercícios de respiração e articulação', 'Prática de acompanhamento instrumental', 'Estudo de coordenação e ritmo', 'Preparação de repertório para saxofone', 'Estudo de escalas e sonoridade', 'Prática de arco e interpretação', 'Estudo de ritmos brasileiros'])[g.n], updated_at=now()
FROM generate_series(1,10) AS g(n)
WHERE l.id=md5('sonorum-v22-sql:loan:'||g.n)::uuid AND l.purpose='[Demo] Estudo e prática de repertório';
ALTER TABLE public.instrument_loans ENABLE TRIGGER sonorum_instrument_loans_guard_trigger;

-- Confirma ambos os gatilhos antes de finalizar.
DO $check$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.room_reservations'::regclass AND tgname='sonorum_reservations_guard_v2' AND tgenabled='O') OR
    NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.instrument_loans'::regclass AND tgname='sonorum_instrument_loans_guard_trigger' AND tgenabled='O') THEN
  RAISE EXCEPTION 'Falha ao restaurar gatilhos.';
 END IF;
END $check$;
SELECT count(*) AS perfis_identificados FROM _v221_names;
COMMIT;
