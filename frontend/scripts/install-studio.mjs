// Downloads only version-pinned published browser distributions, not the npm dependency tree.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,existsSync,cpSync,mkdirSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'), temp=mkdtempSync(join(tmpdir(),'sonorum-studio-'));
const npm=(args,cwd)=>execFileSync(process.execPath,[process.env.npm_execpath||resolve(dirname(process.execPath),'../lib/node_modules/npm/bin/npm-cli.js'),...args],{cwd,encoding:'utf8',stdio:['ignore','pipe','inherit']});
function pack(name,folder){mkdirSync(folder,{recursive:true});const result=JSON.parse(npm(['pack',name,'--json','--ignore-scripts'],folder));execFileSync('tar',['-xf',join(folder,result[0].filename),'-C',folder],{stdio:'inherit'});return join(folder,'package');}
try{
 const pkg=pack('smoosic@2.0.3',join(temp,'smo'));const jq=pack('jquery@3.7.1',join(temp,'jquery'));
 const build=['release','build'].map(x=>join(pkg,x)).find(x=>existsSync(join(x,'smoosic.js'))&&existsSync(join(x,'html/smoosic.html')));
 if(!build)throw Error('Distribuição do Smoosic não contém o editor HTML esperado. Não foi instalada nenhuma versão substituta.');
 const stage=join(temp,'vendor');mkdirSync(stage);for(const dir of ['styles','sound','sounds','images','fonts','library'])if(existsSync(join(build,dir)))cpSync(join(build,dir),join(stage,dir),{recursive:true});
 for(const f of ['smoosic.js','jszip.js']){if(!existsSync(join(build,f)))throw Error(`Arquivo obrigatório ausente: ${f}`);cpSync(join(build,f),join(stage,f));}
 for(const f of readdirSync(build))if(/^(?:\d+|[\w.-]+\.chunk)\.js$|\.wasm$/i.test(f))cpSync(join(build,f),join(stage,f));
 cpSync(join(jq,'dist/jquery.min.js'),join(stage,'jquery.js'));
 for(const [src,dest] of [[pkg,'LICENSE-SMOOSIC.txt'],[jq,'LICENSE-JQUERY.txt']]){const f=['LICENSE','LICENSE.txt','LICENSE.md'].find(n=>existsSync(join(src,n)));if(f)cpSync(join(src,f),join(stage,dest));}
 mkdirSync(join(stage,'html'));const html=readFileSync(join(build,'html/smoosic.html'),'utf8');
 // Preserve the official page's stylesheet list and markup but replace startup with our bridge.
 let patched=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 patched=patched.replace(/<\/head>/i,'<script src="../memory.js"></script><script src="../jquery.js"></script><script src="../jszip.js"></script><script src="../smoosic.js"></script><script defer src="../bridge.js"></script><link rel="stylesheet" href="../sonorum.css"></head>');
 if(!/id=["']smoo["']/.test(patched))throw Error('Container original do editor ausente.');
 writeFileSync(join(stage,'html/index.html'),patched);
 for(const f of ['memory.js','bridge.js','sonorum.css'])cpSync(join(root,'studio-engine',f),join(stage,f));
 const dest=join(root,'public/studio-engine');rmSync(dest,{recursive:true,force:true});cpSync(stage,dest,{recursive:true});
 writeFileSync(join(dest,'version.json'),JSON.stringify({smoosic:'2.0.3',jquery:'3.7.1'}));console.log('Sonorum Studio instalado.');
}finally{rmSync(temp,{recursive:true,force:true});}
