import {Buffer} from 'node:buffer';
import {publicIP,safeURL} from '../server/core.mjs';
const resolved=new Map();
export async function assertPublicHost(host){
 host=host.replace(/^\[|\]$/g,'').toLowerCase();
 if(/^[\d.]+$/.test(host)||host.includes(':')){if(!publicIP(host))throw Error('Adres prywatny jest niedozwolony.');return;}
 if(!host.includes('.')||/(^|\.)(localhost|local|internal|test|invalid)$/.test(host))throw Error('Adres prywatny jest niedozwolony.');
 if((resolved.get(host)||0)>Date.now())return;
 const records=(await Promise.all(['A','AAAA'].map(async type=>{
  const r=await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,{headers:{Accept:'application/dns-json'},signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Błąd DNS');const data=await r.json();return (data.Answer||[]).filter(x=>x.type===1||x.type===28).map(x=>x.data);
 }))).flat();
 if(!records.length||records.some(ip=>!publicIP(ip)))throw Error('Adres prywatny jest niedozwolony.');
 if(resolved.size>500)resolved.delete(resolved.keys().next().value);resolved.set(host,Date.now()+300000);
}
export async function remoteText(address,maxBytes=3000000){
 const signal=AbortSignal.timeout(18000);
 for(let hop=0;hop<6;hop++){
  const url=safeURL(address);if(!url)throw Error('Niepoprawny URL');await assertPublicHost(new URL(url).hostname);
  const response=await fetch(url,{signal,redirect:'manual',headers:{'User-Agent':'Podwave/1.0 RSS reader',Accept:'application/rss+xml, application/atom+xml, application/json, application/xml, text/xml;q=0.9,*/*;q=0.5'}});
  if([301,302,303,307,308].includes(response.status)){const location=response.headers.get('location');await response.body?.cancel();if(!location)throw Error('Brak przekierowania');address=new URL(location,url).href;continue;}
  if(!response.ok){await response.body?.cancel();throw Error('Błąd wydawcy');}
  const chunks=[];let size=0;const reader=response.body.getReader();
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes)throw Error('Kanał przekracza limit');chunks.push(value);}}finally{await reader.cancel();}
  const bytes=Buffer.concat(chunks),encoding=/encoding=["']([^"']+)/i.exec(bytes.subarray(0,150).toString())?.[1]||'utf-8';
  try{return new TextDecoder(encoding).decode(bytes);}catch{return bytes.toString('utf8');}
 }
 throw Error('Zbyt wiele przekierowań');
}
