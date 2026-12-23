/* kuori toimii ilman verkkoa; sivu haetaan aina ensin verkosta */
const V='pk-52ebee47';
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(['./','lib/maplibre-gl.js?v=5.24.2','lib/maplibre-gl.css?v=5.24.2'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const put=r=>{if(r.ok){const c=r.clone();caches.open(V).then(k=>k.put(e.request,c))}return r};
 if(/\/(lib|fontit)\//.test(u.pathname))e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(put)));
 else e.respondWith(fetch(e.request).then(put).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('./'))))});
