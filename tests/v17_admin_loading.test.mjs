import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getPendingLoading,subscribeLoading,beginLoading,withLoading} from '../frontend/src/services/loadingTracker.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('contador não encerra enquanto outra consulta está ativa',()=>{
 const seen=[];const unsubscribe=subscribeLoading(()=>seen.push(getPendingLoading()));
 const a=beginLoading(),b=beginLoading();assert.equal(getPendingLoading(),2);
 a();a();assert.equal(getPendingLoading(),1);b();assert.equal(getPendingLoading(),0);unsubscribe();assert.deepEqual(seen,[1,2,1,0]);
});
test('contador encerra em sucesso e erro',async()=>{assert.equal(await withLoading(async()=>42),42);await assert.rejects(withLoading(async()=>{throw Error('falha')}),/falha/);assert.equal(getPendingLoading(),0);});
test('gestão exige modo incorporado ao painel e papel autorizado',()=>{
 const rooms=read('frontend/src/pages/RoomReservationsPage.jsx'),assets=read('frontend/src/pages/InstrumentLoansPage.jsx'),admin=read('frontend/src/pages/AdminConsolePage.jsx'),app=read('frontend/src/App.jsx');
 assert.match(rooms,/operator=embedded && canOperate\(user\?\.role\)/);assert.match(assets,/operator=embedded && OPERATORS\.includes\(user\?\.role\)/);
 assert.match(rooms,/operator&&formRoom&&/);assert.match(assets,/operator&&editing&&/);
 assert.match(admin,/<RoomReservationsPage[^>]+embedded/);assert.match(admin,/<InstrumentLoansPage[^>]+embedded/);
 assert.doesNotMatch(app,/<(?:RoomReservationsPage|InstrumentLoansPage)[^>]+embedded/);
 assert.match(rooms,/canViewHistory\?CommunityApi\.roomReservations\(\):Promise\.resolve\(\[\]\)/);
 assert.match(assets,/operator\?CommunityApi\.getInstrumentLoans\(0,'pending'\):Promise\.resolve\(null\)/);
});
test('indicador usa requisições reais e preserva estado sem conteúdo institucional',()=>{
 const api=read('frontend/src/services/communityApi.js'),app=read('frontend/src/App.jsx'),page=read('frontend/src/pages/PublicCoursePage.jsx');
 assert.match(api,/return withLoading\(async\(\)=>/);assert.match(app,/<PageLoading routeKey=/);assert.match(page,/loading\?<InlineLoading/);assert.match(page,/<EmptyContent onNavigate=\{onNavigate\}/);
});
