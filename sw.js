/* Giúp sổ hụi mở được khi không có mạng. Có mạng thì luôn lấy bản mới trước. */
const TEN = 'sohui-', KHO = TEN + '4';
const FB = 'https://www.gstatic.com/firebasejs/10.12.5/', SDK = ['app', 'auth', 'firestore', 'storage'].map(x => FB + 'firebase-' + x + '.js');
const TEP = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(KHO).then(async c => { await c.addAll(TEP); await Promise.all(SDK.map(u => c.add(u).catch(() => { }))); }).then(() => self.skipWaiting())));
/* Chỉ dọn kho cũ của sổ hụi, không đụng kho của các app khác cùng địa chỉ */
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(a => Promise.all(a.filter(k => k.startsWith(TEN) && k !== KHO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  /* phần đăng nhập của Google có số bản trong địa chỉ, không đổi, nên lấy trong máy trước */
  if (r.method === 'GET' && r.url.startsWith(FB)) { e.respondWith((async () => { const kho = await caches.open(KHO), c = await kho.match(r.url); if (c) return c; const t = await fetch(r); if (t.ok) await kho.put(r.url, t.clone()); return t; })()); return; }
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const kho = await caches.open(KHO), dung = new AbortController(), hen = setTimeout(() => dung.abort(), 5000);
    try {
      const t = await fetch(r.url, { cache: 'no-cache', signal: dung.signal });
      if (t.ok) await kho.put(r.url.split(/[?#]/)[0], t.clone());
      return t;
    } catch {
      return (await kho.match(r.url.split(/[?#]/)[0])) || (r.mode === 'navigate' && await kho.match('./')) || Response.error();
    } finally { clearTimeout(hen); }
  })());
});
