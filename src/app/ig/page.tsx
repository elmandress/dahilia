import { LugarAsistente } from '@/components/LugarAsistente'
import { CabezalIg } from '@/components/CabezalIg'
import type { Metadata } from 'next'
import { LinkMedido } from '@/components/LinkMedido'
import { waLink } from '@/lib/whatsapp'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { getCatalog } from '@/lib/catalog'
import {
  getPrimaryPhoto, BLUR_DATA_URL, getPrimaryPhotoAlt, isReadyToShip,
  getEffectivePrice, getListingSize, getListingPrice, hasPriceRange, resolveDiscountPercent,
} from '@/lib/types'
import type { Product, Discount } from '@/lib/types'
import { Icon } from '@/components/ui/Primitives'
import { PriceBlock } from '@/components/ui/PriceBlock'
import { dropHasLaunched } from '@/lib/drop-date'
import { elegirDestacada } from '@/lib/ig-destacada'
import { dahila } from '@/components/ui/tokens'
import { plazoCorto } from '@/lib/plazo'

export const revalidate = 300

// /ig — el link de la bio de Instagram, en el propio dominio.
// Reemplaza a un Linktree: cero fuga a dominios ajenos, branding intacto y
// medición completa (todo lo que pase después — product_view, add_to_cart,
// order_sent — queda en el mismo embudo).
//
// El link para la bio es simplemente:
//   https://dahila.uy/ig
// Sin parámetros: como esta página existe SOLO para la bio de Instagram,
// lib/attribution.ts asume instagram/bio cuando alguien llega acá sin UTM
// (la URL larga con ?utm_source=... quedaba fea a la vista en el perfil).
// Si algún día se quiere medir un reel puntual aparte, un UTM explícito
// sigue pisando el default: /ig?utm_medium=reel-poncho
// Pensada para el navegador in-app de Instagram: una columna, tap targets
// grandes, lo nuevo primero (el último reel casi siempre es la última pieza).
// noindex: es una utilidad de navegación, no una landing para Google.

export const metadata: Metadata = {
  title: 'Enlaces — lo nuevo, la tienda y encargos',
  description: 'Lo último de Dahila Crochet: piezas nuevas, tienda completa y encargos a medida.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/ig' },
}

/** Precio de lista, final y "desde": lo mismo que la tarjeta de la tienda, con
 *  el tachado cuando hay descuento (VIS-15). Antes /ig mostraba el precio en
 *  texto plano y el −15 % del drop no figuraba en ningún lado de la página
 *  (acá no hay header ni cinta). */
function Precio({ p, discounts }: { p: Product; discounts: Discount[] }) {
  return <PriceBlock size="sm" list={getEffectivePrice(p, getListingSize(p))} final={getListingPrice(p, discounts)} from={hasPriceRange(p)} />
}

