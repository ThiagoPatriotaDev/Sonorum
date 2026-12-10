import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sql=read('querys_supa/27_V23_paginacao.sql'),seed=read('querys_supa/28_V23_imagens_apresentacao.sql');
const asset=read('backend/src/instrumentLoans/routes.js'),news=read('backend/src/community/news.js');
const ui=read('frontend/src/pages/InstrumentLoansPage.jsx');
test('catálogo aplica filtros e paginação no Postgres, sem desativar RLS',()=>{
 assert.match(sql,/SECURITY INVOKER/);assert.match(sql,/LIMIT 12 OFFSET/);assert.match(sql,/ORDER BY name,id/);assert.match(sql,/REVOKE ALL ON FUNCTION.*FROM PUBLIC,anon/);assert.match(sql,/GRANT EXECUTE.*TO authenticated/);assert.match(sql,/sonorum_instrument_busy\(\)/);assert.doesNotMatch(sql,/DISABLE ROW LEVEL SECURITY|DISABLE TRIGGER/);
 assert.match(asset,/rpc\('sonorum_catalog_page_v23'/);assert.match(ui,/getInstrumentAssets\(\{page:catalogPage,search:debouncedSearch,category,availability\}\)/);assert.doesNotMatch(ui,/CommunityApi\.getInstrumentBusy\(/);
});
test('notícias públicas usam projeção leve, limite e ordem determinística; home pede somente três',()=>{
 const columns=news.match(/const LIST_COLUMNS='([^']+)'/)[1];assert.ok(!columns.split(',').includes('body'));
 assert.match(news,/\.select\(LIST_COLUMNS,\{count:'exact'\}\)/);assert.match(news,/\.range\(page\*size,\(page\+1\)\*size-1\)/);assert.match(news,/size=req\.query\.size==='3'\?3:12/);assert.match(read('frontend/src/components/NewsHighlights.jsx'),/published\(\{size:3\}\)/);
});
test('pedidos usam a identidade autenticada, verificam disponibilidade e histórico',()=>{
 assert.match(asset,/requireRoles\('student'\)/);assert.match(asset,/student_id:req\.user\.id/);assert.match(asset,/pending\.data\?\.length/);assert.match(asset,/busy\.data\?\.length/);assert.match(ui,/canRequest=item=>student&&isFree\(item\)&&!item\.own_pending/);assert.match(ui,/\{user\.name\}/);assert.match(ui,/\{user\.email\}/);assert.match(ui,/setTab\('requests'\)/);
});
test('UUIDs PostgreSQL da carga anterior passam na validação',()=>{
 const pattern=asset.match(/const idValid = value => (\/.*?\/i)\.test/)[1];const regex=new RegExp(pattern.slice(1,-2),'i');assert.ok(regex.test('00000000-0000-0000-0000-000000000001'));assert.ok(regex.test('f36beff9-7094-41d0-a90a-110000000011'));assert.ok(!regex.test('invalid'));assert.ok(!regex.test('00000000-0000-0000-0000-000000000001;'));
});
test('capas incluídas e dados antigos preservados',()=>{
 for(const file of ['festival','molotov','virtuosi','jazz','classica','cultura','musica'])assert.ok(existsSync(new URL('../frontend/public/images/news/'+file+'.webp',import.meta.url)));
 for(const file of ['clarinete','violoncelo','pandeiro'])assert.ok(existsSync(new URL('../frontend/public/images/acervo/'+file+'.svg',import.meta.url)));
 assert.match(seed,/coalesce\(btrim\(photo_url\),''\)=''/);assert.match(seed,/coalesce\(btrim\(n.cover_url\),''\)=''/);assert.doesNotMatch(seed,/DELETE FROM|DISABLE TRIGGER/);
});
