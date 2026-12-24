// Algibeira · service worker
// - Na instalação baixa TODOS os arquivos do app (precache.json) → abre e funciona 100% sem internet
// - Com rede, busca sempre a versão mais nova, então o app se atualiza sozinho
const C = 'algibeira-v1'
// arquivos com hash no nome nunca mudam: ficam num cache próprio que passa de uma versão para a outra,
// então uma atualização só baixa o que mudou
const A = 'algibeira-assets'
const SCOPE = self.registration.scope
const HASHED = /\/assets\/.+-[\w-]{8,}\.\w+$/
self.addEventListener('install', e => {
  self.skipWaiting()
  e.waitUntil(caches.open(C).then(async c => {
    await c.addAll([SCOPE, SCOPE + 'logo.svg', SCOPE + 'manifest.webmanifest']).catch(() => {})
    try {
      const { files } = await (await fetch(SCOPE + 'precache.json', { cache: 'no-store' })).json()
      const a = await caches.open(A)
      const get = async f => { const u = SCOPE + f; if (HASHED.test(u)) { if (!(await a.match(u))) await a.add(u) } else await c.add(u) }
      // aos poucos, para não travar a rede; um arquivo que falhe não impede o resto
      for (let i = 0; i < files.length; i += 6) await Promise.all(files.slice(i, i + 6).map(f => get(f).catch(() => {})))
    } catch { /* sem lista: continua com cache sob demanda */ }
  }))
})
// só mexe no que é daqui: no github.io, outros apps da mesma pessoa dividem o endereço
self.addEventListener('activate', e => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(k => k.startsWith('algibeira') && k !== C && k !== A).map(k => caches.delete(k)))
  // tira do cache os arquivos de versões antigas (mantém os da versão atual)
  try {
    const { files } = await (await fetch(SCOPE + 'precache.json', { cache: 'no-store' })).json()
    const keep = new Set(files.map(f => SCOPE + f)), a = await caches.open(A)
    for (const r of await a.keys()) if (!keep.has(r.url)) await a.delete(r)
  } catch { /* sem rede: limpa na próxima */ }
  await self.clients.claim()
})()))
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return
  const url = new URL(e.request.url)
  // arquivos com hash no nome nunca mudam: cache primeiro (rápido e offline)
  if (HASHED.test(url.pathname)) {
    e.respondWith(caches.match(e.request, { ignoreVary: true }).then(r => r || fetch(e.request).then(res => { if (res.ok) { const copy = res.clone(); caches.open(A).then(c => c.put(e.request, copy)) } return res })))
    return
  }
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r })
    .catch(() => caches.match(e.request).then(r => r || caches.match(SCOPE))))
})
