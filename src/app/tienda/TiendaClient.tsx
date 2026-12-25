'use client'

import { Fragment, useState, useMemo, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import type { Product, Category, Color, Discount } from '@/lib/types'
import { ProductCard } from '@/components/ProductCard'
import { LugarAsistente } from '@/components/LugarAsistente'
import { CATEGORIA_SEO } from '@/lib/seo-copy'
import { FOTOS_RESPALDO } from '@/lib/fotos-respaldo'
import { getListingPrice, resolveDiscountPercent, BLUR_DATA_URL, isReadyToShip, normalizeText, productPhotoAlt } from '@/lib/types'
import { productSearchScore } from '@/lib/vocabulario'
import { useCart } from '@/components/CartProvider'
import { dahila, Eyebrow, Chip, Icon, Breadcrumb, Button } from '@/components/ui/Primitives'
import { track } from '@/lib/analytics'
import { readRecentlyViewed, type RecentItem } from '@/lib/recentlyViewed'

/** Reads recently-viewed from localStorage and shows a strip above the grid.
 *  Read-only here (no "current" product to register — this is a listing
 *  page, not a PDP); misma fuente que RecentlyViewed.tsx (la de la PDP). */
function RecentlyViewedStrip() {
  const [items, setItems] = useState<RecentItem[]>([])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(readRecentlyViewed())
  }, [])

  if (items.length < 2) return null

  return (
    <section className="tienda-recent">
      <div style={{
        fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.18em',
        textTransform: 'uppercase', color: dahila.ink500, marginBottom: 16,
      }}>
        Viste hace poco
      </div>
      <div style={{
        display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 4,
        scrollSnapType: 'x proximity',
      }}>
        {items.slice(0, 6).map((p) => (
          <Link
            key={p.slug}
            href={`/tienda/${p.slug}`}
            className="tienda-recent-item"
            style={{
              flexShrink: 0, width: 100, textDecoration: 'none', color: 'inherit',
              scrollSnapAlign: 'start',
            }}
          >
            <div className="tienda-recent-thumb" style={{
              position: 'relative', width: 100, height: 124,
              borderRadius: 8, overflow: 'hidden', background: dahila.cream50, marginBottom: 6,
            }}>
              <ImagenConRespaldo slug={p.slug} src={p.photo} alt={productPhotoAlt(p.name)} fill quality={82} sizes="100px"
                placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />
            </div>
            <div style={{ fontFamily: dahila.fontSans, fontSize: 11, color: dahila.ink900, lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {p.name}
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

// Quick-view is only needed once the shopper opens it — load it on demand so
// it stays out of the initial tienda bundle.
const QuickViewModal = dynamic(
  () => import('@/components/QuickViewModal').then((m) => m.QuickViewModal),
  { ssr: false }
)

type SortKey = 'destacados' | 'recientes' | 'precio-asc' | 'precio-desc' | 'nombre'

const SORT_LABELS: Record<SortKey, string> = {
  destacados: 'Destacados',
  recientes: 'Más recientes',
  'precio-asc': 'Precio: de menor a mayor',
  'precio-desc': 'Precio: de mayor a menor',
  nombre: 'Nombre (A–Z)',
}
const SORT_KEYS = Object.keys(SORT_LABELS) as SortKey[]

// Predicado compartido: se usa tanto para la grilla real (con los valores
// aplicados) como para el conteo de vista previa del borrador en mobile
// ("Ver 8 resultados") — mismo criterio, dos snapshots distintos.
function matchesFilters(p: Product, opts: {
  filter: string; search: string; colorIds: string[]; sizes: string[]
  maxEff: number; onlyDiscount: boolean; hideOutOfStock: boolean; onlyReadyToShip: boolean; discounts: Discount[]
}) {
  const matchesCat = opts.filter === 'todo' || p.category?.slug === opts.filter
  // Mismo normalizado que el dropdown del header (/api/search): sin esto,
  // buscar "amelie" sugería "Top AMÉLIE" y al apretar Enter esta grilla
  // contestaba "No encontramos prendas con esos filtros" — la tilde la
  // escribe casi nadie desde el teléfono.
  // Desde el 08/10/2026 también busca en categoría y colores, con sinónimos
  // rioplatenses ("buzo", "saco", "musculosa"): ver lib/vocabulario.ts.
  const q = normalizeText(opts.search)
  const matchesSearch = !q || productSearchScore(p, q) >= 0
  const matchesColor =
    opts.colorIds.length === 0 || (p.colors ?? []).some((c) => opts.colorIds.includes(c.id))
  const matchesSize =
    opts.sizes.length === 0 ||
    (p.sizes ?? []).some((s) => opts.sizes.includes(s.size) && s.available !== false)
  // Precio "desde" (el mismo que muestra la tarjeta). "Con descuento" = hay un
  // descuento que aplica: comparar contra el precio base marcaba como rebajada
  // cualquier pieza con un talle más barato que la base.
  const finalPrice = getListingPrice(p, opts.discounts)
  const matchesPrice = opts.maxEff <= 0 || finalPrice <= opts.maxEff
  const matchesDiscount = !opts.onlyDiscount || resolveDiscountPercent(p, opts.discounts) > 0
  const matchesStock = !opts.hideOutOfStock || p.status !== 'soldout'
  const matchesReady = !opts.onlyReadyToShip || isReadyToShip(p)
  return matchesCat && matchesSearch && matchesColor && matchesSize && matchesPrice && matchesDiscount && matchesStock && matchesReady
}

export function TiendaClient({
  initialProducts, conRegalo = false,
  categories,
  colors,
  discounts,
  initialFilter,
  initialSearch,
  initialColor,
  initialMax,
  initialSort,
  initialOnlyOffers,
  initialSize,
  initialHideOutOfStock,
  initialOnlyReadyToShip,
  guides = [],
  conFotoPrimero = false,
}: {
  initialProducts: Product[]
  /** La tarjeta de regalo está prendida (Configuración). */
  conRegalo?: boolean
  /** Base caída: las prendas con copia local de foto van primero, para que la
   *  tienda no abra con una grilla de marcadores (20/09/2026). */
  conFotoPrimero?: boolean
  categories: Category[]
  colors: Color[]
  discounts: Discount[]
  initialFilter: string
  initialSearch?: string
  initialColor?: string
  initialMax?: string
  initialSort?: string
  initialOnlyOffers?: boolean
  initialSize?: string
  initialHideOutOfStock?: boolean
  initialOnlyReadyToShip?: boolean
  /** Notas del blog de esta categoría (solo en /tienda/[categoría]). */
  guides?: { slug: string; title: string; excerpt: string }[]
}) {
  const router = useRouter()

  // Carrusel de categorías: al aterrizar en /tienda/bolsos desde el
  // mega-menú, el chip activo puede quedar fuera de pantalla a la derecha —
  // se trae a la vista una sola vez al montar, sin animación (es estado
  // inicial, no un cambio que haya que dramatizar).
  const catsRailRef = useRef<HTMLDivElement>(null)
  // Envoltorio interno de los chips, medido aparte (ver abajo): su ancho
  // natural cambia con el tamaño de fuente aunque el riel (que solo sigue el
  // ancho del contenedor padre) no cambie — sin esto, un aumento de fuente sin
  // resize de ventana no dispara una nueva medición del desborde.
  const catsInnerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const rail = catsRailRef.current
    if (!rail || rail.scrollWidth <= rail.clientWidth) return
    const active = rail.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!active) return
    // Medido con getBoundingClientRect y no con offsetLeft: offsetLeft es
    // relativo al offsetParent (que cambia según qué ancestro esté
    // posicionado — el wrapper de los fades ahora lo es), así que comparar
    // ese número contra el ancho del riel daba una cuenta frágil. Los rects
    // son coordenadas de viewport de los dos elementos: la resta es exacta
    // sin importar la estructura.
    const overflowRight = active.getBoundingClientRect().right - rail.getBoundingClientRect().right
    if (overflowRight > 0) rail.scrollLeft += overflowRight + 24
  }, []) // solo al montar: después la clienta controla el scroll

  // Si las categorías no entran en una fila, el riel scrollea — pero "no
  // entran" NO puede depender de un breakpoint fijo (max-width: 640px): un
  // teléfono grande con la fuente del sistema aumentada, un desktop con zoom
  // alto, o simplemente más categorías que las que había cuando se eligió ese
  // número, pueden desbordar por fuera de ese umbral igual. Se mide el
  // desborde real (scrollWidth vs clientWidth) y se re-mide cuando cambia el
  // ancho del riel O el ancho natural de su contenido (ResizeObserver en
  // ambos cubre resize de ventana, zoom, orientación y fuente del sistema
  // aumentada) o la lista de categorías.
  const [catsOverflow, setCatsOverflow] = useState(false)
  const [catsAtStart, setCatsAtStart] = useState(true)
  const [catsAtEnd, setCatsAtEnd] = useState(true)
  useEffect(() => {
    const rail = catsRailRef.current
    const inner = catsInnerRef.current
    if (!rail || !inner) return
    const measure = () => {
      const overflow = rail.scrollWidth > rail.clientWidth + 1
      setCatsOverflow(overflow)
      setCatsAtStart(rail.scrollLeft <= 1)
      setCatsAtEnd(rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(rail)
    ro.observe(inner)
    rail.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      rail.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [categories])

  const [filter, setFilter] = useState(initialFilter || 'todo')
  const [search, setSearch] = useState(initialSearch || '')
  const [sort, setSort] = useState<SortKey>(
    SORT_KEYS.includes(initialSort as SortKey) ? (initialSort as SortKey) : 'destacados'
  )
  const [colorIds, setColorIds] = useState<string[]>(
    initialColor ? initialColor.split(',').filter(Boolean) : []
  )
  const [onlyDiscount, setOnlyDiscount] = useState(!!initialOnlyOffers)
  const [sizes, setSizes] = useState<string[]>(
    initialSize ? initialSize.split(',').filter(Boolean) : []
  )
  const [hideOutOfStock, setHideOutOfStock] = useState(!!initialHideOutOfStock)
  const [onlyReadyToShipFilter, setOnlyReadyToShipFilter] = useState(!!initialOnlyReadyToShip)
  const [showFilters, setShowFilters] = useState(false)
  const [quickView, setQuickView] = useState<Product | null>(null)
  const { queueNote } = useCart()

  // Price bounds derived from the catalogue (discounted price).
  const priceBounds = useMemo(() => {
    const prices = initialProducts
      .map((p) => getListingPrice(p, discounts))
      .filter((n) => n > 0)
    if (prices.length === 0) return { min: 0, max: 0 }
    return { min: Math.min(...prices), max: Math.max(...prices) }
  }, [initialProducts, discounts])

  const parsedMax = initialMax ? Number(initialMax) : NaN
  const [maxPrice, setMaxPrice] = useState<number | null>(
    Number.isFinite(parsedMax) ? parsedMax : null
  )

  // En mobile, Precio/Color/Talle/Ofertas son "borrador" hasta tocar "Ver
  // resultados": recalcular la grilla a cada drag del slider desorienta más
  // de lo que ayuda (Baymard). En desktop siguen aplicándose en vivo, que es
  // el patrón preferido ahí. Categoría, búsqueda y orden quedan siempre en
  // vivo: viven fuera del panel colapsable.
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  const [appliedColorIds, setAppliedColorIds] = useState(colorIds)
  const [appliedMaxPrice, setAppliedMaxPrice] = useState(maxPrice)
  const [appliedOnlyDiscount, setAppliedOnlyDiscount] = useState(onlyDiscount)
  const [appliedSizes, setAppliedSizes] = useState(sizes)
  const [appliedHideOutOfStock, setAppliedHideOutOfStock] = useState(hideOutOfStock)
  const [appliedOnlyReadyToShip, setAppliedOnlyReadyToShip] = useState(onlyReadyToShipFilter)

  // En desktop cada setter de abajo (toggleColor, el slider, "Ver resultados"
  // per se) aplica en vivo tocando applied* al toque — sin useEffect, para no
  // encadenar renders. En mobile applied* solo se toca desde applyFilters().

  const applyFilters = () => {
    setAppliedColorIds(colorIds)
    setAppliedMaxPrice(maxPrice)
    setAppliedOnlyDiscount(onlyDiscount)
    setAppliedSizes(sizes)
    setAppliedHideOutOfStock(hideOutOfStock)
    setAppliedOnlyReadyToShip(onlyReadyToShipFilter)
    setShowFilters(false)
  }

  const effectiveMax = maxPrice ?? priceBounds.max
  const appliedEffectiveMax = appliedMaxPrice ?? priceBounds.max

  // Sync filter state → URL (shareable, indexable). Debounced so dragging the
  // price slider or typing doesn't spam history. router.replace keeps the back
  // button sane. Reads the APPLIED values so the URL always matches what's
  // actually on screen, not an in-progress mobile draft.
  // When a canonical category slug is set (/tienda/[cat]), category changes
  // navigate to the proper slug route for clean SEO URLs.
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return }
    const t = setTimeout(() => {
      const sp = new URLSearchParams()
      if (search.trim()) sp.set('q', search.trim())
      if (appliedColorIds.length) sp.set('color', appliedColorIds.join(','))
      if (appliedSizes.length) sp.set('talle', appliedSizes.join(','))
      if (appliedMaxPrice !== null && appliedMaxPrice < priceBounds.max) sp.set('max', String(appliedMaxPrice))
      if (sort !== 'destacados') sp.set('sort', sort)
      if (appliedOnlyDiscount) sp.set('oferta', '1')
      if (appliedHideOutOfStock) sp.set('disp', '1')
      if (appliedOnlyReadyToShip) sp.set('ya', '1')
      const qs = sp.toString()

      // Prefer clean category URLs over query params
      if (filter !== 'todo') {
        const base = `/tienda/${filter}`
        router.replace(qs ? `${base}?${qs}` : base, { scroll: false })
      } else {
        router.replace(qs ? `/tienda?${qs}` : '/tienda', { scroll: false })
      }
    }, 350)
    return () => clearTimeout(t)
  }, [filter, search, appliedColorIds, appliedSizes, appliedMaxPrice, sort, appliedOnlyDiscount, appliedHideOutOfStock, appliedOnlyReadyToShip, priceBounds.max, router])

  // Only show colours that are actually used by at least one product.
  const usedColors = useMemo(() => {
    const used = new Set<string>()
    initialProducts.forEach((p) => p.colors?.forEach((c) => used.add(c.id)))
    return colors.filter((c) => used.has(c.id))
  }, [initialProducts, colors])

  // Talles usados, en el orden configurado en el admin (sort_order de cada
  // product_sizes), no alfabético — así "XS, S, M, L, XL" sale en orden real.
  const usedSizes = useMemo(() => {
    const bestOrder = new Map<string, number>()
    initialProducts.forEach((p) =>
      (p.sizes ?? []).forEach((s) => {
        const prev = bestOrder.get(s.size)
        if (prev === undefined || s.sort_order < prev) bestOrder.set(s.size, s.sort_order)
      })
    )
    return [...bestOrder.entries()].sort((a, b) => a[1] - b[1]).map(([size]) => size)
  }, [initialProducts])

  const filtered = useMemo(() => {
    const result = initialProducts.filter((p) => matchesFilters(p, {
      filter, search, colorIds: appliedColorIds, sizes: appliedSizes,
      maxEff: appliedEffectiveMax, onlyDiscount: appliedOnlyDiscount,
      hideOutOfStock: appliedHideOutOfStock, onlyReadyToShip: appliedOnlyReadyToShip, discounts,
    }))

    const withFinal = result.map((p) => ({ p, price: getListingPrice(p, discounts) }))
    switch (sort) {
      case 'precio-asc':
        withFinal.sort((a, b) => a.price - b.price)
        break
      case 'precio-desc':
        withFinal.sort((a, b) => b.price - a.price)
        break
      case 'nombre':
        withFinal.sort((a, b) => a.p.name.localeCompare(b.p.name, 'es'))
        break
      case 'destacados':
      default:
        // El orden que Anush arma en /admin/productos (sort_order). Hasta el
        // 08/10/2026 el default era "recientes" y el orden manual solo
        // desempataba: reordenar en el admin no cambiaba nada en la tienda.
        withFinal.sort((a, b) => a.p.sort_order - b.p.sort_order)
        break
      case 'recientes':
        withFinal.sort((a, b) => {
          const ta = new Date(a.p.created_at).getTime()
          const tb = new Date(b.p.created_at).getTime()
          if (tb !== ta) return tb - ta
          return a.p.sort_order - b.p.sort_order
        })
        break
    }
    // Con la base caída, las que tienen foto local primero (el orden elegido
    // se respeta dentro de cada grupo: Array.sort es estable).
    if (conFotoPrimero) {
      withFinal.sort((a, b) => Number(FOTOS_RESPALDO.has(b.p.slug)) - Number(FOTOS_RESPALDO.has(a.p.slug)))
    }
    return withFinal.map((x) => x.p)
  }, [initialProducts, filter, search, appliedColorIds, appliedSizes, appliedEffectiveMax, appliedOnlyDiscount, appliedHideOutOfStock, appliedOnlyReadyToShip, sort, discounts, conFotoPrimero])

  // Dos grupos en vez de una sola lista de 44 (24/12/2026): primero lo que ya
  // está tejido, después lo que se teje. Adentro de cada uno manda el orden de
  // Anush. Con una búsqueda, un filtro u otro orden, la lista va corrida.
  const grupos = useMemo((): { titulo?: string; sub?: string; prendas: Product[] }[] => {
    const ya = filtered.filter(isReadyToShip), resto = filtered.filter((p) => !isReadyToShip(p))
    const corrida = sort !== 'destacados' || search.trim() !== '' || appliedOnlyReadyToShip || appliedOnlyDiscount || appliedColorIds.length > 0 || appliedSizes.length > 0
    if (corrida || ya.length < 2 || resto.length < 2) return [{ prendas: filtered }]
    return [
      { titulo: 'Ya tejidas', sub: 'Salen sin la espera de los encargos.', prendas: ya },
      { titulo: 'Se tejen para vos', sub: 'Elegís tu talle y Anush la empieza.', prendas: resto },
    ]
  }, [filtered, sort, search, appliedOnlyReadyToShip, appliedOnlyDiscount, appliedColorIds, appliedSizes])

  // Vista previa del borrador en mobile: cuántas prendas van a quedar si se
  // toca "Ver resultados" — así el botón no es una caja negra.
  const draftCount = useMemo(() => {
    if (!isMobile || !showFilters) return filtered.length
    return initialProducts.filter((p) => matchesFilters(p, {
      filter, search, colorIds, sizes, maxEff: effectiveMax, onlyDiscount, hideOutOfStock, onlyReadyToShip: onlyReadyToShipFilter, discounts,
    })).length
  }, [isMobile, showFilters, initialProducts, filter, search, colorIds, sizes, effectiveMax, onlyDiscount, hideOutOfStock, onlyReadyToShipFilter, discounts, filtered.length])

  const activeFilterCount =
    (filter !== 'todo' ? 1 : 0) +
    appliedColorIds.length +
    appliedSizes.length +
    (appliedMaxPrice !== null && appliedMaxPrice < priceBounds.max ? 1 : 0) +
    (appliedOnlyDiscount ? 1 : 0) +
    (appliedHideOutOfStock ? 1 : 0) +
    (appliedOnlyReadyToShip ? 1 : 0)

  // "Limpiar filtros" también debe aparecer cuando lo único activo es una
  // búsqueda (en mobile el input está oculto: sin esto, un ?q= del buscador
  // del header dejaría la grilla filtrada sin ninguna forma visible de volver).
  const hasActiveCriteria = activeFilterCount > 0 || search.trim().length > 0

  const clearAll = () => {
    setFilter('todo')
    setColorIds([])
    setMaxPrice(null)
    setOnlyDiscount(false)
    setSizes([])
    setHideOutOfStock(false)
    setOnlyReadyToShipFilter(false)
    setAppliedColorIds([])
    setAppliedMaxPrice(null)
    setAppliedOnlyDiscount(false)
    setAppliedSizes([])
    setAppliedHideOutOfStock(false)
    setAppliedOnlyReadyToShip(false)
    setSearch('')
    setSort('destacados')
  }

  const toggleColor = (id: string) => {
    const next = colorIds.includes(id) ? colorIds.filter((c) => c !== id) : [...colorIds, id]
    setColorIds(next)
    if (!isMobile) setAppliedColorIds(next)
  }

  const toggleSize = (size: string) => {
    const next = sizes.includes(size) ? sizes.filter((s) => s !== size) : [...sizes, size]
    setSizes(next)
    if (!isMobile) setAppliedSizes(next)
  }

  const setPrice = (v: number) => {
    setMaxPrice(v)
    if (!isMobile) setAppliedMaxPrice(v)
  }

  const setDiscountOnly = (v: boolean) => {
    setOnlyDiscount(v)
    if (!isMobile) setAppliedOnlyDiscount(v)
  }

  const setStockOnly = (v: boolean) => {
    setHideOutOfStock(v)
    if (!isMobile) setAppliedHideOutOfStock(v)
  }

  const setReadyToShipOnly = (v: boolean) => {
    setOnlyReadyToShipFilter(v)
    if (!isMobile) setAppliedOnlyReadyToShip(v)
  }

  // El chip aplica al toque también en el celular (no pasa por el borrador).
  const alternarYa = (v: boolean) => { setOnlyReadyToShipFilter(v); setAppliedOnlyReadyToShip(v) }
  const cuantasYa = useMemo(() => initialProducts.filter((p) => isReadyToShip(p) && (filter === 'todo' || p.category?.slug === filter)).length, [initialProducts, filter])

  // Abrir el panel en mobile trae el borrador de vuelta a lo aplicado (si se
  // cerró sin tocar "Ver resultados" la vez anterior, no arrastra cambios a
  // medio hacer). En desktop no hace falta: borrador y aplicado ya son lo mismo.
  const toggleFiltersPanel = () => {
    const opening = !showFilters
    if (opening && isMobile) {
      setColorIds(appliedColorIds)
      setMaxPrice(appliedMaxPrice)
      setOnlyDiscount(appliedOnlyDiscount)
      setSizes(appliedSizes)
      setHideOutOfStock(appliedHideOutOfStock)
      setOnlyReadyToShipFilter(appliedOnlyReadyToShip)
    }
    setShowFilters(opening)
  }

  const activeCategory = filter !== 'todo' ? categories.find((c) => c.slug === filter) : undefined
  // H1 con el modificador que de verdad se puede ganar. El H1 genérico
  // ("Cardigans") compite contra el retail de temporada — La Ópera, Mango,
  // Indian — donde la intención de búsqueda es cardigan de punto industrial y
  // Dahila no tiene con qué. Con el modificador ("Cardigans de crochet tejidos
  // a mano") compite en una consulta que ninguna tienda uruguaya cubre.
  // El <title> de la página ya decía esto; el H1 decía lo contrario.
  // Auditoría SEO 04/09/2026.
  // "de crochet tejido a mano" y no "tejidos a mano": así todo concuerda con
  // "crochet" (masculino singular) y la frase sigue siendo correcta con
  // cualquier categoría futura, incluida una femenina como "Faldas".
  // "En stock, sin espera" cuando se llega desde el enlace del mega-menú
  // (/tienda?ya=1): que la página diga lo mismo que el enlace que la abrió.
  const heading = activeCategory
    ? CATEGORIA_SEO[activeCategory.slug]?.h1 ?? `${activeCategory.name} de crochet tejido a mano`
    : appliedOnlyReadyToShip ? 'Ya tejidas'
    : appliedOnlyDiscount ? 'Ofertas' : 'Tienda'

  return (
    <div className="tienda-page" style={{ maxWidth: 1280, margin: '0 auto', padding: '40px 24px 0' }}>
      {activeCategory && (
        <Breadcrumb items={[
          { label: 'Inicio', href: '/' },
          { label: 'Tienda', href: '/tienda' },
          { label: activeCategory.name },
        ]} />
      )}
      <div className="tienda-head" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 28 }}>
        <h1 style={{
          fontFamily: dahila.fontDisplay, fontWeight: 300,
          fontSize: 'clamp(32px, 5vw, 48px)', lineHeight: 1.05, letterSpacing: '-0.02em',
          color: dahila.ink900, margin: 0,
        }}>
          {heading}
        </h1>
        {/* Intro de categoría (COS/Zara): 1-2 frases editables desde el admin
            (categories.description). Es copy indexable que responde "qué hay
            acá" — la descripción ya alimentaba el <meta>; ahora también se ve. */}
        {activeCategory?.description?.trim() && (
          <p className="tienda-cat-desc" style={{
            fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, lineHeight: 1.65,
            color: dahila.ink700, margin: '2px 0 0', maxWidth: 560,
          }}>
            {activeCategory.description}
          </p>
        )}
        {/* Cuánto tarda, a la vista antes de elegir: con cola activa la tarjeta
            oculta su plazo, y el aviso solo aparecía en la ficha y en el
            carrito (auditoría 12/09/2026). No aplica a "En stock, sin espera". */}
        {queueNote && !appliedOnlyReadyToShip && (
          <p style={{
            display: 'flex', alignItems: 'flex-start', gap: 7, margin: '4px 0 0', maxWidth: 560,
            fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink700, lineHeight: 1.5,
          }}>
            <span style={{ flexShrink: 0, marginTop: 1 }}>
              <Icon name="arrow-clockwise" size={15} color={dahila.ink500} />
            </span>
            <span>{queueNote}</span>
          </p>
        )}
      </div>

      {/* Toolbar: category chips + search + sort + filter toggle
          On mobile (<640px) splits into 2 rows via .tienda-toolbar CSS class:
          row 1 → category chips (scrollable horizontally)
          row 2 → search + sort + filter toggle */}
      <div className="tienda-toolbar" style={{
        display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center',
        justifyContent: 'space-between', marginBottom: 18,
      }}>
        {/* Row 1: category chips — scrolla siempre que no entren (ver el
            efecto de arriba: la decisión es por medición real, no por
            breakpoint), full-bleed en mobile. Los fades son una capa
            puramente visual (pointer-events: none) que nunca toca el
            elemento con scroll — así no puede interferir con el touch
            scroll ni comerse el último chip (ver nota en globals.css). */}
        <div className="tienda-toolbar-cats-wrap">
          <div ref={catsRailRef} className="tienda-toolbar-cats">
            {/* width: max-content — sin esto, un div de bloque con
                display:flex ocupa el 100% del contenedor con scroll (su
                comportamiento por defecto), los chips se achican para entrar
                y nunca hay nada que desbordar: el riel jamás detectaría que
                hace falta scroll. Con max-content mide su contenido real. */}
            <div ref={catsInnerRef} style={{ display: 'flex', gap: 10, width: 'max-content' }}>
              <Chip on={filter === 'todo' && !appliedOnlyReadyToShip} onClick={() => { setFilter('todo'); alternarYa(false) }}>Todo</Chip>
              {/* Lo que no hay que esperar, a un toque: antes estaba en el menú o
                  adentro de "Filtrar". Se combina con la categoría. */}
              {cuantasYa > 0 && <Chip on={appliedOnlyReadyToShip} onClick={() => alternarYa(!appliedOnlyReadyToShip)}>{`Ya tejidas (${cuantasYa})`}</Chip>}
              {categories.map((c) => (
                <Chip key={c.id} on={filter === c.slug} onClick={() => setFilter(c.slug)}>
                  {c.name}
                </Chip>
              ))}
            </div>
          </div>
          <div aria-hidden className={`tienda-toolbar-cats-fade tienda-toolbar-cats-fade--left ${catsOverflow && !catsAtStart ? 'is-visible' : ''}`} />
          <div aria-hidden className={`tienda-toolbar-cats-fade tienda-toolbar-cats-fade--right ${catsOverflow && !catsAtEnd ? 'is-visible' : ''}`} />
        </div>

        {/* Row 2: search + sort + filter toggle */}
        <div className="tienda-toolbar-actions" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Search — en mobile se oculta (.tienda-toolbar-search): duplica el
              buscador del header, que queda a un tap, y su fila entera de 40px
              es el mayor espacio recuperable antes de la primera prenda. */}
          <div className="tienda-toolbar-search" style={{
            position: 'relative', display: 'flex', alignItems: 'center',
            borderBottom: `1px solid ${dahila.borderStrong}`, minWidth: 160,
          }}>
            <input
              type="text"
              placeholder="Buscar prenda..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar prendas"
              style={{
                border: 'none', background: 'transparent',
                fontFamily: dahila.fontSans, fontSize: 14, width: '100%',
                padding: '8px 24px 8px 0', color: dahila.ink900,
              }}
            />
            <span style={{ position: 'absolute', right: 2, color: dahila.ink500, display: 'flex' }}>
              <Icon name="magnifying-glass" size={15} />
            </span>
          </div>

          {/* Sort */}
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span className="tienda-sort-label" style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500 }}>
              Ordenar por
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Ordenar productos"
              style={{
                fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink900,
                border: `1px solid ${dahila.borderStrong}`, borderRadius: 8,
                padding: '8px 10px', background: '#fff', cursor: 'pointer',
              }}
            >
              {SORT_KEYS.map((k) => (
                <option key={k} value={k}>{SORT_LABELS[k]}</option>
              ))}
            </select>
          </label>

          {/* Filters toggle */}
          <button
            onClick={toggleFiltersPanel}
            aria-expanded={showFilters}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink900,
              border: `1px solid ${activeFilterCount > 0 ? dahila.ink900 : dahila.borderStrong}`,
              borderRadius: 8, padding: '8px 12px', background: '#fff', cursor: 'pointer',
            }}
          >
            <Icon name="sliders-horizontal" size={15} />
            Filtrar
            {activeFilterCount > 0 && (
              <span style={{
                background: dahila.ink900, color: '#fff', borderRadius: 999,
                fontSize: 11, minWidth: 16, height: 16, display: 'inline-flex',
                alignItems: 'center', justifyContent: 'center', padding: '0 4px',
              }}>{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* Expandable filter panel */}
      {showFilters && (
        <div style={{
          background: dahila.cream50,
          border: `1px solid ${dahila.border}`,
          borderRadius: 12,
          padding: '20px 22px',
          marginBottom: 24,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 24,
        }}>
          {/* Price */}
          {priceBounds.max > 0 && (
            <div>
              <div style={{ fontFamily: dahila.fontSans, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: dahila.ink500, marginBottom: 12 }}>
                Precio hasta
              </div>
              <input
                type="range"
                min={priceBounds.min}
                max={priceBounds.max}
                step={Math.max(1, Math.round((priceBounds.max - priceBounds.min) / 50))}
                value={effectiveMax}
                onChange={(e) => setPrice(Number(e.target.value))}
                style={{ width: '100%', accentColor: dahila.ink900 }}
                aria-label="Precio máximo"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink700 }}>
                <span>UYU {priceBounds.min.toLocaleString('es-UY')}</span>
                <span style={{ fontWeight: 500, color: dahila.ink900 }}>UYU {effectiveMax.toLocaleString('es-UY')}</span>
              </div>
            </div>
          )}

          {/* Colors */}
          {usedColors.length > 0 && (
            <div>
              <div style={{ fontFamily: dahila.fontSans, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: dahila.ink500, marginBottom: 12 }}>
                Color
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {usedColors.map((c) => {
                  const on = colorIds.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      onClick={() => toggleColor(c.id)}
                      aria-pressed={on}
                      title={c.name}
                      aria-label={c.name}
                      style={{
                        width: 32, height: 32, borderRadius: 999,
                        background: c.hex, cursor: 'pointer',
                        border: on ? `2px solid ${dahila.ink900}` : `1px solid ${dahila.borderStrong}`,
                        boxShadow: on ? `0 0 0 2px #fff inset` : 'none',
                      }}
                    />
                  )
                })}
              </div>
            </div>
          )}

          {/* Sizes */}
          {usedSizes.length > 0 && (
            <div>
              <div style={{ fontFamily: dahila.fontSans, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: dahila.ink500, marginBottom: 12 }}>
                Talle
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {usedSizes.map((s) => {
                  const on = sizes.includes(s)
                  return (
                    <button
                      key={s}
                      onClick={() => toggleSize(s)}
                      aria-pressed={on}
                      style={{
                        minWidth: 40, height: 36, padding: '0 10px', borderRadius: 8,
                        fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 500,
                        background: on ? dahila.ink900 : '#fff',
                        color: on ? '#fff' : dahila.ink900,
                        border: `1px solid ${on ? dahila.ink900 : dahila.borderStrong}`,
                        cursor: 'pointer',
                      }}
                    >{s}</button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Discount + stock toggles */}
          <div>
            <div style={{ fontFamily: dahila.fontSans, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', color: dahila.ink500, marginBottom: 12 }}>
              Disponibilidad
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900 }}>
                <input
                  type="checkbox"
                  checked={onlyDiscount}
                  onChange={(e) => setDiscountOnly(e.target.checked)}
                  style={{ accentColor: '#B6314A', width: 18, height: 18 }}
                />
                Mostrar solo ofertas
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900 }}>
                <input
                  type="checkbox"
                  checked={hideOutOfStock}
                  onChange={(e) => setStockOnly(e.target.checked)}
                  style={{ accentColor: dahila.ink900, width: 18, height: 18 }}
                />
                Ocultar agotados
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900 }}>
                <input
                  type="checkbox"
                  checked={onlyReadyToShipFilter}
                  onChange={(e) => setReadyToShipOnly(e.target.checked)}
                  style={{ accentColor: dahila.ink900, width: 18, height: 18 }}
                />
                Solo ya tejidas
              </label>
            </div>
          </div>

          {/* En mobile, aplicar es un paso explícito (Baymard: recalcular en
              vivo a cada toque desorienta en pantallas chicas). En desktop
              este botón no se renderiza — ya está todo aplicado en vivo. */}
          {isMobile && (
            <div style={{ gridColumn: '1 / -1' }}>
              <button
                onClick={applyFilters}
                style={{
                  width: '100%', background: dahila.ink900, color: '#fff', border: 'none',
                  borderRadius: 10, padding: '13px 18px', cursor: 'pointer',
                  fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 500,
                  letterSpacing: '0.06em', textTransform: 'uppercase',
                }}
              >
                Ver {draftCount} {draftCount === 1 ? 'resultado' : 'resultados'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Results meta — en mobile solo aparece con filtros/búsqueda activos
          (.has-criteria): con el catálogo completo a la vista, el conteo no
          paga la fila que ocupa antes de la primera prenda. */}
      <div className={`tienda-meta${hasActiveCriteria ? ' has-criteria' : ''}`} style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 24, paddingBottom: 16, borderBottom: `1px solid ${dahila.border}`,
        fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink700,
      }}>
        <span>{filtered.length} {filtered.length === 1 ? 'prenda' : 'prendas'}</span>
        {hasActiveCriteria && (
          <button
            onClick={clearAll}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              textDecoration: 'underline', color: dahila.wine600, fontSize: 13,
              fontFamily: dahila.fontSans, padding: 0,
            }}
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Quien busca "regalo" no siempre sabe el talle (25/12/2026). */}
      {conRegalo && /\bregal/i.test(search) && (
        <p className="tienda-regalo">¿Es un regalo y no sabés el talle? <Link href="/regalo">Con la tarjeta de regalo elige ella</Link>.</p>
      )}

      {filtered.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '80px 24px',
          background: dahila.cream100, borderRadius: 16,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
        }}>
          <Eyebrow>Sin resultados</Eyebrow>
          <h2 style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 24, color: dahila.ink900, margin: 0 }}>
            {initialProducts.length === 0
              ? 'No hay prendas en la tienda por ahora.'
              : search.trim()
                ? `No tengo «${search.trim()}» en la tienda`
                : 'No encontré prendas con esos filtros.'}
          </h2>
          <p style={{ fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, color: dahila.ink700, margin: 0, maxWidth: 460, lineHeight: 1.7 }}>
            {initialProducts.length === 0
              ? 'Estoy preparando la próxima edición. Mientras tanto, podés pedir una prenda a medida.'
              : search.trim()
                ? 'Pero casi todo se puede tejer a pedido: contame qué buscás y te paso modelo, lana y precio.'
                : 'Probá ampliando el precio o sacando algún filtro.'}
          </p>
          {/* Búsqueda sin resultados → encargo con la idea ya escrita
              (21/10/2026): "hombre", "chaleco hombre", "bolero", "pantalones"
              se buscaron y no había nada; ahora tienen un camino. */}
          {initialProducts.length > 0 && search.trim() ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 8 }}>
              <Button
                href={`/encargo?idea=${encodeURIComponent(search.trim())}`}
                onClick={() => track('encargo_click', { source: 'tienda_busqueda_vacia', q: search.trim() })}
              >Pedirlo a medida</Button>
              <Button variant="secondary" onClick={clearAll}>Ver toda la tienda</Button>
            </div>
          ) : initialProducts.length === 0 ? (
            <Button
              href="/encargo#armar"
              style={{ marginTop: 8 }}
              onClick={() => track('encargo_click', { source: 'tienda_vacia' })}
            >Pedir a medida</Button>
          ) : (
            <Button variant="secondary" onClick={clearAll} style={{ marginTop: 8 }}>Limpiar filtros</Button>
          )}
        </div>
      ) : (
        grupos.map((g, n) => (
          <Fragment key={g.titulo ?? 'todas'}>
          {n === grupos.length - 1 && n > 0 && <LugarAsistente donde="entre" />}
          <section aria-label={g.titulo} style={{ marginTop: n > 0 ? 64 : 0 }}>
            {g.titulo && (
              <div className="fila-titulo">
                <div><h2>{g.titulo}</h2><p>{g.sub}</p></div>
              </div>
            )}
            <div className="tienda-grid" style={{
              display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 22, rowGap: 44,
            }}>
              {g.prendas.map((p, i) => (
                <Fragment key={p.id}>
                  <ProductCard
                    product={p}
                    discounts={discounts}
                    // Las primeras 4 fotos son el LCP real de esta página (no tiene hero).
                    priority={n === 0 && i < 4}
                    onQuickView={() => { track('quickview_open', { product: p.slug }); setQuickView(p) }}
                  />
                  {/* "A medida" dentro de la grilla: entre las que se tejen. */}
                  {i === 4 && g.prendas.length > 8 && (n === grupos.length - 1) && <TarjetaAMedida />}
                </Fragment>
              ))}
            </div>
          </section>
          </Fragment>
        ))
      )}

      {/* Al final (24/12/2026): arriba empujaba la primera prenda justo a quien
          ya había estado y volvía. */}
      <div style={{ marginTop: 56 }}><RecentlyViewedStrip /></div>

      {/* Notas del blog de esta categoría. Las notas ya enlazaban a su
          categoría, pero la categoría no enlazaba a ninguna nota: para Google
          eran páginas sin camino desde la tienda (Search Console, 13/09/2026:
          las notas de cardigans, tops y sets figuraban como desconocidas). Y a
          quien duda entre dos piezas le contesta antes de que tenga que
          preguntar. Solo con la categoría con la que se entró. */}
      {guides.length > 0 && filter === initialFilter && (
        <section aria-labelledby="tienda-guias" style={{ marginTop: 48 }}>
          <h2 id="tienda-guias" style={{
            fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 24,
            color: dahila.ink900, margin: '0 0 16px',
          }}>Antes de elegir</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 16 }}>
            {guides.map((g) => (
              <Link key={g.slug} href={`/blog/${g.slug}`} style={{
                display: 'flex', flexDirection: 'column', gap: 6, textDecoration: 'none',
                padding: '16px 18px', borderRadius: 12, border: `1px solid ${dahila.border}`, background: '#fff',
              }}>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 500, color: dahila.ink900, lineHeight: 1.35 }}>{g.title}</span>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, color: dahila.ink700, lineHeight: 1.55 }}>{g.excerpt}</span>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.wine600, marginTop: 'auto', paddingTop: 4 }}>Leer la nota →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Puente al encargo — al pie del catálogo, para quien lo recorrió y no
          encontró lo suyo. /encargo es la página que más retiene (29s por
          usuario vs 12-17s de una ficha) y donde mejor rankeamos en Google
          ("tejidos a medida", "dónde mandar hacer"), pero casi nadie la
          encontraba desde acá: hasta ahora el único link a /encargo en la
          tienda aparecía cuando los filtros no daban resultados. */}
      {filtered.length > 0 && (
        <section style={{
          marginTop: 56, padding: '36px 28px', background: dahila.cream100,
          borderRadius: 16, textAlign: 'center',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
        }}>
          <Eyebrow>A medida</Eyebrow>
          <h2 style={{
            fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 24,
            color: dahila.ink900, margin: 0,
          }}>
            ¿No encontraste lo que buscabas?
          </h2>
          <p style={{
            fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300,
            color: dahila.ink700, margin: 0, maxWidth: 460, lineHeight: 1.7,
          }}>
            Contame qué tenés en mente y te lo tejo — en tu talle, en tus
            colores. Te paso precio y plazo sin compromiso.
          </p>
          <Button
            href="/encargo#armar"
            style={{ marginTop: 8 }}
            onClick={() => track('encargo_click', { source: 'tienda_pie' })}
          >Pedir a medida</Button>
        </section>
      )}

      {quickView && (
        <QuickViewModal
          product={quickView}
          discounts={discounts}
          onClose={() => setQuickView(null)}
        />
      )}
    </div>
  )
}

/** La tarjeta "a medida" de la grilla: mismo tamaño que una prenda, sin foto,
 *  para que se lea como una opción más y no como un aviso. */
function TarjetaAMedida() {
  return (
    <Link href="/encargo#armar" className="tarjeta-medida" onClick={() => track('encargo_click', { source: 'tienda_grilla' })}>
      <span className="tarjeta-medida-foto"><ImagenConRespaldo src="/photos/detalle-tejido.jpg" alt="" fill quality={82} sizes="(max-width: 720px) 50vw, 280px" style={{ objectFit: 'cover' }} /></span>
      <span className="card-nombre">¿No está en tu talle o en tu color?</span>
      <span className="card-pie">
        <span className="tarjeta-medida-texto">Armala con la lana y los colores que quieras.</span>
        <span className="talles-tarjeta"><span className="talle-ancho">Armar la mía</span></span>
      </span>
    </Link>
  )
}
