// Côté Pro : une liste de choses à faire, et des notes libres dont certaines épinglées en mémo.
import { basDePage, bouton, boutonSupprimer, h, presse } from './dom.js'
import { plume } from './objets.js'

const objets = (x) => (Array.isArray(x) ? x.filter((e) => e && typeof e === 'object') : [])
const texte = (v) => (typeof v === 'string' ? v : '')
const id = () => globalThis.crypto.randomUUID()
const nombre = (v) => (Number.isFinite(v) && v > 0 ? v : 0)
export const nettoyerTaches = (l) => objets(l).map((t) => ({ ...t, id: texte(t.id) || id(), texte: texte(t.texte), urgent: !!t.urgent, fait: nombre(t.fait) })).filter((t) => t.texte)
export const nettoyerCarnet = (l) => objets(l).map((n) => ({ ...n, id: texte(n.id) || id(), titre: texte(n.titre), texte: texte(n.texte), memo: !!n.memo, date: nombre(n.date) }))

export function creerCarnet({ $, etat, ici, sauver, sauverBientot, sauverEtDire, dire, afficher, navigation, sansAccent, rappeler }) {
  const taches = () => (ici().taches ??= [])
  const carnet = () => (ici().carnet ??= [])
  const correspond = (t) => !etat.q.trim() || sansAccent(t).includes(sansAccent(etat.q.trim()))
  const vide = (t) => h('li', { className: 'vide', textContent: etat.q.trim() ? 'Rien ne correspond.' : t })
  const changerDeVue = (k) => { Object.assign(etat, { filtre: k, ouvert: null }); dire(''); afficher() }
  const enlever = (liste, x, nom) => {
    const i = liste.indexOf(x)
    liste.splice(i, 1)
    etat.ouvert = null
    sauverEtDire(`« ${nom} » supprimé.`, () => liste.splice(i, 0, x))
    afficher()
  }
  const finir = (t) => {
    const avant = t.fait
    t.fait = avant ? 0 : Date.now()
    sauverEtDire(avant ? 'Remis dans la liste.' : 'C’est fait.', () => { t.fait = avant }, !avant && 'cachet')
    afficher()
  }
  const presser = (t) => { t.urgent = !t.urgent; sauver(); afficher() }
  const epingler = (n) => { n.memo = !n.memo; sauver(); afficher() }
  function menuTache(id) {
    const t = taches().find((x) => x.id === id)
    return t && { titre: t.texte, actions: [{ nom: 'C’est fait', coche: !!t.fait, faire: () => finir(t) }, !t.fait && { nom: 'En premier', coche: t.urgent, faire: () => presser(t) }, '-', { nom: 'Supprimer', danger: true, faire: () => enlever(taches(), t, t.texte) }] }
  }
  function menuNote(id) {
    const n = carnet().find((x) => x.id === id)
    return n && { titre: titreDe(n), actions: [{ nom: 'Mémo, en haut de la liste', coche: n.memo, faire: () => epingler(n) }, '-', { nom: 'Supprimer', danger: true, faire: () => enlever(carnet(), n, titreDe(n)) }] }
  }
  const MODELES = {
    'Compte rendu de réunion': 'Présents :\n\nSujets abordés :\n- \n\nDécisions :\n- \n\nÀ faire :\n- ',
    'Préparer une réunion': 'Objectif :\n\nPoints à aborder :\n- \n\nQuestions à poser :\n- ',
    'Suivi d’un problème': 'Problème :\n\nDepuis quand :\n\nDéjà essayé :\n- \n\nProchaine étape :\n- ',
    'Point avec un fournisseur': 'Fournisseur :\n\nCommandes concernées :\n- \n\nEngagements pris :\n- \n\nÀ relancer le :\n',
  }
  // « Rappeler Paul demain 14h » : la chose est notée, et le rappel est posé.
  function ajouter(saisie) {
    const x = { id: id(), texte: saisie.trim().slice(0, 300), urgent: false, fait: 0 }, ou = taches()
    ou.push(x)
    const r = rappeler(x.texte)
    if (r) sauverEtDire(`Ajouté. Je te le rappelle : ${r.quand}.`, () => { ou.splice(ou.indexOf(x), 1); r.annuler() }, 'plume')
    else sauverEtDire('', null, 'plume')
  }
  const titreDe = (n) => n.titre.trim() || n.texte.trim().split('\n')[0].slice(0, 80) || 'Nouvelle note'

  // Sur le panneau, le début du texte sous le titre, sans le répéter.
  const extrait = (n) => { const t = n.texte.trim(); return (n.titre.trim() ? t : t.split('\n').slice(1).join('\n').trim() || t.split('\n')[0].slice(80)).slice(0, 220) }

  const lundi = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime() }
  // Une page de journal sur la semaine en cours, écrite à partir des tâches, des notes et des documents. Rien n'est envoyé ni inventé.
  function gazette() {
    const debut = lundi(), jourDe = (t) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'long' })
    const faites = taches().filter((t) => t.fait >= debut).sort((a, b) => a.fait - b.fait), reste = taches().filter((t) => !t.fait).sort((a, b) => b.urgent - a.urgent)
    const notes = carnet().filter((n) => n.date >= debut && titreDe(n) !== 'Nouvelle note'), docs = (ici().documents ?? []).filter((d) => !d.supprime && d.date >= debut), appris = (ici().notes ?? []).filter((n) => n.date >= debut)
    const n = faites.length
    const une = n ? [n > 1 ? `${n} affaires réglées` : 'Une affaire réglée', reste.length ? `Et ${reste.length > 1 ? `${reste.length} dossiers restent ouverts` : 'un seul dossier reste ouvert'}.` : 'Le bureau est vide, un fait rarissime.'] : ['Semaine calme', 'Aucune affaire réglée pour l’instant. La rédaction garde espoir.']
    const article = (titre, l) => l.length > 0 && h('section', {}, h('h2', { textContent: titre }), h('ul', {}, ...l.slice(0, 8).map((t) => h('li', { textContent: t })), l.length > 8 && h('li', { textContent: `Et ${l.length - 8} de plus.` })))
    return h('article', { className: 'liste gazette' }, h('header', {}, h('b', { textContent: 'La Gazette du vendredi' }), h('span', { textContent: `Semaine du ${new Date(debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` })),
      h('h1', { textContent: une[0] }), h('p', { textContent: une[1] }),
      h('div', { className: 'colonnes' }, article('Affaires classées', faites.map((t) => `${t.texte}, ${jourDe(t.fait)}`)), article('À la une lundi', reste.map((t) => t.texte)), article('Le carnet', notes.map(titreDe)), article('Reçu à la rédaction', docs.map((d) => d.nom)), article('Le savez-vous ?', appris.map((x) => x.texte))))
  }

  // Un bâton de craie par chose faite cette semaine, par paquets de cinq.
  function batons() {
    const n = taches().filter((t) => t.fait >= lundi()).length, reste = taches().filter((t) => !t.fait).length
    return h('aside', { className: 'scene craie' }, h('h2', { textContent: 'Cette semaine' }), h('div', { className: 'batons', ariaHidden: 'true' }, ...Array.from({ length: Math.ceil(Math.min(n, 40) / 5) }, (_, k) => h('i', { className: `b${Math.min(5, n - k * 5)}` }))),
      h('p', {}, h('strong', { textContent: String(n) }), n > 1 ? ' choses faites' : ' chose faite'), h('p', { className: 'aide', textContent: reste ? `Encore ${reste} au tableau.` : 'Le tableau est vide.' }), h('span', { className: 'craies', ariaHidden: 'true' }, h('i'), h('i'), h('i')))
  }
  function pageTaches() {
    if (!['afaire', 'faites', 'gazette'].includes(etat.filtre)) etat.filtre = 'afaire'
    navigation('À faire', [['afaire', 'À faire'], ['faites', 'Faites'], ['gazette', 'La Gazette']], etat.filtre, changerDeVue)
    if (etat.filtre === 'gazette' && !etat.q.trim()) return $('detail').replaceChildren(gazette())
    const vues = taches().filter((t) => !!t.fait === (etat.filtre === 'faites') && correspond(t.texte))
    if (etat.filtre === 'faites') vues.sort((a, b) => b.fait - a.fait)
    else vues.sort((a, b) => b.urgent - a.urgent)
    const champ = h('input', { className: 'champ', id: 'nouveau', required: true, maxLength: 300, placeholder: 'Une chose à faire', ariaLabel: 'Une chose à faire' })
    $('detail').replaceChildren(
      etat.filtre === 'afaire' ? h('form', { className: 'ajout', onsubmit: (e) => {
        e.preventDefault()
        if (!champ.value.trim()) return
        ajouter(champ.value)
        afficher()
        $('nouveau').focus()
      } }, champ, h('button', { className: 'b p', textContent: 'Ajouter' })) : '',
      batons(),
      h('ul', { className: 'liste ardoise' }, ...(vues.length ? vues.map((t) => h('li', { 'data-menu': t.id, className: t.fait ? 'fait' : t.urgent ? 'urgent' : '' }, h('div', { className: 'avecCoche' },
        h('button', { type: 'button', className: 'coche', ariaLabel: t.fait ? `Remettre ${t.texte}` : `C’est fait : ${t.texte}`, ...presse(!!t.fait), onclick: () => finir(t) }),
        h('input', { className: 'champ tache', value: t.texte, ariaLabel: 'Texte', maxLength: 300, oninput: (e) => { if (e.target.value.trim()) { t.texte = e.target.value; sauverBientot() } }, onchange: (e) => { e.target.value = t.texte } }),
        !t.fait && h('button', { type: 'button', className: 'lien', textContent: t.urgent ? '★ En premier' : '☆ En premier', ...presse(t.urgent), onclick: () => presser(t) }),
        boutonSupprimer('Supprimer', () => enlever(taches(), t, t.texte), { ariaLabel: `Supprimer ${t.texte}` })))) : [vide(etat.filtre === 'afaire' ? 'Rien à faire. Profites-en.' : 'Rien de terminé pour l’instant.')])))
  }

  function pageNotes() {
    if (!['tous', 'memos'].includes(etat.filtre)) etat.filtre = 'tous'
    navigation('Notes', [['tous', 'Notes'], ['memos', 'Mémos']], etat.filtre, changerDeVue)
    const vues = carnet().filter((n) => (etat.filtre === 'tous' || n.memo) && correspond(`${n.titre} ${n.texte}`)).sort((a, b) => b.memo - a.memo || b.date - a.date)
    const ouvrir = (n) => {
      etat.ouvert = n
      dire('')
      afficher()
    }
    const creer = (modele = '') => {
      const n = { id: id(), titre: modele && `${modele}, ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`, texte: MODELES[modele] ?? '', memo: etat.filtre === 'memos', date: Date.now() }
      carnet().unshift(n)
      if (modele) sauver()
      ouvrir(n.id)
      document.querySelector('.fiche textarea').focus()
    }
    // La ligne où se trouve le curseur devient une chose à faire.
    const enTache = () => {
      const t = document.querySelector('.fiche textarea')
      const debut = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1
      const texte = t.value.slice(debut).split('\n')[0].replace(/^\s*[-*•]\s*/, '').trim().slice(0, 300)
      if (!texte) return dire('Place le curseur sur la ligne à transformer.')
      const x = { id: id(), texte, urgent: false, fait: 0 }
      taches().push(x)
      sauverEtDire(`« ${texte} » ajouté à À faire.`, () => taches().splice(taches().indexOf(x), 1), 'plume')
      t.focus()
    }
    $('detail').replaceChildren(
      h('div', { className: 'rang ajout' }, bouton(etat.filtre === 'memos' ? 'Nouveau mémo' : 'Nouvelle note', () => creer(), { className: 'b p' }),
        h('select', { className: 'champ', ariaLabel: 'Partir d’un modèle', onchange: (e) => creer(e.target.value) }, h('option', { value: '', textContent: 'Partir d’un modèle' }), ...Object.keys(MODELES).map((m) => h('option', { value: m, textContent: m }))), h('span', { className: 'aide', textContent: 'Un mémo reste en haut de la liste.' })),
      etat.ouvert ? '' : h('aside', { className: 'scene papier vierge' }, plume(), h('p', { textContent: vues.length ? 'Décroche une annonce pour la lire ou la compléter.' : 'Le panneau attend sa première note.' })),
      h('ul', { className: 'liste annonces' }, ...(vues.length ? vues.map((n) => {
        const ligne = h('button', { type: 'button', className: 'ligne', 'data-id': n.id, ariaExpanded: String(etat.ouvert === n.id), onclick: () => { ouvrir(etat.ouvert === n.id ? null : n.id); document.querySelector(`[data-id="${n.id}"]`)?.focus() } },
          h('b', { textContent: titreDe(n) }), h('span', { textContent: extrait(n) }), h('em', { textContent: n.memo ? 'Mémo' : new Date(n.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) }))
        const ecrire = (cle) => (e) => { n[cle] = e.target.value; n.date = Date.now(); ligne.firstChild.textContent = titreDe(n); sauverBientot() }
        return h('li', { className: n.memo ? 'memo' : '' }, ligne, etat.ouvert === n.id && h('div', { className: 'fiche' },
          h('input', { className: 'champ', value: n.titre, placeholder: 'Titre, si tu veux', ariaLabel: 'Titre', maxLength: 200, oninput: ecrire('titre') }),
          h('textarea', { className: 'champ', value: n.texte, placeholder: 'Écris ici', ariaLabel: 'Note', rows: 9, maxLength: 50000, oninput: ecrire('texte') }),
          h('div', { className: 'rang' }, bouton(n.memo ? 'C’est un mémo' : 'En faire un mémo', () => epingler(n), presse(n.memo)), bouton('Mettre cette ligne dans À faire', enTache)),
          basDePage('Supprimer', () => enlever(carnet(), n, titreDe(n)))))
      }) : [vide('Rien ici pour l’instant.')])))
  }

  return {
    pageTaches, pageNotes, menuTache, menuNote, ajouter,
    poser(t) {
      const x = { id: id(), texte: t.slice(0, 300), urgent: false, fait: 0 }
      taches().push(x)
      sauverEtDire('Ajouté dans À faire.', () => taches().splice(taches().indexOf(x), 1), 'plume')
    },
    accueilTaches(aller) {
      const reste = taches().filter((t) => !t.fait).sort((a, b) => b.urgent - a.urgent)
      const [t] = reste
      const journal = new Date().getDay() === 5 && bouton('Lire la Gazette', () => aller('taches', { filtre: 'gazette' }))
      if (!t) return { titre: 'Rien à faire', phrase: 'Ajoute ce qui t’attend, coche quand c’est fait.', actions: [bouton('Ajouter', () => { aller('taches'); $('nouveau').focus() }, { className: 'b p' }), journal].filter(Boolean) }
      return { titre: t.texte, phrase: reste.length > 1 ? `Puis ${reste[1].texte.toLowerCase() === reste[1].texte ? reste[1].texte : `« ${reste[1].texte} »`}. ${reste.length} choses en tout.` : 'C’est la dernière chose de ta liste.', actions: [bouton('C’est fait', () => {
        t.fait = Date.now()
        sauverEtDire('C’est fait.', () => { t.fait = 0 }, 'cachet')
        afficher()
      }, { className: 'b p' }), bouton('Voir la liste', () => aller('taches')), journal].filter(Boolean) }
    },
    accueilNotes(aller) {
      const [n] = [...carnet()].sort((a, b) => b.memo - a.memo || b.date - a.date)
      return n ? { titre: titreDe(n), phrase: `${n.memo ? 'Mémo épinglé' : 'Ta dernière note'}. ${carnet().length} en tout.`, actions: [bouton('Ouvrir les notes', () => aller('carnet'), { className: 'b p' })] }
        : { titre: 'Une page blanche', phrase: 'Notes de réunion, mémos, idées : tout se retrouve par la recherche.', actions: [bouton('Ouvrir les notes', () => aller('carnet'), { className: 'b p' })] }
    },
    resultats: (q) => {
      const oui = (t) => sansAccent(t).includes(sansAccent(q.trim()))
      return [
        ...taches().filter((t) => oui(t.texte)).map((t) => [t.texte, t.fait ? 'Fait' : '', 'À faire', 'taches', { filtre: t.fait ? 'faites' : 'afaire' }]),
        ...carnet().filter((n) => oui(`${n.titre} ${n.texte}`)).map((n) => [titreDe(n), '', 'Notes', 'carnet', { filtre: 'tous', ouvert: n.id }]),
      ]
    },
  }
}
