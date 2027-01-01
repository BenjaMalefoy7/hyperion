// Tout texte passe par textContent : un titre saisi ne peut jamais devenir du code.
// Un guillemet ne se retrouve jamais seul en bout de ligne.
export const lier = (t) => (typeof t === 'string' ? t.replace(/« /g, '«\u00a0').replace(/ (?=[?!])/g, '\u00a0').replace(/ »/g, '\u00a0»') : t)
export function h(nom, attributs = {}, ...enfants) {
  const e = document.createElement(nom)
  for (const [cle, v] of Object.entries(attributs)) {
    if (cle.startsWith('on')) e.addEventListener(cle.slice(2), v)
    else if (cle in e && cle !== 'list') e[cle] = cle === 'textContent' ? lier(v) : v
    else e.setAttribute(cle, v)
  }
  e.append(...enfants.filter((x) => x !== null && x !== undefined && x !== false))
  return e
}
export const bouton = (texte, onclick, plus = {}) => h('button', { type: 'button', className: 'b', textContent: texte, onclick, ...plus })
// Ce qui supprime est toujours rouge, entouré et à l'écart. En bas d'une fiche : `basDePage`, qui reste visible au défilement.
export const boutonSupprimer = (texte, onclick, plus = {}) => bouton(texte, onclick, { className: 'b supprimer', ...plus })
export const basDePage = (texte, onclick, plus) => h('div', { className: 'rang basDePage' }, boutonSupprimer(texte, onclick, plus))
export const presse = (oui) => ({ ariaPressed: String(oui) })
