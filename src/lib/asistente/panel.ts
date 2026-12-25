import type { Category, Discount, Product } from '@/lib/types'
import { sortSizes, isUnicoLabel, isReadyToShip } from '@/lib/types'
import { parseMoneyUYU } from '@/lib/parse-money'
import * as N from './nucleo.mjs'

// La tienda como la ve el ayudante de Anush, y la traducción de vuelta: de "así
// quedaría" a las filas que hay que escribir en la base. Puro a propósito.
export type Costo = { product_id: string; labor_hours: number | string | null; materials_cost_uyu: number | null; margin_pct?: number | string | null }
export type Crudo = { products: Product[]; categories: Category[]; discounts: Discount[]; settings: Record<string, string | null>; costos: Costo[] }
export type Fila = { tabla: string; id: string; campo: string; antes: string | null; despues: string | null }
export type Vista = { que: string; antes: string; despues: string }
type Talle = { n: string; p: number | null }
type Prenda = { s: string; n: string; p: number; c: string; m: string; pl: number[]; agotada: boolean; oculta: boolean; t: Talle[]; d: string; v: string; desc: number; et: string; f: string; co?: { h: number; m: number; margen?: number; fijo: boolean } }
export type Tienda = { web: true; prods: Prenda[]; orden: string[]; nuevo: string[]; cats: string[][]; textos: Record<string, string>; mostrar: Record<string, boolean>; barra: string; envio_gratis: number; numeros: { tarifa: number; margen: number; empaque: number; comision: number } }

/** Los mismos valores con los que abre la calculadora del panel (PriceTools). */
export const NUMEROS = { tarifa: 150, margen: 15, empaque: 40, comision: 0 }
const BARRAS = N.BARRAS as Record<string, string[]>
// El aviso del taller está apagado salvo 'true'; los otros dos, prendidos salvo 'false' (igual que la web).
const prendido = (k: string, v?: string | null) => (k === 'atelier_note_enabled' ? v === 'true' : v !== 'false')

export function panelDesde(c: Crudo): Tienda {
  const costos = new Map(c.costos.map((x) => [x.product_id, x])), s = c.settings
  const prods = [...c.products].sort((a, b) => a.sort_order - b.sort_order).map((p): Prenda => {
    const k = costos.get(p.id), h = Number(k?.labor_hours), unico = p.sizes?.find((t) => isUnicoLabel(t.size))
    return {
      s: p.slug, n: p.name, p: unico?.price_uyu || p.base_price_uyu || Math.min(...(p.sizes ?? []).map((t) => t.price_uyu || Infinity)), c: p.category?.slug ?? '', m: p.material ?? '',
      pl: isReadyToShip(p) ? [0, 0] : [Math.max(1, p.lead_time_weeks_min || 0), Math.max(1, p.lead_time_weeks_min || 0, p.lead_time_weeks_max || 0)],
      agotada: p.status === 'soldout', oculta: p.status === 'draft',
      t: sortSizes(p.sizes).filter((t) => !isUnicoLabel(t.size)).map((t) => ({ n: t.size, p: t.price_uyu || null })),
      d: p.description ?? '', v: '', desc: p.discount_active ? p.discount_percent || 0 : 0, et: p.badge ?? '', f: '',
      ...(k && h > 0 && k.materials_cost_uyu != null ? { co: { h, m: k.materials_cost_uyu, ...(k.margin_pct != null ? { margen: Number(k.margin_pct) } : {}), fijo: false } } : {}),
    }
  }).filter((p) => Number.isFinite(p.p))
  return {
    web: true, prods, orden: prods.map((p) => p.s), nuevo: [], cats: c.categories.map((x) => [x.slug, x.name]),
    textos: Object.fromEntries(Object.keys(N.TEXTOS).map((k) => [k, s[k] ?? ''])),
    mostrar: Object.fromEntries(Object.keys(N.MOSTRAR).map((k) => [k, prendido(k, s[k])])),
    barra: Object.keys(BARRAS).find((k) => BARRAS[k][0].toLowerCase() === (s.promo_bar_bg || '#000000').toLowerCase()) ?? 'otro color',
    envio_gratis: parseMoneyUYU(s.free_shipping_threshold ?? '') ?? 0, numeros: NUMEROS,
  }
}

