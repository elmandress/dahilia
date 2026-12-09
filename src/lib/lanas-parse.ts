// Lectura pura (sin red) de la página de una lana: JSON-LD, metas y listas de
// variantes de Tiendanube y WooCommerce. Separado de lanas-import.ts (que hace
// los pedidos y es server-only) para poder probarlo con HTML de ejemplo.
import type { Fiber, YarnColor } from '@/lib/lanas'

export const MAX_COLORES = 60

export function urlPermitida(raw: string): URL | null {
  let u: URL
  try { u = new URL(raw.trim()) } catch { return null }
  if (u.protocol !== 'https:') return null
  const h = u.hostname.toLowerCase()
  if (!h.includes('.') || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return null
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || h.startsWith('[')) return null
  return u
}

export function decodeEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"').replace(/&#0?34;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
}

export function absoluta(src: unknown, base: URL): string | null {
  if (typeof src !== 'string' || !src.trim()) return null
  try {
    const u = new URL(src.trim().startsWith('//') ? `https:${src.trim()}` : src.trim(), base)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString().replace(/^http:/, 'https:') : null
  } catch { return null }
}

export function primeraImagen(img: unknown, base: URL): string | null {
  if (Array.isArray(img)) return primeraImagen(img[0], base)
  if (img && typeof img === 'object') return absoluta((img as { url?: unknown; contentUrl?: unknown }).url ?? (img as { contentUrl?: unknown }).contentUrl, base)
  return absoluta(img, base)
}

export function precioNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null
  if (typeof v !== 'string') return null
  // "1.290,00" / "1290.00" / "$ 1.290"
  let s = v.replace(/[^\d.,]/g, '')
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  // "1.290" en Uruguay es mil doscientos noventa, no uno con veintinueve.
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  else s = s.replace(/,/g, '')
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : null
}

export function tipos(node: Record<string, unknown>): string[] {
  const t = node['@type']
  return (Array.isArray(t) ? t : [t]).map((x) => String(x))
}

export function nodosJsonLd(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m: RegExpExecArray | null
  const push = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(push)
    else if (x && typeof x === 'object') {
      const o = x as Record<string, unknown>
      out.push(o)
      if (o['@graph']) push(o['@graph'])
    }
  }
  while ((m = re.exec(html))) {
    try { push(JSON.parse(m[1].trim())) } catch { /* JSON-LD roto: se ignora */ }
  }
  return out
}

export function meta(html: string, prop: string): string | null {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop.replace(/[.:]/g, (c) => `\\${c}`)}["'][^>]*content=["']([^"']*)["']`, 'i')
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop.replace(/[.:]/g, (c) => `\\${c}`)}["']`, 'i')
  const m = re.exec(html) || re2.exec(html)
  return m ? decodeEntities(m[1]).trim() || null : null
}

/** "Algodón Mercerizado 100 g" → algodon. Primero lo más específico. */
export function adivinarFibra(texto: string): Fiber {
  const t = texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const lana = /\b(lana|merino|alpaca|mohair|oveja)\b/.test(t)
  const acr = /acril/.test(t)
  if (/trapillo|totora|t-?shirt yarn|cinta/.test(t)) return 'trapillo'
  if (lana && acr) return 'mezcla'
  if (/algodon|cotton|mercerizad/.test(t)) return 'algodon'
  if (lana) return 'lana'
  if (acr) return 'acrilico'
  return 'otra'
}

export function adivinarUnidad(texto: string): string | null {
  const m = /(\d{2,4})\s?(g|gr|grs|gramos)\b/i.exec(texto)
  return m ? `ovillo de ${m[1]} g` : null
}

/** Nombre del color: lo que sobra de "Lana X - Rosa viejo" o el atributo. */
export function limpiarColor(nombre: string, producto: string): string {
  let n = decodeEntities(nombre).trim()
  if (producto && n.toLowerCase().startsWith(producto.toLowerCase())) n = n.slice(producto.length)
  return n.replace(/^[\s\-–—:/|,]+/, '').replace(/\s+/g, ' ').trim()
}

export function agregarColor(lista: YarnColor[], name: string, image: string | null) {
  if (!name || name.length > 60 || lista.length >= MAX_COLORES) return
  const ya = lista.find((c) => c.name.toLowerCase() === name.toLowerCase())
  if (ya) { if (!ya.image_url && image) ya.image_url = image; return }
  lista.push({ name, image_url: image })
}

/** Variantes en atributos HTML: Tiendanube (data-variants) y WooCommerce
 *  (data-product_variations). Vienen como JSON con entidades HTML. */
export function variantesEnAtributos(html: string, base: URL, producto: string, colores: YarnColor[], precios: number[]) {
  for (const attr of ['data-variants', 'data-product_variations']) {
    const re = new RegExp(`${attr}=(["'])([\\s\\S]*?)\\1`, 'g')
    let m: RegExpExecArray | null
    while ((m = re.exec(html))) {
      let lista: unknown
      try { lista = JSON.parse(decodeEntities(m[2])) } catch { continue }
      if (!Array.isArray(lista)) continue
      for (const v of lista as Record<string, unknown>[]) {
        if (!v || typeof v !== 'object') continue
        const p = precioNum(v.price_number ?? v.display_price ?? v.price)
        if (p) precios.push(p)
        const img = absoluta(v.image_url ?? (v.image as { full_src?: unknown; src?: unknown } | undefined)?.full_src ?? (v.image as { src?: unknown } | undefined)?.src, base)
        // Tiendanube: option0..2. WooCommerce: attributes { attribute_pa_color: "rosa" }.
        const attrs = (v.attributes && typeof v.attributes === 'object') ? v.attributes as Record<string, unknown> : {}
        const colorAttr = Object.entries(attrs).find(([k]) => /colou?r|tono/i.test(k))?.[1]
        const nombre = (colorAttr ?? v.option0 ?? Object.values(attrs)[0]) as unknown
        if (typeof nombre === 'string' && nombre.trim()) agregarColor(colores, limpiarColor(nombre.replace(/-/g, colorAttr ? ' ' : '-'), producto), img)
      }
    }
  }
}

