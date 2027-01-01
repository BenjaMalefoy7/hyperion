// Règles de la rubrique Envies, sans affichage : ce que l'on veut acheter, et ce qui l'a été. Les montants sont en centimes.
import { enDate, enJour } from './agenda.js'
import { AUTRES, deviner, euros, lireMontant } from './finance.js'
import { adresse, attributs, enClair, lirePage, nomDuSite } from './web.js'

const texte = (v) => (typeof v === 'string' ? v : '')
const entier = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0)
const id = () => globalThis.crypto.randomUUID()
const estJour = (j) => /^\d{4}-\d\d-\d\d$/.test(texte(j)) && enJour(enDate(j)) === j

// `photo` est la date de l'image gardée, `achete` le jour de l'achat, `depense` la ligne de Finance, `jeu` le jeu acheté.
export const nettoyerEnvies = (l) => (Array.isArray(l) ? l : []).filter((x) => x && typeof x === 'object' && texte(x.nom).trim()).map((x) => ({
  ...x, id: texte(x.id) || id(), nom: texte(x.nom).trim(), prix: entier(x.prix), lien: adresse(x.lien) ?? '', note: texte(x.note), photo: entier(x.photo), ajoute: entier(x.ajoute),
  favori: x.favori === true, achete: estJour(x.achete) ? x.achete : '', paye: entier(x.paye), depense: texte(x.depense), jeu: texte(x.jeu),
}))
export const nouvelleEnvie = (nom, plus = {}) => nettoyerEnvies([{ nom, ajoute: Date.now(), ...plus }])[0]

// « casque 129 € », « https://… » ou les deux. Sans € ni centimes, un nombre fait partie du nom : « iPhone 17 ».
export function lireEnvie(saisie) {
  let reste = texte(saisie).trim(), prix = 0, lien = ''
  const l = reste.match(/https?:\/\/\S+/i)?.[0] ?? (adresse(reste) ? reste : '')
  if (l) { lien = adresse(l) ?? ''; reste = reste.replace(l, ' ').trim() }
  const m = reste.match(/(?:^|\s)(\d[\d\s\u00a0\u202f]*(?:[.,]\d{1,2})?)\s?(?:€|euros?|eur)(?=\s|$)/i) ?? reste.match(/\s(\d+[.,]\d\d)$/)
  if (m) { prix = lireMontant(m[1]) ?? 0; reste = reste.replace(m[0], ' ') }
  const nom = reste.replace(/\s+/g, ' ').trim()
  return nom || lien ? { nom: nom || nomDuSite(lien), nomme: !!nom, prix, lien } : null
}

/* Les envies de jeux restent dans Jeux : on les montre ici, sans les copier. */
export const enviesDeJeux = (espace) => (espace.jeux ?? []).filter((j) => j.statut === 'envie' && !j.supprime)
  .map((j) => ({ id: j.id, nom: j.nom, prix: 0, seuil: j.prix, lien: j.lien, note: j.note, photo: 0, favori: j.favori, ajoute: 0, achete: '', deJeux: j }))
export const enAttente = (espace, avecJeux = true) => [...espace.envies.filter((e) => !e.achete), ...(avecJeux ? enviesDeJeux(espace) : [])].sort((a, b) => b.favori - a.favori || b.ajoute - a.ajoute)
export const achetees = (espace) => espace.envies.map((e, i) => [e, i]).filter(([e]) => e.achete).sort(([a, i], [b, j]) => b.achete.localeCompare(a.achete) || j - i).map(([e]) => e)
export function total(l) {
  const prix = l.filter((e) => e.prix), sans = l.length - prix.length
  return { somme: prix.reduce((n, e) => n + e.prix, 0), sans, phrase: prix.length ? `${euros(prix.reduce((n, e) => n + e.prix, 0))} en tout${sans ? `, sans compter ${sans > 1 ? `${sans} envies` : 'une envie'} sans prix` : ''}` : '' }
}

