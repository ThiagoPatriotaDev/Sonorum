import React from 'react';
import '../styles/content-pagination.css';
export default function Pagination({page=0,total=0,size=12,onChange}){
 const pages=Math.ceil(total/size);
 if(pages<=1)return null;
 return <nav className="content-pagination" aria-label="Paginação"><span>{page*size+1}–{Math.min((page+1)*size,total)} de {total}</span><div><button type="button" disabled={page===0} onClick={()=>onChange(page-1)}>← Anterior</button><span aria-live="polite">Página {page+1} de {pages}</span><button type="button" disabled={page+1>=pages} onClick={()=>onChange(page+1)}>Próxima →</button></div></nav>;
}
