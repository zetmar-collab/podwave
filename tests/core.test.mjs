import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFeed,publicIP,safeURL} from '../server/core.mjs';
import {exportOPML,importOPML} from '../src/library.js';
import feedHandler from '../netlify/functions/feed.mjs';
test('OPML preserves Polish names, query parameters, escapes and duplicates',()=>{
 const list=[{title:'Zażółć <gęślą> & "jaźń"',feedUrl:'https://example.com/rss?a=1&b=2'}];
 assert.deepEqual(importOPML(exportOPML(list)).feeds.map(({title,feedUrl})=>({title,feedUrl})),list);
 const nested='<opml version="2.0"><body><outline text="folder"><outline text="A" xmlUrl="https://example.com/rss"/><outline text="B" xmlUrl="https://example.com/rss"/><outline xmlUrl="javascript:alert(1)"/></outline></body></opml>';
 const result=importOPML(nested);assert.equal(result.feeds.length,1);assert.equal(result.invalid,1);
});
test('OPML rejects malformed, HTML, entities and oversized imports',()=>{
 for(const xml of ['<opml><body>','<html/>','<!DOCTYPE x [<!ENTITY x "boom">]><opml><body/></opml>','x'.repeat(2_000_001)])assert.throws(()=>importOPML(xml));
});
test('RSS enclosures, dates and safe image protocols',()=>{
 const p=parseFeed('<rss><channel><title>Polski podcast</title><itunes:image href="javascript:evil"/><item><guid>ep1</guid><title>Pierwszy</title><pubDate>bad</pubDate><enclosure url="https://example.com/1.mp3"/></item><item><title>Unsafe</title><enclosure url="file:///etc/passwd"/></item></channel></rss>','https://example.com/rss');
 assert.equal(p.title,'Polski podcast');assert.equal(p.episodes.length,1);assert.equal(p.episodes[0].date,'');assert.equal(p.image,'');
});
test('Atom supports single episode and enclosure links',()=>{const p=parseFeed('<feed><title>Atom</title><entry><id>one</id><title>Odcinek</title><link rel="alternate" href="https://example.com"/><link rel="enclosure" href="https://example.com/a.mp3"/></entry></feed>','https://example.com/feed');assert.equal(p.episodes[0].audio,'https://example.com/a.mp3');});
test('RSS decodes built-in XML entities and duration in seconds',()=>{const p=parseFeed('<rss><channel><title>Nauka &amp; Świat</title><item><title>A &lt; B</title><itunes:duration>1227</itunes:duration><enclosure url="https://example.com/a.mp3"/></item></channel></rss>','https://example.com/rss');assert.equal(p.title,'Nauka & Świat');assert.equal(p.episodes[0].title,'A < B');assert.equal(p.episodes[0].duration,'20:27');});
test('outbound URL and DNS validation blocks local networks and credentials',()=>{
 for(const ip of ['127.0.0.1','10.0.0.1','192.168.1.1','169.254.169.254','::1','::ffff:127.0.0.1','fc00::1','224.0.0.1','100.64.0.1'])assert.equal(publicIP(ip),false,ip);
 assert.equal(publicIP('1.1.1.1'),true);for(const url of ['file:///tmp/x','https://user:pass@example.com','http://example.com:8080'])assert.equal(safeURL(url),'');
});
test('feed endpoint rejects missing URL and private endpoint',async()=>{assert.equal((await feedHandler(new Request('https://app.test/.netlify/functions/feed'))).status,400);assert.equal((await feedHandler(new Request('https://app.test/.netlify/functions/feed?url=http://127.0.0.1'))).status,422);});