/* Acheter */
export const depenseDe = (espace, e) => (e.depense && espace.finance.mouvements.find((m) => m.id === e.depense)) || null
// La ligne de Finance fait foi : corrigée là-bas, elle l'est ici.
export const prixPaye = (espace, e) => { const m = depenseDe(espace, e); return m ? Math.abs(m.montant) : e.paye }
function noter(espace, e, jour, pose) {
  const { mouvements, categories } = espace.finance, existe = (nom) => categories.some((c) => !c.entree && c.nom === nom)
  let categorie = deviner(e.nom, mouvements, categories)
  if (e.jeu && existe('Jeux')) categorie = 'Jeux'
  else if (categorie === AUTRES && existe('Achats')) categorie = 'Achats'
  const m = { id: id(), texte: e.nom, montant: -e.paye, categorie, date: jour, pose, fixe: '' }
  mouvements.push(m)
  e.depense = m.id
  return m
}
const retirerDepense = (espace, e) => {
  const l = espace.finance.mouvements, i = l.findIndex((m) => e.depense && m.id === e.depense)
  return i < 0 ? null : [i, l.splice(i, 1)[0]]
}
// Rend l'envie achetée, sa dépense, et de quoi annuler. `paye` à 0 : un cadeau, Finance n'en sait rien.
export function acheter(espace, e, paye, maintenant = new Date()) {
  const jour = enJour(maintenant), jeu = e.deJeux
  const x = jeu ? nouvelleEnvie(e.nom, { jeu: jeu.id, lien: e.lien, note: e.note }) : e, avant = { ...x }
  if (jeu) { espace.envies.push(x); jeu.statut = 'afaire' }
  Object.assign(x, { achete: jour, paye, depense: '' })
  const depense = paye ? noter(espace, x, jour, maintenant.getTime()) : null
  return { envie: x, depense, annuler() {
    retirerDepense(espace, x)
    if (jeu) { espace.envies.splice(espace.envies.indexOf(x), 1); jeu.statut = 'envie' } else Object.assign(x, avant)
  } }
}
export function corrigerPaye(espace, e, paye) {
  const m = depenseDe(espace, e)
  e.paye = paye
  if (m) m.montant = -paye
}
export const noterAchat = (espace, e) => noter(espace, e, e.achete, Date.now())
// Finalement pas acheté : l'envie revient, sa dépense part.
export function remettre(espace, e) {
  const avant = { ...e }, d = retirerDepense(espace, e), jeu = e.jeu && (espace.jeux ?? []).find((j) => j.id === e.jeu && !j.supprime)
  const i = espace.envies.indexOf(e), statut = jeu?.statut
  if (jeu) { espace.envies.splice(i, 1); jeu.statut = 'envie' } else Object.assign(e, { achete: '', paye: 0, depense: '', prix: e.prix || avant.paye })
  return () => {
    if (jeu) { espace.envies.splice(i, 0, e); jeu.statut = statut } else Object.assign(e, avant)
    if (d) espace.finance.mouvements.splice(d[0], 0, d[1])
  }
}

/* Ce qu'une page de boutique dit de son produit : JSON-LD d'abord, puis les balises de partage. */
// « 1299.00 », « 1 299,00 », « 1.299,00 € » : le dernier séparateur suivi de un ou deux chiffres coupe les centimes.
export function lirePrix(v) {
  const t = String(v ?? '').replace(/[^\d.,]/g, ''), m = /^([\d.,]*?)(?:[.,](\d{1,2}))?$/.exec(t)
  const n = m && m[1] ? Number(m[1].replace(/[.,]/g, '')) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : 0
  return entier(n) && n < 1e9 ? n : 0
}
function* fouiller(x, fond = 0) {
  if (!x || typeof x !== 'object' || fond > 8) return
  if (Array.isArray(x)) { for (const y of x) yield* fouiller(y, fond + 1); return }
  if ([x['@type']].flat().some((t) => /^(Product|ProductGroup)$/.test(String(t).replace(/^.*\//, '')))) yield x
  for (const k of ['@graph', 'mainEntity', 'hasVariant', 'itemListElement', 'item']) if (x[k]) yield* fouiller(x[k], fond + 1)
}
const images = (v) => [v].flat().map((i) => (typeof i === 'string' ? i : texte(i?.url ?? i?.contentUrl))).filter(Boolean)
export function lireProduit(html, base) {
  const produits = []
  for (const [, corps] of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { produits.push(...fouiller(JSON.parse(corps.trim()))) } catch { /* bloc abîmé */ }
  }
  const balises = [...html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, '').matchAll(/<(?:meta|span|link|div)\b[^>]*\b(?:property|name|itemprop)\b[^>]*>/gi)].map(([b]) => attributs(b))
  const meta = (...noms) => noms.map((n) => balises.find((b) => [b.property, b.name, b.itemprop].some((k) => k?.toLowerCase() === n) && b.content)?.content).find(Boolean) ?? ''
  const offre = produits.flatMap((p) => [p.offers].flat()).flatMap((o) => (o ? [o, ...[o.offers, o.priceSpecification].flat().filter(Boolean)] : [])).find((o) => lirePrix(o.price ?? o.lowPrice))
  const monnaie = offre ? offre.priceCurrency : meta('product:price:currency', 'og:price:currency', 'pricecurrency')
  // Un prix dans une autre monnaie serait faux une fois écrit en euros.
  const prix = !monnaie || monnaie.toUpperCase() === 'EUR' ? lirePrix(offre ? offre.price ?? offre.lowPrice : meta('product:price:amount', 'og:price:amount', 'price')) : 0
  const page = lirePage(html, base)
  const urls = [...produits.flatMap((p) => images(p.image)), meta('og:image:secure_url', 'og:image', 'twitter:image')].flatMap((u) => { try { const x = new URL(u, base); return u && /^https?:$/.test(x.protocol) ? [x.href] : [] } catch { return [] } })
  // Le titre seul, sans prix ni photo, est souvent celui d'un contrôle anti-robots.
  const nom = enClair(texte(produits.find((p) => texte(p.name))?.name) || meta('og:title', 'twitter:title') || (prix || urls.length ? page.titre : '')).slice(0, 120)
  return { nom, prix, images: [...new Set(urls)].slice(0, 4) }
}
