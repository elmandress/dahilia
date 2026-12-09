import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { mediaPath, STORAGE_CACHE_SECONDS } from '@/lib/media'
import type { Fiber, YarnColor } from '@/lib/lanas'
import { urlPermitida, decodeEntities, absoluta, primeraImagen, precioNum, tipos, nodosJsonLd, meta, adivinarFibra, adivinarUnidad, limpiarColor, agregarColor, variantesEnAtributos } from '@/lib/lanas-parse'

export { urlPermitida, adivinarFibra }

// Lee la página de una lana en la tienda donde Anush la compra y devuelve lo
// que hace falta para la ficha: nombre, marca, precio, foto y colores.
//
// Las tiendas de lana uruguayas usan casi todas Tiendanube, Shopify o
// WooCommerce, y las tres publican sus datos de dos formas que se pueden leer
// sin adivinar: el JSON-LD de Product (lo que Google lee) y la lista de
// variantes de cada plataforma (donde están los colores con su foto). Si una
// página no tiene ninguna de las dos, se completa a mano en el admin.
//
// Solo lo llama el admin (server action con getAdminUser). Aun así, solo se
// aceptan URLs https a dominios públicos: nada de IPs ni nombres internos.

export interface LanaLeida {
  name: string
  brand: string | null
  store_name: string
  source_url: string
  fiber: Fiber
  unit_label: string | null
  price_uyu: number | null
  image_url: string | null
  colors: YarnColor[]
  /** Qué se pudo leer, para que el admin sepa qué revisar. */
  avisos: string[]
}

const MAX_HTML = 3_000_000
const MAX_FOTO = 6_000_000

async function traer(url: string, max: number): Promise<Response> {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(12_000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lector-de-lanas/1.0)', Accept: 'text/html,application/json,image/*;q=0.9,*/*;q=0.5' },
  })
  if (!res.ok) throw new Error(`La página respondió ${res.status}.`)
  const len = Number(res.headers.get('content-length') || 0)
  if (len > max) throw new Error('La página es demasiado grande.')
  // Una redirección no puede llevar a un destino que no se aceptaría directo.
  if (res.url && !urlPermitida(res.url)) throw new Error('La página redirige a una dirección no permitida.')
  return res
}

