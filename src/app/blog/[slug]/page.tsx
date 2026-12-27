import { jsonLdScript } from '@/lib/json-ld'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { getAllArticles, getArticle, getRelatedArticles } from '@/content/blog'
import type { Article, Block } from '@/content/blog/types'
import { nombreDeTema, temaDe } from '@/content/blog/temas'
import { readingMinutes, tableOfContents } from '@/content/blog/toc'
import { ArticleBody, type MeasuredPiece, type FotoDeBoton, type PrendaDeNota } from '@/components/blog/ArticleBody'
import { IndiceNota } from '@/components/blog/IndiceNota'
import { DudaNota } from '@/components/blog/DudaNota'
import { LanasParaEmpezar } from '@/components/LanasParaEmpezar'
import { getYarns } from '@/lib/lanas'
import { ProductCard } from '@/components/ProductCard'
import { waLink } from '@/lib/whatsapp'
import { getCatalog } from '@/lib/catalog'
import { dahila } from '@/components/ui/tokens'
import { BLUR_DATA_URL, formatListingPrice, formatPrice, getFinalPrice, getListingPrice, getPrimaryPhoto, getPrimaryPhotoAlt, type Discount, type Product } from '@/lib/types'
import { SITE_URL } from '@/lib/env'
import { OG_BASE } from '@/lib/og'
import { botImageUrl } from '@/lib/media'
import { conPrendas, delFinal } from '@/lib/nota-prendas'
import { LANAS_ARRANQUE_KEY, leerLista, prendasDeNotaKey } from '@/lib/vidriera'
import { withHeroOverride } from '@/content/blog/hero'

// Una página estática por nota, generada en el build. El contenido vive en el
// repo; de la base salen solo los productos recomendados y la foto de portada
// si se cambió desde /admin/blog — ambos del catálogo ya cacheado.
export const revalidate = 3600

// SIN `dynamicParams = false` a propósito (se sacó el 04/09/2026).
//
// Estaba puesto para que /blog/lo-que-sea respondiera 404 de verdad en vez de
// un soft 404 (con el loading.tsx que había en la raíz hasta el 13/09/2026, el
// shell salía por streaming con status 200 antes de que corriera notFound()).
// Pero en producción las 8 notas
// reales daban 404: los headers mostraban `Cache-Status: "Next.js"; hit` con
// `fwd-status=404`, o sea un 404 GUARDADO en la caché de Next de Netlify —
// mientras los productos tenían guardado un 200. `dynamicParams = false` es la
// única configuración que hace que esta ruta conteste 404 a cualquier path que
// no esté en la lista armada en el build; si la lista que usa el runtime de
// Netlify no coincide (en el deploy o en una revalidación ISR), cada nota cae
// en 404 y ese 404 queda cacheado. Con dynamicParams activo, un slug válido
// siempre se renderiza aunque falte en esa lista.
//
// El soft 404 de un slug inválido queda mitigado igual que en /tienda/[slug]:
// `robots: noindex` en generateMetadata, así Google no indexa la URL basura.
// Es el mismo trade-off, y perder un soft 404 raro es mucho mejor que perder
// el blog entero.

const DE_LANAS = new Set(['la-lana-pica-fibras-piel-sensible', 'materiales-de-una-prenda-tejida'])

