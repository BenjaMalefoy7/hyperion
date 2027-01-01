// L'ordinateur sur lequel tourne l'appli. Sur Mac : pas de clips, de jeux ni de montage, et les mots du Mac. COCKPIT_MAC=1 l'imite pour les tests.
export const MAC = !!globalThis.window?.cockpit?.mac
export const PC = MAC ? 'Mac' : 'PC'
export const SYSTEME = MAC ? 'macOS' : 'Windows'
export const ICONE = MAC ? 'dans la barre des menus' : 'près de l’horloge'
export const touche = (lettre) => (MAC ? `⌘${lettre}` : `Ctrl+${lettre}`)
export const CAPE = MAC ? 'fn+F2' : 'F2'
const ABSENTES = ['clips', 'jeux', 'montage']
export const presente = (rubrique) => !MAC || !ABSENTES.includes(rubrique)
