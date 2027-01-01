// Hyperion sur téléphone : les règles sont celles de l'appli (src/ui), seuls les écrans sont propres au téléphone.
import { aFaire, aVenir, cocher, decaler, ecart, enDate, enJour, entre as entreJours, lireSaisie, nettoyerAgenda, quand, reports, saisieDatee } from './ui/agenda.js'
import { petitAnneau } from './ui/dessins.js'
import { h } from './ui/dom.js'
import { acheter, enAttente, lireEnvie, nouvelleEnvie, total } from './ui/envies.js'
import { donneesExemples } from './ui/exemples.js'
import { ajouterFixes, bilanDepenses, euros, frequentes, lireDepense, lireMontant, moisEnCours, nettoyerFinance, solde } from './ui/finance.js'
import { figureLibre, FIGURES, preparer } from './ui/figures.js'
import { jeton } from './ui/jetons.js'
import { archiver, archives, arrives, attendre, beuglante, COMPTES, lettresEnAttente, marquerATraiter, nouveaux, parImportance, ressortir } from './ui/mails.js'
import { avancer, changerStatut, completer, enLecture, genre, nouveauTitre, nouvelleNote, poids, poserJalons, sansAccent, TYPES } from './ui/modele.js'
import { grandHibou, porte } from './ui/objets.js'
import { creerRoue } from './ui/roue.js'
import { aRelire, clarte, COULEURS, rangerThemes, relectures, relire, suiteNote, themeDe, titreNote } from './ui/savoirs.js'
import { aplatir, creerSynchro, ecrireCode, ENVOI_MAX, lireCode, nouveauCode, ouvrirPorte, pareil, poser } from './ui/synchro.js'
import * as garde from './garde.js'

const $ = (id) => document.getElementById(id)
// L'essai montré à part : des exemples, aucun réseau.
const ESSAI = !!document.querySelector('meta[name=hyperion-essai]')
const RUBRIQUES = {
  finance: ['Finance', '12,50 courses'], agenda: ['Agenda', 'Dentiste mardi à 10 h'], mails: ['Mails', ''], envies: ['Envies', 'Casque 129 €'],
  biblio: ['Bibliothèque', 'Titre du livre'], notes: ['Apprentissage', 'Cuisine : saler l’eau à la fin'], fichiers: ['Fichiers', ''],
}
const LISTE = Object.entries(RUBRIQUES).map(([k, [nom]]) => [k, nom])

let donnees = completer(null)
const moi = () => donnees.espaces.perso
function sauver() {
  poserJalons(moi().biblio)
  garde.ecrire('donnees', donnees).catch(() => dire('Je n’arrive pas à enregistrer sur ce téléphone. Vérifie sa mémoire.'))
  passerBientot(2000)
}
const etat = { page: '', type: 'livre', categorie: '', vers: '', relire: 0, mois: 0, jour: '', envie: '', livre: '', vue: 'nouveaux' }
const enClair = (c) => (c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',')
const jour = () => enJour(new Date())

/* Gestes communs */
let minuterie = 0
function dire(texte, annuler) {
  clearTimeout(minuterie)
  $('dire').replaceChildren(h('span', { textContent: texte }), ...(annuler ? [h('button', { type: 'button', textContent: 'Annuler', onclick: () => { annuler(); sauver(); $('dire').hidden = true; montrer() } })] : []))
  $('dire').hidden = false
  minuterie = setTimeout(() => { $('dire').hidden = true }, 5000)
}
// Toute action garde de quoi revenir en arrière.
function agir(texte, faire) {
  const avant = aplatir(donnees)
  faire()
  const apres = aplatir(donnees), touchees = [...new Set([...avant.keys(), ...apres.keys()])].filter((k) => !pareil(avant.get(k), apres.get(k)))
  sauver()
  if ($('feuille').open) $('feuille').close()
  montrer()
  // Annuler ne défait que ce geste : ce qui est arrivé de l'ordinateur entre-temps reste.
  dire(texte, () => poser(donnees, touchees.map((k) => [k, avant.get(k) ?? null])))
}
const retirer = (liste, x) => liste.splice(liste.indexOf(x), 1)
const b = (texte, onclick, classe = '') => h('button', { type: 'button', className: `b ${classe}`, textContent: texte, onclick })
const choix = (liste, courant, faire, nom) => h('div', { className: 'choix', role: 'group', ariaLabel: nom }, ...liste.map(([k, texte]) => h('button', { type: 'button', textContent: texte, ariaPressed: String(k === courant), onclick: () => faire(k) })))
function feuille(titre, ...contenu) {
  const f = $('feuille')
  f.ariaLabel = titre
  f.replaceChildren(h('div', { className: 'dedans' }, h('button', { type: 'button', className: 'fermer', ariaLabel: 'Fermer', textContent: '×', onclick: () => f.close() }), h('h2', { textContent: titre }), ...contenu))
  if (!f.open) f.showModal()
  f.scrollTop = 0
}
$('feuille').addEventListener('click', (e) => { if (e.target === $('feuille')) $('feuille').close() })
// Tirer une ligne d'un côté fait son geste, toujours avec « Annuler ». Chaque côté : [mot, geste, 'calme' si rien n'est supprimé].
function glisser(ligne, { gauche, droite }) {
  const fond = (c, ou) => c && h('span', { className: `dessous ${ou} ${c[2] ?? ''}`, ariaHidden: 'true', textContent: c[0] })
  const e = h('div', { className: 'tire' }, fond(gauche, 'gauche'), fond(droite, 'droite'), ligne)
  balayer(ligne, {
    bouge(dx) {
      const d = (dx < 0 && !gauche) || (dx > 0 && !droite) ? 0 : dx
      e.classList.add('enMain'); e.classList.toggle('versDroite', d > 0)
      ligne.style.transform = `translateX(${d}px)`
      const pret = Math.abs(d) > e.clientWidth * 0.33
      if (pret !== e.classList.contains('pret')) { e.classList.toggle('pret', pret); if (pret) navigator.vibrate?.(8) }
    },
    fin(dx) {
      const geste = e.classList.contains('pret') && (dx < 0 ? gauche : droite)
      e.classList.remove('enMain', 'pret')
      ligne.style.transform = geste ? `translateX(${dx < 0 ? -100 : 100}%)` : ''
      if (geste) setTimeout(geste[1], 180)
    },
  })
  return e
}
// Un doigt qui part de côté. Vers le haut ou le bas, la page défile comme d'habitude.
function balayer(e, { bouge, fin, touche }) {
  let x = null, y = 0, dx = 0, tire = false
  e.addEventListener('pointerdown', (p) => { if (p.pointerType !== 'mouse') { x = p.clientX; y = p.clientY; dx = 0 } tire = false })
  e.addEventListener('pointermove', (p) => {
    if (x === null) return
    dx = p.clientX - x
    if (!tire && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(p.clientY - y)) { tire = true; e.setPointerCapture(p.pointerId) }
    if (tire) bouge(dx)
  })
  const lacher = (p) => { if (x === null) return; x = null; if (tire) fin(p.type === 'pointerup' ? dx : 0) }
  e.addEventListener('pointerup', lacher)
  e.addEventListener('pointercancel', lacher)
  e.addEventListener('click', (c) => { if (tire) { c.stopImmediatePropagation(); c.preventDefault(); tire = false } else touche?.() }, true)
}
const pied = (supprimer, ...gestes) => h('div', { className: 'pied' }, ...gestes, b('Supprimer', supprimer, 'rouge'))
const champ = (nom, valeur, changer, plus = {}) => h('label', { className: 'champ' }, h('span', { textContent: nom }), h(plus.long ? 'textarea' : 'input', { value: valeur, ...(plus.mode ? { inputMode: plus.mode } : {}), ...(plus.type ? { type: plus.type } : {}), onchange: (e) => { if (changer(e.target.value.trim()) === false) e.target.value = valeur; sauver(); montrer() } }))

