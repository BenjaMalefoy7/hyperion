// Règles de l'appli, sans affichage : testables seules et réutilisables pour la future version web.
import { enJour, nettoyerAgenda } from './agenda.js'
import { nettoyerCarnet, nettoyerTaches } from './carnet.js'
import { nettoyerFinance } from './finance.js'
import { nettoyerMails } from './mails.js'
import { rangerWeb } from './web.js'
import { nettoyerEnvies } from './envies.js'
import { nettoyerSavoirs } from './savoirs.js'
import { nettoyerSousTitres } from './sousTitres.js'
import { nettoyerLectures, nettoyerSeance } from './lecture.js'

export const TYPES = {
  livre: { nom: 'Livres', ajout: 'Ajouter un livre', auteur: 'Auteur', statuts: { afaire: 'À lire', encours: 'En cours', fini: 'Lu' } },
  film: { nom: 'Films', ajout: 'Ajouter un film', auteur: 'Réalisateur ou année', statuts: { afaire: 'À voir', fini: 'Vu' } },
  serie: { nom: 'Séries', ajout: 'Ajouter une série', auteur: 'Créateur ou année', statuts: { afaire: 'À voir', encours: 'En cours', fini: 'Vue' } },
  // Le nom de ce rayon est choisi par l'utilisateur ; il n'existe que s'il le crée.
  fanfic: { nom: 'Fanfictions', ajout: 'Ajouter une fanfiction, ou coller son lien', auteur: 'Auteur', statuts: { afaire: 'À lire', encours: 'En cours', fini: 'Lue' } },
}

export const donneesVides = () => ({
  version: 1,
  reglages: { espace: 'perso' },
  espaces: { perso: { biblio: [], lectures: [], seance: null, notes: [], categories: [], themes: [], fils: [], documents: [], clips: [], medias: [], jeux: [], montages: [], agenda: [], envies: [], web: [], categoriesWeb: [], finance: nettoyerFinance({}), mails: nettoyerMails({}) }, pro: { mails: nettoyerMails({}), biblio: [], lectures: [], seance: null, notes: [], categories: [], themes: [], fils: [], documents: [], clips: [], medias: [], taches: [], carnet: [], web: [], categoriesWeb: [] } },
})

const nombre = (v, max = 99999) => Math.min(max, Math.max(0, Math.floor(Number(v)) || 0))
const texte = (v) => (typeof v === 'string' ? v : '')
const objets = (x) => (Array.isArray(x) ? x.filter((e) => e && typeof e === 'object') : [])
const id = () => globalThis.crypto.randomUUID()

// La page atteinte, un jour après l'autre. Le premier jalon, sans jour, est la page déjà connue avant qu'on les note.
const nettoyerJalons = (l, page) => {
  const vus = objets(l).filter((x) => x.jour === '' || /^\d{4}-\d\d-\d\d$/.test(x.jour)).map((x) => ({ jour: x.jour, page: nombre(x.page) }))
  return vus.length ? vus : [{ jour: '', page }]
}
// Appelé à chaque enregistrement : un seul jalon par jour et par livre, et une erreur corrigée le jour même ne laisse pas de trace.
export function poserJalons(biblio, maintenant = new Date()) {
  const jour = enJour(maintenant)
  for (const b of biblio) {
    if (b.type !== 'livre' || !b.jalons) continue
    const { jalons } = b, dernier = jalons.at(-1)
    if (dernier.page === b.page) continue
    // La page tapée en ajoutant un livre déjà entamé n'a pas été lue ce jour-là.
    if (dernier.jour === jour || (jalons.length === 1 && enJour(new Date(b.ajoute)) === jour)) dernier.page = b.page
    else jalons.push({ jour, page: b.page })
    if (jalons.length > 1 && jalons.at(-2).page === jalons.at(-1).page) jalons.pop()
  }
}
export function nettoyerTitre(b) {
  const type = TYPES[b.type] ? b.type : 'livre'
  const pages = nombre(b.pages)
  return {
    ...b, id: texte(b.id) || id(), type, titre: texte(b.titre), auteur: texte(b.auteur), avis: texte(b.avis),
    statut: TYPES[type].statuts[b.statut] ? b.statut : 'afaire',
    possede: !!b.possede, favori: !!b.favori, etoiles: nombre(b.etoiles, 5), pages, page: pages ? nombre(b.page, pages) : nombre(b.page),
    couverture: nombre(b.couverture, Number.MAX_SAFE_INTEGER),
    annee: nombre(b.annee, 9999), duree: nombre(b.duree), saisons: nombre(b.saisons), episodes: nombre(b.episodes), resume: texte(b.resume),
    ajoute: nombre(b.ajoute, Number.MAX_SAFE_INTEGER), fini: nombre(b.fini, Number.MAX_SAFE_INTEGER),
    commence: nombre(b.commence, Number.MAX_SAFE_INTEGER), relus: (Array.isArray(b.relus) ? b.relus : []).map((t) => nombre(t, Number.MAX_SAFE_INTEGER)).filter(Boolean), jalons: nettoyerJalons(b.jalons, pages ? nombre(b.page, pages) : nombre(b.page)),
    score: nombre(b.score) || 1000, duels: nombre(b.duels),
    saga: texte(b.saga), genre: texte(b.genre), tome: nombre(b.tome), lien: texte(b.lien), isbn: texte(b.isbn), cherche: nombre(b.cherche, Number.MAX_SAFE_INTEGER),
  }
}

