'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Product, CustomOrder } from '@/lib/types'
// Solo la fecha del respaldo del catálogo: el snapshot entero no tiene nada
// que hacer en el panel.
import snapshotMeta from '@/lib/catalog-snapshot-meta.json'

/** Con más días, el respaldo del catálogo ya no es el de hoy (scripts/snapshot-edad.mjs). */
const SNAPSHOT_MAX_DIAS = 14

// Un pedido sin marcar pasa a "sin respuesta" a las 48 h: el mismo plazo que
// usan el menú (AdminChrome) y /admin/pedidos.
const SIN_RESPUESTA_MS = 48 * 3_600_000

/** Lo justo de un encargo nuevo para la lista de "Para hoy". */
type EncargoNuevo = Pick<CustomOrder, 'id' | 'customer_name' | 'garment_type' | 'size' | 'created_at' | 'tracking_code' | 'reference_photos'>

/** "hoy", "ayer", "hace 3 días". */
function haceCuanto(iso: string, ahora: number): string {
  const dias = Math.floor((ahora - new Date(iso).getTime()) / 86_400_000)
  if (dias <= 0) return 'hoy'
  if (dias === 1) return 'ayer'
  return `hace ${dias} días`
}

/** Un problema concreto detectado en el catálogo, con dónde arreglarlo. */
interface CatalogIssue {
  id: string
  label: string
  detail: string
  href: string
  /** 'alta' = se ve en la tienda o rompe algo; 'media' = oportunidad perdida. */
  level: 'alta' | 'media'
}

/** Fila de producto con los joins que necesita el chequeo de salud. */
type ProductCheckRow = Pick<
  Product,
  'id' | 'slug' | 'name' | 'status' | 'discount_active' | 'discount_percent' | 'description' | 'category_id' | 'lead_time_weeks_min'
> & {
  media?: { id: string }[] | null
  sizes?: { id: string }[] | null
  colors?: { color_id: string }[] | null
}

/**
 * Chequeo de salud del catálogo. Nació de la auditoría del 03/09/2026, donde
 * varios problemas reales (un producto sin categoría que no aparecía en su
 * página, una oferta prendida al 0%, piezas sin colores cargados) solo se
 * encontraron mirando la base a mano. Esto los detecta solo, cada vez que
 * Anush entra al panel.
 */
