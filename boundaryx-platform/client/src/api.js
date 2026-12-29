const BASE=import.meta.env.VITE_API_URL||'http://localhost:4000/api';
export function token(){return localStorage.getItem('bx_token')}
export async function api(path,options={}){const res=await fetch(BASE+path,{...options,headers:{'Content-Type':'application/json',...(token()?{Authorization:`Bearer ${token()}`} :{}),...options.headers}});const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.message||'Request failed');return data}
export function money(n){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n||0))}
