// Règles de l'agenda, sans affichage : dates, répétitions, saisie en français, alertes. Partagé par l'écran et le programme de fond.
// Une date est un texte AAAA-MM-JJ, à l'heure du PC. `fait` retient la dernière échéance cochée.
export const REPETE = { '': 'Une seule fois', jour: 'Chaque jour', semaine: 'Chaque semaine', mois: 'Chaque mois', an: 'Chaque année' }
export const PREVENIR = { 0: 'Le jour même', 1: 'La veille', 7: 'Une semaine avant', '-1': 'Ne pas prévenir' }
const HEURE_ALERTE = '09:00'

const deux = (n) => String(n).padStart(2, '0')
// Préparer un format de date coûte cher, s'en servir presque rien : chacun est gardé.
const formats = new Map()
export function dateFr(d, options) {
  const cle = JSON.stringify(options)
  if (!formats.has(cle)) formats.set(cle, new Intl.DateTimeFormat('fr-FR', options))
  return formats.get(cle).format(d)
}
export const enJour = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
export const enDate = (j) => { const [a, m, d] = j.split('-').map(Number); return new Date(a, m - 1, d) }
export const decaler = (j, n) => { const d = enDate(j); d.setDate(d.getDate() + n); return enJour(d) }
export const ecart = (a, b) => Math.round((enDate(b) - enDate(a)) / 86400000)
const estJour = (j) => typeof j === 'string' && /^\d{4}-\d\d-\d\d$/.test(j) && enJour(enDate(j)) === j
const texte = (v) => (typeof v === 'string' ? v : '')

export function nettoyerAgenda(x) {
  const type = x.type === 'evenement' ? 'evenement' : 'rappel'
  const date = estJour(x.date) ? x.date : type === 'evenement' ? enJour(new Date()) : ''
  return {
    ...x, id: texte(x.id) || globalThis.crypto.randomUUID(), type, titre: texte(x.titre), note: texte(x.note), date,
    heure: date && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.heure) ? x.heure : '',
    fin: type === 'evenement' && estJour(x.fin) && x.fin > date ? x.fin : '',
    repete: date && Object.hasOwn(REPETE, x.repete ?? '') ? x.repete ?? '' : '',
    prevenir: [0, 1, 7, -1].includes(x.prevenir) ? x.prevenir : 0,
    fait: estJour(x.fait) ? x.fait : '',
    naissance: Number.isInteger(x.naissance) && x.naissance > 1900 && x.naissance < 2200 ? x.naissance : 0,
    cadeau: texte(x.cadeau),
    lieu: texte(x.lieu),
    valise: (Array.isArray(x.valise) ? x.valise : []).filter((o) => o && texte(o.texte)).map((o) => ({ texte: o.texte, fait: !!o.fait })),
    // Serment inviolable : ni repoussé ni décalé, et rappelé chaque heure tant qu'il n'est pas tenu.
    serment: type === 'rappel' && !!date && !!x.serment,
    // Moment où l'échéance a été réglée : une heure déjà passée à cet instant n'est pas annoncée.
    pose: Number.isFinite(x.pose) && x.pose > 0 ? x.pose : 0,
  }
}

