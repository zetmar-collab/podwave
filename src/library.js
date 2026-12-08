import {XMLParser, XMLValidator} from 'fast-xml-parser';
export const urlOK = value => { try { const u=new URL(value); return ['https:','http:'].includes(u.protocol) && !u.username && !u.password ? u.href : ''; } catch {return '';} };
export const escapeXML = value => String(value || '').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
export function exportOPML(feeds) { return `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>Biblioteka Podwave</title></head><body>${feeds.map(p=>`<outline type="rss" text="${escapeXML(p.title)}" title="${escapeXML(p.title)}" xmlUrl="${escapeXML(p.feedUrl)}"/>`).join('\n')}</body></opml>`; }
export function importOPML(text) {
  if(text.length>2_000_000) throw new Error('Plik OPML jest za duży. Limit wynosi 2 MB.');
  if(/<!DOCTYPE|<!ENTITY/i.test(text) || XMLValidator.validate(text)!==true) throw new Error('Plik nie jest poprawnym dokumentem XML.');
  const parsed=new XMLParser({ignoreAttributes:false,parseTagValue:false}).parse(text);
  if(!parsed.opml?.body) throw new Error('Wybierz plik OPML zawierający bibliotekę podcastów.');
  const found=new Map(); let invalid=0;
  function walk(node,depth=0) { if(depth>40) throw new Error('Plik ma zbyt wiele zagnieżdżonych folderów.'); for(const outline of [].concat(node?.outline || [])) { if(outline['@_xmlUrl']) { const url=urlOK(outline['@_xmlUrl']); if(url) found.set(url,{feedUrl:url,title:String(outline['@_title'] || outline['@_text'] || 'Podcast'),episodes:[]}); else invalid++; } walk(outline,depth+1); } }
  walk(parsed.opml.body);
  if(found.size>300) throw new Error('Możesz importować do 300 podcastów jednocześnie.');
  return {feeds:[...found.values()],invalid};
}
