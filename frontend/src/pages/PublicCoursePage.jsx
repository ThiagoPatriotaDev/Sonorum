import {InlineLoading} from '../components/PageLoading.jsx';
import React,{useEffect,useMemo,useState} from 'react';
import {PUBLIC_SECTIONS} from '../data/publicCourse.js';
import {InstitutionalApi} from '../services/institutionalApi.js';

function MusicalArt(){return <div className="public-musical-art public-musical-art-hero" aria-hidden="true"><div className="public-art-halo"/><div className="public-art-initial">S</div><svg viewBox="0 0 480 350" preserveAspectRatio="xMidYMid meet" className="public-staves">{Array.from({length:14},(_,i)=><path key={i} d={`M -30 ${110+i*8} C95 ${8+i*3},205 ${315-i*9},510 ${85+i*9}`} fill="none" stroke={i%4===0?'#f6ca9e':'#d1a4af'} strokeWidth={i%3===0?1.5:.8} opacity={.40+i*.023}/>)}</svg><span className="public-art-sound">♪</span></div>}
function EmptyContent({onNavigate,title='Informações em preparação',message='Esta seção ainda não tem conteúdo publicado pela coordenação. Acesse as outras áreas do portal enquanto as informações passam por validação.'}){return <div className="institutional-empty" role="status"><div className="institutional-empty-visual" aria-hidden="true"><span>𝄞</span></div><div><span className="public-small-label">PUBLICAÇÃO INSTITUCIONAL</span><h2>{title}</h2><p>{message}</p><div className="institutional-empty-actions"><button onClick={()=>onNavigate('eventos')}>Consultar agenda ↗</button><button onClick={()=>onNavigate('noticias')}>Ver notícias ↗</button></div></div></div>}
function ItemList({items,section}){
 if(!items?.length)return null;
 if(section==='matriz'){
   const groups=items.reduce((obj,item)=>{const label=item.group||'Organização curricular';(obj[label]??=[]).push(item);return obj;},{});
   return <div className="public-curriculum-periods">{Object.entries(groups).map(([group,rows])=><section key={group} className="public-period"><h3>{group}</h3><div className="public-period-list">{rows.map((r,i)=><div key={`${r.title}-${i}`}><strong>{r.title}</strong><span>{r.meta}</span>{r.description&&<p>{r.description}</p>}</div>)}</div></section>)}</div>;
 }
 return <div className="institutional-item-grid">{items.map((it,index)=><article className="institutional-item" key={`${it.title}-${index}`}><span className="public-small-label">{it.group||String(index+1).padStart(2,'0')}</span><h3>{it.title}</h3>{it.meta&&<strong>{it.meta}</strong>}{it.description&&<p>{it.description}</p>}</article>)}</div>;
}
function Gallery({items,onNavigate}){
 if(!items.length)return <EmptyContent onNavigate={onNavigate} title="Galeria em preparação" message="As imagens serão exibidas após a verificação das autorizações e a publicação pela coordenação. Nenhuma fotografia sem validação aparece aqui."/>;
 return <div className="institutional-gallery"><div className="public-section-head"><div><span className="public-small-label">REGISTROS AUTORIZADOS</span><h2>Histórias que também <em>se veem.</em></h2></div><p>Imagens publicadas pela coordenação, acompanhadas de informações e descrição acessível.</p></div><div className="institutional-gallery-grid">{items.map(x=><figure key={x.id}><img src={x.image_url} alt={x.alt_text} loading="lazy"/><figcaption><span>{x.category}</span><strong>{x.title}</strong>{x.description&&<p>{x.description}</p>}</figcaption></figure>)}</div></div>;
}
export default function PublicCoursePage({activeSection='curso',onSelectSection,onNavigate}){
 const section=PUBLIC_SECTIONS.find(s=>s.id===activeSection)||PUBLIC_SECTIONS[0];
 const [pages,setPages]=useState([]),[gallery,setGallery]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const selected=useMemo(()=>pages.find(p=>p.section===section.id),[pages,section.id]);
 const [revision,setRevision]=useState(0);
 const isGallery=section.id==='galeria';
 const refresh=()=>setRevision(n=>n+1);
 useEffect(()=>{let active=true;setLoading(true);setError('');
   (isGallery?InstitutionalApi.publicGallery():InstitutionalApi.publicPages()).then(data=>{if(active){if(isGallery)setGallery(data||[]);else setPages(data||[]);}}).catch(()=>{if(active)setError('Não foi possível carregar as informações agora.');}).finally(()=>{if(active)setLoading(false);});
   return()=>{active=false;};
 },[isGallery,revision]);
 useEffect(()=>{document.title=`${section.label} | Sonorum`;return()=>{document.title='Sonorum'};},[section.label]);
 return <div className="public-page" id="public-top"><section className="public-hero"><div className="public-hero-main"><div className="public-breadcrumb"><button onClick={()=>onNavigate('inicio')}>Início</button><span>/</span><span>{section.label}</span></div><div className="public-kicker"><span className="public-kicker-dot"/>{section.kicker}<span className="public-kicker-counter">{section.number} / 05</span></div><h1 key={section.id}>{section.title}</h1><p>{section.short}</p><span className="public-institution">SONORUM · IFPE CAMPUS BELO JARDIM</span></div><MusicalArt/></section>
 <div className="public-tab-bar" aria-label="Seções sobre o curso">{PUBLIC_SECTIONS.map(s=><button key={s.id} onClick={()=>onSelectSection(s.id)} className={`public-section-tab ${activeSection===s.id?'is-selected':''}`} aria-current={activeSection===s.id?'page':undefined}><span>{s.number}</span> {s.label}<span className="public-tab-arrow" aria-hidden="true">↗</span></button>)}</div>
 <div className="public-page-body" key={section.id}>{loading?<InlineLoading className="institutional-loading">Carregando conteúdo institucional…</InlineLoading>:error?<div className="institutional-error" role="alert"><p>{error}</p><button onClick={refresh}>Tentar novamente</button></div>:section.id==='galeria'?<Gallery items={gallery} onNavigate={onNavigate}/>:selected?<div className="institutional-published"><div className="institutional-published-intro"><span className="public-small-label">INFORMAÇÃO PUBLICADA PELA COORDENAÇÃO</span><h2>{selected.title}</h2>{selected.summary&&<p className="public-lead">{selected.summary}</p>}</div><div className="institutional-article-body">{selected.body.split(/\n\s*\n/).filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}</div><ItemList items={selected.items} section={section.id}/><div className="institutional-published-end"><span>Conteúdo institucional · última atualização</span><time dateTime={selected.updated_at}>{new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Recife',day:'2-digit',month:'long',year:'numeric'}).format(new Date(selected.updated_at))}</time></div></div>:<EmptyContent onNavigate={onNavigate}/>}</div>
 <footer className="public-footer"><span>sonorum<span>.</span></span><p>Curso de Música · IFPE Campus Belo Jardim</p><button onClick={()=>onNavigate('inicio')}>Voltar ao início ↑</button></footer></div>;
}
