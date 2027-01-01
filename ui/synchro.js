// La synchro entre ordinateur et téléphone, les mêmes règles des deux côtés. Rien ici ne touche à l'écran.
// Chaque chose (une dépense, un livre, un rappel) est une fiche. On retient la version commune, la « base » : en la comparant
// à ce qu'on a et à ce qui arrive, on sait qui a changé quoi, champ par champ, sans se fier à l'heure des appareils.

import { pourTelephone, retirer } from './mails.js'

export const SERVICE = { adresse: 'https://dhsycurluqmdropnhzgk.supabase.co', cle: 'sb_publishable_vDxst7tP8KssBvYTQU8tFg_RBh4N2AC' }

/* Le code : 20 lettres et chiffres tirés au hasard. Il sert de clé, et le service ne le voit jamais. */
const LETTRES = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
export function nouveauCode() {
  let c = ''
  // 31 lettres : les octets au-delà de 248 sont rejetés, pour que toutes aient la même chance.
  while (c.length < 20) for (const o of crypto.getRandomValues(new Uint8Array(32))) if (o < 248 && c.length < 20) c += LETTRES[o % 31]
  return c
}
export const lireCode = (t) => { const c = String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 20 && [...c].every((l) => LETTRES.includes(l)) ? c : null }
export const ecrireCode = (c) => c.match(/.{4}/g).join('-')

const texte = new TextEncoder(), hexa = (b) => [...new Uint8Array(b)].map((o) => o.toString(16).padStart(2, '0')).join('')
const enBase64 = (o) => { let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(s) }
const deBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

// Un fichier voyage par morceaux de 768 Ko : une coupure ne fait recommencer que le dernier.
const MORCEAU = 768 * 1024
export const ENVOI_MAX = 200e6, DOCUMENT_MAX = 20e6, DOCUMENTS_MAX = 80e6

