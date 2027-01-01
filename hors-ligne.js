// Garde l'appli sur le téléphone pour l'ouvrir sans réseau. La liste et la version sont posées par construire.js.
const VERSION = 'hyperion-d53b515901ad', FICHIERS = ["./","decor/fenetres.svg","decor/grain.png","decor/grimoires.svg","decor/piece-bibliotheque.svg","decor/piece-coffre.svg","decor/piece-observatoire.svg","decor/piece-rised.svg","decor/piece-souvenirs.svg","decor/piece-voliere.svg","decor/riside.svg","decor/tresor.svg","exemples/envies/baskets.svg","exemples/envies/cafetiere.svg","exemples/envies/casque.svg","exemples/envies/fauteuil.svg","exemples/envies/lampe.svg","garde.js","hyperion.webmanifest","icones/180.png","icones/192.png","icones/512.png","index.html","malle.svg","polices/fell.woff2","polices/jost-ext.woff2","polices/jost.woff2","telephone.css","telephone.js","ui/agenda.js","ui/carnet.js","ui/dessins.js","ui/dom.js","ui/envies.js","ui/exemples.js","ui/figures.js","ui/finance.js","ui/jetons.js","ui/lecture.js","ui/mails.js","ui/modele.js","ui/objets.js","ui/roue.js","ui/savoirs.js","ui/sousTitres.js","ui/synchro.js","ui/systeme.js","ui/web.js"]
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((n) => n !== VERSION && n.startsWith('hyperion-')).map((n) => caches.delete(n)))).then(() => self.clients.claim())))
// Android, « Partager » puis Hyperion : les fichiers attendent ici que la page les prenne.
async function partager(q) {
  const c = await caches.open('partage')
  for (const f of (await q.formData()).getAll('fichiers')) if (f.size) await c.put(`partage/${crypto.randomUUID()}`, new Response(f, { headers: { 'x-nom': encodeURIComponent(f.name), 'x-date': String(f.lastModified || 0) } }))
  return Response.redirect('./#fichiers', 303)
}
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'POST' && e.request.url === `${self.registration.scope}partage`) { e.respondWith(partager(e.request)); return }
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)))
})