// La n-ième répétition. Le 31 devient le dernier jour des mois plus courts, sans décaler les suivants.
function repetition({ date, repete }, n) {
  if (!repete) return n ? null : date
  if (repete === 'jour') return decaler(date, n)
  if (repete === 'semaine') return decaler(date, 7 * n)
  const d = enDate(date), mois = d.getMonth() + (repete === 'an' ? 12 * n : n)
  return enJour(new Date(d.getFullYear(), mois, Math.min(d.getDate(), new Date(d.getFullYear(), mois + 1, 0).getDate())))
}
// Première échéance à partir d'un jour, sans parcourir des années de répétitions une par une.
export function echeance(x, depuis) {
  if (!x.date) return null
  if (x.date >= depuis) return x.date
  if (!x.repete) return null
  const jours = ecart(x.date, depuis)
  let n = Math.max(0, Math.floor(jours / { jour: 1, semaine: 7, mois: 31, an: 366 }[x.repete]) - 1)
  while (repetition(x, n) < depuis) n++
  return repetition(x, n)
}
// L'échéance qu'il reste à cocher ; null quand tout est fait.
export const aFaire = (x) => (x.fait ? echeance(x, decaler(x.fait, 1)) : x.date || null)
export const estAnniversaire = (x) => x.type === 'evenement' && x.repete === 'an' && /^anniv/i.test(x.titre)
export const age = (x, date) => (x.naissance && Number(date.slice(0, 4)) > x.naissance ? Number(date.slice(0, 4)) - x.naissance : 0)
// Le menu « Ajouter » : ce qui y est écrit devient une ligne de l'agenda, ou dit ce qui manque et dans quel champ.
export function composer(v, aujourdhui) {
  const titre = v.titre.trim(), voyage = v.sorte === 'voyage', anniversaire = v.sorte === 'anniversaire'
  if (!titre) return { manque: anniversaire ? 'Il manque le nom de la personne.' : 'Il manque le titre.', ou: 'titre' }
  if (voyage && !v.lieu.trim()) return { manque: 'Il manque la destination.', ou: 'lieu' }
  if (!v.date && v.sorte !== 'rappel') return { manque: voyage ? 'Il manque la date de départ.' : 'Il manque la date.', ou: 'date' }
  const longue = voyage || v.sorte === 'evenement'
  if (longue && v.fin && v.fin < v.date) return { manque: voyage ? 'Le retour est avant le départ.' : 'La fin est avant le début.', ou: 'fin' }
  // Une date d'une année passée est celle de la naissance.
  const naissance = Number(v.naissance) || (v.date.slice(0, 4) < aujourdhui.slice(0, 4) ? Number(v.date.slice(0, 4)) : 0)
  return { x: nettoyerAgenda({
    type: v.sorte === 'rappel' ? 'rappel' : 'evenement', date: v.date, heure: v.heure, prevenir: Number(v.prevenir), note: v.note.trim(), pose: Date.now(),
    titre: anniversaire && !/^anniv/i.test(titre) ? `Anniversaire ${/^[aeiouyéèêëàâîïôöûüh]/i.test(titre) ? 'd’' : 'de '}${titre}` : titre,
    ...(longue ? { fin: v.fin } : {}), ...(voyage ? { lieu: v.lieu.trim() } : { repete: anniversaire ? 'an' : v.repete }),
    ...(anniversaire ? { naissance, cadeau: v.cadeau.trim() } : {}),
  }) }
}
// Où repousser un rappel : ce soir n'est proposé que s'il est encore temps.
export function reports(maintenant = new Date()) {
  const jour = enJour(maintenant)
  return [...(maintenant.getHours() < 19 ? [['Ce soir', jour, '19:00']] : []), ['Demain', decaler(jour, 1), ''], ['La semaine prochaine', decaler(jour, 7), '']]
}
export const estFait = (x) => !!x.fait && !aFaire(x)
export function cocher(x, aujourdhui) {
  const due = aFaire(x)
  if (!due) return aujourdhui
  // Plusieurs échéances manquées se cochent d'un coup.
  let fait = due
  for (let p; x.repete && (p = echeance(x, decaler(fait, 1))) && p <= aujourdhui;) fait = p
  return fait
}

// Tout ce qui touche une période, un voyage apparaissant chaque jour qu'il dure.
export function entre(liste, debut, fin) {
  const r = []
  for (const x of liste) {
    if (!x.date) continue
    const longueur = x.fin ? ecart(x.date, x.fin) : 0
    const premier = x.type === 'rappel' && x.fait ? decaler(x.fait, 1) : ''
    let d = decaler(debut, -longueur)
    if (premier > d) d = premier
    for (let e = echeance(x, d); e && e <= fin; e = x.repete ? echeance(x, decaler(e, 1)) : null) r.push({ x, date: e, fin: longueur ? decaler(e, longueur) : e })
  }
  return r.sort((a, b) => a.date.localeCompare(b.date) || (a.x.heure || '').localeCompare(b.x.heure || ''))
}
// À venir : les rappels en retard d'abord, puis les jours qui suivent. Ce qui se répète n'apparaît qu'une fois.
export function aVenir(liste, aujourdhui, jours = 60) {
  const retard = liste.filter((x) => x.type === 'rappel').map((x) => ({ x, date: aFaire(x) })).filter((o) => o.date && o.date < aujourdhui).map((o) => ({ ...o, fin: o.date, retard: true })).sort((a, b) => a.date.localeCompare(b.date))
  const vus = new Set(retard.map((o) => o.x))
  return [...retard, ...entre(liste, aujourdhui, decaler(aujourdhui, jours)).filter((o) => !vus.has(o.x) && vus.add(o.x))]
}

