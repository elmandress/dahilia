import { jsonLdScript } from '@/lib/json-ld'
import { createClient } from '@/lib/supabase/public'
import { brandProfileUrls, googleBusinessUrl } from '@/lib/profiles'
import { getCatalog, getTestimonials } from '@/lib/catalog'
import { MaintenanceScreen } from '@/components/MaintenanceScreen'
import { SITE_URL } from '@/lib/env'
import { getHomeArticles } from '@/content/blog'
import { resolveReels } from '@/lib/reels'
import { isReadyToShip } from '@/lib/types'
import { dropHasLaunched } from '@/lib/drop-date'
import { armarSeccionesHome } from '@/lib/home-sections'
import { DropTeaser } from '@/components/DropTeaser'
import { NavidadHome } from '@/components/NavidadAviso'
import { ReelsSection } from '@/components/ReelsSection'
import { GoogleReviews } from '@/components/GoogleReviews'
import { ClientasGallery } from '@/components/ClientasGallery'
import { resolverVidriera } from '@/lib/vidriera'
import { formatPrice, getListingPrice, getPrimaryPhoto, hasPriceRange } from '@/lib/types'
import { PortadaSimple } from '@/components/simple/Simple'
import { DelPanel } from '@/components/simple/DelPanel'

export const revalidate = 3600

