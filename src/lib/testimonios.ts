// Qué frase real va en cada lugar (25/12/2026). Salen todas de /admin/testimonios,
// tal como están escritas. Son opiniones de la tienda, no de la prenda: por eso no
// van al JSON-LD como Review. Puro, lo prueban las unitarias.
import type { Product } from './types'

export interface Opinion { id: string; author: string; location: string | null; text: string; product_id?: string | null }

const usables = <T extends Opinion>(l: T[]) => l.filter((t) => t.text?.trim() && t.author?.trim())
const PRENDAS = /sweater|buzo|bikini|falda|pollera|bufanda|calentador|chaleco|cortina|cardigan|top|bolso|cartera|gorro|manta|poncho|manguita|vestido|\bset\b|bebe|espos/i
const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '')

/**
 * La de la ficha: la de quien compró ESTA prenda; si no, una que nombre el mismo
 * tipo ("el sweater", "las bufandas"), comparando en singular; y si no, una que
 * no nombre ninguna (ni a un bebé o a la esposa), fija por ficha para que no se repita la misma en todas.
 */
export function opinionDePrenda<T extends Opinion>(lista: T[], product: Pick<Product, 'id' | 'slug' | 'name'> & { category?: { slug: string } | null }): T | null {
  const l = usables(lista)
  if (l.length === 0) return null
  const suya = l.find((t) => t.product_id === product.id)
  if (suya) return suya
  const palabras = (s: string) => sinTildes(s.toLowerCase()).split(/[^a-z0-9]+/).filter((w) => w.length >= 3)
    .map((w) => w.replace(/(?<=[rldnz])es$/, '').replace(/s$/, ''))
  const tipo = new Set(palabras(`${product.category?.slug ?? ''} ${product.name}`))
  const parecida = l.find((t) => palabras(t.text).some((w) => tipo.has(w)))
  if (parecida) return parecida
  const neutras = l.filter((t) => !PRENDAS.test(sinTildes(t.text))), pool = neutras.length > 0 ? neutras : l
  return pool[[...product.slug].reduce((n, c) => n + c.charCodeAt(0), 0) % pool.length]
}

/** Lo que se duda en cada momento, en orden. */
const MOMENTOS = {
  medida: [/adapt|medida/i, /encarg/i],
  carrito: [/atencion/i],
  regalo: [/espos|novi|mama|hij|amig|regal/i],
} as const

/** Para A medida, el carrito y Regalos: la que habla de eso. Si ninguna lo hace, nada. */
export function opinionPara<T extends Opinion>(lista: T[], momento: keyof typeof MOMENTOS): T | null {
  const l = usables(lista)
  for (const r of MOMENTOS[momento]) { const t = l.find((x) => r.test(sinTildes(x.text))); if (t) return t }
  return null
}
