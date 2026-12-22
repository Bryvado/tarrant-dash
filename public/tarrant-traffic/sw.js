/* keeps the whole game on the phone so it runs with no signal; change V when any file changes */
const V="tarrant-dae9c822",FILES=["./","airport.json","county.json","downtown.json","engine.json","game.js","i20.json","icon-180.png","icon-192.png","icon-512.png","index.html","loop.json","manifest.webmanifest","north.json","stadiums.json","three.min.js"];
addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("tarrant-")&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(/fonts\.(googleapis|gstatic)\.com/.test(e.request.url)){const c=n.clone();caches.open(V).then(k=>k.put(e.request,c))}return n})))});
