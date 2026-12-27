import { isUnicoLabel } from './types'

/** El filtro de talle junta los rótulos que Anush escribe en cada prenda
 *  (27/12/2026). Antes mostraba cada rótulo como un talle distinto: salían
 *  "Talle único" y "Único" por separado, "S/M" al lado de "S" y "M", y también
 *  "Con lurex" o "Con caracolas", que son modelos de pulsera. */
export const TALLES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Único'] as const

/** "S/M" → S y M · "Talle único" → Único · "Con lurex" → nada. */
export function tallesDe(rotulo: string | null | undefined): string[] {
  const s = (rotulo ?? '').trim()
  if (!s) return []
  if (isUnicoLabel(s)) return ['Único']
  const partes = s.toUpperCase().split(/\s*[/-]\s*/).map((x) => (x === '2XL' ? 'XXL' : x))
  return partes.every((x) => (TALLES as readonly string[]).includes(x)) ? partes : /^\d{1,2}(\s*[/-]\s*\d{1,2})*$/.test(s) ? partes : []
}

/** ¿La prenda se consigue en alguno de esos talles? */
export function vaEnTalle(p: { sizes?: { size: string; available?: boolean | null }[] | null }, pedidos: string[]): boolean {
  return (p.sizes ?? []).some((s) => s.available !== false && tallesDe(s.size).some((t) => pedidos.includes(t)))
}

/** Los talles que hoy tienen al menos una prenda, de chico a grande. */
export function tallesUsados(prendas: { sizes?: { size: string; available?: boolean | null }[] | null }[]): string[] {
  const hay = new Set(prendas.flatMap((p) => (p.sizes ?? []).filter((s) => s.available !== false).flatMap((s) => tallesDe(s.size))))
  const lugar = (t: string) => { const i = (TALLES as readonly string[]).indexOf(t); return i < 0 ? 100 + Number(t) : i }
  return [...hay].sort((a, b) => lugar(a) - lugar(b))
}

/** Topes de precio redondos que parten el catálogo: ninguno deja 0 prendas ni las deja todas. */
export function topesDePrecio(precios: number[]): number[] {
  return [500, 1000, 1500, 2000, 3000, 4000, 6000, 10000]
    .filter((t) => { const n = precios.filter((x) => x > 0 && x <= t).length; return n >= 2 && n < precios.length })
    .slice(-4)
}

/** Una de cada rubro por vuelta, sin tocar el orden adentro del rubro: para que
 *  "Ya tejidas" no abra con cuatro accesorios seguidos. */
export function mezclarRubros<T extends { category?: { slug?: string } | null }>(prendas: T[]): T[] {
  const filas = new Map<string, T[]>()
  for (const p of prendas) { const k = p.category?.slug ?? ''; filas.set(k, [...(filas.get(k) ?? []), p]) }
  const sale: T[] = []
  for (let i = 0; sale.length < prendas.length; i++) for (const f of filas.values()) if (f[i]) sale.push(f[i])
  return sale
}
