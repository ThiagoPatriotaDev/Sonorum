import {InlineLoading} from '../components/PageLoading.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { CommunityApi } from '../services/communityApi.js';
import { assertSupabase } from '../services/supabaseClient.js';
import '../styles/assets.css';
import { instrumentCover, CoverImage } from '../components/ContentCover.jsx';
import Pagination from '../components/Pagination.jsx';

const ZONE = 'America/Recife';
const OPERATORS = ['staff','coordinator','admin'];
const CONDITIONS = [
  ['excellent','Excelente'], ['good','Bom'], ['fair','Regular'], ['needs_repair','Precisa de reparo']
];
const CONDITIONS_LABEL = Object.fromEntries(CONDITIONS);
const STATUSES = { pending:'Aguardando',approved:'Aprovado',checked_out:'Retirado',returned:'Devolvido',rejected:'Recusado',cancelled:'Cancelado' };
const EMPTY = { asset_code:'',name:'',category:'',conservation:'good',photo_url:'',location:'',description:'',status:'available' };
const dateText = value => value ? new Intl.DateTimeFormat('pt-BR',{timeZone:ZONE,day:'2-digit',month:'short',year:'numeric'}).format(new Date(value)) : '—';
const datetimeText = value => value ? new Intl.DateTimeFormat('pt-BR',{timeZone:ZONE,day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value)) : '—';
function todayRecife(){const parts=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));return `${v.year}-${v.month}-${v.day}`;}
function statusLabel(status){return STATUSES[status]||status;}
function datePlusDays(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function isActiveLoan(status){return ['approved','checked_out'].includes(status);}
function Availability({asset,busy}){
  const available=asset.status==='available'&&!busy;
  return <span className={`assets-availability ${available?'is-available':'is-unavailable'}`}><i/> {asset.status==='maintenance'?'Em manutenção':asset.status==='inactive'?'Fora de uso':busy?'Em empréstimo':'Disponível'}</span>;
}
function AssetArt({asset}){
  return <div className="assets-photo"><CoverImage src={asset.photo_url} fallback={instrumentCover(asset)} alt={`Imagem de ${asset.name}`} />{(!asset.photo_url||/\/images\/(instruments|acervo)\//.test(asset.photo_url))&&<span className="assets-illustration-label">Imagem ilustrativa</span>}<span className="assets-art-number">{asset.asset_code}</span></div>;
}
function InfoBox({children,type='info',onClose}){
  return <div className={`assets-alert assets-alert-${type}`} role={type==='error'?'alert':'status'}><span>{children}</span>{onClose&&<button type="button" aria-label="Dispensar aviso" onClick={onClose}>×</button>}</div>;
}
export default function InstrumentLoansPage({user,onOpenAuth,onNavigate,embedded=false}){
  const operator=embedded && OPERATORS.includes(user?.role);
  const student=user?.role==='student'&&!embedded;
  const canViewHistory=operator||student;
  const [tab,setTab]=useState(embedded?'inventory':'catalog');
  const [items,setItems]=useState([]);
  const [busyIds,setBusyIds]=useState([]);
  const [catalogPage,setCatalogPage]=useState(0);
  const [catalogTotal,setCatalogTotal]=useState(0);
  const [catalogCategories,setCatalogCategories]=useState([]);
  const [catalogMetrics,setCatalogMetrics]=useState({total:0,available:0,busy:0,my_active:0});
  const [catalogLoading,setCatalogLoading]=useState(Boolean(user));
  const [catalogError,setCatalogError]=useState('');
  const [debouncedSearch,setDebouncedSearch]=useState('');
  const [loans,setLoans]=useState([]);
  const [queueLoans,setQueueLoans]=useState([]);
  const [queueTotal,setQueueTotal]=useState(0);
  const [queuePage,setQueuePage]=useState(0);
  const [hasMoreQueue,setHasMoreQueue]=useState(false);
  const [loanPage,setLoanPage]=useState(0);
  const [hasMoreLoans,setHasMoreLoans]=useState(false);
  const [loadingMore,setLoadingMore]=useState(false);
  const [loading,setLoading]=useState(Boolean(user));
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [refreshIndex,setRefreshIndex]=useState(0);
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('all');
  const [availability,setAvailability]=useState('all');
  const [statusFilter,setStatusFilter]=useState('all');
  const [requested,setRequested]=useState(null);
  const [purpose,setPurpose]=useState('');
  const [requestedUntil,setRequestedUntil]=useState(todayRecife);
  const [editing,setEditing]=useState(null);
  const [assetDraft,setAssetDraft]=useState(EMPTY);
  const [photo,setPhoto]=useState(null);
  const [decision,setDecision]=useState(null);
  const [decisionDate,setDecisionDate]=useState(todayRecife);
  const [condition,setCondition]=useState('good');
  const [note,setNote]=useState('');
  const [focusedAsset,setFocusedAsset]=useState(null);
  const busySet=useMemo(()=>new Set(busyIds),[busyIds]);
  const byId=useMemo(()=>new Map(items.map(i=>[i.id,i])),[items]);
  const categories=catalogCategories;
  const isFree=item=>item.status==='available'&&!busySet.has(item.id);
  const canRequest=item=>student&&isFree(item)&&!item.own_pending;
  const requestLabel=item=>item.own_pending?'Pedido enviado':isFree(item)?'Solicitar empréstimo':'Indisponível';
  const filtered=items;
  const visibleLoans=operator?loans:loans.filter(l=>l.student_id===user?.id);
  const shownLoans=visibleLoans.filter(l=>statusFilter==='all'||l.status===statusFilter);
  const myActive=catalogMetrics.my_active||0;
  const queueCount=operator?queueTotal:0;
  const activeCount=catalogMetrics.busy||0;
  useEffect(()=>{const timer=setTimeout(()=>{setDebouncedSearch(search);setCatalogPage(0);},250);return()=>clearTimeout(timer);},[search]);
  useEffect(()=>{
    if(!user){setItems([]);setBusyIds([]);setCatalogMetrics({total:0,available:0,busy:0,my_active:0});setCatalogTotal(0);setCatalogCategories([]);setCatalogLoading(false);return;}
    let alive=true;setCatalogLoading(true);setCatalogError('');
    CommunityApi.getInstrumentAssets({page:catalogPage,search:debouncedSearch,category,availability})
      .then(result=>{if(!alive)return;const data=result.instruments||[];setItems(data);setBusyIds(data.filter(i=>i.is_busy).map(i=>i.id));setCatalogTotal(result.total||0);setCatalogCategories(result.categories||[]);setCatalogMetrics(result.metrics||{total:0,available:0,busy:0,my_active:0});if(catalogPage>0&&data.length===0)setCatalogPage(Math.max(0,Math.ceil((result.total||0)/12)-1));})
      .catch(err=>{if(alive){setItems([]);setCatalogError(err.message||'Falha ao carregar o acervo.');}})
      .finally(()=>{if(alive)setCatalogLoading(false);});
    return()=>{alive=false;};
  },[user?.id,user?.role,tab,catalogPage,debouncedSearch,category,availability,refreshIndex]);
  useEffect(()=>{if(!operator&&tab==='inventory')setTab('catalog');if(!operator&&tab==='queue')setTab('catalog');if(!canViewHistory&&tab==='requests')setTab('catalog');},[operator,canViewHistory,tab]);
  useEffect(()=>{
    if(!user){setLoans([]);setQueueLoans([]);setQueueTotal(0);setLoading(false);return;}
    let alive=true;
    setLoading(true);setError('');
    Promise.all([canViewHistory?CommunityApi.getInstrumentLoans(0):Promise.resolve({loans:[],has_more:false}),operator?CommunityApi.getInstrumentLoans(0,'pending'):Promise.resolve(null)])
      .then(([history,queue])=>{if(!alive)return;setLoans(operator?history.loans:history.loans.filter(l=>l.student_id===user.id));setLoanPage(0);setHasMoreLoans(history.has_more);setQueueLoans(queue?.loans||[]);setQueueTotal(queue?.total||0);setQueuePage(0);setHasMoreQueue(Boolean(queue?.has_more));})
      .catch(err=>{if(alive)setError(err.message||'Falha ao carregar o acervo.');})
      .finally(()=>alive&&setLoading(false));
    return()=>{alive=false;};
  },[user?.id,user?.role,operator,canViewHistory,refreshIndex]);
  useEffect(()=>{
    const anyModal=Boolean(requested||editing||decision||focusedAsset);
    if(!anyModal)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const closeOnEscape=event=>{if(event.key==='Escape'){
      setRequested(null);setEditing(null);setDecision(null);setFocusedAsset(null);
    }};
    document.addEventListener('keydown',closeOnEscape);
    return()=>{document.removeEventListener('keydown',closeOnEscape);document.body.style.overflow=previous;};
  },[requested,editing,decision,focusedAsset]);
  const reload=()=>setRefreshIndex(i=>i+1);
  async function loadMore(){
    if(!canViewHistory)return;
    setLoadingMore(true);setError('');
    const isQueue=tab==='queue';
    try{const result=await CommunityApi.getInstrumentLoans(isQueue?queuePage+1:loanPage+1,isQueue?'pending':'');
      if(isQueue){setQueueLoans(previous=>[...previous,...result.loans]);setQueuePage(result.page);setHasMoreQueue(result.has_more);}
      else{setLoans(previous=>[...previous,...(operator?result.loans:result.loans.filter(l=>l.student_id===user.id))]);setLoanPage(result.page);setHasMoreLoans(result.has_more);}
    }catch(err){setError(err.message);}finally{setLoadingMore(false);}
  }
  const resetFeedback=()=>{setError('');setNotice('');};
  function requestAsset(item){if(!canRequest(item))return;resetFeedback();setPurpose('');setRequestedUntil(datePlusDays(todayRecife(),7));setRequested(item);}
  async function submitRequest(event){
    event.preventDefault();if(!student||!requested)return;resetFeedback();
    if(purpose.trim().length<5){setError('Explique a finalidade do empréstimo (mínimo de cinco caracteres).');return;}
    setSaving(true);
    try {await CommunityApi.requestInstrumentLoan({instrument_id:requested.id,purpose:purpose.trim(),requested_until:requestedUntil});setRequested(null);setNotice('Pedido enviado. A equipe vai analisar sua solicitação.');setTab('requests');reload();}
    catch(e){setError(e.message);}finally{setSaving(false);}
  }
  function openEditor(asset=null){if(!operator)return;resetFeedback();setEditing(asset||'new');setAssetDraft(asset?{...asset}:{...EMPTY});setPhoto(null);}
  async function saveAsset(event){
    event.preventDefault();if(!operator)return;resetFeedback();
    if(!assetDraft.asset_code.trim()||!assetDraft.name.trim()||!assetDraft.category.trim()){setError('Preencha o patrimônio, nome e categoria.');return;}
    setSaving(true);
    try{
      let payload={...assetDraft};
      if(photo){
        if(!['image/jpeg','image/png','image/webp'].includes(photo.type)||photo.size>2097152)throw Error('Escolha JPG, PNG ou WebP de até 2 MB.');
        const extension=photo.type==='image/png'?'png':photo.type==='image/webp'?'webp':'jpg';
        const name=`assets/${crypto.randomUUID()}.${extension}`;
        const client=assertSupabase();
        const upload=await client.storage.from('sonorum-instruments').upload(name,photo,{contentType:photo.type,upsert:false});
        if(upload.error)throw Error('Não foi possível enviar a foto. Confira a configuração do Storage no Supabase.');
        payload.photo_url=client.storage.from('sonorum-instruments').getPublicUrl(name).data.publicUrl;
      }
      if(editing==='new')await CommunityApi.createInstrumentAsset(payload);
      else await CommunityApi.updateInstrumentAsset(editing.id,payload);
      setEditing(null);setNotice(editing==='new'?'Instrumento cadastrado com sucesso.':'Cadastro patrimonial atualizado.');reload();
    }catch(e){setError(e.message);}finally{setSaving(false);}
  }
  function openDecision(loan,status){if(!operator&&!(student&&loan.student_id===user.id&&status==='cancelled'))return;resetFeedback();setDecision({loan,status});setDecisionDate(loan.requested_until||todayRecife());setCondition(loan.checkout_condition||byId.get(loan.instrument_id)?.conservation||'good');setNote('');}
  async function confirmDecision(event){
    event.preventDefault();if(!decision)return;
    const {loan,status}=decision;
    if(!operator&&!(student&&loan.student_id===user.id&&status==='cancelled'))return;
    resetFeedback();setSaving(true);
    try{
      const payload={status};
      if(status==='approved')payload.due_date=decisionDate;
      if(status==='rejected'||status==='cancelled')payload.reason=note.trim();
      if(status==='checked_out'||status==='returned'){payload.condition=condition;payload.note=note.trim();}
      await CommunityApi.changeInstrumentLoan(loan.id,payload);
      setDecision(null);
      setNotice({approved:'Pedido aprovado. A retirada precisa ser registrada.',rejected:'Pedido recusado com justificativa.',cancelled:'Solicitação cancelada.',checked_out:'Retirada e inspeção registradas.',returned:'Devolução e conferência registradas.'}[status]);
      reload();
    }catch(e){setError(e.message);}finally{setSaving(false);}
  }
  const navTabs=operator?[
    ['catalog','Catálogo'],['queue',`Fila de pedidos${queueCount?` (${queueCount})`:''}`],['requests','Histórico'],['inventory','Gestão do acervo']
  ]:[['catalog','Catálogo'],...(student?[['requests',`Meus empréstimos${myActive?` (${myActive})`:''}`]]:[])];
  return <div className="assets-page">
    <section className="assets-hero">
      <div className="assets-hero-inner"><div className="assets-overline">SONORUM / ACERVO & EMPRÉSTIMOS <span>RF10—RF12</span></div>
      <div className="assets-hero-grid"><div><h1>Acervo de instrumentos.</h1><p>Conheça os instrumentos do curso, solicite empréstimos e acompanhe suas movimentações.</p>
        <div className="assets-hero-actions"><button type="button" onClick={()=>document.getElementById('assets-content')?.scrollIntoView({behavior:'smooth'})}>Explorar acervo <span>↓</span></button><button type="button" className="assets-hero-link" onClick={()=>onNavigate('salas')}>Reservar uma sala ↗</button></div></div>
        <div className="assets-hero-art" aria-hidden="true"><div className="assets-hero-rings"><i/><i/><i/></div><strong>𝄞</strong><span>ACERVO<br/>MUSICAL</span><small>01 / UM EXEMPLAR, UM HISTÓRICO</small></div></div>
      </div>
    </section>
    <div className="assets-body" id="assets-content">
      {!user ? <div className="assets-guest"><span className="assets-overline">ÁREA DO CURSO</span><h2>O acervo está a um login de distância.</h2><p>Entre com sua conta para consultar instrumentos e acompanhar solicitações. As solicitações são analisadas pela equipe responsável.</p><button className="assets-btn" onClick={onOpenAuth}>Entrar no Sonorum ↗</button></div> : <>
        <div className="assets-metrics"><div><small>EXEMPLARES</small><strong>{String(catalogMetrics.total||0).padStart(2,'0')}</strong><span>Exemplares visíveis no acervo</span></div><div><small>DISPONÍVEIS</small><strong>{String(catalogMetrics.available||0).padStart(2,'0')}</strong><span>Prontos para solicitar</span></div>{canViewHistory&&<div><small>{operator?'SOLICITAÇÕES PENDENTES':'MEUS PEDIDOS ATIVOS'}</small><strong>{(operator?queueCount:myActive).toString().padStart(2,'0')}</strong><span>{operator?'Aguardando análise':'Incluindo pedidos pendentes'}</span></div>}<div><small>EM CIRCULAÇÃO</small><strong>{activeCount.toString().padStart(2,'0')}</strong><span>Aprovados ou retirados</span></div></div>
        <div className="assets-section-nav" role="tablist" aria-label="Navegação do acervo">{navTabs.map(([id,label])=><button key={id} type="button" role="tab" aria-selected={tab===id} className={tab===id?'is-selected':''} onClick={()=>{setTab(id);setCatalogPage(0);setSearch('');setDebouncedSearch('');setCategory('all');setAvailability('all');resetFeedback();}}>{label}</button>)}<button type="button" className="assets-refresh" onClick={reload} disabled={loading||catalogLoading}>↻ <span>Atualizar</span></button></div>
        {notice&&<InfoBox onClose={()=>setNotice('')}>{notice}</InfoBox>}
        {error&&<InfoBox type="error" onClose={()=>setError('')}>{error}</InfoBox>}
        {loading&&<InlineLoading className="assets-loading">Atualizando catálogo e movimentações…</InlineLoading>}
        {tab==='catalog' && !loading && (
          <section className="assets-catalog"><div className="assets-section-title"><div><span className="assets-overline">COLEÇÃO DO CURSO</span><h2>Instrumentos e histórias.</h2><p>O patrimônio identifica o exemplar físico. A categoria indica o tipo de instrumento.</p></div><span>{catalogTotal} {catalogTotal===1?'exemplar':'exemplares'}</span></div>
          <div className="assets-filters"><label className="assets-search">Buscar no acervo<input aria-label="Buscar por instrumento, patrimônio ou local" placeholder="Busque pelo nome, patrimônio ou local..." value={search} onChange={e=>setSearch(e.target.value)}/></label><label>Categoria<select value={category} onChange={e=>{setCatalogPage(0);setCategory(e.target.value);}}><option value="all">Todas as categorias</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label><label>Disponibilidade<select value={availability} onChange={e=>{setCatalogPage(0);setAvailability(e.target.value);}}><option value="all">Todos os exemplares</option><option value="free">Disponíveis</option><option value="busy">Indisponíveis</option></select></label></div>
          {catalogLoading?<InlineLoading>Carregando instrumentos…</InlineLoading>:catalogError?<InfoBox type="error">{catalogError} <button className="assets-btn-secondary" onClick={reload}>Tentar novamente</button></InfoBox>:filtered.length?<div className="assets-grid">{filtered.map((asset,index)=><article className="assets-card" key={asset.id}><AssetArt asset={asset}/><div className="assets-card-body"><div className="assets-card-top"><span className="assets-card-category">{asset.category}</span><span className="assets-card-index">{String(catalogPage*12+index+1).padStart(2,'0')}</span></div><h3>{asset.name}</h3><p>{asset.location||'Local não informado'} <span>·</span> {CONDITIONS_LABEL[asset.conservation]}</p><Availability asset={asset} busy={busySet.has(asset.id)}/><div className="assets-card-actions"><button className="assets-card-more" onClick={()=>setFocusedAsset(asset)}>Detalhes ↗</button>{student&&<button className="assets-card-request" disabled={!canRequest(asset)} onClick={()=>requestAsset(asset)}>{requestLabel(asset)}</button>}</div></div></article>)}</div>:<div className="assets-empty"><span>♩</span><h3>Nenhum instrumento encontrado.</h3><p>Experimente outros filtros ou solicite ao setor responsável o cadastro do acervo.</p></div>}
          {!catalogLoading && !catalogError && (
            <Pagination
              page={catalogPage}
              total={catalogTotal}
              size={12}
              onChange={setCatalogPage}
            />
          )}
          {student && (
            <div className="assets-request-guide">
              <div>
                <strong>Escolha seu instrumento e envie o pedido</strong>
                <p>A solicitação será vinculada à sua conta. Informe a finalidade e o prazo pretendido; acompanhe o andamento em Meus empréstimos.</p>
              </div>
              <button className="assets-btn-secondary" onClick={()=>setTab('requests')}>Meus empréstimos ↗</button>
            </div>
          )}
          {!student && !embedded && (
            <div className="assets-request-guide">
              <div>
                <strong>Empréstimos para estudantes</strong>
                <p>Seu perfil atual permite consultar o acervo. Os pedidos são enviados por contas de estudante; a gestão é feita no painel administrativo.</p>
              </div>
            </div>
          )}
        </section>
        )}
        {canViewHistory&&!loading&&['requests','queue'].includes(tab)&&<section className="assets-history"><div className="assets-section-title"><div><span className="assets-overline">{operator?'MOVIMENTAÇÕES PATRIMONIAIS':'SEU HISTÓRICO PESSOAL'}</span><h2>{tab==='queue'?'Solicitações para análise.':operator?'Histórico de empréstimos.':'Meus empréstimos.'}</h2><p>{operator?'As etapas ficam registradas, sem exclusão de empréstimos concluídos.':'Acompanhe a análise do pedido e a condição registrada na retirada e devolução.'}</p></div></div>
          <div className="assets-filters"><label>Situação<select value={tab==='queue'?'pending':statusFilter} disabled={tab==='queue'} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todas</option>{Object.entries(STATUSES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
          <div className="assets-loan-list">{(tab==='queue'?queueLoans:shownLoans).map(loan=>{
            const asset=loan.instrument||byId.get(loan.instrument_id);
            return <article className="assets-loan" key={loan.id}><div className="assets-loan-head"><span className="assets-loan-code">{asset?.asset_code||'PATRIMÔNIO'}</span><span className={`assets-status assets-status-${loan.status}`}>{statusLabel(loan.status)}</span></div><div className="assets-loan-main"><div><h3>{asset?.name||'Instrumento cadastrado'}</h3><p>{operator?<><strong>{loan.student_name||'Estudante'}</strong> · </>:null}{loan.purpose}</p></div><span className="assets-loan-date">Solicitado {dateText(loan.created_at)}</span></div><div className="assets-loan-details"><span>Prazo solicitado <strong>{loan.requested_until?.split('-').reverse().join('/')||'—'}</strong></span><span>Prazo aprovado <strong>{datetimeText(loan.due_at)}</strong></span>{loan.checked_out_at&&<span>Retirada <strong>{datetimeText(loan.checked_out_at)}</strong></span>}{loan.returned_at&&<span>Devolução <strong>{datetimeText(loan.returned_at)}</strong></span>}{loan.checkout_condition&&<span>Estado na retirada <strong>{CONDITIONS_LABEL[loan.checkout_condition]}</strong></span>}{loan.return_condition&&<span>Estado na devolução <strong>{CONDITIONS_LABEL[loan.return_condition]}</strong></span>}</div>{loan.decision_note&&<p className="assets-decision-note">Justificativa: {loan.decision_note}</p>}{loan.checkout_note&&<p className="assets-decision-note">Inspeção na retirada: {loan.checkout_note}</p>}{loan.return_note&&<p className="assets-decision-note">Conferência na devolução: {loan.return_note}</p>}
              <div className="assets-loan-actions">{loan.status==='pending'&&operator&&<><button className="assets-btn" onClick={()=>openDecision(loan,'approved')}>Aprovar pedido</button><button className="assets-btn-secondary" onClick={()=>openDecision(loan,'rejected')}>Recusar</button></>}{loan.status==='pending'&&student&&<button className="assets-btn-secondary" onClick={()=>openDecision(loan,'cancelled')}>Cancelar pedido</button>}{loan.status==='approved'&&operator&&<button className="assets-btn" onClick={()=>openDecision(loan,'checked_out')}>Registrar retirada →</button>}{loan.status==='checked_out'&&operator&&<button className="assets-btn" onClick={()=>openDecision(loan,'returned')}>Conferir devolução →</button>}</div>
            </article>;
          })}{!(tab==='queue'?queueLoans.length:shownLoans.length)&&<div className="assets-empty"><span>♬</span><h3>Nenhum pedido por aqui.</h3><p>{tab==='queue'?'A fila está em dia. Novas solicitações aparecem aqui.':'Quando houver solicitações, você acompanhará todas as etapas neste espaço.'}</p></div>}</div>{(tab==='queue'?hasMoreQueue:hasMoreLoans)&&<button type="button" className="assets-load-more" onClick={loadMore} disabled={loadingMore}>{loadingMore?'Carregando…':'Carregar movimentações anteriores ↓'}</button>}
        </section>}
        {tab==='inventory'&&operator&&!loading&&<section className="assets-inventory"><div className="assets-section-title"><div><span className="assets-overline">ADMINISTRAÇÃO / CONTROLE PATRIMONIAL</span><h2>Um cadastro para cada peça.</h2><p>Registre a foto e o estado de conservação. Instrumentos em manutenção não recebem novos pedidos.</p></div><button className="assets-btn" onClick={()=>openEditor()}>＋ Cadastrar instrumento</button></div>{catalogLoading?<InlineLoading>Carregando acervo…</InlineLoading>:catalogError?<InfoBox type="error">{catalogError}</InfoBox>:<div className="assets-inventory-list">{items.map(asset=><div key={asset.id}><strong>{asset.asset_code}</strong><div><b>{asset.name}</b><small>{asset.category} · {asset.location||'Local não informado'} · {CONDITIONS_LABEL[asset.conservation]}</small></div><Availability asset={asset} busy={busySet.has(asset.id)}/><button className="assets-btn-secondary" onClick={()=>openEditor(asset)}>Editar ↗</button></div>)}</div>}{!catalogLoading&&!catalogError&&<>{!items.length&&<div className="assets-empty">Seu acervo ainda não tem instrumentos. Cadastre o primeiro exemplar.</div>}<Pagination page={catalogPage} total={catalogTotal} size={12} onChange={setCatalogPage}/></>}</section>}
      </>}
    </div>
    {focusedAsset&&<div className="assets-backdrop" onMouseDown={e=>e.currentTarget===e.target&&setFocusedAsset(null)}><section className="assets-dialog assets-detail" role="dialog" aria-modal="true" aria-labelledby="assets-detail-title"><button className="assets-close" onClick={()=>setFocusedAsset(null)} aria-label="Fechar detalhes">×</button><AssetArt asset={focusedAsset}/><span className="assets-overline">FICHA PATRIMONIAL / {focusedAsset.asset_code}</span><h2 id="assets-detail-title">{focusedAsset.name}</h2><dl><div><dt>Categoria</dt><dd>{focusedAsset.category}</dd></div><div><dt>Conservação</dt><dd>{CONDITIONS_LABEL[focusedAsset.conservation]}</dd></div><div><dt>Local</dt><dd>{focusedAsset.location||'A definir'}</dd></div></dl><p>{focusedAsset.description||'Sem observações adicionais sobre este exemplar.'}</p><Availability asset={focusedAsset} busy={busySet.has(focusedAsset.id)}/><div className="assets-dialog-buttons"><button className="assets-btn-secondary" onClick={()=>setFocusedAsset(null)}>Voltar</button>{student&&<button className="assets-btn" disabled={!canRequest(focusedAsset)} onClick={()=>{const a=focusedAsset;setFocusedAsset(null);requestAsset(a);}}>{requestLabel(focusedAsset)}</button>}</div></section></div>}
    {student&&requested&&<div className="assets-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setRequested(null)}><form onSubmit={submitRequest} className="assets-dialog" role="dialog" aria-modal="true" aria-labelledby="assets-request-title"><button className="assets-close" type="button" onClick={()=>setRequested(null)} aria-label="Fechar">×</button><span className="assets-overline">PEDIDO DE EMPRÉSTIMO</span><h2 id="assets-request-title">{requested.name}</h2>{error&&<InfoBox type="error">{error}</InfoBox>}<AssetArt asset={requested}/><p>Patrimônio {requested.asset_code}. O pedido será analisado pela equipe antes da retirada.</p><div className="assets-request-account"><span>Solicitante</span><strong>{user.name}</strong><small>{user.email}</small><span>Vinculado automaticamente à sua conta.</span></div><label>Finalidade<textarea autoFocus required minLength={5} maxLength={500} rows={4} value={purpose} onChange={e=>setPurpose(e.target.value)} placeholder="Ex.: estudo individual, ensaio ou atividade da disciplina"/></label><label>Data pretendida para devolução<input required type="date" value={requestedUntil} min={todayRecife()} max={datePlusDays(todayRecife(),180)} onChange={e=>setRequestedUntil(e.target.value)}/></label><div className="assets-dialog-buttons"><button type="button" className="assets-btn-secondary" onClick={()=>setRequested(null)}>Voltar</button><button type="submit" className="assets-btn" disabled={saving}>{saving?'Enviando...':'Enviar solicitação ↗'}</button></div></form></div>}
    {operator&&editing&&<div className="assets-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setEditing(null)}><form onSubmit={saveAsset} className="assets-dialog assets-dialog-wide" role="dialog" aria-modal="true" aria-labelledby="assets-edit-title"><button type="button" className="assets-close" onClick={()=>setEditing(null)} aria-label="Fechar">×</button><span className="assets-overline">CONTROLE DE PATRIMÔNIO</span><h2 id="assets-edit-title">{editing==='new'?'Cadastrar exemplar.':'Editar exemplar.'}</h2>{error&&<InfoBox type="error">{error}</InfoBox>}<div className="assets-form-grid"><label>Código de patrimônio<input required minLength={3} maxLength={45} value={assetDraft.asset_code} onChange={e=>setAssetDraft({...assetDraft,asset_code:e.target.value})} placeholder="MUS-00042"/></label><label>Categoria<input required minLength={2} maxLength={75} list="assets-categories" value={assetDraft.category} onChange={e=>setAssetDraft({...assetDraft,category:e.target.value})} placeholder="Violão"/><datalist id="assets-categories">{['Violão','Piano','Teclado','Violino','Flauta','Saxofone','Bateria','Baixo','Microfone','Outros'].map(c=><option key={c} value={c}/>)}</datalist></label><label>Nome do exemplar<input required minLength={2} maxLength={120} value={assetDraft.name} onChange={e=>setAssetDraft({...assetDraft,name:e.target.value})} placeholder="Violão clássico de estudo"/></label><label>Localização<input maxLength={140} value={assetDraft.location} onChange={e=>setAssetDraft({...assetDraft,location:e.target.value})} placeholder="Sala de instrumentos / armário 02"/></label><label>Conservação<select value={assetDraft.conservation} onChange={e=>setAssetDraft({...assetDraft,conservation:e.target.value})}>{CONDITIONS.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label>Situação<select value={assetDraft.status} onChange={e=>setAssetDraft({...assetDraft,status:e.target.value})}><option value="available">Disponível</option><option value="maintenance">Em manutenção</option><option value="inactive">Fora de uso</option></select></label></div><label>Observações<textarea rows={3} maxLength={700} value={assetDraft.description} onChange={e=>setAssetDraft({...assetDraft,description:e.target.value})}/></label><div className="assets-photo-editor"><label>Foto do instrumento (JPG, PNG, WebP; até 2 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/></label><label>Ou link HTTPS da foto<input type="url" placeholder="https://..." value={assetDraft.photo_url||''} onChange={e=>setAssetDraft({...assetDraft,photo_url:e.target.value})}/></label></div><div className="assets-dialog-buttons"><button type="button" className="assets-btn-secondary" onClick={()=>setEditing(null)}>Cancelar</button><button type="submit" className="assets-btn" disabled={saving}>{saving?'Salvando...':'Salvar no acervo ↗'}</button></div></form></div>}
    {canViewHistory&&decision&&<div className="assets-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setDecision(null)}><form onSubmit={confirmDecision} className="assets-dialog" role="dialog" aria-modal="true" aria-labelledby="assets-decision-title"><button type="button" className="assets-close" onClick={()=>setDecision(null)} aria-label="Fechar">×</button><span className="assets-overline">MOVIMENTAÇÃO PATRIMONIAL</span><h2 id="assets-decision-title">{{approved:'Aprovar empréstimo.',rejected:'Recusar solicitação.',cancelled:'Cancelar solicitação.',checked_out:'Registrar retirada.',returned:'Conferir devolução.'}[decision.status]}</h2>{error&&<InfoBox type="error">{error}</InfoBox>}<p>{(decision.loan.instrument||byId.get(decision.loan.instrument_id))?.name||'Exemplar'} · Registro permanente no histórico da conta.</p>{decision.status==='approved'&&<label>Prazo autorizado de devolução<input required type="date" min={todayRecife()} max={datePlusDays(todayRecife(),179)} value={decisionDate} onChange={e=>setDecisionDate(e.target.value)}/></label>}{['checked_out','returned'].includes(decision.status)&&<label>Condição conferida<select value={condition} onChange={e=>setCondition(e.target.value)}>{CONDITIONS.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>}{['checked_out','returned','cancelled','rejected'].includes(decision.status)&&<label>{['rejected','cancelled'].includes(decision.status)?'Justificativa':'Observações da inspeção'}<textarea autoFocus rows={4} maxLength={700} required={decision.status==='rejected'||(decision.status==='cancelled'&&operator)} minLength={decision.status==='rejected'||(decision.status==='cancelled'&&operator)?5:undefined} placeholder="Registre o motivo ou detalhes verificados no instrumento." value={note} onChange={e=>setNote(e.target.value)}/></label>}<div className="assets-dialog-buttons"><button type="button" className="assets-btn-secondary" onClick={()=>setDecision(null)}>Voltar</button><button type="submit" className="assets-btn" disabled={saving}>{saving?'Registrando...':'Confirmar e registrar'}</button></div></form></div>}
    <footer className="assets-footer"><strong>sonorum.</strong><span>CONTROLE DE ACERVO · O SOM EM BOAS MÃOS</span><button onClick={()=>onNavigate('inicio')}>Voltar ao início ↗</button></footer>
  </div>;
}