// Alertes à montrer maintenant. `vus` retient la dernière annonce de chacun. PC éteint à l'heure dite : un rappel
// est annoncé jusqu'à une semaine après, un événement jusqu'à la fin de son jour.
export function alertes(liste, vus, maintenant = new Date()) {
  const jour = enJour(maintenant), r = []
  const instant = (j, heure) => { const [a, b] = heure.split(':'); return enDate(j).setHours(a, b) }
  for (const x of liste) {
    if (!x.date || x.prevenir < 0) continue
    let choisie = null
    const limite = decaler(jour, 7)
    for (let e = echeance(x, x.type === 'rappel' ? decaler(jour, -7) : jour); e && e <= limite; e = x.repete ? echeance(x, decaler(e, 1)) : null) {
      if (x.type === 'rappel' && x.fait >= e) continue
      const moments = [instant(e, x.heure || HEURE_ALERTE)]
      if (x.prevenir) moments.unshift(instant(decaler(e, -x.prevenir), HEURE_ALERTE))
      const m = moments.find((t) => t > x.pose)
      if (m <= maintenant) choisie = e
    }
    let cle = `${choisie} ${x.heure} ${x.prevenir}`
    if (choisie && x.serment && instant(choisie, x.heure || HEURE_ALERTE) <= maintenant) cle += ` ${jour} ${maintenant.getHours()}`
    if (choisie && vus[x.id] !== cle) r.push({ id: x.id, cle, titre: x.titre, date: choisie, heure: x.heure, type: x.type })
  }
  return r
}

const nu = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase()
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre']
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, quinze: 15 }