// Le volume de chaque piste d'un clip, de 0 à 1. Avant, on ne pouvait que couper : `muettes` donnait les numéros des sons coupés.
function volumesDe({ volumes, muettes }) {
  if (Array.isArray(volumes)) return { volumes: volumes.slice(0, 12).map(part), muettes: undefined }
  const coupes = Array.isArray(muettes) ? muettes.filter((k) => Number.isInteger(k) && k >= 0 && k < 12) : []
  return coupes.length ? { volumes: Array.from({ length: Math.max(...coupes) + 1 }, (_, k) => (coupes.includes(k) ? 0 : 1)), muettes: undefined } : {}
}
export const nettoyerFichier = (d) => ({
  ...d, id: texte(d.id) || id(), nom: texte(d.nom), mots: texte(d.mots), fichier: texte(d.fichier), chemin: texte(d.chemin),
  categorie: texte(d.categorie).trim() || 'Divers', taille: nombre(d.taille, Number.MAX_SAFE_INTEGER), date: nombre(d.date, Number.MAX_SAFE_INTEGER), cree: nombre(d.cree, Number.MAX_SAFE_INTEGER), supprime: !!d.supprime,
  favori: !!d.favori, vignette: !!d.vignette, liens: (Array.isArray(d.liens) ? d.liens : []).filter((x) => texte(x)), vues: nombre(d.vues), vu: nombre(d.vu, Number.MAX_SAFE_INTEGER),
  ...volumesDe(d),
})

const secondes = (v) => (Number.isFinite(v) && v > 0 ? v : 0)
const part = (n) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1)
// Un élément posé où l'on veut : il commence à l'instant `a` du montage et joue son fichier de `debut` à `fin`.
const pose = (x, n) => ({ id: texte(x.id) || id(), clip: x.clip, piste: n, a: secondes(x.a), debut: secondes(x.debut), fin: x.fin, volume: part(x.volume), ...(Array.isArray(x.pistes) ? { pistes: x.pistes.slice(0, 12).map(part) } : {}), ...(x.image ? { image: true } : {}) })
const posables = (l) => objets(l).filter((x) => texte(x.clip) && secondes(x.fin) > secondes(x.debut))
// Avant les pistes, un son était entier, avec sa durée, et un départ négatif cachait son début.
function nettoyerSons(l) {
  const anciens = objets(l).map((x) => (x.fin === undefined && secondes(x.duree) ? { ...x, a: Math.max(0, x.a || 0), debut: Math.max(0, -x.a || 0), fin: x.duree } : x))
  return posables(anciens).reduce((sons, x) => [...sons, pose(x, Number.isInteger(x.piste) && x.piste >= 0 ? x.piste : pisteLibre(sons, 0, secondes(x.a), x.fin - secondes(x.debut)))], [])
}
export const PETIT_CADRE = { plein: false, taille: 0.5, x: 0.5, y: 0.25 }
export const nettoyerMontage = (m) => ({
  ...m, id: texte(m.id) || id(), nom: texte(m.nom) || 'Montage', vertical: m.vertical !== false, cadrage: Number.isFinite(m.cadrage) ? Math.min(1, Math.max(0, m.cadrage)) : 0.5,
  // Avant, l'image remplissait toujours le vertical : un montage déjà cadré à la main le reste.
  zoom: Number.isFinite(m.zoom) ? part(m.zoom) : Number.isFinite(m.cadrage) && m.cadrage !== 0.5 ? 1 : 0,
  date: nombre(m.date, Number.MAX_SAFE_INTEGER),
  bouts: (Array.isArray(m.bouts) ? m.bouts : []).filter((b) => b && texte(b.clip) && secondes(b.fin) > secondes(b.debut)).map((b) => ({ id: texte(b.id) || id(), clip: b.clip, debut: secondes(b.debut), fin: b.fin, volume: part(b.volume), ...(Array.isArray(b.pistes) ? { pistes: b.pistes.slice(0, 12).map(part) } : {}), ...(b.image ? { image: true } : {}) })),
  // Les vidéos posées au-dessus : piste 1 et suivantes, la plus haute cache les autres. `x` et `y` donnent le centre du petit cadre.
  dessus: posables(m.dessus).map((x) => ({ ...pose(x, Number.isInteger(x.piste) && x.piste > 0 ? x.piste : 1), plein: !!x.plein, taille: Number.isFinite(x.taille) ? Math.min(1, Math.max(0.15, x.taille)) : PETIT_CADRE.taille, x: Number.isFinite(x.x) ? part(x.x) : PETIT_CADRE.x, y: Number.isFinite(x.y) ? part(x.y) : PETIT_CADRE.y })),
  sons: nettoyerSons(m.sons),
  // Pistes dont le son est coupé : « v0 » est la vidéo du bas, « s0 » le premier son.
  muettes: (Array.isArray(m.muettes) ? m.muettes : []).filter((k) => /^[vs]\d$/.test(k)),
  sousTitres: nettoyerSousTitres(m.sousTitres),
})

// Les catégories de l'Apprentissage : celles qu'on a créées, puis celles que portent déjà les notes. « sap » et « SAP » n'en font qu'une.
export const trouverCategorie = (liste, nom) => liste.find((c) => sansAccent(c) === sansAccent(nom))
function avecCategories(e) {
  const categories = []
  for (const c of [...(Array.isArray(e.categories) ? e.categories : []), ...e.notes.map((n) => n.sujet)]) {
    const nom = texte(c).trim()
    if (nom && !trouverCategorie(categories, nom)) categories.push(nom)
  }
  return nettoyerSavoirs({ ...e, categories, notes: e.notes.map((n) => ({ ...n, sujet: n.sujet.trim() && trouverCategorie(categories, n.sujet.trim()) })) })
}

