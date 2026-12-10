import {InlineLoading} from '../components/PageLoading.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { CommunityApi } from '../services/communityApi.js';
import { recifeLocalToUtc as localToUtc, intervalsOverlap as intersects, isValidReservationInterval } from '../utils/roomTime.js';
import '../styles/rooms.css';
import CommunityCalendar from '../components/CommunityCalendar.jsx';
import {calendarRange,demoEntries} from '../utils/calendarTime.js';

const ZONE = 'America/Recife';
const canOperate = role => ['staff','coordinator','admin'].includes(role);
const FULL_FORMAT = new Intl.DateTimeFormat('pt-BR',{timeZone:ZONE,day:'2-digit',month:'long',year:'numeric'});
const TIME_FORMAT = new Intl.DateTimeFormat('pt-BR',{timeZone:ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function todayRecife(){
  const items=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const parts=Object.fromEntries(items.map(({type,value})=>[type,value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
function shiftDate(value,n){const d=new Date(value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
// America/Recife is UTC-03 year-round for the future scheduling window (no DST in Brazil).
// All values sent to the API are UTC ISO timestamps; all user-facing dates are Recife-local.
function fmtDate(iso){return FULL_FORMAT.format(new Date(iso));}
function fmtTime(iso){return TIME_FORMAT.format(new Date(iso));}
function statusLabel(value){return {pending:'Aguardando',approved:'Confirmada',rejected:'Recusada',cancelled:'Cancelada',completed:'Concluída'}[value]||value;}
function RoomGlyph(){return <svg viewBox="0 0 88 88" fill="none" aria-hidden="true"><rect x="13" y="17" width="61" height="51" rx="5" stroke="currentColor" strokeWidth="1.5"/><path d="M32 68V33a4 4 0 014-4h17a4 4 0 014 4v35M18 78h52" stroke="currentColor" strokeWidth="1.5"/><circle cx="48" cy="50" r="2" fill="currentColor"/><path d="M16 43h14m29 0h12" stroke="currentColor" strokeWidth="1.5"/></svg>}
const emptyRoom={code:'',name:'',capacity:12,location:'',equipment:'',active:true};

export default function RoomReservationsPage({user,onOpenAuth,onNavigate,embedded=false}){
  const operator=embedded && canOperate(user?.role);
  const student=user?.role==='student' && !embedded;
  const canViewHistory=operator||student;
  const [tab,setTab]=useState(embedded?'gestao':'agenda');
  useEffect(()=>{if(!operator&&(tab==='gestao'||(tab==='pedidos'&&!student)))setTab('agenda');},[operator,student,tab]);
  const [rooms,setRooms]=useState([]);
  const [reservations,setReservations]=useState([]);
  const [calendarSlots,setCalendarSlots]=useState([]);
  const [view,setView]=useState(()=>window.innerWidth<=760?'day':'week');
  const [demo,setDemo]=useState(false);
  const [calendarLoading,setCalendarLoading]=useState(false);
  const [calendarError,setCalendarError]=useState('');
  const [calendarKey,setCalendarKey]=useState('');
  const [roomId,setRoomId]=useState('');
  const [day,setDay]=useState(todayRecife);
  const [fromTime,setFromTime]=useState('14:00');
  const [toTime,setToTime]=useState('15:00');
  const [purpose,setPurpose]=useState('');
  const [statusFilter,setStatusFilter]=useState('all');
  const [roomFilter,setRoomFilter]=useState('all');
  const [formRoom,setFormRoom]=useState(null);
  const [reasonFor,setReasonFor]=useState(null);
  const [reason,setReason]=useState('');
  const [pending,setPending]=useState(false);
  const [loading,setLoading]=useState(Boolean(user));
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [revision,setRevision]=useState(0);
  const selectedRoom=rooms.find(room=>room.id===roomId&&room.active);
  const [anchor,setAnchor]=useState(todayRecife);
  const range=useMemo(()=>calendarRange(anchor,view),[anchor,view]);
  const slotKey=`${user?.id}|${roomId}|${range.from}|${range.to}|${revision}`;
  const calendarReady=!!user&&!demo&&!!selectedRoom&&calendarKey===slotKey&&!calendarLoading&&!calendarError;
  const dayInRange=range.days.includes(day);

  useEffect(()=>{
    if(!user){setRooms([]);setReservations([]);setLoading(false);return;}
    let valid=true;
    setLoading(true);setError('');
    Promise.all([CommunityApi.getRooms(),canViewHistory?CommunityApi.roomReservations():Promise.resolve([])]).then(([rs,res])=>{
      if(!valid)return;setRooms(rs);setReservations(operator?res:res.filter(x=>x.student_id===user.id));
      setRoomId(id=>rs.some(x=>x.id===id&&x.active)?id:(rs.find(x=>x.active)?.id||''));
    }).catch(err=>valid&&setError(err.message)).finally(()=>valid&&setLoading(false));
    return()=>{valid=false;};
  },[user?.id,user?.role,operator,canViewHistory,revision]);

  useEffect(()=>{
    setCalendarSlots([]);setCalendarKey('');setCalendarError('');
    if(!user||!selectedRoom||demo){setCalendarLoading(false);return;}
    let valid=true;setCalendarLoading(true);
    CommunityApi.roomBusySlots(roomId,range.from,range.to).then(slots=>{if(valid){setCalendarSlots(slots||[]);setCalendarKey(slotKey);}}).catch(err=>valid&&setCalendarError(err.message)).finally(()=>valid&&setCalendarLoading(false));
    return()=>{valid=false;};
  },[user?.id,selectedRoom?.id,range.from,range.to,demo,revision]);
  const realSlots=calendarReady?calendarSlots:[];
  const busyEntries=realSlots.map((slot,i)=>({id:`${roomId}-${slot.starts_at}-${i}`,title:'Reservada',location:`${selectedRoom?.code||''} · ${selectedRoom?.name||''}`,category:'room',start:slot.starts_at,end:slot.ends_at,description:'Ocupação confirmada. Dados pessoais e finalidade não são exibidos no calendário.'}));
  const entries=demo?demoEntries(anchor,'rooms',view):busyEntries;
  function selectSlot(date,time){
    if(!calendarReady||demo||operator||user?.role!=='student')return;
    setDay(date);
    if(time){setFromTime(time);const h=Number(time.slice(0,2));setToTime(h===23?'23:45':`${String(h+1).padStart(2,'0')}:00`);}
    if(time)document.getElementById('cc-request-form')?.scrollIntoView({block:'nearest',behavior:'auto'});
  }
  const requestedSlot=useMemo(()=>{
    try {const a=localToUtc(day,fromTime),b=localToUtc(day,toTime);return {starts_at:a,ends_at:b};}catch{return null;}
  },[day,fromTime,toTime]);
  const overlapping=Boolean(requestedSlot&&realSlots.some(slot=>intersects(slot,requestedSlot)));
  const invalidWindow=!isValidReservationInterval(requestedSlot);
  const busyToday=realSlots.filter(slot=>intersects(slot,{starts_at:localToUtc(day,'00:00'),ends_at:localToUtc(shiftDate(day,1),'00:00')}));
  const visibleReservations=operator?reservations:reservations.filter(r=>r.student_id===user?.id);
  const displayed=visibleReservations.filter(r=>(statusFilter==='all'||r.status===statusFilter)&&(roomFilter==='all'||r.room_id===roomFilter));
  const ordered=[...displayed].sort((a,b)=>statusFilter==='all'&&a.status==='pending'&&b.status!=='pending'?-1:statusFilter==='all'&&b.status==='pending'&&a.status!=='pending'?1:Date.parse(b.starts_at)-Date.parse(a.starts_at));
  const counts={pending:visibleReservations.filter(r=>r.status==='pending').length,approved:visibleReservations.filter(r=>r.status==='approved').length};
  const refresh=()=>setRevision(n=>n+1);
  async function submitReservation(e){
    e.preventDefault();setError('');setNotice('');
    if(!user){onOpenAuth?.();return;}
    if(demo||!calendarReady||!dayInRange||!selectedRoom||!student||invalidWindow||overlapping){setError('Escolha um horário futuro e livre, entre 30 minutos e 8 horas.');return;}
    if(purpose.trim().length<3){setError('Informe a finalidade da reserva.');return;}
    setPending(true);
    try {await CommunityApi.requestRoom({room_id:roomId,...requestedSlot,purpose:purpose.trim()});setPurpose('');setNotice('Solicitação enviada! A reserva ficará aguardando aprovação do servidor.');setTab('pedidos');refresh();}
    catch(err){setError(err.message);}
    finally{setPending(false);}
  }
  function beginDecision(item,status){
    if(!operator&&!(student&&item.student_id===user.id&&status==='cancelled'))return;
    if(status==='approved' || status==='completed')return applyDecision(item,status,'');
    setReasonFor({id:item.id,status});setReason('');setError('');setNotice('');
  }
  async function applyDecision(item,status,justification){
    if(!operator&&!(student&&status==='cancelled'&&reservations.some(r=>r.id===item.id&&r.student_id===user.id)))return;
    setPending(true);setError('');setNotice('');
    try{await CommunityApi.decideRoom(item.id,status,justification);setNotice(`Solicitação ${statusLabel(status).toLowerCase()} com sucesso.`);setReasonFor(null);setReason('');refresh();}
    catch(err){setError(err.message);}
    finally{setPending(false);}
  }
  async function saveRoom(e){
    e.preventDefault();if(!operator)return;setPending(true);setError('');setNotice('');
    try{
      const room=formRoom.id?await CommunityApi.updateRoom(formRoom.id,formRoom):await CommunityApi.createRoom(formRoom);
      setRoomId(room.id);setFormRoom(null);setNotice('Sala salva e disponível no catálogo.');refresh();
    }catch(err){setError(err.message);}finally{setPending(false);}
  }
  return <div className={`rooms-page${embedded?"":" rooms-public-compact"}`}>
    {!embedded&&<header className="cc-page-head"><div><span className="cc-eyebrow">COMUNIDADE / ESPAÇOS DE ESTUDO</span><h1>Reservas de salas</h1><p>Consulte a ocupação por horário e solicite um espaço para estudar. As solicitações são analisadas pela equipe responsável.</p></div></header>}
    <div className="rooms-body cc-rooms-body">
      <header className="rooms-section-bar"><div><span className="rooms-overline">{operator?'GESTÃO DE SALAS':'ESPAÇOS DE ESTUDO'}</span><h2>Agenda <em>inteligente.</em></h2><p>Horários apresentados em Recife (UTC−03). Disponibilidade e aprovações validadas pelo banco.</p></div>
        {user&&<div className="rooms-summary"><div><strong>{rooms.filter(r=>r.active).length.toString().padStart(2,'0')}</strong><span>SALAS ATIVAS</span></div>{canViewHistory&&<div><strong>{counts.pending.toString().padStart(2,'0')}</strong><span>{operator?'PARA ANALISAR':'AGUARDANDO'}</span></div>}</div>}
      </header>
      {!user?<><div className="rooms-guest-access"><div><h3>Entre para consultar e reservar salas.</h3><p>Faça login para ver a ocupação real e acompanhar suas solicitações.</p></div><button type="button" className="rooms-primary" onClick={onOpenAuth}>Entrar ou criar conta ↗</button><button type="button" className="cc-demo-toggle" aria-pressed={demo} onClick={()=>setDemo(v=>!v)}>{demo?'Ocultar exemplos':'Ver exemplos'}</button></div>{demo&&<p className="cc-demo-note">Exemplos fictícios, sem relação com salas reais ou reservas registradas.</p>}<CommunityCalendar anchor={anchor} view={view} onAnchor={setAnchor} onView={setView} entries={demo?entries:[]} demonstration={demo} locked={!demo} kind="rooms"/></>:<>
        <div className="rooms-tabs" role="tablist" aria-label="Seções das salas">
          <button role="tab" aria-selected={tab==='agenda'} className={tab==='agenda'?'active':''} onClick={()=>setTab('agenda')}>Explorar salas</button>
          {canViewHistory&&<button role="tab" aria-selected={tab==='pedidos'} className={tab==='pedidos'?'active':''} onClick={()=>setTab('pedidos')}>{operator?'Solicitações':'Minhas reservas'} {counts.pending>0&&<span>{counts.pending}</span>}</button>}
          {operator&&<button role="tab" aria-selected={tab==='gestao'} className={tab==='gestao'?'active':''} onClick={()=>setTab('gestao')}>Gerenciar espaços</button>}
        </div>
        {error&&<div className="rooms-alert error" role="alert"><span>!</span>{error}<button onClick={()=>setError('')} aria-label="Dispensar mensagem">×</button></div>}
        {notice&&<div className="rooms-alert success" role="status"><span>✓</span>{notice}<button onClick={()=>setNotice('')} aria-label="Dispensar mensagem">×</button></div>}
        {loading&&<InlineLoading className="rooms-progress">Carregando salas e reservas…</InlineLoading>}
        {tab==='agenda'&&<section aria-label="Agenda de salas">
          <div className="cc-filterbar"><label className="cc-search">Sala ou laboratório<select value={demo?'demo':roomId} disabled={demo} onChange={e=>{setRoomId(e.target.value);setNotice('');}}>{demo?<option value="demo">Laboratório A (exemplo)</option>:<><option value="">Selecione uma sala</option>{rooms.filter(r=>r.active).map(r=><option key={r.id} value={r.id}>{r.code} · {r.name}</option>)}</>}</select></label><button onClick={refresh} disabled={demo}>Atualizar ↻</button><button className="cc-demo-toggle" aria-pressed={demo} onClick={()=>setDemo(v=>!v)}>{demo?'Voltar às salas reais':'Ver exemplos'}</button>{operator&&<button onClick={()=>{setDemo(false);setTab('gestao');}}>Cadastrar laboratório +</button>}</div>
          {demo?<p className="cc-demo-note"><strong>Modo demonstração.</strong> Laboratório e reservas fictícios. Nenhuma operação será gravada. Volte às salas reais para consultar ou solicitar uma reserva.</p>:!selectedRoom?<p className="cc-demo-note">{loading?'Carregando catálogo…':'Nenhuma sala ativa disponível para consulta.'}</p>:null}
          <div className="cc-legend"><span className="cc-room"><i/>Ocupação confirmada</span><span>Horários sem marcação não garantem aprovação.</span></div>
          <CommunityCalendar anchor={anchor} view={view} onAnchor={d=>{setAnchor(d);if(view==='day'||!range.days.includes(d))setDay(d);}} onView={setView} entries={entries} loading={!demo&&(loading||!!selectedRoom&&(calendarLoading||(!calendarReady&&!calendarError)))} error={demo||loading?'':calendarError||(!selectedRoom?'Selecione uma sala ativa para consultar a ocupação.':'')} onRetry={refresh} onSelectSlot={!demo&&calendarReady&&student?selectSlot:undefined} selectedDay={demo?undefined:day} selectedSlot={!demo&&calendarReady&&dayInRange&&student?requestedSlot:undefined} demonstration={demo} kind="rooms"/>
          {!demo&&selectedRoom&&<div className="cc-room-tools"><div className="cc-room-summary"><span className="rooms-overline">ESPAÇO SELECIONADO</span><h3>{selectedRoom.code} · {selectedRoom.name}</h3><p>{selectedRoom.location||'Local não informado'} · {selectedRoom.capacity} lugares</p><p>{selectedRoom.equipment||'Equipamentos não informados.'}</p><div className="rooms-booked"><strong>Ocupação em {day.split('-').reverse().join('/')}</strong>{!calendarReady||!dayInRange?<p>Consulte o período para verificar disponibilidade.</p>:busyToday.length?busyToday.map((slot,i)=><div className="rooms-occupied" key={i}><span className="rooms-occupied-dot"/><strong>{fmtTime(slot.starts_at)} – {fmtTime(slot.ends_at)}</strong></div>):<p>Nenhum bloqueio aprovado encontrado.</p>}</div>{operator&&<button className="rooms-outline" onClick={()=>setTab('pedidos')}>Consultar solicitações ↗</button>}</div>
          {student&&<form id="cc-request-form" className="rooms-request-form" onSubmit={submitReservation}><div className="rooms-step-head"><span> SOLICITAR RESERVA</span><strong>{selectedRoom.code}</strong></div><div className="rooms-date-tools"><label>Data<input required type="date" min={todayRecife()} max={shiftDate(todayRecife(),120)} value={day} onChange={e=>{if(e.target.value){setDay(e.target.value);setAnchor(e.target.value);}}}/></label></div><div className="rooms-form-duo"><label>Início<input type="time" required step="900" value={fromTime} onChange={e=>setFromTime(e.target.value)}/></label><label>Término<input type="time" required step="900" value={toTime} onChange={e=>setToTime(e.target.value)}/></label></div><label>Finalidade<textarea maxLength={500} rows={3} value={purpose} onChange={e=>setPurpose(e.target.value)} placeholder="Ex.: ensaio para apresentação"/></label>{overlapping&&<p className="rooms-conflict" role="alert">Este intervalo sobrepõe uma reserva aprovada.</p>}{invalidWindow&&<p className="rooms-conflict">Selecione horário futuro de 30 minutos a 8 horas.</p>}{!dayInRange&&<button type="button" className="rooms-outline" onClick={()=>setAnchor(day)}>Consultar a data selecionada</button>}<button disabled={pending||!calendarReady||!dayInRange||invalidWindow||overlapping||purpose.trim().length<3} className="rooms-primary" type="submit">{pending?'Enviando...':'Solicitar reserva'}<span>↗</span></button><small>O pedido ficará aguardando aprovação. O banco de dados verifica conflitos na aprovação.</small></form>}</div>}
        </section>}
        {tab==='pedidos'&&canViewHistory&&!loading&&<section className="rooms-requests"><header className="rooms-requests-header"><div><span className="rooms-overline">{operator?'CENTRAL DE APROVAÇÃO':'ACOMPANHAMENTO'}</span><h2>{operator?'Pedidos em análise.':'Suas solicitações.'}</h2><p>{operator?'Analise a finalidade e registre sua decisão.':'Confira o status, os horários e o histórico de cada pedido.'}</p></div><button onClick={refresh} className="rooms-outline">Atualizar ↻</button></header>
          <div className="rooms-filters"><label>Situação<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>{[['all','Todas'],['pending','Aguardando'],['approved','Confirmadas'],['rejected','Recusadas'],['cancelled','Canceladas'],['completed','Concluídas']].map(([v,t])=><option value={v} key={v}>{t}</option>)}</select></label><label>Sala<select value={roomFilter} onChange={e=>setRoomFilter(e.target.value)}><option value="all">Todas as salas</option>{rooms.map(r=><option key={r.id} value={r.id}>{r.code} · {r.name}</option>)}</select></label><span>{ordered.length} registro(s)</span></div>
          {!ordered.length?<div className="rooms-no-result"><span className="rooms-empty-note">♩</span><h3>Nenhuma solicitação por aqui.</h3><p>Quando houver pedidos, eles aparecerão nesta seção.</p></div>:<div className="rooms-reservation-list">{ordered.map(item=>{
            const room=rooms.find(r=>r.id===item.room_id);
            const canCancel=['pending','approved'].includes(item.status) && (operator|| (item.student_id===user.id&&(item.status==='pending'||Date.parse(item.starts_at)>Date.now())));
            return <article className="rooms-request-item" key={item.id}><div className="rooms-request-item-top"><span className={`rooms-status ${item.status}`}>{statusLabel(item.status)}</span><small>{room?.code||'Sala'} · {fmtDate(item.starts_at)}</small></div><div className="rooms-request-item-body"><div><h3>{room?.name||'Sala de estudo'}</h3><p>{fmtTime(item.starts_at)} às {fmtTime(item.ends_at)} · {item.purpose}</p>{operator&&<small>Solicitante: {item.student_name||'Estudante'}</small>}{item.decision_note&&<small>Observação: {item.decision_note}</small>}{item.processed_by&&<small>Decisão registrada por: {item.processed_by.slice(0,8)}…</small>}</div><div className="rooms-request-actions">{operator&&item.status==='pending'&&<><button disabled={pending} className="rooms-approve" onClick={()=>beginDecision(item,'approved')}>Aprovar</button><button disabled={pending} onClick={()=>beginDecision(item,'rejected')}>Recusar</button></>}{operator&&item.status==='approved'&&Date.parse(item.ends_at)<=Date.now()&&<button disabled={pending} onClick={()=>beginDecision(item,'completed')}>Concluir</button>}{canCancel&&<button disabled={pending} onClick={()=>beginDecision(item,'cancelled')}>Cancelar</button>}</div></div></article>;
          })}</div>}
        </section>}
        {tab==='gestao'&&operator&&!loading&&<section className="rooms-management"><header className="rooms-requests-header"><div><span className="rooms-overline">ADMINISTRAÇÃO DE ESPAÇOS</span><h2>Catálogo de salas.</h2><p>Cadastre capacidade, localização, equipamentos e disponibilidade para os estudantes.</p></div><button className="rooms-primary" onClick={()=>setFormRoom({...emptyRoom})}>＋ Cadastrar sala</button></header>
          <div className="rooms-management-list">{rooms.map(room=><div key={room.id}><span>{room.code}</span><div><strong>{room.name}</strong><small>{room.capacity} lugares · {room.location||'Local não informado'} · {room.active?'Ativa':'Desativada'}</small></div><button className="rooms-outline" onClick={()=>setFormRoom({...room})}>Editar ↗</button></div>)}</div>
        </section>}
        {canViewHistory&&reasonFor&&<div className="rooms-dialog-backdrop" role="presentation" onMouseDown={e=>e.target===e.currentTarget&&setReasonFor(null)}><div className="rooms-dialog" role="dialog" aria-modal="true" aria-labelledby="rooms-decision-title"><button className="rooms-dialog-close" onClick={()=>setReasonFor(null)} aria-label="Fechar">×</button><span className="rooms-overline">DECISÃO SOBRE A RESERVA</span><h2 id="rooms-decision-title">{reasonFor.status==='rejected'?'Justifique a recusa.':'Cancelar reserva?'}</h2><p>Esta decisão ficará registrada no histórico. {reasonFor.status==='rejected'||operator?'A justificativa deve ter pelo menos cinco caracteres.':'Você pode informar o motivo do cancelamento.'}</p><label>Motivo<textarea autoFocus rows={4} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Explique o motivo da decisão"/></label><div className="rooms-dialog-actions"><button onClick={()=>setReasonFor(null)}>Voltar</button><button className="rooms-primary" disabled={pending||((operator||reasonFor.status==='rejected')&&reason.trim().length<5)} onClick={()=>applyDecision(reasonFor,reasonFor.status,reason)}>{pending?'Registrando...':'Confirmar decisão'}</button></div></div></div>}
        {operator&&formRoom&&<div className="rooms-dialog-backdrop" role="presentation" onMouseDown={e=>e.target===e.currentTarget&&setFormRoom(null)}><form onSubmit={saveRoom} className="rooms-dialog" role="dialog" aria-modal="true" aria-labelledby="rooms-form-title"><button type="button" className="rooms-dialog-close" onClick={()=>setFormRoom(null)} aria-label="Fechar">×</button><span className="rooms-overline">CATÁLOGO INSTITUCIONAL</span><h2 id="rooms-form-title">{formRoom.id?'Editar sala':'Nova sala'}</h2><div className="rooms-form-duo"><label>Código<input required maxLength={25} value={formRoom.code} onChange={e=>setFormRoom({...formRoom,code:e.target.value})} placeholder="MUS-01"/></label><label>Capacidade<input required min="1" max="200" type="number" value={formRoom.capacity} onChange={e=>setFormRoom({...formRoom,capacity:Number(e.target.value)})}/></label></div><label>Nome<input required maxLength={100} value={formRoom.name} onChange={e=>setFormRoom({...formRoom,name:e.target.value})} placeholder="Sala de prática coletiva"/></label><label>Localização<input maxLength={150} value={formRoom.location} onChange={e=>setFormRoom({...formRoom,location:e.target.value})} placeholder="Bloco, andar ou sala"/></label><label>Equipamentos disponíveis<textarea rows={3} maxLength={600} value={formRoom.equipment} onChange={e=>setFormRoom({...formRoom,equipment:e.target.value})} placeholder="Ex.: piano, 4 estantes, amplificador"/></label><label className="rooms-checkbox"><input type="checkbox" checked={formRoom.active} onChange={e=>setFormRoom({...formRoom,active:e.target.checked})}/>Sala ativa e disponível para solicitações</label><div className="rooms-dialog-actions"><button type="button" onClick={()=>setFormRoom(null)}>Cancelar</button><button type="submit" className="rooms-primary" disabled={pending}>{pending?'Salvando...':'Salvar sala'}</button></div></form></div>}
      </>}
      <footer className="rooms-footer"><span>sonorum.</span><small>GESTÃO DE SALAS · REGISTRO E CONTROLE DIGITAL</small><button onClick={()=>onNavigate('inicio')}>Voltar ao início ↗</button></footer>
    </div>
  </div>;
}