/* Finance : la chambre forte. L'or monte et baisse avec ce qu'on note. */
let entre = false, orVu = null
const rond = (c) => euros(Math.round(c / 100) * 100)
const nomMois = (d) => enDate(d).toLocaleDateString('fr-FR', { month: 'long' })
function bornesMois(recul) {
  const debut = moi().finance.debutMois
  let m = moisEnCours(jour(), debut)
  for (let n = 0; n < recul; n++) m = moisEnCours(decaler(m[0], -1), debut)
  return m
}
function chambre(f, j) {
  const s = solde(f), [debut, fin] = bornesMois(0), parti = bilanDepenses(f, debut, fin).total
  const promis = -f.fixes.filter((x) => x.montant < 0 && x.prochain > j && x.prochain <= fin).reduce((n, x) => n + x.montant, 0)
  const or = s === null || s <= 0 ? 0.04 : Math.max(0.1, Math.min(1, s / (s + parti || 1)))
  const somme = h('strong', { textContent: s === null ? 'Ton solde ?' : euros(s) }), pieces = h('div', { className: 'volent', ariaHidden: 'true' })
  const e = h('section', { className: `scene coffre${entre ? ' entre' : ''}` },
    h('button', { type: 'button', className: 'chambre', onclick: releve },
      h('span', { className: 'cuve' }, h('i', { className: 'magot' }), ...Array.from({ length: 5 }, () => h('i', { className: 'eclat' })), pieces),
      h('span', { className: 'battant', ariaHidden: 'true' }, porte()),
      h('span', { className: 'dit-or' }, h('small', { textContent: s === null ? 'Touche pour noter' : 'Il te reste' }), somme)),
    promis > 0 && s !== null ? h('button', { type: 'button', className: 'promis', onclick: () => promesses(f, j, fin) }, 'Encore ', h('b', { textContent: euros(promis) }), ' de dépenses fixes ce mois-ci') : null)
  // Ce qui a changé depuis la dernière fois se voit : les pièces sortent ou tombent, le tas et le chiffre suivent.
  const avant = entre || orVu?.s === null ? null : orVu
  orVu = { s, or }
  e.style.setProperty('--or', avant ? avant.or : or)
  if (avant && s !== null && avant.s !== s) {
    const sortie = s < avant.s, t0 = performance.now(), calme = matchMedia('(prefers-reduced-motion:reduce)').matches
    if (!calme) {
      pieces.append(...Array.from({ length: Math.min(9, 3 + Math.round(Math.abs(s - avant.s) / 2500)) }, (_, n) => { const p = h('i', { className: sortie ? 'sort' : 'tombe' }); p.style.setProperty('--n', n); p.style.setProperty('--vers', `${(n * 37) % 90 - 45}px`); return p }))
      somme.textContent = euros(avant.s)
      const tourner = (t) => { const k = Math.min(1, (t - t0) / 900), d = 1 - (1 - k) ** 3; somme.textContent = euros(k === 1 ? s : Math.round((avant.s + (s - avant.s) * d) / 100) * 100); if (k < 1 && somme.isConnected) requestAnimationFrame(tourner) }
      requestAnimationFrame(tourner)
    }
    requestAnimationFrame(() => requestAnimationFrame(() => e.style.setProperty('--or', or)))
  } else e.style.setProperty('--or', or)
  return e
}
const jetonDe = (f, nom, entree) => jeton(f.categories.find((k) => k.nom === nom && k.entree === entree) ?? {})
function ecriture(f, m) {
  return glisser(h('button', { type: 'button', className: 'ligne', onclick: () => depense(m) }, jetonDe(f, m.categorie, m.montant > 0), h('span', {}, h('b', { textContent: m.texte || m.categorie }), m.texte && m.texte !== m.categorie && h('small', { textContent: m.categorie })), h('em', { className: m.montant > 0 ? 'plus' : '', textContent: euros(m.montant, true) })), { gauche: ['Supprimer', () => agir('Ligne supprimée', () => retirer(f.mouvements, m))] })
}
function finance() {
  const f = moi().finance, j = jour(), [debut, fin] = bornesMois(etat.mois), bilan = bilanDepenses(f, debut, fin), nom = nomMois(debut)
  const lignes = f.mouvements.filter((m) => m.date >= debut && m.date <= fin && m.date <= j).sort((a, c) => c.date.localeCompare(a.date) || c.pose - a.pose)
  const plusVieux = f.mouvements.some((m) => m.date < debut), max = bilan.parCategorie[0]?.montant || 1
  const mois = (n) => () => { etat.mois += n; montrer(); $('page').querySelector('.comptoir').scrollIntoView({ block: 'start' }) }
  return [
    chambre(f, j),
    h('section', { className: 'comptoir' },
      h('header', {}, h('button', { type: 'button', className: 'fleche', ariaLabel: 'Mois d’avant', textContent: '‹', disabled: !plusVieux, onclick: mois(1) }), h('div', {}, h('h2', { textContent: nom }), h('p', {}, h('b', { textContent: rond(bilan.total) }), ' dépensés', bilan.revenus > 0 && `, ${rond(bilan.revenus)} reçus`)), h('button', { type: 'button', className: 'fleche', ariaLabel: 'Mois d’après', textContent: '›', disabled: !etat.mois, onclick: mois(-1) })),
      h('div', { className: 'piles' }, ...bilan.parCategorie.map((c, n) => h('button', { type: 'button', className: 'tas', onclick: () => categorie(c.nom, debut, fin, nom) }, h('b', { textContent: rond(c.montant) }), h('span', { className: 'pieces', ariaHidden: 'true' }, ...Array.from({ length: Math.max(1, Math.round(9 * c.montant / max)) }, (_, k) => { const p = h('i'); p.style.setProperty('--d', `${((k * 5 + n * 3) % 5) - 2}px`); p.style.setProperty('--quand', `${n * 60 + k * 45}ms`); return p })), jetonDe(f, c.nom, false), h('span', { className: 'nom', textContent: c.nom }))),
        !bilan.total && h('p', { textContent: 'Le comptoir est vide. Chaque dépense y posera ses pièces.' }))),
    h('section', { className: 'papier grandlivre' }, !lignes.length && h('p', { textContent: 'Cette page est encore blanche. Touche « Dépense » en bas pour écrire la première ligne.' }), ...Object.entries(Object.groupBy(lignes, (m) => m.date)).flatMap(([d, l]) => [
      h('h2', { textContent: d === j ? 'Aujourd’hui' : d === decaler(j, -1) ? 'Hier' : enDate(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }) }),
      ...l.map((m) => ecriture(f, m)),
    ]), plusVieux && h('button', { type: 'button', className: 'tourner', textContent: `Tourner la page, ${nomMois(bornesMois(etat.mois + 1)[0])}`, onclick: mois(1) })),
  ]
}
function categorie(nom, debut, fin, mois) {
  const f = moi().finance, l = bilanDepenses(f, debut, fin).vus.filter((m) => m.categorie === nom)
  feuille(nom, h('p', { className: 'auteur', textContent: `${euros(l.reduce((n, m) => n - m.montant, 0))} en ${mois}, en ${l.length} fois` }), h('div', { className: 'papier' }, ...l.map((m) => h('button', { type: 'button', className: 'ligne', onclick: () => depense(m) }, h('span', {}, h('b', { textContent: m.texte || nom }), h('small', { textContent: enDate(m.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }) })), h('em', { textContent: euros(-m.montant) })))))
}
function promesses(f, j, fin) {
  const l = f.fixes.filter((x) => x.montant < 0 && x.prochain > j && x.prochain <= fin).sort((a, c) => a.prochain.localeCompare(c.prochain))
  feuille('Encore à payer', h('div', { className: 'papier' }, ...l.map((x) => h('div', { className: 'ligne' }, jetonDe(f, x.categorie, false), h('span', {}, h('b', { textContent: x.texte }), h('small', { textContent: quand(x.prochain, '', j) })), h('em', { textContent: euros(-x.montant) })))), h('p', { className: 'auteur', textContent: 'Elles s’ajoutent toutes seules le jour venu.' }))
}
// Le pavé : le montant, puis la pièce de la catégorie, et c'est noté.
function compter(entree) {
  const f = moi().finance, j = jour()
  let t = '', date = j
  const somme = h('output', { className: 'somme' }), quoi = h('input', { className: 'quoi', placeholder: 'Un mot, si tu veux', ariaLabel: 'Un mot, si tu veux', maxLength: 80, autocomplete: 'off' })
  const voir = () => { somme.textContent = `${t || '0'} €`; somme.classList.toggle('vide', !lireMontant(t)) }
  const taper = (c) => {
    navigator.vibrate?.(5)
    if (c === '⌫') t = t.slice(0, -1)
    else if (c === ',') t = t.includes(',') ? t : `${t || '0'},`
    else if (!(/,\d\d$/.test(t) || (!t.includes(',') && t.length > 5))) t = t === '0' ? c : t + c
    voir()
  }
  const ranger = (nom, montant, mot) => {
    if (!montant) { somme.classList.remove('manque'); void somme.offsetWidth; somme.classList.add('manque'); return }
    const [m] = nettoyerFinance({ mouvements: [{ texte: mot, montant: entree ? montant : -montant, categorie: nom, date, pose: Date.now() }], categories: f.categories }).mouvements
    etat.mois = 0
    agir(`${euros(montant)}, ${nom}`, () => f.mouvements.push(m))
    scrollTo({ top: 0, behavior: 'smooth' })
    navigator.vibrate?.(12)
  }
  const autre = h('input', { type: 'date', max: j, value: j, ariaLabel: 'Le jour', onclick: () => { try { autre.showPicker() } catch { /* le téléphone l'ouvre déjà */ } }, onchange: () => { date = autre.value && autre.value <= j ? autre.value : j; autre.value = date; dater() } })
  const lu = h('span'), dater = () => { lu.textContent = date === j ? 'Aujourd’hui' : date === decaler(j, -1) ? 'Hier' : enDate(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) }
  const habitudes = entree ? [] : frequentes(f.mouvements, j).filter((x) => x.montant && !f.fixes.some((y) => y.texte === x.texte))
  dater(); voir()
  feuille(entree ? 'Combien, et d’où ça vient ?' : 'Combien, et pour quoi ?', somme,
    habitudes.length > 0 && h('div', { className: 'rapides' }, ...habitudes.map((x) => b(`${x.texte} ${euros(-x.montant)}`, () => ranger(f.mouvements.findLast((m) => m.texte === x.texte)?.categorie, -x.montant, x.texte)))),
    h('div', { className: 'pave' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((c) => h('button', { type: 'button', textContent: c, ariaLabel: { '⌫': 'Effacer', ',': 'Virgule' }[c] ?? c, onclick: () => taper(c) }))),
    h('div', { className: 'details' }, quoi, h('label', { className: 'jourdit' }, lu, autre)),
    h('div', { className: 'bourses' }, ...f.categories.filter((c) => c.entree === entree).map((c) => h('button', { type: 'button', onclick: () => ranger(c.nom, lireMontant(t), quoi.value.trim()) }, jeton(c), h('span', { textContent: c.nom })))))
}
function releve() {
  const f = moi().finance, s = solde(f)
  feuille('Ce que ta banque affiche', champ('Solde en euros', s === null ? '' : `${s < 0 ? '-' : ''}${enClair(Math.abs(s))}`, (v) => { const n = lireMontant(v); if (n === null) return false; f.solde = { montant: n, date: Date.now() } }, { mode: 'text' }), h('p', { className: 'auteur', textContent: 'Tes prochaines dépenses s’en déduisent toutes seules.' }), h('div', { className: 'pied' }, b('C’est mon solde', () => $('feuille').close(), 'or')))
}
function depense(m) {
  const f = moi().finance, entree = m.montant > 0
  feuille(m.texte || m.categorie,
    champ('Montant en euros', enClair(Math.abs(m.montant)), (v) => { const n = lireMontant(v); if (!n) return false; m.montant = Math.abs(n) * (entree ? 1 : -1) }, { mode: 'decimal' }),
    champ('Quoi', m.texte, (v) => { m.texte = v }), champ('Quand', m.date, (v) => { if (!v) return false; m.date = v }, { type: 'date' }),
    choix(f.categories.filter((c) => c.entree === entree).map((c) => [c.nom, c.nom]), m.categorie, (k) => { m.categorie = k; sauver(); montrer(); depense(m) }, 'Catégorie'),
    pied(() => agir('Ligne supprimée', () => retirer(f.mouvements, m))))
}

/* Agenda : la coupole. Une lune par jour, avec sa vraie phase ; la toucher ouvre ce jour. */
const SVGNS = 'http://www.w3.org/2000/svg'
const s = (nom, attributs, ...enfants) => { const e = document.createElementNS(SVGNS, nom); for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v); e.append(...enfants.filter(Boolean)); return e }
function lune(d) {
  const p = (((enDate(d) / 86_400_000 - 10962.76) % 29.530588) + 29.530588) % 29.530588 / 29.530588, k = p <= 0.5 ? p : 1 - p, rx = 20 * Math.abs(Math.cos(2 * Math.PI * k))
  return s('svg', { viewBox: '-24 -24 48 48', 'aria-hidden': 'true' }, s('circle', { r: 20, class: 'ombre' }), s('path', { class: 'claire', transform: p > 0.5 ? 'scale(-1 1)' : 'scale(1)', d: `M0-20A20 20 0 0 1 0 20A${rx.toFixed(2)} 20 0 0 ${k < 0.25 ? 0 : 1} 0-20Z` }))
}
function agenda() {
  const j = jour(), l = aVenir(moi().agenda, j, 90), sans = moi().agenda.filter((x) => x.type === 'rappel' && !x.date && !x.fait), jours = Array.from({ length: 28 }, (_, n) => decaler(j, n))
  if (etat.jour < j) etat.jour = ''
  const la = entreJours(moi().agenda, j, jours.at(-1)), un = l.find((o) => !o.retard && o.x.type === 'evenement'), vu = etat.jour
  const duJour = (d) => la.filter((o) => o.date <= d && o.fin >= d)
  const lunes = h('div', { className: 'lunes' }, ...jours.map((d, n) => {
    const choses = duJour(d), e = h('button', { type: 'button', ariaPressed: String(d === vu), ariaLabel: `${quand(d, '', j)}, ${choses.length ? `${choses.length} à voir` : 'libre'}`, onclick: () => { etat.jour = d === vu ? '' : d; const x = lunes.scrollLeft; montrer(); $('page').querySelector('.lunes').scrollLeft = x } },
      h('small', { textContent: n ? enDate(d).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') : 'auj.' }), lune(d), h('b', { textContent: enDate(d).getDate() }), h('span', { className: 'feux' }, ...choses.slice(0, 3).map((o) => h('i', { className: o.x.type }))))
    e.style.setProperty('--n', n)
    return e
  }))
  const groupes = vu ? [[quand(vu, '', j), duJour(vu)]] : [['En retard', l.filter((o) => o.retard)], ['Aujourd’hui', l.filter((o) => !o.retard && o.date <= j)], ['Bientôt', l.filter((o) => !o.retard && o.date > j)], ['Sans date', sans.map((x) => ({ x, date: '' }))]]
  const tete = vu ? { petit: 'Ce jour-là', gros: quand(vu, '', j), bas: duJour(vu).length ? '' : 'Rien de prévu, le ciel est libre' } : un ? { petit: 'Prochain événement', gros: un.x.titre, bas: quand(un.date, un.x.heure, j) } : { petit: '', gros: 'Le ciel est libre', bas: 'Aucun événement à venir' }
  return [
    h('section', { className: `scene ciel${entre ? ' entre' : ''}` }, lunes, h(un && !vu ? 'button' : 'div', { className: 'plaque', ...(un && !vu ? { type: 'button', onclick: () => rendezVous(un.x) } : {}) }, h('small', { textContent: tete.petit }), h('strong', { textContent: tete.gros }), h('p', { textContent: tete.bas }))),
    h('section', { className: 'papier parchemin' }, !groupes.some(([, g]) => g.length) && h('p', { textContent: vu ? 'Écris en bas ce que tu veux y mettre, ça se rangera à ce jour.' : 'Rien de prévu. Écris en bas, par exemple « dentiste mardi à 10h ».' }), ...groupes.filter(([, g]) => g.length).flatMap(([nom, g]) => [h('h2', { className: nom === 'En retard' ? 'retard' : '', textContent: nom }), ...g.map((o) => echeanceLigne(o, j, !!vu || nom === 'Aujourd’hui'))])),
  ]
}
function echeanceLigne({ x, date }, j, heureSeule) {
  const faits = x.valise.filter((o) => o.fait).length, dit = [date && (heureSeule ? x.heure.replace(':', ' h ').replace(/ h 00$/, ' h') : quand(date, x.heure, j)), x.valise.length > 0 && `valise ${faits} sur ${x.valise.length}`, x.serment && 'serment'].filter(Boolean).join(', ')
  const coche = x.type === 'rappel' && h('button', { type: 'button', className: 'coche', ariaLabel: `Fait : ${x.titre}`, onclick: () => { coche.classList.add('scelle'); navigator.vibrate?.(10); setTimeout(() => fait(x), 420) } })
  return glisser(h('div', { className: 'ligne' }, coche || h('i', { className: 'astre', ariaHidden: 'true' }), h('button', { type: 'button', className: 'nu', onclick: () => rendezVous(x) }, h('b', { textContent: x.titre }), dit && h('small', { textContent: dit }))), { gauche: ['Supprimer', () => agir('Supprimé de l’agenda', () => retirer(moi().agenda, x))] })
}
const fait = (x) => agir('C’est fait', () => { x.fait = cocher(x, jour()) })
function valise(x) {
  const champAjout = h('input', { placeholder: 'Ajouter à la valise', ariaLabel: 'Ajouter à la valise', maxLength: 120, enterKeyHint: 'done' })
  const refaire = () => { sauver(); montrer(); rendezVous(x) }
  const faits = x.valise.filter((o) => o.fait).length
  return h('section', { className: 'bagage' }, h('h3', { textContent: !x.valise.length ? 'Ta valise' : faits === x.valise.length ? 'Ta valise est bouclée' : `Ta valise, ${faits} sur ${x.valise.length}` }),
    ...x.valise.map((o) => h('button', { type: 'button', ariaPressed: String(o.fait), onclick: () => { o.fait = !o.fait; navigator.vibrate?.(8); refaire() } }, h('i', { ariaHidden: 'true' }), h('span', { textContent: o.texte }))),
    h('form', { onsubmit: (e) => { e.preventDefault(); const t = champAjout.value.trim(); if (!t) return; x.valise.push({ texte: t, fait: false }); refaire() } }, champAjout))
}
function rendezVous(x) {
  const rappel = x.type === 'rappel', haut = $('feuille').open ? $('feuille').scrollTop : 0
  feuille(x.titre,
    x.fin && valise(x),
    champ('Titre', x.titre, (v) => { if (!v) return false; x.titre = v }),
    h('div', { className: 'paire' }, champ('Date', rappel && x.date ? aFaire(x) ?? x.date : x.date, (v) => { if (!v && !rappel) return false; x.date = v; x.fait = ''; if (!v) x.heure = x.repete = '' }, { type: 'date' }),
      champ('Heure', x.heure, (v) => { if (!x.date) return false; x.heure = v }, { type: 'time' })),
    champ('Note', x.note, (v) => { x.note = v }, { long: true }),
    rappel && !x.serment && !x.repete && h('div', { className: 'rapides plein' }, ...reports().map(([nom, date, heure]) => b(nom, () => agir(`Repoussé : ${nom.toLowerCase()}`, () => { Object.assign(x, { date, heure: heure || x.heure, fait: '', pose: Date.now() }) })))),
    pied(() => agir('Supprimé de l’agenda', () => retirer(moi().agenda, x)), rappel && b('C’est fait', () => fait(x), 'or')))
  $('feuille').scrollTop = haut
}

/* Envies : le miroir du Riséd. On le balaie du doigt, la brume passe, l'envie suivante apparaît. */
const image = (e) => e.image || e.deJeux?.image ? h('img', { src: e.image || e.deJeux.image, alt: '', draggable: false }) : h('span', { className: 'initiale', textContent: e.nom[0].toUpperCase() })
function envies() {
  const l = enAttente(moi(), false)
  if (!l.some((e) => e.id === etat.envie)) etat.envie = l[0]?.id ?? ''
  const n = l.findIndex((e) => e.id === etat.envie), une = l[n]
  const miroir = h('button', { type: 'button', className: 'miroir', ariaLabel: une ? `Voir ${une.nom}` : 'Miroir vide' }, h('span', { className: 'glace' }, une && image(une), h('span', { className: 'brume' })), h('span', { className: 'cadre' }))
  const passerA = (k) => { etat.envie = l[(k + l.length) % l.length].id; montrer(); navigator.vibrate?.(6) }
  balayer(miroir, { bouge: (dx) => miroir.style.setProperty('--brume', Math.min(1, Math.abs(dx) / 110)), fin: (dx) => { if (Math.abs(dx) > 60 && l.length > 1) passerA(n + (dx < 0 ? 1 : -1)); else miroir.style.setProperty('--brume', 0) }, touche: () => une && envie(une) })
  return [
    h('section', { className: 'scene rised entre' }, miroir, l.length > 1 && h('button', { type: 'button', className: 'fleche avant', ariaLabel: 'Envie d’avant', textContent: '‹', onclick: () => passerA(n - 1) }), l.length > 1 && h('button', { type: 'button', className: 'fleche apres', ariaLabel: 'Envie d’après', textContent: '›', onclick: () => passerA(n + 1) }),
      h('div', { className: 'plaque' }, h('small', { textContent: !une ? 'Le miroir est vide' : n ? 'Le miroir te montre' : 'Ce que tu désires le plus' }), h('strong', { textContent: une ? une.nom : 'Note une envie en bas' }), une && h('p', { textContent: une.prix ? euros(une.prix) : 'Prix à noter' }))),
    l.length > 0 && h('p', { className: 'total', textContent: `${compterEnvies(l.length)}, ${total(l).phrase}` }),
    h('section', { className: 'cadres' }, ...l.map((e, k) => h('button', { type: 'button', ariaCurrent: String(k === n), onclick: () => { passerA(k); scrollTo({ top: 0, behavior: 'smooth' }) } }, h('span', { className: 'petit' }, image(e)), h('b', { textContent: e.nom }), h('em', { textContent: e.prix ? euros(e.prix) : 'Prix à noter' })))),
  ]
}
const compterEnvies = (n) => `${n} envie${n > 1 ? 's' : ''}`
function envie(e) {
  let paye = e.prix
  feuille(e.nom,
    h('span', { className: 'petit grand' }, image(e)),
    champ('Prix en euros', e.prix ? enClair(e.prix) : '', (v) => { const n = lireMontant(v); if (v && !(n > 0)) return false; e.prix = paye = n || 0 }, { mode: 'decimal' }),
    champ('Note', e.note, (v) => { e.note = v }, { long: true }),
    h('div', { className: 'rapides plein' }, b(e.favori ? '★ Ce que je désire le plus' : '☆ Ce que je désire le plus', () => agir(e.favori ? 'Ce n’est plus la première' : 'En premier dans le miroir', () => { const f = !e.favori; moi().envies.forEach((x) => { x.favori = false }); e.favori = f })), e.lien && h('a', { className: 'b', href: e.lien, target: '_blank', rel: 'noreferrer', textContent: 'Voir la boutique' })),
    pied(() => agir('Envie supprimée', () => retirer(moi().envies, e)), b('Je l’ai acheté', () => agir(paye ? 'Acheté, et noté dans Finance' : 'Acheté', () => acheter(moi(), e, paye)), 'or')))
}

/* Bibliothèque : le livre ouvert. On tire le marque-page jusqu'à sa page. */
const TONS = ['#7b2f2f', '#1f5b45', '#2f4a73', '#6b4a22', '#583a68', '#8a6a1f', '#2c5f66', '#6d2f4e']
const ton = (t) => TONS[[...sansAccent(t)].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, 7) % TONS.length]
let tourne = ''
function livreOuvert(lu) {
  const nombre = h('strong', { textContent: lu.page }), reste = h('small'), dire_ = (p) => { nombre.textContent = p; reste.textContent = lu.pages ? (p >= lu.pages ? 'Terminé' : `encore ${lu.pages - p} pages`) : 'pages lues'; e.style.setProperty('--lu', lu.pages ? p / lu.pages : 0.5) }
  const noter_ = (p) => { const n = p - lu.page; if (!n) return; tourne = n > 0 ? 'avance' : 'recule'; navigator.vibrate?.(10); remplacer(lu, avancer(lu, n), lu.pages && p >= lu.pages ? 'Livre terminé' : `Page ${p}`) }
  const signet = lu.pages > 0 && h('input', { type: 'range', min: 0, max: lu.pages, value: lu.page, ariaLabel: 'Ma page', oninput: () => dire_(Number(signet.value)), onchange: () => noter_(Number(signet.value)) })
  const e = h('div', { className: `ouvert ${tourne}` },
    h('button', { type: 'button', className: 'feuillet gauche', onclick: () => titre(lu) }, h('small', { textContent: 'En ce moment' }), h('b', { textContent: lu.titre }), h('small', { textContent: lu.auteur })),
    h('div', { className: 'feuillet droite' }, h('small', { textContent: 'Page' }), nombre, reste), h('i', { className: 'volante', ariaHidden: 'true' }), signet)
  e.style.setProperty('--ton', ton(lu.saga || lu.titre))
  dire_(lu.page)
  tourne = ''
  return [e, h('div', { className: 'rapides plein pages' }, ...[1, 10, 25].map((n) => b(`+ ${n}`, () => noter_(lu.pages ? Math.min(lu.pages, lu.page + n) : lu.page + n))))]
}
function biblio() {
  const tous = moi().biblio, lus = tous.filter((x) => x.type === 'livre' && x.statut === 'encours'), { type } = etat, siens = tous.filter((x) => x.type === type), livre = type === 'livre'
  const lu = lus.find((x) => x.id === etat.livre) ?? enLecture(tous)
  const objet = (x) => {
    const e = h('button', { type: 'button', className: livre ? 'dos' : 'flacon', onclick: () => titre(x) }, !livre && h('i', { ariaHidden: 'true' }), h('span', { textContent: x.titre }))
    e.style.setProperty('--ton', ton(x.saga || x.titre))
    if (livre) e.style.setProperty('--haut', `${150 + (x.titre.length * 7) % 34}px`)
    return e
  }
  const rang = (x) => `${sansAccent(x.saga || x.titre)} ${String(x.tome ?? 0).padStart(3, '0')}`
  return [
    h('section', { className: 'scene livres' }, ...(lu ? livreOuvert(lu) : [h('div', { className: 'plaque' }, h('small', { textContent: 'Aucune lecture en cours' }), h('strong', { textContent: 'Choisis ton prochain livre' }), h('p', { textContent: 'Touche-le sur l’étagère, puis « En cours »' }))]),
      lus.length > 1 && choix(lus.map((x) => [x.id, x.titre]), lu.id, (k) => { etat.livre = k; montrer() }, 'Mes lectures')),
    choix([['livre', 'Livres'], ['film', 'Films'], ['serie', 'Séries']].map(([k, nom]) => [k, `${nom} ${tous.filter((x) => x.type === k).length}`]), type, (k) => { etat.type = k; montrer() }, 'Rayon'),
    ...['encours', 'afaire', 'fini'].filter((x) => TYPES[type].statuts[x]).map((x) => [TYPES[type].statuts[x], siens.filter((y) => y.statut === x && y !== lu).sort((a, c) => rang(a).localeCompare(rang(c)))]).filter(([, l]) => l.length).map(([nom, l]) => h('section', { className: 'etage' }, h('div', { className: `rangee${l.length < (livre ? 4 : 3) ? ' peu' : ''}` }, ...l.map(objet)), h('h2', { textContent: `${nom}, ${l.length}` }))),
    !siens.length && h('p', { className: 'total', textContent: 'Rien ici pour le moment. Écris un titre en bas.' }),
  ]
}
const remplacer = (x, y, texte) => agir(texte, () => { moi().biblio[moi().biblio.indexOf(x)] = y })
function titre(x) {
  const l = moi().biblio, poser_ = (y) => { l[l.indexOf(x)] = y; sauver(); montrer(); titre(y) }
  feuille(x.titre, x.auteur && h('p', { className: 'auteur', textContent: x.auteur }),
    choix(Object.entries(TYPES[x.type].statuts), x.statut, (k) => { if (k === 'encours') etat.livre = x.id; poser_(changerStatut(x, k)) }, 'Où j’en suis'),
    h('div', { className: 'etoiles', role: 'group', ariaLabel: 'Ma note' }, ...[1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', textContent: n <= x.etoiles ? '★' : '☆', ariaLabel: `${n} sur 5`, onclick: () => poser_({ ...x, etoiles: n === x.etoiles ? 0 : n }) }))),
    TYPES[x.type].statuts.fini === 'Lu' && h('div', { className: 'paire' }, champ('Ma page', String(x.page), (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 0) return false; const y = avancer(x, n - x.page); l[l.indexOf(x)] = y; x = y }, { mode: 'numeric' }), champ('Nombre de pages', x.pages ? String(x.pages) : '', (v) => { const n = Number(v || 0); if (!Number.isInteger(n) || n < 0) return false; x.pages = n }, { mode: 'numeric' })),
    champ('Mon avis', x.avis, (v) => { x.avis = v }, { long: true }),
    pied(() => agir('Retiré de la bibliothèque', () => retirer(l, x))))
}

/* Apprentissage : le ciel. Une constellation par catégorie, on passe de l'une à l'autre du doigt ; chaque étoile est une note. */
const figureDe = (t) => preparer(t.traits ? figureLibre(t.traits) : FIGURES[t.figure])
function constellation(c) {
  const t = themeDe(moi(), c), f = figureDe(t), [clair] = COULEURS[t.couleur], siennes = new Map(moi().notes.filter((n) => n.sujet === c).map((n) => [n.id, n]))
  const etoile = (id, i) => {
    const n = siennes.get(id)
    if (!n) return null
    let p = f.pts[i]
    if (!p) { const o = f.mesure.getPointAtLength(f.long * ((i * 0.618034 + 0.13) % 1)); p = [o.x, o.y] }
    const e = s('g', { class: aRelire(n) ? 'astreNote pale' : 'astreNote', transform: `translate(${p[0]} ${p[1]})`, role: 'button', tabindex: 0, 'aria-label': titreNote(n), style: '' }, s('circle', { r: 15, class: 'zone' }), s('circle', { r: 8, class: 'halo' }), s('path', { d: 'M0-7L1.500-1.500L7 0L1.500 1.500L0 7L-1.500 1.500L-7 0L-1.500-1.500Z' }))
    e.style.setProperty('--clarte', clarte(n)); e.style.setProperty('--n', i)
    e.addEventListener('click', () => note(n))
    e.addEventListener('keydown', (k) => { if (k.key === 'Enter') note(n) })
    return e
  }
  const e = h('section', { className: 'constellation', ariaLabel: c }, s('svg', { viewBox: '-16 -12 232 224' }, s('g', { transform: `rotate(${f.tourne ?? 0} 100 100)` }, s('path', { class: 'trait', d: f.base.trait }), s('path', { class: 'fin', d: f.base.fin }), ...t.etoiles.map(etoile))), h('strong', { textContent: c }), h('small', { textContent: `${siennes.size} note${siennes.size > 1 ? 's' : ''}` }))
  e.style.setProperty('--lueur', clair)
  return e
}
const categories = () => ['', ...moi().categories]
function notes() {
  rangerThemes(moi())
  if (!categories().includes(etat.categorie)) etat.categorie = ''
  const toutes = moi().notes, aTrier = toutes.filter((n) => !n.sujet).length
  const ciel = h('div', { className: 'voute' }, h('section', { className: 'constellation tout', ariaLabel: 'Tout le ciel' }, voieLactee(toutes, (k) => ciel.scrollTo({ left: k * ciel.clientWidth, behavior: 'smooth' })), h('strong', { textContent: 'Tout mon ciel' }), h('small', { textContent: `${toutes.length} note${toutes.length > 1 ? 's' : ''}${aTrier ? `, ${aTrier} à trier` : ''}` })), ...moi().categories.map(constellation))
  let liste = listeNotes(), pause = 0
  const points = h('div', { className: 'points', ariaHidden: 'true' }, ...categories().map(() => h('i'))), marquer = () => [...points.children].forEach((p, i) => p.classList.toggle('la', categories()[i] === etat.categorie))
  marquer()
  ciel.addEventListener('scroll', () => { clearTimeout(pause); pause = setTimeout(() => {
    const c = categories()[Math.round(ciel.scrollLeft / ciel.clientWidth)] ?? ''
    if (c === etat.categorie || !ciel.isConnected) return
    etat.categorie = c; marquer(); const l = listeNotes(); liste.replaceWith(l); liste = l; proposer()
  }, 90) })
  requestAnimationFrame(() => { ciel.scrollLeft = categories().indexOf(etat.categorie) * ciel.clientWidth })
  return [h('section', { className: `scene astres${entre ? ' entre' : ''}` }, semis(), ciel, points), liste]
}
// Toutes les constellations d'un coup, en petit ; les idées à trier flottent au milieu. En toucher une y mène.
function voieLactee(toutes, aller_) {
  const l = moi().categories, n = l.length || 1, cols = Math.ceil(Math.sqrt(n)), rangs = Math.ceil(n / cols), pas = 232 / Math.max(cols, rangs), g = s('svg', { viewBox: `0 0 ${cols * pas} ${rangs * pas}` })
  l.forEach((c, k) => {
    const t = themeDe(moi(), c), f = figureDe(t), ici = new Map(toutes.filter((x) => x.sujet === c).map((x) => [x.id, x])), r = Math.floor(k / cols), manque = r === rangs - 1 ? (cols * rangs - n) * pas / 2 : 0
    const e = s('g', { class: 'petite', role: 'button', tabindex: 0, 'aria-label': c, transform: `translate(${(k % cols) * pas + manque} ${r * pas}) scale(${pas / 232}) translate(16 12)` }, s('rect', { x: -16, y: -12, width: 232, height: 232, class: 'zone' }),
      s('g', { transform: `rotate(${f.tourne ?? 0} 100 100)` }, s('path', { class: 'trait', d: f.base.trait }), ...t.etoiles.map((id, i) => ici.has(id) && f.pts[i] && s('circle', { class: 'grain', cx: f.pts[i][0], cy: f.pts[i][1], r: 6, style: '' }))))
    e.style.setProperty('--lueur', COULEURS[t.couleur][0]); e.style.setProperty('--n', k * 5)
    e.addEventListener('click', () => aller_(k + 1))
    e.addEventListener('keydown', (x) => { if (x.key === 'Enter') aller_(k + 1) })
    g.append(e)
  })
  toutes.filter((x) => !x.sujet).slice(0, 12).forEach((x, i) => g.append(s('circle', { class: 'grain', fill: '#f2dc8a', r: 2.2, cx: cols * pas / 2 + 14 * Math.cos(i * 2.4) * Math.sqrt(i), cy: rangs * pas / 2 + 14 * Math.sin(i * 2.4) * Math.sqrt(i) })))
  return g
}
// Le fond étoilé : toujours les mêmes étoiles, sans motif qui se répète.
function semis() {
  const g = s('svg', { viewBox: '0 0 400 400', preserveAspectRatio: 'xMidYMid slice', class: 'semis', 'aria-hidden': 'true' })
  let x = 7
  const hasard = () => (x = (x * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 130; i++) g.append(s('circle', { cx: (hasard() * 400).toFixed(1), cy: (hasard() * 400).toFixed(1), r: (0.4 + hasard() ** 4 * 1.5).toFixed(2), opacity: (0.25 + hasard() * 0.6).toFixed(2) }))
  return g
}
function listeNotes() {
  const c = etat.categorie, l = [...moi().notes].sort((a, d) => d.date - a.date).filter((n) => !c || n.sujet === c), pretes_ = relectures(l)
  const une = pretes_[etat.relire % (pretes_.length || 1)]
  return h('div', { className: 'sousleciel' }, une && carteRelire(une, pretes_.length),
    h('section', { className: 'papier parchemin' }, ...l.map((n) => glisser(h('button', { type: 'button', className: 'ligne note', onclick: () => note(n) }, h('span', {}, h('b', { textContent: titreNote(n) }), h('small', { textContent: [!c && (n.sujet || 'À trier'), quand(enJour(new Date(n.date)), '', jour())].filter(Boolean).join(', ') })), n.favori && h('em', { textContent: '★' })), { gauche: ['Supprimer', () => agir('Note supprimée', () => retirer(moi().notes, n))] })), !l.length && h('p', { textContent: 'Aucune étoile ici. Écris en bas ce que tu viens d’apprendre.' })))
}
function carteRelire(n, combien) {
  const suite = suiteNote(n), e = h('section', { className: 'carte' }, h('div', { className: 'recto' }, h('small', { textContent: combien > 1 ? `Une étoile pâlit, ${combien} à relire` : 'Une étoile pâlit' }), h('b', { textContent: titreNote(n) }), suite.length > 0 && h('button', { type: 'button', className: 'suite', textContent: 'Voir la suite', onclick: (x) => x.currentTarget.replaceWith(...suite.map((t) => h('p', { textContent: t }))) })),
    h('div', { className: 'gestes' }, combien > 1 && b('Une autre', () => { etat.relire++; montrer() }), b('Je m’en souviens', () => { e.classList.add('rallume'); navigator.vibrate?.(10); setTimeout(() => agir('L’étoile brille à nouveau', () => relire(n)), 380) }, 'or')))
  return e
}
function note(n) {
  feuille('Ce que j’ai appris', champ('Note', n.texte, (v) => { if (!v) return false; n.texte = v }, { long: true }),
    choix([...moi().categories.map((k) => [k, k]), ['', 'À trier']], n.sujet, (k) => { n.sujet = k; sauver(); montrer(); note(n) }, 'Constellation'),
    /^https?:\/\//.test(n.lien ?? '') && h('div', { className: 'rapides plein' }, h('a', { className: 'b', href: n.lien, target: '_blank', rel: 'noreferrer', textContent: 'Ouvrir le lien' })),
    pied(() => agir('Note supprimée', () => retirer(moi().notes, n)), b(n.favori ? '★ Favori' : '☆ Favori', () => { n.favori = !n.favori; sauver(); montrer(); note(n) })))
}

/* Mails : la volière. Le hibou apporte les lettres relevées par l'ordinateur ; rien ici ne touche à la vraie boîte. */
const boite = () => ({ ...moi().mails, recus: moi().mails.recus.filter((x) => !x.retire) })
const VUES_MAILS = {
  nouveaux: ['Nouveaux', (m) => nouveaux(m)], traiter: ['À traiter', (m) => parImportance(m, m.recus.filter((x) => x.traiter))],
  attente: ['En attente', (m) => lettresEnAttente(m)], tous: ['Tous', (m) => arrives(m)], archives: ['Archives', (m) => archives(m)],
}
const heureDe = (t) => { const d = new Date(t), j = enJour(d); return j === jour() ? `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}` : j === decaler(jour(), -1) ? 'Hier' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) }
const sceauDe = (m, x) => (beuglante(m, x) ? 'rouge' : x.niveau === 'urgent' ? 'rouge' : x.niveau === 'important' || m.avant.includes(x.adresse) ? 'dore' : x.liste ? 'gris' : 'vert')
const delai = (x) => { if (!x.limite) return ''; const n = ecart(jour(), x.limite); return n < 0 ? 'date dépassée' : n === 0 ? 'pour aujourd’hui' : n === 1 ? 'pour demain' : `avant le ${enDate(x.limite).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` }
function mails() {
  const m = boite(), neufs = nouveaux(m).length, l = VUES_MAILS[etat.vue][1](m), dort = !neufs
  $('vu').disabled = dort
  $('vu').textContent = dort ? 'Tout est vu' : 'J’ai tout vu'
  return [
    h('section', { className: `scene voliere${entre ? ' entre' : ''}` }, h('div', { className: `perchoir${dort ? ' dort' : ''}`, ariaHidden: 'true' }, grandHibou()),
      h('div', { className: 'plaque' }, h('small', { textContent: m.comptes.length ? 'Ton hibou' : 'Volière vide' }), h('strong', { textContent: !m.comptes.length ? 'Aucune boîte reliée' : neufs ? `${neufs} lettre${neufs > 1 ? 's' : ''} pour toi` : 'Rien de neuf' }), h('p', { textContent: !m.comptes.length ? 'Relie Gmail dans Hyperion, sur ton ordinateur' : m.recus[0] ? `La dernière : ${heureDe(m.recus[0].date).toLowerCase()}` : '' }))),
    choix(Object.entries(VUES_MAILS).map(([k, [nom, lire]]) => [k, k === 'archives' || k === 'tous' ? nom : `${nom} ${lire(m).length}`]), etat.vue, (k) => { etat.vue = k; montrer() }, 'Courrier'),
    h('section', { className: 'courrier' }, ...l.slice(0, 80).map((x) => lettre(m, x)), !l.length && h('p', { className: 'total', textContent: { nouveaux: 'Le perchoir est vide. Ton hibou dort.', traiter: 'Rien à traiter. Tire une lettre vers la droite pour la mettre ici.', attente: 'Tu n’attends aucune réponse.', tous: 'Aucune lettre ce mois-ci.', archives: 'Aucune lettre rangée ce mois-ci.' }[etat.vue] })),
  ]
}
function lettre(m, x) {
  const bas = x.relance ? `Réponse attendue, ${quand(x.relance, '', jour()).toLowerCase()}` : [x.action, delai(x)].filter(Boolean).join(', ') || x.texte
  return glisser(h('button', { type: 'button', className: `lettre ${sceauDe(m, x)}${x.date > m.verifie && !x.archive ? ' neuve' : ''}`, onclick: () => ouvrirLettre(x) }, h('i', { className: 'sceau', ariaHidden: 'true' }), h('span', {}, h('small', {}, h('b', { textContent: x.de }), heureDe(x.date)), h('strong', { textContent: x.sujet }), h('small', { className: x.action ? 'quoi' : '', textContent: bas }))),
    { gauche: x.archive ? ['Supprimer', () => jeterLettre(x)] : ['Archiver', () => agir('Archivée', () => archiver(moi().mails, [x.id])), 'calme'], droite: x.traiter ? ['C’est réglé', () => agir('C’est réglé', () => marquerATraiter(moi().mails, x.id, false)), 'calme'] : ['À traiter', () => agir('Dans « À traiter »', () => marquerATraiter(moi().mails, x.id, true)), 'calme'] })
}
const jeterLettre = (x) => agir('Supprimée d’Hyperion', () => { x.retire = true })
function ouvrirLettre(x) {
  const bal = moi().mails
  if (!x.ouvert) { x.ouvert = true; sauver() }
  feuille(x.sujet, h('p', { className: 'auteur', textContent: `${x.de}, ${quand(enJour(new Date(x.date)), '', jour()).toLowerCase()}` }),
    x.action && h('p', { className: 'afaire', textContent: [x.action, delai(x)].filter(Boolean).join(', ') }),
    h('div', { className: 'papier missive' }, h('p', { textContent: x.texte || 'Cette lettre n’a pas de texte.' }), x.texte.length > 120 && h('small', { textContent: 'Ce n’est que le début.' })),
    h('div', { className: 'rapides plein' }, x.lien && h('a', { className: 'b or', href: x.lien, target: '_blank', rel: 'noreferrer', textContent: `Lire dans ${COMPTES[x.compte]}` }),
      b(x.traiter ? 'C’est réglé' : 'À traiter', () => agir(x.traiter ? 'C’est réglé' : 'Dans « À traiter »', () => marquerATraiter(bal, x.id, !x.traiter))),
      x.relance ? b('J’ai eu ma réponse', () => agir('C’est réglé', () => attendre(bal, x.id, ''))) : b('J’attends une réponse', () => agir('Rappel dans une semaine', () => attendre(bal, x.id, decaler(jour(), 7))))),
    pied(() => jeterLettre(x), b(x.archive ? 'Ressortir' : 'Archiver', () => agir(x.archive ? 'Ressortie' : 'Archivée', () => (x.archive ? ressortir : archiver)(bal, [x.id])))), h('p', { className: 'auteur', textContent: 'Supprimer l’enlève d’Hyperion seulement, jamais de ta boîte mail.' }))
}

/* Fichiers : la malle. Ce qu'on y pose part vers la Médiathèque ; ce que l'ordinateur y a mis se lit partout, même sans réseau. */
let envois = [], emportes = [], enRoute = null
const GENRE_MIME = { image: 'jpg', video: 'mp4', audio: 'm4a' }
// Un nom parlant : l'iPhone appelle toutes ses photos « image.jpg ».
function nomEnvoi(f) {
  const d = new Date(f.lastModified || Date.now()), deux = (n) => String(n).padStart(2, '0'), ext = f.name.match(/\.(\w{2,5})$/)?.[1] ?? GENRE_MIME[f.type.split('/')[0]] ?? 'bin'
  return /^(image|img|video|trim|blob|photo)?[\s._-]*\d{0,2}(\.\w+)?$/i.test(f.name) ? `${f.type.startsWith('video') ? 'Vidéo' : 'Photo'} ${enJour(d)} ${deux(d.getHours())}h${deux(d.getMinutes())}m${deux(d.getSeconds())}.${ext}` : f.name
}
async function poserDansMalle(fichiers) {
  const refuses = []
  let n = 0
  for (const f of fichiers) {
    const nom = nomEnvoi(f)
    if (!genre(nom) || f.size > ENVOI_MAX || !f.size) { refuses.push(nom); continue }
    const x = { id: [...crypto.getRandomValues(new Uint8Array(16))].map((o) => o.toString(16).padStart(2, '0')).join(''), nom, type: f.type, taille: f.size, date: f.lastModified || Date.now(), fait: 0 }
    try { await garde.ecrire(`envoi:${x.id}`, f) } catch { refuses.push(nom); continue }
    envois.push(x)
    n++
  }
  await garde.ecrire('envois', envois)
  if (etat.page === 'fichiers') { montrer(); $('page').querySelector('.malle')?.classList.add('avale') }
  dire(refuses.length ? `Pas parti : ${refuses.join(', ')}. Photos, vidéos et sons, 200 Mo au plus.` : `${n} fichier${n > 1 ? 's' : ''} dans la malle`)
  envoyerMalle()
}
async function prendrePartage() {
  if (!('caches' in self)) return
  const c = await caches.open('partage'), l = []
  for (const q of await c.keys()) { const r = await c.match(q); l.push([q, new File([await r.blob()], decodeURIComponent(r.headers.get('x-nom') ?? 'photo'), { type: r.headers.get('content-type') ?? '', lastModified: Number(r.headers.get('x-date')) || Date.now() })]) }
  if (!l.length) return
  await poserDansMalle(l.map(([, f]) => f))
  for (const [q] of l) await c.delete(q)
}
// Un fichier à la fois, morceau par morceau. Coupé, il reprend où il en était.
function envoyerMalle() {
  if (!liaison || enRoute || !navigator.onLine) return enRoute
  const l = liaison
  return enRoute = (async () => {
    for (let x; (x = envois.find((e) => !e.parti)) && l === liaison;) {
      const f = await garde.lire(`envoi:${x.id}`)
      if (f) {
        await l.porte.envoyer('m', { id: x.id, nom: x.nom, type: x.type, taille: x.taille, date: x.date }, async (a, b_) => new Uint8Array(await f.slice(a, b_).arrayBuffer()), { depuis: x.fait, avance: async (k, n) => { x.fait = k; x.n = n; avancee(x); await garde.ecrire('envois', envois) } })
        x.parti = Date.now()
      } else envois.splice(envois.indexOf(x), 1)
      await garde.ecrire('envois', envois)
      await garde.oter(`envoi:${x.id}`)
      if (etat.page === 'fichiers') montrer()
    }
    soucis = ''
  })().catch((e) => { soucis = e.message.includes('plein') ? 'L’espace en ligne est plein. Ouvre Hyperion sur l’ordinateur pour le vider, le reste partira ensuite.' : e.message; if (etat.page === 'fichiers') montrer() }).finally(() => { enRoute = null })
}
let soucis = ''
function avancee(x) { const e = document.querySelector(`[data-envoi="${x.id}"]`); if (e) { e.style.setProperty('--fait', x.fait / x.n); e.querySelector('small').textContent = `${Math.round(x.fait / x.n * 100)} %` } }
// Après chaque synchro : ce que l'ordinateur a pris disparaît de la liste, les documents choisis arrivent.
async function suivreMalle() {
  const l = liaison
  if (!l) return
  if (envois.some((x) => x.parti)) { const la = new Set((await l.porte.envois('m')).map((x) => x.id)), pris = envois.filter((x) => x.parti && !la.has(x.id)); if (pris.length) { envois = envois.filter((x) => !pris.includes(x)); await garde.ecrire('envois', envois) } }
  const la = await l.porte.envois('d')
  for (const x of emportes.filter((y) => !la.some((z) => z.id === y.id))) { await garde.oter(`document:${x.id}`); emportes = emportes.filter((y) => y !== x) }
  for (const x of la) if (!emportes.some((y) => y.id === x.id)) {
    const morceaux = []
    await l.porte.recevoir(x, (o) => morceaux.push(o))
    if (l !== liaison) return
    await garde.ecrire(`document:${x.id}`, new Blob(morceaux, { type: x.type }))
    emportes.push(x)
    await garde.ecrire('emportes', emportes)
    if (etat.page === 'fichiers') montrer()
  }
  await garde.ecrire('emportes', emportes)
  if (etat.page === 'fichiers' && !$('feuille').open) montrer()
}
function fichiers() {
  const attend = envois.filter((x) => !x.parti), partis = envois.filter((x) => x.parti)
  return [
    h('section', { className: `scene grenier${entre ? ' entre' : ''}` }, h('button', { type: 'button', className: 'malle', ariaLabel: 'Choisir des photos ou des vidéos', onclick: choisirFichiers }, h('img', { src: 'malle.svg', alt: '' }), h('i', { className: 'photo', ariaHidden: 'true' }), h('i', { className: 'photo deux', ariaHidden: 'true' })),
      h('div', { className: 'plaque' }, h('strong', { textContent: attend.length ? `${attend.length} en route` : 'Ta malle' }), h('p', { textContent: attend.length ? soucis || (liaison ? 'Garde Hyperion ouvert pendant l’envoi' : 'Relie d’abord ton ordinateur') : 'Photos et vidéos partent vers la Médiathèque' }))),
    envois.length > 0 && h('section', { className: 'papier parchemin' }, h('h2', { textContent: 'Vers l’ordinateur' }), ...[...attend, ...partis].map((x) => { const e = h('div', { className: 'ligne envoi', 'data-envoi': x.id }, h('span', {}, h('b', { textContent: x.nom.replace(/\.\w+$/, '') }), h('small', { textContent: x.parti ? 'Attend que ton ordinateur le prenne' : x.fait ? `${Math.round(x.fait / (x.n || 1) * 100)} %` : poids(x.taille) })), !x.parti && h('button', { type: 'button', className: 'oter', ariaLabel: `Ne pas envoyer ${x.nom}`, textContent: '×', onclick: () => oterEnvoi(x) })); e.style.setProperty('--fait', x.parti ? 1 : x.fait / (x.n || 1)); return e })),
    h('section', { className: 'papier parchemin' }, h('h2', { textContent: 'Documents emportés' }), ...emportes.toSorted((a, c) => a.nom.localeCompare(c.nom)).map((x) => h('button', { type: 'button', className: 'ligne', onclick: () => ouvrirDocument(x) }, h('i', { className: 'cacheton', ariaHidden: 'true', textContent: (x.fichier.match(/\.(\w{1,4})$/)?.[1] ?? 'doc').toUpperCase() }), h('span', {}, h('b', { textContent: x.nom }), h('small', { textContent: `${poids(x.taille)}, lisible sans réseau` })))), !emportes.length && h('p', { textContent: 'Sur l’ordinateur, ouvre un document et touche « Sur mon téléphone ». Il t’attendra ici, même sans réseau.' })),
  ]
}
const choisirFichiers = () => $('choisir').click()
async function oterEnvoi(x) {
  envois.splice(envois.indexOf(x), 1)
  await garde.ecrire('envois', envois)
  await garde.oter(`envoi:${x.id}`)
  if (x.fait && liaison) liaison.porte.oter(x.id).catch(() => {})
  montrer()
}
async function ouvrirDocument(x) {
  const contenu = ESSAI ? null : await garde.lire(`document:${x.id}`)
  if (!contenu) return feuille(x.nom, h('p', { textContent: ESSAI ? 'C’est un exemple, il n’y a pas de vrai document derrière.' : 'Ce document n’est plus sur ce téléphone. Il reviendra à la prochaine synchro.' }))
  const f = new File([contenu], x.fichier, { type: x.type }), url = URL.createObjectURL(contenu), partage = navigator.canShare?.({ files: [f] })
  feuille(x.nom, x.type.startsWith('image/') && h('img', { className: 'page', src: url, alt: x.nom }),
    h('div', { className: 'pied' }, h('a', { className: 'b or', href: url, target: '_blank', textContent: 'Ouvrir' }), partage && b('Partager ou imprimer', () => navigator.share({ files: [f] }).catch(() => {}))))
  $('feuille').addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(url), 60_000), { once: true })
}

/* Accueil : la roue */
let roue = null
function faireRoue() {
  const l = { ...signes() }
  const r = creerRoue({ choisir: (k) => { r.montrer(LISTE, k, l); navigator.vibrate?.(6) }, ouvrir: aller })
  r.montrer(LISTE, etat.page || 'finance', l)
  // Le serpent suit le doigt ; la rubrique visée s'ouvre quand on le lève.
  let suit = false
  r.element.addEventListener('pointerdown', (e) => { suit = true; r.element.setPointerCapture(e.pointerId); r.viser(e) })
  r.element.addEventListener('pointermove', (e) => { if (suit) r.viser(e) })
  r.element.addEventListener('pointercancel', () => { suit = false })
  r.element.addEventListener('pointerup', (e) => {
    if (!suit) return
    suit = false
    const c = r.element.getBoundingClientRect(), loin = Math.hypot(e.clientX - c.left - c.width / 2, e.clientY - c.top - c.height / 2)
    if (loin > 40 && loin < c.width * 0.62) setTimeout(() => aller(r.choisi), 230)
  })
  r.element.addEventListener('click', (e) => { if (e.detail === 0 && e.target.closest('.mot')) aller(e.target.closest('.mot').dataset.k) })
  return r
}
const signes = () => ({ agenda: { n: aVenir(moi().agenda, jour(), 0).filter((o) => o.x.type === 'rappel').length }, mails: { n: nouveaux(boite()).length }, fichiers: { n: envois.filter((x) => !x.parti).length } })
function accueil() {
  const j = jour(), presse = aVenir(moi().agenda, j, 0), s = solde(moi().finance), lu = enLecture(moi().biblio)
  roue = faireRoue()
  return [
    h('header', {}, h('h1', { textContent: 'Hyperion' }), h('p', { textContent: enDate(j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) })),
    roue.element,
    presse.length > 0 && h('button', { type: 'button', className: 'mot-du-jour', onclick: () => aller('agenda') }, ...presse.slice(0, 2).map((o) => h('span', {}, h('b', { textContent: o.x.titre }), h('small', { className: o.retard ? 'retard' : '', textContent: quand(o.date, o.x.heure, j) }))), presse.length > 2 && h('small', { textContent: `et ${presse.length - 2} de plus` })),
    h('div', { className: 'apercus' }, s !== null && h('button', { type: 'button', onclick: () => aller('finance') }, h('small', { textContent: 'En banque' }), h('b', { textContent: euros(s) })), lu && h('button', { type: 'button', onclick: () => aller('biblio') }, h('small', { textContent: `Page ${lu.page}` }), h('b', { textContent: lu.titre }))),
    !ESSAI && h('button', { type: 'button', className: 'etatSynchro', textContent: etatSynchro(), onclick: reglerSynchro }),
    ESSAI && h('p', { className: 'essai' }, 'Version d’essai avec des exemples, pas encore reliée à ton ordinateur. ', h('button', { type: 'button', textContent: 'Remettre les exemples', onclick: () => { donnees = completer(donneesExemples()); sauver(); montrer(); dire('Exemples remis') } })),
  ]
}

/* La synchro */
let liaison = null, probleme = '', dernier = 0, attente = 0, commence = false
const etatSynchro = () => (!liaison ? 'Relier un ordinateur' : probleme || (dernier ? `Synchronisé à ${new Date(dernier).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')}` : 'Je synchronise…'))
const montrerEtat = () => { const e = document.querySelector('.etatSynchro'); if (e) e.textContent = etatSynchro() }
async function brancher(code, porte) {
  liaison = { code, porte: porte ?? await ouvrirPorte(code) }
  liaison.synchro = creerSynchro({
    porte: liaison.porte, donnees: () => donnees, memoire: { lire: () => garde.lire('base'), ecrire: (b) => garde.ecrire('base', b) },
    garder: () => garde.ecrire('donnees', donnees).then(() => true, () => false),
    arrive: () => { if (commence) montrer() },
  })
}
async function passer() {
  clearTimeout(attente)
  attente = 0
  const l = liaison
  if (!l) return
  try { await l.synchro.lancer(); if (l !== liaison) return; probleme = ''; dernier = Date.now() } catch (e) { if (l !== liaison) return; probleme = e.message }
  if (ajouterFixes(moi().finance)) { sauver(); montrer() }
  montrerEtat()
  if (!probleme) { envoyerMalle(); suivi ??= suivreMalle().catch(() => {}).finally(() => { suivi = null }) }
}
let suivi = null
function passerBientot(delai) { if (liaison) { clearTimeout(attente); attente = setTimeout(passer, delai) } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { passerBientot(200); if (commence && $('page').dataset.jour !== jour()) montrer() } else if (attente) passer() })
addEventListener('online', () => passerBientot(500))
setInterval(() => { if (!document.hidden && Date.now() - dernier > 60_000) passerBientot(0) }, 30_000)