/* La porte vers le service : tout est chiffré avant de sortir, noms compris. `aller` est le fetch de l'appareil. */
export async function ouvrirPorte(code, { aller = (...a) => fetch(...a), service = SERVICE } = {}) {
  const source = await crypto.subtle.importKey('raw', texte.encode(code), 'HKDF', false, ['deriveBits', 'deriveKey'])
  const pour = (nom) => ({ name: 'HKDF', hash: 'SHA-256', salt: texte.encode('hyperion-synchro-1'), info: texte.encode(nom) })
  const [id, jeton, clef, nommer] = await Promise.all([
    crypto.subtle.deriveBits(pour('coffre'), source, 128).then(hexa), crypto.subtle.deriveBits(pour('jeton'), source, 256).then(hexa),
    crypto.subtle.deriveKey(pour('contenu'), source, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
    crypto.subtle.deriveKey(pour('noms'), source, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']),
  ])
  const nomDe = async (cle) => hexa(await crypto.subtle.sign('HMAC', nommer, texte.encode(cle))).slice(0, 32)
  async function fermer(cle, valeur) {
    const nom = await nomDe(cle), iv = crypto.getRandomValues(new Uint8Array(12))
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: texte.encode(nom) }, clef, texte.encode(JSON.stringify([cle, valeur]))))
    const tout = new Uint8Array(12 + c.length)
    tout.set(iv); tout.set(c, 12)
    return [nom, enBase64(tout)]
  }
  async function ouvrir(nom, corps) {
    const o = deBase64(corps)
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12), additionalData: texte.encode(nom) }, clef, o.subarray(12))))
  }
  async function demander(fonction, corps = {}) {
    let r
    try {
      r = await aller(`${service.adresse}/rest/v1/rpc/hyperion_${fonction}`, { method: 'POST', headers: { apikey: service.cle, 'content-type': 'application/json' }, body: JSON.stringify({ coffre: id, jeton, ...corps }), signal: AbortSignal.timeout(fonction.startsWith('envoi') ? 60_000 : 20_000) })
    } catch { throw new Error('Pas de connexion. Je réessaierai tout seul.') }
    const json = await r.json().catch(() => null)
    if (r.ok && json) return json
    const quoi = json?.message
    if (quoi === 'inconnu') throw Object.assign(new Error('Ce code ne correspond à rien. Vérifie chaque lettre, ou recopie-le depuis l’autre appareil.'), { inconnu: true })
    if (quoi === 'plein') throw new Error('L’espace en ligne est plein.')
    if (quoi === 'parti') throw Object.assign(new Error('Ce fichier n’est plus en ligne.'), { parti: true })
    if (quoi === 'complet') throw new Error('Aucun nouvel espace ne peut être créé pour le moment.')
    throw new Error('La synchro ne répond pas. Je réessaierai tout seul.')
  }
  // Un morceau de fichier : chiffré avec son numéro, pour qu'aucun ne puisse prendre la place d'un autre.
  async function sceller(id, k, octets) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: texte.encode(`${id}/${k}`) }, clef, octets)), tout = new Uint8Array(12 + c.length)
    tout.set(iv); tout.set(c, 12)
    return enBase64(tout)
  }
  async function desceller(id, k, corps) {
    const o = deBase64(corps)
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12), additionalData: texte.encode(`${id}/${k}`) }, clef, o.subarray(12)))
  }
  return {
    // Le nom en ligne d'un document : il change avec le document, et ne dit rien de lui.
    nomDe,
    // `lire(debut, fin)` rend les octets. `depuis` : les morceaux déjà partis, après une coupure. `avance(k, n)` après chacun.
    async envoyer(boite, { id, nom, type, taille, ...plus }, lire, { depuis = 0, avance = () => {} } = {}) {
      const n = Math.max(1, Math.ceil(taille / MORCEAU))
      for (let k = depuis + 1; k <= n; k++) {
        await demander('envoi_mettre', { boite, id, k, corps: await sceller(id, k, await lire((k - 1) * MORCEAU, Math.min(taille, k * MORCEAU))) })
        await avance(k, n)
      }
      await demander('envoi_mettre', { boite, id, k: 0, corps: await sceller(id, 0, texte.encode(JSON.stringify({ nom, type, taille, n, ...plus }))) })
    },
    async envois(boite) {
      const r = []
      for (const [ou, id, corps] of (await demander('envoi_liste')).envois) if (ou === boite) r.push({ ...JSON.parse(new TextDecoder().decode(await desceller(id, 0, corps))), id })
      return r
    },
    async recevoir({ id, n }, ecrire) { for (let k = 1; k <= n; k++) await ecrire(await desceller(id, k, (await demander('envoi_prendre', { id, k })).corps), k, n) },
    oter: (id) => demander('envoi_oter', { id }),
    creer: () => demander('creer'),
    effacer: () => demander('effacer'),
    // Le code existe-t-il ? Sans rien rapporter.
    verifier: () => demander('lire', { depuis: Number.MAX_SAFE_INTEGER }),
    // Rend les fiches changées depuis `depuis` : [clé, version, valeur], valeur nulle pour une fiche supprimée.
    async tirer(depuis) {
      const fiches = []
      let n = depuis
      for (let reste = true; reste;) {
        const r = await demander('lire', { depuis: n })
        for (const [nom, v, corps] of r.fiches) fiches.push(await ouvrir(nom, corps).then(([cle, valeur]) => [cle, v, valeur]))
        n = r.n
        reste = r.reste
      }
      return { n, fiches }
    },
    // `lignes` : [clé, version connue, valeur]. Rend les nouvelles versions ; une fiche absente a été devancée par un autre appareil.
    async pousser(lignes) {
      const acceptees = []
      for (let i = 0; i < lignes.length; i += 200) {
        const noms = new Map(), corps = []
        for (const [cle, v, valeur] of lignes.slice(i, i + 200)) { const [nom, c] = await fermer(cle, valeur); noms.set(nom, cle); corps.push([nom, v, c]) }
        for (const [nom, n] of (await demander('ecrire', { fiches: corps })).acceptees) acceptees.push([noms.get(nom), n])
      }
      return { acceptees }
    },
  }
}

