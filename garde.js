// Ce que le téléphone retient, dans la base du navigateur (IndexedDB) : les données, la base de la synchro et le code.
let base = null
const attendre = (d) => new Promise((ok, non) => { d.onsuccess = () => ok(d.result); d.onerror = () => non(d.error) })
function ouvrir() {
  if (!base) {
    const d = indexedDB.open('hyperion', 1)
    d.onupgradeneeded = () => d.result.createObjectStore('tout')
    base = attendre(d).catch((e) => { base = null; throw e })
  }
  return base
}
const magasin = async (mode) => (await ouvrir()).transaction('tout', mode).objectStore('tout')
export const lire = async (cle) => (await attendre((await magasin('readonly')).get(cle))) ?? null
export async function ecrire(cle, valeur) {
  // Une copie du moment : ce qui change pendant l'attente ira dans l'écriture suivante.
  const v = structuredClone(valeur), m = await magasin('readwrite'), fin = new Promise((ok, non) => { m.transaction.oncomplete = ok; m.transaction.onabort = m.transaction.onerror = () => non(m.transaction.error) })
  m.put(v, cle)
  // Écrit tout de suite, même si la page se ferme dans la foulée.
  m.transaction.commit?.()
  return fin
}
export const oter = async (cle) => attendre((await magasin('readwrite')).delete(cle))
export const vider = async () => attendre((await magasin('readwrite')).clear())
