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
}

export type Fiber = 'algodon' | 'lana' | 'mezcla' | 'acrilico' | 'trapillo' | 'otra'

export interface Yarn {
  id: string
  name: string
  brand: string | null
  store_name: string | null
  source_url: string | null
  fiber: Fiber
  unit_label: string | null
  price_uyu: number | null
  price_checked_at: string | null
  image_url: string | null
  colors: YarnColor[]
  about: string | null
  active: boolean
  sort_order: number
}

export const FIBERS: Fiber[] = ['algodon', 'lana', 'mezcla', 'acrilico', 'trapillo', 'otra']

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
    label: 'Mezcla',
    corto: 'Lana con acrílico: abriga como la lana, se cuida más fácil y pica menos.',
    abriga: 'Bastante', pica: 'Poco',
    ideal: 'Buzos y cardigans de todos los días.',
  },
  acrilico: {
    label: 'Acrílico',
    corto: 'Liviano, suave y no pica. Muchos colores y se lava fácil. Con punto cerrado abriga bien.',
    abriga: 'Medio', pica: 'No',
    ideal: 'Prendas de colores vivos y para quien no tolera la lana.',
  },
  trapillo: {
    label: 'Trapillo',
    corto: 'Tira de tela, gruesa y firme. Aguanta peso y mantiene la forma.',
    abriga: '—', pica: 'No',
    ideal: 'Bolsos, canastos y accesorios.',
  },
  otra: {
    label: 'Otras fibras',
    corto: 'Hilados especiales: preguntame cómo se sienten y cómo se cuidan.',
    abriga: '—', pica: '—',
    ideal: 'Detalles y prendas especiales.',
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
    price_uyu: price != null && Number.isFinite(price) && price > 0 ? price : null,
    price_checked_at: (row.price_checked_at as string) || null,
    image_url: (row.image_url as string) || null,
    colors: colors
      .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object' && typeof (c as { name?: unknown }).name === 'string')
      .map((c) => ({ name: String(c.name), image_url: (c.image_url as string) || null, hex: (c.hex as string) || null })),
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
export async function getYarns({ strict = false }: { strict?: boolean } = {}): Promise<Yarn[]> {
  const { data, error } = await createClient()
    .from('yarns')
    .select('*')
    .eq('active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
  if (error) {
    // Tabla todavía no creada (el SQL no se corrió): no es una caída.
    if (/yarns|relation|schema cache/i.test(error.message) && /exist|find/i.test(error.message)) return []
    if (strict) throw error
    console.error('getYarns', error.message)
    return []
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
