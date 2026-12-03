-- Executar após 20. Eventos, salas, acervo e solicitações FICTÍCIAS, sempre marcadas DEMO.
-- Datas relativas à execução (fuso Recife). Nenhuma alteração no conteúdo institucional.
BEGIN;
DO $seed$
DECLARE editor uuid; actor uuid; i integer; obj uuid; room uuid; student uuid; start_time timestamptz; base_day date := (now() AT TIME ZONE 'America/Recife')::date+1; label text; cat text;
BEGIN
 SELECT user_id INTO editor FROM public.user_roles WHERE role IN ('admin','coordinator') ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END,user_id LIMIT 1;
 IF editor IS NULL THEN RAISE EXCEPTION 'Administrador ou coordenador necessário.'; END IF;
 IF (SELECT count(*) FROM auth.users WHERE raw_app_meta_data->>'sonorum_seed'='v22-sql')<>30 THEN RAISE EXCEPTION 'Execute a query 20 primeiro.'; END IF;
 PERFORM set_config('request.jwt.claim.sub',editor::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',editor,'role','authenticated')::text,true);
 FOR i IN 1..5 LOOP
   label:=(ARRAY['Laboratório de piano','Sala de cordas','Estúdio de prática coletiva','Sala de sopros','Laboratório de percussão'])[i];
   INSERT INTO public.rooms(id,code,name,capacity,location,equipment) VALUES(md5('sonorum-v22-sql:room:'||i)::uuid,'DEMO-V22-L'||i,'[Demo] '||label,8+i*4,'Bloco de Música (fictício)','Equipamentos de demonstração') ON CONFLICT(id) DO NOTHING;
 END LOOP;
 FOR i IN 1..20 LOOP
   label:=(ARRAY['Violão clássico','Violino','Teclado digital','Flauta transversal','Baixo elétrico','Bateria','Saxofone alto','Clarinete','Violoncelo','Pandeiro'])[(i-1)%10+1];
   cat:=(ARRAY['Cordas','Cordas','Teclas','Sopros','Cordas','Percussão','Sopros','Sopros','Cordas','Percussão'])[(i-1)%10+1];
   INSERT INTO public.instruments(id,asset_code,name,category,conservation,location,description,status) VALUES(md5('sonorum-v22-sql:instrument:'||i)::uuid,'DEMO-V22-I'||lpad(i::text,3,'0'),'[Demo] '||label,cat,CASE WHEN i%4=0 THEN 'excellent' ELSE 'good' END,'Acervo fictício','Exemplar de treinamento; não corresponde a patrimônio real.',CASE WHEN i=20 THEN 'maintenance' ELSE 'available' END) ON CONFLICT(id) DO NOTHING;
 END LOOP;
 FOR i IN 1..10 LOOP
   obj:=md5('sonorum-v22-sql:event:'||i)::uuid;
   IF NOT EXISTS(SELECT 1 FROM public.course_events WHERE id=obj) THEN
    label:=(ARRAY['Recital de piano','Oficina de violão','Ensaio de cordas','Encontro de teoria musical','Mostra instrumental','Oficina de improvisação','Prática de flauta','Workshop de ritmo','Concerto didático','Laboratório de composição'])[i];
    cat:=(ARRAY['apresentacao','oficina','encontro','encontro','apresentacao','oficina','projeto','oficina','apresentacao','projeto'])[i];
    start_time:=((base_day+i-1)+time '14:00') AT TIME ZONE 'America/Recife';
    INSERT INTO public.course_events(id,title,category,description,location,audience,start_at,end_at,status) VALUES(obj,'[Demo] '||label,cat,'Evento fictício para homologação do calendário Sonorum. Não faz parte da programação oficial do IFPE.','Auditório ou sala de demonstração','Comunidade acadêmica (teste)',start_time,start_time+interval '90 minutes','draft');
    INSERT INTO public.course_event_reviews(event_id,revision,evidence_reference,verified_by) VALUES(obj,1,'DEMO V22: cenário fictício autorizado para teste da plataforma.',editor);
    UPDATE public.course_events SET status='published' WHERE id=obj;
   END IF;
 END LOOP;
 FOR i IN 1..25 LOOP
   obj:=md5('sonorum-v22-sql:reservation:'||i)::uuid; room:=md5('sonorum-v22-sql:room:'||((i-1)%5+1))::uuid; student:=md5('sonorum-v22-sql:user:'||i)::uuid;
   IF NOT EXISTS(SELECT 1 FROM public.room_reservations WHERE id=obj) THEN
    start_time:=((base_day+((i-1)/5))+time '09:00'+make_interval(hours=>(i-1)%5)) AT TIME ZONE 'America/Recife';
    PERFORM set_config('request.jwt.claim.sub',student::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',student,'role','authenticated')::text,true);
    INSERT INTO public.room_reservations(id,room_id,student_id,starts_at,ends_at,purpose) VALUES(obj,room,student,start_time,start_time+interval '1 hour','[Demo] Prática instrumental individual');
    IF i%5<>0 THEN
     PERFORM set_config('request.jwt.claim.sub',editor::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',editor,'role','authenticated')::text,true);
     UPDATE public.room_reservations SET status='approved' WHERE id=obj;
    END IF;
   END IF;
 END LOOP;
 FOR i IN 1..10 LOOP
   obj:=md5('sonorum-v22-sql:loan:'||i)::uuid; student:=md5('sonorum-v22-sql:user:'||i)::uuid;
   IF NOT EXISTS(SELECT 1 FROM public.instrument_loans WHERE id=obj) THEN
    PERFORM set_config('request.jwt.claim.sub',student::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',student,'role','authenticated')::text,true);
    INSERT INTO public.instrument_loans(id,instrument_id,student_id,purpose,requested_until) VALUES(obj,md5('sonorum-v22-sql:instrument:'||i)::uuid,student,'[Demo] Estudo e prática de repertório',base_day+7);
    IF i<=7 THEN
     PERFORM set_config('request.jwt.claim.sub',editor::text,true); PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',editor,'role','authenticated')::text,true);
     UPDATE public.instrument_loans SET status='approved',due_at=((base_day+7)+time '17:00') AT TIME ZONE 'America/Recife' WHERE id=obj;
     IF i<=3 THEN UPDATE public.instrument_loans SET status='checked_out',checkout_condition='good' WHERE id=obj; END IF;
    END IF;
   END IF;
 END LOOP;
END $seed$;
COMMIT;