// Accepte un fichier incomplet ou ancien : ce qui manque est complété, le reste est gardé.
export function completer(d) {
  const v = donneesVides()
  if (!d || typeof d !== 'object') return v
  const liste = (x) => (Array.isArray(x) ? x.filter((e) => e && typeof e === 'object') : [])
  const espace = (e) => avecCategories({
    ...e, mails: nettoyerMails(e?.mails), ...rangerWeb(e?.web, e?.categoriesWeb), biblio: liste(e?.biblio).map(nettoyerTitre),
    // Le temps de lecture, et la lecture dont le minuteur tourne.
    lectures: nettoyerLectures(e?.lectures), seance: nettoyerSeance(e?.seance),
    notes: liste(e?.notes).map((n) => ({ ...n, id: texte(n.id) || id(), sujet: texte(n.sujet), texte: texte(n.texte), date: nombre(n.date, Number.MAX_SAFE_INTEGER), favori: !!n.favori, creuser: !!n.creuser, lien: texte(n.lien), image: nombre(n.image, Number.MAX_SAFE_INTEGER), relu: nombre(n.relu, Number.MAX_SAFE_INTEGER), relues: nombre(n.relues) })),
    ...(e?.jeux ? { jeux: liste(e.jeux).map(nettoyerJeu) } : {}),
    ...(e?.montages ? { montages: liste(e.montages).map(nettoyerMontage) } : {}),
    ...(e?.agenda ? { agenda: liste(e.agenda).map(nettoyerAgenda) } : {}),
    ...(e?.envies ? { envies: nettoyerEnvies(e.envies) } : {}),
    ...(e?.finance ? { finance: nettoyerFinance(e.finance) } : {}),
    ...(e?.taches ? { taches: nettoyerTaches(e.taches) } : {}),
    ...(e?.carnet ? { carnet: nettoyerCarnet(e.carnet) } : {}),
    ...Object.fromEntries(['documents', 'clips', 'medias'].map((r) => [r, liste(e?.[r]).map(nettoyerFichier)])),
  })
  return {
    ...d, version: 1,
    reglages: { ...d.reglages, espace: d.reglages?.espace === 'pro' ? 'pro' : 'perso' },
    espaces: { ...d.espaces, perso: espace({ jeux: [], montages: [], agenda: [], envies: [], finance: {}, ...d.espaces?.perso }), pro: espace({ taches: [], carnet: [], ...d.espaces?.pro }) },
  }
}

export const nouveauTitre = (type, titre, auteur = '') =>
  nettoyerTitre({ type, titre: titre.trim(), auteur: auteur.trim(), ajoute: Date.now() })

// « SAP : VA03 affiche une commande » donne le sujet SAP.
export function nouvelleNote(saisie, sujet = '') {
  const m = sujet ? null : saisie.match(/^\s*([^:]{1,24}?)\s*:\s+(\S[\s\S]*)$/)
  return { id: id(), sujet: (m ? m[1] : sujet).trim(), texte: (m ? m[2] : saisie).trim(), date: Date.now(), favori: false, creuser: false, lien: '', image: 0 }
}

// Appelée des milliers de fois par recherche : un texte sans accent n'a rien à perdre.
export const sansAccent = (t) => (/[^\x00-\x7f]/.test(t) ? t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t.toLowerCase())
// Tous les mots cherchés doivent être présents, dans n'importe quel ordre.
let cherche = null, mots = []
export const contient = (t, q) => {
  // Toute une liste est comparée à la même recherche : elle n'est découpée qu'une fois.
  if (q !== cherche) { mots = sansAccent(q).split(/[\s,]+/).filter(Boolean); cherche = q }
  if (!mots.length) return true
  const cible = sansAccent(t)
  return mots.every((mot) => cible.includes(mot))
}

export const TRIS_BIBLIO = { titre: 'Par titre', note: 'Les mieux notés', ajout: 'Ajoutés récemment', pages: 'Les plus courts' }
export function filtrer(biblio, { type, filtre = 'tous', q = '', tri = 'titre' }) {
  // Sans nombre de pages, un livre passe après les autres.
  const cle = { note: (b) => -b.etoiles, ajout: (b) => -b.ajoute, pages: (b) => b.pages || Infinity }[tri] ?? (() => 0)
  // Les tomes d'une saga restent ensemble, dans l'ordre.
  const nom = (b) => (b.saga ? `${b.saga} ${b.tome} ${b.titre}` : b.titre)
  return biblio
    .filter((b) => b.type === type && (filtre === 'tous' || (filtre === 'possedes' ? b.possede : filtre === 'favoris' ? b.favori : b.statut === filtre)) && contient(`${b.titre} ${b.auteur} ${b.saga ?? ''} ${b.genre ?? ''}`, q))
    .sort((a, b) => (cle(a) === cle(b) ? 0 : cle(a) - cle(b)) || nom(a).localeCompare(nom(b), 'fr', { sensitivity: 'base', numeric: true }))
}

