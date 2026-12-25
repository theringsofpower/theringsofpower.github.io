/* Service worker de La Forja de los Anillos.
   · Imágenes y sonidos: se sirven al instante desde la caché y se revisan por detrás; si cambias un archivo, se verá en la siguiente visita.
   · Página, código y estilos: siempre primero la red, preguntando al servidor si hay algo más nuevo (nunca se queda una versión vieja); sin conexión se usa la copia guardada.
   · Supabase y cualquier otro dominio: no se tocan. */
const CACHE = 'forja-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('forja-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;   // la música va en streaming (range)
  const guardar = async res => { if (res.ok && res.status === 200) await (await caches.open(CACHE)).put(r, res.clone()); return res; };
  if (/\/(img|sounds)\//.test(u.pathname)){
    e.respondWith(caches.match(r).then(c => {
      const red = fetch(r).then(guardar);
      if (!c) return red;
      e.waitUntil(red.catch(() => {})); return c;
    }));
  } else {
    e.respondWith(fetch(r, {cache:'no-cache'}).then(guardar).catch(async () => (await caches.match(r)) || (r.mode === 'navigate' && await caches.match('./', {ignoreSearch:true})) || Response.error()));
  }
});
