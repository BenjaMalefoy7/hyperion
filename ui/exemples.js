import { decaler, enJour } from './agenda.js'

// Données fictives affichées quand la case « Exemples » est cochée. Elles ne sont jamais enregistrées.
const jour = 86400000
// Il y a un an, jour pour jour : une journée bien remplie pour la Pensine.
const ilYaUnAn = (heures, minutes = 0) => { const d = new Date(); return new Date(d.getFullYear() - 1, d.getMonth(), d.getDate(), heures, minutes).getTime() }
const e = (groupe, titre, detail, etat, texte, ...actions) => ({ groupe, titre, detail, etat, texte, actions })

const doc = (categorie, nom, mots, fichier, jours) => ({ categorie, nom, mots, fichier, date: Date.now() - jours * jour })

const media = (categorie, nom, mots, fichier, jours, favori = false) => ({ categorie, nom, mots, fichier, exemple: true, favori, date: Date.now() - jours * jour })

const JEUX = [
  { id: 'lol', nom: 'League of Legends', source: 'riot', produit: 'league_of_legends', statut: 'encours', avant: 640, comptes: [
    { nom: 'Compte principal', releves: [{ date: Date.now() - 9 * jour, palier: 'Or', division: 'II', points: 71 }, { date: Date.now() - jour, palier: 'Or', division: 'I', points: 18 }] },
    { nom: 'Compte secondaire', releves: [{ date: Date.now() - 20 * jour, palier: 'Argent', division: 'III', points: 40 }] },
  ] },
  { id: 'valorant', nom: 'Valorant', source: 'riot', produit: 'valorant', statut: 'encours', avant: 210 },
  { id: 'outer', nom: 'Outer Wilds', source: 'steam', appid: '1', minutes: 3480, favori: true, statut: 'encours', note: 'Explorer la Lune quantique' },
  { id: 'elden', nom: 'Elden Ring', source: 'steam', appid: '2', minutes: 4320, statut: 'encours', note: 'Leyndell, la capitale', objectifs: [{ texte: 'Battre Margit', fait: true }, { texte: 'Atteindre la capitale', fait: true }, { texte: 'Battre le dernier boss' }] },
  { id: 'rocket', nom: 'Rocket League', source: 'steam', appid: '3', minutes: 12600, statut: 'encours' },
  { id: 'celeste', nom: 'Celeste', source: 'steam', appid: '4', minutes: 4860, statut: 'fini' },
  { id: 'hades', nom: 'Hades', source: 'steam', appid: '6', minutes: 1500, dernier: Date.now() - 43 * jour, statut: 'encours' },
  { id: 'hollow', nom: 'Hollow Knight', source: 'steam', appid: '5', statut: 'afaire' },
  { id: 'disco', nom: 'Disco Elysium', statut: 'envie', prix: 10, lien: 'https://store.steampowered.com/' },
  { id: 'inde', nom: 'Petit jeu indé', source: 'autre', programme: 'C:\\Jeux\\petit-jeu.exe', statut: 'afaire' },
]
// Un an de parties fictives, toujours les mêmes d'une ouverture à l'autre.
// Deux voix qui se répondent, pour montrer les sous-titres : [voix, début, fin, texte], à l'heure du clip.
function ecritsExemples() {
  const phrases = (...l) => l.map(([voix, d, f, texte]) => { const mots = texte.split(' '), pas = (f - d) / mots.length; return { voix, mots: mots.map((m, i) => ({ m, d: d + i * pas, f: d + (i + 1) * pas })) } })
  return { clips: {
    'ex-chute': { de: 0, a: 3, phrases: phrases(['Micro', 0.2, 1.1, 'Regarde, je gère !'], ['Discord', 0.9, 1.8, 'T’es sûr de toi ?'], ['Micro', 1.9, 2.8, 'Non non non…']) },
    'ex-saut': { de: 1, a: 3, phrases: phrases(['Discord', 1.1, 1.9, 'Il va encore tomber'], ['Micro', 2, 2.8, 'Attends, regarde !']) },
    'ex-soleil': { de: 0, a: 3, phrases: [] },
    'ex-victoire': { de: 0, a: 4, phrases: phrases(['Micro', 0.3, 1.5, 'Dernière seconde…'], ['Discord', 1.6, 2.4, 'MAIS NON !'], ['Micro', 1.9, 3, 'ON L’A FAIT !']) },
  } }
}

