// 電波が無くても開けるようにする係（site/sw.js）。site_app.js が __印__ を埋めて書き出す。
//   ページ … まず新しいものを取りに行き、だめなら（4秒待っても来なければ）前に見たものを出す
//   写真・地図・書体 … 一度見たものはしまっておいて、次はそこから出す。増えすぎたら古い順に捨てる
const SHELL = "shell-e1c455ac", PAGES = "pages-1", IMGS = "imgs-1", MAPS = "maps-1", FONTS = "fonts-1";
const CORE = ["app.js?v=4c954818","areas.html","data/shops.js?v=e9d5b210","data/spas.js?v=26f3bd57","feature/index.html","https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js","https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.min.css","https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.min.js","https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css","https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js","https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.css","https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.js","icons/icon-192.png","index.html","map.html","offline.html","saved.html","spa/index.html","spa/map.html","style.css?v=332d3c20","worth.html"];
const CAP = { [PAGES]: 150, [IMGS]: 400, [MAPS]: 600, [FONTS]: 200 };

self.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  await Promise.all(CORE.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const keep = new Set([SHELL, PAGES, IMGS, MAPS, FONTS]);
  for (const k of await caches.keys()) if (!keep.has(k)) await caches.delete(k);
  await self.clients.claim();
})()));

async function put(name, req, res) {
  try {
    const c = await caches.open(name);
    await c.put(req, res);
    const ks = await c.keys();
    for (let i = 0; i < ks.length - CAP[name]; i++) await c.delete(ks[i]);
  } catch (e) { /* いっぱいのときは、しまわずに出すだけ */ }
}
async function kept(name, e) {
  const hit = await caches.match(e.request);
  if (hit) return hit;
  const res = await fetch(e.request);
  if (res.ok || res.type === "opaque") e.waitUntil(put(name, e.request, res.clone()));
  return res;
}
async function pageOf(e) {
  const key = e.request.url.split(/[?#]/)[0].replace(/\/$/, "/index.html");
  const net = fetch(e.request).then((res) => {
    if (res.ok && !res.redirected) e.waitUntil(put(PAGES, key, res.clone()));
    return res;
  });
  net.catch(() => {});
  const old = (await (await caches.open(PAGES)).match(key)) || (await caches.match(key));
  try {
    return await (old ? Promise.race([net, new Promise((_, ng) => setTimeout(ng, 4000))]) : net);
  } catch (err) {
    return old || (await caches.match(new URL("offline.html", self.registration.scope).href)) || Response.error();
  }
}
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.origin === location.origin) {
    if (r.mode === "navigate") return e.respondWith(pageOf(e));
    if (/\.(jpe?g|png|svg|webp)$/i.test(u.pathname)) return e.respondWith(kept(IMGS, e));
    if (/\.(css|js)$/.test(u.pathname) && u.searchParams.has("v")) return e.respondWith(kept(PAGES, e));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || /^(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(u.hostname)) return e.respondWith(kept(FONTS, e));
  if (u.hostname === "tiles.openfreemap.org" && u.pathname === "/planet") return e.respondWith(fetch(r).then((res) => { if (res.ok) e.waitUntil(put(MAPS, r, res.clone())); return res; }).catch(() => caches.match(r).then((x) => x || Response.error())));
  if (/^(cyberjapandata\.gsi\.go\.jp|tiles\.openfreemap\.org)$/.test(u.hostname)) return e.respondWith(kept(MAPS, e));
});
