// Dessins de l'appli. Uniquement des constantes : aucune saisie ne passe par ici.
export const svg = (code) => {
  const t = document.createElement('template')
  t.innerHTML = code
  return t.content.firstElementChild
}

const TRACES = {
  mails: 'M20 50h200v120H20zM20 50l100 72 100-72',
  hibou: 'M70 40c12 10 26 14 50 14s38-4 50-14v70c0 40-20 66-50 66s-50-26-50-66zM98 82a14 14 0 1 0 .1 0M142 82a14 14 0 1 0 .1 0M112 112l8 14 8-14M84 134c10 10 20 10 24 0M132 134c4 10 14 10 24 0M60 184h120',
  clips: 'M76 10h88a10 10 0 0 1 10 10v160a10 10 0 0 1-10 10H76a10 10 0 0 1-10-10V20a10 10 0 0 1 10-10zM100 70l46 30-46 30z',
  medias: 'M30 40h130v98H30zM30 116l36-34 30 28 22-18 42 36M130 62v.1M178 66h32v98H80v-26',
  son: 'M40 100v1M64 78v44M88 52v96M112 74v52M136 36v128M160 68v64M184 84v32M208 98v4',
  musique: 'M92 150V48l92-20v100M92 78l92-20M92 150a22 17 0 1 0-44 0 22 17 0 1 0 44 0M184 128a22 17 0 1 0-44 0 22 17 0 1 0 44 0',
  envies: 'M66 184V84a54 62 0 0 1 108 0v100zM84 184V88a36 44 0 0 1 72 0v96M48 184h144M120 4v18M106 12h28M100 150l40-46M122 156l18-20',
  web: 'M36 180V92a84 74 0 0 1 168 0v88M66 180V98a54 48 0 0 1 108 0v82M24 180h192M120 178c-30 0-34-26-20-42 2 10 8 12 12 8-6-18 4-30 14-36-2 14 22 24 20 46-1 16-12 24-26 24',
  jeux: 'M66 60h108c34 0 50 44 50 76 0 34-30 36-46 10l-10-16H72l-10 16c-16 26-46 24-46-10 0-32 16-76 50-76zM70 80v32M54 96h32M160 84v.1M180 100v.1M160 116v.1',
  biblio: 'M50 30h34v140H50zM84 50h26v120H84zM120 56l30-9 34 115-30 9zM50 54h34M84 146h26',
  notes: 'M120 56c-26-20-62-22-96-14v116c34-8 70-6 96 14 26-20 62-22 96-14V42c-34-8-70-6-96 14zM120 56v116',
  twitter: 'M70 20h100M70 180h100M80 20c0 50 34 56 34 80s-34 30-34 80M160 20c0 50-34 56-34 80s34 30 34 80M94 60h52M88 164h64',
  agenda: 'M40 44h160v136H40zM40 84h160M80 28v32M160 28v32M76 112h16M112 112h16M148 112h16M76 146h16M112 146h16',
  gateau: 'M40 176h160v-56H40zM40 140c20 16 34-10 54 0s34 14 54 0 32 8 52 0M120 120V82M120 58c10 12 8 22 0 24-8-2-10-12 0-24M76 120V92M164 120V92',
  telephone: 'M76 14h88a10 10 0 0 1 10 10v152a10 10 0 0 1-10 10H76a10 10 0 0 1-10-10V24a10 10 0 0 1 10-10zM106 30h28M120 164v.1',
  fichiers: 'M30 84h180v92H30zM30 84c0-34 12-50 40-50h100c28 0 40 16 40 50M104 84v26h32V84M62 84v92M178 84v92',
  valise: 'M34 70h172v106H34zM88 70V44h64v26M74 70v106M166 70v106',
  fete: 'M120 26l24 54 58 6-44 40 13 58-51-30-51 30 13-58-44-40 58-6z',
  finance: 'M36 62h168v104H36zM36 90h168M60 138h40M150 138h30',
  taches: 'M48 52l12 12 22-26M106 54h92M48 104l12 12 22-26M106 106h92M50 146h28v28H50zM106 160h92',
  carnet: 'M60 24h110v152H60zM60 24v152M82 24v152M44 52h32M44 100h32M44 148h32M104 62h44M104 90h44M104 118h28',
  cle: 'M78 58a42 42 0 1 0 .1 0M120 100h96M180 100v30M206 100v22M78 88a12 12 0 1 0 .1 0',
  pensine: 'M28 96h184c-4 44-40 68-92 68s-88-24-92-68zM92 164l-12 22h80l-12-22M56 118c20-10 40 10 64 0s44-10 64 0M104 74c-22-14 10-24-4-44M140 74c22-16-8-28 8-50',
  bulles: 'M84 96a40 40 0 1 0 .1 0M164 36a26 26 0 1 0 .1 0M176 116a18 18 0 1 0 .1 0M62 122a16 16 0 0 1 14-10',
  arrivee: 'M120 20v104M78 86l42 42 42-42M40 134v40h160v-40',
  ecran: 'M28 36h184v112H28zM120 148v28M80 176h80M52 92h26l14-26 22 52 16-26h56',
  dossier: 'M28 48h66l18 22h100v104H28zM28 92h184',
  copie: 'M44 30h112v104H44zM156 64h40v106H84v-36M76 30v34h48V30',
  parole: 'M34 34h172v106h-88l-42 36v-36H34zM84 86v1M120 86v1M156 86v1',
  documents: 'M64 14h76l38 38v134H64zM140 14v38h38M88 90h64M88 114h64M88 138h40',
}

