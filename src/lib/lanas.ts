// Catálogo de lanas para encargos (database/lanas-2026-12.sql).
//
// Anush le pasaba a cada clienta fotos y opciones de lana por mensaje, una por
// una. Esto las deja en /lanas y en el armador de /encargo: foto, colores, para
// qué sirve cada fibra explicado simple y cuánto suma a la prenda.
//
// Cuánto suma NUNCA es un número inventado: sale del precio real de la tienda
// y de cuánta lana lleva la prenda, los dos cargados por Anush en /admin/lanas.
// Si falta cualquiera de los dos, no se muestra monto.

import { createClient } from '@/lib/supabase/public'

export interface YarnColor {
  name: string
  image_url?: string | null
  hex?: string | null
  /** Código de la tienda ("29"), para pedirla sin confusión. */
  code?: string | null
}

export type Fiber = 'algodon' | 'lana' | 'mezcla' | 'acrilico' | 'fantasia' | 'trapillo' | 'otra'

export interface Yarn {
  id: string
  name: string
  brand: string | null
  store_name: string | null
  source_url: string | null
  fiber: Fiber
  unit_label: string | null
  /** Ficha técnica corta: "100% acrílico · 100 g · 280 m". */
  specs: string | null
  price_uyu: number | null
  price_checked_at: string | null
  image_url: string | null
  colors: YarnColor[]
  about: string | null
  active: boolean
  sort_order: number
}

export const FIBERS: Fiber[] = ['algodon', 'lana', 'mezcla', 'acrilico', 'fantasia', 'trapillo', 'otra']

/** Para quien no sabe de lanas: lo mismo que la tabla de la nota "¿La lana
 *  pica?", en una línea por fibra. Cuidado textil general, no promesas. */
export const FIBER_INFO: Record<Fiber, { label: string; corto: string; abriga: string; pica: string; ideal: string }> = {
  algodon: {
    label: 'Algodón',
    corto: 'Fresco y suave, no pica. Se lava fácil y abriga poco.',
    abriga: 'Poco', pica: 'No',
    ideal: 'Tops, sets de verano, bolsos y prendas para piel sensible.',
  },
  lana: {
    label: 'Lana',
    corto: 'La que más abriga y mejor regula la temperatura. Se lava a mano con agua fría. A algunas pieles les pica; la merino, mucho menos.',
    abriga: 'Mucho', pica: 'Puede',
    ideal: 'Buzos y cardigans para el invierno de verdad.',
  },
  mezcla: {
    label: 'Mezclas',
    corto: 'Dos fibras juntas, lo mejor de cada una. Con lana abriga y pica menos que la lana pura; con algodón queda suave y fácil de cuidar.',
    abriga: 'Medio a bastante', pica: 'Poco',
    ideal: 'Prendas de todos los días, de entretiempo a invierno.',
  },
  acrilico: {
    label: 'Acrílico',
    corto: 'Liviano, suave y no pica. Muchos colores y se lava fácil. Con punto cerrado abriga bien.',
    abriga: 'Medio', pica: 'No',
    ideal: 'Prendas de colores vivos y para quien no tolera la lana.',
  },
  fantasia: {
    label: 'Fantasía',
    corto: 'Hilados con brillo, textura o relieve: lurex, bouclé, chenille, lentejuelas. Le dan el toque especial a una prenda.',
    abriga: 'Según la fibra', pica: 'Casi nunca',
    ideal: 'Tops de fiesta, detalles, bordes y prendas para lucir.',
  },
  trapillo: {
    label: 'Trapillo y macramé',
    corto: 'Tira de tela o cordón grueso y firme. Aguanta peso y mantiene la forma.',
    abriga: '—', pica: 'No',
    ideal: 'Bolsos, canastos y accesorios.',
  },
  otra: {
    // Incluye los hilados que la tienda no detalla por fibra (Simpson publica de
    // muchos solo gramaje, aguja y temporada): no se les inventa una.
    label: 'Más opciones',
    corto: 'Hilados especiales y de temporada que la lanería no detalla por fibra. En cada uno ves el grosor y para qué época es; cómo se sienten y cómo se cuidan, preguntame.',
    abriga: 'Según la temporada', pica: 'Preguntame',
    ideal: 'Probar texturas y colores distintos.',
  },
}

export function fiberLabel(f: string | null | undefined): string {
  return FIBER_INFO[(f as Fiber) in FIBER_INFO ? (f as Fiber) : 'otra'].label
}

/** Lo que llega de la base, saneado: colores siempre como lista y precio número. */
export function normalizeYarn(row: Record<string, unknown>): Yarn {
  const colors = Array.isArray(row.colors) ? (row.colors as unknown[]) : []
  const price = row.price_uyu == null ? null : Number(row.price_uyu)
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    brand: (row.brand as string) || null,
    store_name: (row.store_name as string) || null,
    source_url: (row.source_url as string) || null,
    fiber: (FIBERS as string[]).includes(String(row.fiber)) ? (row.fiber as Fiber) : 'otra',
    unit_label: (row.unit_label as string) || null,
    specs: (row.specs as string) || null,
    price_uyu: price != null && Number.isFinite(price) && price > 0 ? price : null,
    price_checked_at: (row.price_checked_at as string) || null,
    image_url: (row.image_url as string) || null,
    colors: colors
      .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object' && typeof (c as { name?: unknown }).name === 'string')
      .map((c) => ({ name: String(c.name), image_url: (c.image_url as string) || null, hex: (c.hex as string) || null, code: (c.code as string) || null })),
    about: (row.about as string) || null,
    active: row.active !== false,
    sort_order: Number(row.sort_order ?? 100),
  }
}

