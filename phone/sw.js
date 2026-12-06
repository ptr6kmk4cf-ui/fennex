// Receives photos and videos shared to the installed app (Android "Share" menu), keeps them in a cache,
// and opens the page, which reads them from the cache. Nothing leaves the phone.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "POST" || !url.pathname.endsWith("/share")) return;
  e.respondWith((async () => {
    const form = await e.request.formData();
    const cache = await caches.open("shared");
    let i = 0;
    for (const f of form.getAll("media")) {
      if (!(f instanceof File)) continue;
      await cache.put(new Request(`shared/${Date.now()}-${i++}`),
        new Response(f, { headers: { "content-type": f.type || "application/octet-stream", "x-name": encodeURIComponent(f.name) } }));
    }
    return Response.redirect(new URL("./?shared=1", self.registration.scope).href, 303);
  })());
});
