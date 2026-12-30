// Adds the headers that let the final cutout use several CPU threads, and keeps the large AI files.
const KEEP = 'booth-files-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('booth-files-') && k !== KEEP) await caches.delete(k);
  await (await caches.open(KEEP)).delete(new URL('models/modnet.onnx', self.registration.scope).href); // replaced by a smaller file
  await self.clients.claim();
})()));
async function answer(req) {
  const big = /\/(models|wasm|ort)\/[^/]+$/.test(new URL(req.url).pathname);
  const cache = big ? await caches.open(KEEP).catch(() => null) : null;
  let res = await cache?.match(req.url);
  if (!res) { res = await fetch(req); if (cache && res.status === 200) cache.put(req.url, res.clone()).catch(() => {}); }
  if (!res.status || res.type === 'opaqueredirect') return res;
  const headers = new Headers(res.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin'); headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  return new Response([204, 304].includes(res.status) ? null : res.body, { status: res.status, statusText: res.statusText, headers });
}
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(answer(e.request)); });
