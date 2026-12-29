// Macht die App offline nutzbar. Bei Änderungen die Versionsnummer erhöhen.
const V='wortfinder-8';
const FILES=['./','index.html','style.css','words.js','questions.js','labels.js','recognize.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('wortfinder-')&&n!==V).map(n=>caches.delete(n))))));
self.addEventListener('fetch',e=>e.request.method==='GET'&&new URL(e.request.url).origin===location.origin&&e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
