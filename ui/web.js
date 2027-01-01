// Règles de la rubrique Web, sans affichage : des raccourcis vers des sites, rangés par catégories.
const texte = (v) => (typeof v === 'string' ? v : '')
const id = () => globalThis.crypto.randomUUID()
const nombre = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)

// « youtube.com » suffit. Rend l'adresse complète, ou null si ce n'en est pas une.
export function adresse(saisie) {
  const t = texte(saisie).trim()
  if (!t || /\s/.test(t) || t.length > 2000) return null
  const locale = /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#]|$)/i.test(t)
  if (!/^https?:\/\//i.test(t) && !locale && !/^[^/?#@:]+\.\p{L}{2,}(:\d+)?([/?#]|$)/u.test(t)) return null
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `${locale ? 'http' : 'https'}://${t}`)
    // Un mot de passe glissé dans une adresse ne se garde pas.
    u.username = u.password = ''
    return u.href
  } catch { return null }
}
export const hote = (lien) => { try { return new URL(lien).host.replace(/^www\./, '') } catch { return '' } }
// En attendant mieux : « https://www.lequipe.fr/ » donne « Lequipe ».
export function nomDuSite(lien) {
  const h = hote(lien).replace(/:\d+$/, '')
  if (/^[\d.]+$/.test(h)) return h
  const morceaux = h.split('.'), mot = morceaux.length > 2 && /^(com?|org|net|gouv|gov|ac)$/.test(morceaux.at(-2)) ? morceaux.at(-3) : morceaux.at(-2) ?? h
  return mot ? mot[0].toUpperCase() + mot.slice(1) : h
}
export const nettoyerWeb = (l) => (Array.isArray(l) ? l : []).filter((x) => x && typeof x === 'object' && adresse(x.lien)).map((x) => ({
  ...x, id: texte(x.id) || id(), lien: adresse(x.lien), nom: texte(x.nom).trim() || nomDuSite(adresse(x.lien)), groupe: texte(x.groupe).trim(),
  icone: /^data:image\/(png|webp);base64,/.test(texte(x.icone)) ? x.icone : '', vues: nombre(x.vues), vu: nombre(x.vu),
}))
export const nouveauSite = (lien, plus = {}) => nettoyerWeb([{ lien, ...plus }])[0]
const pareil = (a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0
export const trouverGroupe = (groupes, nom) => groupes.find((g) => pareil(g, nom.trim()))
// Les raccourcis et leurs catégories, dans l'ordre choisi. « papiers » et « Papiers » n'en font qu'une.
export function rangerWeb(web, categories) {
  const sites = nettoyerWeb(web), categoriesWeb = []
  for (const c of [...(Array.isArray(categories) ? categories : []), ...sites.map((s) => s.groupe)]) {
    const nom = texte(c).trim()
    if (nom && !trouverGroupe(categoriesWeb, nom)) categoriesWeb.push(nom)
  }
  return { web: sites.map((s) => ({ ...s, groupe: s.groupe && trouverGroupe(categoriesWeb, s.groupe) })), categoriesWeb }
}
// Ce qui n'est pas rangé d'abord, puis chaque catégorie, même vide.
export const parGroupes = (sites, categories) => ['', ...categories].map((g) => [g, sites.filter((s) => s.groupe === g)])
export function nomLibre(categories, base = 'Nouvelle catégorie') {
  let n = 1, nom = base
  while (trouverGroupe(categories, nom)) nom = `${base} ${++n}`
  return nom
}
// Pose un raccourci juste avant un autre, ou au bout d'une catégorie.
export function placer(sites, x, groupe, avant = null) {
  if (x === avant) return
  sites.splice(sites.indexOf(x), 1)
  x.groupe = groupe
  sites.splice(avant ? sites.indexOf(avant) : sites.length, 0, x)
}
export const habituels = (sites, n = 4) => [...sites].sort((a, b) => b.vues - a.vues || b.vu - a.vu).slice(0, n)

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' }
export const enClair = (t) => t.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (tout, k) => {
  if (k[0] !== '#') return ENTITES[k.toLowerCase()] ?? tout
  const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : Number(k.slice(1))
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
}).replace(/\s+/g, ' ').trim()
export const attributs = (balise) => Object.fromEntries([...balise.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)].map(([, k, a, b, c]) => [k.toLowerCase(), enClair(a ?? b ?? c)]))
// Ce qu'une page dit d'elle-même : son nom, son titre, et ses logos, le plus net d'abord.
export function lirePage(html, base) {
  const tete = html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, ''), metas = [...tete.matchAll(/<meta\b[^>]*>/gi)].map(([b]) => attributs(b))
  const meta = (...noms) => noms.map((n) => metas.find((m) => (m.property ?? m.name)?.toLowerCase() === n)?.content).find(Boolean) ?? ''
  const cote = (l) => (/apple-touch-icon/i.test(l.rel) ? 180 : /svg/i.test(l.type ?? '') || /\.svg(\?|$)/i.test(l.href) ? 128 : parseInt(l.sizes) || 16)
  const icones = [...tete.matchAll(/<link\b[^>]*>/gi)].map(([b]) => attributs(b)).filter((l) => l.href && /(^|\s)(icon|apple-touch-icon(-precomposed)?)(\s|$)/i.test(l.rel ?? '')).sort((a, b) => cote(b) - cote(a)).map((l) => l.href)
  const urls = [...icones, '/favicon.ico'].flatMap((u) => { try { const x = new URL(u, base); return /^https?:$/.test(x.protocol) ? [x.href] : [] } catch { return [] } })
  return { site: meta('og:site_name', 'application-name', 'apple-mobile-web-app-title').slice(0, 60), titre: enClair(tete.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').slice(0, 80), icones: [...new Set(urls)].slice(0, 5) }
}
