import {apiRequest} from './communityApi.js';
export const EditorialApi={
 published:({page=0,size=12}={})=>apiRequest('/news?'+new URLSearchParams({page,size})),
 article:slug=>apiRequest(`/news/${encodeURIComponent(slug)}`).then(r=>r.news),
 adminNews:({page=0,search='',status='all'}={})=>apiRequest('/admin/news?'+new URLSearchParams({page,search,status}),{auth:true}),
 save:(value,id)=>apiRequest(id?`/admin/news/${encodeURIComponent(id)}`:'/admin/news',{method:id?'PATCH':'POST',body:value,auth:true}).then(r=>r.news),
 users:({search='',role='student',page=1,size=20,sort='recent',days=0}={})=>apiRequest('/admin/users?'+new URLSearchParams({search,role,page,size,sort,days}),{auth:true}),
 changeRole:(id,role)=>apiRequest(`/admin/users/${encodeURIComponent(id)}/role`,{method:'PATCH',body:{role},auth:true}).then(r=>r.user)
};