// « Payer EDF le 5 janvier à 18h chaque mois » donne un titre, une date, une heure et une répétition.
export function lireSaisie(saisie, maintenant = new Date()) {
  let reste = saisie.normalize('NFC').trim()
  const jour = enJour(maintenant)
  const r = { date: '', heure: '', repete: '' }
  // Les accents sont enlevés lettre par lettre : les positions restent celles du texte d'origine.
  const prendre = (motif, faire) => {
    const m = [...reste].map((c) => nu(c)[0] ?? c).join('').match(motif)
    if (!m || m.index === undefined || [...reste].length !== reste.length) return
    if (faire(m) === false) return
    reste = `${reste.slice(0, m.index)} ${reste.slice(m.index + m[0].length)}`
  }
  const futur = (a, m, j) => { const d = new Date(a, m, j); return d.getMonth() === m && d.getDate() === j ? enJour(d) : null }
  const FIN = "(?![a-z0-9])", DEB = '(?<![a-z0-9])'
  const nombre = (t) => NOMBRES[t] ?? Number(t)
  const N = `(\\d+|${Object.keys(NOMBRES).join('|')})`
  // « du 3 au 6 avril », « du 28 décembre au 3 janvier 2027 »
  prendre(new RegExp(`${DEB}du (\\d{1,2})(?:er)?(?: (${MOIS.join('|')}))? au (\\d{1,2})(?:er)? (${MOIS.join('|')})(?: (\\d{4}))?${FIN}`), (m) => {
    const b = MOIS.indexOf(m[4]), a = m[2] ? MOIS.indexOf(m[2]) : b
    let an = Number(m[5]) || maintenant.getFullYear()
    if (!m[5] && futur(an, b, Number(m[3])) < jour) an++
    const fin = futur(an, b, Number(m[3])), date = futur(a > b ? an - 1 : an, a, Number(m[1]))
    if (!fin || !date || fin <= date) return false
    Object.assign(r, { date, fin })
  })
  prendre(new RegExp(`${DEB}dans ${N} ?(h|heure|min|minute)s?${FIN}`), (m) => {
    const d = new Date(maintenant.getTime() + nombre(m[1]) * (m[2][0] === 'h' ? 3600000 : 60000))
    if (Number.isNaN(d.getTime())) return false
    Object.assign(r, { date: enJour(d), heure: `${deux(d.getHours())}:${deux(d.getMinutes())}` })
  })
  prendre(new RegExp(`${DEB}(tous les|chaque|le) (\\d{1,2}) (?:du|de chaque) mois${FIN}`), (m) => {
    const d = prochainLe(Number(m[2]))
    if (!d) return false
    r.date = d
    if (m[1] !== 'le' || m[0].includes('chaque')) r.repete = 'mois'
  })
  prendre(new RegExp(`${DEB}(?:chaque|tous les|toutes les) (jour|semaine|mois|annee|an)s?${FIN}`), (m) => { r.repete = { annee: 'an' }[m[1]] ?? m[1] })
  prendre(new RegExp(`${DEB}(?:chaque|tous les) (${JOURS.join('|')})s?${FIN}`), (m) => { r.repete = 'semaine'; r.date = prochain(JOURS.indexOf(m[1])) })
  function prochainLe(n) {
    const ici = futur(maintenant.getFullYear(), maintenant.getMonth(), n)
    if (ici && ici >= jour) return ici
    const suivant = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 1)
    return futur(suivant.getFullYear(), suivant.getMonth(), n)
  }
  function prochain(n) { return decaler(jour, (n - maintenant.getDay() + 7) % 7 || 7) }
  prendre(new RegExp(`${DEB}(?:a |vers )?([01]?\\d|2[0-3])(?: ?h ?([0-5]\\d)?|:([0-5]\\d))${FIN}`), (m) => { if (r.heure) return false; r.heure = `${deux(m[1])}:${m[2] ?? m[3] ?? '00'}` })
  prendre(new RegExp(`${DEB}a (midi|minuit)${FIN}`), (m) => { r.heure = m[1] === 'midi' ? '12:00' : '00:00' })
  const dates = [
    [`(?:le )?(\\d{1,2})(?:er)? (${MOIS.join('|')})(?: (\\d{4}))?`, (m) => {
      const mois = MOIS.indexOf(m[2]), a = Number(m[3]) || maintenant.getFullYear()
      const d = futur(a, mois, Number(m[1]))
      return !m[3] && d && d < jour ? futur(a + 1, mois, Number(m[1])) : d
    }],
    ['(?:le )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d\\d))?', (m) => {
      const a = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : maintenant.getFullYear()
      const d = futur(a, m[2] - 1, Number(m[1]))
      return !m[3] && d && d < jour ? futur(a + 1, m[2] - 1, Number(m[1])) : d
    }],
    ["apres[- ]demain", () => decaler(jour, 2)], ['demain', () => decaler(jour, 1)],
    ["aujourd'hui|ce soir|ce matin", (m) => { if (m[0] === 'ce soir' && !r.heure) r.heure = '19:00'; return jour }],
    [`dans ${N} (jour|semaine|mois|an)s?`, (m) => {
      const n = nombre(m[1])
      return n > 3650 ? null : repetition({ date: jour, repete: m[2] }, n)
    }],
    [`(?:le )?(?:${JOURS.join('|')})(?: prochain)?`, (m) => prochain(JOURS.findIndex((j) => m[0].includes(j)))],
    ['le (\\d{1,2})', (m) => prochainLe(Number(m[1]))],
  ]
  for (const [motif, faire] of dates) if (!r.date) prendre(new RegExp(`${DEB}(?:${motif})${FIN}`), (m) => { const d = faire(m); if (!d) return false; r.date = d })
  // Une heure ou une répétition sans jour : à partir d'aujourd'hui, ou de demain si l'heure est passée.
  if (!r.date && (r.heure || r.repete)) r.date = r.heure && r.heure <= `${deux(maintenant.getHours())}:${deux(maintenant.getMinutes())}` ? decaler(jour, 1) : jour
  const titre = reste.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/^[\s,]+|[\s,]+$/g, '')
  return { ...r, titre: titre ? titre[0].toUpperCase() + titre.slice(1) : saisie.trim() }
}

// « fleurs demain 18h », sans « rappelle-moi » : null si la phrase ne parle pas d'un jour ou d'une heure.
// sur : assez court pour être un rappel sans le demander ; une longue phrase est plutôt une note.
export function saisieDatee(saisie, maintenant = new Date()) {
  const t = saisie.trim(), mots = t.split(/\s+/).length
  if (/\S\s*:\s+\S/.test(t) || mots < 2 || mots > 16) return null
  const lu = lireSaisie(t, maintenant)
  if (!lu.date || lu.titre.length < 2 || nu(lu.titre) === nu(t)) return null
  return { ...lu, sur: mots <= 9 }
}

export function quand(date, heure, aujourdhui) {
  const n = ecart(aujourdhui, date), d = enDate(date)
  const jour = n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : n === -1 ? 'Hier'
    : dateFr(d, { weekday: 'long', ...(n > 1 && n < 7 ? {} : { day: 'numeric', month: 'long' }), ...(!(n > 1 && n < 7) && d.getFullYear() !== enDate(aujourdhui).getFullYear() ? { year: 'numeric' } : {}) })
  return `${jour[0].toUpperCase()}${jour.slice(1)}${heure ? `, ${heure.replace(':', ' h ').replace(/ h 00$/, ' h')}` : ''}`
}
