import {InlineLoading} from './PageLoading.jsx';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {calendarRange,localDate,moveAnchor,dateText,timeText,dailySegments,positionSegments} from '../utils/calendarTime.js';
import '../styles/community-calendar.css';
const modes=[['month','Mês'],['week','Semana'],['day','Dia']];
const HOUR=54;
const hourLabel=h=>`${String(h).padStart(2,'0')}:00`;
const timeRange=item=>`${timeText(item.start)}${item.end?' – '+timeText(item.end):' · término não informado'}`;
const dateFull=value=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Recife',dateStyle:'full',timeStyle:'short'}).format(new Date(value));
export default function CommunityCalendar({anchor,view,onAnchor,onView,entries=[],loading=false,error='',onRetry,onSelectSlot,selectedDay,selectedSlot,demonstration=false,locked=false,kind='events'}){
 const {days}=useMemo(()=>calendarRange(anchor,view),[anchor,view]);
 const [detail,setDetail]=useState(null);const scroll=useRef(null),close=useRef(null),lastFocus=useRef(null);
 const today=localDate();
 useEffect(()=>{setDetail(null);if(scroll.current&&view!=='month')scroll.current.scrollTop=HOUR*7;},[anchor,view,demonstration,locked]);
 useEffect(()=>{if(detail)close.current?.focus();},[detail]);
 const open=(item,e)=>{lastFocus.current=e.currentTarget;setDetail(item);};
 const dismiss=()=>{setDetail(null);lastFocus.current?.focus();};
 const title=view==='month'?dateText(anchor,{month:'long',year:'numeric'}):view==='day'?dateText(anchor,{day:'numeric',month:'long',year:'numeric'}):`${dateText(days[0],{day:'numeric',month:'short'})} a ${dateText(days[6],{day:'numeric',month:'short',year:'numeric'})}`;
 function pick(d,h){if(onSelectSlot&&!locked&&!demonstration&&!loading&&!error)onSelectSlot(d,h);}
 const canPick=!!onSelectSlot&&!locked&&!demonstration&&!loading&&!error;
 return <section className="cc-calendar" aria-label={kind==='rooms'?'Calendário de reservas':'Calendário de eventos'}>
  <div className="cc-toolbar"><div className="cc-controls"><button className="cc-today" onClick={()=>onAnchor(today)}>Hoje</button><button className="cc-arrow" aria-label="Período anterior" onClick={()=>onAnchor(moveAnchor(anchor,view,-1))}>‹</button><button className="cc-arrow" aria-label="Próximo período" onClick={()=>onAnchor(moveAnchor(anchor,view,1))}>›</button><h2 aria-live="polite">{title}</h2></div><div className="cc-modes" aria-label="Visualização">{modes.map(([id,label])=><button key={id} aria-pressed={view===id} onClick={()=>onView(id)}>{label}</button>)}</div></div>
  <div className="cc-subbar"><span>Horário de Recife · UTC−03</span><span>{locked?'Consulta protegida por login':demonstration?'Exemplos fictícios':kind==='rooms'?'Somente ocupações confirmadas':'Eventos publicados'}</span></div>
  {loading&&<InlineLoading className="cc-feedback">Consultando calendário…</InlineLoading>}{error&&<div className="cc-feedback cc-error" role="alert">{error} {onRetry&&<button onClick={onRetry}>Tentar novamente</button>}</div>}
  {locked&&<div className="cc-feedback cc-locked" role="status">Entre na sua conta para consultar a ocupação real. A grade abaixo não indica disponibilidade.</div>}
  {!locked&&!error&&!loading&&!entries.length&&<div className="cc-feedback" role="status">{kind==='rooms'?'Nenhuma ocupação encontrada no período consultado.':'Nenhum evento para este período e filtros.'}</div>}
  {view==='month'?<div className="cc-month-scroll" tabIndex={0} aria-label="Calendário mensal, deslize se necessário"><div className="cc-month"><div className="cc-month-labels">{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=><span key={x}>{x}</span>)}</div><div className="cc-month-grid">{days.map(d=><div key={d} className={`cc-month-cell ${d.slice(0,7)!==anchor.slice(0,7)?'cc-outside':''} ${d===selectedDay?'cc-selected':''}`}><button className={`cc-date ${d===today?'cc-is-today':''}`} aria-label={`Ver ${dateText(d,{dateStyle:'full'})}`} onClick={()=>{onAnchor(d);onView('day');if(canPick)pick(d);}}>{Number(d.slice(-2))}</button>{dailySegments(entries,d).map(item=><button type="button" key={item.id} className={`cc-month-event cc-${item.category||'outro'}`} onClick={e=>open(item,e)} title={`${timeRange(item)} · ${item.title} · ${item.location||''}`}><span>{timeText(item.start)}</span> {item.title}</button>)}</div>)}</div></div></div>:
  <div className="cc-time-scroll" ref={scroll} tabIndex={0} aria-label="Grade de horários, deslize para ver todos os dias e horários"><div className="cc-time-grid" style={{'--days':days.length,'--hour':`${HOUR}px`}}><div className="cc-time-head"><span className="cc-zone">GMT−3</span>{days.map(d=><button key={d} className={`cc-day-head ${d===selectedDay?'cc-selected':''}`} onClick={()=>{onAnchor(d);onView('day');if(canPick)pick(d);}} aria-label={`Ver ${dateText(d,{dateStyle:'full'})}`}><small>{dateText(d,{weekday:'short'}).replace('.','')}</small><strong className={d===today?'cc-is-today':''}>{Number(d.slice(-2))}</strong></button>)}</div><div className="cc-time-body"><div className="cc-hours">{Array.from({length:24},(_,h)=><div key={h}>{hourLabel(h)}</div>)}</div>{days.map(d=><div key={d} className={`cc-day-column ${d===selectedDay?'cc-selected':''}`}>
   {Array.from({length:24},(_,h)=>canPick?<button key={h} className="cc-hour-slot" onClick={()=>pick(d,hourLabel(h))} aria-label={`Solicitar ${dateText(d,{dateStyle:'full'})} às ${hourLabel(h)}`}/>:<div key={h} className="cc-hour-slot"/>)}
   {selectedSlot&&d===selectedDay&&dailySegments([{id:'selection',start:selectedSlot.starts_at,end:selectedSlot.ends_at}],d).map(s=><div key="selection" className="cc-selection" style={{top:`${s.fromMinute/60*HOUR}px`,height:`${(s.toMinute-s.fromMinute)/60*HOUR}px`}} aria-hidden="true"/>)}
   {positionSegments(dailySegments(entries,d)).map(item=><button key={item.id} className={`cc-time-event cc-${item.category||'outro'}`} style={{top:`${item.fromMinute/60*HOUR}px`,height:`${Math.max(18,(item.toMinute-item.fromMinute)/60*HOUR)}px`,left:`calc(${item.lane/item.columns*100}% + 3px)`,width:`calc(${100/item.columns}% - 6px)`}} onClick={e=>open(item,e)} title={`${timeRange(item)} · ${item.title} · ${item.location||''}`}><strong>{item.title}</strong><span>{timeRange(item)}</span>{item.location&&<small>{item.location}</small>}</button>)}
  </div>)}</div></div></div>}
  {detail&&<div className="cc-detail" role="region" aria-label="Detalhes do compromisso" onKeyDown={e=>{if(e.key==='Escape')dismiss();}}><div><span className="cc-detail-label">{detail.demo?'DEMONSTRAÇÃO · FICTÍCIO':kind==='rooms'?'RESERVA CONFIRMADA':'EVENTO PUBLICADO'}</span><h3>{detail.title}</h3><p>{dateFull(detail.start)}{detail.end?' até '+dateFull(detail.end):' · Término não informado'}</p>{detail.location&&<p>Local: {detail.location}</p>}{detail.audience&&<p>Público: {detail.audience}</p>}{detail.description&&<p>{detail.description}</p>}</div><button ref={close} onClick={dismiss} aria-label="Fechar detalhes">×</button></div>}
 </section>;
}
