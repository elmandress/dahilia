// "¿Me conviene?" charlando con el ayudante: la IA entiende qué está por decidir y de qué
// prenda o encargo; la cuenta y los motivos los arma lib/decidir.ts con lo que hay cargado.
import { decidirEncargo, decidirPrenda, type Decision } from '@/lib/decidir'
import { isReadyToShip, type Product } from '@/lib/types'
import { parseReels, REELS_SETTING_KEY } from '@/lib/reels'
import { DEFAULT_MARGIN_PCT } from '@/lib/product-costs'
import * as N from './nucleo.mjs'

export type Consejo = { de: string; link: string; d: Decision }
type Costo = { product_id: string; labor_hours: number | string | null; materials_cost_uyu: number | null; margin_pct?: number | string | null }
type Encargo = { id: string; customer_name: string | null; tracking_code: string | null; status: string; size: string | null; message: string | null; measurements?: Record<string, unknown> | null; reference_photos?: unknown; created_at: string; archived_at?: string | null }
type Datos = { products: Product[]; costos: Costo[]; settings: Record<string, string | null>; encargos?: unknown }

const igual = (a: string, b: string) => N.llano(a).trim() === N.llano(b).trim()

export function consejos(D: Datos, pedido: unknown, hoy = new Date()): Consejo[] {
  const x = pedido as { que?: unknown; cual?: unknown } | null
  if (!x || typeof x !== 'object' || typeof x.que !== 'string') return []
  const cual = typeof x.cual === 'string' ? x.cual.trim() : '', costos = new Map(D.costos.map((c) => [c.product_id, c]))
  if (x.que === 'encargo') {
    const l = (Array.isArray(D.encargos) ? D.encargos : []) as Encargo[], abiertos = l.filter((o) => !o.archived_at && (o.status === 'new' || o.status === 'replied'))
    const elegidos = cual ? abiertos.filter((o) => igual(o.tracking_code ?? '', cual)) : [...abiertos].sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(0, 3)
    return elegidos.map((o) => {
      const n = (o.message ?? '').match(/^• Prenda: (.+?)(?: \(https?:\/\/[^)]*\))?$/m)?.[1] ?? '', p = n ? D.products.find((q) => igual(q.name, n)) : undefined, c = p && costos.get(p.id)
      return { de: `${(o.customer_name ?? '').trim().split(/\s+/)[0] || 'Encargo'}${o.tracking_code ? `, ${o.tracking_code}` : ''}`, link: '/admin/encargos', d: decidirEncargo({
        base: n ? { nombre: p?.name ?? n, precio: p?.base_price_uyu ?? null, horas: Number(c?.labor_hours) || null, material: c?.materials_cost_uyu ?? null } : null,
        talle: !!o.size, medidas: Object.values(o.measurements ?? {}).some((v) => String(v ?? '').trim()) || /^• A medida: .*\d/m.test(o.message ?? ''),
        fotos: Array.isArray(o.reference_photos) ? o.reference_photos.length : 0, dias: Math.floor((+hoy - +new Date(o.created_at)) / 864e5),
        enProceso: l.filter((q) => q.status === 'in_progress' && !q.archived_at).length, respondido: o.status !== 'new',
      }) }
    })
  }
  const que = x.que
  if (!['precio', 'destacar', 'descuento'].includes(que)) return []
  const activas = D.products.filter((p) => p.status === 'active'), reels = new Set(parseReels(D.settings[REELS_SETTING_KEY] ?? '').map((r) => r.product))
  const peers = activas.map((p) => ({ slug: p.slug, name: p.name, price: p.base_price_uyu, categoryId: p.category?.id ?? null }))
  const una = (p: Product): Consejo | null => {
    const c = costos.get(p.id)
    const d = decidirPrenda({
      id: p.id, slug: p.slug, nombre: p.name, precio: p.base_price_uyu, estado: p.status, horas: Number(c?.labor_hours) || null, material: c?.materials_cost_uyu ?? null,
      margen: c?.margin_pct != null ? Number(c.margin_pct) : DEFAULT_MARGIN_PCT, categoriaId: p.category?.id ?? null, peers,
      fotos: (p.media ?? []).filter((m) => m.type === 'image').length, tieneTexto: !!(p.description ?? '').trim(), enStock: isReadyToShip(p), aMedida: !!p.is_custom_only,
      descuento: p.discount_active ? p.discount_percent ?? 0 : 0, lugar: activas.findIndex((q) => q.id === p.id), reel: reels.has(p.slug),
    }).find((q) => q.id === que)
    return d ? { de: p.name, link: `/admin/productos/${p.id}`, d } : null
  }
  if (cual) return D.products.filter((p) => p.slug === cual || igual(p.name, cual)).slice(0, 1).map(una).filter((c) => c !== null)
  // Sin prenda: las tres que mejor dan la cuenta. Una que ya está o que no se vende no es un consejo.
  return activas.map(una).filter((c): c is Consejo => !!c && /^(Sí|Puede)/.test(c.d.conviene)).sort((a, b) => b.d.si.length - b.d.no.length - (a.d.si.length - a.d.no.length)).slice(0, 3)
}
