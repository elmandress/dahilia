'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getAdminUser } from '@/lib/supabase/require-admin'
import { leerLanaDeTienda, leerPrecio, copiarFoto, type LanaLeida } from '@/lib/lanas-import'
import { FIBERS, type Fiber, type YarnColor } from '@/lib/lanas'

type Res<T = undefined> = { ok: true; data?: T } | { ok: false; error: string }

async function admin() {
  const supabase = await createClient()
  return (await getAdminUser(supabase)) ? supabase : null
}

function refrescar() {
  revalidatePath('/lanas')
  revalidatePath('/encargo')
  // El asistente de la tienda guarda las lanas una hora: que vea el cambio en el próximo mensaje.
  revalidateTag('asistente-lanas', { expire: 0 })
}

/** Lee la página de la tienda y devuelve lo encontrado para revisar antes de guardar. */
export async function leerLana(url: string): Promise<Res<LanaLeida>> {
  if (!(await admin())) return { ok: false, error: 'No autorizado.' }
  try {
    return { ok: true, data: await leerLanaDeTienda(url) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'No se pudo leer la página.' }
  }
}

export interface LanaInput {
  id?: string
  name: string
  brand: string | null
  store_name: string | null
  source_url: string | null
  fiber: Fiber
  unit_label: string | null
  price_uyu: number | null
  image_url: string | null
  colors: YarnColor[]
  about: string | null
  active: boolean
  sort_order: number
}

/** Guarda la lana. Las fotos de la tienda se copian al storage propio. */
export async function guardarLana(input: LanaInput): Promise<Res<{ id: string; sinCopiar: number }>> {
  const supabase = await admin()
  if (!supabase) return { ok: false, error: 'No autorizado.' }
  const name = input.name.trim()
  if (!name) return { ok: false, error: 'Falta el nombre de la lana.' }
  if (!FIBERS.includes(input.fiber)) return { ok: false, error: 'Fibra inválida.' }
  const price = input.price_uyu == null || !Number.isFinite(input.price_uyu) || input.price_uyu <= 0 ? null : Math.round(input.price_uyu * 100) / 100

  let sinCopiar = 0
  const hint = `lana ${name}`
  const image_url = input.image_url ? await copiarFoto(supabase, input.image_url, hint) : null
  if (input.image_url && !image_url) sinCopiar++

  // De a cuatro: una lana puede traer 40 colores con foto.
  const colors: YarnColor[] = []
  const lista = input.colors.filter((c) => c.name.trim()).slice(0, 60)
  for (let i = 0; i < lista.length; i += 4) {
    const tanda = await Promise.all(lista.slice(i, i + 4).map(async (c) => {
      const img = c.image_url ? await copiarFoto(supabase, c.image_url, `${hint} ${c.name}`) : null
      if (c.image_url && !img) sinCopiar++
      return { name: c.name.trim(), image_url: img, hex: c.hex && /^#[0-9a-f]{3,6}$/i.test(c.hex) ? c.hex : null }
    }))
    colors.push(...tanda)
  }

  const row = {
    name,
    brand: input.brand?.trim() || null,
    store_name: input.store_name?.trim() || null,
    source_url: input.source_url?.trim() || null,
    fiber: input.fiber,
    unit_label: input.unit_label?.trim() || null,
    price_uyu: price,
    price_checked_at: price != null ? new Date().toISOString() : null,
    image_url,
    colors,
    about: input.about?.trim() || null,
    active: input.active,
    sort_order: Number.isFinite(input.sort_order) ? Math.round(input.sort_order) : 100,
    updated_at: new Date().toISOString(),
  }

  const q = input.id
    ? supabase.from('yarns').update(row).eq('id', input.id).select('id').single()
    : supabase.from('yarns').insert(row).select('id').single()
  const { data, error } = await q
  if (error) {
    return { ok: false, error: /yarns/.test(error.message) && /exist|find/i.test(error.message)
      ? 'Falta correr database/lanas-2026-12.sql en Supabase.'
      : error.message }
  }
  refrescar()
  return { ok: true, data: { id: data.id as string, sinCopiar } }
}

export async function borrarLana(id: string): Promise<Res> {
  const supabase = await admin()
  if (!supabase) return { ok: false, error: 'No autorizado.' }
  const { error } = await supabase.from('yarns').delete().eq('id', id)
  if (error) return { ok: false, error: error.message }
  refrescar()
  return { ok: true }
}

export interface CambioPrecio { id: string; name: string; antes: number | null; ahora: number | null }

/** Vuelve a leer el precio de cada lana con link. Solo cambia el precio. */
export async function actualizarPrecios(): Promise<Res<CambioPrecio[]>> {
  const supabase = await admin()
  if (!supabase) return { ok: false, error: 'No autorizado.' }
  const { data, error } = await supabase.from('yarns').select('id, name, price_uyu, source_url').not('source_url', 'is', null)
  if (error) return { ok: false, error: error.message }
  const cambios: CambioPrecio[] = []
  for (const y of data ?? []) {
    const ahora = await leerPrecio(String(y.source_url))
    const antes = y.price_uyu == null ? null : Number(y.price_uyu)
    if (ahora == null) { cambios.push({ id: y.id, name: y.name, antes, ahora: null }); continue }
    await supabase.from('yarns').update({ price_uyu: ahora, price_checked_at: new Date().toISOString() }).eq('id', y.id)
    if (antes !== ahora) cambios.push({ id: y.id, name: y.name, antes, ahora })
  }
  refrescar()
  return { ok: true, data: cambios }
}

/** Cuánta lana lleva una prenda y con cuál se cotiza su precio de lista. */
export async function guardarLanaDePrenda(productId: string, units: number | null, baseId: string | null): Promise<Res> {
  const supabase = await admin()
  if (!supabase) return { ok: false, error: 'No autorizado.' }
  const u = units == null || !Number.isFinite(units) || units <= 0 ? null : Math.round(units * 10) / 10
  const { error } = await supabase.from('products').update({ yarn_units: u, yarn_base_id: baseId || null }).eq('id', productId)
  if (error) return { ok: false, error: error.message }
  refrescar()
  return { ok: true }
}

export interface LanaDePrenda { yarn_id: string; extra_uyu: number | null }

/** Qué lanas se ofrecen en una prenda y cuánto suma cada una (vacío = todas,
 *  con la fórmula). Reemplaza la lista entera de esa prenda. */
export async function guardarLanasDePrenda(productId: string, lanas: LanaDePrenda[]): Promise<Res> {
  const supabase = await admin()
  if (!supabase) return { ok: false, error: 'No autorizado.' }
  const filas = lanas.slice(0, 300).map((l) => ({
    product_id: productId,
    yarn_id: l.yarn_id,
    extra_uyu: l.extra_uyu == null || !Number.isFinite(l.extra_uyu) || l.extra_uyu < 0 ? null : Math.round(l.extra_uyu),
  }))
  const del = await supabase.from('product_yarns').delete().eq('product_id', productId)
  if (del.error) {
    return { ok: false, error: /product_yarns/.test(del.error.message) ? 'Falta correr database/lanas-2026-12.sql en Supabase.' : del.error.message }
  }
  if (filas.length > 0) {
    const { error } = await supabase.from('product_yarns').insert(filas)
    if (error) return { ok: false, error: error.message }
  }
  refrescar()
  return { ok: true }
}
