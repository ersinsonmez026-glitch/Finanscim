// Finansçım: sayfayı telefonda saklar; uygulama hemen (internetsiz de) açılır.
// Önce saklanan sayfa gösterilir, arkada yenisi indirilir; yeni sürüm bir SONRAKİ açılışta görünür.
// Kullanıcı kayıtlarına (localStorage / IndexedDB) dokunmaz.
const CACHE = 'finanscim-sayfa-v1';
const PAGE = './index.html';
const FILES = ['./manifest.json', './icon-192.png', './icon-512.png'];

async function refresh(key){
  const res = await fetch(key, { cache:'no-cache' });
  if(res.ok && !res.redirected) await (await caches.open(CACHE)).put(key, res.clone());
  return res;
}
self.addEventListener('install', e=>{
  self.skipWaiting();
  e.waitUntil(Promise.all([PAGE, ...FILES].map(refresh)));
});
self.addEventListener('activate', e=>{
  e.waitUntil((async ()=>{
    for(const k of await caches.keys()) if(k.startsWith('finanscim-') && k!==CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e=>{
  const url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if(e.request.method!=='GET' || url.origin!==scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  const key = (rel==='' || rel==='index.html') ? PAGE : (FILES.includes('./'+rel) ? './'+rel : null);
  if(!key) return;
  const fresh = refresh(key);
  e.waitUntil(fresh.catch(()=>{}));
  e.respondWith(caches.open(CACHE).then(c=>c.match(key)).then(hit=>hit || fresh));
});
