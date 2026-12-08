import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import handler from '../netlify/functions/feed.mjs';

test('GitHub Pages: API errors remain readable across origins', async () => {
  const query = 'feed' === 'feed' ? '' : '?category=invalid';
  const response = await handler(new Request('https://api.test/.netlify/functions/feed'+query));
  assert.equal(response.status, 400);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://zetmar-collab.github.io');
  assert.equal(response.headers.get('Access-Control-Allow-Credentials'), null);
});

test('GitHub Pages: manifest and offline shell stay inside each app scope', async () => {
  const manifest = JSON.parse(await readFile('public/manifest.webmanifest','utf8'));
  const scope = 'https://zetmar-collab.github.io/podwave/';
  assert.equal(new URL(manifest.id,new URL(scope).origin).href,scope);
  assert.notEqual(new URL(manifest.id,new URL(scope).origin).pathname,'/');
  for (const key of ['scope','start_url']) assert.equal(new URL(manifest[key],scope).href,scope);
  for (const icon of manifest.icons) assert.ok(new URL(icon.src,scope).href.startsWith(scope));
  const events = {}, cached = [];
  let matched;
  const context = {
    URL, Response,
    location: new URL(scope+'sw.js'),
    self: {location:new URL(scope+'sw.js'),registration:{scope},addEventListener:(name,fn)=>events[name]=fn,skipWaiting(){}},
    caches: {open:async()=>({addAll:async paths=>cached.push(...paths)}),match:async url=>{matched=url;return url===scope ? new Response('offline shell') : undefined;}},
    fetch:async()=>{throw Error('offline');}
  };
  vm.runInNewContext(await readFile('public/sw.js','utf8'),context);
  let pending;
  events.install({waitUntil:value=>pending=value}); await pending;
  assert.ok(cached.length>=4);
  assert.ok(cached.every(url=>url.startsWith(scope)));
  const request = {url:scope,method:'GET',mode:'navigate'};
  events.fetch({request,respondWith:value=>pending=value});
  assert.equal(await (await pending).text(),'offline shell');assert.equal(matched,scope);
  let intercepted=false;
  events.fetch({request:{...request,url:'https://zetmar-collab.github.io/other/'},respondWith:()=>intercepted=true});
  assert.equal(intercepted,false);
});
