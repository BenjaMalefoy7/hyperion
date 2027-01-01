// Les sous-titres d'un montage : ce qui se dit dans chaque clip, une couleur par voix, le mot prononcé un peu plus grand.
// Ils sont rangés par clip, à l'heure du clip : couper, déplacer ou raccourcir un bout les emmène avec lui.
// L'aperçu et la vidéo finale les dessinent ici, avec le même code.

export const COULEURS = { Micro: '#6ff0b4', Discord: '#ffd65c' }
const SUITE = ['#8fd0ff', '#ffa6cf', '#ffffff']
export const couleurDe = (st, voix) => st.couleurs[voix] ?? COULEURS[voix] ?? SUITE[Math.max(0, voixDe(st).filter((v) => !COULEURS[v]).indexOf(voix)) % SUITE.length]
export const voixDe = (st) => [...new Set(Object.values(st.clips).flatMap((c) => c.phrases.map((p) => p.voix)))]
export const nouveauxSousTitres = () => ({ montrer: true, taille: 1, haut: 0.7, couleurs: {}, clips: {} })

const nombre = (n, min, max, sinon) => (Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : sinon)
const instant = (n) => Number.isFinite(n) && n >= 0
export function nettoyerSousTitres(st) {
  if (!st || typeof st !== 'object') return null
  const clips = Object.entries(st.clips && typeof st.clips === 'object' ? st.clips : {}).filter(([, c]) => c && instant(c.de) && c.a > c.de).map(([cle, c]) => [cle, {
    de: c.de, a: c.a,
    phrases: (Array.isArray(c.phrases) ? c.phrases : []).map((p) => ({
      id: String(p?.id || crypto.randomUUID()), voix: String(p?.voix ?? ''), k: Number.isInteger(p?.k) ? p.k : -1,
      mots: (Array.isArray(p?.mots) ? p.mots : []).filter((m) => m && typeof m.m === 'string' && m.m && instant(m.d) && m.f >= m.d).map(({ m, d, f }) => ({ m, d, f })),
    })).filter((p) => p.mots.length),
  }])
  return {
    montrer: st.montrer !== false, taille: nombre(st.taille, 0.6, 1.6, 1), haut: nombre(st.haut, 0.05, 0.95, 0.7),
    couleurs: Object.fromEntries(Object.entries(st.couleurs ?? {}).filter(([, c]) => /^#[\da-f]{6}$/i.test(c))), clips: Object.fromEntries(clips),
  }
}

// Seules les voix sont écoutées : ni le jeu, ni la musique. Un fichier sans pistes séparées n'a qu'une voix, tout mélangé.
export const pistesParlees = (noms) => (noms.length ? noms.map((nom, k) => ({ voix: /^Discord/.test(nom) ? 'Discord' : nom, k })).filter(({ voix }) => ['Micro', 'Discord'].includes(voix)) : [{ voix: 'Voix', k: -1 }])

// Quelques mots à la fois, comme sur TikTok : on coupe à une pause, à la fin d'une phrase, ou quand la ligne est pleine.
// Une longue phrase est coupée en parts à peu près égales, pour ne pas laisser un mot seul à la fin.
const LONG = 20, PAUSE = 0.6
const longueur = (mots) => mots.reduce((n, x) => n + x.m.length + 1, -1)
export function regrouper(mots, voix, k) {
  const suites = []
  for (const mot of mots) {
    const dernier = suites.at(-1)?.at(-1)
    if (!dernier || mot.d - dernier.f > PAUSE || /[.!?…]$/.test(dernier.m)) suites.push([])
    suites.at(-1).push({ m: mot.m, d: mot.d, f: Math.max(mot.d, mot.f) })
  }
  return suites.flatMap((suite) => {
    const part = longueur(suite) / Math.ceil(longueur(suite) / LONG), phrases = [[]]
    for (const mot of suite) {
      const p = phrases.at(-1)
      if (p.length && longueur(p) + 1 + mot.m.length / 2 > part) phrases.push([])
      phrases.at(-1).push(mot)
    }
    return phrases.map((l) => ({ id: crypto.randomUUID(), voix, k, mots: l }))
  })
}

// Ce qui reste à écouter : la partie de chaque clip montrée dans le montage, moins ce qui est déjà écrit.
export function aEcouter({ bouts, dessus, sousTitres }) {
  const vus = new Map()
  for (const x of [...bouts, ...dessus]) {
    if (x.image) continue
    const v = vus.get(x.clip)
    vus.set(x.clip, v ? { de: Math.min(v.de, x.debut), a: Math.max(v.a, x.fin) } : { de: x.debut, a: x.fin })
  }
  return [...vus].flatMap(([clip, { de, a }]) => {
    const c = sousTitres?.clips[clip]
    return (c ? [[de, c.de], [c.a, a]] : [[de, a]]).filter(([x, y]) => y - x > 0.3).map(([x, y]) => ({ clip, de: x, a: y }))
  })
}
// Ajoute ce qui vient d'être entendu, sans toucher aux corrections déjà faites.
export function ajouterEcoute(st, { clip, de, a }, phrases) {
  const c = st.clips[clip]
  return { ...st, clips: { ...st.clips, [clip]: { de: Math.min(de, c?.de ?? de), a: Math.max(a, c?.a ?? a), phrases: [...(c?.phrases ?? []), ...phrases].sort((x, y) => x.mots[0].d - y.mots[0].d) } } }
}

// Un texte corrigé garde ses instants quand le nombre de mots ne change pas ; sinon ils sont répartis selon leur longueur. Vide, la phrase disparaît.
export function corriger(st, clip, cle, texte) {
  const c = st.clips[clip], mots = texte.trim().split(/\s+(?![?!:;»])/).filter(Boolean)
  const phrases = c.phrases.flatMap((p) => {
    if (p.id !== cle) return [p]
    if (!mots.length) return []
    if (mots.length === p.mots.length) return [{ ...p, mots: p.mots.map((x, i) => ({ ...x, m: mots[i] })) }]
    const d = p.mots[0].d, duree = Math.max(0.2, p.mots.at(-1).f - d), total = mots.reduce((n, m) => n + m.length, 0)
    let avant = 0
    return [{ ...p, mots: mots.map((m) => { const x = d + (duree * avant) / total; avant += m.length; return { m, d: x, f: d + (duree * avant) / total } }) }]
  })
  return { ...st, clips: { ...st.clips, [clip]: { ...c, phrases } } }
}

// Les phrases à l'heure du montage. Une voix coupée n'a pas de sous-titre. `volumes(clip)` : ceux réglés sur le clip lui-même.
// `rang` : deux voix en même temps s'empilent au lieu de se recouvrir.
const TENUE = 0.35
export function phrasesDe({ bouts, dessus, muettes, sousTitres: st }, volumes = () => []) {
  if (!st?.montrer) return []
  let t = 0
  const places = [...bouts.map((b) => { const x = [b, t, 'v0']; t += b.fin - b.debut; return x }), ...dessus.map((x) => [x, x.a, `v${x.piste}`])]
  const phrases = places.flatMap(([x, a, piste]) => {
    if (x.image || muettes.includes(piste) || x.volume === 0) return []
    const vers = (s) => a + Math.min(x.fin, Math.max(x.debut, s)) - x.debut
    return (st.clips[x.clip]?.phrases ?? []).flatMap((p) => {
      if (p.k >= 0 && (x.pistes?.[p.k] ?? volumes(x.clip)?.[p.k] ?? 1) === 0) return []
      const mots = p.mots.filter(({ d, f }) => (d + f) / 2 >= x.debut && (d + f) / 2 < x.fin).map(({ m, d, f }) => ({ m, d: vers(d), f: vers(f) }))
      return mots.length ? [{ id: p.id, clip: x.clip, voix: p.voix, couleur: couleurDe(st, p.voix), mots, debut: mots[0].d, fin: Math.min(vers(x.fin), mots.at(-1).f + TENUE) }] : []
    })
  }).sort((x, y) => x.debut - y.debut)
  // Une phrase laisse sa place à la suivante de la même voix.
  phrases.forEach((p, i) => { const suivante = phrases.slice(i + 1).find((q) => q.voix === p.voix); if (suivante) p.fin = Math.max(p.debut, Math.min(p.fin, suivante.debut)) })
  phrases.forEach((p, i) => {
    const pris = phrases.slice(0, i).filter((q) => q.fin > p.debut + 0.001).map((q) => q.rang)
    p.rang = 0
    while (pris.includes(p.rang)) p.rang++
  })
  return phrases.filter((p) => p.fin > p.debut)
}

// À chaque instant où l'image des sous-titres change, ce qu'il faut montrer.
export function etapes(phrases, total) {
  const instants = [...new Set([0, ...phrases.flatMap((p) => [p.debut, p.fin, ...p.mots.map((m) => m.d)])].filter((t) => t < total).map((t) => Math.round(t * 1000) / 1000))].sort((x, y) => x - y)
  return instants.map((t, i) => ({ t, duree: (instants[i + 1] ?? total) - t }))
}

const police = (taille) => `800 ${taille}px Jost, "Century Gothic", sans-serif`
export const chargerPolice = () => document.fonts.load(police(80), 'Écoute')
// Où va chaque mot : des lignes centrées, jamais plus larges que l'image.
function placer(ctx, L, H, p, st) {
  const corps = Math.round(Math.min(L, H) * 0.088 * st.taille), ligne = corps * 1.15
  ctx.font = police(corps)
  const espace = corps * 0.34, max = L * 0.88, lignes = [[]]
  let large = 0
  for (const mot of p.mots) {
    const l = ctx.measureText(mot.m).width
    if (large && large + espace + l > max) { lignes.push([]); large = 0 }
    lignes.at(-1).push({ ...mot, x: large ? large + espace : 0, l })
    large += (large ? espace : 0) + l
  }
  const haut = st.haut * H - p.rang * corps * 2.6 - (lignes.length * ligne) / 2
  return { corps, haut, bas: haut + lignes.length * ligne, mots: lignes.flatMap((mots, i) => { const fin = mots.at(-1), marge = (L - fin.x - fin.l) / 2; return mots.map((m) => ({ ...m, x: marge + m.x + m.l / 2, y: haut + (i + 0.5) * ligne })) }) }
}
export function dessiner(ctx, L, H, phrases, t, st) {
  for (const p of phrases) {
    if (t < p.debut || t >= p.fin) continue
    const { corps, mots } = placer(ctx, L, H, p, st), dit = mots.findLastIndex((m) => t >= m.d - 0.001)
    ctx.save()
    Object.assign(ctx, { textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', strokeStyle: '#0a120f', fillStyle: p.couleur })
    // Un mot trop long pour l'image est resserré ; le mot dit est dessiné en dernier, par-dessus ses voisins.
    for (const i of [...mots.keys()].sort((x, y) => (x === dit) - (y === dit))) {
      const m = mots[i], e = i === dit ? 1.12 : 1
      ctx.font = police(corps * e)
      ctx.lineWidth = corps * 0.2 * e
      ctx.strokeText(m.m, m.x, m.y, L * 0.94)
      ctx.fillText(m.m, m.x, m.y, L * 0.94)
    }
    ctx.restore()
  }
}
// Pour la vidéo finale : une bande transparente, juste assez haute, et une image à chaque changement.
export async function enImages(L, H, phrases, total, st) {
  if (!phrases.length) return null
  await chargerPolice()
  const mesure = new OffscreenCanvas(1, 1).getContext('2d'), places = phrases.map((p) => placer(mesure, L, H, p, st)), bord = places[0].corps * 0.4
  const haut = Math.max(0, 2 * Math.floor((Math.min(...places.map((p) => p.haut)) - bord) / 2)), bas = Math.min(H, Math.ceil(Math.max(...places.map((p) => p.bas)) + bord))
  if (bas - haut < 2) return null
  const c = new OffscreenCanvas(L, 2 * Math.ceil((bas - haut) / 2)), ctx = c.getContext('2d'), images = []
  for (const { t, duree } of etapes(phrases, total)) {
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.save()
    ctx.translate(0, -haut)
    dessiner(ctx, L, H, phrases, t, st)
    ctx.restore()
    images.push({ duree, octets: new Uint8Array(await (await c.convertToBlob()).arrayBuffer()) })
  }
  return { y: haut, images }
}