function findCatalogIssues(products: ProductCheckRow[]): CatalogIssue[] {
  const issues: CatalogIssue[] = []
  const active = products.filter((p) => p.status === 'active')

  // Nivel medio y no alto a propósito: hay piezas que legítimamente no van en
  // ninguna categoría (el box de regalo es un servicio, no una prenda), así
  // que esto se informa para que Anush confirme, no se grita como error.
  const sinCategoria = active.filter((p) => !p.category_id)
  if (sinCategoria.length > 0) {
    issues.push({
      id: 'sin-categoria',
      level: 'media',
      label: `${sinCategoria.length} producto${sinCategoria.length === 1 ? '' : 's'} sin categoría`,
      detail: `No aparece${sinCategoria.length === 1 ? '' : 'n'} en ninguna página de categoría de la tienda: ${sinCategoria.map((p) => p.name).join(', ')}. Si es una prenda, conviene asignarle categoría; si es un servicio (como el box de regalo), está bien así.`,
      href: '/admin/productos',
    })
  }

  const ofertaVacia = active.filter((p) => p.discount_active && (p.discount_percent ?? 0) <= 0)
  if (ofertaVacia.length > 0) {
    issues.push({
      id: 'oferta-vacia',
      level: 'alta',
      label: `${ofertaVacia.length} producto${ofertaVacia.length === 1 ? '' : 's'} con la oferta prendida al 0%`,
      detail: `Hoy no muestra${ofertaVacia.length === 1 ? '' : 'n'} nada, pero se activa sola si alguien carga un porcentaje sin revisar el toggle: ${ofertaVacia.map((p) => p.name).join(', ')}.`,
      href: '/admin/descuentos',
    })
  }

  const sinFoto = active.filter((p) => (p.media?.length ?? 0) === 0)
  if (sinFoto.length > 0) {
    issues.push({
      id: 'sin-foto',
      level: 'alta',
      label: `${sinFoto.length} producto${sinFoto.length === 1 ? '' : 's'} sin foto`,
      detail: `Se ve${sinFoto.length === 1 ? '' : 'n'} con la imagen de relleno en la tienda: ${sinFoto.map((p) => p.name).join(', ')}.`,
      href: '/admin/productos',
    })
  }

  const sinDescripcion = active.filter((p) => !(p.description ?? '').trim())
  if (sinDescripcion.length > 0) {
    issues.push({
      id: 'sin-descripcion',
      level: 'media',
      label: `${sinDescripcion.length} producto${sinDescripcion.length === 1 ? '' : 's'} sin descripción`,
      detail: 'La descripción es lo que Google muestra en el resultado de búsqueda y lo que responde las dudas antes de que pregunten por WhatsApp.',
      href: '/admin/productos',
    })
  }

  const sinColores = active.filter((p) => (p.colors?.length ?? 0) === 0)
  if (sinColores.length > 0) {
    issues.push({
      id: 'sin-colores',
      level: 'media',
      label: `${sinColores.length} producto${sinColores.length === 1 ? '' : 's'} sin colores cargados`,
      detail: 'Sin colores no se muestra el selector en la ficha ni los puntitos de color en la tarjeta — la clienta no sabe que puede pedirlo en otro color.',
      href: '/admin/colores',
    })
  }

  const sinTalles = active.filter((p) => (p.sizes?.length ?? 0) === 0)
  if (sinTalles.length > 0) {
    issues.push({
      id: 'sin-talles',
      level: 'media',
      label: `${sinTalles.length} producto${sinTalles.length === 1 ? '' : 's'} sin talles`,
      detail: 'Correcto si son piezas de talle único (bolsos, accesorios). Si es una prenda, conviene cargarle los talles.',
      href: '/admin/productos',
    })
  }

  const enStock = active.filter((p) => p.lead_time_weeks_min === 0)
  if (enStock.length === 0 && active.length > 0) {
    issues.push({
      id: 'sin-stock-inmediato',
      level: 'media',
      label: 'Ninguna pieza marcada como "En stock"',
      detail: 'Si tenés algo ya tejido, marcalo con el check "En stock" en el producto: aparece solo un enlace "En stock, sin espera" en el menú Tienda, que hoy está oculto porque no hay nada que mostrar.',
      href: '/admin/productos',
    })
  }

  return issues
}

/** Algo de la configuración que falta terminar: un SQL sin correr o un
 *  ajuste de temporada vacío. Sin href = se resuelve fuera del panel. */
interface SetupIssue { id: string; label: string; detail: string; href?: string }

type SupabaseBrowser = ReturnType<typeof createClient>

/**
 * Qué falta terminar de configurar (12/10/2026). Cada ronda de mejoras deja
 * SQL para correr en Supabase, y hasta hoy la única forma de saber cuáles
 * faltaban era preguntar. Se detecta pidiendo UNA fila de la columna nueva:
 * si la columna no existe, la consulta falla. Consultas mínimas, sin fotos.
 */
