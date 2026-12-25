import { isReadyToShip, type Product } from './types'

/**
 * La descripción como se lee en la ficha (25/12/2026). En una prenda ya tejida no
 * va lo de "se teje cuando la encargás", que la contradice. El texto guardado no
 * se toca: si vuelve a hacerse a pedido, la frase vuelve sola.
 */
export function descripcionVisible(p: Product): string {
  const t = (p.description ?? '').replace(/\bundefined\s+/g, '')
  if (!isReadyToShip(p)) return t
  return t.replace(/\s*Al encargarl[ao] elegís[^.]*\./g, '').replace(/,? especialmente para vos\. Se empieza cuando l[ao] encargás\./g, '.').replace(/\s*Se (?:teje a mano|empieza) cuando l[ao] encargás\./g, '').trim()
}
