// Abre a Ficha sem internet: tenta a rede primeiro e, se ela falhar ou demorar, usa a última página guardada.
// As anotações e os dados do GitHub nunca passam por aqui: ficam no aparelho e quem envia é a própria página.
const CAIXA = 'ficha-1', FONTES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install', e => e.waitUntil(caches.open(CAIXA).then(c => c.add(new Request('./', { cache: 'no-cache' }))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ficha-') && n !== CAIXA).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  if (FONTES.test(q.url)) return e.respondWith((async () => {
    const c = await caches.open(CAIXA), g = await c.match(q); if (g) return g;
    const r = await fetch(q); if (r.ok || r.type === 'opaque') e.waitUntil(c.put(q, r.clone())); return r;
  })());
  if (q.mode !== 'navigate') return;
  const daRede = (async () => { const r = await fetch(q, { cache: 'no-cache' }); if (r.ok && !r.redirected) await (await caches.open(CAIXA)).put('./', r.clone()); return r; })();
  e.waitUntil(daRede.catch(() => {}));
  e.respondWith((async () => {
    const g = await (await caches.open(CAIXA)).match('./'); if (!g) return daRede;
    const lenta = new Promise(r => setTimeout(r, 4000, null)); // sinal fraco: não fica esperando
    const r = await Promise.race([daRede.catch(() => null), lenta]); return r && r.status < 500 ? r : g;
  })());
});
