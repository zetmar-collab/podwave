import {parseFeed,safeURL} from '../server/core.mjs';
import {remoteText} from './network.mjs';
export default {async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname.startsWith('/.netlify/functions/') || url.pathname.startsWith('/api/')) { if(url.pathname!='/api/health') { const remote=new URL('https://podwave-marek.netlify.app'); remote.pathname=url.pathname.replace('/api/','/.netlify/functions/'); remote.search=url.search; try{return await fetch(remote,{method:request.method,signal:AbortSignal.timeout(20000)});}catch{return Response.json({error:'Źródło danych jest chwilowo niedostępne.'},{status:502});} } }
 if(url.pathname==='/api/health')return Response.json({ok:true,hosting:'cloudflare'});
 const endpoint=url.pathname.replace(/^\/.netlify\/functions\//,'/api/');
 if(['/api/feed','/api/search'].includes(endpoint)){
  if(request.method!=='GET')return Response.json({error:'Dozwolona metoda GET.'},{status:405});
  const cache=caches.default,old=await cache.match(request);if(old)return old;
  try{
   let result;
   if(endpoint==='/api/feed'){
    const address=url.searchParams.get('url');if(!address||address.length>2048)return Response.json({error:'Podaj poprawny adres RSS.'},{status:400});
    result=parseFeed(await remoteText(address),address);
   }else{
    const term=(url.searchParams.get('q')||'').trim().slice(0,150),country=url.searchParams.get('country')==='US'?'US':'PL';
    if(term.length<2)return Response.json({results:[]});
    const data=JSON.parse(await remoteText(`https://itunes.apple.com/search?media=podcast&entity=podcast&limit=36&country=${country}&term=${encodeURIComponent(term)}`));
    const seen=new Set();result={results:(data.results||[]).filter(p=>safeURL(p.feedUrl)&&!seen.has(p.feedUrl)&&seen.add(p.feedUrl)).map(p=>({feedUrl:p.feedUrl,title:p.collectionName,author:p.artistName,image:safeURL(p.artworkUrl600||p.artworkUrl100),genre:p.primaryGenreName}))};
   }
   const response=Response.json(result,{headers:{'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});ctx.waitUntil(cache.put(request,response.clone()));return response;
  }catch{return Response.json({error:'Nie udało się pobrać danych. Sprawdź adres lub spróbuj ponownie.'},{status:422});}
 }
 if(endpoint.startsWith('/api/'))return Response.json({error:'Not found'},{status:404});
 return env.ASSETS.fetch(request);
}};
