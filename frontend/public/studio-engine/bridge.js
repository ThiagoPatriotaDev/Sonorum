/* All document messages are confined to the sandboxed frame; no Supabase credentials. */
(()=>{
 const channel='sonorum-studio-v21';let view=null,started=false,busy=false,last='',hostOrigin=null;
 const send=(type,payload={})=>parent.postMessage({channel,type,...payload},hostOrigin||'*');
 function serialize(){const score=view?.storeScore;if(!score?.serialize)throw Error('Motor não disponibilizou a partitura completa.');return JSON.stringify(score.serialize({useDictionary:false,preserveStaffIds:true}));}
 async function start(input){
  if(started)return;started=true;
  try{
   if(!window.Smo?.SuiApplication)throw Error('Motor Smoosic não carregado.');
   let initialScore;
   if(input?.smo)initialScore=Smo.SmoScore.deserialize(input.smo);
   else if(input?.xml){const xml=new DOMParser().parseFromString(input.xml,'text/xml');if(xml.querySelector('parsererror')||xml.documentElement.localName!=='score-partwise')throw Error('MusicXML inválido.');initialScore=Smo.XmlToSmo.convert(xml);}
   else initialScore=Smo.SmoScore.getDefaultScore(Smo.SmoScore.defaults,Smo.SmoMeasure.defaults);
   if(!initialScore?.staves?.length)throw Error('Documento não contém pautas.');
   const app=await Smo.SuiApplication.configure({mode:'application',domContainer:'smoo',initialScore,language:'en'});
   view=app?.view||app?.instance?.view||Smo.SuiApplication.instance?.view;
   if(!view?.storeScore)throw Error('Versão do motor incompatível com o adaptador.');
   last=serialize();send('ready');
   // Periodic comparison only; no auto-publishing or local document persistence.
   setInterval(()=>{if(!busy){try{const now=serialize();if(now!==last){last=now;send('dirty');}}catch{}}},2500);
  }catch(e){send('error',{message:String(e.message||e)});}
 }
 const commands={undo:'undo',copy:'copy',paste:'paste',rest:'makeRest',delete:'deleteNote',crescendo:'crescendo',decrescendo:'decrescendo',play:'playFromSelection',stop:'stopPlayer',pause:'pausePlayer'};
 addEventListener('message',async e=>{if(e.source!==parent||e.data?.channel!==channel)return;const m=e.data;if(hostOrigin&&e.origin!==hostOrigin)return;hostOrigin=e.origin;
  if(m.type==='init'){await start(m.document);return;}if(!view||busy)return;
  if(m.type==='snapshot'){try{last=serialize();send('snapshot',{request:m.request,smo:last});}catch(err){send('command-error',{request:m.request,message:err.message});}return;}
  if(m.type==='command'&&Object.hasOwn(commands,m.command)){busy=true;try{const fn=view[commands[m.command]];if(typeof fn!=='function')throw Error('Comando indisponível nesta versão. Use o menu do editor.');await fn.call(view);if(!['play','stop','pause','copy'].includes(m.command))send('dirty');}catch(err){send('command-error',{message:err.message});}finally{busy=false;}}
 });
 addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopImmediatePropagation();send('save-request');}},true);
 send('boot');
})();
