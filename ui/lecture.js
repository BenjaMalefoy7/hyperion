// Le temps de lecture, sans affichage. Une lecture ressemble à une partie de jeu : { cle, debut, fin }, où `cle` est l'id du livre.
// La séance en cours garde l'heure de son départ, pas un compteur : fermer Hyperion pendant qu'on lit ne perd rien.
import { duree } from './modele.js'

const MINUTE = 60000
const instant = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)
const morceaux = (l) => (Array.isArray(l) ? l : []).filter((x) => x && instant(x.debut) && x.fin > x.debut).map((x) => ({ debut: instant(x.debut), fin: instant(x.fin) }))
export const nettoyerLectures = (l) => (Array.isArray(l) ? l : []).filter((x) => x && typeof x.cle === 'string' && x.cle && instant(x.debut) && x.fin > x.debut).map((x) => ({ cle: x.cle, debut: instant(x.debut), fin: instant(x.fin), ...(x.estime ? { estime: true } : {}) }))
// `depuis` vaut 0 pendant une pause ; `temps` garde les morceaux déjà lus.
export const nettoyerSeance = (s) => (s && typeof s === 'object' && typeof s.cle === 'string' && s.cle ? { cle: s.cle, temps: morceaux(s.temps), depuis: instant(s.depuis) } : null)

export const commencer = (cle, maintenant = Date.now()) => ({ cle, temps: [], depuis: maintenant })
export function suspendre(s, maintenant = Date.now()) {
  if (!s.depuis) return s
  return { ...s, temps: maintenant > s.depuis ? [...s.temps, { debut: s.depuis, fin: maintenant }] : s.temps, depuis: 0 }
}
export const reprendre = (s, maintenant = Date.now()) => (s.depuis ? s : { ...s, depuis: maintenant })
export const secondesLues = (s, maintenant = Date.now()) => (s.temps.reduce((n, x) => n + x.fin - x.debut, 0) + (s.depuis ? Math.max(0, maintenant - s.depuis) : 0)) / 1000
// Au-delà, le minuteur a sans doute été oublié : on demande le vrai temps au lieu de le deviner.
export const OUBLI = 4 * 60
// Les morceaux d'une séance finie, ramenés au nombre de minutes vraiment lues, en partant du début.
export function garder(s, minutes) {
  let reste = Math.round(minutes * MINUTE)
  const lus = []
  for (const x of s.temps) {
    if (reste <= 0) break
    const long = Math.min(reste, x.fin - x.debut)
    lus.push({ cle: s.cle, debut: x.debut, fin: x.debut + long })
    reste -= long
  }
  // Plus que ce que le minuteur a vu : on a commencé à lire avant de le lancer.
  if (reste > 0 && lus.length) lus[0].debut -= reste
  return lus
}
// Du temps noté à la main reste dans son jour. Il n'a pas d'heure sûre.
export function noterTemps(cle, jour, minutes) {
  const minuit = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate()), demain = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate() + 1)
  const debut = Math.max(+minuit, Math.min(+minuit + 12 * 60 * MINUTE, +demain - minutes * MINUTE))
  return { cle, debut, fin: Math.min(+demain, debut + minutes * MINUTE), estime: true }
}

const jourDe = (t) => new Date(t).setHours(0, 0, 0, 0)
// Minutes lues par jour, une lecture qui passe minuit compte sur les deux. La clé est l'heure du début du jour.
export function parJour(lectures) {
  const jours = new Map()
  for (const x of lectures) {
    for (let t = x.debut; t < x.fin;) {
      const d = new Date(t), stop = Math.min(x.fin, +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)), jour = jourDe(t)
      jours.set(jour, (jours.get(jour) ?? 0) + (stop - t) / MINUTE)
      t = stop
    }
  }
  return jours
}
export const minutesDuJour = (lectures, maintenant = Date.now()) => parJour(lectures).get(jourDe(maintenant)) ?? 0
export const minutesDe = (lectures, cle) => lectures.reduce((n, x) => n + (x.cle === cle ? (x.fin - x.debut) / MINUTE : 0), 0)
// Les jours d'affilée avec au moins une minute. Ne pas avoir encore lu aujourd'hui ne casse pas la série.
export function dAffilee(lectures, maintenant = Date.now()) {
  const jours = parJour(lectures), d = new Date(jourDe(maintenant)), lu = () => (jours.get(+d) ?? 0) >= 1
  const reculer = () => d.setDate(d.getDate() - 1)
  if (!lu()) reculer()
  let n = 0
  while (lu()) { n++; reculer() }
  return n
}
// Les jours où un livre a été lu, le plus récent d'abord, pour pouvoir en effacer un.
export const joursDe = (lectures, cle) => [...parJour(lectures.filter((x) => x.cle === cle))].filter(([, m]) => m >= 1).sort((a, b) => b[0] - a[0])
export function effacerJour(lectures, cle, jour) {
  const demain = +new Date(new Date(jour).getFullYear(), new Date(jour).getMonth(), new Date(jour).getDate() + 1)
  return lectures.flatMap((x) => (x.cle !== cle || x.fin <= jour || x.debut >= demain ? [x] : [x.debut < jour && { ...x, fin: jour }, x.fin > demain && { ...x, debut: demain }].filter(Boolean)))
}
export const enMinutes = (m) => (m > 0 && m < 1 ? 'moins d’une minute' : duree(m))