// Tape le code de l'ordinateur ; rend le formulaire et son message.
function saisirCode(apres) {
  const dit = h('p', { className: 'dit', role: 'status' }), entree = h('input', { className: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, maxLength: 40, placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX' }), valider = h('button', { className: 'b or', textContent: 'Relier' })
  return h('form', { onsubmit: async (e) => {
    e.preventDefault()
    const code = lireCode(entree.value)
    if (!code) { dit.textContent = 'Un code a 20 lettres et chiffres. Il en manque, ou il y en a trop.'; return }
    valider.disabled = true
    dit.textContent = 'Je cherche ton ordinateur…'
    try {
      const porte = await ouvrirPorte(code)
      await porte.verifier()
      await garde.ecrire('base', null)
      await garde.ecrire('code', code)
      await brancher(code, porte)
      await passer()
      if (probleme) throw new Error(probleme)
      apres()
    } catch (x) { dit.textContent = x.message; valider.disabled = false }
  } }, h('label', { className: 'champ' }, h('span', { textContent: 'Code de l’ordinateur' }), entree), dit, valider)
}
function reglerSynchro() {
  if (!liaison) return feuille('Relier un ordinateur', h('p', { textContent: 'Dans Hyperion, sur l’ordinateur, ouvre « Réglages » puis « Téléphone », et crée ton code.' }), saisirCode(() => { $('feuille').close(); montrer(); dire('C’est relié') }))
  const code = h('p', { className: 'codeLu', textContent: '••••-••••-••••-••••-••••' })
  let sur = false
  feuille('Synchro', h('p', { textContent: etatSynchro() }), code, h('p', { className: 'auteur', textContent: 'Ce code ouvre tes données. Garde-le pour toi.' }),
    h('div', { className: 'pied' }, b('Montrer le code', () => { code.textContent = ecrireCode(liaison.code) }), b('Couper sur ce téléphone', async (e) => {
      if (!sur) { sur = true; e.currentTarget.textContent = 'Effacer d’ici et couper ?'; return }
      const l = liaison
      liaison = null
      clearTimeout(attente)
      await garde.vider()
      l.synchro = null
      location.reload()
    }, 'rouge')))
}
// Premier lancement.
function seuil() {
  document.body.dataset.page = 'seuil'
  const r = creerRoue({ choisir() {}, ouvrir() {} })
  r.montrer([['finance', '']], 'finance')
  r.element.querySelector('.mot').remove()
  r.element.inert = true
  const seul = b('Commencer sans ordinateur', () => { garde.ecrire('donnees', donnees); demarrer() })
  $('page').replaceChildren(h('section', { className: 'seuil' }, r.element, h('h1', { textContent: 'Hyperion' }), h('p', { textContent: 'Sur ton ordinateur, ouvre « Réglages » puis « Téléphone », crée ton code, et tape-le ici.' }), saisirCode(demarrer), seul))
}

/* Navigation */
const PAGES = { '': accueil, finance, agenda, mails, envies, biblio, notes, fichiers }
function montrer() {
  if (!commence) return
  $('page').dataset.jour = jour()
  document.body.dataset.page = etat.page || 'accueil'
  const nom = RUBRIQUES[etat.page]
  $('page').replaceChildren(...[nom && h('header', {}, h('button', { type: 'button', className: 'retour', textContent: '← Accueil', onclick: () => aller('') }), h('h1', { textContent: nom[0] })), ...PAGES[etat.page]()].filter(Boolean))
  $('saisie').placeholder = nom ? nom[1] : 'Note quelque chose'
  $('saisie').ariaLabel = nom ? `Ajouter dans ${nom[0]}` : 'Noter une dépense, un rappel, une envie'
  entre = false
  proposer()
}
function aller(k) {
  if ($('voile').open) $('voile').close()
  if ((location.hash.slice(1) || '') === k) { etat.page = k; montrer(); return }
  location.hash = k
}
addEventListener('hashchange', () => { if (commence) lireAdresse() })
function lireAdresse() {
  const k = location.hash.slice(1)
  etat.page = RUBRIQUES[k] ? k : ''
  etat.vers = ''
  // Les exemples du début de mois n'ont encore rien à montrer.
  etat.mois = ESSAI && new Date().getDate() < 6 ? 1 : 0
  entre = true
  Object.assign(etat, { jour: '', vue: 'nouveaux', envie: '' })
  $('saisie').value = ''
  montrer()
  scrollTo(0, 0)
}
$('anse').append(petitAnneau())
$('anse').onclick = () => {
  if (!etat.page) { $('saisie').focus(); return }
  $('voile').replaceChildren(faireRoue().element, b('Accueil', () => aller('')))
  $('voile').showModal()
}
$('sortie').onclick = () => compter(false)
$('rentree').onclick = () => compter(true)
$('envoyer').onclick = choisirFichiers
$('choisir').onchange = async () => { const l = [...$('choisir').files]; $('choisir').value = ''; if (ESSAI) { dire('C’est un essai : rien ne part pour de vrai'); document.querySelector('.malle')?.classList.add('avale') } else if (l.length) await poserDansMalle(l) }
$('vu').onclick = () => agir('Tout est vu', () => { moi().mails.verifie = Date.now() })
$('voile').addEventListener('click', (e) => { if (e.target === $('voile')) $('voile').close() })

/* La barre du bas : sur l'accueil, elle devine où ranger ce qu'on écrit. */
const UN_JOUR = /aujourd|demain|\b(lun|mar|mercre|jeu|vendre|same)di\b|dimanche|\d\s*\/\s*\d|\ble \d|\bdans \d|week|semaine|janv|fevr|\bmars\b|avril|\bmai\b|juin|juil|aout|sept|octo|nove|dece/
const LECTURES = {
  finance: (t) => { const m = lireDepense(t, moi().finance.mouvements, new Date(), moi().finance.categories); return m && { dit: `${euros(m.montant, true)}, ${m.categorie}`, faire: () => moi().finance.mouvements.push(m) } },
  // Une lune choisie : c'est pour ce jour-là, sauf si la phrase en dit un autre.
  agenda: (t) => { const r = lireSaisie(t), lune_ = etat.page === 'agenda' && etat.jour && !UN_JOUR.test(sansAccent(t)) ? etat.jour : '', x = nettoyerAgenda({ ...r, type: r.fin ? 'evenement' : 'rappel', date: lune_ || r.date, pose: Date.now() }); return { dit: x.date ? quand(x.date, x.heure, jour()) : 'Rappel sans date', faire: () => moi().agenda.push(x) } },
  envies: (t) => { const e = lireEnvie(t); return e && { dit: e.prix ? euros(e.prix) : 'Envie sans prix', faire: () => moi().envies.push(nouvelleEnvie(e.nom, { prix: e.prix, lien: e.lien })) } },
  notes: (t) => { const n = nouvelleNote(t, etat.page === 'notes' ? etat.categorie : ''), c = moi().categories.find((k) => sansAccent(k) === sansAccent(n.sujet)); return { dit: n.sujet || 'Sans catégorie', faire: () => { if (c) n.sujet = c; else if (n.sujet) moi().categories.push(n.sujet); moi().notes.push(n) } } },
  biblio: (t) => { const type = etat.page === 'biblio' ? etat.type : 'livre'; return { dit: TYPES[type].statuts.afaire, faire: () => moi().biblio.push(nouveauTitre(type, t)) } },
}
function deviner(t) {
  if (/^\s*[+-]?\s?\d+(?:[.,]\d{1,2})?\s*(?:€|euros?\b|[^\d\s:h/])/i.test(t) && LECTURES.finance(t)) return 'finance'
  if (saisieDatee(t)) return 'agenda'
  const e = lireEnvie(t)
  return e?.prix || e?.lien ? 'envies' : /\S\s*:\s+\S/.test(t) ? 'notes' : 'agenda'
}
function proposer() {
  const t = $('saisie').value.trim(), p = $('propose')
  p.hidden = !t
  if (!t) return
  const vers = (LECTURES[etat.page] && etat.page) || etat.vers || deviner(t), lu = LECTURES[vers](t)
  p.replaceChildren(h('p', { textContent: lu ? lu.dit : 'Il manque le montant, par exemple 12,50.' }), etat.page ? '' : choix(LISTE.filter(([k]) => LECTURES[k] && (k === vers || LECTURES[k](t))), vers, (k) => { etat.vers = k; proposer(); $('saisie').focus() }, 'Ranger dans'))
}
function noter(vers, t) {
  const lu = LECTURES[vers](t)
  if (!lu) return
  $('saisie').value = ''
  etat.vers = ''
  agir(`Noté dans ${RUBRIQUES[vers][0]}`, lu.faire)
}
$('saisie').addEventListener('input', () => { $('dire').hidden = true; if (!$('saisie').value.trim()) etat.vers = ''; proposer() })
$('barre').addEventListener('submit', (e) => {
  e.preventDefault()
  const t = $('saisie').value.trim()
  if (!t) { $('saisie').focus(); return }
  noter(etat.page || etat.vers || deviner(t), t)
})
// Sur iPhone, le clavier passe par-dessus la page : la barre monte avec lui.
const vue = window.visualViewport
const suivreClavier = () => document.body.style.setProperty('--clavier', `${vue.scale > 1.01 ? 0 : Math.max(0, Math.round(innerHeight - vue.height - vue.offsetTop))}px`)
if (vue) for (const e of ['resize', 'scroll']) vue.addEventListener(e, suivreClavier)
function demarrer() {
  commence = true
  ajouterFixes(moi().finance)
  lireAdresse()
}
if (ESSAI) {
  donnees = completer((await garde.lire('donnees').catch(() => null)) ?? donneesExemples())
  emportes = [['Carte d’identité', 'carte.jpg', 1.2e6, 'image/jpeg'], ['Billets Lisbonne', 'billets.pdf', 4e5, 'application/pdf'], ['Assurance voyage', 'assurance.pdf', 8e5, 'application/pdf']].map(([nom, fichier, taille, type], i) => ({ id: String(i), nom, fichier, taille, type }))
  demarrer()
} else {
  navigator.serviceWorker?.register('hors-ligne.js').catch(() => {})
  navigator.storage?.persist?.().catch(() => {})
  const lues = await garde.lire('donnees').catch(() => null), code = await garde.lire('code').catch(() => null)
  donnees = completer(lues)
  envois = await garde.lire('envois').catch(() => null) ?? []
  emportes = await garde.lire('emportes').catch(() => null) ?? []
  if (code) await brancher(code)
  if (lues || code) { demarrer(); passer(); prendrePartage().catch(() => {}) } else seuil()
}