async function findSetupIssues(supabase: SupabaseBrowser): Promise<SetupIssue[]> {
  const sql = (file: string, what: string): SetupIssue => ({
    id: file,
    label: `Falta correr ${file}`,
    detail: `En el SQL Editor de Supabase. Sin esto, ${what}`,
  })
  const [knit, colorPhoto, margin, sample, cardigans, navidad, tracking, saleReason] = await Promise.all([
    supabase.from('products').select('knit_hours').limit(1),
    supabase.from('colors').select('image_url').limit(1),
    supabase.from('product_costs').select('margin_pct').limit(1),
    supabase.from('weaver_applications').select('sample_hours').limit(1),
    supabase.from('categories').select('description').eq('slug', 'cardigans').maybeSingle(),
    supabase.from('site_settings').select('key, value').in('key', ['navidad_enabled', 'navidad_encargo_hasta', 'qr_thanks_enabled', 'qr_discount_code']),
    supabase.from('orders').select('tracking_code').limit(1),
    supabase.from('orders').select('no_concreto_motivo').limit(1),
  ])
  const out: SetupIssue[] = []
  if (knit.error) out.push(sql('horas-de-tejido-2026-10.sql', 'las horas de tejido no se pueden mostrar en las fichas.'))
  if (colorPhoto.error) out.push(sql('fotos-clientas-y-lanas-2026-10.sql', 'no se guardan fotos de lanas ni de clientas.'))
  if (margin.error) out.push(sql('margen-por-prenda-2026-10.sql', 'el margen de la calculadora vuelve a 15% en cada prenda.'))
  if (sample.error) out.push(sql('pruebas-tejedoras-2026-10.sql', 'no se guardan las muestras de las tejedoras ni el ranking.'))
  if (tracking.error) out.push(sql('seguimiento-pedidos-2026-10.sql', 'los pedidos no tienen código de seguimiento, ni etapas, ni el tablero de Producción.'))
  if (saleReason.error) out.push(sql('admin-pedidos-y-ajustes-2026-11.sql', 'no se guardan el motivo de «no se concretó» ni el monto cobrado, y Meta podría recibir dos veces la misma venta.'))
  const desc = (cardigans.data as { description: string | null } | null)?.description ?? ''
  if (!cardigans.error && desc && !/sacos/i.test(desc)) {
    out.push(sql('vocabulario-uruguayo-2026-10.sql', 'las categorías no usan "sacos", "buzos" ni "musculosas", que es como se busca en Uruguay.'))
  }
  // Navidad: avisar de octubre a mediados de diciembre si no hay fecha.
  const now = new Date()
  // El respaldo del catálogo viaja con cada deploy: con la base caída, la
  // tienda muestra sus precios y prendas. Si envejeció, hay que regenerarlo.
  const snapshotDias = Math.floor((now.getTime() - Date.parse(snapshotMeta.generatedAt)) / 86_400_000)
  if (snapshotDias > SNAPSHOT_MAX_DIAS) {
    out.push({
      id: 'snapshot-viejo',
      label: `El respaldo del catálogo tiene ${snapshotDias} días`,
      detail: 'Pedile a Mati que lo regenere. Si la base se cae, la tienda muestra ese respaldo, con los precios y las prendas del día en que se hizo.',
    })
  }
  const inSeason = now.getMonth() === 9 || now.getMonth() === 10 || (now.getMonth() === 11 && now.getDate() <= 15)
  const settings = Object.fromEntries(((navidad.data ?? []) as Array<{ key: string; value: string }>).map((r) => [r.key, r.value]))
  if (inSeason && settings.navidad_enabled !== 'false' && !(settings.navidad_encargo_hasta ?? '').trim()) {
    out.push({
      id: 'navidad',
      label: 'Navidad está apagada',
      detail: 'Sin fecha límite, el aviso "llega para Navidad" no aparece en el inicio ni en las fichas. Hay fechas propuestas en navidad-2026.sql, o se cargan a mano en Configuración → Navidad.',
      href: '/admin/configuracion',
    })
  }
  // Tarjeta QR: el cupón que muestra /gracias tiene que existir de verdad, o
  // "Usarlo ahora" no aplica nada en el carrito.
  const qrCode = (settings.qr_discount_code ?? 'GRACIAS15').trim()
  if (settings.qr_thanks_enabled !== 'false' && qrCode) {
    const { data: cp, error: cpErr } = await supabase.from('coupons').select('id').ilike('code', qrCode.replace(/[\\%_]/g, (c) => `\\${c}`)).limit(1)
    if (!cpErr && (cp ?? []).length === 0) {
      out.push({
        id: 'qr-cupon',
        label: `El cupón ${qrCode} de la tarjeta QR no existe`,
        detail: 'La página /gracias lo muestra, pero el carrito no lo va a aceptar. Correr tarjeta-qr-agradecimiento-2026-08.sql o crearlo en Cupones.',
        href: '/admin/cupones',
      })
    }
  }
  return out
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    activeProducts: 0,
    draftProducts: 0,
    onOfferProducts: 0,
    noDescriptionProducts: 0,
    newOrders: 0,
    newWeavers: 0,
    activeCarts: 0,
    totalCollections: 0,
  })
  const [issues, setIssues] = useState<CatalogIssue[]>([])
  const [setupIssues, setSetupIssues] = useState<SetupIssue[]>([])
  const [vipCount, setVipCount] = useState<number | null>(null)
  const [recentOrders, setRecentOrders] = useState<CustomOrder[]>([])
  const [nuevos, setNuevos] = useState<EncargoNuevo[]>([])
  // null = la tabla de pedidos no tiene estado todavía (no se muestra).
  const [pedidos, setPedidos] = useState<{ total: number; viejos: number } | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  const [loading, setLoading] = useState(true)

  const loadDashboard = useCallback(async () => {
    const supabase = createClient()

    const [productsRes, ordersRes, newCountRes, weaversRes, cartsRes, collectionsRes, pedidosRes] = await Promise.all([
      supabase
        .from('products')
        .select('id, slug, name, status, discount_active, discount_percent, description, category_id, lead_time_weeks_min, media:product_media(id), sizes:product_sizes(id), colors:product_colors(color_id)'),
      supabase.from('custom_orders').select('*').order('created_at', { ascending: false }).limit(5),
      // Los nuevos sin responder, los que más esperan primero, con el total
      // exacto: la misma consulta que antes solo contaba, ahora trae las filas.
      // `*` y no la lista de columnas: si todavía no se corrió
      // encargos-fotos-2026-12.sql (reference_photos), nombrarla rompía la
      // consulta y el panel decía "Estás al día" con encargos sin responder.
      supabase.from('custom_orders')
        .select('*', { count: 'exact' })
        .eq('status', 'new').order('created_at', { ascending: true }).limit(5),
      // Postulaciones nuevas (graceful — la tabla puede no existir todavía)
      supabase.from('weaver_applications').select('id', { count: 'exact', head: true }).eq('status', 'new'),
      // Active carts: fetch cart_id values so we can count DISTINCT carts (not rows)
      supabase.from('cart_items').select('cart_id'),
      // Collections (graceful — table may not exist yet)
      Promise.resolve(
        supabase.from('collections').select('id', { count: 'exact', head: true }).eq('published', true)
      ).catch(() => ({ count: 0 })),
      // Pedidos de WhatsApp sin marcar (vendido / no se concretó). Solo la
      // fecha: alcanza para contar y separar los de más de 48 h. Sin la
      // columna status (embudo-pedidos-2026-09.sql) da error y no se muestra.
      supabase.from('orders').select('created_at').or('status.is.null,status.eq.nuevo').limit(500),
    ])

    const products = (productsRes.data ?? []) as unknown as ProductCheckRow[]
    const orders = (ordersRes.data ?? []) as CustomOrder[]
    const ahora = Date.now()
    const sinMarcar = pedidosRes.error ? null : ((pedidosRes.data ?? []) as Array<{ created_at: string }>)
    setPedidos(sinMarcar && {
      total: sinMarcar.length,
      viejos: sinMarcar.filter((o) => ahora - new Date(o.created_at).getTime() > SIN_RESPUESTA_MS).length,
    })
    setNuevos(newCountRes.error ? [] : ((newCountRes.data ?? []) as EncargoNuevo[]))
    setLoadedAt(ahora)

    setStats({
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.status === 'active').length,
      draftProducts: products.filter((p) => p.status === 'draft').length,
      onOfferProducts: products.filter((p) => p.discount_active && (p.discount_percent ?? 0) > 0).length,
      noDescriptionProducts: products.filter((p) => p.status === 'active' && !(p.description ?? '').trim()).length,
      newOrders: newCountRes.count ?? orders.filter((o) => o.status === 'new').length,
      newWeavers: weaversRes.error ? 0 : (weaversRes.count ?? 0),
      activeCarts: new Set(
        ((cartsRes.data ?? []) as Array<{ cart_id: string }>).map((r) => r.cart_id)
      ).size,
      totalCollections: (collectionsRes as { count: number | null }).count ?? 0,
    })
    setIssues(findCatalogIssues(products))
    // Configuración pendiente y lista privada: no frenan el resto del panel.
    findSetupIssues(supabase).then(setSetupIssues).catch(() => setSetupIssues([]))
    Promise.resolve(supabase.from('subscribers').select('id', { count: 'exact', head: true }).is('unsubscribed_at', null))
      .then((r) => setVipCount(r.error ? null : (r.count ?? 0)))
      .catch(() => setVipCount(null))
    setRecentOrders(orders)
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard()
  }, [loadDashboard])

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-spinner" />
      </div>
    )
  }

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Inicio</h2>
          <p>Primero lo que espera respuesta; abajo, cómo está la tienda.</p>
        </div>
      </div>

      {/* Para hoy: lo que vende. Encargos sin responder y pedidos sin marcar
          arriba de todo, con el acceso directo a resolverlos. */}
      <section className="admin-card" aria-labelledby="para-hoy" style={{ marginBottom: '1.25rem', borderColor: 'rgba(143,59,83,0.3)' }}>
        <h3 id="para-hoy" style={{ margin: '0 0 0.9rem' }}>Para hoy</h3>
        {stats.newOrders === 0 && !pedidos?.total && stats.newWeavers === 0 ? (
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#2e6b32' }}>
            Estás al día: no hay encargos ni pedidos esperando respuesta.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {stats.newOrders > 0 && (
              <PendienteBox
                n={stats.newOrders}
                href="/admin/encargos"
                accion="Responder"
                titulo={stats.newOrders === 1 ? '1 encargo nuevo sin responder' : `${stats.newOrders} encargos nuevos sin responder`}
              >
                {nuevos.length > 0 && (
                  <ul style={{ margin: '4px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {nuevos.map((o) => {
                      const fotos = Array.isArray(o.reference_photos) ? o.reference_photos.length : 0
                      return (
                        <li key={o.id} style={{ fontSize: '0.84rem', color: '#4A4143', lineHeight: 1.45 }}>
                          <strong style={{ fontWeight: 600, color: '#1F1A1B' }}>{o.customer_name}</strong>
                          {' · '}{o.garment_type}{o.size ? ` talle ${o.size}` : ''}
                          {fotos > 0 && ` · con ${fotos} ${fotos === 1 ? 'foto' : 'fotos'}`}
                          <span style={{ color: '#8C8285' }}> · {haceCuanto(o.created_at, loadedAt)}</span>
                        </li>
                      )
                    })}
                    {stats.newOrders > nuevos.length && (
                      <li style={{ fontSize: '0.8rem', color: '#8C8285' }}>y {stats.newOrders - nuevos.length} más</li>
                    )}
                  </ul>
                )}
              </PendienteBox>
            )}
            {pedidos && pedidos.total > 0 && (
              <PendienteBox
                n={pedidos.total}
                href="/admin/pedidos"
                accion="Marcar"
                titulo={pedidos.total === 1 ? '1 pedido por WhatsApp sin marcar' : `${pedidos.total} pedidos por WhatsApp sin marcar`}
              >
                <span style={{ fontSize: '0.84rem', color: '#4A4143', lineHeight: 1.5 }}>
                  {pedidos.viejos > 0
                    ? `${pedidos.viejos === 1 ? '1 lleva' : `${pedidos.viejos} llevan`} más de 2 días: en Pedidos tenés el mensaje listo para retomar la charla.`
                    : 'Cuando sepas si se vendió o no, marcalo: así se sabe qué trae ventas de verdad.'}
                </span>
              </PendienteBox>
            )}
            {stats.newWeavers > 0 && (
              <PendienteBox
                n={stats.newWeavers}
                href="/admin/tejedoras"
                accion="Ver"
                titulo={stats.newWeavers === 1 ? '1 postulación de tejedora sin revisar' : `${stats.newWeavers} postulaciones de tejedoras sin revisar`}
              />
            )}
          </div>
        )}
      </section>

      {/* Accesos directos: lo de todos los días, a un toque. */}
      <nav aria-label="Accesos directos" className="admin-quick-actions" style={{ marginBottom: '1.5rem' }}>
        <Link href="/admin/encargos" className="admin-quick-action">Encargos</Link>
        <Link href="/admin/pedidos" className="admin-quick-action">Pedidos</Link>
        <Link href="/admin/productos/nuevo" className="admin-quick-action">Cargar una prenda</Link>
        <Link href="/admin/lanas" className="admin-quick-action">Lanas</Link>
        <Link href="/admin/configuracion" className="admin-quick-action">Configuración</Link>
        <a href="/" target="_blank" rel="noopener noreferrer" className="admin-quick-action">Ver la tienda</a>
      </nav>

      {/* Stats */}
      <div className="admin-stats-grid">
        <Link href="/admin/productos" className="admin-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-label">Productos activos</div>
          <div className="stat-value">{stats.activeProducts}</div>
          <div className="stat-sub">{stats.totalProducts} en total{stats.draftProducts ? ` · ${stats.draftProducts} en borrador` : ''}</div>
        </Link>
        <Link href="/admin/descuentos" className="admin-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-label">En oferta</div>
          <div className="stat-value">{stats.onOfferProducts}</div>
          <div className="stat-sub">Productos con descuento</div>
        </Link>
        <Link href="/admin/encargos" className="admin-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-label">Encargos nuevos</div>
          <div className="stat-value">{stats.newOrders}</div>
          <div className="stat-sub">Sin responder</div>
        </Link>
        <Link href="/admin/productos" className="admin-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-label">Sin descripción</div>
          <div className="stat-value">{stats.noDescriptionProducts}</div>
          <div className="stat-sub">{stats.noDescriptionProducts === 0 ? 'Todas las fichas tienen texto' : 'La mejora que más vende: escribirlas'}</div>
        </Link>
        <Link href="/admin/carritos" className="admin-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-label">Carritos con ítems</div>
          <div className="stat-value">{stats.activeCarts}</div>
          <div className="stat-sub">Potenciales consultas</div>
        </Link>
        {vipCount != null && (
          <Link href="/admin/suscriptores" className="admin-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="stat-label">Lista privada</div>
            <div className="stat-value">{vipCount}</div>
            <div className="stat-sub">Ven cada tanda 24 h antes</div>
          </Link>
        )}
        {stats.totalCollections > 0 && (
          <Link href="/admin/colecciones" className="admin-stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="stat-label">Colecciones publicadas</div>
            <div className="stat-value">{stats.totalCollections}</div>
            <div className="stat-sub">Lookbook activo</div>
          </Link>
        )}
      </div>

      {setupIssues.length > 0 && (
        <div className="admin-card" style={{ marginBottom: '1.5rem', borderColor: 'rgba(143,59,83,0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <h3 style={{ margin: 0 }}>Falta terminar de configurar</h3>
            <span style={{ fontSize: '0.8rem', color: '#8C8285' }}>Desaparece solo cuando queda hecho</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {setupIssues.map((it) => {
              const body = (
                <>
                  <span aria-hidden style={{ flexShrink: 0, marginTop: 3, width: 8, height: 8, borderRadius: 999, background: '#8F3B53' }} />
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                    <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#1F1A1B', overflowWrap: 'anywhere' }}>{it.label}</span>
                    <span style={{ fontSize: '0.82rem', color: '#5c5556', lineHeight: 1.55 }}>{it.detail}</span>
                  </span>
                  {it.href && <span style={{ marginLeft: 'auto', color: '#8F3B53', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>Ir →</span>}
                </>
              )
              const box: React.CSSProperties = {
                display: 'flex', alignItems: 'flex-start', gap: 12, textDecoration: 'none', color: 'inherit',
                background: '#FCF5F7', border: '1px solid rgba(143,59,83,0.18)', borderRadius: 12, padding: '13px 16px',
              }
              return it.href
                ? <Link key={it.id} href={it.href} style={box}>{body}</Link>
                : <div key={it.id} style={box}>{body}</div>
            })}
          </div>
        </div>
      )}

      {/* Chequeo de salud del catálogo — se calcula solo con los datos que ya
          trajo el dashboard, sin consultas extra. Si no hay nada que revisar,
          la sección directamente no aparece. */}
      {issues.length > 0 && (
        <div className="admin-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <h3 style={{ margin: 0 }}>Cosas para revisar</h3>
            <span style={{ fontSize: '0.8rem', color: '#8C8285' }}>
              Detectado solo, mirando tu catálogo
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {issues.map((issue) => (
              <Link
                key={issue.id}
                href={issue.href}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 12,
                  textDecoration: 'none', color: 'inherit',
                  background: issue.level === 'alta' ? '#FDECEA' : '#FCFAF6',
                  border: `1px solid ${issue.level === 'alta' ? 'rgba(176,58,46,0.22)' : '#eee9e0'}`,
                  borderRadius: 12, padding: '13px 16px',
                }}
              >
                <span aria-hidden style={{
                  flexShrink: 0, marginTop: 3,
                  width: 8, height: 8, borderRadius: 999,
                  background: issue.level === 'alta' ? '#B03A2E' : '#A37B53',
                }} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                  <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#1F1A1B' }}>{issue.label}</span>
                  <span style={{ fontSize: '0.82rem', color: '#5c5556', lineHeight: 1.55 }}>{issue.detail}</span>
                </span>
                <span style={{ marginLeft: 'auto', color: '#8F3B53', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>Ir →</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Orders */}
      <div className="admin-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 500 }}>Encargos recientes</h3>
          <Link href="/admin/encargos" className="admin-btn admin-btn-secondary admin-btn-sm">
            Ver todos
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="admin-empty">
            <p>No hay encargos aún</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.customer_name}</strong>
                      <br />
                      <span style={{ fontSize: '0.8rem', color: '#8C8285' }}>{order.customer_email}</span>
                    </td>
                    <td>{order.garment_type}</td>
                    <td>
                      <span className={`admin-badge ${order.status}`}>
                        {order.status === 'new' && 'Nuevo'}
                        {order.status === 'replied' && 'Respondido'}
                        {order.status === 'in_progress' && 'En proceso'}
                        {order.status === 'done' && 'Completado'}
                        {order.status === 'cancelled' && 'Cancelado'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#8C8285' }}>
                      {new Date(order.created_at).toLocaleDateString('es-UY')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

/** Una fila de "Para hoy": número, qué es, detalle opcional y el botón para resolverlo. */
function PendienteBox({ n, titulo, href, accion, children }: {
  n: number
  titulo: string
  href: string
  accion: string
  children?: React.ReactNode
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap',
      background: '#FAF1DF', border: '1px solid rgba(143,59,83,0.25)', borderRadius: 12, padding: '12px 14px',
    }}>
      <span aria-hidden style={{
        background: '#8F3B53', color: '#fff', borderRadius: 999, flexShrink: 0,
        minWidth: 28, height: 28, display: 'inline-flex', alignItems: 'center',
        justifyContent: 'center', fontSize: 13, fontWeight: 600,
      }}>{n}</span>
      <div style={{ flex: '1 1 200px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ color: '#1F1A1B', fontSize: '0.95rem', fontWeight: 600 }}>{titulo}</span>
        {children}
      </div>
      <Link href={href} className="admin-btn admin-btn-primary admin-btn-sm" style={{ marginLeft: 'auto', alignSelf: 'center' }}>
        {accion} →
      </Link>
    </div>
  )
}
