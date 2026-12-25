// Qué prendas van en la portada. Vive acá y no en el componente porque la portada
// se arma en el servidor, y de un archivo 'use client' no se puede llamar una función.
import type { Product } from '@/lib/types'
import { leerTinte, type Tinte } from '@/lib/tinte'

export interface PiezaVidriera { product: Product; foto: string; tinte: Tinte }

export function resolverVidriera(raw: string | undefined, productos: Product[]): PiezaVidriera[] {
  return (raw ?? '').split(',').map((x) => x.trim()).filter(Boolean).flatMap((x) => {
    const [slug, n, color] = x.split(':')
    const product = productos.find((p) => p.slug === slug && p.status === 'active')
    const fotos = (product?.media ?? []).filter((m) => m.type === 'image')
      .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position)
    const foto = fotos[Math.max(0, (Number(n) || 1) - 1)] ?? fotos[0]
    return product && foto ? [{ product, foto: foto.url, tinte: leerTinte(color) }] : []
  }).slice(0, 5)
}
