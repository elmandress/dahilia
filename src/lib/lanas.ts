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
  /** Colores sin foto propia: en el sitio van como texto, no como círculo
   *  vacío (solo lo llena publicas(); el admin ve todos en colors). */
  otrosColores?: string[]
  about: string | null
  active: boolean
  sort_order: number
}

export const FIBERS: Fiber[] = ['algodon', 'lana', 'mezcla', 'acrilico', 'fantasia', 'trapillo', 'otra']

/** Para quien no sabe de lanas: lo mismo que la tabla de la nota "¿La lana
 *  pica?", en una línea por fibra. Cuidado textil general, no promesas. */
export const FIBER_INFO: Record<Fiber, { label: string; /** En tres palabras, al lado del nombre. */ breve: string; corto: string; abriga: string; pica: string; ideal: string }> = {
  algodon: {
    label: 'Algodón',
    breve: 'Fresco, no pica',
    corto: 'Fresco y suave, no pica. Se lava fácil y abriga poco.',
    abriga: 'Poco', pica: 'No',
    ideal: 'Tops, sets de verano, bolsos y prendas para piel sensible.',
  },
  lana: {
    label: 'Lana',
    breve: 'La que más abriga',
    corto: 'La que más abriga y mejor regula la temperatura. Se lava a mano con agua fría. A algunas pieles les pica; la merino, mucho menos.',
    abriga: 'Mucho', pica: 'Puede',
    ideal: 'Buzos y cardigans para el invierno de verdad.',
  },
  mezcla: {
    label: 'Mezclas',
    breve: 'Abriga y pica poco',
    corto: 'Dos fibras juntas, lo mejor de cada una. Con lana abriga y pica menos que la lana pura; con algodón queda suave y fácil de cuidar.',
    abriga: 'Medio a bastante', pica: 'Poco',
    ideal: 'Prendas de todos los días, de entretiempo a invierno.',
  },
  acrilico: {
    label: 'Acrílico',
    breve: 'Liviano, fácil de lavar',
    corto: 'Liviano, suave y no pica. Muchos colores y se lava fácil. Con punto cerrado abriga bien.',
    abriga: 'Medio', pica: 'No',
    ideal: 'Prendas de colores vivos y para quien no tolera la lana.',
  },
  fantasia: {
    label: 'Fantasía',
    breve: 'Con brillo o textura',
    corto: 'Hilados con brillo, textura o relieve: lurex, bouclé, chenille, lentejuelas. Le dan el toque especial a una prenda.',
    abriga: 'Según la fibra', pica: 'Casi nunca',
    ideal: 'Tops de fiesta, detalles, bordes y prendas para lucir.',
  },
  trapillo: {
    label: 'Trapillo y macramé',
    breve: 'Firme, para bolsos',
    corto: 'Tira de tela o cordón grueso y firme. Aguanta peso y mantiene la forma.',
    abriga: '—', pica: 'No',
    ideal: 'Bolsos, canastos y accesorios.',
  },
  otra: {
    // Incluye los hilados que la tienda no detalla por fibra (Simpson publica de
    // muchos solo gramaje, aguja y temporada): no se les inventa una.
    label: 'Más opciones',
    breve: 'Para probar otras',
    corto: 'Hilados especiales y de temporada que no vienen detallados por fibra. En cada uno ves el grosor y para qué época es; cómo se sienten y cómo se cuidan, preguntame.',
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
    return publicas(LANAS_RESPALDO.map(normalizeYarn))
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
  return publicas((data ?? []).map((r) => normalizeYarn(r as Record<string, unknown>)))
}

/** Lo que se muestra en el sitio: activas, sin amigurumi, las favoritas
 *  primero, y en los círculos solo los colores con foto propia (Mati 13/12:
 *  "tenés que tener la foto para cada color"); el resto, como texto. */
function publicas(lista: Yarn[]): Yarn[] {
  return ordenarLanas(lista.filter((y) => y.active && !esAmigurumi(y))).map((y) => ({
    ...y,
    id: idPublico(y.id),
    about: sinLaneria(y.about),
    colors: y.colors.filter((c) => c.image_url),
    otrosColores: y.colors.filter((c) => !c.image_url).map((c) => c.name),
  }))
}

/** El id del respaldo es "balitex:18079" y se veía en la URL de /encargo.
 *  Un id neutro y estable (el mismo en /lanas, el armador y los links). Los
 *  de la base son uuid y pasan igual. */
function idPublico(id: string): string {
  if (!id.includes(':')) return id
  let h = 5381
  for (let i = 0; i < id.length; i++) h = ((h << 5) + h + id.charCodeAt(i)) >>> 0
  return `l${h.toString(36)}`
}

/** Sin mencionar a la lanería (Mati 13/12: "no aclares de qué local son"):
 *  los textos importados dicen "(la lanería la recomienda para bebé)". */
function sinLaneria(t: string | null): string | null {
  if (!t) return t
  return t
    .replace(/\(la laner[ií]a la recomienda para beb[eé]\)/gi, '(apta para bebé)')
    .replace(/la laner[ií]a/gi, 'el fabricante')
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

// ── Orden: las que Anush usa de verdad y las que mejor van con cada prenda ──
// Mati, 13/12/2026: "siempre compra Sole, a veces Merino, a veces Ecosoft; el
// resto no tanto; las de amigurumi no". Las favoritas van primero en /lanas y
// en el armador, y según la prenda suben las fibras que le quedan mejor.

const FAVORITAS: [RegExp, number][] = [
  [/^sole\b/i, 100],
  [/^(?!.*vell[oó]n).*merino/i, 70],
  [/ecosoft/i, 60],
]

/** Las de amigurumi (muñequitos) no son para ropa: no se ofrecen. */
export function esAmigurumi(y: Pick<Yarn, 'name'>): boolean {
  return /amigurumi|gurumi|amigo|\bbaly\b|\bpuff\b/i.test(y.name)
}

/** El cartelito de las que Anush más usa. Solo Sole es «la que más uso»: Merino y
 *  Ecosoft las usa a veces (Mati, 13/12 y 27/12/2026). Las demás, sin cartel. */
export function cartelDe(y: Pick<Yarn, 'name'>): string | null {
  const i = FAVORITAS.findIndex(([re]) => re.test(y.name))
  return i < 0 ? null : i === 0 ? 'La que más uso' : 'También la uso'
}

/** Una de las que Anush usa. */
export function esFavorita(y: Pick<Yarn, 'name'>): boolean {
  return FAVORITAS.some(([re]) => re.test(y.name))
}

export type UsoPrenda = 'verano' | 'abrigo' | 'bolso' | null

/** Para qué es la prenda, por su categoría y su nombre. */
export function usoDePrenda(texto: string | null | undefined): UsoPrenda {
  const t = (texto ?? '').toLowerCase()
  if (/bolso|tote|cartera|canasto|bag/.test(t)) return 'bolso'
  if (/sweater|buzo|cardigan|saco|chaleco|poncho|bufanda|gorro|guante|calentador|campera|abrigo/.test(t)) return 'abrigo'
  if (/top|set|conjunto|bikini|playa|falda|vestido|bandana|choker|chocker|musculosa|verano|accesorio/.test(t)) return 'verano'
  return null
}

/** Cuánto conviene ofrecer esta lana primero (más alto = antes). */
export function puntajeLana(y: Yarn, uso: UsoPrenda = null): number {
  let p = FAVORITAS.find(([re]) => re.test(y.name))?.[1] ?? 0
  const g = grosorDe(y.specs)?.label
  const temp = temporadaDe(y.specs)
  if (uso === 'verano') {
    // Una lana de abrigo en un top no va, aunque sea favorita.
    p += { algodon: 45, fantasia: 20, mezcla: 0, acrilico: 5, lana: -80, trapillo: -40, otra: 0 }[y.fiber]
    if (temp === 'Para verano') p += 10
    if (g === 'Fino' || g === 'Medio') p += 10
  } else if (uso === 'abrigo') {
    p += { lana: 45, mezcla: 35, acrilico: 20, algodon: 0, fantasia: -5, trapillo: -20, otra: 5 }[y.fiber]
    if (temp === 'Para invierno') p += 10
    if (g === 'Medio' || g === 'Grueso') p += 10
  } else if (uso === 'bolso') {
    p += { trapillo: 45, algodon: 35, mezcla: 10, acrilico: 10, fantasia: 0, lana: -80, otra: 0 }[y.fiber]
  }
  // Más colores = línea que la lanería mantiene y más para elegir.
  return p + Math.min(y.colors.length, 40) / 4
}

/** Ordena de la más conveniente a la menos (estable ante empates). */
export function ordenarLanas<T extends Yarn>(lanas: T[], uso: UsoPrenda = null): T[] {
  return lanas
    .map((y, i) => ({ y, i, p: puntajeLana(y, uso) }))
    .sort((a, b) => b.p - a.p || a.i - b.i)
    .map((x) => x.y)
}

// ── Para quien no sabe de lanas (27/12/2026) ───────────────────────
// SIAR: "recomendá una, o un par, para que aprenda". Son las que Anush usa más el
// acrílico antipilling, que es de lo que están hechos sus cardigans Amour y Spring
// (campo material de las prendas). Cuál de cada marca, por confirmar con Anush. La
// "Merino 50" no va: es mitad acrílico. El resto, en "Ver todas".
const PARA_EMPEZAR: [RegExp, string][] = [
  [/^sole\b/i, 'Algodón. Fresca y suave, no pica. Sirve casi todo el año.'],
  [/^lana merino worsted/i, 'Lana merino. La que más abriga, y pica mucho menos que la lana común.'],
  [/^ecosoft/i, 'Casi todo algodón reciclado. Fresca, mate y con cuerpo. No pica.'],
  [/^fidelio/i, 'Acrílico que no hace pelotitas. Liviano, no pica y se lava fácil.'],
  [/^trapillo/i, 'Tira de tela gruesa. Firme y resistente, para que el bolso no se deforme.'],
]

/** Hasta cuatro lanas para arrancar, la primera es la que mejor le va a la prenda.
 *  Con pocas de estas entre las habilitadas, se completa con las de arriba del orden.
 *  `deAnush`: las que eligió en Vidriera (sus id), en su orden. Reemplazan a las de acá,
 *  menos en un bolso, que arranca igual por el trapillo. */
export function paraEmpezar(lanas: Yarn[], uso: UsoPrenda = null, primero?: string | null, deAnush: string[] = []): { yarn: Yarn; dice: string }[] {
  const conColor = lanas.filter((y) => y.colors.length > 0)
  let elegidas = PARA_EMPEZAR.flatMap(([re, dice]) => {
    if (re.test('trapillo') && uso !== 'bolso') return []
    const yarn = ordenarLanas(conColor.filter((y) => re.test(y.name)), uso)[0]
    // Una lana de abrigo no se recomienda para un top, ni un algodón fino de tela para un buzo.
    return yarn && puntajeLana({ ...yarn, name: '' }, uso) >= 0 ? [{ yarn, dice }] : []
  })
  const orden = ordenarLanas(elegidas.map((x) => x.yarn), uso)
  elegidas.sort((a, b) => orden.indexOf(a.yarn) - orden.indexOf(b.yarn))
  const suyas = deAnush.flatMap((id) => lanas.find((y) => y.id === id && puntajeLana({ ...y, name: '' }, uso) >= 0) ?? [])
  if (suyas.length > 0) {
    const trapillo = uso === 'bolso' ? elegidas.filter((x) => /^trapillo/i.test(x.yarn.name) && !suyas.includes(x.yarn)) : []
    elegidas = [...trapillo, ...suyas.map((yarn) => ({ yarn, dice: PARA_EMPEZAR.find(([re]) => re.test(yarn.name))?.[1] ?? FIBER_INFO[yarn.fiber].corto }))]
  }
  const dest = primero ? lanas.find((y) => y.id === primero) : undefined
  const lista = dest ? [{ yarn: dest, dice: elegidas.find((x) => x.yarn.id === dest.id)?.dice ?? FIBER_INFO[dest.fiber].corto }, ...elegidas.filter((x) => x.yarn.id !== dest.id)] : elegidas
  if (lista.length < 2) for (const y of ordenarLanas(lanas, uso)) if (lista.length < 3 && !lista.some((x) => x.yarn.id === y.id)) lista.push({ yarn: y, dice: FIBER_INFO[y.fiber].corto })
  return lista.slice(0, 4)
}

/** "Para tops, sets de playa y prendas caladas": lo que dice su ficha o, si no, su tipo. */
export function paraQue(y: Pick<Yarn, 'about' | 'fiber'>): string {
  const m = /Ideal para ([^.]+)\./i.exec(y.about ?? '')
  return m ? `Para ${m[1]}.` : `Para ${FIBER_INFO[y.fiber].ideal.charAt(0).toLowerCase()}${FIBER_INFO[y.fiber].ideal.slice(1)}`
}
