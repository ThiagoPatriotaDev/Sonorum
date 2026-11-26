import {apiRequest} from './communityApi.js';
export const EditorialApi={
 published:()=>apiRequest('/news').then(r=>r.news),
 article:slug=>apiRequest(`/news/${encodeURIComponent(slug)}`).then(r=>r.news),
 adminNews:()=>apiRequest('/admin/news',{auth:true}).then(r=>r.news),
 save:(value,id)=>apiRequest(id?`/admin/news/${encodeURIComponent(id)}`:'/admin/news',{method:id?'PATCH':'POST',body:value,auth:true}).then(r=>r.news),
 users:({search='',role='student',page=1,size=20,sort='recent',days=0}={})=>apiRequest('/admin/users?'+new URLSearchParams({search,role,page,size,sort,days}),{auth:true}),
 changeRole:(id,role)=>apiRequest(`/admin/users/${encodeURIComponent(id)}/role`,{method:'PATCH',body:{role},auth:true}).then(r=>r.user)
};
