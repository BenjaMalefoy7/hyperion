// Règles de Finance, sans affichage. Les montants sont en centimes, négatifs pour une dépense.
import { decaler, ecart, enDate, enJour } from './agenda.js'

// Les catégories de départ ; Benjamin peut ensuite les changer, en ajouter et en enlever.
const cat = (nom, icone, couleur, mots, entree = false) => ({ nom, icone, couleur, mots, entree })
export const AUTRES = 'Autres', REVENUS = 'Revenus'
export const DEPART = [
  cat('Courses', 'panier', 'émeraude', 'courses supermarche delhaize colruyt carrefour lidl aldi intermarche leclerc auchan boulangerie boucherie marche'),
  cat('Sorties', 'couverts', 'brique', 'resto restaurant bar biere cafe cinema concert soiree uber eats deliveroo mcdo burger pizza sushi snack friterie kebab midi sandwich'),
  cat('Transport', 'voiture', 'ciel', 'essence diesel plein carburant train sncb sncf bus metro taxi parking peage garage voiture velo avion'),
  cat('Logement', 'maison', 'écorce', 'loyer electricite edf engie gaz eau charges credit pret meuble ikea travaux'),
  cat('Abonnements', 'boucle', 'violet', 'abonnement netflix spotify disney prime internet telephone gsm mobile proximus orange claude chatgpt salle sport assurance mutuelle'),
  cat('Achats', 'sac', 'prune', 'vetement chaussures amazon bol zalando coiffeur fnac vinted pull'),
  cat('Jeux', 'manette', 'nuit', 'steam jeu riot playstation xbox nintendo skin'),
  cat('Santé', 'croix', 'rubis', 'medecin docteur pharmacie dentiste kine medicament opticien'),
  cat('Cadeaux', 'cadeau', 'or', 'cadeau fleurs fleur bouquet anniversaire noel'),
  cat(AUTRES, 'etoile', 'ardoise', ''),
  cat('Salaire', 'mallette', 'émeraude', 'salaire paie', true),
  cat('Remboursements', 'retour', 'lagon', 'remboursement mutuelle', true),
  cat('Ventes', 'etiquette', 'brique', 'vente vendu vinted leboncoin', true),
  cat('Argent offert', 'cadeau', 'or', 'cadeau anniversaire noel', true),
  cat(REVENUS, 'bourse', 'olive', '', true),
]
// Celles-ci reçoivent tout ce qui n'a pas d'autre place : elles ne partent jamais et gardent leur nom.
export const gardee = (c) => c.nom === (c.entree ? REVENUS : AUTRES)
const texte = (v) => (typeof v === 'string' ? v : '')
const entier = (v) => (Number.isSafeInteger(v) ? v : 0)
const objets = (x) => (Array.isArray(x) ? x.filter((e) => e && typeof e === 'object') : [])
const estJour = (j) => typeof j === 'string' && /^\d{4}-\d\d-\d\d$/.test(j) && enJour(enDate(j)) === j
const nu = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const id = () => globalThis.crypto.randomUUID()

const defaut = (entree) => (entree ? REVENUS : AUTRES)
const ligne = (x, categories) => {
  const montant = entier(x.montant), entree = montant > 0
  return { ...x, id: texte(x.id) || id(), texte: texte(x.texte), montant, categorie: categories.some((c) => c.nom === x.categorie && c.entree === entree) ? x.categorie : defaut(entree) }
}
export const memeNom = (a, b) => nu(a).trim() === nu(b).trim()
function nettoyerCategories(l) {
  const vues = []
  for (const c of objets(l)) {
    const nom = texte(c.nom).trim()
    if (nom && !vues.some((v) => memeNom(v.nom, nom))) vues.push({ ...c, nom, icone: texte(c.icone), couleur: texte(c.couleur), mots: texte(c.mots), entree: c.entree === true })
  }
  const manque = DEPART.filter((d) => gardee(d) && !vues.some((v) => v.nom === d.nom && v.entree === d.entree))
  return [...vues.filter((v) => !manque.some((d) => memeNom(d.nom, v.nom))), ...manque.map((d) => ({ ...d }))]
}
// Ce que la page « Ce mois » peut montrer ou cacher.
export const BLOCS = { piles: 'Les piles de pièces par catégorie', barres: 'Les dépenses jour par jour', souvent: 'Les dépenses fréquentes, en un clic', fixes: 'Les dépenses fixes à venir, dans le coffre' }
export function nettoyerFinance(f) {
  // Avant les catégories au choix, toutes les rentrées étaient des « Revenus » : on les range une fois.
  const ancien = !Array.isArray(f?.categories)
  const categories = ancien ? DEPART.map((c) => ({ ...c })) : nettoyerCategories(f.categories)
  const lire = (x) => { const l = ligne(x, categories); return ancien && l.montant > 0 ? { ...l, categorie: deviner(l.texte, [], categories, true) } : l }
  return {
    ...f,
    categories,
    debutMois: Math.min(28, Math.max(1, entier(f?.debutMois) || 1)),
    montrer: Object.fromEntries(Object.keys(BLOCS).map((k) => [k, f?.montrer?.[k] !== false])),
    // Ce que la banque affichait à un instant donné : le solde repart toujours de là.
    solde: Number.isSafeInteger(f?.solde?.montant) && f.solde.date > 0 ? { montant: f.solde.montant, date: f.solde.date } : null,
    mouvements: objets(f?.mouvements).map((m) => ({ ...lire(m), date: estJour(m.date) ? m.date : enJour(new Date()), pose: entier(m.pose), fixe: texte(m.fixe) })).filter((m) => m.montant),
    fixes: objets(f?.fixes).map((x) => ({ ...lire(x), jour: Math.min(31, Math.max(1, entier(x.jour) || 1)), prochain: estJour(x.prochain) ? x.prochain : enJour(new Date()) })).filter((x) => x.montant),
  }
}

