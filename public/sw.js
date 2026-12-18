// RedacPol ⚡: guarda la app en el móvil para que funcione sin conexión.
// Al publicar una versión nueva, cambia el número de VERSION.
const VERSION = "rc-v80";
const ARCHIVOS = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];
// Copia "limpia" de una respuesta: el navegador rechaza respuestas redirigidas en la navegación.
const limpia = async r => r.redirected ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r;
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(ARCHIVOS.map(u =>
    fetch(u, { cache: "reload" }).then(limpia).then(r => r.ok ? r : null).catch(() => null)
      .then(async r => r || await caches.match(u, { ignoreSearch: true })) // sin acceso o sin red: se conserva la copia anterior
      .then(r => r && c.put(u, r.clone ? r.clone() : r)).catch(() => null)
  ))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Primero la copia guardada (rápido y sin conexión); por detrás se actualiza si hay internet.
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const esPagina = e.request.mode === "navigate";
  // enlace personal de acceso (?k=…): va directo al servidor para guardar el permiso
  if (esPagina && url.searchParams.has("k")) {
    e.respondWith(fetch(e.request).catch(() => caches.match("./")));
    return;
  }
  const clave = esPagina ? "./" : e.request;
  e.respondWith(caches.open(VERSION).then(async c => {
    const guardado = await c.match(clave, { ignoreSearch: true });
    const red = fetch(esPagina ? "./" : e.request).then(limpia)
      .then(r => { if (r && r.ok) c.put(clave, r.clone()); return r; }).catch(() => null);
    if (guardado) { e.waitUntil(red); return guardado; }
    return (await red) || c.match("./") || Response.error();
  }));
});