const txt = (v: unknown) => (v == null || v === '' ? null : String(v))
/** Qué filas hay que escribir para pasar de E0 a E1. "antes" sale de la base, no de E0. */
export function filasDe(c: Crudo, E0: Tienda, E1: Tienda): Fila[] {
  const F: Fila[] = [], uno = new Map(c.products.map((p) => [p.slug, p])), cat = new Map(c.categories.map((x) => [x.slug, x.id]))
  const pon = (tabla: Fila['tabla'], id: string, campo: string, antes: unknown, despues: unknown) => { const a = antes == null ? null : String(antes), d = despues == null ? null : String(despues); if (a !== d) F.push({ tabla, id, campo, antes: a, despues: d }) }
  for (const p of E1.prods) {
    const v = E0.prods.find((x) => x.s === p.s), r = uno.get(p.s); if (!v || !r) continue
    const campo = (k: string, d: unknown) => pon('products', r.id, k, (r as unknown as Record<string, unknown>)[k], d)
    if (p.n !== v.n) campo('name', p.n)
    if (p.d !== v.d) campo('description', txt(p.d))
    if (p.m !== v.m) campo('material', txt(p.m))
    if (p.et !== v.et) campo('badge', txt(p.et))
    if (p.c !== v.c) campo('category_id', cat.get(p.c))
    if (p.oculta !== v.oculta || p.agotada !== v.agotada) campo('status', p.oculta ? 'draft' : p.agotada ? 'soldout' : 'active')
    if (p.pl.join() !== v.pl.join()) { campo('lead_time_weeks_min', p.pl[0]); campo('lead_time_weeks_max', p.pl[1]); if (p.pl[1] === 0 && r.is_custom_only) campo('is_custom_only', false) }
    if (p.desc !== v.desc) { campo('discount_percent', p.desc); campo('discount_active', p.desc > 0) }
    if (p.p !== v.p) { campo('base_price_uyu', p.p); for (const t of r.sizes ?? []) if (isUnicoLabel(t.size) && t.price_uyu != null) pon('product_sizes', t.id, 'price_uyu', t.price_uyu, p.p) }
    for (const t of p.t) { const a = v.t.find((x) => x.n === t.n), f = r.sizes?.find((x) => x.size === t.n); if (a && f && a.p !== t.p) pon('product_sizes', f.id, 'price_uyu', f.price_uyu, t.p) }
  }
  // El orden se escribe solo en las que se ven: un borrador se queda en 0 y, al publicarlo, aparece primero, como hoy.
  if (E1.orden.join() !== E0.orden.join()) E1.orden.filter((s) => !E1.prods.find((p) => p.s === s)?.oculta).forEach((s, i) => { const r = uno.get(s); if (r) pon('products', r.id, 'sort_order', r.sort_order, i + 1) })
  const aj = (k: string, d: string) => { const a = Object.hasOwn(c.settings, k) ? c.settings[k] : null; pon('site_settings', k, 'value', a, d) }
  for (const k of Object.keys(E1.textos)) if (E1.textos[k] !== E0.textos[k]) aj(k, E1.textos[k])
  for (const k of Object.keys(E1.mostrar)) if (E1.mostrar[k] !== E0.mostrar[k]) aj(k, String(E1.mostrar[k]))
  if (E1.barra !== E0.barra) { aj('promo_bar_bg', BARRAS[E1.barra][0]); aj('promo_bar_fg', BARRAS[E1.barra][1]) }
  if (E1.envio_gratis !== E0.envio_gratis) aj('free_shipping_threshold', String(E1.envio_gratis))
  return F
}

/** El antes y después que lee Anush. */
export function vistaDe(E0: Tienda, E1: Tienda): Vista[] {
  const V: Vista[] = [], pon = (que: string, antes: string, despues: string) => { if (antes !== despues) V.push({ que, antes: antes || '(vacío)', despues: despues || '(vacío)' }) }
  const disp = (p: Prenda) => (p.oculta ? 'no se ve en la tienda' : N.plazoTexto(p)), nom = (E: Tienda) => (k: string) => E.cats.find((x) => x[0] === k)?.[1] ?? 'sin categoría'
  for (const p of E1.prods) {
    const v = E0.prods.find((x) => x.s === p.s); if (!v) continue
    pon(`${v.n}: nombre`, v.n, p.n); pon(`${p.n}: descripción`, v.d, p.d); pon(`${p.n}: material`, v.m, p.m); pon(`${p.n}: etiqueta`, v.et, p.et); pon(`${p.n}: categoría`, nom(E0)(v.c), nom(E1)(p.c)); pon(`${p.n}: disponibilidad`, disp(v), disp(p))
    const talles = p.t.filter((t) => t.p || p.p !== v.p)
    if (talles.length && N.conRango(p) || N.conRango(v)) for (const t of p.t) pon(`${p.n}, talle ${t.n}`, N.plata(N.final(v, t.n)), N.plata(N.final(p, t.n)))
    else pon(`${p.n}: precio`, N.plata(N.final(v)), N.plata(N.final(p)))
    if (p.desc !== v.desc) pon(`${p.n}: descuento`, v.desc ? `${v.desc}%` : 'sin descuento', p.desc ? `${p.desc}%` : 'sin descuento')
  }
  const cuatro = (E: Tienda) => E.orden.map((s) => E.prods.find((p) => p.s === s)).filter((p) => p && !p.oculta).slice(0, 4).map((p) => p!.n).join(', ')
  if (E0.orden.join() !== E1.orden.join()) {
    if (cuatro(E0) !== cuatro(E1)) pon('Las primeras de la tienda', cuatro(E0), cuatro(E1))
    else for (const s of E1.orden) { const a = E0.orden.indexOf(s), b = E1.orden.indexOf(s); if (Math.abs(a - b) > 1 || E1.orden.length < 3) { pon(`${E1.prods.find((p) => p.s === s)!.n}: lugar en la tienda`, String(a + 1), String(b + 1)); break } }
  }
  const T = N.TEXTOS as unknown as Record<string, [string, number]>, M = N.MOSTRAR as Record<string, string>
  for (const k of Object.keys(E1.textos)) pon(T[k][0], E0.textos[k], E1.textos[k])
  for (const k of Object.keys(E1.mostrar)) pon(`${M[k]}: ¿se muestra?`, E0.mostrar[k] ? 'sí' : 'no', E1.mostrar[k] ? 'sí' : 'no')
  pon('Color de la barra', E0.barra, E1.barra); pon('Envío gratis desde', N.plata(E0.envio_gratis), N.plata(E1.envio_gratis))
  return V
}
