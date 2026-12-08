// Fennex app: receives links, videos and photos shared from other apps (Android "Share" menu).
// Shared items are kept in a cache on the phone and the page is opened to check them.
const SHELL = "fennex-app-0.1.2";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then((c) => c.addAll(["./", "fox.svg", "icon-192.png"])).catch(() => {})); });
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("fennex-app-") && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === "POST" && url.pathname.endsWith("/share")) {
    e.respondWith((async () => {
      const form = await e.request.formData();
      const cache = await caches.open("shared");
      const text = ["url", "text", "title"].map((k) => form.get(k)).find((s) => typeof s === "string" && /https?:\/\//.test(s));
      let i = 0;
      if (text) await cache.put(new Request(`shared/${Date.now()}-t`), new Response(text, { headers: { "x-kind": "text" } }));
      for (const f of form.getAll("media")) {
        if (!(f instanceof File)) continue;
        await cache.put(new Request(`shared/${Date.now()}-${i++}`),
          new Response(f, { headers: { "content-type": f.type || "application/octet-stream", "x-name": encodeURIComponent(f.name), "x-kind": "file" } }));
      }
      return Response.redirect(new URL("./?shared=1", self.registration.scope).href, 303);
    })());
    return;
  }
  // The page itself: network first, so updates arrive; the cached copy when offline.
  if (e.request.mode === "navigate" && url.origin === location.origin) {
    e.respondWith(fetch(e.request).catch(() => caches.match("./")));
  }
});
