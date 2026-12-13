'use client'

import { useState } from 'react'
import Image from '@/components/ui/Foto'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import { ProductCard } from '@/components/ProductCard'
import { DropTeaser } from '@/components/DropTeaser'
import { TestimonialsStrip } from '@/components/TestimonialsStrip'
import { GoogleReviews } from '@/components/GoogleReviews'
import { NavidadHome } from '@/components/NavidadAviso'
import { ClientasGallery } from '@/components/ClientasGallery'
import { VipForm } from '@/components/VipForm'
import type { Discount } from '@/lib/types'
import type { Testimonial } from '@/components/TestimonialsStrip'
import { BLUR_DATA_URL } from '@/lib/types'
import { dahila, Button, Eyebrow, Icon } from '@/components/ui/Primitives'
import { useCart } from '@/components/CartProvider'
import Link from 'next/link'
import { ReelsSection } from '@/components/ReelsSection'
import type { ReelCard } from '@/lib/reels'
import { destinoPortada, type DropArriba, type SeccionesHome } from '@/lib/home-sections'

function FAQ({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number>(-1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {items.map(([q, a], i) => (
        <div key={q} style={{ borderBottom: `1px solid ${dahila.border}` }}>
          <button
            onClick={() => setOpen(open === i ? -1 : i)}
            aria-expanded={open === i}
            aria-controls={`faq-panel-${i}`}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              width: '100%', textAlign: 'left',
              padding: '20px 0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14,
              fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 400,
              color: dahila.ink900,
            }}
          >
            <span>{q}</span>
            <Icon name={open === i ? 'minus' : 'plus'} size={16}/>
          </button>
          {open === i && (
            <p id={`faq-panel-${i}`} style={{
              fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, lineHeight: 1.7,
              color: dahila.ink700, margin: 0, padding: '0 0 20px',
              maxWidth: 640,
            }}>{a}</p>
          )}
        </div>
      ))}
    </div>
  )
}

function EmptyCollectionState() {
  return (
    <div style={{
      gridColumn: '1 / -1',
      background: dahila.cream100,
      borderRadius: 16,
      padding: '56px 32px',
      display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14,
    }}>
      <Eyebrow>Próximamente</Eyebrow>
      <h3 style={{
        fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 24,
        color: dahila.ink900, margin: 0,
      }}>
        No hay piezas en la tienda por ahora.
      </h3>
      <p style={{
        fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, lineHeight: 1.7,
        color: dahila.ink700, margin: 0, maxWidth: 460,
      }}>
        Estoy preparando la próxima edición. Mientras tanto podés pedir una prenda a medida.
      </p>
      <div style={{ marginTop: 10 }}>
        <Button variant="primary" href="/encargo">Pedir a medida</Button>
      </div>
    </div>
  )
}

// Site settings shape — only the keys this page reads from.
export type HomeSettings = Partial<Record<
  | 'hero_subtitle' | 'hero_title' | 'hero_cta' | 'hero_cta_href' | 'hero_image_url' | 'hero_image_position'
  | 'process_1_title' | 'process_1_body'
  | 'process_2_title' | 'process_2_body'
  | 'process_3_title' | 'process_3_body'
  | 'about_eyebrow' | 'about_title' | 'about_title_em' | 'about_body' | 'about_image_url' | 'about_cta'
  | 'home_banner_enabled' | 'home_banner_eyebrow' | 'home_banner_title' | 'home_banner_body'
  | 'home_banner_cta_label' | 'home_banner_cta_link' | 'home_banner_image_url'
  | 'faq_1_q' | 'faq_1_a'
  | 'faq_2_q' | 'faq_2_a'
  | 'faq_3_q' | 'faq_3_a'
  | 'faq_4_q' | 'faq_4_a'
  | 'faq_5_q' | 'faq_5_a'
  | 'atelier_note_enabled' | 'atelier_note_text' | 'atelier_note_cta_label' | 'atelier_note_cta_link'
  | 'drop_enabled' | 'drop_name' | 'drop_date' | 'drop_teaser' | 'drop_image_url' | 'drop_collection_slug'
  | 'navidad_enabled' | 'navidad_encargo_hasta' | 'navidad_stock_hasta' | 'regalo_enabled',
  string
