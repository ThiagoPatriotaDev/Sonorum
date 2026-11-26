import {assertSupabase} from './supabaseClient.js';
import {withLoading} from './loadingTracker.js';
export const VIDEO_LIMIT=50*1024*1024;
export const VIDEO_BUCKET='sonorum-videoaulas';
const fields='id,title,description,instrument_id,youtube_id,media_path,thumbnail_path,duration_seconds,video_format,allow_download,author_id,author_name,author_role,created_at';
const privateViews=['history','liked','later','download'];
const checked=({data,error})=>{if(error){if(import.meta.env.DEV)console.warn('[Sonorum/Video]',error.code||error.statusCode);throw Error('Não foi possível concluir a operação de vídeo. Verifique a instalação da query 14 e a conexão.');}return data;};
const signed=async(path,options)=>checked(await assertSupabase().storage.from(VIDEO_BUCKET).createSignedUrl(path,3600,options)).signedUrl;
// One Storage request per page; no signed URL cache shared between accounts.
const decorateBatch=async rows=>{
 const paths=[...new Set(rows.filter(r=>!r.youtube_id&&r.thumbnail_path).map(r=>r.thumbnail_path))];
 let urls=new Map();if(paths.length){try{const {data,error}=await assertSupabase().storage.from(VIDEO_BUCKET).createSignedUrls(paths,3600);if(!error)urls=new Map((data||[]).filter(r=>!r.error&&r.signedUrl).map(r=>[r.path,r.signedUrl]));}catch{/* Fallback de imagem; não invalidar publicação já gravada. */}}
 return rows.map(row=>({...row,thumbnail:row.youtube_id?`https://i.ytimg.com/vi/${row.youtube_id}/hqdefault.jpg`:urls.get(row.thumbnail_path)||null}));
};
export const VideoLibrary={
 list:({view='feed',category='',search='',page=0,userId,pageSize=24,signal})=>withLoading(async()=>{
  const db=assertSupabase();const library=privateViews.includes(view);const size=Math.max(1,Math.min(24,Number(pageSize)||24));
  if((library||view==='mine')&&!userId)return {rows:[],hasMore:false};
  let q=library?db.from('sonorum_video_library').select(`touched_at,video:sonorum_videos!inner(${fields})`).eq('user_id',userId).eq('kind',view):db.from('sonorum_videos').select(fields);
  const prefix=library?'video.':'';
  if(view==='mine')q=q.eq('author_id',userId);
  if(view==='shorts')q=q.eq('video_format','short');
  if(view==='feed'&&!category&&!search.trim())q=q.eq('video_format','lesson');
  if(category)q=q.eq(prefix+'instrument_id',category);
  if(search.trim())q=q.ilike(prefix+'title',`%${search.trim().replace(/[\\%_]/g,'\\$&')}%`);
  q=q.order(library?'touched_at':'created_at',{ascending:false}).order(library?'video_id':'id',{ascending:false}).range(page*size,page*size+size);
  if(signal)q=q.abortSignal(signal);
  const data=checked(await q)||[];return {rows:await decorateBatch(data.slice(0,size).map(row=>library?row.video:row)),hasMore:data.length>size};
 }),
 recommended:video=>withLoading(async()=>{
  const db=assertSupabase(), base=()=>db.from('sonorum_videos').select(fields).neq('id',video.id).order('created_at',{ascending:false}).order('id',{ascending:false});
  const same=checked(await base().eq('instrument_id',video.instrument_id).limit(8))||[];
  const other=same.length<8?(checked(await base().neq('instrument_id',video.instrument_id).limit(8-same.length))||[]):[];
  return decorateBatch([...same,...other]);
 }),
 comments:(videoId,page=0)=>withLoading(async()=>{
  const db=assertSupabase(),size=20;
  const {data,error,count}=await db.from('sonorum_video_comments').select('id,author_id,author_name,body,created_at',{count:'exact'}).eq('video_id',videoId).order('created_at',{ascending:false}).order('id',{ascending:false}).range(page*size,page*size+size-1);
  if(error)throw Error('Não foi possível carregar os comentários. Confira a query 16 e sua conexão.');
  return {rows:data||[],count:count||0};
 }),
 addComment:(videoId,body)=>withLoading(async()=>{
  const text=body.trim();if(!text||text.length>1000)throw Error('Escreva um comentário de até 1.000 caracteres.');
  const {error}=await assertSupabase().from('sonorum_video_comments').insert({video_id:videoId,body:text});
  if(error)throw Error('Não foi possível publicar o comentário. Confira a conexão e sua sessão.');
 }),
 removeComment:(id)=>withLoading(async()=>{
  const {data,error}=await assertSupabase().from('sonorum_video_comments').delete().eq('id',id).select('id');
  if(error||!data?.length)throw Error('Não foi possível excluir este comentário.');
 }),
 marks:videoId=>withLoading(async()=>{const db=assertSupabase();const data=checked(await db.from('sonorum_video_library').select('kind').eq('video_id',videoId));return data.map(x=>x.kind);}),
 mark:(userId,videoId,kind,enabled=true)=>withLoading(async()=>{const db=assertSupabase();if(enabled)checked(await db.from('sonorum_video_library').upsert({user_id:userId,video_id:videoId,kind,touched_at:new Date().toISOString()},{onConflict:'user_id,video_id,kind'}));else checked(await db.from('sonorum_video_library').delete().eq('user_id',userId).eq('video_id',videoId).eq('kind',kind));}),
 playback:video=>signed(video.media_path),
 download:video=>signed(video.media_path,{download:true}),
 publish:({userId,title,description,category,format,allowDownload,file,info})=>withLoading(async()=>{
  if(!file||!['video/mp4','video/webm'].includes(file.type)||file.size>VIDEO_LIMIT||file.size===0)throw Error('Selecione um MP4 ou WebM de até 50 MB.');
  if(!info?.duration||info.duration>14400||(format==='short'&&info.duration>180))throw Error('Duração inválida. Vídeos curtos: até 3 minutos.');
  const db=assertSupabase(),id=crypto.randomUUID(),root=`${userId}/${id}`,path=`${root}/video.${file.type==='video/mp4'?'mp4':'webm'}`,thumb=info.thumbnail?`${root}/cover.jpg`:null;
  const bucket=db.storage.from(VIDEO_BUCKET),uploaded=[];
  try{checked(await bucket.upload(path,file,{contentType:file.type,upsert:false}));uploaded.push(path);
   if(thumb){checked(await bucket.upload(thumb,info.thumbnail,{contentType:'image/jpeg',upsert:false}));uploaded.push(thumb);}
   const row=checked(await db.from('sonorum_videos').insert({id,author_id:userId,title:title.trim(),description:description.trim(),instrument_id:category,video_format:format,media_path:path,thumbnail_path:thumb,duration_seconds:info.duration,allow_download:allowDownload,rights_confirmed_at:new Date().toISOString()}).select(fields).single());return (await decorateBatch([row]))[0];
  }catch(e){if(uploaded.length)await bucket.remove(uploaded).catch(()=>{});throw e;}
 }),
 remove:video=>withLoading(async()=>{const db=assertSupabase();const {data:{user},error}=await db.auth.getUser();if(error||!user||video.author_id!==user.id)throw Error('Apenas o autor pode excluir esta publicação.');const rows=checked(await db.from('sonorum_videos').delete().eq('id',video.id).eq('author_id',user.id).select('id'));if(!rows.length)throw Error('Você não pode excluir esta publicação.');const paths=[video.media_path,video.thumbnail_path].filter(Boolean);if(paths.length){const {error}=await db.storage.from(VIDEO_BUCKET).remove(paths);if(error)return {cleanupPending:true};}return {cleanupPending:false};})
};
export function inspectVideo(file){return new Promise((resolve,reject)=>{
 const video=document.createElement('video'),url=URL.createObjectURL(file);let done=false;
 const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timeout);video.removeAttribute('src');video.load();URL.revokeObjectURL(url);err?reject(err):resolve(value);};
 const timeout=setTimeout(()=>finish(Error('Não foi possível ler o vídeo. Tente um MP4 compatível.')),15000);
 video.preload='auto';video.muted=true;video.playsInline=true;
 video.onerror=()=>finish(Error('Formato de vídeo não suportado pelo navegador.'));
 video.onloadedmetadata=()=>{if(!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth||!video.videoHeight){finish(Error('Vídeo inválido.'));return;}video.currentTime=Math.min(1,video.duration/2);};
 video.onseeked=()=>{const duration=Math.ceil(video.duration);try{const canvas=document.createElement('canvas');const scale=Math.min(1,640/video.videoWidth);canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);canvas.toBlob(thumbnail=>finish(null,{duration,thumbnail}),'image/jpeg',.82);}catch{finish(null,{duration,thumbnail:null});}};
 video.src=url;
});}
