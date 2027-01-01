// Apprentissage : les thèmes et leur dessin, les fils entre les notes, ce qui est à relire. Rien ici ne touche à l'écran.
import { sansAccent } from './modele.js'
import { FIGURES } from './figures.js'

export const COULEURS = [['#5fd0a0', '#1f6b50'], ['#7dc4f2', '#223a5c'], ['#f08f7c', '#7a2b22'], ['#c8a4f0', '#4d3568'], ['#eab062', '#6b4526'], ['#f2dc8a', '#6a5a1e'], ['#f79ac2', '#6d2c4c'], ['#8fe3e8', '#1f5f66'], ['#c3dc7a', '#4c5f1e'], ['#e4efe9', '#4a5f56']]
const JOUR = 86_400_000
const texte = (v) => (typeof v === 'string' ? v : '')

/* Une note : sa première ligne sert de titre, la suite se lit une fois ouverte. */
export const titreNote = (n) => n.texte.trim().split('\n')[0].slice(0, 300)
export const suiteNote = (n) => n.texte.trim().split('\n').slice(1).map((l) => l.trim()).filter(Boolean)
// « En bref : … » se lit comme une fiche ; une ligne sans intitulé reste une phrase.
const INTITULES = ['En bref', 'Au début', 'Attention', 'Pour gagner', 'Passage', 'Détails', 'Vidéo du']
export function lireLigne(l) {
  const [, nom, reste] = l.match(/^([^:]{3,14}?)\s*:\s*(.+)$/) ?? []
  const connu = nom && INTITULES.find((i) => sansAccent(i) === sansAccent(nom))
  return connu ? [connu, reste] : ['', l]
}
export const enBref = (n) => suiteNote(n).map(lireLigne).find(([k]) => k === 'En bref')?.[1] ?? ''

/* À relire : une note s'efface doucement, la relire la rallume, et elle tient ensuite plus longtemps. */
export const ECARTS = [7, 14, 30, 60, 120]
export const prochainEcart = (n) => ECARTS[Math.min(n.relues || 0, ECARTS.length - 1)]
const attente = (n, t) => (t - Math.max(n.relu || 0, n.date || 0)) / (prochainEcart(n) * JOUR)
export const aRelire = (n, t = Date.now()) => attente(n, t) >= 1
// 1 : elle brille ; elle commence à pâlir à la moitié de son temps, et ne s'éteint jamais tout à fait.
export function clarte(n, t = Date.now()) {
  const a = attente(n, t)
  return a <= 0.5 ? 1 : a < 1 ? 1 - (a - 0.5) * 1.1 : Math.max(0.24, 0.45 - (a - 1) * 0.21)
}
export const relectures = (notes, t = Date.now()) => notes.filter((n) => aRelire(n, t)).sort((a, b) => attente(b, t) - attente(a, t))
// Rend de quoi annuler.
export function relire(n, t = Date.now()) {
  const { relu, relues } = n
  Object.assign(n, { relu: t, relues: (relues || 0) + 1 })
  return () => Object.assign(n, { relu, relues })
}

/* Les fils : « note~note », ou « note~biblio/numéro » vers un livre, un film ou un jeu. */
export const nouer = (a, b) => [a, b].sort().join('~')
export const autour = (fils, id) => fils.map((f) => f.split('~')).filter((f) => f.includes(id)).map(([a, b]) => (a === id ? b : a))
export function trouverChose(espace, ref) {
  const [, ou, id] = ref?.match(/^(biblio|jeux)\/(.+)$/) ?? []
  if (!ou) return espace.notes.find((n) => n.id === ref)
  return espace[ou]?.find((x) => x.id === id && !x.supprime)
}