export function avancer(livre, n) {
  const page = livre.pages ? Math.min(livre.pages, livre.page + n) : livre.page + n
  return changerStatut({ ...livre, page }, livre.pages && page >= livre.pages ? 'fini' : 'encours')
}
// Le jour où un titre est terminé se retient. Ajouté et coché « Lu » dans la foulée, c'est une vieille lecture : la date reste vide.
export function changerStatut(b, statut, maintenant = Date.now()) {
  if (statut === b.statut) return b
  const vecu = b.statut === 'encours' || new Date(b.ajoute).toDateString() !== new Date(maintenant).toDateString()
  const memeJour = new Date(b.fini || 0).toDateString() === new Date(maintenant).toDateString()
  return {
    ...b, statut, fini: statut === 'fini' && vecu ? maintenant : 0,
    commence: statut === 'afaire' ? 0 : statut === 'encours' && !(b.statut === 'fini' && memeJour) ? maintenant : b.commence ?? 0,
    // Relire un livre n'efface pas le jour où on l'avait déjà terminé.
    relus: statut === 'encours' && b.fini && !memeJour ? [...(b.relus ?? []), b.fini] : b.relus ?? [],
  }
}

export const enLecture = (biblio) => biblio.find((b) => b.type === 'livre' && b.statut === 'encours') ?? null
export const compter = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`

/* Fichiers : trois rayons, les mêmes règles */
const POINT = (liste) => new RegExp(`\\.(${liste})$`, 'i')
const GENRES = {
  Vidéos: POINT('mp4|m4v|mov|mkv|webm|avi|wmv'),
  Images: POINT('jpe?g|png|gif|webp|bmp|avif'),
  Sons: POINT('mp3|wav|ogg|m4a|flac|aac|wma'),
}
export const genre = (fichier) => Object.keys(GENRES).find((g) => GENRES[g].test(fichier)) ?? null

export const RAYONS = {
  documents: { un: 'document', plusieurs: 'documents', groupe: 'Nouvelle catégorie', defaut: 'Divers' },
  clips: { un: 'clip', plusieurs: 'clips', groupe: 'Nouveau jeu', defaut: 'À classer' },
  medias: { un: 'média', plusieurs: 'médias', groupe: null },
}
const CATEGORIES = {
  perso: ['Factures', 'Commandes', 'Logement', 'Voyages', 'Garanties', 'Divers'],
  pro: ['À relire', 'Procédures', 'Contrats', 'Divers'],
}
const INDICES = {
  perso: [['Factures', /facture|invoice/], ['Garanties', /garantie/], ['Commandes', /commande|livraison|order|colis/], ['Logement', /bail|loyer|quittance|assurance habitation/], ['Voyages', /billet|reservation|hotel|voyage|embarquement/]],
  pro: [['Contrats', /contrat/], ['Procédures', /procedure|mode operatoire/], ['À relire', /devis|relire/]],
}

export function groupes(rayon, fichiers, espace) {
  if (rayon === 'medias') return Object.keys(GENRES)
  const utilises = [...new Set(fichiers.filter((d) => !d.supprime && !d.cote).map((d) => d.categorie))]
  if (rayon === 'documents') return [...new Set([...CATEGORIES[espace], ...utilises])]
  const { defaut } = RAYONS.clips
  return [...utilises.filter((c) => c !== defaut).sort((a, b) => a.localeCompare(b, 'fr')), ...(utilises.includes(defaut) ? [defaut] : [])]
}

// Un nom accepté par Windows.
function nomPermis(texte, sinon) {
  const nom = String(texte).replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '')
  return !nom || /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(nom) ? `${nom} ${sinon}`.trim() : nom
}
export const nomDeDossier = (categorie) => nomPermis(categorie, 'dossier')
// Le nom que devrait porter le fichier d'un clip, ou null s'il le porte déjà : « But (2).mp4 » et « But (coupé).mp4 » vont bien à « But »,
// comme « mon_but.mp4 » à « mon but », le nom que l'appli lui a donné d'elle-même.
export function nomDeFichier(nom, fichier) {
  const [, base, ext] = /^(.+?)(\.[^.]*)?$/s.exec(fichier), propre = (x) => nomPermis(x, 'clip')
  const sansFin = ext && nom.toLowerCase().endsWith(ext.toLowerCase()) ? nom.slice(0, -ext.length) : nom
  // Windows n'aime pas les chemins trop longs.
  const entier = propre(sansFin), voulu = propre([...entier].slice(0, 100).join(''))
  const espaces = (x) => propre(x.replace(/_+/g, ' ')), actuel = espaces(base)
  if ([entier, voulu].some((v) => actuel.startsWith(espaces(v)) && /^( \((coupé|\d+)\))*$/.test(actuel.slice(espaces(v).length)))) return null
  return `${voulu}${ext ?? ''}`
}

export const accepte = (rayon, fichier) => rayon === 'documents' || (rayon === 'clips' ? genre(fichier) === 'Vidéos' : !!genre(fichier))

// Devine où ranger : « facture_edf.pdf » va dans Factures, « Elden Ring 2026.12.23 - 20.15.mp4 » dans Elden Ring.
function deviner(rayon, nom, fichier, espace, existants) {
  if (rayon === 'medias') return genre(fichier)
  const n = sansAccent(nom)
  if (rayon === 'documents') return INDICES[espace].find(([, motif]) => motif.test(n))?.[0]
  const connu = existants.filter((c) => c !== RAYONS.clips.defaut).sort((a, b) => b.length - a.length).find((c) => n.includes(sansAccent(c)))
  // NVIDIA et la barre de jeu Windows nomment leurs vidéos « Jeu date heure ».
  return connu ?? nom.match(/^(\p{L}.{1,38}?)[ _-]+\d{4}[.\-]\d{2}[.\-]\d{2}/u)?.[1].trim()
}

export function nouveauFichier({ fichier, taille }, rayon, espace, { categorie = '', existants = [] } = {}) {
  const nom = fichier.replace(/(.)\.[^.]+$/, '$1').replace(/_+/g, ' ').trim()
  const choisie = (rayon !== 'medias' && categorie) || deviner(rayon, nom, fichier, espace, existants) || RAYONS[rayon].defaut
  return nettoyerFichier({ fichier, taille, nom, categorie: choisie, date: Date.now() })
}

/* Tags : « cr7, marrant, but de fou ». Sans virgule, chaque mot est un tag. */
export const tags = (mots) => [...new Map(mots.split(mots.includes(',') ? ',' : /\s+/).map((t) => t.trim()).filter(Boolean).map((t) => [sansAccent(t), t])).values()]
export const aLeTag = (d, tag) => tags(d.mots).some((t) => sansAccent(t) === sansAccent(tag))
export function tagsFrequents(fichiers, n = 8) {
  const compte = new Map()
  for (const d of fichiers) for (const t of tags(d.mots)) {
    const cle = sansAccent(t)
    compte.set(cle, { t: compte.get(cle)?.t ?? t, n: (compte.get(cle)?.n ?? 0) + 1 })
  }
  return [...compte.values()].sort((a, b) => b.n - a.n || a.t.localeCompare(b.t, 'fr')).slice(0, n).map((x) => x.t)
}

// Vrai si l'on passe d'un mot à l'autre en changeant, ajoutant, retirant ou inversant une seule lettre.
export function presque(a, b) {
  if (a === b) return true
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length) return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1)
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}
const texteDe = (d) => `${d.nom} ${d.mots} ${d.categorie} ${d.fichier}`

const RECENTS = 20
export const TRIS_FICHIERS = { recents: 'Les plus récents', utilises: 'Les plus utilisés', lourds: 'Les plus lourds' }
export const poids = (o) => (o >= 1e9 ? `${(o / 1e9).toFixed(1).replace('.', ',')} Go` : o >= 1e6 ? `${Math.round(o / 1e6)} Mo` : `${Math.max(1, Math.round(o / 1e3))} Ko`)
export function filtrerFichiers(fichiers, { filtre = 'tous', q = '', tags: voulus = [], tri = 'recents' } = {}) {
  const cle = { utilises: (d) => d.vues, lourds: (d) => d.taille }[tri]
  // Un clip mis de côté ne se voit que dans son filtre.
  const vivants = fichiers.filter((d) => !d.supprime && !!d.cote === (filtre === 'cote'))
  if (q.trim()) return vivants.filter((d) => contient(texteDe(d), q)).sort((a, b) => b.date - a.date)
  const recence = (d) => Math.max(d.vu, d.date)
  const liste = filtre === 'recents' ? vivants.sort((a, b) => recence(b) - recence(a)).slice(0, RECENTS)
    : vivants.filter((d) => ['tous', 'cote'].includes(filtre) || (filtre === 'favoris' ? d.favori : d.categorie === filtre)).sort((a, b) => b.date - a.date)
  const vus = liste.filter((d) => voulus.every((t) => (t === SANS_TAG ? !tags(d.mots).length : aLeTag(d, t))))
  return cle ? vus.sort((a, b) => cle(b) - cle(a)) : vus
}
export const SANS_TAG = 'sans-tag:'
// En dernier recours, quand rien ne correspond exactement : une lettre d'écart par mot.
export function chercherProche(fichiers, q) {
  const mots = sansAccent(q).split(/[\s,]+/).filter(Boolean)
  if (!mots.length || mots.some((m) => m.length < 3)) return []
  return fichiers.filter((d) => {
    const presents = sansAccent(texteDe(d)).split(/[^\p{L}\p{N}]+/u)
    return !d.supprime && !d.cote && mots.every((m) => presents.some((p) => p.includes(m) || presque(m, p)))
  }).sort((a, b) => b.date - a.date)
}

export const extension = (fichier) => (fichier.match(/.\.([^.]{1,5})$/)?.[1] ?? 'fichier').toUpperCase()

/* Jeux et temps de jeu */
export const STATUTS_JEU = { encours: 'En cours', afaire: 'À faire', fini: 'Terminés', abandon: 'Abandonnés', envie: 'Envies' }
// Rangs du plus bas au plus haut. Les derniers n'ont pas de division.
export const RANGS = {
  league_of_legends: { paliers: ['Fer', 'Bronze', 'Argent', 'Or', 'Platine', 'Émeraude', 'Diamant', 'Maître', 'Grand Maître', 'Challenger'], divisions: ['IV', 'III', 'II', 'I'], sansDivision: 3, points: 'LP' },
  valorant: { paliers: ['Fer', 'Bronze', 'Argent', 'Or', 'Platine', 'Diamant', 'Ascendant', 'Immortel', 'Radiant'], divisions: ['1', '2', '3'], sansDivision: 1, points: 'RR' },
}
export const aDivision = (produit, palier) => { const r = RANGS[produit]; return r.paliers.indexOf(palier) < r.paliers.length - r.sansDivision }
export const nommerRang = (produit, { palier, division, points }) => `${palier}${aDivision(produit, palier) ? ` ${division}` : ''}, ${points} ${RANGS[produit].points}`
const PRODUITS_RIOT = { league_of_legends: 'League of Legends', valorant: 'Valorant' }

// La couleur des pierres de chaque jeu dans les sabliers de « Mes heures ».
export const PIERRES = {
  rubis: '#d8343f', saphir: '#2f6fe0', émeraude: '#22a56f', or: '#dba520', améthyste: '#8d4fd6', turquoise: '#19b3c4',
  corail: '#f0713a', rose: '#e35a9f', perle: '#c9d3d0', citron: '#b7cf2e', nuit: '#3f3f9e', cuivre: '#965634',
}
const PREFEREES = [[/^league of legends$/i, 'saphir'], [/^rob ?run$/i, 'rubis']]
// Donne une couleur aux jeux joués qui n'en ont pas, en prenant la moins utilisée. Un choix déjà fait ne change jamais.
export function colorerJeux(jeux, cles) {
  const visibles = jeux.filter((j) => !j.supprime), sans = visibles.filter((j) => !j.couleur && cles.includes(j.cle))
  const donner = (j, c) => { if (c) j.couleur = c }
  for (const j of sans) donner(j, PREFEREES.find(([nom]) => nom.test(j.nom.trim()))?.[1])
  for (const j of sans.filter((x) => !x.couleur)) {
    const usage = (c) => visibles.filter((x) => x.couleur === c).length
    donner(j, Object.keys(PIERRES).reduce((a, c) => (usage(c) < usage(a) ? c : a)))
  }
  return sans.length > 0
}
export function nettoyerJeu(j) {
  const cleId = texte(j.id) || id()
  const appid = texte(j.appid), produit = texte(j.produit)
  const source = j.source === 'steam' && appid ? 'steam' : j.source === 'riot' && produit ? 'riot' : 'autre'
  return {
    ...j, id: cleId, source, appid, produit, nom: texte(j.nom), programme: texte(j.programme),
    cle: source === 'steam' ? `steam:${appid}` : source === 'riot' ? `riot:${produit}` : `jeu:${cleId}`,
    statut: STATUTS_JEU[j.statut] ? j.statut : '', minutes: nombre(j.minutes, 1e8), avant: nombre(j.avant, 1e6),
    note: texte(j.note), dernier: nombre(j.dernier, Number.MAX_SAFE_INTEGER), supprime: !!j.supprime, favori: !!j.favori, couleur: Object.hasOwn(PIERRES, j.couleur ?? '') ? j.couleur : '',
    affiche: nombre(j.affiche, Number.MAX_SAFE_INTEGER), cherchee: nombre(j.cherchee, Number.MAX_SAFE_INTEGER), lien: texte(j.lien), prix: nombre(j.prix, 9999), fini: nombre(j.fini, Number.MAX_SAFE_INTEGER),
    objectifs: objets(j.objectifs).map((o) => ({ texte: texte(o.texte), fait: !!o.fait, quand: o.fait ? nombre(o.quand, Number.MAX_SAFE_INTEGER) : 0 })).filter((o) => o.texte),
    comptes: RANGS[produit] ? objets(j.comptes).map((c) => ({ nom: texte(c.nom), releves: objets(c.releves).filter((x) => RANGS[produit].paliers.includes(x.palier)).map((x) => ({ date: nombre(x.date, Number.MAX_SAFE_INTEGER), palier: x.palier, division: RANGS[produit].divisions.includes(x.division) ? x.division : RANGS[produit].divisions[0], points: nombre(x.points, 9999) })) })).filter((c) => c.nom && c.releves.length) : [],
  }
}
// « lol » ou « Valorant » tapés à la main sont reconnus comme des jeux Riot.
export function nouveauJeu(nom, programme = '') {
  const n = sansAccent(nom.trim())
  const riot = programme ? null : Object.entries(PRODUITS_RIOT).find(([, v]) => sansAccent(v) === n) ?? (n === 'lol' ? ['league_of_legends', 'League of Legends'] : null)
  return nettoyerJeu({ nom: riot?.[1] ?? nom.trim(), programme, statut: 'encours', ...(riot ? { source: 'riot', produit: riot[0] } : {}) })
}
// Ajoute les jeux trouvés sur le PC et met à jour les totaux de Steam. Un jeu retiré ne revient pas tout seul.
export function fusionnerJeux(jeux, { steam = [], riot = [] }, maintenant = Date.now()) {
  let change = false
  const ajouter = (j) => { jeux.push(nettoyerJeu(j)); change = true }
  for (const s of steam) {
    const j = jeux.find((x) => x.source === 'steam' && x.appid === s.appid)
    const envie = !j && jeux.find((x) => x.statut === 'envie' && !x.supprime && sansAccent(x.nom) === sansAccent(s.nom))
    // Un jeu de la liste d'envies vient d'être installé : il en sort en gardant ses notes.
    if (envie) { Object.assign(envie, nettoyerJeu({ ...envie, ...s, source: 'steam', statut: 'afaire' })); change = true }
    else if (!j) ajouter({ ...s, source: 'steam', statut: !s.minutes ? 'afaire' : maintenant - s.dernier < 30 * JOUR ? 'encours' : '' })
    else if (j.minutes !== s.minutes || j.dernier !== s.dernier) { Object.assign(j, { minutes: s.minutes, dernier: s.dernier }); change = true }
  }
  for (const r of riot) if (!jeux.some((x) => x.source === 'riot' && x.produit === r.produit)) ajouter({ ...r, source: 'riot', statut: 'encours' })
  return change
}

const JOUR = 86400000
export const duree = (minutes) => {
  const m = Math.round(minutes)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 && m < 6000 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`
}
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
export const PLAGES = [['Matin', '6 h à 12 h'], ['Après-midi', '12 h à 18 h'], ['Soir', '18 h à minuit'], ['Nuit', 'minuit à 6 h']]
const QUAND = ['le matin', 'l’après-midi', 'le soir', 'la nuit']
const plageDe = (heure) => (heure < 6 ? 3 : Math.floor(heure / 6) - 1)
const jourSemaine = (d) => (d.getDay() + 6) % 7