const monnaies = {}
export function euros(c, signe = false) {
  const centimes = c % 100 ? 2 : 0, plus = signe && c > 0
  const f = monnaies[`${centimes}${plus}`] ??= new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: centimes, ...(plus ? { signDisplay: 'always' } : {}) })
  return f.format((c || 0) / 100)
}
export function lireMontant(t) {
  const m = /^\s*(-)?\s*(\d[\d\s\u00a0\u202f]*)(?:[.,](\d{1,2}))?\s*(?:€|euros?|eur)?\s*$/i.exec(t)
  if (!m) return null
  const n = Number(m[2].replace(/\s/g, '')) * 100 + Number((m[3] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(n) ? (m[1] ? -n : n) : null
}

// La catégorie déjà choisie pour le même texte, sinon un mot connu ou le nom d'une catégorie.
const motsDe = (t) => nu(t).split(/[^a-z0-9]+/).filter((m) => m.length > 1)
const singulier = (m) => m.replace(/(?<=..)[sx]$/, '')
export function deviner(t, mouvements = [], categories = DEPART, entree = false) {
  const cible = nu(t).trim(), siennes = categories.filter((c) => c.entree === entree)
  const deja = mouvements.findLast((m) => m.montant > 0 === entree && nu(m.texte).trim() === cible)
  if (deja && deja.categorie !== defaut(entree) && siennes.some((c) => c.nom === deja.categorie)) return deja.categorie
  const mots = motsDe(t).map(singulier)
  const connait = (c) => motsDe(c.mots).some((m) => mots.includes(singulier(m))) || (motsDe(c.nom).length > 0 && motsDe(c.nom).every((m) => mots.includes(singulier(m))))
  return siennes.find(connait)?.nom ?? defaut(entree)
}
// « 1800 salaire » est une rentrée même sans le +, si son premier mot ne dit rien d'autre.
function entreeProbable(t, categories) {
  const [premier = ''] = motsDe(t)
  if (/^(salaire|paie|remboursement)s?$/.test(premier)) return true
  return deviner(premier, [], categories, true) !== REVENUS && deviner(premier, [], categories) === AUTRES
}

// Ce qui revient souvent : avec son montant s'il est toujours le même, sinon juste le mot.
export function frequentes(mouvements, aujourdhui) {
  const recents = mouvements.filter((m) => m.montant < 0 && m.texte && !m.fixe && m.date >= decaler(aujourdhui, -120))
  return Object.values(Object.groupBy(recents, (m) => nu(m.texte).trim())).filter((l) => l.length >= 3).sort((a, b) => b.length - a.length).slice(0, 6)
    .map((l) => ({ texte: l.at(-1).texte, montant: l.slice(-3).every((m) => m.montant === l.at(-1).montant) ? l.at(-1).montant : 0 }))
}

// « 12,50 courses hier » ou « +1800 salaire » : montant, texte, jour passé.
export function lireDepense(saisie, mouvements = [], maintenant = new Date(), categories = DEPART, rentree = false) {
  const jour = enJour(maintenant)
  let reste = saisie.normalize('NFC').trim(), date = jour
  const prendre = (motif, faire) => {
    const m = reste.match(motif)
    const d = m && faire(m)
    if (d) { date = d; reste = reste.replace(m[0], ' ').trim() }
  }
  const passe = (j, mois, an) => {
    let d = new Date(an ?? maintenant.getFullYear(), mois ?? maintenant.getMonth(), j)
    if (d.getDate() !== j) return null
    if (enJour(d) > jour) d = mois === undefined ? new Date(maintenant.getFullYear(), maintenant.getMonth() - 1, j) : new Date(d.getFullYear() - 1, mois, j)
    return d.getDate() === j ? enJour(d) : null
  }
  prendre(/(?:^|\s)(avant[- ]hier|hier|aujourd['’]hui)(?=\s|$)/i, (m) => decaler(jour, { a: m[1][1] === 'v' ? -2 : 0, h: -1 }[m[1][0].toLowerCase()]))
  prendre(/(?:^|\s)(?:le )?(\d{1,2})\/(\d{1,2})(?=\s|$)/i, (m) => passe(Number(m[1]), m[2] - 1))
  prendre(/\sle (\d{1,2})(?=\s|$)/i, (m) => passe(Number(m[1])))
  const m = reste.match(/(?:^|\s)([+-])?\s?(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\d)\s?(?:€|euros?(?=\s|$)|eur(?=\s|$))?/i)
  if (!m) return null
  const montant = Number(m[2].replace(/\s/g, '')) * 100 + Number((m[3] ?? '').padEnd(2, '0'))
  if (!montant || !Number.isSafeInteger(montant)) return null
  const quoi = reste.replace(m[0], ' ').replace(/\s+/g, ' ').trim()
  const entree = m[1] === '+' || (m[1] !== '-' && (rentree || entreeProbable(quoi, categories)))
  return ligne({ texte: quoi ? quoi[0].toUpperCase() + quoi.slice(1) : '', montant: entree ? montant : -montant, categorie: deviner(quoi, mouvements, categories, entree), date, pose: maintenant.getTime(), fixe: '' }, categories)
}

// Les dépenses fixes arrivées à leur jour deviennent des lignes normales. Rend vrai s'il y en a eu.
const auJour = (annee, mois, jour) => enJour(new Date(annee, mois, Math.min(jour, new Date(annee, mois + 1, 0).getDate())))
export function prochaineFois(jour, depuis) {
  const d = enDate(depuis)
  const ici = auJour(d.getFullYear(), d.getMonth(), jour)
  return ici >= depuis ? ici : auJour(d.getFullYear(), d.getMonth() + 1, jour)
}
export function ajouterFixes(f, maintenant = new Date()) {
  const jour = enJour(maintenant)
  let change = false
  for (const x of f.fixes) {
    for (let n = 0; x.prochain <= jour && n < 120; n++) {
      // Le numéro vient de la date : l'ordinateur et le téléphone, chacun de leur côté, écrivent la même ligne et non deux.
      const ligne = `${x.id}-${x.prochain}`
      if (!f.mouvements.some((m) => m.id === ligne)) f.mouvements.push({ id: ligne, texte: x.texte, montant: x.montant, categorie: x.categorie, date: x.prochain, pose: maintenant.getTime(), fixe: x.id })
      x.prochain = prochaineFois(x.jour, decaler(x.prochain, 1))
      change = true
    }
  }
  return change
}

// Compte ce qui s'est passé après le relevé ; le même jour, ce qui a été noté après.
export function solde(f) {
  if (!f.solde) return null
  const j = enJour(new Date(f.solde.date))
  return f.mouvements.reduce((n, m) => (m.date > j || (m.date === j && m.pose > f.solde.date) ? n + m.montant : n), f.solde.montant)
}
// Le mois commence le jour choisi, par exemple celui de la paie.
export function moisEnCours(aujourdhui, debut = 1) {
  const d = enDate(aujourdhui), m = d.getMonth() - (d.getDate() < debut ? 1 : 0)
  return [enJour(new Date(d.getFullYear(), m, debut)), enJour(new Date(d.getFullYear(), m + 1, debut - 1))]
}
// Ce qui tombera encore d'ici la fin du mois.
export function fixesAVenir(f, aujourdhui) {
  const [, fin] = moisEnCours(aujourdhui, f.debutMois)
  return f.fixes.filter((x) => x.prochain > aujourdhui && x.prochain <= fin).reduce((n, x) => n + x.montant, 0)
}

// Dépenses (ou rentrées) d'une période, découpées en jours, semaines ou mois selon sa longueur.
export function bilanDepenses(f, debut, fin, entree = false) {
  const signe = entree ? 1 : -1
  const tous = f.mouvements.filter((m) => m.date >= debut && m.date <= fin).sort((a, b) => b.date.localeCompare(a.date) || b.pose - a.pose)
  const vus = tous.filter((m) => m.montant * signe > 0)
  const total = vus.reduce((n, m) => n + Math.abs(m.montant), 0)
  const parCategorie = Object.entries(Object.groupBy(vus, (m) => m.categorie)).map(([nom, l]) => ({ nom, montant: l.reduce((n, m) => n + Math.abs(m.montant), 0) })).sort((a, b) => b.montant - a.montant)
  const jours = ecart(debut, fin) + 1
  const pas = jours <= 31 ? 'jour' : jours <= 100 ? 'semaine' : 'mois'
  const barres = []
  for (let j = debut; j <= fin;) {
    const d = enDate(j)
    const suivant = pas === 'jour' ? decaler(j, 1) : pas === 'semaine' ? decaler(j, 7) : enJour(new Date(d.getFullYear(), d.getMonth() + 1, 1))
    barres.push({ debut: j, fin: decaler(suivant, -1) < fin ? decaler(suivant, -1) : fin, montant: vus.reduce((n, m) => (m.date >= j && m.date < suivant ? n + Math.abs(m.montant) : n), 0) })
    j = suivant
  }
  return { vus, total, revenus: tous.reduce((n, m) => n + Math.max(0, m.montant), 0), jours, pas, barres, parCategorie }
}
