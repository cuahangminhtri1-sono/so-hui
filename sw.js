/* Giúp sổ hụi mở được khi không có mạng. Có mạng thì luôn lấy bản mới trước. */
const TEN = 'sohui-', KHO = TEN + '10';
const FB = 'https://www.gstatic.com/firebasejs/10.12.5/', SDK = ['app', 'auth', 'firestore', 'storage'].map(x => FB + 'firebase-' + x + '.js');
const TEP = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(KHO).then(async c => { await c.addAll(TEP); await Promise.all(SDK.map(u => c.add(u).catch(() => { }))); }).then(() => self.skipWaiting())));
/* Chỉ dọn kho cũ của sổ hụi, không đụng kho của các app khác cùng địa chỉ */
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(a => Promise.all(a.filter(k => k.startsWith(TEN) && k !== KHO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
/* Máy tự báo: đọc tờ nhắc sổ để sẵn trong máy, mỗi ngày báo một lần */
const NHAC = 'nhac-sohui';
async function nhac() {
  try {
    if (!('Notification' in self) || Notification.permission !== 'granted' || !await caches.has(NHAC)) return;
    const c = await caches.open(NHAC), r = await c.match('./nhac.json'); if (!r) return; const x = await r.json(), t = new Date(), h = n => String(n).padStart(2, '0'), nay = t.getFullYear() + '-' + h(t.getMonth() + 1) + '-' + h(t.getDate());
    if (t.getHours() < x.gio) return; const b = await c.match('./da-bao'); if (b && await b.text() === nay) return;
    const v = (x.ngay[nay] || []).slice(), cu = Object.keys(x.ngay).filter(n => n >= x.lap && n < nay).length, tre = x.tre.day + x.tre.gop;
    if (!v.length && !tre && !cu) return; await c.put('./da-bao', new Response(nay)); if (!v.length && t.getDay() !== 1) return;
    const dong = v.slice(0, 5); if (v.length > 5) dong.push('Còn ' + (v.length - 5) + ' việc nữa'); if (x.tre.day) dong.push(x.tre.day + ' kỳ hụi tới ngày mà chưa ghi khui'); if (x.tre.gop) dong.push(x.tre.gop + ' khoản trả góp đang trễ'); if (cu && !tre) dong.push('Mấy ngày trước còn việc, mở sổ xem đã ghi chưa');
    await self.registration.showNotification(v.length ? 'Hôm nay có ' + v.length + ' việc trong sổ hụi' : 'Sổ hụi còn việc chưa xong', { body: dong.join('\n'), icon: 'icon-192.png', badge: 'icon-192.png', tag: 'nhac-ngay', lang: 'vi' });
  } catch (e) { }
}
self.addEventListener('periodicsync', e => { if (e.tag === NHAC) e.waitUntil(nhac()); });
self.addEventListener('message', e => { if (e.data === 'nhac') e.waitUntil(nhac()); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(a => { const c = a.find(w => w.url.startsWith(self.registration.scope) && !/[?&]view=/.test(w.url)); return c ? c.focus() : self.clients.openWindow('./#hom-nay'); })); });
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
