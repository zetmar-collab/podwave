import { XMLParser, XMLValidator } from 'fast-xml-parser';
import ipaddr from 'ipaddr.js';
export const safeURL = value => {
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && (!u.port || u.port === (u.protocol === 'https:' ? '443' : '80')) ? u.href : ''; } catch { return ''; }
};
export function publicIP(address) { try { return ipaddr.process(address).range() === 'unicast'; } catch { return false; } }
const arr = value => value == null ? [] : Array.isArray(value) ? value : [value];
const str = value => typeof value === 'object' && value !== null ? String(value['#text'] || '') : String(value ?? '');
const parser = new XMLParser({ignoreAttributes:false, attributeNamePrefix:'@_', processEntities:true, parseTagValue:false, trimValues:true});
export function parseFeed(xml, feedUrl) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error('Kanał nie zawiera poprawnego XML.');
  const data = parser.parse(xml), channel = data.rss?.channel || data.feed;
  if(!channel) throw new Error('Ten adres nie zawiera kanału RSS ani Atom.');
  const image = safeURL(channel['itunes:image']?.['@_href'] || channel.image?.url || channel.logo || channel.icon);
  const episodes = arr(channel.item || channel.entry).slice(0,200).map(item => {
    const enclosure = arr(item.enclosure).find(e=>safeURL(e?.['@_url'])) || arr(item.link).find(e=>e?.['@_rel']==='enclosure');
    const audio = safeURL(enclosure?.['@_url'] || enclosure?.['@_href']);
    const rawDate = str(item.pubDate || item.published || item.updated);
    const rawDuration=str(item['itunes:duration']);
    const duration=/^\d+$/.test(rawDuration) ? `${Math.floor(Number(rawDuration)/60)}:${String(Number(rawDuration)%60).padStart(2,'0')}` : rawDuration;
    return {id:str(item.guid || item.id) || audio, title:str(item.title) || 'Odcinek bez tytułu', description:str(item['itunes:summary'] || item.description || item.summary || item['content:encoded'] || item.content).slice(0,4000), audio, date:Number.isFinite(Date.parse(rawDate)) ? new Date(rawDate).toISOString() : '', duration, image:safeURL(item['itunes:image']?.['@_href']) || image};
  }).filter(e=>e.audio);
  return {feedUrl, title:str(channel.title) || 'Podcast bez tytułu', author:str(channel['itunes:author'] || channel.author?.name || channel['dc:creator']), description:str(channel.description || channel.subtitle).slice(0,6000), image, episodes, updatedAt:new Date().toISOString()};
}