export function partiesExemples() {
  const cles = ['riot:league_of_legends', 'riot:valorant', 'steam:3', 'steam:2', 'steam:1', 'riot:league_of_legends', 'steam:4']
  let graine = 7
  const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647
  const parties = []
  const minuit = new Date().setHours(0, 0, 0, 0)
  for (let j = 364; j >= 0; j--) {
    const d = new Date(minuit)
    d.setDate(d.getDate() - j)
    const weekend = [0, 6].includes(d.getDay())
    const seances = hasard() < (weekend ? 0.85 : 0.5) ? (weekend && hasard() < 0.6 ? 2 : 1) : 0
    for (let s = 0; s < seances; s++) {
      const debut = new Date(d).setHours(s ? 14 : weekend ? 21 : 20, Math.floor(hasard() * 60))
      const fin = debut + (35 + Math.floor(hasard() * 110)) * 60000
      const cle = cles[Math.floor(hasard() * (j < 40 ? 6 : 7))]
      if (fin < Date.now()) parties.push({ cle, debut, fin })
    }
  }
  parties.push({ cle: 'steam:4', debut: ilYaUnAn(20, 40), fin: ilYaUnAn(22, 50) })
  // Toujours une partie récente, pour que la semaine ne soit jamais vide.
  parties.push({ cle: 'steam:2', debut: Date.now() - 105 * 60000, fin: Date.now() - 30 * 60000 })
  return parties
}

