import {recifeLocalToUtc} from './roomTime.js';
export const ZONE='America/Recife';
export const localDate=(value=new Date())=>{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(value instanceof Date?value:new Date(value)).map(({type,value})=>[type,value]));return `${parts.year}-${parts.month}-${parts.day}`;};
const dateAt=d=>new Date(d+'T12:00:00Z');
export const shift=(d,n)=>{const t=dateAt(d);t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
export const monday=d=>shift(d,-((dateAt(d).getUTCDay()+6)%7));
export function calendarRange(anchor,view){
 let first=anchor,count=1;
 if(view==='week'){first=monday(anchor);count=7;}
 if(view==='month'){const firstMonth=anchor.slice(0,7)+'-01';first=monday(firstMonth);const [y,m]=anchor.split('-').map(Number);const next=new Date(Date.UTC(y,m,1,12)).toISOString().slice(0,10);count=Math.ceil((Date.parse(next)-Date.parse(first))/864e5/7)*7;}
 return {days:Array.from({length:count},(_,i)=>shift(first,i)),from:recifeLocalToUtc(first,'00:00'),to:recifeLocalToUtc(shift(first,count),'00:00')};
}
export function moveAnchor(anchor,view,delta){if(view==='month'){const [y,m]=anchor.split('-').map(Number);return new Date(Date.UTC(y,m-1+delta,1,12)).toISOString().slice(0,10);}return shift(anchor,delta*(view==='week'?7:1));}
export const timeText=value=>new Intl.DateTimeFormat('pt-BR',{timeZone:ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value));
export const dateText=(d,opts)=>new Intl.DateTimeFormat('pt-BR',{timeZone:ZONE,...opts}).format(dateAt(d));
export function dailySegments(items,day){
 const base=Date.parse(recifeLocalToUtc(day,'00:00')),limit=base+864e5;
 return items.flatMap(item=>{const a=Date.parse(item.start),realEnd=item.end?Date.parse(item.end):NaN,b=Number.isFinite(realEnd)&&realEnd>a?realEnd:a+30*60e3;if(!Number.isFinite(a)||a>=limit||b<=base)return [];return [{...item,fromMinute:Math.max(0,(a-base)/60000),toMinute:Math.min(1440,(b-base)/60000)}];}).sort((a,b)=>a.fromMinute-b.fromMinute||b.toMinute-a.toMinute);
}
export function positionSegments(items){
 const output=[];let group=[],ends=[],groupEnd=-1;
 function flush(){const columns=ends.length;group.forEach(i=>output.push({...i,columns}));group=[];ends=[];groupEnd=-1;}
 for(const item of items){if(group.length&&item.fromMinute>=groupEnd)flush();let lane=ends.findIndex(end=>end<=item.fromMinute);if(lane<0)lane=ends.length;ends[lane]=item.toMinute;groupEnd=Math.max(groupEnd,item.toMinute);group.push({...item,lane});}if(group.length)flush();return output;
}
export function demoEntries(anchor,kind,view){
 const start=view==='day'?anchor:monday(anchor),spec=kind==='rooms'?[[0,'08:00','10:00','Ensaio individual','Laboratório A','room'],[1,'10:00','12:00','Prática em grupo','Laboratório A','room'],[2,'14:00','16:00','Estudo de repertório','Laboratório A','room'],[4,'09:00','11:30','Ensaio coletivo','Laboratório A','room']]:[[0,'09:00','11:00','Oficina de percepção musical','Sala de música','oficina'],[2,'14:00','16:00','Encontro de composição','Auditório','encontro'],[4,'16:00','18:00','Recital de estudantes','Auditório','apresentacao'],[5,'10:00','11:30','Projeto musical','Espaço cultural','projeto']];
 return spec.map(([offset,from,to,title,location,category],i)=>({id:'demo-'+i,title,location,category,start:recifeLocalToUtc(shift(start,offset),from),end:recifeLocalToUtc(shift(start,offset),to),description:'Exemplo fictício para visualizar o calendário. Não corresponde a uma atividade ou reserva real.',demo:true}));
}
