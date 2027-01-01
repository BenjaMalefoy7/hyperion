// Jetons des catégories de Finance : une couleur et un petit dessin. Uniquement des constantes.
import { h } from './dom.js'
import { svg } from './dessins.js'

export const COULEURS = {
  émeraude: '#1f7a55', lagon: '#1b7280', ciel: '#2f69a8', nuit: '#45509c', violet: '#7446a0', prune: '#98397a',
  rubis: '#a93438', brique: '#ad4f28', or: '#8f6a14', olive: '#626e22', écorce: '#7a5236', ardoise: '#52646d',
}
export const ICONES = {
  panier: '<path d="M3 9h18l-2 10H5zM8 9l3-5M16 9l-3-5M10 13v3M14 13v3"/>',
  couverts: '<path d="M7 3v18M4 3v5q0 3 3 3t3-3V3M17 21v-8M17 13c-3 0-3-10 0-10z"/>',
  verre: '<path d="M5 4h14l-7 8zM12 12v8M8 20h8"/>',
  voiture: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>',
  avion: '<path d="M12 3v18M12 9l-9 5M12 9l9 5M12 18l-4 3M12 18l4 3"/>',
  maison: '<path d="M3 12l9-8 9 8M6 10v10h12V10M10 20v-6h4v6"/>',
  outil: '<path d="M4 20l9-9M13 11a5 5 0 0 1 6-7l-3 3 1 2 2 1 2-3a5 5 0 0 1-8 4z"/>',
  boucle: '<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"/>',
  telephone: '<path d="M7 3h10v18H7zM11 18h2"/>',
  sac: '<path d="M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2"/>',
  habit: '<path d="M8 4l-5 4 2 4 2-1v9h10v-9l2 1 2-4-5-4q-4 4-8 0z"/>',
  manette: '<path d="M7 8h10c4 0 5 9 3 10s-4-3-5-3H9c-1 0-3 4-5 3S3 8 7 8zM8 10v4M6 12h4M16 11v.1M17 13v.1"/>',
  croix: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
  cadeau: '<path d="M4 9h16v4H4zM5 13v8h14v-8M12 9v12M12 9C6 9 7 3 10 4s2 5 2 5 0-4 2-5 4 5-2 5"/>',
  coeur: '<path d="M12 20C2 13 3 5 8 5q3 0 4 3 1-3 4-3c5 0 6 8-4 15z"/>',
  patte: '<path d="M12 12c-3 0-6 7-3 8q3-1 6 0c3-1 0-8-3-8z"/><circle cx="6" cy="11" r="1.500"/><circle cx="10" cy="6.500" r="1.500"/><circle cx="14" cy="6.500" r="1.500"/><circle cx="18" cy="11" r="1.500"/>',
  sport: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  livre: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  note: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>',
  eclair: '<path d="M13 3L5 14h6l-1 7 9-12h-7z"/>',
  feuille: '<path d="M5 19C3 9 10 4 20 4c0 10-5 17-15 15zM5 19L14 10"/>',
  bourse: '<path d="M9 7L7 3h10l-2 4M9 7h6c4 4 6 7 5 11q-1 3-8 3t-8-3c-1-4 1-7 5-11zM12 11v6M10 14h4"/>',
  mallette: '<path d="M3 8h18v12H3zM9 8V5h6v3M3 13h18M12 12v2"/>',
  retour: '<path d="M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/>',
  etiquette: '<path d="M4 4h8l9 9-8 8-9-9zM8 8v.1"/>',
  tirelire: '<path d="M4 12c0-4 4-6 8-6l5-2v4l3 3v4h-3l-2 5h-3v-2H9v2H7l-1-4q-2-1-2-4zM10 9h3M16 11v.1"/>',
  etoile: '<path d="M12 3l2.700 6 6.300.7-4.700 4.300 1.300 6.500-5.600-3.300-5.600 3.300L7.700 14 3 9.700 9.300 9z"/>',
}
// Rond de couleur et dessin clair, lisible sur le papier comme sur le velours. Chaque modèle est lu une fois, puis copié : une année fait plus de mille lignes.
const modeles = new Map()
export function jeton({ icone, couleur }) {
  const cle = `${icone}/${couleur}`
  if (!modeles.has(cle)) {
    const e = h('i', { className: 'jeton', ariaHidden: 'true' }, svg(`<svg viewBox="0 0 24 24">${ICONES[icone] ?? ICONES.etoile}</svg>`))
    e.style.setProperty('--teinte', COULEURS[couleur] ?? COULEURS.ardoise)
    modeles.set(cle, e)
  }
  return modeles.get(cle).cloneNode(true)
}
