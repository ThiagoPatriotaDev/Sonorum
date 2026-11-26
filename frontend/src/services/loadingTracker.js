// Count concurrent operations independently; an earlier response must not hide a later request.
let pending=0;
const listeners=new Set();
const notify=()=>listeners.forEach(listener=>listener());
export const subscribeLoading=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
export const getPendingLoading=()=>pending;
export function beginLoading(){
 pending++;notify();let finished=false;
 return()=>{if(finished)return;finished=true;pending--;notify();};
}
export async function withLoading(operation){const finish=beginLoading();try{return await operation();}finally{finish();}}
