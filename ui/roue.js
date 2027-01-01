// La roue : les rubriques en cercle, le serpent tourne jusqu'à celle que l'on vise.
import { h, presse } from './dom.js'
import { anneau, dessin } from './dessins.js'

const TOUCHES = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

function signaler(b, nom, signe) {
  b.classList.toggle('signe', !!signe?.n)
  b.classList.toggle('presse', !!signe?.presse)
  b.dataset.signe = signe?.n || ''
  b.ariaLabel = signe?.n ? `${nom}, ${signe.n} en attente` : nom
}

// `choisir(k)` quand la rubrique visée change, `ouvrir(k)` au double-clic.
export function creerRoue({ choisir, ouvrir }) {
  const serpent = anneau()
  const centre = h('p', { className: 'centre', ariaHidden: 'true' })
  const element = h('div', { className: 'roue' }, serpent, centre)
  let choix = [], i = 0, angle = 0, dernier = 0
  const boutons = () => [...element.querySelectorAll('.mot')]
  const tourner = (d, focus) => {
    choisir(choix[(i + d + choix.length) % choix.length][0])
    if (focus) boutons()[i]?.focus()
  }

  element.addEventListener('keydown', (e) => {
    if (!TOUCHES[e.key]) return
    e.preventDefault()
    tourner(TOUCHES[e.key], true)
  })
  return {
    element,
    get choisi() { return choix[i][0] },
    focus: () => boutons()[i]?.focus(),
    molette(e) {
      if (Math.abs(e.deltaY) < 4 || e.timeStamp - dernier < 130) return
      dernier = e.timeStamp
      tourner(e.deltaY > 0 ? 1 : -1)
    },
    // La souris n'a pas besoin d'être sur le mot : sa direction depuis le centre suffit.
    viser(e) {
      const r = element.getBoundingClientRect()
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2
      if (Math.hypot(x, y) < 40) return
      const n = Math.round((((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360) / (360 / choix.length)) % choix.length
      if (n !== i) choisir(choix[n][0])
    },
    // `signes` : ce qui attend dans chaque rubrique, { n, presse }.
    montrer(liste, courant, signes = {}) {
      const cle = (l) => l.map(([k]) => k).join()
      const nouvelle = cle(liste) !== cle(choix)
      const pas = 360 / liste.length
      const n = Math.max(0, liste.findIndex(([k]) => k === courant))
      if (nouvelle) {
        choix = liste
        angle = n * pas
        boutons().forEach((b) => b.remove())
        element.append(...choix.map(([k, nom], j) => {
          const a = (j * 2 * Math.PI) / choix.length, x = Math.sin(a), y = -Math.cos(a)
          const b = h('button', { type: 'button', className: `mot ${Math.abs(x) < 0.1 ? 'milieu' : x > 0 ? 'droite' : 'gauche'}`, 'data-k': k, onclick: () => choisir(k), ondblclick: () => ouvrir(k) }, dessin(k), h('span', { textContent: nom }))
          for (const [p, v] of [['--x', x], ['--y', y]]) b.style.setProperty(p, v.toFixed(4))
          return b
        }))
      } else angle += ((((n - i) * pas + 540) % 360) + 360) % 360 - 180
      const change = nouvelle || n !== i
      i = n
      serpent.style.setProperty('--angle', `${angle}deg`)
      if (change && !nouvelle) { serpent.classList.remove('siffle'); void serpent.getBoundingClientRect(); serpent.classList.add('siffle') }
      centre.textContent = choix[i][1]
      boutons().forEach((b, j) => { b.classList.toggle('choisi', j === i); b.ariaPressed = String(j === i); b.tabIndex = j === i ? 0 : -1; signaler(b, choix[j][1], signes[choix[j][0]]) })
    },
  }
}
