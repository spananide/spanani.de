// Pausenklau offline: erst Netz (damit Updates sofort ankommen), sonst die zuletzt geladene Version.
// Nur eigene GET-Anfragen; mit Query nur die Dateien mit Versionsnummer (?v=). API, Ferien- und Zeitdienste laufen immer übers Netz.
const CACHE = 'pausenklau-v4';

self.addEventListener('install', e => {
  self.skipWaiting();
  // Stile und Skripte stehen mit ihrer Versionsnummer in der Seite, also dort ablesen.
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(['/pausenklau/', '/favicon.svg']);
    const html = await (await c.match('/pausenklau/')).text();
    await c.addAll([...new Set([...html.matchAll(/(?:href|src)="(\/assets\/site\/[^"]+)"/g)].map(m => m[1]))]);
  }));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pausenklau-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || (u.search && !u.searchParams.has('v'))) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || Promise.reject(new Error('offline')))));
});