/* Les thèmes : un par catégorie, avec son dessin, sa lueur, sa place dans le ciel et la place de chaque étoile. */
const mots = (t) => sansAccent(t).split(/[^a-z0-9]+/).filter((x) => x.length > 1)
// « Guitare » donne la lyre ; sinon, un dessin encore libre.
export function suggerer(nom, pris = []) {
  const m = mots(nom), cles = Object.keys(FIGURES)
  const va = (f) => f.mots.split(' ').some((a) => m.some((b) => a === b || (b.length > 3 && a.length > 3 && (a.startsWith(b) || b.startsWith(a)))))
  return cles.find((k) => va(FIGURES[k])) ?? cles.find((k) => !pris.includes(k)) ?? 'vif'
}
export const themeDe = (espace, c) => espace.themes.find((t) => t.nom === c)
export function placeLibre(espace) {
  const prises = espace.categories.map((c) => themeDe(espace, c)?.place)
  let i = 0
  while (prises.includes(i)) i++
  return i
}
// Donne ce qui manque à chaque catégorie, sans jamais déplacer ce qui a déjà sa place. Dit si quelque chose a changé.
export function rangerThemes(espace) {
  let change = false
  const vues = new Set()
  for (const c of espace.categories) {
    let t = themeDe(espace, c)
    if (!t) { t = { nom: c, place: -1, figure: suggerer(c, espace.themes.map((x) => x.figure)), couleur: espace.themes.length % COULEURS.length, etoiles: [] }; espace.themes.push(t); change = true }
    if (t.place < 0 || vues.has(t.place)) { t.place = -1; t.place = placeLibre(espace); change = true }
    vues.add(t.place)
    // Une étoile garde sa place ; celle d'une note partie sert à la prochaine.
    const siennes = espace.notes.filter((n) => n.sujet === c), la = new Set(siennes.map((n) => n.id))
    t.etoiles.forEach((id, i) => { if (id && !la.has(id)) { t.etoiles[i] = null; change = true } })
    for (const n of siennes.reverse()) if (!t.etoiles.includes(n.id)) { const trou = t.etoiles.indexOf(null); if (trou < 0) t.etoiles.push(n.id); else t.etoiles[trou] = n.id; change = true }
  }
  return change
}
export function renommerCategorie(espace, de, a) {
  espace.categories[espace.categories.indexOf(de)] = a
  // Un ancien thème du même nom, gardé après une suppression, s'efface devant celui-ci.
  if (de !== a) espace.themes = espace.themes.filter((t) => t.nom !== a)
  const t = themeDe(espace, de)
  if (t) t.nom = a
  for (const n of espace.notes) if (n.sujet === de) n.sujet = a
}
// Ses notes restent, sans catégorie. Rend de quoi annuler.
export function enleverCategorie(espace, c) {
  const i = espace.categories.indexOf(c), siennes = espace.notes.filter((n) => n.sujet === c), t = themeDe(espace, c), etoiles = [...(t?.etoiles ?? [])]
  espace.categories.splice(i, 1)
  for (const n of siennes) n.sujet = ''
  return () => { espace.categories.splice(i, 0, c); for (const n of siennes) n.sujet = c; if (t) t.etoiles = etoiles }
}

const point = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && v >= 0 && v <= 200)
export function nettoyerSavoirs(espace) {
  const vus = new Set()
  const themes = (Array.isArray(espace.themes) ? espace.themes : []).filter((t) => t && espace.categories.includes(t.nom) && !vus.has(t.nom) && vus.add(t.nom)).map((t) => {
    const traits = (Array.isArray(t.traits) ? t.traits : []).filter((l) => Array.isArray(l) && l.length > 1 && l.every(point)).slice(0, 12)
    return {
      nom: t.nom, place: Number.isInteger(t.place) && t.place >= 0 && t.place < 200 ? t.place : -1, couleur: COULEURS[t.couleur] ? t.couleur : 0,
      figure: Object.hasOwn(FIGURES, texte(t.figure)) ? t.figure : suggerer(t.nom), ...(traits.length ? { traits } : {}),
      etoiles: (Array.isArray(t.etoiles) ? t.etoiles : []).map((id) => texte(id) || null),
    }
  })
  const fils = [...new Set((Array.isArray(espace.fils) ? espace.fils : []).map(texte))].filter((f) => { const [a, b, c] = f.split('~'); return b && !c && a !== b && trouverChose(espace, a) && trouverChose(espace, b) })
  return { ...espace, themes, fils }
}
