import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const bridge=read('frontend/studio-engine/bridge.js');
const editor=read('frontend/src/pages/AdvancedScorePage.jsx');
const sql=read('querys_supa/18_V21_indices_videoaulas.sql');
const svc=read('frontend/src/services/videoLibrary.js');
const api=read('backend/src/community/userData.js');
const setup=read('frontend/scripts/install-studio.mjs');
const app=read('frontend/src/App.jsx');
function harness(){const messages=[],listeners={},parent={postMessage:(m,o)=>messages.push({m,o})};let store={staves:[{name:'Piano'}]};const view={storeScore:{serialize:()=>store},undo:()=>{store={staves:[{name:'Violino'}]};}};const ctx={parent,addEventListener:(n,f)=>listeners[n]=f,setInterval:()=>{},console, Smo:{SuiApplication:{configure:async()=>({view})},SmoScore:{deserialize:()=>store,getDefaultScore:()=>store,defaults:{}},SmoMeasure:{defaults:{}}}};ctx.window=ctx;vm.runInNewContext(bridge,ctx);return {messages,send:async(m,source=parent,origin='http://localhost:5173')=>listeners.message({source,origin,data:{channel:'sonorum-studio-v21',...m}})};}
test('bridge mock: abre motor, recebe comando e retorna documento completo',async()=>{const h=harness();assert.equal(h.messages[0].m.type,'boot');await h.send({type:'init',document:{}});assert.equal(h.messages.at(-1).m.type,'ready');await h.send({type:'command',command:'undo'});assert.equal(h.messages.at(-1).m.type,'dirty');await h.send({type:'snapshot',request:'r1'});assert.equal(h.messages.at(-1).m.request,'r1');assert.equal(JSON.parse(h.messages.at(-1).m.smo).staves[0].name,'Violino');});
test('bridge rejeita mensagem de outra janela e outra origem depois de inicializar',async()=>{const h=harness();await h.send({type:'init'},{});assert.equal(h.messages.length,1);await h.send({type:'init',document:{}});const n=h.messages.length;await h.send({type:'snapshot',request:'evil'},undefined,'https://evil.example');assert.equal(h.messages.length,n);});
test('iframe não recebe acesso à origem do aplicativo nem ao token',()=>{assert.match(editor,/sandbox="allow-scripts allow-downloads allow-modals"/);assert.match(editor,/e\.origin!==\x27null\x27/);assert.doesNotMatch(bridge,/supabase\.auth|access_token/);assert.match(app,/editorOwner !==/);});
test('salvamento conserva formato completo e versão e migração cria uma cópia',()=>{assert.match(editor,/smoData:JSON\.parse\(smo\)/);assert.match(editor,/initialScore\?\.smoData\?initialScore\.id:null/);assert.match(api,/input\.smoData\.staves/);assert.match(api,/\.eq\('user_id',req\.user\.id\)/);assert.match(setup,/smoosic@2\.0\.3/);});
test('feed limitado, consulta lookahead, assinaturas em lote, índices',()=>{assert.match(svc,/createSignedUrls\(paths,3600\)/);assert.match(svc,/data\.slice\(0,size\)/);assert.match(svc,/hasMore:data\.length>size/);assert.match(svc,/abortSignal\(signal\)/);assert.match(sql,/gin\(title gin_trgm_ops\)/);assert.doesNotMatch(svc,/return decorate\(row\)/);});
