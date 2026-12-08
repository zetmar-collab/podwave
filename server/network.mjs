import dns from 'node:dns';
import { Agent, fetch } from 'undici';
import { publicIP, safeURL } from './core.mjs';
const dispatcher = new Agent({connect:{lookup(host, options, callback) {
  dns.lookup(host, {all:true}, (error, addresses) => {
    if(error) return callback(error);
    if(!addresses.length || addresses.some(a=>!publicIP(a.address))) return callback(new Error('Adres prywatny jest niedozwolony.'));
    if(options.all) callback(null,addresses); else callback(null,addresses[0].address,addresses[0].family);
  });
}}});
export async function remoteText(address, maxBytes=3_000_000) {
  const signal = AbortSignal.timeout(18000);
  for(let hop=0; hop<6; hop++) {
    const url = safeURL(address);
    if(!url) throw new Error('Wymagany jest publiczny adres HTTP lub HTTPS.');
    const hostname = new URL(url).hostname.replace(/^\[|\]$/g,'');
    if(ipLiteral(hostname) && !publicIP(hostname)) throw new Error('Adres prywatny jest niedozwolony.');
    const response = await fetch(url,{dispatcher,signal,redirect:'manual',headers:{'User-Agent':'Podwave/1.0 (RSS podcast reader)','Accept':'application/rss+xml, application/atom+xml, application/json, application/xml, text/xml;q=0.9,*/*;q=0.5'}});
    if([301,302,303,307,308].includes(response.status)) { const location=response.headers.get('location'); await response.body?.cancel(); if(!location) throw new Error('Niepoprawne przekierowanie.'); address=new URL(location,url).href; continue; }
    if(!response.ok) { await response.body?.cancel(); throw new Error(`Wydawca zwrócił błąd ${response.status}.`); }
    const reader=response.body.getReader(), chunks=[]; let size=0;
    try { while(true) { const {value,done}=await reader.read(); if(done) break; size+=value.length; if(size>maxBytes) throw new Error('Kanał przekracza limit 3 MB.'); chunks.push(value); } } finally { await reader.cancel(); }
    const bytes=Buffer.concat(chunks); const encoding=/encoding=["']([^"']+)/i.exec(bytes.subarray(0,150).toString())?.[1] || 'utf-8';
    try { return new TextDecoder(encoding).decode(bytes); } catch { return bytes.toString('utf8'); }
  }
  throw new Error('Zbyt wiele przekierowań.');
}
function ipLiteral(host) { return /^[\d.]+$/.test(host) || host.includes(':'); }