// Un an d'écoutes fictives, un peu chaque jour, avec des goûts qui changent au fil des mois.
export function ecoutesExemples() {
  const titres = [['Clair de lune', 'Claude Debussy'], ['Gymnopédie n° 1', 'Erik Satie'], ['Le Cygne', 'Camille Saint-Saëns'], ['Danse macabre', 'Camille Saint-Saëns'], ['Boléro', 'Maurice Ravel'], ['L’Hiver', 'Antonio Vivaldi'], ['Dans l’antre du roi de la montagne', 'Edvard Grieg'], ['Gnossienne n° 1', 'Erik Satie']]
  return Array.from({ length: 365 }, (_, j) => j).flatMap((j) => (j % 5 === 3 ? [] : [0, 1, 2].map((n) => {
    const [titre, artiste] = titres[(Math.floor(j / 40) + n * n + (j % 3)) % titres.length]
    return { jour: decaler(enJour(new Date()), -j), titre, artiste, secondes: 240 + ((j * 97 + n * 311) % 1500), fois: 1 + ((j + n) % 4) }
  })))
}
function agendaExemples() {
  const j = enJour(new Date())
  return [
    { type: 'rappel', titre: 'Acheter un bouquet de fleurs', date: j, heure: '18:00' },
    { type: 'rappel', titre: 'Payer la facture d’électricité', date: decaler(j, 3), repete: 'mois', prevenir: 1 },
    { type: 'rappel', titre: 'Rendre le livre à Hugo' },
    { type: 'rappel', titre: 'Envoyer ma déclaration', date: decaler(j, 5), serment: true },
    { type: 'evenement', titre: 'Soirée chez Léa', date: decaler(j, 7), heure: '20:00' },
    { type: 'evenement', titre: 'Anniversaire de maman', date: decaler(j, 11), repete: 'an', prevenir: 7, naissance: Number(j.slice(0, 4)) - 57, cadeau: 'un châle vert' },
    { type: 'evenement', titre: 'Week-end à Lisbonne', date: decaler(j, 22), fin: decaler(j, 25), note: 'Billets rangés dans Documents', valise: [{ texte: '5 hauts', fait: true }, { texte: 'Papiers d’identité', fait: true }, { texte: 'Veste' }, { texte: 'Chargeur de téléphone' }] },
    ...[['Week-end à Rome', 80, 3], ['Vacances à Barcelone', 160, 8], ['Week-end à Londres', 290, 2], ['Voyage à Athènes', 520, 9], ['Week-end à Copenhague', 700, 3]].map(([titre, n, duree]) => ({ id: `ex-${titre}`, type: 'evenement', titre, date: decaler(j, -n), fin: decaler(j, duree - n) })),
    { type: 'evenement', titre: 'Raclette chez Hugo', date: enJour(new Date(ilYaUnAn(12))), heure: '19:00' },
    { type: 'rappel', titre: 'Rappeler le garage', date: decaler(j, -2) },
  ]
}
function financeExemples() {
  const j = enJour(new Date())
  const m = (jours, montant, texte, categorie) => ({ date: decaler(j, -jours), montant: Math.round(montant * 100), texte, categorie, pose: Date.now() - jours * jour })
  const semaines = Array.from({ length: 26 }, (_, i) => [m(i * 7 + 2, -(48 + (i * 13) % 37), 'Courses', 'Courses'), m(i * 7 + 4, -(14 + (i * 7) % 19), 'Resto', 'Sorties'), i % 2 ? m(i * 7 + 1, -52, 'Essence', 'Transport') : m(i * 7 + 3, -(9 + i % 11), 'Steam', 'Jeux'), m(i * 7 + 3, -3, 'Café', 'Sorties')]).flat()
  const mois = Array.from({ length: 6 }, (_, i) => [m(i * 30 + 20, -750, 'Loyer', 'Logement'), m(i * 30 + 12, -13.99, 'Streaming', 'Abonnements'), m(i * 30 + 25, 2100, 'Salaire'), m(i * 30 + 17, 24 + i * 6, 'Vinted')]).flat()
  return {
    solde: { montant: 164250, date: Date.now() - 10 * jour },
    mouvements: [...semaines, ...mois, m(0, -12.5, 'Sandwich et café', 'Sorties'), m(1, -34.9, 'Cadeau de Noël', 'Cadeaux'), m(2, 50, 'Cadeau de mamie'), m(4, 18.5, 'Remboursement Léa')],
    fixes: [['Loyer', -75000, 'Logement', 5], ['Streaming', -1399, 'Abonnements', 12], ['Internet', -4200, 'Abonnements', 28], ['Salaire', 210000, '', 1]].map(([texte, montant, categorie, n]) => {
      const d = new Date()
      return { texte, montant, categorie, jour: n, prochain: enJour(new Date(d.getFullYear(), d.getMonth() + (n > d.getDate() ? 0 : 1), n)) }
    }),
  }
}

