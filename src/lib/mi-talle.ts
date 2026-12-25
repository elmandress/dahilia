'use client'
// El talle se elige una sola vez y lo recuerda toda la web (25/12/2026). ba&sh
// segunda mano lo pide arriba pero lo olvida al cambiar de sección; acá queda.
import { useSyncExternalStore } from 'react'
import { sortSizes, type Product } from './types'

export const TALLES = ['XS', 'S', 'M', 'L', 'XL'] as const
const CLAVE = 'dahila_mi_talle'
const oyen = new Set<() => void>()
let mio: string | null | undefined
const leer = () => { if (mio === undefined) { try { mio = localStorage.getItem(CLAVE) } catch { mio = null } } return mio }
export function guardarMiTalle(t: string | null) {
  mio = t
  try { if (t) localStorage.setItem(CLAVE, t); else localStorage.removeItem(CLAVE) } catch { /* modo privado: dura la visita */ }
  oyen.forEach((f) => f())
}
export const useMiTalle = () => useSyncExternalStore((f) => { oyen.add(f); return () => { oyen.delete(f) } }, leer, () => null)
export const leerMiTalle = leer

const LETRAS = /^(XS|S|M|L|XL)(\/(XS|S|M|L|XL))*$/i
/** Sin talles, "Único" o por modelo ("Con caracolas"): le sirve a cualquiera. */
export const esParaTodas = (p: Product) => !(p.sizes ?? []).some((s) => LETRAS.test(s.size.trim()))
/** El talle de la prenda que le corresponde a "M": "M", "S/M" o "M/L". */
export function talleQueLeVa(p: Pick<Product, 'sizes'>, t: string): string | null {
  const libres = sortSizes(p.sizes).filter((s) => s.available)
  return (libres.find((s) => s.size.toUpperCase() === t) ?? libres.find((s) => s.size.toUpperCase().split('/').includes(t)))?.size ?? null
}
