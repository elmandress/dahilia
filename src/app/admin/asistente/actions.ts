'use server'

import { createClient } from '@/lib/supabase/server'
import { getAdminUser } from '@/lib/supabase/require-admin'
import { linkWhatsApp } from '@/lib/asistente/mesa.mjs'
import { anotarGasto, ayudantePrendido, hayTope, modeloDelSitio } from '@/lib/asistente/modelos'
import { checkRateLimit } from '@/lib/rate-limit'
import { slugify } from '@/lib/media'
import { DEFAULT_CARE_INSTRUCTIONS } from '@/lib/types'
import type { Category, Discount, Product } from '@/lib/types'
import { panelDesde, filasDe, vistaDe, NUMEROS, type Costo, type Crudo, type Fila, type Vista } from '@/lib/asistente/panel'
import type { Consejo } from '@/lib/asistente/consejo'
import type { Resumen } from '@/lib/asistente/resumen'
import { paraHacerAMano, type AMano } from '@/lib/asistente/a-mano'
import { contestarAnush, type Caso, type Ficha, type Guia, type Mensaje, type MensajeListo, type Revision } from '@/lib/asistente/cerebro'

// El ayudante de Anush. Cada acción vuelve a pedir que sea administradora: una
// server action se puede llamar sin pasar por la página. La base lo exige otra
// vez (is_admin() en database/ayudante-de-anush-2026-12.sql).
export type Res<T> = { ok: true; data: T } | { ok: false; error: string }
export type Propuesta = { titulo: string; filas: Fila[]; vista: Vista[]; avisos: string[] }
export type Vuelta = { respuesta: string; ficha: Ficha | null; revisar: Revision | null; propuesta: Propuesta | null; negados: string[]; guia: Guia | null; pedidos: { titulo: string; casos: Caso[] } | null; mensaje: (Omit<MensajeListo, 'tel' | 'mail'> & { link: string | null; via: string }) | null; siar: { titulo: string; detalle: string } | null; consejo: Consejo[]; resumen: Resumen | null; aMano: AMano | null }
export type Hecho = { id: number; titulo: string; hecho_en: string; vuelto_en: string | null }

const NO = { ok: false as const, error: 'No autorizado. Entrá de nuevo al panel.' }
const FALTA_SQL = 'Desde acá no se puede guardar. Hacelo en su pantalla.'

async function admin() {
  if (!ayudantePrendido()) return null
  const supabase = await createClient()
  const user = await getAdminUser(supabase)
  return user ? { supabase, user } : null
}