/** Shopify publica /products/<handle>.js con variantes y fotos. */
async function variantesShopify(u: URL, producto: string, colores: YarnColor[], precios: number[]) {
  const m = /\/products\/([^/?#]+)/.exec(u.pathname)
  if (!m) return
  const res = await traer(`${u.origin}/products/${m[1]}.js`, MAX_HTML).catch(() => null)
  if (!res) return
  const data = await res.json().catch(() => null) as null | {
    options?: { name?: string }[] | string[]
    variants?: { option1?: string; option2?: string; option3?: string; price?: number; featured_image?: { src?: string } }[]
  }
  if (!data?.variants) return
  const nombres = (data.options ?? []).map((o) => (typeof o === 'string' ? o : o?.name ?? ''))
  let idx = nombres.findIndex((n) => /colou?r|tono/i.test(n))
  if (idx < 0) idx = 0
  for (const v of data.variants) {
    if (typeof v.price === 'number' && v.price > 0) precios.push(v.price / 100)
    const nombre = [v.option1, v.option2, v.option3][idx]
    if (nombre) agregarColor(colores, limpiarColor(nombre, producto), absoluta(v.featured_image?.src, u))
  }
}

export async function leerLanaDeTienda(raw: string): Promise<LanaLeida> {
  const u = urlPermitida(raw)
  if (!u) throw new Error('Pegá el link completo de la página de la lana (https://…).')
  const res = await traer(u.toString(), MAX_HTML)
  const html = (await res.text()).slice(0, MAX_HTML)
  const avisos: string[] = []

  const nodos = nodosJsonLd(html)
  const prod = nodos.find((n) => tipos(n).some((t) => /^(Product|ProductGroup)$/.test(t))) ?? null

  const name = decodeEntities(String(prod?.name ?? meta(html, 'og:title') ?? '')).trim()
  const brandRaw = prod?.brand
  const brand = typeof brandRaw === 'string' ? brandRaw : (brandRaw && typeof brandRaw === 'object' ? String((brandRaw as { name?: unknown }).name ?? '') : '')
  const image = primeraImagen(prod?.image, u) ?? absoluta(meta(html, 'og:image'), u)

  const precios: number[] = []
  const colores: YarnColor[] = []
  let monedaAjena = false

  // Precio del JSON-LD: offers puede ser objeto, lista o AggregateOffer.
  const offers = prod?.offers
  for (const o of (Array.isArray(offers) ? offers : offers ? [offers] : []) as Record<string, unknown>[]) {
    const cur = String(o.priceCurrency ?? '').toUpperCase()
    if (cur && cur !== 'UYU') { monedaAjena = true; continue }
    const p = precioNum(o.lowPrice ?? o.price)
    if (p) precios.push(p)
  }
  // ProductGroup: las variantes con su color y foto.
  for (const v of (Array.isArray(prod?.hasVariant) ? prod!.hasVariant : []) as Record<string, unknown>[]) {
    const nombre = typeof v.color === 'string' ? v.color : typeof v.name === 'string' ? limpiarColor(v.name, name) : ''
    agregarColor(colores, nombre, primeraImagen(v.image, u))
    const vo = v.offers as Record<string, unknown> | undefined
    const p = precioNum(vo?.price)
    if (p && (!vo?.priceCurrency || String(vo.priceCurrency).toUpperCase() === 'UYU')) precios.push(p)
  }

  variantesEnAtributos(html, u, name, colores, precios)
  if (/cdn\.shopify\.com|Shopify\.shop/.test(html)) await variantesShopify(u, name, colores, precios)

  if (precios.length === 0 && !monedaAjena) {
    const cur = (meta(html, 'product:price:currency') ?? '').toUpperCase()
    const p = precioNum(meta(html, 'product:price:amount'))
    if (p && (!cur || cur === 'UYU')) precios.push(p)
  }

  const price = precios.length ? Math.min(...precios) : null
  if (!name) avisos.push('No encontré el nombre: escribilo a mano.')
  if (price == null) avisos.push(monedaAjena ? 'El precio está en otra moneda: cargalo en pesos a mano.' : 'No encontré el precio: cargalo a mano.')
  if (!image) avisos.push('No encontré la foto principal.')
  if (colores.length === 0) avisos.push('No encontré la lista de colores: agregalos a mano.')

  const texto = `${name} ${prod?.description ?? meta(html, 'og:description') ?? ''}`
  return {
    name,
    brand: brand.trim() || null,
    store_name: u.hostname.replace(/^www\./, ''),
    source_url: u.toString(),
    fiber: adivinarFibra(texto),
    unit_label: adivinarUnidad(texto),
    price_uyu: price,
    image_url: image,
    colors: colores,
    avisos,
  }
}

/** Solo el precio, para "Actualizar precios". null = no se pudo leer. */
export async function leerPrecio(raw: string): Promise<number | null> {
  try { return (await leerLanaDeTienda(raw)).price_uyu } catch { return null }
}

const TIPOS_FOTO: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif' }

/**
 * Copia una foto de la tienda al bucket `media` y devuelve la URL propia. La
 * CSP no deja mostrar fotos de otros dominios, y así no se rompen si la tienda
 * cambia su página. Una foto que ya es del storage pasa sin copiarse.
 */
export async function copiarFoto(supabase: SupabaseClient, src: string, hint: string): Promise<string | null> {
  // Ya propia: del storage, o de public/lanas (import de las tiendas pilares).
  if (/supabase\.co\/storage\//.test(src) || /^\/lanas\/[\w\-/.]+$/.test(src)) return src
  if (!urlPermitida(src)) return null
  try {
    const res = await traer(src, MAX_FOTO)
    const tipo = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    const ext = TIPOS_FOTO[tipo]
    if (!ext) return null
    const buf = new Uint8Array(await res.arrayBuffer())
    if (buf.byteLength === 0 || buf.byteLength > MAX_FOTO) return null
    const path = mediaPath('lanas', hint, `f.${ext}`)
    const { error } = await supabase.storage.from('media').upload(path, buf, {
      cacheControl: STORAGE_CACHE_SECONDS, contentType: tipo, upsert: false,
    })
    if (error) { console.error('copiarFoto', error.message); return null }
    return supabase.storage.from('media').getPublicUrl(path).data.publicUrl
  } catch (e) {
    console.error('copiarFoto', e instanceof Error ? e.message : e)
    return null
  }
}
