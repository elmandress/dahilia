'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import { usePathname, useRouter } from 'next/navigation'
import { useCart } from './CartProvider'
import { track } from '@/lib/analytics'
import { useFavorites } from './FavoritesProvider'
import { useScrollLock } from '@/lib/scroll-lock'
import { useFocusTrap } from '@/lib/focus-trap'
import { dahila, Icon } from './ui/Primitives'
import { PriceBlock } from './ui/PriceBlock'
import { waLink, WHATSAPP_DEFAULT } from '@/lib/whatsapp'
import { esBusquedaDeStock } from '@/lib/search-intent'
import { precargarCajon } from './cart-drawer-carga'

// `from`: el precio cambia según el talle y `price` es el más bajo (mismo
// criterio que la tarjeta de la tienda, ver getListingPrice). `list`: el precio
// de lista de ese talle, para mostrar el tachado cuando hay descuento.
interface Suggestion { slug: string; name: string; photo: string; price: number; list?: number; from?: boolean; soldout: boolean }

// 7 ítems (antes 8): "Sobre nosotros" salió del header — sigue en el footer.
// Regla del propio skill dahila-storefront (5-7 links horizontales, Miller's
// Law/Hick's Law) y auditoría 03/09/2026. "Tejé con Dahila" se mantiene a
// propósito pese a ser el otro candidato a recortar: hoy es el único canal de
// reclutamiento de tejedoras del sitio, y esa es justo la pieza que más
// necesita visibilidad ahora mismo.
const NAV_ITEMS = [
  { id: '/tienda',      label: 'Tienda', mega: true },
  { id: '/colecciones', label: 'Colecciones' },
  { id: '/ofertas',     label: 'Ofertas', accent: true },
  { id: '/encargo',     label: 'A medida' },
  // "Regalos" salió de acá (25/12/2026, pedido de SIAR): la tarjeta de regalo
  // sigue en el menú de Tienda, en el pie y donde alguien pregunta si es regalo.
  { id: '/blog',        label: 'Notas' },
  { id: '/tejedoras',   label: 'Tejé con Dahila' },
  { id: '/contacto',    label: 'Contacto' },
]

// Fallback de categorías del mega-menú. Antes esta lista era la ÚNICA fuente
// ("estática a propósito, para no pagar una consulta por render"): una
// categoría nueva creada en el admin no aparecía en la navegación hasta que
// alguien editara este archivo. Ese motivo ya no existe — el layout raíz lee
// el catálogo cacheado (lib/catalog.ts) y le pasa las categorías reales, sin
// consultas extra. La lista queda solo como red de seguridad para el modo
// snapshot/DB caída.
const MEGA_CATEGORIES_FALLBACK = [
  { slug: 'tops',       label: 'Tops' },
  { slug: 'cardigans',  label: 'Cardigans' },
  { slug: 'accesorios', label: 'Accesorios' },
  { slug: 'sets',       label: 'Sets' },
]

export interface PromoBar {
  enabled: boolean
  text: string
  link: string
  bg: string
  fg: string
}

/** Instagram y WhatsApp al pie del menú del celular: 44 px de alto o más. */
const socialLink: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, minWidth: 44,
  color: dahila.ink700, textDecoration: 'none',
  fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 400, letterSpacing: '0.02em',
}

/**
 * Link del header que precarga su página recién con la intención: el mouse
 * encima, el foco del teclado o el dedo apoyado (INT-2, revisión final
 * 05/11/2026). Con el prefetch al entrar en pantalla, cada página bajaba el
 * JS de las siete secciones del menú de escritorio y de favoritos (~30 KB
 * comprimidos) aunque nadie las fuera a abrir. Es el patrón de la guía de
 * Next (linking-and-navigating, "Disabling prefetching"):
 * prefetch={activo ? null : false}.
 */
function LinkConIntencion({ onMouseEnter, onFocus, onTouchStart, ...props }: React.ComponentProps<typeof Link>) {
  const [activo, setActivo] = useState(false)
  return (
    <Link
      {...props}
      prefetch={activo ? null : false}
      onMouseEnter={(e) => { setActivo(true); onMouseEnter?.(e) }}
      onFocus={(e) => { setActivo(true); onFocus?.(e) }}
      onTouchStart={(e) => { setActivo(true); onTouchStart?.(e) }}
    />
  )
}

