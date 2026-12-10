-- OPCIONAL: remove "demo" dos endereços de login das contas da carga V22.
-- Use somente no banco de treinamento. O domínio example.com é reservado e não recebe e-mails reais.
-- Execute APÓS 25. Não altera senhas nem IDs. Saia e entre novamente com o novo endereço.
-- Alterar diretamente as tabelas Auth é manutenção SQL não oficial: valide o login antes da apresentação.
BEGIN;
SET LOCAL lock_timeout='10s';
CREATE TEMP TABLE _v221_emails(id uuid PRIMARY KEY, old_email text, new_email text UNIQUE) ON COMMIT DROP;
INSERT INTO _v221_emails VALUES
(md5('sonorum-v22-sql:user:1')::uuid, 'jack.demo.sonorum@discente.ifpe.edu.br', 'jack.monteiro@example.com'),
(md5('sonorum-v22-sql:user:2')::uuid, 'luna.demo.sonorum@discente.ifpe.edu.br', 'luna.azevedo@example.com'),
(md5('sonorum-v22-sql:user:3')::uuid, 'lucas.demo.sonorum@discente.ifpe.edu.br', 'lucas.nogueira@example.com'),
(md5('sonorum-v22-sql:user:4')::uuid, 'marina.demo.sonorum@discente.ifpe.edu.br', 'marina.albuquerque@example.com'),
(md5('sonorum-v22-sql:user:5')::uuid, 'gabriel.demo.sonorum@discente.ifpe.edu.br', 'gabriel.tavares@example.com'),
(md5('sonorum-v22-sql:user:6')::uuid, 'sofia.demo.sonorum@discente.ifpe.edu.br', 'sofia.medeiros@example.com'),
(md5('sonorum-v22-sql:user:7')::uuid, 'rafael.demo.sonorum@discente.ifpe.edu.br', 'rafael.barros@example.com'),
(md5('sonorum-v22-sql:user:8')::uuid, 'beatriz.demo.sonorum@discente.ifpe.edu.br', 'beatriz.cavalcante@example.com'),
(md5('sonorum-v22-sql:user:9')::uuid, 'miguel.demo.sonorum@discente.ifpe.edu.br', 'miguel.farias@example.com'),
(md5('sonorum-v22-sql:user:10')::uuid, 'alice.demo.sonorum@discente.ifpe.edu.br', 'alice.rocha@example.com'),
(md5('sonorum-v22-sql:user:11')::uuid, 'arthur.demo.sonorum@discente.ifpe.edu.br', 'arthur.vasconcelos@example.com'),
(md5('sonorum-v22-sql:user:12')::uuid, 'clara.demo.sonorum@discente.ifpe.edu.br', 'clara.martins@example.com'),
(md5('sonorum-v22-sql:user:13')::uuid, 'davi.demo.sonorum@discente.ifpe.edu.br', 'davi.ribeiro@example.com'),
(md5('sonorum-v22-sql:user:14')::uuid, 'helena.demo.sonorum@discente.ifpe.edu.br', 'helena.andrade@example.com'),
(md5('sonorum-v22-sql:user:15')::uuid, 'pedro.demo.sonorum@discente.ifpe.edu.br', 'pedro.moura@example.com'),
(md5('sonorum-v22-sql:user:16')::uuid, 'laura.demo.sonorum@discente.ifpe.edu.br', 'laura.campos@example.com'),
(md5('sonorum-v22-sql:user:17')::uuid, 'theo.demo.sonorum@discente.ifpe.edu.br', 'theo.lacerda@example.com'),
(md5('sonorum-v22-sql:user:18')::uuid, 'isabela.demo.sonorum@discente.ifpe.edu.br', 'isabela.duarte@example.com'),
(md5('sonorum-v22-sql:user:19')::uuid, 'samuel.demo.sonorum@discente.ifpe.edu.br', 'samuel.batista@example.com'),
(md5('sonorum-v22-sql:user:20')::uuid, 'julia.demo.sonorum@discente.ifpe.edu.br', 'julia.ferreira@example.com'),
(md5('sonorum-v22-sql:user:21')::uuid, 'daniel.demo.sonorum@discente.ifpe.edu.br', 'daniel.siqueira@example.com'),
(md5('sonorum-v22-sql:user:22')::uuid, 'manuela.demo.sonorum@discente.ifpe.edu.br', 'manuela.gomes@example.com'),
(md5('sonorum-v22-sql:user:23')::uuid, 'felipe.demo.sonorum@discente.ifpe.edu.br', 'felipe.santana@example.com'),
(md5('sonorum-v22-sql:user:24')::uuid, 'ana.demo.sonorum@discente.ifpe.edu.br', 'ana.beatriz.lima@example.com'),
(md5('sonorum-v22-sql:user:25')::uuid, 'nicolas.demo.sonorum@discente.ifpe.edu.br', 'nicolas.pereira@example.com'),
(md5('sonorum-v22-sql:user:26')::uuid, 'luisa.demo.sonorum@discente.ifpe.edu.br', 'luisa.carvalho@example.com'),
(md5('sonorum-v22-sql:user:27')::uuid, 'cecilia.demo.sonorum@discente.ifpe.edu.br', 'cecilia.almeida@example.com'),
(md5('sonorum-v22-sql:user:28')::uuid, 'bruno.demo.sonorum@discente.ifpe.edu.br', 'bruno.torres@example.com'),
(md5('sonorum-v22-sql:user:29')::uuid, 'valentina.demo.sonorum@discente.ifpe.edu.br', 'valentina.costa@example.com'),
(md5('sonorum-v22-sql:user:30')::uuid, 'matheus.demo.sonorum@discente.ifpe.edu.br', 'matheus.oliveira@example.com');
DELETE FROM _v221_emails m WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id=m.id AND u.raw_app_meta_data->>'sonorum_seed'='v22-sql');
DO $emails$
BEGIN
 IF EXISTS (SELECT 1 FROM _v221_emails m JOIN auth.users u ON lower(u.email)=lower(m.new_email) AND u.id<>m.id) THEN RAISE EXCEPTION 'Novo endereço já existe. Nenhuma conta alterada.'; END IF;
 IF EXISTS (SELECT 1 FROM _v221_emails m JOIN auth.users u ON u.id=m.id WHERE lower(u.email) NOT IN (lower(m.old_email),lower(m.new_email)) OR coalesce(u.email_change,'')<>'') THEN RAISE EXCEPTION 'Endereço divergente ou alteração de e-mail pendente.'; END IF;
 IF EXISTS (SELECT 1 FROM _v221_emails m WHERE (SELECT count(*) FROM auth.identities i WHERE i.user_id=m.id AND i.provider='email' AND i.provider_id=m.id::text)=0 OR (SELECT count(*) FROM auth.identities i WHERE i.user_id=m.id)<>1) THEN RAISE EXCEPTION 'Identidades divergentes. Nenhuma conta alterada.'; END IF;
END $emails$;
UPDATE auth.users u SET email=m.new_email, updated_at=now() FROM _v221_emails m WHERE u.id=m.id AND lower(u.email)=lower(m.old_email);
UPDATE auth.identities i SET identity_data=jsonb_set(i.identity_data,'{email}',to_jsonb(m.new_email),true),updated_at=now()
FROM _v221_emails m WHERE i.user_id=m.id AND i.provider='email' AND i.provider_id=m.id::text AND i.identity_data->>'email' IS DISTINCT FROM m.new_email;
SELECT count(*) AS contas_identificadas FROM _v221_emails;
COMMIT;
