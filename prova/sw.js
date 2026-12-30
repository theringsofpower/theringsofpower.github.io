/* Service worker de La Forja de los Anillos.
   · Imágenes y sonidos: se sirven al instante desde la caché y se revisan por detrás como mucho una vez al día.
   · Código y estilos con «?v=»: al instante desde la caché; al publicar cambia la versión y se descargan los nuevos (la copia vieja se borra).
   · Página y lo que no lleva versión: siempre primero la red; sin conexión se usa la copia guardada.
   · Supabase y cualquier otro dominio: no se tocan. */
const CACHE = 'forja-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('forja-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;   // la música va en streaming (range)
  const guardar = async res => {
    if (!res.ok || res.status !== 200) return res; const copia = res.clone(), c = await caches.open(CACHE);
    if (u.searchParams.has('v')) for (const k of await c.keys(r, {ignoreSearch:true})) if (k.url !== r.url) await c.delete(k);
    await c.put(r, copia); return res;
  };
  const vieja = (c, h) => !(Date.now() - Date.parse(c.headers.get('date')) < h * 36e5);
  const medio = /\/(img|sounds)\//.test(u.pathname);
  if (medio || u.searchParams.has('v')){
    e.respondWith(caches.match(r).then(c => {
      if (c && !vieja(c, medio ? 24 : 1)) return c;
      const red = fetch(r, medio ? {} : {cache:'no-cache'}).then(guardar);
      if (!c) return red.catch(async x => (await caches.match(r, {ignoreSearch:true})) || Promise.reject(x));
      e.waitUntil(red.catch(() => {})); return c;
    }));
  } else {
    e.respondWith(fetch(r, {cache:'no-cache'}).then(guardar).catch(async () => (await caches.match(r)) || (r.mode === 'navigate' && await caches.match('./', {ignoreSearch:true})) || Response.error()));
  }
});