export function Header({
  promo,
  showOfertas = true,
  showColecciones = true,
  showRegalo = true,
  categories,
  readyToShipCount = 0,
  waUrl,
}: {
  promo?: PromoBar
  showOfertas?: boolean
  showColecciones?: boolean
  showRegalo?: boolean
  /** Categorías reales del catálogo (las pasa el layout raíz). Vacío o ausente
   *  → se usa el fallback estático. */
  categories?: { slug: string; label: string }[]
  /** Piezas ya tejidas, listas para despachar (isReadyToShip). En 0 el enlace
   *  "En stock" del menú no se muestra: nunca se linkea una página vacía. */
  readyToShipCount?: number
  /** WhatsApp de Configuración (contact_whatsapp_url): antes el menú tenía el
   *  número escrito a mano (VIS-12). */
  waUrl?: string
}) {
  const megaCategories = categories && categories.length > 0 ? categories : MEGA_CATEGORIES_FALLBACK
  // "Ofertas" y "Colecciones" son ítems estacionales: el layout los prende
  // solo cuando hay contenido real detrás (descuentos vigentes / colecciones
  // publicadas o teaser de drop). Un ítem permanente hacia una página vacía
  // entrena a ignorar la navegación.
  const navItems = NAV_ITEMS.filter((it) =>
    (showOfertas || it.id !== '/ofertas') &&
    (showColecciones || it.id !== '/colecciones') &&
    (showRegalo || it.id !== '/regalo')
  )
  const [open, setOpen] = useState(false)
  // Los links del menú del celular precargan solo con el menú abierto (INT-2).
  const siMenu = open ? null : false
  const [showSearch, setShowSearch] = useState(false)
  const [searchVal, setSearchVal] = useState('')
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  // Términos sin resultados ya medidos en esta sesión (uno por término).
  const noResultsSent = useRef<Set<string>>(new Set())
  const [searching, setSearching] = useState(false)
  const [megaOpen, setMegaOpen] = useState(false)
  // Small close delay so moving the mouse from the "Tienda" trigger down into
  // the panel (crossing the gap below the header) doesn't snap it shut.
  const megaTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelMegaClose = useCallback(() => {
    if (megaTimer.current) { clearTimeout(megaTimer.current); megaTimer.current = null }
  }, [])
  const openMega = useCallback(() => { cancelMegaClose(); setMegaOpen(true) }, [cancelMegaClose])
  const scheduleMegaClose = useCallback(() => {
    cancelMegaClose()
    megaTimer.current = setTimeout(() => setMegaOpen(false), 180)
  }, [cancelMegaClose])

  const { cartCount, hasMounted, openDrawer } = useCart()
  const { count: favCount, hasMounted: favMounted } = useFavorites()
  const showBadge = hasMounted && cartCount > 0
  const showFavBadge = favMounted && favCount > 0
  const pathname = usePathname()
  const router = useRouter()

  // Live search suggestions — debounced fetch while the search box is open.
  useEffect(() => {
    const q = searchVal.trim()
    if (!showSearch || q.length < 2) {
      // Clear stale results when the query is too short (syncing UI to input —
      // an acceptable use of setState in an effect).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSuggestions([])
      return
    }
    let cancelled = false
    const t = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
        const data = await res.json()
        if (!cancelled) {
          const results = data.results || []
          setSuggestions(results)
          // Lo que se busca y no está en la tienda: demanda que hasta ahora no
          // se veía en ningún lado. Desde 4 letras (antes son pedazos de
          // palabra) y una vez por término. En Umami se lee sin configurar
          // nada; en GA4 llega como "search" con search_term.
          const term = q.toLowerCase()
          if (results.length === 0 && q.length >= 4 && !noResultsSent.current.has(term)) {
            noResultsSent.current.add(term)
            track('search_no_results', { q }, { name: 'search', params: { search_term: q, search_results: 0 } })
          }
        }
      } catch {
        if (!cancelled) setSuggestions([])
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 220)
    return () => { cancelled = true; clearTimeout(t) }
  }, [searchVal, showSearch])

  // Mobile menu: lock body scroll while open, close on route change + Esc.
  useScrollLock(open)
  useEffect(() => {
    // Closing transient overlays when the route changes — syncing UI to
    // navigation, a legitimate setState-in-effect.
    /* eslint-disable react-hooks/set-state-in-effect */
    setOpen(false)
    setShowSearch(false)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  // El menú del celular es un panel modal como el carrito: al abrirlo el foco
  // entra, Tab no se escapa a la página de atrás y al cerrarlo vuelve al botón
  // Menú. Antes el foco se quedaba en el botón y Tab seguía por la página
  // tapada (prueba de teclado, 19/09/2026).
  const menuRef = useRef<HTMLElement | null>(null)
  useFocusTrap(menuRef, open)
  // La búsqueda se abre en línea en el header. Al cerrarla (Escape o la X), el
  // foco vuelve al botón Buscar; si no, quedaba perdido en el <body>.
  const searchBtnRef = useRef<HTMLButtonElement | null>(null)
  const closeSearch = () => {
    setShowSearch(false)
    setSearchVal('')
    requestAnimationFrame(() => searchBtnRef.current?.focus())
  }

  // Admin uses its own layout/chrome — never render the public header there.
  // /ig es la landing de la bio de Instagram: pensada como un Linktree (una
  // columna, cero salidas que no sean las 3-4 que importan) — el mega-menú de
  // 7 ítems y el buscador contradecían ese propósito (auditoría 03/09/2026).
  if (pathname.startsWith('/admin') || pathname === '/ig') return null

  const iconBtn: React.CSSProperties = {
    background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: 0,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  }

  const submitSearch = (e?: React.SyntheticEvent) => {
    e?.preventDefault()
    if (searchVal.trim()) {
      const q = searchVal.trim()
      track('search', { q }, { params: { search_term: q } })
      // "en stock", "ya tejido"… van al filtro de lo que está en stock: la
      // grilla de /tienda busca palabras y con "en stock" quedaba vacía
      // aunque las sugerencias mostraran las piezas (CRO-20).
      router.push(esBusquedaDeStock(q) ? '/tienda?ya=1' : `/tienda?q=${encodeURIComponent(q)}`)
      setShowSearch(false)
      setSearchVal('')
    }
  }

  // Promo bar is CMS-driven; fall back to the brand benefits line. Hidden only
  // when the owner explicitly turns it off or clears the text.
  const promoText = (promo?.text ?? '').trim() || 'Hecho a mano en Uruguay · Envío a todo el país · A medida'
  const promoEnabled = promo?.enabled !== false && promoText.length > 0
  const promoBg = (promo?.bg ?? '').trim() || dahila.ink900
  const promoFg = (promo?.fg ?? '').trim() || '#fff'
  const promoLink = (promo?.link ?? '').trim()

  return (
    <>
      {/* Announcement / promo bar — text/link/colours editable from the admin. */}
      {promoEnabled && (
        // <aside> y no <div role="note">: queda como región con nombre, que el lector
        // de pantalla puede listar y saltear (axe "region", 19/09/2026).
        <aside className="announce-bar" aria-label="Aviso" style={{
          background: promoBg, color: promoFg,
          textAlign: 'center', padding: '8px 16px',
          fontFamily: dahila.fontSans, fontSize: 11.5, fontWeight: 400,
          letterSpacing: '0.08em', textTransform: 'uppercase',
        }}>
          {promoLink ? (
            <Link href={promoLink} style={{ color: promoFg, textDecoration: 'none' }}>{promoText}</Link>
          ) : promoText}
        </aside>
      )}

      <header className="site-header" style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(255,255,255,0.94)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        borderBottom: `1px solid ${dahila.border}`,
      }}>
        <div className="site-header-inner" style={{
          maxWidth: 1280, margin: '0 auto',
          padding: '14px 24px',
          display: 'flex', alignItems: 'center', gap: 20,
        }}>
          {/* Left: hamburger (mobile only). Visibility is controlled by the
              .nav-mobile CSS class — we deliberately do NOT set `display` inline
              here, because an inline display would override the class's
              `display:none` and leak the hamburger onto desktop. */}
          <button
            onClick={() => setOpen(!open)}
            className="nav-mobile"
            aria-label="Menú"
            aria-expanded={open}
            aria-controls="mobile-menu"
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer', padding: 0,
              width: 34, height: 34, minWidth: 34, minHeight: 34,
              alignItems: 'center', justifyContent: 'center',
              color: dahila.ink900,
            }}
          >
            <Icon name={open ? 'x' : 'list'} size={22}/>
          </button>

          <Link href="/" className="brand-link" style={{
            display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none',
            marginRight: 8,
          }}>
            {/* Sin fetchPriority: el LCP es el hero/foto de producto — pedir el
                isotipo con prioridad alta competía por ancho de banda con la
                imagen que sí define el LCP (y junto a loading=lazy era un hint
                contradictorio para el navegador). eager porque siempre está
                above the fold. */}
            <Image src="/isotype-color.png" alt="" width={34} height={34} loading="eager" style={{ objectFit: 'contain' }} className="brand-mark" />
            <span className="brand-wordmark" style={{
              fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 22,
              color: dahila.ink900, letterSpacing: '0.18em',
            }}>DAHILA</span>
          </Link>

          {/* Center-left: horizontal nav (desktop) */}
          <nav className="nav-desktop" aria-label="Principal" style={{ display: 'flex', alignItems: 'center', gap: 26, flex: 1 }}>
            {navItems.map((it) => {
              const base = it.id.split('?')[0]
              const on = !it.id.includes('?') && pathname === base
              const accentColor = it.accent ? '#B6314A' : (on ? dahila.ink900 : dahila.ink700)
              const linkStyle: React.CSSProperties = {
                textDecoration: 'none',
                fontFamily: dahila.fontSans, fontSize: 12, fontWeight: it.accent ? 500 : 400,
                letterSpacing: '0.06em', textTransform: 'uppercase',
                color: accentColor,
                paddingBottom: 2,
                borderBottom: on ? `1px solid ${accentColor}` : '1px solid transparent',
                transition: `color 140ms ${dahila.ease}`,
              }

              if (it.mega) {
                return (
                  <div
                    key={it.id}
                    onMouseEnter={openMega}
                    onMouseLeave={scheduleMegaClose}
                    style={{ display: 'inline-flex', alignItems: 'center' }}
                  >
                    <Link
                      href={it.id}
                      style={linkStyle}
                      aria-haspopup="true"
                      aria-expanded={megaOpen}
                      onFocus={openMega}
                    >
                      {it.label}
                    </Link>
                  </div>
                )
              }
              return (
                <LinkConIntencion key={it.id} href={it.id} style={linkStyle}>{it.label}</LinkConIntencion>
              )
            })}
          </nav>

          {/* Right: search (inline expand) + cart */}
          <div className="header-actions" style={{
            display: 'flex', gap: 16, alignItems: 'center', color: dahila.ink900,
            marginLeft: 'auto',
          }}>
            {showSearch ? (
              <div className="header-search-wrap" style={{ position: 'relative' }}>
                <form onSubmit={submitSearch} className="header-search" style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  borderBottom: `1px solid ${dahila.borderStrong}`,
                }}>
                  <Icon name="magnifying-glass" size={16} color={dahila.ink500} />
                  <input
                    type="text"
                    placeholder="Buscar..."
                    value={searchVal}
                    onChange={(e) => setSearchVal(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); closeSearch() } }}
                    aria-label="Buscar prendas"
                    style={{
                      background: 'transparent', border: 'none',
                      fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900,
                      // clamp en vez de un ancho fijo: en pantallas muy angostas
                      // (<360px) 160px quedaba apretado contra el resto del header.
                      width: 'clamp(110px, 32vw, 160px)',
                    }}
                  />
                  {/* Buscar con una foto: la mira el asistente. Solo se ve si está prendido (globals.css, .ac-buscar). */}
                  <label className="ac-buscar" title="Buscar con una foto">
                    <Icon name="camera" size={20} color={dahila.wine600} />
                    <input type="file" accept="image/*" aria-label="Buscar con una foto" onChange={(e) => {
                      const f = e.target.files?.[0]; e.target.value = ''
                      if (f) { window.dispatchEvent(new CustomEvent('dahila:foto', { detail: f })); closeSearch() }
                    }} />
                  </label>
                  <button type="button" onClick={closeSearch} style={{ ...iconBtn, padding: 2 }} aria-label="Cerrar búsqueda">
                    <Icon name="x" size={16}/>
                  </button>
                </form>

                {/* Live suggestions */}
                {searchVal.trim().length >= 2 && (
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 10px)', right: 0,
                    width: 320, maxWidth: '85vw',
                    background: '#fff', borderRadius: 12,
                    border: `1px solid ${dahila.border}`, boxShadow: dahila.shadowMd,
                    overflow: 'hidden', zIndex: 60,
                  }}>
                    {searching && suggestions.length === 0 ? (
                      <div style={{ padding: '16px', fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink500 }}>Buscando…</div>
                    ) : suggestions.length === 0 ? (
                      // Sin resultados ya no es un callejón (21/10/2026): lo
                      // que se busca y no está ("chaleco hombre", "bolero",
                      // "pantalón") casi siempre se puede tejer a pedido.
                      <div style={{ padding: '14px 16px', fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink700, lineHeight: 1.5 }}>
                        <div>No lo tengo en la tienda, pero se puede tejer a pedido.</div>
                        <Link
                          href={`/encargo?idea=${encodeURIComponent(searchVal.trim())}`}
                          onClick={() => { track('encargo_click', { source: 'buscador_sin_resultados', q: searchVal.trim() }); setShowSearch(false); setSearchVal('') }}
                          style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 4, color: dahila.wine600, fontWeight: 500, textDecoration: 'underline', textUnderlineOffset: 3 }}
                        >
                          Pedir «{searchVal.trim()}» a medida
                        </Link>
                        {/* O llevarse algo que ya está tejido, sin la espera
                            del encargo (CRO-20). Solo si hay. */}
                        {readyToShipCount > 0 && (
                          <Link
                            href="/tienda?ya=1"
                            onClick={() => { setShowSearch(false); setSearchVal('') }}
                            style={{ display: 'flex', alignItems: 'center', minHeight: 44, color: dahila.ink900, textDecoration: 'underline', textUnderlineOffset: 3 }}
                          >
                            Ver las ya tejidas ({readyToShipCount})
                          </Link>
                        )}
                      </div>
                    ) : (
                      <>
                        {suggestions.map((sug) => (
                          <Link
                            key={sug.slug}
                            href={`/tienda/${sug.slug}`}
                            onClick={() => { track('search_select', { q: searchVal.trim(), to: sug.slug }); setShowSearch(false); setSearchVal('') }}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 12,
                              padding: '10px 14px', textDecoration: 'none', color: 'inherit',
                              borderBottom: `1px solid ${dahila.border}`,
                            }}
                          >
                            <div style={{ position: 'relative', width: 40, height: 50, flexShrink: 0, borderRadius: 6, overflow: 'hidden', background: dahila.cream50 }}>
                              <ImagenConRespaldo slug={sug.slug} src={sug.photo} alt="" fill sizes="40px" style={{ objectFit: 'cover' }} />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 14, color: dahila.ink900, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sug.name}</div>
                              {/* El mismo bloque de precio que la tarjeta: con
                                  descuento, el final en rojo y el de lista
                                  tachado (VIS-15). */}
                              <PriceBlock size="sm" list={sug.list ?? sug.price} final={sug.price} from={sug.from} soldOut={sug.soldout} />
                            </div>
                          </Link>
                        ))}
                        <button
                          onClick={submitSearch}
                          style={{
                            width: '100%', textAlign: 'left', background: dahila.cream50, border: 'none', cursor: 'pointer',
                            padding: '11px 14px', fontFamily: dahila.fontSans, fontSize: 12,
                            color: dahila.ink900, letterSpacing: '0.04em',
                          }}
                        >
                          Ver todos los resultados →
                        </button>
                      </>
                    )}
                    {/* Aparte del buscador de siempre, para quien quiera. Solo se ve si el asistente está prendido (globals.css, .ac-lupa). */}
                    <button type="button" className="ac-lupa" onClick={() => { window.dispatchEvent(new CustomEvent('dahila:preguntar', { detail: searchVal.trim() })); closeSearch() }}>
                      <i aria-hidden="true" /><span><b>¿No lo encontrás? Preguntale a la IA</b>«{searchVal.trim()}»</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button ref={searchBtnRef} onClick={() => setShowSearch(true)} style={{ ...iconBtn, width: 34, height: 34, minWidth: 34, minHeight: 34 }} aria-label="Buscar">
                <Icon name="magnifying-glass" size={20}/>
              </button>
            )}

            {/* Con intención y no al cargar (INT-2): el corazón está en cada
                página y precargaba /favoritos (~6 KB de JS) en todas. */}
            <LinkConIntencion
              href="/favoritos"
              style={{ ...iconBtn, position: 'relative', width: 34, height: 34, minWidth: 34, minHeight: 34, color: dahila.ink900, textDecoration: 'none' }}
              aria-label={`Favoritos${showFavBadge ? ` (${favCount})` : ''}`}
            >
              <Icon name="heart" size={20}/>
              {showFavBadge && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute', top: -1, right: -3,
                    minWidth: 17, height: 17, borderRadius: 999,
                    background: dahila.ink900, color: '#fff',
                    fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 500,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 5px', lineHeight: 1,
                    boxShadow: '0 0 0 2px #fff',
                  }}
                >{favCount}</span>
              )}
            </LinkConIntencion>

            {/* El contenido del cajón baja aparte (INT-2): empieza a bajar
                con el mouse encima, el foco o el dedo apoyado, antes del clic. */}
            <button
              onClick={openDrawer}
              onPointerEnter={precargarCajon}
              onPointerDown={precargarCajon}
              onFocus={precargarCajon}
              style={{ ...iconBtn, position: 'relative', width: 34, height: 34, minWidth: 34, minHeight: 34 }}
              aria-label={`Abrir carrito${showBadge ? ` (${cartCount})` : ''}`}
            >
              <Icon name="shopping-bag" size={20}/>
              {showBadge && (
                <span
                  key={cartCount}
                  aria-hidden="true"
                  className="cart-badge-pop"
                  style={{
                    position: 'absolute', top: -1, right: -3,
                    minWidth: 17, height: 17, borderRadius: 999,
                    background: '#B6314A', color: '#fff',
                    fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 500,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 5px', lineHeight: 1,
                    boxShadow: '0 0 0 2px #fff',
                  }}
                >{cartCount}</span>
              )}
            </button>
          </div>
        </div>

        {/* Mega-menu (desktop) — drops from the Tienda item, full width */}
        <div
          className="mega-menu"
          onMouseEnter={openMega}
          onMouseLeave={scheduleMegaClose}
          inert={!megaOpen}
          style={{
            position: 'absolute', left: 0, right: 0, top: '100%',
            background: '#fff',
            borderTop: `1px solid ${dahila.border}`,
            borderBottom: `1px solid ${dahila.border}`,
            boxShadow: megaOpen ? dahila.shadowMd : 'none',
            overflow: 'hidden',
            maxHeight: megaOpen ? 360 : 0,
            opacity: megaOpen ? 1 : 0,
            transition: `max-height 220ms ${dahila.ease}, opacity 180ms ${dahila.ease}`,
            pointerEvents: megaOpen ? 'auto' : 'none',
          }}
        >
          <div style={{
            maxWidth: 1280, margin: '0 auto', padding: '28px 24px',
            display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.2fr)', gap: 32, alignItems: 'start',
          }}>
            {/* Categories */}
            <div>
              <div style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: dahila.ink500, marginBottom: 14 }}>
                Categorías
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <li>
                  <Link href="/tienda" onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: dahila.ink900 }}>
                    Toda la colección
                  </Link>
                </li>
                {/* "En stock" vive acá y no como bloque destacado arriba de la
                    grilla de /tienda (pedido de Mati, 04/09/2026): es una forma
                    más de recorrer el catálogo, al lado de las categorías. */}
                {readyToShipCount > 0 && (
                  <li>
                    <Link href="/tienda?ya=1" onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: dahila.ink900, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span aria-hidden style={{ width: 7, height: 7, borderRadius: 999, background: '#1E8449' }} />
                      Ya tejidas
                      <span style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500 }}>({readyToShipCount})</span>
                    </Link>
                  </li>
                )}
                {megaCategories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/tienda/${c.slug}`} onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: dahila.ink700 }}>
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick links */}
            <div>
              <div style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: dahila.ink500, marginBottom: 14 }}>
                Descubrir
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {showOfertas && (
                  <li><Link href="/ofertas" onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: '#B6314A' }}>Ofertas</Link></li>
                )}
                {showColecciones && (
                  <li><Link href="/colecciones" onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: dahila.ink700 }}>Colecciones</Link></li>
                )}
                {showRegalo && (
                  <li><Link href="/regalo" onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: dahila.wine600 }}>Tarjeta de regalo</Link></li>
                )}
                <li><Link href="/encargo" onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: dahila.ink700 }}>Encargo a medida</Link></li>
                <li><Link href="/atelier" onClick={() => setMegaOpen(false)} style={{ textDecoration: 'none', fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17, color: dahila.ink700 }}>Sobre nosotros</Link></li>
              </ul>
            </div>

            {/* Featured promo tile — con ofertas activas manda ahí; si no, a la colección */}
            <Link
              href={showOfertas ? '/ofertas' : '/tienda'}
              onClick={() => setMegaOpen(false)}
              style={{
                position: 'relative', display: 'block',
                borderRadius: 12, overflow: 'hidden',
                background: dahila.cream100, minHeight: 150, textDecoration: 'none',
              }}
            >
              <div style={{ position: 'relative', width: '100%', height: 150 }}>
                <Image src="/photos/top-lace-parque.jpg" alt="" fill quality={82} sizes="420px" style={{ objectFit: 'cover' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(31,26,27,0.55), rgba(31,26,27,0))' }} />
                <div style={{ position: 'absolute', left: 16, bottom: 14, color: '#fff' }}>
                  <div style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', opacity: 0.9 }}>Temporada</div>
                  <div style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 22 }}>{showOfertas ? 'Ver ofertas →' : 'Ver la colección →'}</div>
                </div>
              </div>
            </Link>
          </div>
        </div>

      </header>

      {/* Mobile menu — rendered OUTSIDE the <header> so backdrop-filter on the
          sticky header doesn't create a new stacking context that traps these
          fixed-position overlays and clips/hides them on iOS Safari / Chrome. */}
      <div
        className="mobile-menu-scrim"
        onClick={() => setOpen(false)}
        aria-hidden={!open}
        style={{
          position: 'fixed', inset: 0, zIndex: 80,
          background: 'rgba(20,16,17,0.4)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
          transition: `opacity 220ms ${dahila.ease}`,
        }}
      />
      <aside
        id="mobile-menu"
        ref={menuRef}
        className="mobile-menu-panel"
        inert={!open}
        aria-label="Menú"
        style={{
          position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 81,
          width: 'min(320px, 86vw)',
          background: '#fff',
          display: 'flex', flexDirection: 'column',
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: `transform 280ms ${dahila.ease}`,
          boxShadow: open ? '20px 0 50px -30px rgba(31,26,27,0.4)' : 'none',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: `1px solid ${dahila.border}`,
        }}>
          <span style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 20, letterSpacing: '0.16em', color: dahila.ink900 }}>DAHILA</span>
          <button onClick={() => setOpen(false)} aria-label="Cerrar menú" style={{
            background: 'transparent', border: 'none', cursor: 'pointer', color: dahila.ink900,
            width: 32, height: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon name="x" size={20} />
          </button>
        </div>
        {/* prefetch={siMenu}: el panel cerrado está corrido a la izquierda,
            pegado a la pantalla, y next/link precarga lo que está a menos de
            200 px de ella. Así, cada página del celular bajaba el JS de doce
            secciones con el menú cerrado (INT-2). Abierto, precarga todo lo
            que se ve, como siempre. */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 20px 16px', display: 'flex', flexDirection: 'column' }}>
          {navItems.map((it) => {
            const base = it.id.split('?')[0]
            const on = !it.id.includes('?') && pathname === base
            return (
              <div key={it.id} style={{ borderBottom: `1px solid ${dahila.border}` }}>
                <Link href={it.id} prefetch={siMenu} onClick={() => setOpen(false)} style={{
                  textDecoration: 'none',
                  fontFamily: dahila.fontSans, fontSize: 16, fontWeight: it.accent ? 500 : (on ? 500 : 300),
                  color: it.accent ? '#B6314A' : dahila.ink900, textAlign: 'left', padding: '15px 0',
                  letterSpacing: '0.04em',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}>
                  <span>{it.label}</span>
                  {on && <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: it.accent ? '#B6314A' : dahila.ink900 }} />}
                </Link>
                {/* Categorías bajo "Tienda" — paridad con el mega-menú de
                    desktop: desde Instagram (mobile) una categoría queda a
                    2 taps en vez de obligar a scrollear la tienda entera. */}
                {it.mega && (
                  <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 10 }}>
                    {/* Paridad con el mega-menú de desktop. 12 px arriba y
                        abajo: con 7 medían 35 px, debajo de los 44 del
                        dedo (VIS-12, 04/11/2026). */}
                    {readyToShipCount > 0 && (
                      <Link href="/tienda?ya=1" prefetch={siMenu} onClick={() => setOpen(false)} style={{
                        textDecoration: 'none',
                        fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 400,
                        color: dahila.ink900, padding: '12px 0 12px 14px',
                        letterSpacing: '0.03em', display: 'inline-flex', alignItems: 'center', gap: 8,
                      }}>
                        <span aria-hidden style={{ width: 7, height: 7, borderRadius: 999, background: '#1E8449' }} />
                        Ya tejidas ({readyToShipCount})
                      </Link>
                    )}
                    {megaCategories.map((c) => (
                      <Link key={c.slug} href={`/tienda/${c.slug}`} prefetch={siMenu} onClick={() => setOpen(false)} style={{
                        textDecoration: 'none',
                        fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300,
                        color: dahila.ink700, padding: '12px 0 12px 14px',
                        letterSpacing: '0.03em',
                      }}>
                        {c.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          <Link href="/favoritos" prefetch={siMenu} onClick={() => setOpen(false)} style={{
            textDecoration: 'none',
            fontFamily: dahila.fontSans, fontSize: 16, fontWeight: 300,
            color: dahila.ink900, textAlign: 'left', padding: '15px 0',
            letterSpacing: '0.04em', borderBottom: `1px solid ${dahila.border}`,
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <Icon name="heart" size={18} color={dahila.ink700} />
            <span>Favoritos{showFavBadge ? ` (${favCount})` : ''}</span>
          </Link>
        </nav>
        {/* Íconos de 44 px con el nombre al lado (VIS-12): eran de 20×23 y no
            entraban en la regla táctil (son <a>, no <button>). El WhatsApp sale
            de Configuración, no del número escrito a mano. */}
        <div style={{ padding: '10px 20px calc(env(safe-area-inset-bottom, 0px) + 10px)', borderTop: `1px solid ${dahila.border}`, display: 'flex', gap: 20 }}>
          <a href="https://www.instagram.com/dahila.crochet/" target="_blank" rel="noopener noreferrer" style={socialLink}>
            <Icon name="instagram-logo" size={20} /> Instagram
          </a>
          <a href={waLink(waUrl) ?? WHATSAPP_DEFAULT} target="_blank" rel="noopener noreferrer" style={socialLink}>
            <Icon name="whatsapp-logo" size={20} /> WhatsApp
          </a>
        </div>
      </aside>
    </>
  )
}
