// El ayudante sin permiso para guardar: en vez de «Aceptar», le deja a Anush cada valor listo
// para copiar y el botón que abre la pantalla donde se cambia. Es lo que pasa mientras no esté
// corrido database/ayudante-de-anush-2026-12.sql; si un día se corre, vuelven los botones solos.
import type { Product } from '@/lib/types'
import type { Fila, Vista } from './panel'

export type AMano = { cosas: (Vista & { copiar: boolean })[]; pantallas: { t: string; link: string }[]; avisos: string[] }
const LISTAS: Record<string, [string, string]> = {
  categories: ['Categorías', '/admin/categorias'], collections: ['Colecciones', '/admin/colecciones'], colors: ['Colores', '/admin/colores'], yarns: ['Lanas', '/admin/lanas'],
  discounts: ['Descuentos', '/admin/descuentos'], testimonials: ['Testimonios', '/admin/testimonios'], weaver_applications: ['Tejedoras', '/admin/tejedoras'], custom_orders: ['Encargos', '/admin/encargos'], orders: ['Pedidos', '/admin/pedidos'],
}
const CAMPOS: Record<string, string> = { name: 'Nombre', label: 'Nombre', author: 'Nombre', text: 'Texto', description: 'Relato', location: 'De dónde es', hex: 'Color', percent: 'Porcentaje', size: 'Talle', price_uyu: 'Precio' }

function pantalla(f: Fila, products: Product[]): { t: string; link: string } {
  if (f.id === 'ig_destacado_slug') return { t: 'Abrir Productos', link: '/admin/productos' }
  if (/^lista_drop_/.test(f.id)) return { t: 'Abrir Lista VIP', link: '/admin/suscriptores' }
  if (f.tabla === 'site_settings') return f.id === 'reels' ? { t: 'Abrir Videos', link: '/admin/reels' } : { t: 'Abrir Configuración', link: `/admin/configuracion#campo-${f.id}` }
  if (f.tabla === 'products' && f.campo === 'sort_order') return { t: 'Abrir Productos', link: '/admin/productos' }
  let nueva = ''; if (f.campo === '*') try { nueva = String(JSON.parse(f.despues ?? '{}').product_id ?? '') } catch { /* queda la lista */ }
  const p = products.find((x) => x.id === f.id || x.id === nueva || x.sizes?.some((s) => s.id === f.id) || x.media?.some((m) => m.id === f.id))
  if (p) return { t: `Abrir ${p.name}`, link: `/admin/productos/${p.id}` }
  const l = LISTAS[f.tabla]
  return l ? { t: `Abrir ${l[0]}`, link: l[1] } : { t: 'Abrir Productos', link: '/admin/productos' }
}
/** Un sí, un no o un número se leen y se escriben; un texto se copia. */
const seCopia = (v: string) => v.length > 12 && !/^\(vacío|^la foto|^sin |que mandaste/.test(v)

export function paraHacerAMano(products: Product[], filas: Fila[], vista: Vista[], avisos: string[]): AMano {
  // Lo que se crea viene todo junto en un renglón: se separa para copiar cada parte.
  const nuevas = filas.filter((f) => f.campo === '*' && LISTAS[f.tabla]), que = nuevas.length ? vista.filter((v) => v.antes !== 'no está') : vista
  const partes = nuevas.flatMap((f) => { try { return Object.entries(JSON.parse(f.despues ?? '{}') as Record<string, unknown>) } catch { return [] } })
    .filter(([k, v]) => CAMPOS[k] && v != null && v !== '').map(([k, v]) => ({ que: CAMPOS[k], antes: '', despues: k === 'percent' ? `${v}%` : String(v), copiar: String(v).length > 12 }))
  const pantallas = [...new Map(filas.map((f) => pantalla(f, products)).map((x) => [x.link.split('#')[0], x])).values()].slice(0, 4)
  return { cosas: [...que.map((v) => ({ ...v, copiar: seCopia(v.despues) })), ...partes], pantallas, avisos: avisos.filter((a) => !/acept|me digas|mail automático/i.test(a)) }
}