export const dessin = (nom) =>
  svg(`<svg class="dessin" aria-hidden="true" viewBox="0 0 240 200"><path pathLength="1" d="${TRACES[nom]}"></path></svg>`)

export const queue = () =>
  svg('<svg class="queue" aria-hidden="true" viewBox="0 0 70 46"><path d="M0 40C30 40 40 2 70 0V46C44 46 30 46 0 40z" fill="#c9d3cf"></path></svg>')

const COU = '<path d="M-72 -1.5C-48 -1.5 -32 -10 -13 -13V14C-32 12 -48 1.5 -72 1.5z" fill="#d3dbd8"></path><path d="M-52 2C-36 5 -24 6 -13 6V14C-30 12 -42 4 -52 2z" fill="#8fa39b"></path>'
const CRANE = '<path class="langue" d="M74 -1h22l12-7M96 -1l12 7" fill="none" stroke="#5fd0a0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path><path d="M-14 -13C6 -20 14 -25 30 -24 52 -22 70 -12 78 -2 70 10 52 21 30 23 14 24 6 18 -14 14z" fill="#d3dbd8"></path><path d="M-14 14C6 18 14 24 30 23 52 21 70 10 78 -2 58 8 30 12 -14 6z" fill="#8fa39b"></path><path d="M36 -12q9-7 18 1-9 6-18-1z" fill="#0a2a1f"></path><path d="M45 -15v8" stroke="#5fd0a0" stroke-width="3"></path>'
export const tete = () => svg(`<svg class="tete" aria-hidden="true" viewBox="-74 -28 184 56">${COU}${CRANE}</svg>`)