function errorDe(m: string): string {
  const [, que] = m.match(/CAMBIO_ANTES:(.*)/) ?? []
  if (que) return `Alguien cambió «${que}» después de que lo viste. No se tocó nada. Pedímelo de nuevo y te muestro cómo está ahora.`
  if (/asistente_(aplicar|volver|borrador|cambios)/.test(m) && /find|exist|schema cache/i.test(m)) return FALTA_SQL
  return m.length < 160 && !/[{}"]/.test(m) ? m : 'No se pudo guardar. No se tocó nada.'
}

type Todo = Crudo & Record<string, unknown>
/** La tienda y el resto del panel. Lo que no se pueda leer (una tabla que todavía no existe) queda vacío, salvo la tienda. */
async function leer(supabase: Awaited<ReturnType<typeof createClient>>): Promise<Todo> {
  const desde = new Date(Date.now() - 90 * 864e5).toISOString()
  const [p, c, d, s, k] = await Promise.all([
    supabase.from('products').select('*, category:categories(*), sizes:product_sizes(*), media:product_media(*)').order('sort_order', { ascending: true }),
    supabase.from('categories').select('*').order('sort_order', { ascending: true }),
    supabase.from('discounts').select('*'),
    supabase.from('site_settings').select('key, value'),
    supabase.from('product_costs').select('*'),
  ])
  // Los descuentos y los costos pueden no existir todavía: sin ellos contesta igual, con menos.
  if (p.error || c.error || s.error) throw new Error('No pude leer la tienda. Probá de nuevo.')
  const [collections, colors, yarns, testimonials, weavers, encargos, pedidos] = (await Promise.all([
    supabase.from('collections').select('*'), supabase.from('colors').select('*').order('sort_order'), supabase.from('yarns').select('*'), supabase.from('testimonials').select('*'), supabase.from('weaver_applications').select('*'),
    supabase.from('custom_orders').select('*').order('created_at', { ascending: false }).limit(300), supabase.from('orders').select('*').gte('created_at', desde).order('created_at', { ascending: false }).limit(300),
  ])).map((r) => r.data ?? [])
  return {
    products: p.data as Product[], categories: c.data as Category[], discounts: (d.data ?? []) as Discount[], costos: (k.data ?? []) as Costo[],
    settings: Object.fromEntries((s.data as { key: string; value: string | null }[]).map((x) => [x.key, x.value])),
    collections, colors, yarns, testimonials, weavers, encargos, pedidos,
  }
}

/** Un mensaje de Anush. No escribe nada: devuelve qué propone. */
export async function hablar(charla: Mensaje[], o: { foto?: string; ruta?: string } = {}): Promise<Res<Vuelta>> {
  const a = await admin()
  if (!a) return NO
  const clave = process.env.ANTHROPIC_API_KEY
  if (!clave) return { ok: false, error: 'Falta la clave de Claude en el hosting (ANTHROPIC_API_KEY).' }
  if (!checkRateLimit(`ayudante:${a.user.id}`, { windowMs: 60 * 60_000, max: 80 })) return { ok: false, error: 'Fueron muchos mensajes en una hora. Seguí en un rato.' }
  const foto = typeof o?.foto === 'string' ? o.foto : undefined, ruta = typeof o?.ruta === 'string' && /^\/admin[\w/-]*$/.test(o.ruta) ? o.ruta : ''
  if (foto && (foto.length > 1_500_000 || !/^[A-Za-z0-9+/]+=*$/.test(foto))) return { ok: false, error: 'Esa foto no la pude leer. Probá con otra.' }
  const M: Mensaje[] = (Array.isArray(charla) ? charla : []).slice(-14)
    .filter((m) => m && typeof m.t === 'string' && (m.de === 'ella' || m.de === 'ia')).map((m) => ({ de: m.de, t: m.t.slice(0, 1500) }))
  if (M.at(-1)?.de !== 'ella') return { ok: false, error: 'Escribime qué necesitás.' }
  try {
    const [crudo, guarda] = await Promise.all([leer(a.supabase), a.supabase.from('asistente_cambios').select('id').limit(1)]), E = panelDesde(crudo)
    // Sin el SQL del ayudante no hay dónde guardar ni cómo volver atrás: contesta y prepara, sin tocar nada.
    const soloLee = !!guarda.error
    if (hayTope()) return { ok: false, error: 'Llegamos al tope de gasto de hoy. Mañana vuelve a contestar.' }
    const r = await contestarAnush(E, crudo, M, { clave, modelo: modeloDelSitio(), gasto: anotarGasto }, { foto, ruta, soloLee })
    const filas = [...(r.E ? filasDe(crudo, E, r.E) : []), ...r.mesa.filas]
    const general = Math.max(0, ...crudo.discounts.filter((d) => d.active).map((d) => d.percent || 0))
    const avisos = [...r.avisos, ...(general && filas.some((f) => /price|discount/.test(f.campo)) ? [`Hoy hay un descuento general de ${general}% prendido. En la tienda se aplica el más alto de los dos.`] : [])]
    const vista = [...(r.E ? vistaDe(E, r.E) : []), ...r.mesa.vista]
    // El teléfono y el mail no pasan por la IA: el programa arma el link con lo que hay en la base.
    const m = r.mensaje, wa = m?.tel ? linkWhatsApp(m.tel, m.texto) : null
    const mensaje = m && { codigo: m.codigo, donde: m.donde, nombre: m.nombre, texto: m.texto, avisos: m.avisos, link: wa ? wa.split('?')[0] : m.mail ? `mailto:${m.mail}` : null, via: wa ? 'WhatsApp' : m.mail ? 'mail' : '' }
    return { ok: true, data: { respuesta: r.respuesta, ficha: r.ficha, revisar: r.revisar, negados: r.negados, guia: r.guia, pedidos: r.pedidos, mensaje, siar: r.siar, consejo: r.consejo, resumen: r.resumen,
      aMano: filas.length && soloLee ? paraHacerAMano(crudo.products, filas, vista, avisos) : null,
      propuesta: filas.length && !soloLee ? { titulo: r.titulo, filas, vista, avisos } : null } }
  } catch (e) {
    console.error('ayudante', e instanceof Error ? e.message : 'error')
    return { ok: false, error: 'No pude contestar. Probá de nuevo en un rato.' }
  }
}

/** Una foto subida recién al depósito de la tienda, y nada más. */
const esFotoMia = (u: string) => u.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`)

/** Anush tocó Aceptar. Se escribe todo lo que vio, o nada. */
export async function aceptar(titulo: string, filas: Fila[], foto?: string): Promise<Res<number>> {
  const a = await admin()
  if (!a) return NO
  if (!Array.isArray(filas)) return { ok: false, error: 'No hay cambios para guardar.' }
  if (filas.some((f) => String(f?.despues ?? '').includes('@foto'))) {
    if (!foto || !esFotoMia(foto)) return { ok: false, error: 'La foto no terminó de subir. Probá de nuevo.' }
    filas = filas.map((f) => ({ ...f, despues: f.despues?.replace('@foto', foto) ?? null }))
  }
  const { data, error } = await a.supabase.rpc('asistente_aplicar', { p_titulo: titulo, p_filas: filas })
  return error ? { ok: false, error: errorDe(error.message) } : { ok: true, data: Number(data) }
}

export async function volverAtras(id: number): Promise<Res<null>> {
  const a = await admin()
  if (!a) return NO
  const { error } = await a.supabase.rpc('asistente_volver', { p_id: id })
  return error ? { ok: false, error: errorDe(error.message).replace('Pedímelo de nuevo y te muestro cómo está ahora.', 'Si hay un cambio más nuevo, deshacé primero ese.') } : { ok: true, data: null }
}

export type Nota = { id: number; titulo: string; detalle: string; hecho_en: string; resuelto_en: string | null }
/** Lo que pidió y el panel no tiene. Queda anotado; no se le manda a nadie. */
export async function anotarParaSiar(titulo: string, detalle: string, pantalla: string): Promise<Res<null>> {
  const a = await admin()
  if (!a) return NO
  const { error } = await a.supabase.from('asistente_notas').insert({ titulo: String(titulo).slice(0, 120), detalle: String(detalle).slice(0, 1500), pantalla: String(pantalla).slice(0, 120) })
  return error ? { ok: false, error: 'No se pudo anotar. Copiá el texto y mandáselo a SIAR.' } : { ok: true, data: null }
}

export async function notas(): Promise<Res<Nota[]>> {
  const a = await admin()
  if (!a) return NO
  const { data, error } = await a.supabase.from('asistente_notas').select('id, titulo, detalle, hecho_en, resuelto_en').order('id', { ascending: false }).limit(20)
  return error ? { ok: false, error: FALTA_SQL } : { ok: true, data: (data ?? []) as Nota[] }
}

export async function historial(): Promise<Res<Hecho[]>> {
  const a = await admin()
  if (!a) return NO
  const { data, error } = await a.supabase.from('asistente_cambios').select('id, titulo, hecho_en, vuelto_en').order('id', { ascending: false }).limit(20)
  return error ? { ok: false, error: FALTA_SQL } : { ok: true, data: (data ?? []) as Hecho[] }
}

export type Borrador = { nombre: string; categoria: string; descripcion: string; material: string; talles: string[]; horas: number; gasto: number; plazo: [number, number]; precio: number; foto: string; visto: string }
/** La prenda entra como borrador: no se ve en la tienda hasta que ella la activa en Productos. */
export async function guardarBorrador(b: Borrador): Promise<Res<string>> {
  const a = await admin()
  if (!a) return NO
  if (b.foto && !esFotoMia(b.foto)) return { ok: false, error: 'La foto no terminó de subir.' }
  const { data, error } = await a.supabase.rpc('asistente_borrador', { p: {
    nombre: b.nombre, slug: slugify(b.nombre), categoria: b.categoria, descripcion: b.descripcion, material: b.material, cuidado: DEFAULT_CARE_INSTRUCTIONS, talles: b.talles,
    precio: Math.round(b.precio), plazo_min: b.plazo[0], plazo_max: b.plazo[1], horas: Math.round(b.horas * 10) / 10, gasto: Math.round(b.gasto), margen: NUMEROS.margen,
    foto: b.foto, foto_alt: b.visto ? `${b.nombre}: ${b.visto}` : '',
  } })
  return error ? { ok: false, error: errorDe(error.message) } : { ok: true, data: String(data) }
}