/**
 * Las lanas activas. `strict`: si la base falla, lanza (para /lanas, que no
 * debe quedar cacheada como vacía). Sin strict devuelve [] y el armador de
 * /encargo sigue andando sin el paso de la lana.
 */
async function respaldo(): Promise<Yarn[]> {
  try {
    const { LANAS_RESPALDO } = await import('./lanas-respaldo')
    return LANAS_RESPALDO.map(normalizeYarn)
  } catch {
    return []
  }
}

// strict quedó por compatibilidad: con el respaldo, ninguna página tiene que
// lanzar ni quedar vacía por un error de la base.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function getYarns({ strict = false }: { strict?: boolean } = {}): Promise<Yarn[]> {
  const { data, error } = await createClient()
    .from('yarns')
    .select('*')
    .eq('active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
  if (error) {
    // Tabla todavía no creada (SQL sin correr) o base caída: el catálogo de las
    // tiendas pilares desde el JSON del repo, ya ordenado (src/content).
    // Así /lanas no queda en 404 cacheado ni el armador sin lanas.
    if (!(/yarns|relation|schema cache/i.test(error.message) && /exist|find/i.test(error.message))) {
      console.error('getYarns: la base no respondió, se usa el respaldo', error.message)
    }
    return respaldo()
  }
  return (data ?? []).map((r) => normalizeYarn(r as Record<string, unknown>))
}

/**
 * Cuánto suma elegir `yarn` en una prenda que lleva `units` ovillos de la lana
 * `base`. null = no hay datos para calcularlo (no se muestra monto). 0 = no
 * suma. Redondeado hacia arriba a la decena.
 */
export function yarnExtraCost(yarn: Pick<Yarn, 'id' | 'price_uyu'>, units: number | null | undefined, base: Pick<Yarn, 'id' | 'price_uyu'> | null | undefined): number | null {
  if (!base || !units || units <= 0) return null
  if (yarn.id === base.id) return 0
  if (yarn.price_uyu == null || base.price_uyu == null) return null
  const diff = (yarn.price_uyu - base.price_uyu) * units
  if (diff <= 0) return 0
  return Math.ceil(diff / 10) * 10
}

export interface ProductYarn { product_id: string; yarn_id: string; extra_uyu: number | null }

/** Qué lanas se ofrecen en cada prenda (/admin/lanas). [] si la tabla no
 *  existe o la base falla: el armador ofrece todas y calcula con la fórmula. */
export async function getProductYarns(): Promise<ProductYarn[]> {
  const { data, error } = await createClient().from('product_yarns').select('product_id, yarn_id, extra_uyu')
  if (error) return []
  return (data ?? []).map((r) => ({
    product_id: String(r.product_id),
    yarn_id: String(r.yarn_id),
    extra_uyu: r.extra_uyu == null ? null : Number(r.extra_uyu),
  }))
}

// ── Grosor y temporada, para quien no sabe de lanas ────────────────
// Salen de la ficha técnica de la tienda ("aguja 6 - 7 mm", "otoño -
// invierno"): no se inventan. Sin aguja publicada, no se muestra grosor.

export interface Grosor { label: string; para: string }

export const GROSORES: { hasta: number; g: Grosor }[] = [
  { hasta: 3.25, g: { label: 'Fino', para: 'Prendas livianas y caladas, para el calor. Lleva más puntos, así que más horas de tejido.' } },
  { hasta: 5.25, g: { label: 'Medio', para: 'El más versátil: tops, cardigans y buzos de entretiempo.' } },
  { hasta: 8, g: { label: 'Grueso', para: 'Abriga y tiene textura marcada. Ideal para buzos y bufandas de invierno.' } },
  { hasta: Infinity, g: { label: 'Muy grueso', para: 'Piezas XL, súper abrigadas y con mucho cuerpo.' } },
]

/** Grosor a partir de la aguja recomendada (la primera medida de "aguja …"). */
export function grosorDe(specs: string | null | undefined): Grosor | null {
  if (!specs) return null
  const m = /aguja\s+(m[aá]s de\s+)?(\d+(?:[.,]\d+)?)/i.exec(specs)
  if (!m) return null
  const mm = Number(m[2].replace(',', '.')) + (m[1] ? 1 : 0)
  if (!Number.isFinite(mm) || mm <= 0) return null
  return GROSORES.find((x) => mm <= x.hasta)!.g
}

/** "Para invierno" / "Para verano", si la tienda lo dice. */
export function temporadaDe(specs: string | null | undefined): string | null {
  if (!specs) return null
  if (/oto[ñn]o|invierno/i.test(specs)) return 'Para invierno'
  if (/primavera|verano/i.test(specs)) return 'Para verano'
  return null
}