export function generateStaticParams() {
  return getAllArticles().map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const found = getArticle(slug)
  // Slug inválido: noindex (ver nota sobre dynamicParams arriba).
  if (!found) return { title: 'Nota no encontrada', robots: { index: false, follow: false } }
  const article = withHeroOverride(found, (await getCatalog()).settings)

  const url = `${SITE_URL}/blog/${article.slug}`
  return {
    // Sin "| Dahila Crochet": con el agregado, los títulos de las notas iban de
    // 57 a 78 caracteres y Google corta o reescribe los largos (Zyppy, 2021:
    // los de 51 a 60 caracteres son los que menos reescribe). El nombre del
    // sitio ya aparece aparte en el resultado (WebSite en el layout).
    title: { absolute: article.metaTitle ?? article.title },
    description: article.description,
    alternates: {
      canonical: `/blog/${article.slug}`,
      types: { 'application/rss+xml': [{ url: '/blog/feed.xml', title: 'Notas de Dahila Crochet' }] },
    },
    openGraph: {
      ...OG_BASE,
      type: 'article',
      title: article.metaTitle ?? article.title,
      description: article.description,
      url,
      publishedTime: article.publishedAt,
      ...(article.updatedAt ? { modifiedTime: article.updatedAt } : {}),
      ...(article.hero
        ? { images: [{ url: botImageUrl(SITE_URL, article.hero.src), alt: article.hero.alt }] }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: article.metaTitle ?? article.title,
      description: article.description,
      ...(article.hero ? { images: [botImageUrl(SITE_URL, article.hero.src)] } : {}),
    },
  }
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const found = getArticle(slug)
  if (!found) notFound()
  // La portada elegida en /admin/blog, si hay (settings del catálogo cacheado).
  const catalog = await getCatalog()
  const article = withHeroOverride(found, catalog.settings)
  // Horas de tejido cargadas en la ficha (bloque measuredHours): solo prendas activas
  // con knit_hours cargado — el mismo dato que muestra cada ficha.
  const measured: MeasuredPiece[] = article.body.some((b) => b.type === 'measuredHours')
    ? catalog.products
      .filter((p) => p.status === 'active' && Number(p.knit_hours) > 0)
      .map((p) => ({ name: p.name, slug: p.slug, hours: Number(p.knit_hours), precio: formatListingPrice(p, catalog.discounts) }))
      .sort((a, b) => a.hours - b.hours)
    : []

  // Prendas que hoy existen para el público (activas, agotadas o categorías).
  const alive = new Set([...catalog.products.map((p) => p.slug), ...catalog.categories.map((c) => c.slug)])
  // En las que hablan de fibras, antes de la tercera parte van las lanas para tocar.
  const lanas = DE_LANAS.has(article.slug) ? await getYarns() : []
  const activas = catalog.products.filter((p) => p.status === 'active'), seVenden = new Set(activas.map((p) => p.slug))
  const elegidas = pickProducts(article, activas).map((p) => p.slug)
  const deAnush = leerLista(catalog.settings[prendasDeNotaKey(article.slug)]).map((x) => x.slug)
  const conFotos = conPrendas(article.body, elegidas, seVenden, lanas.length > 0 ? 2 : -1, deAnush)
  const body = withoutDeadProductLinks(conFotos, alive)
  const prendas = prendasDeNota(conFotos, catalog.products, catalog.discounts)
  const final = delFinal(conFotos, elegidas, seVenden, deAnush)
  const products = final.slugs.flatMap((s) => activas.find((p) => p.slug === s) ?? [])

  const toc = tableOfContents(article.body)
  const related = getRelatedArticles(article)
  // El primer botón de la nota va también arriba, con el precio al lado: quien ya sabe
  // lo que busca no tiene que bajar. Cada botón muestra la foto de lo que abre.
  const ctas = Object.fromEntries(body.flatMap((b) => (b.type === 'shopCta' ? [[b.href, fotoDeBoton(b.href, products[0], activas, catalog.discounts, prendas)]] : [])))
  const boton = body.find((b) => b.type === 'shopCta') ?? { href: '/tienda', label: 'Ver la tienda' }
  const duda = waLink(catalog.settings.contact_whatsapp_url?.trim() || 'https://wa.me/59899850073', `Hola! Leí la nota «${article.title}» y tengo una consulta 🧶`)

  return (
    <article className="blog-article nota" style={{ maxWidth: 1080, margin: '0 auto', padding: '32px 24px 96px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(articleJsonLd(article)) }}
      />
      {/* Cuánto falta para terminar: una línea arriba, hecha solo con CSS. */}
      <span className="nota-avance" aria-hidden />

      {/* La miga corta: el título entero en mayúsculas repetía el h1 y en el
          celular se iba a dos renglones. El JSON-LD sigue con los tres pasos. */}
      <nav aria-label="Miga de pan" className="nota-miga"><Link href="/blog">Notas</Link><span aria-hidden>/</span><Link href={`/blog#${temaDe(article)}`}>{nombreDeTema(article)}</Link></nav>

      <header className={article.hero ? 'nota-cab' : 'nota-cab nota-cab--sola'}>
        <div className="nota-cab-texto">
          <h1>{article.title}</h1>
          <p className="nota-bajada">{article.excerpt}</p>
          <p className="nota-firma">
            Del taller de Dahila. {readingMinutes(article)} min de lectura.{' '}
            <time dateTime={article.updatedAt ?? article.publishedAt}>{formatDate(article.updatedAt ?? article.publishedAt)}</time>
          </p>
          <p className="nota-compra"><Link href={boton.href}>{boton.label}</Link>{ctas[boton.href]?.precio && <span>{ctas[boton.href]?.precio}</span>}</p>
        </div>
        {article.hero && (
          <div className="nota-foto">
            <Image
              src={article.hero.src}
              alt={article.hero.alt}
              fill
              quality={90}
              fetchPriority="high"
              loading="eager"
              sizes="(max-width: 780px) 100vw, 520px"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              style={{ objectFit: 'cover', objectPosition: article.hero.position }}
            />
          </div>
        )}
      </header>

      <div className={toc.length > 1 ? 'nota-cuerpo nota-cuerpo--lado' : 'nota-cuerpo'}>
        {toc.length > 1 && <IndiceNota partes={toc} />}
        <div>
        {toc.length > 1 && (
          <details className="nota-indice desplegable">
            <summary>En esta nota <small>{toc.length} partes</small></summary>
            <ol>{toc.map((h) => <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>)}</ol>
          </details>
        )}

        <ArticleBody blocks={body} measured={measured} prendas={prendas} fotos={lanas.length > 0 ? <><p className="nota-lanas-t">Cuatro lanas para arrancar</p><LanasParaEmpezar yarns={lanas} primero={catalog.settings[LANAS_ARRANQUE_KEY]} /></> : null} ctas={ctas} />

        {/* En el celular el botón verde de WhatsApp tapaba el texto de la nota: acá va al final, en su lugar. */}
        <DudaNota whatsapp={duda ?? ''} nota={article.slug} />
        </div>
      </div>

      {/* Productos reales relacionados. Salen del catálogo cacheado, así que
          esta sección no agrega ni una consulta a la base. Es también el puente
          concreto entre el tráfico orgánico y la tienda. */}
      {products.length > 0 && (
        <section style={{ marginTop: 64, paddingTop: 40, borderTop: `1px solid ${dahila.border}` }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
            gap: 16, flexWrap: 'wrap', marginBottom: 26,
          }}>
            <h2 style={{
              fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 28,
              lineHeight: 1.2, color: dahila.ink900, margin: 0,
            }}>
              {final.todasDeLaNota ? 'Las prendas de esta nota' : 'Del taller a tu placard'}
            </h2>
            <Link href={article.relatedCategorySlug ? `/tienda/${article.relatedCategorySlug}` : '/tienda'} style={{
              fontFamily: dahila.fontSans, fontSize: 16,
              color: dahila.ink900, textDecoration: 'underline', textDecorationColor: dahila.wine600, textUnderlineOffset: 4,
            }}>
              Ver la tienda
            </Link>
          </div>
          <div className="product-grid" style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 22,
          }}>
            {/* Con las reglas de descuento por lote, como en la tienda: sin
                ellas, la misma prenda podía salir acá a otro precio (VIS-M3). */}
            {products.map((p) => <ProductCard key={p.id} product={p} discounts={catalog.discounts} />)}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section style={{ marginTop: 64, paddingTop: 40, borderTop: `1px solid ${dahila.border}` }}>
          <h2 style={{
            fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 28,
            lineHeight: 1.2, color: dahila.ink900, margin: '0 0 22px',
          }}>
            Seguir leyendo
          </h2>
          {/* La misma fila con foto de la lista de notas. */}
          <ul className="notas-tres" style={{ marginTop: 0 }}>
            {related.map((r) => {
              const n = withHeroOverride(r, catalog.settings)
              return (
                <li key={r.slug}>
                  <Link href={`/blog/${r.slug}`}>
                    <span className="notas-foto">{n.hero && <Image src={n.hero.src} alt="" fill quality={82} sizes="(max-width: 720px) 104px, 340px" placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover', objectPosition: n.hero.position }} />}</span>
                    <span className="notas-titulo">{r.title}<small>{readingMinutes(r)} min</small></span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </article>
  )
}

/** Lo que se ve al lado de un botón: la prenda que abre o una de esa sección, y desde cuánto.
 *  Los que abren otra cosa (la tienda, A medida) muestran la primera de la nota, sin precio. */
function fotoDeBoton(href: string, primera: Product | undefined, activas: Product[], discounts: Discount[], yaVistas: Record<string, unknown>): FotoDeBoton | undefined {
  const de = /^\/tienda\/([a-z0-9-]+)/.exec(href)?.[1]
  const una = activas.find((p) => p.slug === de)
  const deLaSeccion = activas.filter((p) => de && p.category?.slug === de && getPrimaryPhoto(p))
  const p = una ?? deLaSeccion.find((x) => !(x.slug in yaVistas)) ?? deLaSeccion[0] ?? primera
  if (!p) return undefined
  const precio = una ? formatListingPrice(una, discounts) : deLaSeccion.length > 0 ? `desde ${formatPrice(Math.min(...deLaSeccion.map((x) => getListingPrice(x, discounts))))}` : null
  return { slug: p.slug, foto: getPrimaryPhoto(p) ?? '', alt: getPrimaryPhotoAlt(p), precio }
}

/** Foto y precio de hoy de las prendas que nombra un bloque `prendas` o `precios`.
 *  Solo las que se pueden comprar: una agotada o en borrador no aparece. */
function prendasDeNota(blocks: Block[], products: Product[], discounts: Discount[]): Record<string, PrendaDeNota> {
  const slugs = new Set(blocks.flatMap((b) => (b.type === 'prendas' ? b.items.map((x) => x.slug) : b.type === 'precios' ? b.rows.flatMap((r) => r.slugs) : b.type === 'image' && b.href ? [b.href.replace('/tienda/', '')] : [])))
  return Object.fromEntries(products.filter((p) => slugs.has(p.slug) && p.status === 'active').map((p) => {
    const porTalle = (p.sizes ?? []).filter((s) => s.available !== false).map((s) => getFinalPrice(p, s.size, discounts))
    const min = getListingPrice(p, discounts)
    return [p.slug, { talles: porTalle.length > 1, name: p.name, foto: getPrimaryPhoto(p) ?? '', alt: getPrimaryPhotoAlt(p), precio: formatListingPrice(p, discounts), min, max: Math.max(min, ...porTalle) }]
  }))
}

/** Las notas viven en el repo y las prendas en la base: cuando una prenda pasa a
 *  borrador (o su drop todavía no se abrió), los links del texto que la
 *  nombraban daban 404. 26/10/2026: set-brisa en 2 notas, de las que más
 *  rinden en verano. El texto queda igual y solo se va el link; la foto deja de
 *  ser clic y el botón de compra lleva a la tienda. Vuelve sola cuando la prenda
 *  se publica de nuevo. */
function withoutDeadProductLinks(blocks: Block[], alive: Set<string>): Block[] {
  const dead = (href: string) => {
    const m = /^\/tienda\/([^/?#]+)/.exec(href)
    return !!m && !alive.has(m[1])
  }
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') {
      return v.replace(/\[([^\]]+)\]\((\/tienda\/[^)]+)\)/g, (all, label: string, href: string) => (dead(href) ? label : all))
    }
    if (Array.isArray(v)) return v.map(walk)
    if (v && typeof v === 'object') {
      const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) as Record<string, unknown>
      if (typeof o.href === 'string' && dead(o.href)) {
        if (o.type === 'image') delete o.href
        else o.href = '/tienda'
      }
      return o
    }
    return v
  }
  return blocks.map((b) => walk(b) as Block)
}

/** Productos recomendados: los declarados en el artículo (respetando el orden)
 *  y, si no alcanzan, se completa con activos de la categoría relacionada. */
function pickProducts(article: Article, active: Product[]) {
  const picked = (article.relatedProductSlugs ?? [])
    .map((slug) => active.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => !!p)

  const fill = active.filter(
    (p) => p.category?.slug === article.relatedCategorySlug && !picked.includes(p)
  )
  return [...picked, ...fill].slice(0, 6)
}

function articleJsonLd(article: Article) {
  const url = `${SITE_URL}/blog/${article.slug}`
  const faqBlocks = article.body.filter(
    (b): b is Extract<typeof b, { type: 'faq' }> => b.type === 'faq'
  )
  const faqItems = faqBlocks.flatMap((b) => b.items)

  const graph: object[] = [
    {
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline: article.metaTitle ?? article.title,
      description: article.description,
      inLanguage: 'es-UY',
      datePublished: article.publishedAt,
      dateModified: article.updatedAt ?? article.publishedAt,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      // Autoría a nivel marca: no hay una firma personal en el sitio para las
      // notas, y declarar un autor persona que no existe sería inventar.
      author: { '@type': 'Organization', name: 'Dahila Crochet', url: SITE_URL },
      publisher: {
        '@type': 'Organization',
        name: 'Dahila Crochet',
        url: SITE_URL,
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/isotype-color.png`, width: 512, height: 512 },
      },
      ...(article.hero
        ? { image: { '@type': 'ImageObject', url: botImageUrl(SITE_URL, article.hero.src) } }
        : {}),
      isPartOf: { '@type': 'Blog', name: 'Notas de Dahila Crochet', url: `${SITE_URL}/blog` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Notas', item: `${SITE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: article.title, item: url },
      ],
    },
  ]

  if (faqItems.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: faqItems.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          // El texto va sin las marcas de enlace: el schema describe la
          // respuesta, no el marcado.
          text: f.a.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, ''),
        },
      })),
    })
  }

  return { '@context': 'https://schema.org', '@graph': graph }
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre']
  return `${d} de ${MONTHS[m - 1]} de ${y}`
}
