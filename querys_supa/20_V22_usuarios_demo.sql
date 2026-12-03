-- SONORUM V22 | SOMENTE ambiente de treino. SQL Editor (role postgres).
-- Cria Auth + identidade email; trigger da query 01 cria perfil e role student.
-- Auth é gerenciado pelo Supabase: método SQL de teste, não recomendado para produção.
-- Não cria administradores, não envia emails, não altera contas existentes.
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
DO $seed$
DECLARE r record; uid uuid;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    (1, 'Jack (Demo)', 'jack.demo.sonorum@discente.ifpe.edu.br', 'S!kIj01jEvqbhPEURMS7IVc5EQ9a'),
    (2, 'Luna (Demo)', 'luna.demo.sonorum@discente.ifpe.edu.br', 'S!45UhMVl2P_3SSrg1Vk4p7hL09a'),
    (3, 'Lucas (Demo)', 'lucas.demo.sonorum@discente.ifpe.edu.br', 'S!vgntXOzhQrrEG6JDFPWRkGTa9a'),
    (4, 'Marina (Demo)', 'marina.demo.sonorum@discente.ifpe.edu.br', 'S!dIQRuTR5-jsTzbVrSJh-SPbO9a'),
    (5, 'Gabriel (Demo)', 'gabriel.demo.sonorum@discente.ifpe.edu.br', 'S!fQiaJvqnKKYgM7sD6soPebjg9a'),
    (6, 'Sofia (Demo)', 'sofia.demo.sonorum@discente.ifpe.edu.br', 'S!UD462FqJaVU2Q9mxIPytu-yr9a'),
    (7, 'Rafael (Demo)', 'rafael.demo.sonorum@discente.ifpe.edu.br', 'S!D1-fO6twh2u8h7BIlmvxOhTQ9a'),
    (8, 'Beatriz (Demo)', 'beatriz.demo.sonorum@discente.ifpe.edu.br', 'S!a6aUH83oR564dcfbRPnnd7FT9a'),
    (9, 'Miguel (Demo)', 'miguel.demo.sonorum@discente.ifpe.edu.br', 'S!nFvTdhntgS6bIIbAnp4r24uG9a'),
    (10, 'Alice (Demo)', 'alice.demo.sonorum@discente.ifpe.edu.br', 'S!5QeuXSEe2zyYYacbQGpTCDcG9a'),
    (11, 'Arthur (Demo)', 'arthur.demo.sonorum@discente.ifpe.edu.br', 'S!7zoN-oadP1RF43rwbMp-CmPU9a'),
    (12, 'Clara (Demo)', 'clara.demo.sonorum@discente.ifpe.edu.br', 'S!S1Kcr7HHo7AP4EWfbp4Wsxg09a'),
    (13, 'Davi (Demo)', 'davi.demo.sonorum@discente.ifpe.edu.br', 'S!VWthBlwQYBJv-UlIhzJw3aNg9a'),
    (14, 'Helena (Demo)', 'helena.demo.sonorum@discente.ifpe.edu.br', 'S!LHeG9WxBu55761VwZUFwXLwm9a'),
    (15, 'Pedro (Demo)', 'pedro.demo.sonorum@discente.ifpe.edu.br', 'S!0mEqFBD0Khiq5WEXIx3VKJap9a'),
    (16, 'Laura (Demo)', 'laura.demo.sonorum@discente.ifpe.edu.br', 'S!aGHJKGGzfaNG0TrpcLW_AQB79a'),
    (17, 'Theo (Demo)', 'theo.demo.sonorum@discente.ifpe.edu.br', 'S!OpbvoVH_jtCy_gCXEPk6r79b9a'),
    (18, 'Isabela (Demo)', 'isabela.demo.sonorum@discente.ifpe.edu.br', 'S!eyMohmw3XmYBbpvm5OEjSCYq9a'),
    (19, 'Samuel (Demo)', 'samuel.demo.sonorum@discente.ifpe.edu.br', 'S!pK_UouM-WygmoSAXCocQh63O9a'),
    (20, 'Júlia (Demo)', 'julia.demo.sonorum@discente.ifpe.edu.br', 'S!KS2x7GRkpTx4EWpUASs7cSOA9a'),
    (21, 'Daniel (Demo)', 'daniel.demo.sonorum@discente.ifpe.edu.br', 'S!rx2q-3ayU3zIioZcR2KBUbt39a'),
    (22, 'Manuela (Demo)', 'manuela.demo.sonorum@discente.ifpe.edu.br', 'S!jsIu9PbO1bVZ9dZEn_S5zmPo9a'),
    (23, 'Felipe (Demo)', 'felipe.demo.sonorum@discente.ifpe.edu.br', 'S!Wq5P2NnpL3aQP1VeuDj3XSzG9a'),
    (24, 'Ana (Demo)', 'ana.demo.sonorum@discente.ifpe.edu.br', 'S!9FYoQAFTFuWoVMaVNAY6Sbxu9a'),
    (25, 'Nicolas (Demo)', 'nicolas.demo.sonorum@discente.ifpe.edu.br', 'S!dFYF_dnnx_0IeZcpcoV00HDc9a'),
    (26, 'Luísa (Demo)', 'luisa.demo.sonorum@discente.ifpe.edu.br', 'S!KTYbebfqOsHDkHwOG4BoJvJH9a'),
    (27, 'Cecília (Demo)', 'cecilia.demo.sonorum@discente.ifpe.edu.br', 'S!gkhzekzbnq2fxG-uyMZ9pMTI9a'),
    (28, 'Bruno (Demo)', 'bruno.demo.sonorum@discente.ifpe.edu.br', 'S!cIFf7hQ2Q8JDawbXz2ZFnWRA9a'),
    (29, 'Valentina (Demo)', 'valentina.demo.sonorum@discente.ifpe.edu.br', 'S!eyQCxh_xeTRVlKVJUdSq1HF49a'),
    (30, 'Matheus (Demo)', 'matheus.demo.sonorum@discente.ifpe.edu.br', 'S!9_istWzGWurItxj0ivnbVNyB9a')
  ) AS d(n,display_name,email,password) LOOP
    uid := md5('sonorum-v22-sql:user:'||r.n)::uuid;
    IF EXISTS (SELECT 1 FROM auth.users u WHERE (u.id=uid OR lower(u.email)=lower(r.email)) AND NOT (u.id=uid AND lower(u.email)=lower(r.email) AND coalesce(u.raw_app_meta_data->>'sonorum_seed','')='v22-sql')) THEN
      RAISE EXCEPTION 'Colisão com conta existente: %. Nenhuma conta foi alterada.',r.email;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=uid) THEN
      INSERT INTO auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,email_change,email_change_token_new,recovery_token,email_change_token_current,reauthentication_token,phone_change,phone_change_token)
      VALUES(uid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',r.email,crypt(r.password,gen_salt('bf',10)),now(),jsonb_build_object('provider','email','providers',jsonb_build_array('email'),'sonorum_seed','v22-sql'),jsonb_build_object('name',r.display_name,'email_verified',true),now(),now(),'','','','','','','','');
      INSERT INTO auth.identities(id,provider_id,user_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
      VALUES(gen_random_uuid(),uid::text,uid,jsonb_build_object('sub',uid::text,'email',r.email,'email_verified',true,'phone_verified',false),'email',now(),now(),now());
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=uid) OR NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=uid AND role='student') OR NOT EXISTS (SELECT 1 FROM auth.identities WHERE user_id=uid AND provider='email') THEN
      RAISE EXCEPTION 'Conta demo incompleta ou papel alterado: %',r.email;
    END IF;
  END LOOP;
END $seed$;
COMMIT;
