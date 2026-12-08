import {withPagesAccess} from '../../server/cors.mjs';
import { parseFeed } from '../../server/core.mjs';
import { remoteText } from '../../server/network.mjs';
async function handler(request) {
  const url=new URL(request.url).searchParams.get('url');
  if(!url || url.length>2048) return Response.json({error:'Podaj poprawny adres RSS.'},{status:400});
  try { return Response.json(parseFeed(await remoteText(url),url),{headers:{'Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff'}}); }
  catch { return Response.json({error:'Nie udało się pobrać kanału. Sprawdź adres RSS lub spróbuj ponownie później.'},{status:422}); }
}
export const config={rateLimit:{action:'rate_limit',aggregateBy:['ip','domain'],windowSize:60,windowLimit:180}};

export default withPagesAccess(handler);
