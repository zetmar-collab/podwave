import {withPagesAccess} from '../../server/cors.mjs';
import { remoteText } from '../../server/network.mjs';
import { safeURL } from '../../server/core.mjs';
async function handler(request) {
  const params=new URL(request.url).searchParams, term=(params.get('q') || '').trim().slice(0,150), country=params.get('country')==='US'?'US':'PL';
  if(term.length<2) return Response.json({results:[]});
  try {
    const data=JSON.parse(await remoteText(`https://itunes.apple.com/search?media=podcast&entity=podcast&limit=36&country=${country}&term=${encodeURIComponent(term)}`));
    const seen=new Set();
    const results=(data.results || []).filter(p=>safeURL(p.feedUrl) && !seen.has(p.feedUrl) && seen.add(p.feedUrl)).map(p=>({feedUrl:p.feedUrl,title:p.collectionName,author:p.artistName,image:safeURL(p.artworkUrl600 || p.artworkUrl100),genre:p.primaryGenreName}));
    return Response.json({results},{headers:{'Cache-Control':'public, max-age=300'}});
  } catch {return Response.json({error:'Katalog jest chwilowo niedostępny. Spróbuj ponownie lub dodaj adres RSS.'},{status:502});}
}

export default withPagesAccess(handler);