/* Les données, fiche par fiche. Seul le côté Perso voyage, sans les fichiers ni ce qui les désigne sur cet appareil. */
const LISTES = {
  agenda: (e) => e.agenda, envies: (e) => e.envies, biblio: (e) => e.biblio, notes: (e) => e.notes,
  mouvements: (e) => e.finance.mouvements, fixes: (e) => e.finance.fixes,
  mails: (e) => e.mails.recus,
}
// Des mails, l'ordinateur n'envoie que les récents, et c'est lui qui les retire du téléphone : leur début, jamais leur texte entier, qu'Hyperion ne garde pas.
const VOYAGE = { mails: (x) => pourTelephone(x) }
const SUR_PLACE = { envies: ['photo'], biblio: ['couverture', 'cherche'], notes: ['image'] }
const REGLES_MAILS = ['comptes', 'avant', 'beuglantes', 'enterres', 'hibou', 'appel']
const SEULS = {
  solde: [(e) => e.finance.solde, (e, v) => { e.finance.solde = v }],
  debutMois: [(e) => e.finance.debutMois, (e, v) => { e.finance.debutMois = v }],
  categoriesFinance: [(e) => e.finance.categories, (e, v) => { e.finance.categories = v }],
  categories: [(e) => e.categories, (e, v) => { e.categories = v }],
  themes: [(e) => e.themes, (e, v) => { e.themes = v }],
  fils: [(e) => e.fils, (e, v) => { e.fils = v }],
  mailsVus: [(e) => e.mails.verifie, (e, v) => { e.mails.verifie = Math.max(e.mails.verifie, v) }],
  mailsRegles: [(e) => Object.fromEntries(REGLES_MAILS.map((k) => [k, e.mails[k]])), (e, v, ordinateur) => { for (const k of REGLES_MAILS) if (v?.[k] !== undefined && !(ordinateur && k === 'comptes')) e.mails[k] = v[k] }],
}
const copie = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)))
// L'ordre des champs ne compte pas ; celui d'une liste, si.
const trier = (v) => (Array.isArray(v) ? v.map(trier) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, trier(v[k])])) : v)
export const pareil = (a, b) => a === b || JSON.stringify(trier(a ?? null)) === JSON.stringify(trier(b ?? null))

export function aplatir(donnees, ordinateur = false) {
  const e = donnees.espaces.perso, r = new Map()
  for (const [liste, lire] of Object.entries(LISTES)) for (const x of lire(e) ?? []) {
    if (ordinateur && VOYAGE[liste] && !VOYAGE[liste](x)) continue
    const v = copie(x)
    for (const k of SUR_PLACE[liste] ?? []) delete v[k]
    r.set(`${liste}/${x.id}`, v)
  }
  for (const [k, [lire]] of Object.entries(SEULS)) r.set(`seul/${k}`, copie(lire(e)))
  return r
}
// Pose des fiches dans les données, sur place : un formulaire ouvert garde le même objet.
// `ordinateur` : c'est lui qui relève les mails. Une fiche absente n'y efface rien ; seul « Supprimer », touché sur le téléphone, retire un mail.
export function poser(donnees, fiches, ordinateur = false) {
  const e = donnees.espaces.perso
  let mails = false
  for (const [cle, valeur] of fiches) {
    const i = cle.indexOf('/'), liste = cle.slice(0, i), id = cle.slice(i + 1)
    if (liste === 'seul') { if (SEULS[id] && valeur !== undefined) SEULS[id][1](e, copie(valeur), ordinateur); continue }
    const l = LISTES[liste]?.(e)
    if (!l) continue
    if (liste === 'mails') {
      mails = true
      if (ordinateur && !valeur) continue
      if (ordinateur && valeur.retire) { retirer(e.mails, [id]); continue }
    }
    const k = l.findIndex((x) => x.id === id), x = l[k]
    if (!valeur) { if (x) l.splice(k, 1); continue }
    const v = copie(valeur), garde = SUR_PLACE[liste] ?? []
    if (!x) { l.push({ ...v, ...Object.fromEntries(garde.map((c) => [c, 0])) }); continue }
    for (const c of Object.keys(x)) if (!(c in v) && !garde.includes(c)) delete x[c]
    for (const c of Object.keys(v)) if (!garde.includes(c)) x[c] = v[c]
  }
  if (mails) e.mails.recus.sort((a, b) => b.date - a.date)
}

