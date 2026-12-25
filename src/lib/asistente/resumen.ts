// Ventas y stock, contados por el programa con lo que hay en el panel. La IA solo elige cuál
// mostrar: los números no los escribe ella.
import { isReadyToShip, type Product } from '@/lib/types'
import { formatUyu } from '@/lib/pricing'

export type Resumen = { titulo: string; filas: { t: string; v: string }[]; nota: string; link: string; boton: string }
type Pedido = { status?: string | null; created_at: string; purchase_value_uyu?: number | string | null; total_uyu?: number | string | null; items?: { name?: string; qty?: number }[] | null }
type Encargo = { status: string; updated_at?: string | null; created_at: string }
export const RESUMENES = ['ventas_30', 'ventas_mes', 'ventas_mes_pasado', 'stock', 'agotadas'] as const
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre']

export function resumir(D: { products: Product[]; pedidos?: unknown; encargos?: unknown }, que: unknown, hoy = new Date()): Resumen | null {
  if (!(RESUMENES as readonly unknown[]).includes(que)) return null
  if (que === 'stock' || que === 'agotadas') {
    const l = D.products.filter((p) => (que === 'stock' ? p.status === 'active' && isReadyToShip(p) : p.status === 'soldout'))
    return { titulo: que === 'stock' ? `Ya tejidas, para entregar: ${l.length}` : `Agotadas: ${l.length}`, filas: l.slice(0, 40).map((p) => ({ t: p.name, v: p.base_price_uyu ? formatUyu(p.base_price_uyu) : '' })), nota: l.length ? '' : que === 'stock' ? 'Hoy todo se teje cuando lo piden.' : 'No hay ninguna marcada como agotada.', link: '/admin/productos', boton: 'Abrir Productos' }
  }
  // Los meses se cuentan con la hora de Uruguay, que es siempre UTC-3.
  const uy = new Date(+hoy - 3 * 36e5), a = uy.getUTCFullYear(), m = uy.getUTCMonth(), dia1 = (mes: number) => Date.UTC(a, mes, 1, 3)
  const [desde, hasta] = que === 'ventas_30' ? [+hoy - 30 * 864e5, +hoy] : que === 'ventas_mes' ? [dia1(m), +hoy] : [dia1(m - 1), dia1(m)]
  const va = (x: string) => { const t = +new Date(x); return t >= desde && t < hasta + 1 }
  const l = ((Array.isArray(D.pedidos) ? D.pedidos : []) as Pedido[]).filter((o) => va(o.created_at)), v = l.filter((o) => o.status === 'vendido')
  const plata = v.reduce((s, o) => s + (Number(o.purchase_value_uyu ?? o.total_uyu) || 0), 0), sin = l.filter((o) => !o.status || o.status === 'nuevo').length
  const cuantas = new Map<string, number>()
  for (const o of v) for (const i of Array.isArray(o.items) ? o.items : []) if (i?.name) cuantas.set(i.name, (cuantas.get(i.name) ?? 0) + (Number(i.qty) || 1))
  const top = [...cuantas].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([n, c]) => (c > 1 ? `${n} (${c})` : n)).join(', ')
  const hechos = ((Array.isArray(D.encargos) ? D.encargos : []) as Encargo[]).filter((o) => o.status === 'done' && va(o.updated_at ?? o.created_at)).length
  return {
    titulo: que === 'ventas_30' ? 'Ventas de los últimos 30 días' : `Ventas de ${MES[que === 'ventas_mes' ? m : (m + 11) % 12]}`,
    filas: [{ t: 'Vendido', v: formatUyu(plata) }, { t: 'Pedidos vendidos', v: String(v.length) }, ...(top ? [{ t: 'Lo que más salió', v: top }] : []), ...(sin ? [{ t: 'Pedidos sin marcar', v: String(sin) }] : []), ...(hechos ? [{ t: 'Encargos terminados', v: String(hechos) }] : [])],
    nota: `Cuenta los pedidos que marcaste como vendidos.${hechos ? ' Los encargos no suman plata: el panel no guarda a cuánto los cobraste.' : ''}`, link: '/admin/pedidos', boton: 'Abrir Pedidos',
  }
}
