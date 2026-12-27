// El buscador de "¿Te gustó una prenda, pero en otro color?" (27/12/2026): se
// escribe la prenda, el color o las dos cosas ("top rojo"). Sin IA y sin red.

export interface PrendaBuscable { slug: string; nombre: string; foto: string; /** Tops, Cardigans: para que "top" las traiga a todas. */ tipo: string }

const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '')
/** Sin plural ni género: rojas, roja y rojo son lo mismo. */
const raiz = (p: string) => (p.length > 3 ? p.replace(/es$/, '').replace(/s$/, '').replace(/[oa]$/, '') : p)
const DE_MAS = new Set('en de del un una uno unos unas el la los las lo con sin y o para por color colores quiero busco me gusto gusta pero mas prenda tejido tejida crochet'.split(' '))
const OTROS: Record<string, string> = { rosad: 'Rosa', negr: 'Negro', beige: 'Crudo', natural: 'Crudo', crem: 'Crudo', terracot: 'Teja', naranj: 'Teja', violet: 'Lila', bordeaux: 'Bordó', vino: 'Bordó' }

export function buscarPrenda<T extends PrendaBuscable>(texto: string, prendas: T[], nombresDeColor: string[]): { hay: T[]; colores: string[]; buscaPrenda: boolean } {
  const colores: string[] = [], palabras: string[] = []
  for (const p of llano(texto).split(/[^a-z0-9]+/)) {
    if (!p || DE_MAS.has(p)) continue
    const r = raiz(p), color = nombresDeColor.find((c) => raiz(llano(c)) === r) ?? OTROS[r] ?? OTROS[p]
    if (color) { if (!colores.includes(color)) colores.push(color) } else palabras.push(p)
  }
  const cumple = (x: T, p: string) => `${llano(x.nombre)} ${llano(x.tipo)}`.split(/[^a-z0-9]+/).some((w) => w.startsWith(p) || raiz(w) === raiz(p))
  return { hay: prendas.filter((x) => palabras.every((p) => cumple(x, p))), colores, buscaPrenda: palabras.length > 0 }
}