// Des mails inventés, comme si la dernière vérification datait d'hier.
function mailsExemples(pro) {
  const heure = 3600000, t = Date.now()
  const dans = (n) => { const d = new Date(t + n * 24 * heure); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  const m = (id, compte, de, sujet, texte, heures, plus = {}) => ({ id: `ex-mail-${id}`, compte, de, adresse: `${id.replace(/-.*/, '')}@exemple.fr`, sujet, texte, date: t - heures * heure, ...plus })
  if (pro) return { comptes: ['outlook'], verifie: t - 20 * heure, avant: ['camille@exemple.fr'], recus: [
    m('camille', 'outlook', 'Camille', 'Devis à valider avant ce soir', 'Peux-tu relire le devis en pièce jointe et me donner ton accord avant 18 h ?', 2),
    m('karim', 'outlook', 'Karim', 'Commande bloquée dans SAP', 'La commande 4500012345 reste bloquée. Tu peux regarder ?', 5, { traiter: true }),
    m('sophie', 'outlook', 'Sophie', 'Compte rendu de la réunion', 'Trois décisions prises, une action pour toi avant le 5 janvier.', 50, { lu: true }),
    m('rh', 'outlook', 'Ressources humaines', 'Fermeture des bureaux', 'Les bureaux seront fermés du 25 décembre au 1er janvier.', 140, { lu: true }),
  ] }
  const pub = (id, de, sujets, plus) => sujets.map((s, i) => m(`${id}-${i}`, 'gmail', de, s, 'Si ce message ne s’affiche pas correctement, ouvre-le dans ton navigateur.', 9 + i * 70, { liste: true, desabo: 'https://www.example.com/', ...plus }))
  return { comptes: ['gmail', 'outlook'], verifie: t - 22 * heure, avant: ['lea@exemple.fr'], beuglantes: ['maman@exemple.fr'], recus: [
    m('maman', 'outlook', 'Maman', 'Tu n’as toujours pas répondu pour Noël', 'On mange à midi. Tu apportes le dessert, oui ou non ? Ta grand-mère demande aussi si tu as mis un manteau.', 1),
    m('lea', 'gmail', 'Léa', 'Le 31, tu viens ?', 'Salut ! On sera huit pour le réveillon. Tu viens ? Et tu pourrais t’occuper des boissons ?', 3, { niveau: 'important', action: 'Dire à Léa si tu viens le 31' }),
    m('relais', 'gmail', 'Point relais', 'Votre colis vous attend', 'Votre colis est disponible encore quatre jours. Pensez à prendre une pièce d’identité.', 6, { niveau: 'important', action: 'Aller chercher le colis', limite: dans(4) }),
    m('mairie', 'gmail', 'Mairie', 'Dossier incomplet', 'Il manque un justificatif de domicile. Sans réponse demain au plus tard, votre demande sera annulée.', 8, { niveau: 'urgent', action: 'Envoyer un justificatif de domicile', limite: dans(1), traiter: true }),
    m('commande', 'gmail', 'Librairie', 'Votre commande est partie', 'Vos deux livres sont en route. Livraison prévue cette semaine.', 10, { niveau: 'savoir' }),
    m('dentiste', 'outlook', 'Cabinet dentaire', 'Rendez-vous à confirmer', 'Merci de confirmer votre rendez-vous du 8 janvier à 9 h 30.', 14, { traiter: true }),
    m('assurance', 'gmail', 'Assurance habitation', 'Votre déclaration de sinistre', 'Nous revenons vers vous dès que l’expert a rendu son avis.', 190, { lu: true, relance: dans(0), attend: t - 170 * heure }),
    m('proprio', 'gmail', 'Agence du parc', 'Réparation du volet', 'Pouvez-vous nous envoyer une photo du volet ?', 90, { lu: true, relance: dans(5), attend: t - 80 * heure }),
    m('hugo', 'gmail', 'Hugo', 'Les photos du week-end', 'Voilà les photos de la rando, il y en a de très belles !', 60, { lu: true }),
    m('energie', 'outlook', 'Fournisseur d’électricité', 'Votre facture est disponible', 'Montant : 84,20 €, prélevé le 5 janvier.', 100, { lu: true }),
    ...pub('promo', 'Boutique en ligne', ['Dernières promos avant Noël', 'Plus que 48 heures', 'On vous a gardé un code', 'Vous nous manquez', 'Vente privée']),
    ...pub('voyage', 'Bons plans voyage', ['Partez en janvier', 'Vols à petit prix', 'Où aller cet hiver ?']),
    ...pub('meubles', 'Meubles et déco', ['Nouvelle collection', 'Le salon de vos rêves', 'Livraison offerte', 'Dernière chance']),
  ] }
}

// Trois semaines de lecture, le soir surtout, et un peu aujourd'hui.
function lecturesExemples() {
  const plan = ['petit-prince', 'etranger', 'etranger', '', 'etranger', 'etranger', 'etranger', 'dune', '', 'etranger', 'dune', 'dune', '', 'dune', 'etranger', 'etranger', 'dune', 'etranger', 'dune', 'dune', 'dune']
  const l = plan.flatMap((livre, i) => {
    if (!livre) return []
    const debut = new Date()
    debut.setDate(debut.getDate() - (plan.length - i))
    debut.setHours(21, (i * 13) % 50, 0, 0)
    const minutes = 18 + ((i * 29) % 55)
    return [{ cle: `ex-${livre}`, debut: +debut, fin: +debut + minutes * 60000 }, ...(i % 6 === 5 ? [{ cle: 'ex-dune', debut: +debut - 5 * 3600000, fin: +debut - 5 * 3600000 + 40 * 60000 }] : [])]
  })
  const minuit = new Date().setHours(0, 0, 0, 0), fin = Date.now() - 20 * 60000
  return fin - 25 * 60000 > minuit ? [...l, { cle: 'ex-dune', debut: fin - 25 * 60000, fin }] : l
}

// Trois mois d'envies, et deux achats dont la dépense est dans Finance.
function enviesExemples(finance) {
  const j = enJour(new Date()), e = (nom, prix, image, jours, plus = {}) => ({ id: `ex-envie-${image}`, nom, prix: prix * 100, image: `exemples/envies/${image}.svg`, lien: 'https://www.fnac.com/', ajoute: Date.now() - jours * jour, ...plus })
  const achat = (nom, prix, image, jours) => {
    finance.mouvements.push({ id: `ex-achat-${image}`, texte: nom, montant: -prix * 100, categorie: 'Achats', date: decaler(j, -jours), pose: Date.now() - jours * jour })
    return e(nom, prix, image, jours + 20, { achete: decaler(j, -jours), paye: prix * 100, depense: `ex-achat-${image}` })
  }
  return [e('Casque sans fil', 129, 'casque', 2, { favori: true, note: 'Attendre les soldes de janvier.' }), e('Fauteuil de lecture', 349, 'fauteuil', 9), e('Baskets vertes', 95, 'baskets', 16, { note: 'Taille 43.' }), achat('Lampe de chevet', 42, 'lampe', 6), achat('Cafetière', 59, 'cafetiere', 35)]
}

const site = (nom, lien, groupe, vues) => ({ nom, lien, groupe, vues })
export function donneesExemples() {
  const finance = financeExemples(), envies = enviesExemples(finance)
  return { espaces: {
    perso: {
      mails: mailsExemples(),
      lectures: lecturesExemples(),
      biblio: [
        { id: 'ex-dune', type: 'livre', titre: 'Dune', auteur: 'Frank Herbert', statut: 'encours', favori: true, possede: true, page: 312, pages: 712 },
        { type: 'livre', titre: 'La Horde du Contrevent', auteur: 'Alain Damasio', possede: true, pages: 700 },
        { id: 'ex-etranger', type: 'livre', titre: 'L’Étranger', auteur: 'Albert Camus', statut: 'fini', fini: Date.now() - 3 * jour, etoiles: 4, pages: 184, avis: 'Court et glaçant.' },
        { type: 'livre', titre: 'Le Nom du vent', auteur: 'Patrick Rothfuss', pages: 780 },
        { id: 'ex-petit-prince', type: 'livre', titre: 'Le Petit Prince', auteur: 'Antoine de Saint-Exupéry', statut: 'fini', fini: ilYaUnAn(12), possede: true, pages: 96, etoiles: 5 },
        { type: 'livre', titre: 'Le Seigneur des anneaux', auteur: 'J. R. R. Tolkien', possede: true, pages: 1200 },
        { type: 'livre', titre: 'Fondation', auteur: 'Isaac Asimov', statut: 'fini', possede: true, pages: 416 },
        { type: 'livre', titre: '1984', auteur: 'George Orwell', statut: 'fini', possede: true, pages: 438, etoiles: 5 },
        { type: 'film', titre: 'Le Voyage de Chihiro', auteur: 'Hayao Miyazaki', statut: 'fini', etoiles: 5, score: 1046, duels: 3 },
        { type: 'film', titre: 'Interstellar', auteur: 'Christopher Nolan', statut: 'fini', fini: Date.now() - 9 * jour, etoiles: 4, score: 1021, duels: 3 },
        { type: 'film', titre: 'Le Seigneur des anneaux', auteur: 'Peter Jackson', statut: 'fini', etoiles: 5, score: 1024, duels: 2 },
        { type: 'film', titre: 'Intouchables', auteur: 'Toledano et Nakache', statut: 'fini', etoiles: 4 },
        { type: 'film', titre: 'Blade Runner 2049', auteur: 'Denis Villeneuve' },
        { type: 'serie', titre: 'Arcane', auteur: '2021', statut: 'fini', fini: Date.now() - 24 * jour, etoiles: 5 },
        { type: 'serie', titre: 'Severance', auteur: '2022', statut: 'encours' },
        { type: 'serie', titre: 'The Expanse', auteur: '2015' },
      ],
      notes: [
        { id: 'ex-n1', sujet: 'IA', favori: true, lien: 'https://www.anthropic.com', texte: 'Donner un objectif, pas juste une question', date: Date.now() - jour },
        { id: 'ex-n2', sujet: 'Montage', texte: 'Couper juste avant l’action', date: Date.now() - 2 * jour },
        { id: 'ex-n3', sujet: 'IA', texte: 'Montrer un exemple de ce que je veux obtenir', date: Date.now() - 4 * jour },
        { id: 'ex-n4', sujet: 'IA', texte: 'Comment un modèle retient une longue conversation', creuser: true, date: Date.now() - 5 * jour },
        { id: 'ex-n5', sujet: 'Cuisine', texte: 'Saler l’eau des pâtes une fois qu’elle bout', date: Date.now() - 6 * jour },
        { id: 'ex-n6', sujet: '', texte: 'Une musique calme avant l’action rend la coupe plus forte', date: Date.now() - 3 * 36e5 },
        { id: 'ex-n7', sujet: 'Montage', texte: 'Poser la musique avant de couper les images', date: Date.now() - 6 * jour },
        { id: 'ex-n8', sujet: 'Montage', texte: 'Un titre reste deux secondes à l’écran', date: Date.now() - 21 * jour },
        { id: 'ex-n9', sujet: 'IA', texte: 'Demander un plan avant un long travail', date: Date.now() - 30 * jour },
        { id: 'ex-n10', sujet: 'Cuisine', texte: 'Laisser reposer la pâte à crêpes une heure', date: ilYaUnAn(16, 20) },
      ],
      fils: ['ex-n1~ex-n9', 'ex-n2~ex-n7', 'ex-n3~ex-n4'],
      documents: [
        doc('Commandes', 'Commande de pièces, carte graphique', 'pc, composants, livraison, janvier', 'confirmation-commande.eml', 0),
        { ...doc('Factures', 'Électricité, décembre', 'edf, prélèvement', 'facture.pdf', 1), exemple: true },
        { ...doc('Voyages', 'Billets pour Lisbonne', 'avion, aller, retour', 'billets.pdf', 5), id: 'ex-billets', liens: ['ex-hotel'] },
        { ...doc('Voyages', 'Hôtel à Lisbonne', 'réservation, trois nuits', 'hotel.pdf', 6), id: 'ex-hotel', liens: ['ex-billets'] },
        doc('Commandes', 'Plaquettes de frein', 'voiture, pièces, garage', 'commande-4821.pdf', 8),
        doc('Factures', 'Internet, décembre', 'box, abonnement', 'facture-internet.pdf', 11),
        doc('Divers', 'Recette de la bûche', 'cuisine, dessert, noël, mamie', 'buche.jpg', 14),
        { ...doc('Divers', 'Vue du jardin', 'terrasse, idées', 'vacances.jpg', 40), exemple: true },
        doc('Garanties', 'Écran 27 pouces', 'pc, bureau, juin, 2028', 'ticket-ecran.jpg', 190),
        doc('Logement', 'Assurance habitation', 'attestation', 'attestation.pdf', 250),
        doc('Logement', 'Bail', 'appartement, préavis', 'bail-signe.pdf', 290),
      ],
      clips: [
        { ...media('Rocket League', 'Victoire au dernier tir', 'but, dernière seconde', 'victoire.mp4', 1, true), id: 'ex-victoire' },
        { ...media('Celeste', 'Saut impossible', 'réussi, precision', 'saut.mp4', 2), id: 'ex-saut' },
        { ...media('Elden Ring', 'Chute mémorable', 'raté, marrant', 'chute.mp4', 3), id: 'ex-chute' },
        media('Outer Wilds', 'Coucher de soleil', 'beau, calme', 'soleil.mp4', 4),
        // Pris pendant la dernière partie : ils attendent d'être triés.
        ...[['Margit au premier essai', 'victoire.mp4', 95], ['Encore une chute', 'chute.mp4', 70], ['Le saut de trop', 'saut.mp4', 42]].map(([nom, fichier, minutes]) => ({ ...media('Elden Ring', nom, '', fichier, 0), date: Date.now() - minutes * 60000, trier: true })),
      ],
      medias: [
        media('Vidéos', 'Edit CR7', 'cr7, foot, édit', 'victoire.mp4', 0, true),
        media('Images', 'Moi le lundi matin', 'mème, marrant, travail', 'lundi.jpg', 1, true),
        media('Vidéos', 'La chute du siècle', 'marrant, raté', 'chute.mp4', 2),
        media('Sons', 'Carillon', 'transition, court', 'carillon.mp3', 3),
        media('Images', 'Le plan était parfait', 'mème, raté, marrant', 'plan.jpg', 5),
        { ...media('Sons', 'Montée de suspense', 'tension, montage', 'suspense.mp3', 6), id: 'ex-suspense' },
        media('Images', 'Je pars en vacances', 'mème, vacances, travail', 'vacances.jpg', 8),
        { ...media('Vidéos', 'Fond coucher de soleil', '', 'soleil.mp4', 12), id: 'ex-soleil', cree: ilYaUnAn(17, 5) },
      ],
      jeux: JEUX.map((j) => ({ ...j, image: `exemples/jeux/${j.id}.svg` })),
      montages: [
        { nom: 'Mes ratés de la semaine', date: Date.now(), bouts: [{ clip: 'ex-chute', debut: 0, fin: 3 }, { clip: 'ex-saut', debut: 1, fin: 3 }, { clip: 'ex-victoire', debut: 0, fin: 4 }], dessus: [{ clip: 'ex-soleil', piste: 1, a: 2, debut: 0, fin: 3 }], sons: [{ clip: 'ex-suspense', piste: 0, a: 0.5, debut: 0, fin: 3 }], sousTitres: ecritsExemples() },
        { nom: 'Best of Rocket League', date: Date.now() - 6 * jour, vertical: false, bouts: [{ clip: 'ex-victoire', debut: 1, fin: 4 }] },
      ],
      agenda: agendaExemples(),
      finance,
      envies,
      web: [site('YouTube', 'youtube.com', '', 42), site('Wikipédia', 'fr.wikipedia.org', '', 18), site('Météo', 'meteofrance.com', '', 12), site('League of Graphs', 'leagueofgraphs.com', 'Jeux', 20), site('SteamDB', 'steamdb.info', 'Jeux', 6), site('Archive of Our Own', 'archiveofourown.org', 'Lecture', 25), site('Babelio', 'babelio.com', 'Lecture', 9), site('SPF Finances', 'finances.belgium.be/fr', 'Papiers', 5), site('Doccle', 'doccle.be', 'Papiers', 11)],
    },
    pro: {
      mails: mailsExemples(true),
      web: [site('Traduction', 'deepl.com', '', 14), site('Aide SAP', 'help.sap.com', '', 8), site('Aide Excel', 'support.microsoft.com/fr-fr/excel', '', 5)],
      biblio: [
        { type: 'livre', titre: 'Système 1, système 2', auteur: 'Daniel Kahneman', statut: 'encours', possede: true, page: 140, pages: 560 },
        { type: 'livre', titre: 'L’Art de la guerre', auteur: 'Sun Tzu', statut: 'fini', etoiles: 4 },
      ],
      notes: [
        { sujet: 'SAP', texte: 'VA03 affiche une commande client sans la modifier', date: Date.now() - jour },
        { sujet: 'SAP', texte: 'ME23N affiche une commande d’achat', date: Date.now() - 3 * jour },
        { sujet: 'Excel', texte: 'RECHERCHEX remplace RECHERCHEV et cherche dans les deux sens', date: Date.now() - 5 * jour },
      ],
      documents: [
        doc('À relire', 'Devis, version 2', 'camille, urgent', 'devis-v2.pdf', 0),
        doc('À relire', 'Présentation de janvier', 'réunion, équipe, conclusion', 'presentation.pptx', 1),
        doc('À relire', 'Suivi des commandes', 'sap, livraison', 'suivi.xlsx', 2),
        doc('Procédures', 'Créer une commande dans SAP', 'va01, sap', 'procedure-va01.docx', 70),
        doc('Contrats', 'Contrat fournisseur', 'renouvellement, mai', 'contrat.pdf', 220),
      ],
      taches: [
        { texte: 'Valider le devis de Camille', urgent: true },
        { texte: 'Débloquer la commande 4500012345 avec Karim' },
        { texte: 'Préparer la présentation de janvier' },
        { texte: 'Poser mes congés de février' },
        { texte: 'Envoyer le compte rendu à Sophie', fait: Date.now() - jour },
      ],
      carnet: [
        { titre: 'Numéros utiles', texte: 'Support informatique : poste 4210\nAccueil : poste 1000', memo: true, date: Date.now() - 20 * jour },
        { titre: 'Réunion d’équipe', texte: 'Trois décisions :\n- la procédure de commande change en janvier\n- point SAP tous les lundis\n- Camille reprend le dossier fournisseur', date: Date.now() - jour },
        { titre: '', texte: 'Idée : un modèle Excel pour le suivi des livraisons', date: Date.now() - 4 * jour },
      ],
    },
  } }
}

export const RUBRIQUES_EXEMPLES = {
  perso: {
    twitter: {
      titre: '6 min pour aujourd’hui', phrase: 'Cinq sujets résumés, puis c’est fini jusqu’à demain.', ouvrir: 'Lire les cinq sujets',
      elements: [
        e('Aujourd’hui', 'Un gros patch pour Elden Ring', 'Jeux', '1 min', 'Équilibrage des armes lourdes et plusieurs bugs corrigés.', 'Voir la source'),
        e('Aujourd’hui', 'Une conférence IA annoncée', 'IA', '1 min', 'Elle aura lieu en février, avec une diffusion gratuite en ligne.', 'Voir la source'),
        e('Aujourd’hui', 'Victoire 2 à 1', 'Sport', '1 min', 'But décisif dans les arrêts de jeu.', 'Voir la source'),
        e('Aujourd’hui', 'Aurores boréales en Bretagne', 'Photos', '1 min', 'De belles images prises dans la nuit de mardi.', 'Voir la source'),
        e('Aujourd’hui', 'Une BD sur le café du matin', 'Humour', '1 min', 'Quatre cases, très juste.', 'Voir la source'),
        e('Mon temps', 'Cette semaine', '5 min par jour en moyenne', '35 min', 'La semaine dernière : 2 h 10.', 'Changer ma limite'),
        e('Mon temps', 'Ouvertures évitées', 'Grâce à la pause de 10 secondes', '11', 'Tu as renoncé 11 fois sur 18 cette semaine.', 'Changer la pause'),
      ],
    },
  },
  pro: {},
}
