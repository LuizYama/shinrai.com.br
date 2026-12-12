/* Shinrai Pharma: service worker do app (PWA).
   Páginas: rede primeiro, cópia salva se estiver sem internet, senão a página /offline/.
   Imagens, ícones e CSS do próprio site: usa a cópia salva e atualiza em segundo plano.
   Nada de outros domínios (login, pagamento, Supabase) passa por aqui. */
const VERSAO = 'shinrai-app-v1';
const PAGINAS = VERSAO + '-paginas';
const ARQUIVOS = VERSAO + '-arquivos';
const PRECACHE = ['/', '/noticias/', '/offline/', '/manifest.webmanifest',
  '/app/app.js', '/app/icone-192.png', '/app/icone-512.png'];
const LIMITE_PAGINAS = 60;
const LIMITE_ARQUIVOS = 150;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGINAS).then((c) => c.addAll(PRECACHE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n.startsWith('shinrai-app-') && !n.startsWith(VERSAO)).map((n) => caches.delete(n)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

async function aparar(nome, limite) {
  const c = await caches.open(nome);
  const chaves = await c.keys();
  for (let i = 0; i < chaves.length - limite; i++) await c.delete(chaves[i]);
}

async function pagina(e) {
  const req = e.request;
  try {
    const resp = (await e.preloadResponse) || (await fetch(req));
    if (resp && resp.ok && resp.type === 'basic') {
      const copia = resp.clone();
      const url = new URL(req.url);
      url.hash = ''; url.search = '';
      caches.open(PAGINAS).then((c) => c.put(url.href, copia)).then(() => aparar(PAGINAS, LIMITE_PAGINAS));
    }
    return resp;
  } catch (err) {
    const url = new URL(req.url);
    url.hash = ''; url.search = '';
    const salvo = (await caches.match(url.href)) || (await caches.match(url.href.endsWith('/') ? url.href : url.href + '/'));
    return salvo || (await caches.match('/offline/')) || Response.error();
  }
}

async function arquivo(e) {
  const c = await caches.open(ARQUIVOS);
  const salvo = await c.match(e.request);
  const rede = fetch(e.request).then((resp) => {
    if (resp && resp.ok && resp.type === 'basic') {
      c.put(e.request, resp.clone()).then(() => aparar(ARQUIVOS, LIMITE_ARQUIVOS));
    }
    return resp;
  }).catch(() => salvo);
  if (salvo) { e.waitUntil(rede); return salvo; }
  return rede;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;
  if (req.mode === 'navigate') { e.respondWith(pagina(e)); return; }
  if (/\.(png|jpe?g|webp|gif|svg|ico|css|woff2?|webmanifest)$/i.test(url.pathname) || url.pathname === '/app/app.js') {
    e.respondWith(arquivo(e));
  }
});