// Le petit serpent, lisible à quelques pixels : un corps qui ondule jusqu'à une queue fine, une tête à peine plus large que le cou.
const PETITE_TETE = '<path class="langue" fill="none" stroke="#5fd0a0" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M23 2h8l5-3.5M31 2l5 3.5"></path><path fill="#d3dbd8" d="M-2-6C3-10 9-11 14-8 20-6 25-2 25 1 25 4 20 7 14 8 8 10 2 9-2 6z"></path><path fill="#8fa39b" d="M-2 6C2 9 8 10 14 8 20 7 25 4 25 1.5 18 4 8 5-2 2z"></path><path fill="#0a2a1f" d="M11-5.5q4-2.5 7 1-4 2-7-1z"></path><path stroke="#0a2a1f" stroke-width=".9" stroke-linecap="round" fill="none" d="M24.5 2C20 4 15 4.5 11 3.5"></path>'
export const petiteTete = () => svg(`<svg class="tete" aria-hidden="true" viewBox="-4 -12 44 24">${PETITE_TETE}</svg>`)
export const petitCorps = () => svg('<svg class="corps" aria-hidden="true" viewBox="0 0 300 16" preserveAspectRatio="none"><path fill="#d3dbd8" d="M299.1 4.6L297.3 5.1L294.9 5.9L292.2 6.7L289.2 7.6L286.1 8.4L282.8 9L279.5 9.4L276.3 9.4L272.9 8.9L269.2 7.8L265.1 6.5L260.7 4.9L256.2 3.3L251.5 1.9L246.8 0.9L242 0.5L237.3 0.9L232.7 1.9L228.3 3.3L224 4.9L219.8 6.5L215.7 7.9L211.8 8.8L208 9.2L204.1 9L200.2 8.2L196.1 7L191.9 5.7L187.6 4.2L183.2 3L178.6 2L174 1.7L169.4 2L165 2.8L160.6 4L156.3 5.3L152.1 6.7L148 7.8L143.9 8.6L140 9L136 8.8L131.9 8.2L127.8 7.3L123.6 6.2L119.3 5.1L114.9 4.1L110.5 3.4L106 3.1L101.6 3.3L97.2 3.9L92.9 4.8L88.6 5.8L84.4 6.8L80.2 7.7L76.1 8.4L72 8.7L67.9 8.7L63.8 8.3L59.7 7.8L55.5 7.2L51.3 6.5L47 5.9L42.6 5.4L38 5.2L33.2 5.2L27.9 5.4L22.3 5.7L16.8 6.1L11.6 6.6L6.9 7L2.9 7.5L-0 7.9L0 8.1L3 8.2L7 8.1L11.7 7.9L16.9 7.7L22.4 7.5L27.9 7.4L33.2 7.4L38 7.5L42.3 7.9L46.6 8.5L50.8 9.2L55 10L59.2 10.7L63.4 11.4L67.7 11.8L72 12L76.4 11.7L80.8 11.1L85.1 10.3L89.4 9.4L93.6 8.5L97.8 7.7L101.9 7.2L106 7.1L110 7.5L114.1 8.2L118.2 9.3L122.4 10.4L126.7 11.6L131.1 12.6L135.5 13.4L140 13.7L144.6 13.3L149 12.5L153.4 11.3L157.7 10.1L161.9 8.8L166 7.8L170.1 7.1L174 6.9L177.9 7.3L181.8 8.2L185.9 9.4L190.1 10.9L194.4 12.3L198.8 13.7L203.4 14.6L208 15L212.7 14.5L217.3 13.5L221.7 12.1L226 10.6L230.2 9.1L234.3 7.8L238.2 7L242 6.7L245.8 7.1L249.9 8L254.2 9.4L258.5 11L262.9 12.6L267.2 14.1L271.5 15.4L275.7 16L279.8 16.1L283.7 15.8L287.5 15.1L291 14.2L294.2 13.3L297 12.5L299.2 11.8L300.9 11.4z"></path><path fill="#8fa39b" d="M300.9 11.4L299.2 11.8L297 12.5L294.2 13.3L291 14.2L287.5 15.1L283.7 15.8L279.8 16.1L275.7 16L271.5 15.4L267.2 14.1L262.9 12.6L258.5 11L254.2 9.4L249.9 8L245.8 7.1L242 6.7L238.2 7L234.3 7.8L230.2 9.1L226 10.6L221.7 12.1L217.3 13.5L212.7 14.5L208 15L203.4 14.6L198.8 13.7L194.4 12.3L190.1 10.9L185.9 9.4L181.8 8.2L177.9 7.3L174 6.9L170.1 7.1L166 7.8L161.9 8.8L157.7 10.1L153.4 11.3L149 12.5L144.6 13.3L140 13.7L135.5 13.4L131.1 12.6L126.7 11.6L122.4 10.4L118.2 9.3L114.1 8.2L110 7.5L106 7.1L101.9 7.2L97.8 7.7L93.6 8.5L89.4 9.4L85.1 10.3L80.8 11.1L76.4 11.7L72 12L67.7 11.8L63.4 11.4L59.2 10.7L55 10L50.8 9.2L46.6 8.5L42.3 7.9L38 7.5L33.2 7.4L27.9 7.4L22.4 7.5L16.9 7.7L11.7 7.9L7 8.1L3 8.2L0 8.1L0 8L3 7.9L6.9 7.7L11.7 7.4L16.9 7.1L22.4 6.8L27.9 6.6L33.2 6.6L38 6.6L42.4 6.9L46.7 7.5L51 8.2L55.2 8.9L59.4 9.6L63.5 10.3L67.8 10.7L72 10.8L76.3 10.5L80.6 9.9L84.8 9L89.1 8L93.3 7.1L97.6 6.3L101.8 5.8L106 5.6L110.2 5.9L114.4 6.7L118.6 7.7L122.9 8.9L127.1 10L131.4 11L135.7 11.7L140 11.9L144.3 11.6L148.6 10.7L152.9 9.6L157.2 8.3L161.4 7L165.6 5.9L169.8 5.2L174 4.9L178.2 5.3L182.3 6.2L186.5 7.5L190.8 8.9L195 10.4L199.3 11.6L203.7 12.5L208 12.8L212.4 12.4L216.7 11.4L221 10L225.3 8.5L229.5 6.9L233.7 5.6L237.9 4.7L242 4.4L246.2 4.8L250.5 5.7L254.9 7.1L259.3 8.7L263.7 10.3L268 11.8L272 12.9L275.9 13.5L279.7 13.6L283.4 13.2L287 12.6L290.3 11.8L293.4 10.9L296.2 10L298.5 9.3L300.2 8.8z"></path></svg>')

