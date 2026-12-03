import crypto from 'node:crypto';
import { publicDb, dbError } from '../supabase/client.js';
const CATEGORIES=['Curso','Eventos','Projetos','Conquistas','Comunicados'];
const canWrite=u=>['admin','coordinator','teacher'].includes(u.role);
const canPublish=u=>['admin','coordinator'].includes(u.role);
const LIST_COLUMNS='id,slug,title,excerpt,category,cover_url,featured,status,author_id,author_name,created_at,updated_at,published_at';
const pageNumber=v=>Math.min(10000,Math.max(0,Number.parseInt(v,10)||0));
const shape=n=>({id:n.id,slug:n.slug,title:n.title,excerpt:n.excerpt,body:n.body,category:n.category,coverUrl:n.cover_url,featured:n.featured,status:n.status,authorId:n.author_id,authorName:n.author_name,createdAt:n.created_at,updatedAt:n.updated_at,publishedAt:n.published_at});
const slugify=v=>(v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,65)||'materia');
const validate=(v,old)=>{
 const title=String(v.title??old?.title??'').trim().replace(/\s+/g,' ');
 const excerpt=String(v.excerpt??old?.excerpt??'').trim();
 const body=String(v.body??old?.body??'').trim();
 const category=String(v.category??old?.category??'Curso');
 const coverUrl=String(v.coverUrl??old?.coverUrl??'').trim();
 const featured=typeof v.featured==='boolean'?v.featured:Boolean(old?.featured);
 if(title.length<5||title.length>150||excerpt.length>300||body.length>30000||!CATEGORIES.includes(category))return null;
 if(coverUrl){try{const u=new URL(coverUrl);if(u.protocol!=='https:'||u.username||u.password||coverUrl.length>1500)return null;}catch{return null;}}
 return {title,excerpt,body,category,cover_url:coverUrl,featured};
};
export async function listPublished(req,res){
 const page=pageNumber(req.query.page),size=req.query.size==='3'?3:12;
 const {data,error,count}=await publicDb.from('sonorum_news').select(LIST_COLUMNS,{count:'exact'}).eq('status','published').order('published_at',{ascending:false}).order('id',{ascending:false}).range(page*size,(page+1)*size-1);
 if(error)return dbError(res,error,'Não foi possível carregar as notícias.');
 res.json({news:data.map(shape),page,size,total:count||0,has_more:(page+1)*size<(count||0)});
}
export async function getPublished(req,res){
 const {data,error}=await publicDb.from('sonorum_news').select('*').eq('slug',req.params.slug).eq('status','published').maybeSingle();
 if(error)return dbError(res,error);
 if(!data)return res.status(404).json({error:'Notícia não encontrada.'});
 res.json({news:shape(data)});
}
export async function listNews(req,res){
 if(!canWrite(req.user))return res.status(403).json({error:'Sem acesso à redação.'});
 const page=pageNumber(req.query.page),size=12;
 const status=String(req.query.status||'all');
 if(!['all','draft','published','archived'].includes(status))return res.status(400).json({error:'Filtro inválido.'});
 // Remove caracteres reservados da gramática PostgREST; pesquisa por texto literal.
 const term=String(req.query.search||'').trim().slice(0,100).replace(/[^\p{L}\p{N}\s-]/gu,' ').trim();
 const scope=q=>req.user.role==='teacher'?q.eq('author_id',req.user.id).eq('status','draft'):q;
 let query=scope(req.db.from('sonorum_news').select('*',{count:'exact'}));
 if(status!=='all')query=query.eq('status',status);
 if(term)query=query.or(`title.ilike.%${term}%,category.ilike.%${term}%,excerpt.ilike.%${term}%`);
 const countStatus=s=>{let q=scope(req.db.from('sonorum_news').select('id',{head:true,count:'exact'}));return s?q.eq('status',s):q;};
 const [result,total,published,draft]=await Promise.all([query.order('updated_at',{ascending:false}).order('id',{ascending:false}).range(page*size,(page+1)*size-1),countStatus(),countStatus('published'),countStatus('draft')]);
 const error=result.error||total.error||published.error||draft.error;
 if(error)return dbError(res,error);
 res.json({news:result.data.map(shape),page,size,total:result.count||0,has_more:(page+1)*size<(result.count||0),stats:{total:total.count||0,published:published.count||0,draft:draft.count||0}});
}
export async function saveNews(req,res){
 if(!canWrite(req.user))return res.status(403).json({error:'Sem acesso à redação.'});
 const id=req.params.id;let old=null;
 if(id){const result=await req.db.from('sonorum_news').select('*').eq('id',id).maybeSingle();if(result.error)return dbError(res,result.error);if(!result.data)return res.status(404).json({error:'Matéria não encontrada.'});old=shape(result.data);}
 const value=validate(req.body||{},old);if(!value)return res.status(400).json({error:'Dados de notícia inválidos. Confira título, resumo e URL da capa (HTTPS).'});
 const status=String(req.body?.status??old?.status??'draft');
 if(!['draft','published','archived'].includes(status))return res.status(400).json({error:'Estado da matéria inválido.'});
 if(!canPublish(req.user)&&status!=='draft')return res.status(403).json({error:'Somente a coordenação publica matérias.'});
 if(status==='published'&&(!value.excerpt||value.body.length<40))return res.status(400).json({error:'Preencha resumo e corpo da notícia para publicar.'});
 const now=new Date().toISOString();
 const payload={...value,status,updated_at:now,published_at:status==='published'?(old?.publishedAt||now):null};
 let response;
 if(id){response=await req.db.from('sonorum_news').update(payload).eq('id',id).select('*').single();}
 else {payload.author_id=req.user.id;payload.author_name=req.user.name;payload.slug=`${slugify(value.title)}-${crypto.randomUUID().slice(0,8)}`;
 response=await req.db.from('sonorum_news').insert(payload).select('*').single();}
 if(response.error){if(response.error.code==='PGRST116')return res.status(403).json({error:'Sem permissão para editar esta notícia.'});return dbError(res,response.error);}
 res.status(id?200:201).json({news:shape(response.data)});
}
export async function listUsers(req,res){
 const search=String(req.query.search||'').trim().slice(0,100);
 const role=String(req.query.role||'student'),sort=String(req.query.sort||'recent');
 const page=Number(req.query.page||1),size=Number(req.query.size||20),days=Number(req.query.days||0);
 if(!['all','student','teacher','staff','coordinator','admin'].includes(role)||!['recent','oldest','name'].includes(sort)||!Number.isInteger(page)||page<1||page>100000||![10,20,50].includes(size)||![0,7,30,90].includes(days))return res.status(400).json({error:'Filtros inválidos.'});
 const {data,error}=await req.db.rpc('sonorum_admin_directory',{p_search:search,p_role:role,p_page:page,p_size:size,p_sort:sort,p_days:days});
 if(error)return dbError(res,error,'Não foi possível carregar o diretório. Confira a query 12.');
 res.set('Cache-Control','private, no-store');res.json(data);
}
export async function changeRole(req,res){
 const role=String(req.body?.role||'');
 if(!['student','teacher','staff','coordinator'].includes(role))return res.status(400).json({error:'Perfil inválido.'});
 if(req.params.id===req.user.id)return res.status(403).json({error:'Não é permitido alterar seu próprio perfil.'});
 // Validação institucional HUMANA: o domínio de e-mail não é prova de vínculo.
 const {data,error}=await req.db.from('user_roles').update({role,assigned_at:new Date().toISOString()}).eq('user_id',req.params.id).select('*');
 if(error)return dbError(res,error,'Não foi possível alterar a permissão.');
 if(!data?.length)return res.status(403).json({error:'A operação requer administrador e validação institucional.'});
 const {data:profile}=await req.db.from('profiles').select('display_name,created_at').eq('id',req.params.id).maybeSingle();
 res.json({user:{id:req.params.id,name:profile?.display_name||'',email:'',role,createdAt:profile?.created_at}});
}