// Un relevé par jour et par compte : noter deux fois le même jour corrige le premier.
export function noterRang(jeu, compte, rang, maintenant = Date.now()) {
  const nom = compte.trim()
  let c = jeu.comptes.find((x) => sansAccent(x.nom) === sansAccent(nom))
  if (!c) jeu.comptes.push(c = { nom, releves: [] })
  const jour = (t) => new Date(t).toDateString()
  c.releves = [...c.releves.filter((x) => jour(x.date) !== jour(maintenant)), { ...rang, date: maintenant }]
}

// recul 0 : la période en cours, 1 : la précédente…
export function bornes(periode, recul = 0, maintenant = new Date()) {
  const [a, m, j] = [maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()]
  if (periode === 'annee') return [new Date(a - recul, 0, 1), new Date(a - recul + 1, 0, 1)]
  if (periode === 'mois') return [new Date(a, m - recul, 1), new Date(a, m - recul + 1, 1)]
  const lundi = j - jourSemaine(maintenant) - 7 * recul
  return [new Date(a, m, lundi), new Date(a, m, lundi + 7)]
}

// Découpe chaque partie heure par heure : une soirée qui passe minuit compte sur les deux jours.
export function bilan(parties, periode, recul = 0, maintenant = new Date()) {
  const [debut, fin] = bornes(periode, recul, maintenant)
  const annee = periode === 'annee'
  const n = annee ? 12 : Math.round((fin - debut) / JOUR)
  const barres = Array.from({ length: n }, (_, i) => ({ date: annee ? new Date(debut.getFullYear(), i, 1) : new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + i), minutes: 0, parJeu: {} }))
  const plages = PLAGES.map(() => JOURS.map(() => 0))
  const parJeu = new Map()
  let total = 0
  for (const p of parties) {
    let t = Math.max(p.debut, +debut)
    const stop = Math.min(p.fin, +fin)
    while (t < stop) {
      const d = new Date(t)
      const suite = Math.min(stop, new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime())
      // Au changement d'heure, l'heure suivante peut retomber sur la même : on avance quand même.
      const apres = suite > t ? suite : Math.min(stop, t + 3600000)
      const min = (apres - t) / 60000
      total += min
      parJeu.set(p.cle, (parJeu.get(p.cle) ?? 0) + min)
      const barre = barres[annee ? d.getMonth() : periode === 'mois' ? d.getDate() - 1 : jourSemaine(d)]
      barre.minutes += min
      barre.parJeu[p.cle] = (barre.parJeu[p.cle] ?? 0) + min
      if (!p.estime) plages[plageDe(d.getHours())][jourSemaine(d)] += min
      t = apres
    }
  }
  return { debut, fin, total, barres, plages, jeux: [...parJeu].map(([cle, minutes]) => ({ cle, minutes })).filter((x) => x.minutes >= 1).sort((a, b) => b.minutes - a.minutes) }
}
export function habitude({ plages, total }) {
  const somme = (l) => l.reduce((a, b) => a + b, 0)
  const parPlage = plages.map(somme)
  const parJour = JOURS.map((_, j) => somme(plages.map((p) => p[j])))
  if (total < 60 || !somme(parPlage)) return ''
  return `Surtout ${QUAND[parPlage.indexOf(Math.max(...parPlage))]} et le ${JOURS[parJour.indexOf(Math.max(...parJour))]}.`
}
export const tempsTotal = (j, parties) => (j.source === 'steam' ? j.minutes : j.avant * 60 + parties.filter((p) => p.cle === j.cle).reduce((s, p) => s + (p.fin - p.debut) / 60000, 0))
export const dernierePartie = (j, parties) => parties.reduce((m, p) => (p.cle === j.cle ? Math.max(m, p.fin) : m), j.dernier)

