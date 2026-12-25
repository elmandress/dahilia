// Los videos de las prendas (21/10/2026; reproductor propio desde el 25/12/2026).
//
// Antes eran reels incrustados de Instagram: pedían iniciar sesión, no se veían
// enteros y la tarjeta usaba la foto principal de la prenda (en un top, la
// espalda). Ahora Anush sube el archivo y elige la portada en /admin/reels.
//
// - La lista vive en site_settings (clave `reels`, un JSON): no hace falta SQL,
//   y la tienda ya la recibe con el catálogo cacheado (lib/catalog.ts).
// - El archivo va al bucket `media`, que ya acepta mp4, y la tienda lo pide a
//   /media del propio sitio (app/media/[...path]/route.ts), nunca a supabase.co:
//   el egress de Supabase ya tiró el proyecto tres veces (lib/media.ts).
// - Las filas viejas, con link de Instagram, se saltean solas.

import { getListingPrice, type Product } from './types'
import { fotoLocal, videoLocal } from './media'

export interface Reel {
  /** El archivo: URL del storage o ruta /media/… del sitio. */
  video: string
  /** La portada que eligió Anush. */
  poster: string
  /** Slug de la prenda que aparece. */
  product: string
  /** Frase corta opcional que acompaña la tarjeta. */
  caption?: string
}

export const REELS_SETTING_KEY = 'reels'
export const REELS_MAX = 8
/** Tope del archivo. Un video mandado por WhatsApp pesa bastante menos. */
export const REEL_MAX_MB = 20

/** Lee la lista guardada. Tolera vacío, JSON roto o filas incompletas: la
 *  home nunca se cae por un dato mal cargado, solo saltea esa fila. */
export function parseReels(raw: string | null | undefined): Reel[] {
  if (!raw?.trim()) return []
  let data: unknown
  try { data = JSON.parse(raw) } catch { return [] }
  if (!Array.isArray(data)) return []
  const out: Reel[] = []
  for (const r of data) {
    if (!r || typeof r !== 'object') continue
    const { video, poster, product, caption } = r as Record<string, unknown>
    if (typeof video !== 'string' || typeof poster !== 'string' || typeof product !== 'string') continue
    if (!videoLocal(video) || !fotoLocal(poster).startsWith('/') || !product.trim()) continue
    out.push({
      video,
      poster,
      product: product.trim(),
      ...(typeof caption === 'string' && caption.trim() ? { caption: caption.trim().slice(0, 90) } : {}),
    })
  }
  return out.slice(0, REELS_MAX)
}

/** Lo que la tarjeta y el reproductor necesitan. */
export interface ReelCard {
  video: string
  poster: string
  caption?: string
  product: { slug: string; name: string; price: number }
}

/** Arma las tarjetas: cada video con su prenda activa. El de una prenda que ya
 *  no está activa no se muestra. */
export function resolveReels(raw: string | null | undefined, products: Product[]): ReelCard[] {
  const bySlug = new Map(products.filter((p) => p.status === 'active').map((p) => [p.slug, p]))
  const out: ReelCard[] = []
  for (const r of parseReels(raw)) {
    const p = bySlug.get(r.product), video = videoLocal(r.video)
    if (!p || !video) continue
    out.push({ video, poster: fotoLocal(r.poster), ...(r.caption ? { caption: r.caption } : {}), product: { slug: p.slug, name: p.name, price: getListingPrice(p) } })
  }
  return out
}

/** ¿El archivo viene en HEVC (H.265)? Los iPhone graban así y muchos Android y
 *  computadoras no lo abren: se vería la portada y nada más. Mira las marcas
 *  del códec en el encabezado del mp4, que puede estar al principio o al final. */
export async function esHevc(file: Blob): Promise<boolean> {
  const MB = 1024 * 1024
  const pedazos = file.size <= 4 * MB ? [file] : [file.slice(0, 2 * MB), file.slice(file.size - 2 * MB)]
  for (const p of pedazos) {
    const t = new TextDecoder('latin1').decode(await p.arrayBuffer())
    // 'hvcC' es la configuración del códec: está siempre que el video sea HEVC.
    if (t.includes('hvcC') && /hvc1|hev1/.test(t)) return true
  }
  return false
}