const estObjet = (v) => v && typeof v === 'object' && !Array.isArray(v)
// Trois versions d'une fiche en une. Sans base commune, ce qui est en ligne l'emporte ; un champ changé des deux côtés garde la valeur d'ici.
export function fusionner(base, ici, la) {
  if (base === undefined) return la ?? ici
  if (pareil(ici, base)) return la
  if (pareil(la, base) || pareil(ici, la)) return ici
  // Supprimée d'un côté, modifiée de l'autre : elle reste, on ne perd rien.
  if (ici === null || la === null) return ici ?? la
  if (!estObjet(ici) || !estObjet(la)) return ici
  const b = estObjet(base) ? base : {}, r = {}
  for (const k of new Set([...Object.keys(la), ...Object.keys(ici)])) {
    const v = pareil(ici[k], b[k]) ? la[k] : ici[k]
    if (v !== undefined) r[k] = v
  }
  return r
}

const VIDE = () => ({ n: 0, tour: '', fiches: {} })
/**
 * `donnees()` rend les vraies données, `garder()` les enregistre et dit si c'est fait, `memoire` lit et écrit la base.
 * `arrive(cles)` prévient l'écran de ce qui vient d'ailleurs.
 */
export function creerSynchro({ porte, donnees, garder, memoire, arrive = () => {}, ordinateur = false }) {
  let enCours = null, encore = false
  async function passer() {
    let base = (await memoire.lire()) ?? VIDE()
    // Les données ont été récupérées d'une sauvegarde, ou la base vient d'ailleurs : sans repère commun, rien n'est pris pour une suppression.
    if (base.tour !== (donnees().synchro?.tour ?? '')) base = VIDE()
    for (let essai = 0; ; essai++) {
      const recu = await porte.tirer(base.n)
      // À partir d'ici et jusqu'à l'enregistrement, rien n'attend : ce qui est tapé entre-temps ne peut pas se perdre.
      const ici = aplatir(donnees(), ordinateur), change = []
      for (const [cle, n, la] of recu.fiches) {
        const b = base.fiches[cle], v = fusionner(b ? b.v : undefined, ici.get(cle) ?? null, la)
        if (!pareil(v, ici.get(cle) ?? null)) { change.push([cle, v]); v === null ? ici.delete(cle) : ici.set(cle, v) }
        base.fiches[cle] = { n, v: la }
      }
      const partent = [...ici].filter(([cle, v]) => !base.fiches[cle] || !pareil(base.fiches[cle].v, v)).map(([cle, v]) => [cle, base.fiches[cle]?.n ?? 0, v])
      for (const [cle, b] of Object.entries(base.fiches)) if (b.v !== null && !ici.has(cle)) partent.push([cle, b.n, null])
      const nouveau = change.length > 0 || recu.fiches.length > 0
      base.n = Math.max(base.n, recu.n)
      if (nouveau || !base.tour) {
        poser(donnees(), change, ordinateur)
        base.tour = crypto.randomUUID()
        donnees().synchro = { tour: base.tour }
        // Les données d'abord, la base ensuite : coupé entre les deux, on repart sans repère, jamais avec une fausse suppression.
        if (!await garder()) throw new Error('Je n’arrive pas à enregistrer ce qui vient d’arriver.')
        await memoire.ecrire(base)
        if (change.length) arrive(change.map(([cle]) => cle))
      }
      if (!partent.length) return { recues: change.length }
      // Ce qui part est d'abord écrit ici : sinon, après une coupure, l'ancienne valeur passerait pour un changement.
      if (!await garder()) throw new Error('Je n’arrive pas à enregistrer tes données ici.')
      const { acceptees } = await porte.pousser(partent), valeurs = new Map(partent.map(([cle, , v]) => [cle, v]))
      for (const [cle, n] of acceptees) base.fiches[cle] = { n, v: valeurs.get(cle) }
      // Personne d'autre n'a écrit entre-temps : inutile de se relire soi-même.
      if (acceptees.length === partent.length && acceptees.every(([, n], i) => n === base.n + i + 1)) base.n += acceptees.length
      await memoire.ecrire(base)
      if (acceptees.length === partent.length) return { recues: change.length }
      if (essai === 4) throw new Error('Un autre appareil écrit en même temps. Je réessaierai tout seul.')
    }
  }
  return {
    // Un passage à la fois ; une demande pendant un passage en ajoute un seul après.
    lancer() {
      if (enCours) { encore = true; return enCours }
      enCours = (async () => {
        try { let r; do { encore = false; r = await passer() } while (encore); return r } finally { enCours = null }
      })()
      return enCours
    },
  }
}
