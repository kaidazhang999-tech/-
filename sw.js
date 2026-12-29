const SHELL='shishi-shell-v25',DATA='shishi-data-v1';
const assets=['./','./index.html','./poems.js','./catalog.js','./classics.js','./review.js','./reading.js','./manifest.json','./icon.png','./moon.webp','./sun.webp','./app.css','./panel.js','./turn.js','./search.js','./volumes.js','./explore.js','./library.js','./settings.js','./study.js','./text.js','./app.js','./icons.js','./art.js','./LICENSE-data.txt','./LICENSE-reading.txt'];
const isData=url=>/^data\/\d+\.json$/.test(new URL(url).pathname.slice(new URL(self.registration.scope).pathname.length));
self.addEventListener('install',e=>e.waitUntil((async()=>{let c=await caches.open(SHELL);await c.addAll(assets.map(a=>new Request(new URL(a,self.registration.scope),{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{let data=await caches.open(DATA);for(let k of await caches.keys()){if(k===SHELL||k===DATA||!k.startsWith('shishi-'))continue;let old=await caches.open(k);for(let req of await old.keys()){if(isData(req.url)&&!(await data.match(req))){let r=await old.match(req);if(r&&r.ok)await data.put(req,r)}}await caches.delete(k)}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{let req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;e.respondWith((async()=>{let c=await caches.open(isData(req.url)?DATA:SHELL);if(isData(req.url)){let hit=await c.match(req);if(hit)return hit;return fetch(req)}let hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;if(req.mode==='navigate'){let index=await c.match(new URL('index.html',self.registration.scope));if(index)return index}return fetch(req)})())});



