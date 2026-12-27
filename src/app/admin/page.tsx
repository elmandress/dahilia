'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Product, CustomOrder } from '@/lib/types'
// Solo la fecha del respaldo del catálogo: el snapshot entero no tiene nada
// que hacer en el panel.
import { LANA_DESTACADA_KEY, destacadaDe } from '@/lib/lana-destacada'
import { parseReels, REELS_MAX, REELS_SETTING_KEY } from '@/lib/reels'
import { PedirAyuda } from './asistente/contexto'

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
      detail: `No aparece${sinCategoria.length === 1 ? '' : 'n'} en ninguna página de categoría de la tienda: ${sinCategoria.map((p) => p.name).join(', ')}. Si es una prenda, ponele una. Si es un servicio, como el box de regalo, está bien así.`,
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
      detail: `Es lo que lee Google y lo que contesta dudas: ${sinDescripcion.map((p) => p.name).join(', ')}.`,
      href: '/admin/productos',
    })
  }

  const sinColores = active.filter((p) => (p.colors?.length ?? 0) === 0)
  if (sinColores.length > 0) {
    issues.push({
      id: 'sin-colores',
      level: 'media',
      label: `${sinColores.length} producto${sinColores.length === 1 ? '' : 's'} sin colores cargados`,
      detail: 'La clienta no ve que la puede pedir en otro color.',
      href: '/admin/colores',
    })
  }

  const sinTalles = active.filter((p) => (p.sizes?.length ?? 0) === 0)
  if (sinTalles.length > 0) {
    issues.push({
      id: 'sin-talles',
      level: 'media',
      label: `${sinTalles.length} producto${sinTalles.length === 1 ? '' : 's'} sin talles`,
      detail: `Está bien si son de talle único: ${sinTalles.map((p) => p.name).join(', ')}.`,
      href: '/admin/productos',
    })
  }

  const enStock = active.filter((p) => p.lead_time_weeks_min === 0)
  if (enStock.length === 0 && active.length > 0) {
    issues.push({
      id: 'sin-stock-inmediato',
      level: 'media',
      label: 'Ninguna pieza marcada como "En stock"',
      detail: 'Si tenés algo ya tejido, tildale «En stock» en su ficha.',
      href: '/admin/productos',
    })
  }

  return issues
}

/** Un ajuste de temporada vacío, que Anush resuelve desde el panel. */
interface SetupIssue { id: string; label: string; detail: string; href?: string }

type SupabaseBrowser = ReturnType<typeof createClient>