export default async function Home() {
  const supabase = await createClient()

  // Catálogo con fallback al snapshot si la DB está caída (ver src/lib/catalog.ts).
  // Featured y "Nuevo" se derivan de la misma tanda — así la home queda
  // resiliente sin queries extra que dependan de la base.
  const catalog = await getCatalog()
  const { discounts, settings, source } = catalog

  // DB caída y sin snapshot → cartel de mantenimiento (no una home vacía).
  if (source === 'snapshot' && catalog.products.length === 0) return <MaintenanceScreen />

  const activeProducts = catalog.products.filter((p) => p.status === 'active')
  // "Nuevo" (por fecha de alta), "Disponible ahora" y "Accesorios" se arman
  // acá, sin repetir prendas entre secciones (VIS-06, lib/home-sections): al
  // cliente viajan como mucho 12, como antes.
  // Sobre todo el catálogo activo y no sobre lo que viaja: decide si el bloque
  // del drop ofrece "Ver en stock".
  const hayEnStock = activeProducts.some(isReadyToShip)

  // Testimonios: cacheados junto al catálogo (los usa también la ficha) y
  // tolerantes a DB caída (si falla, queda vacío).
  const testimonials = await getTestimonials()

  // Bloque "Próximo drop": si apunta a una colección, el link solo se pasa
  // cuando esa colección está realmente publicada — el teaser nunca puede
  // filtrar una página que todavía da 404.
  let dropCollectionHref: string | null = null
  let dropCollectionId: string | null = null
  const dropSlug = (settings.drop_collection_slug ?? '').trim()
  if (settings.drop_enabled !== 'false' && dropSlug) {
    const { data: dropCol } = await supabase
      .from('collections')
      .select('id, slug, published')
      .eq('slug', dropSlug)
      .maybeSingle()
    if (dropCol?.published) {
      dropCollectionHref = `/colecciones/${dropCol.slug}`
      dropCollectionId = dropCol.id
    }
  }

  // El estado del drop sale del servidor (VIS-05): el HTML decía "Muy pronto"
  // y "Verlo 24 h antes" con el drop abierto hasta que hidrataba. Con el ISR
  // de 1 h, en la primera hora después del lanzamiento el HTML puede seguir
  // diciendo "Próximo drop": el reloj del navegador lo corrige al hidratar.
  const dropLive = dropHasLaunched(settings.drop_date)
  // Con el drop abierto, la primera sección son sus piezas (lib/home-sections).
  const secciones = armarSeccionesHome(activeProducts, { dropColeccionId: dropLive ? dropCollectionId : null })
  // Cada sección con su foto: la que eligió Anush o la de su primera prenda.
  const elegidas = new Map((settings.secciones_fotos ?? '').split(',').map((x) => x.trim().split('=')).filter((x) => x.length === 2) as [string, string][])
  const fotosSecciones = catalog.categories.flatMap((c) => {
    const suyas = activeProducts.filter((x) => x.category_id === c.id)
    const [pieza] = resolverVidriera(elegidas.get(c.slug), activeProducts)
    const p = pieza?.product ?? suyas[0]
    return p ? [{ nombre: c.name, href: `/tienda/${c.slug}`, foto: pieza?.foto ?? getPrimaryPhoto(p), slug: p.slug, cuantas: suyas.length }] : []
  })
  // FAQPage schema — Google can render FAQ dropdowns in search results.
  const faqItems = [1, 2, 3, 4, 5]
    .map((n) => ({ q: settings[`faq_${n}_q`], a: settings[`faq_${n}_a`] }))
    .filter((f) => f.q?.trim() && f.a?.trim())

  const faqJsonLd = faqItems.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  } : null

  // (El WebSite vive solo en el layout, con @id y las variantes de la marca.
  // Acá había un segundo WebSite para el cuadro de búsqueda de Google, que
  // Google retiró en noviembre de 2024 — auditoría 12/09/2026.)

  // LocalBusiness — shows brand panel in Google with location, contact, links.
  const localBusinessJsonLd = {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'ClothingStore'],
    name: 'Dahila Crochet',
    description: settings.brand_short_intro || 'Prendas tejidas a crochet, hechas a mano y a medida, desde Montevideo.',
    url: SITE_URL,
    // ImageObject explícito (no solo la URL) — Google recomienda ancho/alto
    // declarados para el logo del panel de marca; el isotype ya es 512×512.
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/isotype-color.png`, width: 512, height: 512 },
    image: { '@type': 'ImageObject', url: `${SITE_URL}/logo-full.jpg`, width: 1200, height: 630 },
    telephone: settings.contact_whatsapp || '+598 99 850 073',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Montevideo',
      addressCountry: 'UY',
    },
    // Perfiles oficiales (Configuración → Contacto), los mismos del layout.
    // Sin el link de WhatsApp (SEO-12, 04/11/2026): sameAs es para perfiles
    // de la marca en otros sitios, y un wa.me no es un perfil. hasMap ata
    // esta ficha al Perfil de Negocio de Google cuando el link está cargado.
    sameAs: brandProfileUrls(settings),
    ...(googleBusinessUrl(settings) ? { hasMap: googleBusinessUrl(settings) } : {}),
    areaServed: [
      { '@type': 'City', name: 'Montevideo' },
      { '@type': 'Country', name: 'Uruguay' },
    ],
    priceRange: '$$',
    currenciesAccepted: 'UYU',
    // Coherente con lo que el carrito realmente ofrece (CarritoClient.tsx):
    // transferencia o Mercado Pago — nada de "Cash" para piezas hechas a
    // pedido y coordinadas por WhatsApp.
    paymentAccepted: 'Bank Transfer, Mercado Pago',
    openingHours: 'Mo-Fr 09:00-18:00',
  }

  // La portada nueva: fotos, secciones y prendas elegidas en Configuración, con
  // lo de siempre como respaldo si no hay nada elegido.
  const portadaSimple = () => {
    const pasan = resolverVidriera(settings.portada_fotos, activeProducts).slice(0, 4)
    // La foto de siempre va primera y lleva a la prenda que se ve en ella.
    const deLaFoto = activeProducts.find((p) => p.slug === settings.portada_prenda?.trim())
    const conPrecio = (p: (typeof activeProducts)[number]) => ({ slug: p.slug, nombre: p.name, precio: `${hasPriceRange(p) ? 'desde ' : ''}${formatPrice(getListingPrice(p, discounts))}` })
    const lista = (settings.destacadas ?? '').split(',').map((x) => activeProducts.find((p) => p.slug === x.trim())).filter((p) => p != null)
    const listas = activeProducts.filter(isReadyToShip)
    // La foto de hoy ya tiene su encuadre en globals.css; si Anush la cambia o la vuelve a arrastrar, manda el suyo.
    const encuadre = settings.hero_image_position?.trim() && settings.hero_image_position.trim() !== '54% 59%' ? settings.hero_image_position.trim() : undefined
    // Primero las que hablan de medida, calidad y cómo quedó; las demás, abajo.
    const opiniones = [...(settings.opiniones ?? '').split(',').map((x) => testimonials.find((t) => t.id === x.trim() || t.author?.trim() === x.trim())).filter((t) => t != null), ...testimonials].filter((t, i, l) => l.indexOf(t) === i)
    const [fotoYa] = resolverVidriera(elegidas.get('ya'), activeProducts)
    return <PortadaSimple
      textos={settings}
      fotos={[
        ...(settings.hero_image_url?.trim() ? [{ ...(deLaFoto ? conPrecio(deLaFoto) : { slug: '', nombre: '', precio: '' }), foto: settings.hero_image_url.trim(), respaldo: '/fotos-respaldo/hero.jpg', posicion: encuadre }] : []),
        ...pasan.map(({ product: p, foto }) => ({ ...conPrecio(p), foto })),
      ]}
      secciones={[
        ...(listas.length ? [{ nombre: 'Ya tejidas', href: '/tienda?ya=1', foto: fotoYa?.foto ?? getPrimaryPhoto(listas[0]), slug: fotoYa?.product.slug ?? listas[0].slug }] : []),
        ...fotosSecciones,
      ]}
      // Siempre ocho: si una de las elegidas ya no está, entra la que sigue.
      destacadas={[...lista, ...secciones.nuevo, ...secciones.enStock, ...activeProducts].filter((p, i, l) => l.findIndex((x) => x.id === p.id) === i).slice(0, 8)}
      // Las que se tejen a pedido, una de cada sección, en el orden de las destacadas.
      paraOtroColor={['tops', 'cardigans', 'sweaters', 'sets']
        .map((c) => [...lista, ...activeProducts].find((p) => p.category?.slug === c && !isReadyToShip(p) && (p.media?.length ?? 0) > 0))
        .filter((p) => p != null)
        .map((p) => ({ slug: p.slug, nombre: p.name, foto: getPrimaryPhoto(p) }))}
      yaTejidas={listas.slice(0, 8)} totalYa={listas.length}
      discounts={discounts}
      opiniones={opiniones.slice(0, 3)} masOpiniones={opiniones.slice(3)}
      // Lo que Anush prende desde el panel. Apagado o sin datos no se dibuja nada.
      aviso={<>
        {settings.drop_enabled !== 'false' && !dropLive && settings.drop_name?.trim() && <DropTeaser name={settings.drop_name} dateIso={settings.drop_date ?? ''} teaser={settings.drop_teaser ?? ''} imageUrl={settings.drop_image_url ?? ''} collectionHref={dropCollectionHref} hasReadyToShip={hayEnStock} placement="top" initialLive={dropLive} />}
        {settings.navidad_enabled !== 'false' && <NavidadHome encargoHasta={settings.navidad_encargo_hasta} stockHasta={settings.navidad_stock_hasta} hasReadyToShip={hayEnStock} giftEnabled={settings.regalo_enabled !== 'false'} />}
      </>}
      reels={<><DelPanel s={settings} /><ReelsSection reels={resolveReels(settings.reels, activeProducts)} /></>}
      resenas={<><GoogleReviews /><ClientasGallery items={testimonials} productLinks={Object.fromEntries(activeProducts.map((p) => [p.id, { name: p.name, slug: p.slug }]))} /></>}
      // La portada es la página que Google mira más seguido: desde acá encuentra las notas nuevas.
      notas={getHomeArticles().slice(0, 3).map(({ slug, title }) => ({ slug, title }))}
      faq={faqItems.map(({ q, a }) => ({ q: q!, a: a! }))}
    />
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(localBusinessJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(faqJsonLd) }}
        />
      )}
      {portadaSimple()}
    </>
  )
}
