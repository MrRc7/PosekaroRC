const key='posekaro-e01d3a45c9ae',files=["./","./NOTICES.txt","./app.js","./create.js","./dm-sans.woff2","./fraunces.woff2","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest","./media.js","./outline.js","./pose.task","./poses.js","./ui.css","./vision.js","./vision_wasm_internal.js","./vision_wasm_internal.wasm"];
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^(posekaro|posefolk)-/.test(k)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))
});