/** Qué falta terminar de configurar. Lo que se resuelve fuera del panel no va acá (25/12/2026). */
async function findSetupIssues(supabase: SupabaseBrowser): Promise<SetupIssue[]> {
  const navidad = await supabase.from('site_settings').select('key, value').in('key', ['navidad_enabled', 'navidad_encargo_hasta', 'qr_thanks_enabled', 'qr_discount_code'])
  const out: SetupIssue[] = []
  // Navidad: avisar de octubre a mediados de diciembre si no hay fecha.
  const now = new Date()
  const inSeason = now.getMonth() === 9 || now.getMonth() === 10 || (now.getMonth() === 11 && now.getDate() <= 15)
  const settings = Object.fromEntries(((navidad.data ?? []) as Array<{ key: string; value: string }>).map((r) => [r.key, r.value]))
  if (inSeason && settings.navidad_enabled !== 'false' && !(settings.navidad_encargo_hasta ?? '').trim()) {
    out.push({
      id: 'navidad',
      label: 'Navidad está apagada',
      detail: 'Sin fecha límite, el aviso "llega para Navidad" no aparece en el inicio ni en las fichas. La fecha se carga en Configuración, Navidad.',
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
        detail: 'La página /gracias lo muestra, pero el carrito no lo va a aceptar. Crealo en Cupones.',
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
  const [vidriera, setVidriera] = useState<{ lanas: number | null; destacada: string | null; reels: number | null }>({ lanas: null, destacada: null, reels: null })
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
    // Lanas y reels: lo que Anush puede mostrar en la tienda. Tampoco frenan.
    Promise.all([
      supabase.from('yarns').select('id, name, active').eq('active', true).limit(1000),
      supabase.from('site_settings').select('key, value').in('key', [LANA_DESTACADA_KEY, REELS_SETTING_KEY]),
    ]).then(([y, st]) => {
      const lanas = (y.data ?? []) as { id: string; name: string; active: boolean }[], v = Object.fromEntries(((st.data ?? []) as { key: string; value: string }[]).map((x) => [x.key, x.value]))
      setVidriera({ lanas: y.error ? null : lanas.length, destacada: destacadaDe(v[LANA_DESTACADA_KEY], lanas)?.lana.name ?? null, reels: st.error ? null : parseReels(v[REELS_SETTING_KEY]).length })
    }, () => {})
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

  const alDia = stats.newOrders === 0 && !pedidos?.total && stats.newWeavers === 0
  // Preguntas para el ayudante, sacadas de lo que hay hoy: la primera es la que más apura.
  const primero = nuevos[0]?.customer_name?.trim().split(/\s+/)[0]
  const ideas = [
    primero ? `Preparame la respuesta para ${primero}${nuevos[0].tracking_code ? `, ${nuevos[0].tracking_code}` : ''}` : '¿Qué tengo para hoy?',
    pedidos?.viejos ? '¿Qué está atrasado?' : '¿Qué me falta tejer?',
    '¿Cuánto vendí este mes?',
  ]
  const urgentes = issues.filter((i) => i.level === 'alta'), conTiempo = [...setupIssues, ...issues.filter((i) => i.level !== 'alta')]

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Hola, Anush</h2>
          <p>{alDia ? 'Estás al día. No hay nadie esperando respuesta.' : 'Primero, lo que espera respuesta.'}</p>
        </div>
        <a href="/" target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary">Ver la tienda</a>
      </div>

      {/* 1. Lo de hoy: encargos sin responder y pedidos sin marcar, con el botón para resolverlos. */}
      {!alDia && (
        <section aria-label="Para hoy" className="ini-hoy">
          {stats.newOrders > 0 && (
            <PendienteBox
              n={stats.newOrders}
              href="/admin/encargos"
              accion="Responder"
              titulo={stats.newOrders === 1 ? 'encargo sin responder' : 'encargos sin responder'}
            >
              {nuevos.map((o) => {
                const fotos = Array.isArray(o.reference_photos) ? o.reference_photos.length : 0
                return (
                  <li key={o.id}>
                    <b>{o.customer_name}</b>, {(o.garment_type || 'una prenda').toLowerCase()}{o.size ? ` talle ${o.size}` : ''}{fotos > 0 && `, con ${fotos} ${fotos === 1 ? 'foto' : 'fotos'}`} <span>{haceCuanto(o.created_at, loadedAt)}</span>
                  </li>
                )
              })}
              {stats.newOrders > nuevos.length && nuevos.length > 0 && <li><span>y {stats.newOrders - nuevos.length} más</span></li>}
            </PendienteBox>
          )}
          {pedidos && pedidos.total > 0 && (
            <PendienteBox
              n={pedidos.total}
              href="/admin/pedidos"
              accion="Marcar"
              titulo={pedidos.total === 1 ? 'pedido de WhatsApp sin marcar' : 'pedidos de WhatsApp sin marcar'}
            >
              <li>{pedidos.viejos > 0
                ? `${pedidos.viejos === 1 ? 'Uno lleva' : `${pedidos.viejos} llevan`} más de 2 días. En Pedidos tenés el mensaje listo para retomar.`
                : 'Cuando sepas si se vendió, marcalo.'}</li>
            </PendienteBox>
          )}
          {stats.newWeavers > 0 && (
            <PendienteBox
              n={stats.newWeavers}
              href="/admin/tejedoras"
              accion="Ver"
              titulo={stats.newWeavers === 1 ? 'tejedora que se postuló' : 'tejedoras que se postularon'}
            />
          )}
        </section>
      )}

      {/* 2. El ayudante con IA, a la vista. */}
      <PedirAyuda grande ideas={ideas} />

      {/* 3. Lo que Anush puede mostrar: las lanas y los reels estaban al fondo del menú. */}
      <h3 className="ini-titulo">Mostrá en la tienda</h3>
      <div className="ini-vidriera">
        <Link href="/admin/vidriera">
          <b>Vidriera</b>
          <span>Las destacadas, las fotos y las lanas que se ven primero</span>
          <small>Abrir</small>
        </Link>
        <Link href="/admin/lanas">
          <b>Lanas</b>
          <span>{vidriera.destacada ? `Destacás ${vidriera.destacada}` : 'Elegí una para destacar esta semana'}</span>
          <small>{vidriera.lanas == null ? 'Abrir' : `${vidriera.lanas} a la vista`}</small>
        </Link>
        <Link href="/admin/reels">
          <b>Videos</b>
          <span>Tus prendas puestas y en movimiento</span>
          <small>{vidriera.reels == null ? 'Abrir' : `${vidriera.reels} de ${REELS_MAX}`}</small>
        </Link>
        <Link href="/admin/productos/nuevo">
          <b>Prenda nueva</b>
          <span>Fotos, talles y precio</span>
          <small>{stats.activeProducts} en la tienda{stats.draftProducts ? `, ${stats.draftProducts} sin publicar` : ''}</small>
        </Link>
      </div>

      {/* 4. Encargos: qué pidió cada una y en qué quedó. */}
      {recentOrders.length > 0 && (
        <section aria-labelledby="ultimos">
          <div className="ini-titulo con-link">
            <h3 id="ultimos">Últimos encargos</h3>
            <Link href="/admin/encargos">Ver todos</Link>
          </div>
          <div className="ini-lista">
            {recentOrders.map((o) => (
              <Link key={o.id} href="/admin/encargos" className="ini-fila">
                <div><b>{o.customer_name}</b><span>{o.garment_type || 'Una prenda'}{o.size ? `, talle ${o.size}` : ''}</span></div>
                <div className="ini-fila-fin">
                  <span className={`admin-badge ${o.status}`}>{ESTADO[o.status] ?? o.status}</span>
                  <small>{haceCuanto(o.created_at, loadedAt)}</small>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 5. Los números, en una tira: antes eran siete tarjetas grandes. */}
      <h3 className="ini-titulo">Tu tienda en números</h3>
      <div className="ini-numeros">
        <Link href="/admin/productos"><b>{stats.activeProducts}</b> prendas a la venta</Link>
        <Link href="/admin/descuentos"><b>{stats.onOfferProducts}</b> con descuento</Link>
        <Link href="/admin/carritos"><b>{stats.activeCarts}</b> carritos con algo</Link>
        {vipCount != null && <Link href="/admin/suscriptores"><b>{vipCount}</b> en la lista privada</Link>}
        {stats.totalCollections > 0 && <Link href="/admin/colecciones"><b>{stats.totalCollections}</b> {stats.totalCollections === 1 ? 'colección' : 'colecciones'}</Link>}
        {stats.noDescriptionProducts > 0 && <Link href="/admin/productos"><b>{stats.noDescriptionProducts}</b> sin descripción</Link>}
      </div>

      {/* 6. Lo que se ve mal en la tienda queda abierto; lo demás, plegado. */}
      {urgentes.length > 0 && (
        <section aria-labelledby="urgente">
          <h3 className="ini-titulo" id="urgente">Para arreglar en la tienda</h3>
          <Avisos de={urgentes} />
        </section>
      )}
      {conTiempo.length > 0 && (
        <details className="ini-plegado">
          <summary>Cuando tengas un rato <span>{conTiempo.length}</span></summary>
          <Avisos de={conTiempo} />
        </details>
      )}
    </>
  )
}

const ESTADO: Record<string, string> = { new: 'Nuevo', replied: 'Respondido', in_progress: 'En proceso', done: 'Completado', cancelled: 'Cancelado' }

function Avisos({ de }: { de: { id: string; label: string; detail: string; href?: string }[] }) {
  return (
    <div className="ini-lista">
      {de.map((a) => {
        const cuerpo = <div><b>{a.label}</b><span>{a.detail}</span></div>
        return a.href ? <Link key={a.id} href={a.href} className="ini-fila">{cuerpo}<span className="ini-ir">Ver</span></Link> : <div key={a.id} className="ini-fila">{cuerpo}</div>
      })}
    </div>
  )
}

/** Una fila de "Para hoy": cuántos, qué es, detalle opcional y el botón para resolverlo. */
function PendienteBox({ n, titulo, href, accion, children }: {
  n: number
  titulo: string
  href: string
  accion: string
  children?: React.ReactNode
}) {
  return (
    <div>
      <strong>{n}</strong>
      <div><b>{titulo}</b>{children && <ul>{children}</ul>}</div>
      <Link href={href} className="admin-btn admin-btn-primary">{accion}</Link>
    </div>
  )
}