>>

function val<K extends keyof HomeSettings>(s: HomeSettings, key: K, fallback: string): string {
  const v = s?.[key]
  return v && v.trim() !== '' ? v : fallback
}

/** Nota del blog para la franja de la home (solo lo que la tarjeta muestra). */
export type HomeNote = { slug: string; title: string; excerpt: string; hero?: { src: string; alt: string; position?: string } }

export function HomeClient({ secciones, hayEnStock = false, dropLive = false, dropArriba = 'compacto-movil', settings, discounts = [], testimonials = [], dropCollectionHref = null, notes = [], categorias = [], productLinks = {}, reels = [] }: {
  /** "Nuevo", "Disponible ahora" y "Accesorios", armadas en el servidor sin
   *  repetir prendas (lib/home-sections, VIS-06). Una sección vacía no se dibuja. */
  secciones: SeccionesHome
  /** Hay alguna pieza en stock en todo el catálogo (no solo en las que viajan). */
  hayEnStock?: boolean
  /** El drop ya abrió, calculado en el servidor (VIS-05). */
  dropLive?: boolean
  /** Cómo va el bloque del drop en el celular (VIS-02). */
  dropArriba?: DropArriba
  reels?: ReelCard[]; productLinks?: Record<string, { name: string; slug: string }>; settings: HomeSettings; discounts?: Discount[]; testimonials?: Testimonial[]; dropCollectionHref?: string | null; notes?: HomeNote[]; categorias?: { name: string; slug: string }[]
}) {
  const { queueNote } = useCart()
  // "Nuevo" = últimas publicadas por fecha real de alta. "Disponible ahora":
  // ya tejidas, sin la espera habitual; se oculta sola si no hay (nunca
  // prometer algo que no hay). Cada prenda sale en una sola sección.
  const { nuevo, enStock, accesorios } = secciones

  const heroImage = val(settings, 'hero_image_url', '/photos/top-lace-parque.jpg')
  // Banner-style focal point (like LinkedIn/YouTube). Stored as "x% y%" so the
  // owner can drag the image until the right part shows. Default 50% 30%.
  const heroPosition = val(settings, 'hero_image_position', '50% 30%')
  const aboutImage = val(settings, 'about_image_url', '/photos/atelier-escritorio.png')

  const processItems = [
    { t: val(settings, 'process_1_title', 'A medida'),
      b: val(settings, 'process_1_body', 'Cada pieza la trabajo con tu medida exacta y los colores que elegís vos.') },
    { t: val(settings, 'process_2_title', 'Hecho a mano'),
      b: val(settings, 'process_2_body', 'Lana natural, sin prisa. El plazo lo charlamos según el modelo.') },
    { t: val(settings, 'process_3_title', 'Envío incluido'),
      b: val(settings, 'process_3_body', 'A todo Uruguay. Internacionales bajo consulta.') },
  ]

  // Optional promotional banner — off unless the owner turns it on and gives it
  // a title. Editable from the admin (text, image, CTA).
  const bannerEnabled = settings.home_banner_enabled === 'true'
  const bannerTitle = val(settings, 'home_banner_title', '')
  const showBanner = bannerEnabled && bannerTitle.trim().length > 0
  const banner = {
    eyebrow: val(settings, 'home_banner_eyebrow', ''),
    title: bannerTitle,
    body: val(settings, 'home_banner_body', ''),
    ctaLabel: val(settings, 'home_banner_cta_label', 'Ver más'),
    ctaLink: val(settings, 'home_banner_cta_link', '/tienda'),
    image: val(settings, 'home_banner_image_url', ''),
  }

  // Bloque "Próximo drop" — misma semántica que la promo bar y queue_note:
  // ON salvo que la dueña lo apague ('false'), y solo si cargó el nombre.
  // (El toggle del admin muestra una clave sin valor como prendida — leer
  // `=== 'true'` acá haría que el bloque nunca aparezca aunque el panel
  // diga "Sí, mostrar".)
  const showDrop = settings.drop_enabled !== 'false' && val(settings, 'drop_name', '').trim().length > 0

  const faqItems: [string, string][] = [
    [val(settings, 'faq_1_q', '¿Cuánto tarda un encargo?'),
     val(settings, 'faq_1_a', 'Depende del modelo. Te aviso cuando empiezo y cuando está lista.')],
    [val(settings, 'faq_2_q', '¿Puedo elegir colores?'),
     val(settings, 'faq_2_a', 'Sí. Al encargar elegís la lana y los colores, con fotos de cada uno, y antes de empezar te los confirmo.')],
    [val(settings, 'faq_3_q', '¿Hacen envíos al exterior?'),
     val(settings, 'faq_3_a', 'Bajo consulta. Trabajé con clientas en Argentina, Brasil y España — escribime y vemos costos.')],
    // Antes: "¿Aceptan devoluciones?" — se sacó del sitio todo lo de cambios y
    // devoluciones (04/09/2026). El valor real vive en site_settings; ver
    // database/quitar-devoluciones-2026-09.sql, que lo actualiza a este mismo texto.
    [val(settings, 'faq_4_q', '¿Cómo sé qué talle pedir?'),
     val(settings, 'faq_4_a', 'Cada ficha tiene una tabla de medidas en centímetros. Si estás entre dos talles, mandame tus medidas por WhatsApp antes de comprar y te digo cuál conviene, o la tejo directamente con tus medidas.')],
    [val(settings, 'faq_5_q', '¿Dahila se escribe con H? ¿Es lo mismo que Dalia o Dahlia?'),
     val(settings, 'faq_5_a', 'Sí — somos Dahila Crochet. Mucha gente nos busca como "Dalia" o "Dahlia" y llega igual: es la misma marca, hecha a mano en Montevideo.')],
  ]

  return (
    <div>
      {/* HERO */}
      <section className="hero" style={{ position: 'relative', background: '#fff' }}>
        <div className="hero-frame" style={{ position: 'relative', overflow: 'hidden' }}>
          <ImagenConRespaldo
            src={heroImage}
            respaldo="/fotos-respaldo/hero.jpg"
            alt="Prenda de crochet — Dahila"
            fill
            // Hero is the home LCP element (Next 16: fetchPriority replaces priority).
            fetchPriority="high"
            loading="eager"
            // 82 y no 95 (13/09/2026): en el celular es la descarga que decide
            // el LCP, y a este tamaño la diferencia no se ve; pesa bastante menos.
            quality={82}
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            sizes="100vw"
            style={{ objectFit: 'cover', objectPosition: heroPosition }}
          />
          <div aria-hidden style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to right, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.48) 35%, rgba(255,255,255,0) 65%)',
          }}/>
          <div aria-hidden style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to bottom, rgba(255,255,255,0) 60%, rgba(255,255,255,0.35) 100%)',
          }}/>
          <div className="hero-content" style={{
            position: 'absolute', inset: 0,
            maxWidth: 1280, margin: '0 auto',
            padding: '0 32px',
            display: 'flex', flexDirection: 'column', justifyContent: 'center',
          }}>
            <div style={{ maxWidth: 480 }}>
              <Eyebrow style={{
                color: dahila.ink900,
                textShadow: '0 1px 14px rgba(255,255,255,0.7)',
              }}>
                {val(settings, 'hero_subtitle', 'Edición a medida')}
              </Eyebrow>
              <h1 style={{
                fontFamily: dahila.fontDisplay, fontWeight: 300,
                fontSize: 'clamp(34px, 5.5vw, 68px)', lineHeight: 1.02,
                letterSpacing: '-0.02em', color: dahila.ink900,
                margin: '14px 0 22px',
                textShadow: '0 2px 20px rgba(255,255,255,0.55)',
              }}>
                {val(settings, 'hero_title', 'Tejido con tiempo.')}
              </h1>
              {/* El destino se elige en Configuración (hero_cta_href): con el
                  drop abierto, "Ver colección" llevaba a /tienda y no al drop.
                  Un link completo de dahila.uy también vale (QA-15). */}
              <Button variant="primary" size="lg" href={destinoPortada(settings.hero_cta_href)}>
                {val(settings, 'hero_cta', 'Ver tienda')}
              </Button>
              {/* Secundario y chico (auditoría 13/12/2026): la home no tenía
                  ningún camino a /encargo en el cuerpo, y encargar a medida es
                  lo que más se pide por Instagram y WhatsApp. */}
              <p style={{ margin: '14px 0 0' }}>
                <Link href="/encargo#armar" style={{
                  fontFamily: dahila.fontSans, fontSize: 13.5, color: dahila.ink900, textDecoration: 'underline',
                  textDecorationColor: dahila.wine600, textUnderlineOffset: 3,
                  display: 'inline-flex', alignItems: 'center', minHeight: 44,
                }}>
                  o encargala a tu medida →
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PRÓXIMO DROP — countdown + captura VIP; ver DropTeaser.tsx. Va
          primero, antes de las prendas (pedido 08/10/2026: lo primero que se
          ve al entrar es la colección que viene). Debajo siguen la tienda y
          "Disponible ahora". Se apaga desde Configuración → "Próximo drop".
          En el celular va compacto, u oculto si la portada ya lleva a la
          misma colección (VIS-02): la primera prenda estaba a 1,96 pantallas. */}
      {showDrop && (
        <DropTeaser
          name={val(settings, 'drop_name', '')}
          dateIso={val(settings, 'drop_date', '')}
          teaser={val(settings, 'drop_teaser', '')}
          imageUrl={val(settings, 'drop_image_url', '')}
          collectionHref={dropCollectionHref}
          hasReadyToShip={hayEnStock}
          placement="top"
          initialLive={dropLive}
          variante={dropArriba}
        />
      )}

      {/* NAVIDAD — fechas de corte desde Configuración → "Navidad". Se
          oculta sola pasada la fecha (ver lib/navidad.ts). */}
      {settings.navidad_enabled !== 'false' && (
        <NavidadHome
          encargoHasta={settings.navidad_encargo_hasta}
          stockHasta={settings.navidad_stock_hasta}
          hasReadyToShip={hayEnStock}
          giftEnabled={settings.regalo_enabled !== 'false'}
        />
      )}

      {/* CATEGORÍAS — en el celular no hay menú a la vista: la clienta deduce
          qué vende el sitio por lo que ve en el inicio (Baymard). Hasta hoy la
          única entrada al catálogo por tipo de prenda estaba dentro del menú
          hamburguesa, y la primera fila del inicio son las 4 piezas más nuevas,
          que hoy son todas cardigans y sweaters: quien busca un top, un bolso o
          un set no veía que existen. Mismo riel que /tienda. */}
      {categorias.length > 0 && (
        <nav aria-label="Categorías" style={{ maxWidth: 1280, margin: '0 auto', padding: '16px 24px 0' }}>
          <div className="tienda-toolbar-cats" style={{ display: 'flex', gap: 8 }}>
            {categorias.map((c) => (
              <Link
                key={c.slug}
                href={`/tienda/${c.slug}`}
                style={{
                  fontFamily: dahila.fontSans, fontSize: 12.5, fontWeight: 400, letterSpacing: '0.04em',
                  padding: '9px 16px', borderRadius: 999, whiteSpace: 'nowrap', flexShrink: 0,
                  background: '#fff', color: dahila.ink700, textDecoration: 'none',
                  border: `1px solid ${dahila.borderStrong}`,
                }}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {/* NEW IN — data-seccion: lo usan las pruebas (tests/e2e/entradas)
          para comprobar que ninguna prenda se repite entre secciones. */}
      <section className="seccion-nuevo" data-seccion="nuevo" style={{ maxWidth: 1280, margin: '0 auto', padding: '56px 24px 0' }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
          marginBottom: 32, paddingBottom: 12,
          borderBottom: `1px solid ${dahila.border}`,
        }}>
          <h2 style={{
            fontFamily: dahila.fontDisplay, fontWeight: 300,
            fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase',
            color: dahila.ink900, margin: 0,
          }}>{secciones.nuevoEsDrop ? (val(settings, 'drop_name', '').trim() || 'El drop') : 'Nuevo'}</h2>
          <Link href={secciones.nuevoEsDrop && dropCollectionHref ? dropCollectionHref : '/tienda'} style={{
            fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 400,
            letterSpacing: '0.06em', color: dahila.ink700, textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}>{secciones.nuevoEsDrop && dropCollectionHref ? 'Ver el drop →' : 'Ver toda la colección →'}</Link>
        </div>

        {/* Cuánto tarda, antes de elegir (auditoría 12/09/2026): con cola
            activa las tarjetas ocultan su plazo, y el aviso solo aparecía en
            la ficha y en el carrito. */}
        {queueNote && (
          <p style={{
            display: 'flex', alignItems: 'flex-start', gap: 7, margin: '-16px 0 24px',
            fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink700, lineHeight: 1.5,
          }}>
            <span style={{ flexShrink: 0, marginTop: 1 }}>
              <Icon name="arrow-clockwise" size={15} color={dahila.ink500} />
            </span>
            <span>{queueNote}</span>
          </p>
        )}

        <div className="product-grid" style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 22,
        }}>
          {nuevo.length > 0
            ? nuevo.map((product) => <ProductCard key={product.id} product={product} discounts={discounts} />)
            : <EmptyCollectionState />}
        </div>
      </section>

      {/* POR QUÉ DAHILA — debajo de la primera fila de prendas, no arriba
          (20/09/2026). Estaba pegada al hero y empujaba la primera prenda a
          1,2 pantallas de scroll en el celular; además repite, con más
          palabras, lo que la cinta de arriba ya dice en la primera línea
          ("Hecho a mano en Uruguay · Envío a todo el país · A medida"). */}
      <section aria-label="Por qué Dahila" style={{ borderTop: `1px solid ${dahila.border}`, borderBottom: `1px solid ${dahila.border}`, marginTop: 48 }}>
        <div className="trust-bar" style={{
          maxWidth: 1280, margin: '0 auto', padding: '20px 24px',
          display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 18,
        }}>
          {[
            ['hand-heart', 'Hecho a mano', 'Tejido pieza por pieza'],
            ['ruler', 'A tu medida', 'Ajustado a vos'],
            // Antes decía "Lana natural · Materiales nobles", pero el catálogo
            // es mayormente algodón y hay acrílico, lurex, chenille y trapillo
            // (verificado en la base el 12/09/2026). Esto es cierto para todo.
            ['leaf', 'Algodón, lana y más', 'La fibra de cada pieza, en su ficha'],
            ['truck', 'Envío a todo el país', 'Coordinás por WhatsApp'],
          ].map(([icon, title, sub]) => (
            <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Icon name={icon} size={22} color={dahila.wine600} />
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 500, color: dahila.ink900 }}>{title}</span>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 300, color: dahila.ink500 }}>{sub}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* REELS (21/10/2026): la prenda en movimiento y, debajo, el camino a
          su ficha. Se oculta sola si no hay reels cargados (admin → Reels). */}
      <ReelsSection reels={reels} />

      {/* DISPONIBLE AHORA — piezas ya tejidas, sin la espera de a-medida, que
          no salieron en "Nuevo". Se oculta sola si no queda ninguna. */}
      {enStock.length > 0 && (
        <section data-seccion="en-stock" style={{ maxWidth: 1280, margin: '0 auto', padding: '56px 24px 0' }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
            marginBottom: 32, paddingBottom: 12,
            borderBottom: `1px solid ${dahila.border}`,
          }}>
            <div>
              <h2 style={{
                fontFamily: dahila.fontDisplay, fontWeight: 300,
                fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase',
                color: dahila.ink900, margin: 0,
              }}>Disponible ahora</h2>
              <p style={{
                fontFamily: dahila.fontSans, fontSize: 12.5, fontWeight: 300,
                color: dahila.ink500, margin: '4px 0 0',
              }}>Ya tejidas, listas para enviar — sin la espera habitual.</p>
            </div>
            {/* nowrap: al lado del subtítulo, en el celular se partía en dos
                renglones con la flecha sola abajo (VIS-10). */}
            <Link href="/tienda?ya=1" style={{
              fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 400,
              letterSpacing: '0.06em', color: dahila.ink700, textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}>Ver todo →</Link>
          </div>

          <div className="product-grid" style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 22,
          }}>
            {enStock.map((product) => <ProductCard key={product.id} product={product} discounts={discounts} />)}
          </div>
        </section>
      )}

      {/* LISTA PRIVADA (12/10/2026) — a la vista y sin esperar al popup, cuando
          no hay un drop activo (si lo hay, DropTeaser ya junta los mails). La
          lista tenía 6 personas: solo existía en un popup y en el footer. */}
      {!showDrop && (
        <section aria-label="Lista privada" data-vip-inline className="home-section" style={{ maxWidth: 1280, margin: '88px auto 0', padding: '0 24px' }}>
          <div style={{
            background: dahila.ink900, color: '#F5EDE6', borderRadius: 20,
            padding: 'clamp(28px, 5vw, 52px)', display: 'grid', gap: 18,
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', alignItems: 'center',
          }}>
            <div>
              <div style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.26em', textTransform: 'uppercase', color: '#E9B8C4', marginBottom: 10 }}>
                Lista privada
              </div>
              <h2 style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(28px, 4vw, 40px)', lineHeight: 1.08, margin: 0, color: '#F5EDE6' }}>
                Lo próximo ya se está tejiendo.
              </h2>
              <p style={{ fontFamily: dahila.fontSans, fontSize: 14.5, fontWeight: 300, lineHeight: 1.65, color: 'rgba(245,237,230,0.8)', margin: '12px 0 0', maxWidth: 440 }}>
                Cada tanda es chica. La lista la ve 24 horas antes que la tienda y elige primero.
              </p>
            </div>
            <div>
              <VipForm source="home" tone="dark" idSuffix="home" cta="Quiero entrar" />
              <Link href="/vip" style={{ display: 'inline-block', marginTop: 10, fontFamily: dahila.fontSans, fontSize: 12, color: 'rgba(245,237,230,0.7)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                ¿Qué es la lista?
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* PROCESS STRIP */}
      <section className="home-section" style={{ maxWidth: 1280, margin: '88px auto 0', padding: '0 24px' }}>
        <div className="process" style={{
          background: dahila.cream100,
          borderRadius: 16,
          padding: '48px 56px',
          display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 40,
        }}>
          {processItems.map((s, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{
                fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 20,
                color: dahila.ink900, margin: 0,
              }}>{s.t}</h3>
              <p style={{
                fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, lineHeight: 1.65,
                color: dahila.ink700, margin: 0,
              }}>{s.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PROMO BANNER — optional, editable from the admin. Image + copy + CTA. */}
      {showBanner && (
        <section className="home-section" style={{ maxWidth: 1280, margin: '88px auto 0', padding: '0 24px' }}>
          <div className="home-banner" style={{
            display: 'grid', gridTemplateColumns: banner.image ? 'minmax(0, 1.1fr) minmax(0, 1fr)' : '1fr',
            background: dahila.cream100, borderRadius: 20, overflow: 'hidden',
            alignItems: 'stretch',
          }}>
            {banner.image && (
              <div className="home-banner-img" style={{ position: 'relative', minHeight: 320 }}>
                <Image
                  src={banner.image}
                  alt={banner.title}
                  fill
                  sizes="(max-width: 720px) 100vw, 600px"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            )}
            <div style={{
              padding: 'clamp(32px, 5vw, 56px)',
              display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14,
            }}>
              {banner.eyebrow && <Eyebrow>{banner.eyebrow}</Eyebrow>}
              <h2 style={{
                fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(28px, 4vw, 40px)',
                lineHeight: 1.1, letterSpacing: '-0.02em', color: dahila.ink900, margin: 0,
              }}>{banner.title}</h2>
              {banner.body && (
                <p style={{
                  fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, lineHeight: 1.7,
                  color: dahila.ink700, margin: 0, maxWidth: 460,
                }}>{banner.body}</p>
              )}
              {banner.ctaLabel && (
                <div style={{ marginTop: 8 }}>
                  <Button variant="primary" href={banner.ctaLink}>{banner.ctaLabel}</Button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ACCESORIOS — los que no salieron arriba. */}
      {accesorios.length > 0 && (
        <section className="home-section" data-seccion="accesorios" style={{ maxWidth: 1280, margin: '88px auto 0', padding: '0 24px' }}>
          <h2 style={{
            fontFamily: dahila.fontDisplay, fontWeight: 300,
            fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase',
            color: dahila.ink900, margin: '0 0 32px',
            paddingBottom: 12, borderBottom: `1px solid ${dahila.border}`,
          }}>Accesorios</h2>
          <div className="product-grid" style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 22,
          }}>
            {/* Con discounts, como las otras grillas: una regla por lote
                (p. ej. accesorios −10 %) dejaba el mismo bolso con dos
                precios en la misma home (VIS-M3). */}
            {accesorios.map((product) => (
              <ProductCard key={product.id} product={product} discounts={discounts} />
            ))}
          </div>
        </section>
      )}

      {/* SPLIT — About */}
      <section className="home-section" style={{ maxWidth: 1280, margin: '88px auto 0', padding: '0 24px' }}>
        <div className="split" style={{
          display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 56, alignItems: 'center',
        }}>
          <div style={{ position: 'relative', width: '100%', aspectRatio: '4/5', borderRadius: 16, overflow: 'hidden' }}>
            <ImagenConRespaldo
              src={aboutImage}
              respaldo="/fotos-respaldo/sobre-anush.jpg"
              // La foto de "Sobre Anush" es un retrato (no la muestra tejiendo,
              // como decía el alt): se describe lo que se ve.
              alt="Anush, la tejedora detrás de Dahila"
              fill
              sizes="(max-width: 720px) 100vw, 640px"
              style={{ objectFit: 'cover' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <Eyebrow>{val(settings, 'about_eyebrow', 'Sobre nosotros')}</Eyebrow>
            <h2 style={{
              fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 38,
              lineHeight: 1.1, letterSpacing: '-0.01em', color: dahila.ink900, margin: 0,
            }}>
              {val(settings, 'about_title', 'Detrás de cada hilo')}
              {val(settings, 'about_title_em', '') && (
                <>
                  <br/>
                  <em style={{ fontStyle: 'italic', color: dahila.ink700 }}>
                    {settings.about_title_em}
                  </em>
                </>
              )}
            </h2>
            {/* pre-line, como en /atelier (19/09/2026): Anush escribió "Soy
                Anush" y "Tejo hace más de 5 años…" en dos renglones, y la home
                los juntaba en "Soy Anush Tejo hace…", que se lee como si Tejo
                fuera su apellido. Respeta sus saltos de línea tal cual. */}
            <p style={{ fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, lineHeight: 1.7, color: dahila.ink700, margin: 0, maxWidth: 460, whiteSpace: 'pre-line' }}>
              {val(settings, 'about_body', 'En Dahila tejemos a crochet prendas únicas, sin apuro y con vos.')}
            </p>
            <div style={{ marginTop: 6 }}>
              <Button variant="secondary" href="/atelier">
                {val(settings, 'about_cta', 'Conocé más')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* RESEÑAS DE GOOGLE — reales, traídas del Perfil cuando la sección
          entra en pantalla. Si no está configurada la clave, no dibuja nada
          (ver src/components/GoogleReviews.tsx). */}
      <GoogleReviews />

      {/* TESTIMONIALS — social proof strip; only rendered when there are items */}
      {testimonials.length > 0 && <TestimonialsStrip items={testimonials} />}

      {/* CLIENTAS CON SU DAHILA — fotos reales (solo si hay cargadas). */}
      <ClientasGallery items={testimonials} productLinks={productLinks} />

      {/* ESTA SEMANA EN EL TALLER — nota de Anush, humaniza la marca.
          Solo aparece si atelier_note_enabled === 'true' Y hay texto. */}
      {settings.atelier_note_enabled === 'true' && settings.atelier_note_text?.trim() && (
        <section className="home-section" style={{ maxWidth: 760, margin: '88px auto 0', padding: '0 24px' }}>
          <div style={{
            background: dahila.cream100,
            borderRadius: 20,
            padding: 'clamp(28px, 5vw, 48px)',
            display: 'flex', flexDirection: 'column', gap: 16,
            border: `1px solid ${dahila.border}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon name="needle" size={18} color={dahila.wine600} />
              <Eyebrow style={{ margin: 0 }}>Esta semana en el taller</Eyebrow>
            </div>
            <p style={{
              fontFamily: dahila.fontSerif, fontStyle: 'italic', fontWeight: 300,
              fontSize: 'clamp(16px, 2.4vw, 20px)', lineHeight: 1.65,
              color: dahila.ink900, margin: 0,
            }}>
              {settings.atelier_note_text}
            </p>
            {settings.atelier_note_cta_label?.trim() && settings.atelier_note_cta_link?.trim() && (
              <div>
                <Button variant="secondary" href={settings.atelier_note_cta_link}>
                  {settings.atelier_note_cta_label}
                </Button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* NOTAS DEL TALLER — la home es la página que Google rastrea más
          seguido: enlazar acá las notas nuevas es lo que más rápido las hace
          descubrir (Search Console, 13/09/2026: la home no enlazaba ninguna y
          11 páginas seguían sin indexar). A quien duda, además, le contesta
          antes de que tenga que preguntar. */}
      {notes.length > 0 && (
        <section className="home-section" style={{ maxWidth: 1280, margin: '88px auto 0', padding: '0 24px' }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, flexWrap: 'wrap',
            margin: '0 0 28px', paddingBottom: 12, borderBottom: `1px solid ${dahila.border}`,
          }}>
            <h2 style={{
              fontFamily: dahila.fontDisplay, fontWeight: 300,
              fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase',
              color: dahila.ink900, margin: 0,
            }}>Notas del taller</h2>
            <Link href="/blog" style={{ fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink700, textDecoration: 'none' }}>
              Ver todas las notas →
            </Link>
          </div>
          <div className="blog-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 28 }}>
            {notes.map((n) => (
              <Link key={n.slug} href={`/blog/${n.slug}`} style={{
                display: 'flex', flexDirection: 'column', gap: 10, textDecoration: 'none', color: 'inherit', minWidth: 0,
              }}>
                {n.hero && (
                  <div style={{ position: 'relative', aspectRatio: '4 / 3', borderRadius: 14, overflow: 'hidden', background: dahila.cream50 }}>
                    <Image
                      src={n.hero.src}
                      alt={n.hero.alt}
                      fill
                      quality={82}
                      sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 400px"
                      placeholder="blur"
                      blurDataURL={BLUR_DATA_URL}
                      style={{ objectFit: 'cover', objectPosition: n.hero.position }}
                    />
                  </div>
                )}
                <span style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 20, lineHeight: 1.25, color: dahila.ink900 }}>
                  {n.title}
                </span>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, lineHeight: 1.6, color: dahila.ink700 }}>
                  {n.excerpt}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="home-section" style={{ maxWidth: 880, margin: '88px auto 0', padding: '0 24px' }}>
        <h2 style={{
          fontFamily: dahila.fontDisplay, fontWeight: 300,
          fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase',
          color: dahila.ink900, margin: '0 0 28px', textAlign: 'center',
        }}>Preguntas frecuentes</h2>
        <FAQ items={faqItems}/>
      </section>

    </div>
  )
}
