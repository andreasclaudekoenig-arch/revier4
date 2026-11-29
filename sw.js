// Revier 4: Offline-Speicher. App-Seite: zuerst Netz, sonst gespeichert. Karten und Bibliotheken: zuerst gespeichert.
const APP = 'r4-app-v2', RUN = 'r4-tiles-run', MAXRUN = 3000;
const DOCS = ['jagdkalender-vorne', 'jagdkalender-rueckseite', 'jav-anhang-1', 'jav-anhang-2', 'jav-anhang-3'].map(n => `jagdrecht/${n}.png`);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(APP).then(c => c.addAll(DOCS)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const isTile = u => u.hostname === 'wmts.geo.admin.ch';
const isLib = u => ['unpkg.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(u.hostname) || (u.hostname === 'api3.geo.admin.ch' && u.pathname.includes('/legends/'));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  if (u.origin === self.location.origin) e.respondWith(netFirst(r));
  else if (isTile(u)) e.respondWith(tile(r));
  else if (isLib(u)) e.respondWith(cacheFirst(r));
});
async function netFirst(r) { const c = await caches.open(APP);
  try { const res = await fetch(r); if (res.ok) c.put(r, res.clone()); return res; }
  catch (err) { const m = await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await c.match('./', { ignoreSearch: true }) || await c.match('index.html', { ignoreSearch: true }) : null); if (m) return m; throw err; } }
async function corsFetch(url) { try { const res = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (res.ok) return res; } catch (e) {} return null; }
let puts = 0;
async function tile(r) { const m = await caches.match(r.url); if (m) return m;
  const res = await corsFetch(r.url); if (!res) return fetch(r);
  const c = await caches.open(RUN); c.put(r.url, res.clone()).then(() => { if (++puts % 200 === 0) trim(c); }).catch(() => {}); return res; }
async function trim(c) { const k = await c.keys(); for (let i = 0; i < k.length - MAXRUN; i++) await c.delete(k[i]); }
async function cacheFirst(r) { const m = await caches.match(r.url); if (m) return m;
  const res = (await corsFetch(r.url)) || await fetch(r); if (res.ok || res.type === 'opaque') { const c = await caches.open(APP); c.put(r.url, res.clone()).catch(() => {}); } return res; }