export default async function IgLandingPage() {
  // Desde el 12/10/2026 lee el catálogo cacheado como el resto del sitio (antes
  // consultaba la base directo cada 5 min: más egress y sin respaldo si la
  // base se cae). Es la página de la bio: la entrada de la mayoría del tráfico.
  const { products, discounts, settings, collections } = await getCatalog()
  const active = products.filter((p) => p.status === 'active')
  const readyCount = active.filter(isReadyToShip).length
  const giftOn = settings.regalo_enabled !== 'false'
  const waUrl = settings.contact_whatsapp_url?.trim() || 'https://wa.me/59899850073'

  // Bloque de drop — solo si está prendido, tiene nombre y (si apunta a una
  // colección) esa colección está publicada. Misma regla que la home: el
  // teaser nunca linkea una página que dé 404.
  const dropName = (settings.drop_name ?? '').trim()
  const showDrop = settings.drop_enabled !== 'false' && dropName.length > 0
  const dropSlug = (settings.drop_collection_slug ?? '').trim()
  const dropCol = dropSlug ? collections.find((c) => c.slug === dropSlug && c.published) : undefined
  const dropHref: string | null = dropCol ? `/colecciones/${dropCol.slug}` : null
  // Con el drop ya abierto, "Próximo drop" frenaba a quien venía a comprarlo
  // (Sunset '26 abrió el 28/10 y el link de la bio seguía anunciándolo como
  // futuro). Misma fecha que el teaser de la home y /vip. La página se
  // regenera cada 5 minutos, así que el cambio llega solo a la hora del drop.
  const dropIsLive = dropHasLaunched(settings.drop_date)
  // "−15 % en toda la colección" solo si es verdad: todas las prendas activas
  // del drop tienen el mismo descuento (calculado del catálogo, no escrito a mano).
  const dropPiezas = dropCol ? active.filter((p) => p.collection_id === dropCol.id) : []
  const dropPcts = new Set(dropPiezas.map((p) => resolveDiscountPercent(p, discounts)))
  const dropDescuento = dropPiezas.length > 0 && dropPcts.size === 1 ? [...dropPcts][0] : 0

  // La prenda grande de arriba (CRO-12, lib/ig-destacada): la que Anush fijó
  // con "Fijar en la bio" (admin → Productos), que es la del último reel. Las
  // guías de link-in-bio coinciden: el reel muestra UNA prenda y la bio tiene
  // que llevar a esa. Sin fijada, la primera en stock del drop abierto, con un
  // rótulo que dice eso y no "La del último reel".
  const destacada = elegirDestacada({
    pinnedSlug: settings.ig_destacado_slug,
    active,
    dropCollectionId: dropCol?.id,
    dropName,
    dropLive: showDrop && dropIsLive,
  })
  // Lo nuevo sin la destacada, y siempre 4 si hay: con la destacada adentro
  // quedaban 3 tarjetas en una grilla de 2.
  // Seis prendas apenas entra (24/12/2026), primero las que ya están tejidas:
  // de 107 visitas de Uruguay por /ig (6 al 12/12) solo 44 llegaron a ver una.
  // La grande de arriba queda solo si Anush la fijó; si no, va primera acá.
  const fijada = destacada?.motivo === 'fijada' ? destacada : null
  const porFecha = [...active].sort((x, y) => (y.created_at ?? '').localeCompare(x.created_at ?? ''))
  const primeras = [...(destacada && !fijada ? [destacada.producto] : []), ...porFecha.filter(isReadyToShip), ...porFecha]
    .filter((p, i, l) => p.id !== fijada?.producto.id && l.findIndex((x) => x.id === p.id) === i)
    .slice(0, 6)

  const bigLink: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    background: '#fff', border: `1px solid ${dahila.borderStrong}`,
    borderRadius: 14, padding: '16px 18px', textDecoration: 'none',
    fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 400, color: dahila.ink900,
  }

  return (
    // Abajo 32 y no 72: sumado al margen y al relleno del pie quedaban
    // ~260 px en blanco antes de la lista (QA 13/12/2026).
    <>
    <CabezalIg />
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '32px 20px 32px' }}>
      <h1 className="ig-titulo">Lo tejo yo, a mano, en Montevideo</h1>

      {fijada && (
        <Link
          // utm_campaign según de dónde sale: "reel" solo para la fijada a mano.
          href={`/tienda/${fijada.producto.slug}?utm_source=instagram&utm_medium=bio&utm_campaign=reel`}
          style={{ display: 'block', textDecoration: 'none', marginBottom: 14, borderRadius: 16, overflow: 'hidden', border: `1px solid ${dahila.border}`, background: '#fff' }}
        >
          {/* Cuadrada y no 4:5 (10/11/2026): en el celular la foto alta dejaba
              el nombre y el precio fuera de la primera pantalla, y /ig es por
              donde más entra la gente desde Instagram. */}
          <span style={{ position: 'relative', display: 'block', aspectRatio: '1 / 1', background: dahila.cream50 }}>
            <Image
              src={getPrimaryPhoto(fijada.producto)}
              alt={getPrimaryPhotoAlt(fijada.producto)}
              fill
              quality={82}
              sizes="(max-width: 480px) 100vw, 440px"
              fetchPriority="high"
              loading="eager"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              style={{ objectFit: 'cover' }}
            />
            <span style={{
              position: 'absolute', top: 12, left: 12, padding: '6px 11px', borderRadius: 999,
              background: 'rgba(255,255,255,0.94)', fontFamily: dahila.fontSans, fontSize: 11,
              letterSpacing: '0.16em', textTransform: 'uppercase', color: dahila.ink900,
            }}>{fijada.rotulo}</span>
          </span>
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 16px' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 20, color: dahila.ink900 }}>{fijada.producto.name}</span>
              <Precio p={fijada.producto} discounts={discounts} />
            </span>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 16px', borderRadius: 10,
              background: dahila.ink900, color: '#fff', fontFamily: dahila.fontSans, fontSize: 12,
              letterSpacing: '0.06em', textTransform: 'uppercase',
            }}>Verla <Icon name="caret-right" size={13} color="#fff" /></span>
          </span>
        </Link>
      )}

      {primeras.length > 0 && (
        <section aria-label="Prendas" className="ig-prendas">
          {primeras.map((p) => (
            <Link key={p.id} href={`/tienda/${p.slug}?utm_source=instagram&utm_medium=bio&utm_campaign=grilla`}>
              <span className="ig-foto">
                <Image src={getPrimaryPhoto(p)} alt={getPrimaryPhotoAlt(p)} fill quality={82} sizes="(max-width: 480px) 50vw, 220px" placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />
              </span>
              <span className="ig-nombre">{p.name}</span>
              <span className="card-pie">
                <Precio p={p} discounts={discounts} />
                <span className={isReadyToShip(p) ? 'plazo plazo--ya' : 'plazo'}>{plazoCorto(p)}</span>
              </span>
            </Link>
          ))}
        </section>
      )}
      <Link href="/tienda?utm_source=instagram&utm_medium=bio&utm_campaign=tienda" className="ig-tienda">Ver toda la tienda</Link>
      <LugarAsistente donde="ig" />

      {/* A medida, arriba (08/12/2026). Lo que más se pide por Instagram y
          WhatsApp es encargar, y el anuncio que mejor anduvo ("te tejemos un
          conjunto a medida", 12 conversaciones a UYU 36) era eso. Desde /ig
          entraron 105 sesiones en una semana y ninguna agregó al carrito: a
          quien viene con una idea, esto la lleva al armador → WhatsApp. */}
      <Link
        href="/encargo?utm_source=instagram&utm_medium=bio&utm_campaign=a-medida#armar"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          marginBottom: 14, padding: '18px 18px', borderRadius: 16, textDecoration: 'none',
          background: dahila.cream100, border: `1px solid ${dahila.border}`,
        }}
      >
        <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 19, color: dahila.ink900, lineHeight: 1.25 }}>Pedí la tuya a medida: elegí prenda, talle y colores</span>
          <span style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, color: dahila.ink700 }}>Y si tenés una foto de lo que querés, sumala.</span>
        </span>
        <Icon name="caret-right" size={16} color={dahila.ink900} />
      </Link>

      {/* Drop activo — el motivo #1 por el que alguien toca el link de la bio
          en semana de lanzamiento va primero. */}
      {showDrop && (
        <Link
          href={dropHref ?? '/tienda'}
          style={{
            ...bigLink,
            background: dahila.ink900, color: '#fff', border: 'none',
            marginBottom: 10,
          }}
        >
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', opacity: 0.9 }}>{dropIsLive ? 'Ya está online' : 'Próximo drop'}</span>
            <span style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 17 }}>{dropName}</span>
            {dropDescuento > 0 && (
              <span style={{ fontSize: 13, color: '#E9B8C4', marginTop: 2 }}>−{dropDescuento}% en toda la colección</span>
            )}
          </span>
          <Icon name="caret-right" size={16} color="#fff" />
        </Link>
      )}

      {/* El resto, en una sola lista: mismos lugares de siempre. */}
      <nav aria-label="Enlaces" className="ig-enlaces">
        {readyCount > 0 && <Link href="/tienda?ya=1"><Icon name="package" size={20} color={dahila.wine600} /><span>Ya tejido, sale sin espera</span><Icon name="caret-right" size={15} color={dahila.ink300} /></Link>}
        {giftOn && <Link href="/regalo"><Icon name="gift" size={20} color={dahila.wine600} /><span>Tarjeta de regalo</span><Icon name="caret-right" size={15} color={dahila.ink300} /></Link>}
        <Link href="/vip"><Icon name="envelope-simple" size={20} color={dahila.wine600} /><span>Lista privada: ver cada tanda 24 h antes</span><Icon name="caret-right" size={15} color={dahila.ink300} /></Link>
        <Link href="/tejedoras"><Icon name="hand-heart" size={20} color={dahila.wine600} /><span>Tejé con Dahila</span><Icon name="caret-right" size={15} color={dahila.ink300} /></Link>
        <LinkMedido
          href={waLink(waUrl, 'Hola Anush! Te escribo desde Instagram 🧶 ') ?? waUrl}
          evento="whatsapp_click" props={{ source: 'ig' }}
          target="_blank" rel="noopener noreferrer"
        >
          <Icon name="whatsapp-logo" weight="fill" size={20} color={dahila.whatsapp} /><span>Escribime por WhatsApp</span><Icon name="caret-right" size={15} color={dahila.ink300} />
        </LinkMedido>
      </nav>

    </div>
    </>
  )
}
