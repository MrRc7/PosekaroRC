const fs=require('node:fs'),crypto=require('node:crypto');
const files=['./',...fs.readdirSync('web').filter(f=>f!=='sw.js').sort().map(f=>'./'+f)];
const hash=crypto.createHash('sha256');
for(const file of files.slice(1))hash.update(file).update(fs.readFileSync('web/'+file));
fs.writeFileSync('web/sw.js',`const key='posekaro-${hash.digest('hex').slice(0,12)}',files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^(posekaro|posefolk)-/.test(k)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))
});
`);