// Le corps du serpent en cercle : épais au cou, il s'affine jusqu'à la queue.
function arc(dehors, dedans) {
  const R = 190, N = 90, a = [], b = []
  for (let k = 0; k <= N; k++) {
    const t = k / N, angle = 0.02 - 5.77 * t, e = (1 - t) ** 0.6
    const p = (r) => `${(r * Math.sin(angle)).toFixed(1)} ${(-r * Math.cos(angle)).toFixed(1)}`
    a.push(p(R + dehors * e))
    b.push(p(R - dedans * e))
  }
  return `M${a.join('L')}L${b.reverse().join('L')}z`
}
export const anneau = () => svg(`<svg class="anneau" aria-hidden="true" viewBox="-340 -260 680 520"><g><path d="${arc(7, 7)}" fill="#d3dbd8"></path><path d="${arc(-2, 7)}" fill="#8fa39b"></path><g transform="translate(6 -190) rotate(4) scale(.52)">${CRANE}</g></g></svg>`)
export const petitAnneau = () => svg(`<svg aria-hidden="true" viewBox="-250 -250 500 500"><path d="${arc(24, 24)}" fill="#d3dbd8"></path><g transform="translate(10 -190) rotate(4) scale(1.5)">${CRANE}</g></svg>`)

// Le fil de la visite : le serpent y glisse d'un repère à l'autre. Deux repères voisins sont toujours à la même distance.
export function filDeVisite(n) {
  const L = 1200, marge = 50, pas = (L - 2 * marge) / (n - 1), x = (i) => marge + i * pas, y = (i) => 24 + (i % 2 ? 11 : -11)
  let d = `M${x(0)} ${y(0)}`
  for (let i = 1; i < n; i++) d += `C${x(i - 0.5)} ${y(i - 1)} ${x(i - 0.5)} ${y(i)} ${x(i)} ${y(i)}`
  const element = svg(`<svg class="fil" aria-hidden="true" viewBox="0 0 ${L} 48"><path class="reste" d="${d}"></path><path class="corps1" pathLength="1" d="${d}"></path><path class="corps2" pathLength="1" d="${d}"></path><g class="guide"><g transform="scale(.62)">${CRANE}</g></g></svg>`)
  element.querySelector('.guide').style.offsetPath = `path("${d}")`
  return { element, place: (i) => x(i) / L, avancer: (i) => element.style.setProperty('--fait', i / (n - 1)) }
}
