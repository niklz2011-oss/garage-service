const cacheName='garage-shell-v8';
const main=['./','./app.webmanifest','./icon-192.png','./icon-512.png','./photos/touareg.webp','./photos/outback.webp','./themes/panel.css','./themes/seasons.js','./themes/winter.webp','./themes/spring.webp','./themes/summer.webp','./themes/autumn.webp','./themes/credits.html','./ocr/parser.js','./ocr/validate-doc.js','./ocr/import.js','./ocr/sts.js','./ocr/sts-ui.js'];
const optional=['./ocr/tesseract.min.js','./ocr/worker.min.js','./ocr/tesseract-core-lstm.wasm.js','./ocr/rus.traineddata.gz','./ocr/eng.traineddata.gz'];
const urls=new Set([...main,...optional].map(x=>new URL(x,registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(main)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('garage-shell-')&&x!==cacheName).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!urls.has(e.request.url))return;e.respondWith((async()=>{const c=await caches.open(cacheName);try{const r=await fetch(e.request);if(r.ok&&r.type==='basic')await c.put(e.request,r.clone()).catch(()=>{});return r}catch{const cached=await c.match(e.request);return cached||Response.error()}})())});
