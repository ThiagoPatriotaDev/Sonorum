import React,{useEffect,useState,useSyncExternalStore} from 'react';
import {getPendingLoading,subscribeLoading} from '../services/loadingTracker.js';

export function InlineLoading({children='Carregando…',className=''}){
 return <div className={`sonorum-inline-loading ${className}`} role="status"><span className="sonorum-loading-spinner" aria-hidden="true"/><span>{children}</span></div>;
}

// Nonblocking navigation feedback. Actual network work remains visible until it finishes.
export default function PageLoading({routeKey}){
 const pending=useSyncExternalStore(subscribeLoading,getPendingLoading,getPendingLoading);
 const [transition,setTransition]=useState(true);
 useEffect(()=>{setTransition(true);const timer=setTimeout(()=>setTransition(false),220);return()=>clearTimeout(timer);},[routeKey]);
 const active=transition||pending>0;
 return active?<div className="sonorum-page-loading" role="status" aria-label="Carregando página"><span className="sonorum-loading-track" aria-hidden="true"><i/></span><span className="sonorum-loading-chip"><i className="sonorum-loading-spinner" aria-hidden="true"/>Carregando</span></div>:null;
}