/* Montage : une suite de bouts de clip, chacun avec son début et sa fin en secondes */
const COUPE_MIN = 0.2
export const nouveauBout = (clip, duree) => ({ id: id(), clip, debut: 0, fin: duree, volume: 1 })
// Une image n'a pas de durée : elle reste quelques secondes, et s'étire autant qu'on veut.
export const nouvelleImage = (clip) => ({ ...nouveauBout(clip, 4), image: true })
export const dureeMontage = (bouts) => bouts.reduce((n, b) => n + b.fin - b.debut, 0)

// À quel bout, et à quel instant de son clip, correspond un temps du montage.
export function situer(bouts, temps) {
  let avant = 0
  for (const [i, b] of bouts.entries()) {
    const duree = b.fin - b.debut
    if (temps < avant + duree || i === bouts.length - 1) return { i, t: Math.min(b.fin - 0.02, b.debut + temps - avant) }
    avant += duree
  }
  return null
}
export const inserer = (bouts, b, index) => [...bouts.slice(0, index), b, ...bouts.slice(index)]
export function deplacerBout(bouts, cle, index) {
  const i = bouts.findIndex((b) => b.id === cle)
  if (i < 0 || index === i || index === i + 1) return bouts
  return inserer(bouts.filter((b) => b.id !== cle), bouts[i], index > i ? index - 1 : index)
}
export function couperBout(bouts, temps) {
  const ou = situer(bouts, temps)
  if (!ou) return null
  const b = bouts[ou.i]
  if (ou.t - b.debut < COUPE_MIN || b.fin - ou.t < COUPE_MIN) return null
  const suite = { ...b, id: id(), debut: ou.t }
  return { bouts: [...bouts.slice(0, ou.i), { ...b, fin: ou.t }, suite, ...bouts.slice(ou.i + 1)], choisi: suite.id }
}
/* Les pistes du montage : vidéos par-dessus et sons, posés à un instant libre, jamais deux au même endroit d'une piste */
export const finDe = (x) => x.a + x.fin - x.debut
// La vidéo dure jusqu'à la dernière image, d'où qu'elle vienne ; un son plus long s'arrête avec elle.
export const dureeTotale = (m) => Math.max(dureeMontage(m.bouts), ...m.dessus.map(finDe))
const libre = (voisins, a, duree) => a >= 0 && voisins.every((x) => finDe(x) <= a + 0.001 || x.a >= a + duree - 0.001)
const voisinsDe = (liste, piste, sauf) => liste.filter((x) => x.piste === piste && x.id !== sauf)
// L'instant libre le plus proche de celui voulu, sur une piste.
export function placeLibre(liste, piste, a, duree, sauf) {
  const voisins = voisinsDe(liste, piste, sauf), voulu = Math.max(0, a)
  return [voulu, ...voisins.flatMap((x) => [finDe(x), x.a - duree])].filter((t) => libre(voisins, t, duree)).sort((x, y) => Math.abs(x - voulu) - Math.abs(y - voulu))[0]
}
export function pisteLibre(liste, premiere, a, duree) {
  let n = premiere
  while (!libre(voisinsDe(liste, n), a, duree)) n++
  return n
}
// Tire le début ou la fin d'un élément, sans dépasser son fichier ni son voisin. Un bout de la piste du bas n'a pas de `a`.
export function rogner(x, cote, ecart, dureeFichier, liste = []) {
  const voisins = x.a === undefined ? [] : voisinsDe(liste, x.piste, x.id)
  if (cote === 'fin') {
    const place = Math.min(Infinity, ...voisins.filter((v) => v.a >= finDe(x) - 0.001).map((v) => v.a - x.a))
    return { ...x, fin: Math.max(x.debut + COUPE_MIN, Math.min(x.fin + ecart, dureeFichier, x.debut + place)) }
  }
  const fichier = x.image ? Infinity : x.debut
  const recul = x.a === undefined ? fichier : Math.min(fichier, x.a - Math.max(0, ...voisins.filter((v) => finDe(v) <= x.a + 0.001).map(finDe)))
  const e = Math.min(x.fin - x.debut - COUPE_MIN, Math.max(ecart, -recul))
  return { ...x, ...(x.image ? { debut: 0, fin: x.fin - x.debut - e } : { debut: x.debut + e }), ...(x.a === undefined ? {} : { a: x.a + e }) }
}
export function couperPose(liste, cle, temps) {
  const x = liste.find((y) => y.id === cle)
  if (!x || temps - x.a < COUPE_MIN || finDe(x) - temps < COUPE_MIN) return null
  const t = x.debut + temps - x.a, suite = { ...x, id: id(), a: temps, debut: t }
  return { liste: liste.flatMap((y) => (y === x ? [{ ...x, fin: t }, suite] : [y])), choisi: suite.id }
}
export const enTemps = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`

/* Jeux : les records d'un jeu et le boss du placard */
// Les heures rattrapées sur Steam n'ont pas de vrai début ni de vraie fin : elles ne font pas de record.
export function records(parties) {
  const vraies = parties.filter((p) => !p.estime && p.fin - p.debut >= 60000).sort((a, b) => a.debut - b.debut)
  if (!vraies.length) return {}
  const longue = vraies.reduce((a, p) => (p.fin - p.debut > a.fin - a.debut ? p : a))
  const jours = new Map()
  for (const p of vraies) {
    for (let t = p.debut; t < p.fin;) {
      const d = new Date(t), jour = +new Date(d.getFullYear(), d.getMonth(), d.getDate()), stop = Math.min(p.fin, +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))
      jours.set(jour, (jours.get(jour) ?? 0) + (stop - t) / 60000)
      t = stop
    }
  }
  const joues = [...jours].filter(([, m]) => m >= 1).sort((a, b) => a[0] - b[0])
  let suite = { jours: 0, fin: 0 }, n = 0, hier = 0
  for (const [jour] of joues) {
    // Un jour dure 23 ou 25 heures au changement d'heure : on arrondit.
    n = Math.round((jour - hier) / JOUR) === 1 ? n + 1 : 1
    hier = jour
    if (n >= suite.jours) suite = { jours: n, fin: jour }
  }
  const [date, minutes] = joues.reduce((a, x) => (x[1] > a[1] ? x : a), [vraies[0].debut, 0])
  return { longue: { debut: longue.debut, minutes: (longue.fin - longue.debut) / 60000 }, journee: { date, minutes }, suite }
}
// Le jeu « En cours » laissé de côté depuis le plus longtemps, à partir de deux semaines.
export function bossDuPlacard(jeux, parties, maintenant = Date.now()) {
  const [boss] = jeux.filter((j) => j.statut === 'encours' && !j.supprime).map((j) => ({ jeu: j, jours: Math.floor((maintenant - dernierePartie(j, parties)) / 86400000), connu: dernierePartie(j, parties) > 0 }))
    .filter((x) => x.connu && x.jours >= 14).sort((a, b) => b.jours - a.jours)
  return boss ?? null
}
