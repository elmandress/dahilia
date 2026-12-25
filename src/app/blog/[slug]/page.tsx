import { jsonLdScript } from '@/lib/json-ld'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { getAllArticles, getArticle, getRelatedArticles } from '@/content/blog'
import type { Article, Block } from '@/content/blog/types'
import { nombreDeTema, temaDe } from '@/content/blog/temas'
import { readingMinutes, tableOfContents } from '@/content/blog/toc'
import { ArticleBody, type MeasuredPiece } from '@/components/blog/ArticleBody'
import { LinkMedido } from '@/components/LinkMedido'
import { ProductCard } from '@/components/ProductCard'
import { waLink } from '@/lib/whatsapp'
import { getCatalog } from '@/lib/catalog'
import { Breadcrumb } from '@/components/ui/Primitives'
import { dahila } from '@/components/ui/tokens'
import { BLUR_DATA_URL } from '@/lib/types'
import { SITE_URL } from '@/lib/env'
import { OG_BASE } from '@/lib/og'
import { botImageUrl } from '@/lib/media'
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
  // Horas medidas en el taller (bloque measuredHours): solo prendas activas
  // con knit_hours cargado — el mismo dato que muestra cada ficha.
  const measured: MeasuredPiece[] = article.body.some((b) => b.type === 'measuredHours')
    ? catalog.products
      .filter((p) => p.status === 'active' && Number(p.knit_hours) > 0)
      .map((p) => ({ name: p.name, slug: p.slug, hours: Number(p.knit_hours) }))
      .sort((a, b) => a.hours - b.hours)
    : []

  // Prendas que hoy existen para el público (activas, agotadas o categorías).
  const alive = new Set([...catalog.products.map((p) => p.slug), ...catalog.categories.map((c) => c.slug)])
  const body = withoutDeadProductLinks(article.body, alive)

  const toc = tableOfContents(article.body)
  const related = getRelatedArticles(article)
  const products = await pickProducts(article)
  const duda = waLink(catalog.settings.contact_whatsapp_url?.trim() || 'https://wa.me/59899850073', `Hola! Leí la nota «${article.title}» y tengo una consulta 🧶`)

  return (
    <article className="blog-article" style={{ maxWidth: 1080, margin: '0 auto', padding: '32px 24px 96px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(articleJsonLd(article)) }}
      />

      <Breadcrumb items={[
        { label: 'Inicio', href: '/' },
        { label: 'Notas', href: '/blog' },
        { label: article.title },
      ]} />

      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        <header style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 30 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
            fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.14em',
            textTransform: 'uppercase', color: dahila.ink500,
          }}>
            <Link href={`/blog#${temaDe(article)}`} className="nota-tema">{nombreDeTema(article)}</Link>
            <span aria-hidden>·</span>
            <span>{readingMinutes(article)} min de lectura</span>
          </div>

          <h1 style={{
            fontFamily: dahila.fontDisplay, fontWeight: 300,
            fontSize: 'clamp(30px, 5vw, 46px)', lineHeight: 1.08,
            letterSpacing: '-0.02em', color: dahila.ink900, margin: 0,
          }}>
            {article.title}
          </h1>

          <p style={{
            fontFamily: dahila.fontSans, fontSize: 17, fontWeight: 300, lineHeight: 1.7,
            color: dahila.ink700, margin: 0,
          }}>
            {article.excerpt}
          </p>

          <div style={{
            fontFamily: dahila.fontSans, fontSize: 12.5, fontWeight: 300, color: dahila.ink500,
            paddingTop: 6,
          }}>
            Escrito por el taller de Dahila Crochet ·{' '}
            <time dateTime={article.updatedAt ?? article.publishedAt}>
              {formatDate(article.updatedAt ?? article.publishedAt)}
            </time>
          </div>
        </header>

        {article.hero && (
          <div style={{
            position: 'relative', width: '100%', aspectRatio: '16 / 10',
            borderRadius: 18, overflow: 'hidden', background: dahila.cream50,
            marginBottom: 36,
          }}>
            <Image
              src={article.hero.src}
              alt={article.hero.alt}
              fill
              quality={90}
              fetchPriority="high"
              loading="eager"
              sizes="(max-width: 780px) 100vw, 720px"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              style={{ objectFit: 'cover', objectPosition: article.hero.position }}
            />
          </div>
        )}

        {toc.length > 0 && (
          <nav aria-label="Contenido de la nota" style={{
            background: dahila.cream50, border: `1px solid ${dahila.border}`,
            borderRadius: 16, padding: '20px 24px', marginBottom: 36,
          }}>
            <div style={{
              fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 500,
              letterSpacing: '0.16em', textTransform: 'uppercase',
              color: dahila.ink500, marginBottom: 12,
            }}>
              En esta nota
            </div>
            <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {toc.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} style={{
                    fontFamily: dahila.fontSans, fontSize: 14.5, fontWeight: 300,
                    lineHeight: 1.5, color: dahila.ink700, textDecoration: 'none',
                  }}>
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <ArticleBody blocks={body} measured={measured} />

        {/* En el celular el botón verde de WhatsApp tapaba el texto de la nota: acá va al final, en su lugar. */}
        {duda && (
          <p className="nota-duda">¿Te quedó una duda? <LinkMedido href={duda} target="_blank" rel="noopener noreferrer" evento="whatsapp_click" props={{ source: 'nota', nota: article.slug }}>Escribime por WhatsApp</LinkMedido></p>
        )}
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
              fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 22,
              letterSpacing: '0.06em', textTransform: 'uppercase',
              color: dahila.ink900, margin: 0,
            }}>
              Del taller a tu placard
            </h2>
            <Link href={article.relatedCategorySlug ? `/tienda/${article.relatedCategorySlug}` : '/tienda'} style={{
              fontFamily: dahila.fontSans, fontSize: 12.5, letterSpacing: '0.06em',
              color: dahila.ink700, textDecoration: 'none',
            }}>
              Ver la tienda →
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
            fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 22,
            letterSpacing: '0.06em', textTransform: 'uppercase',
            color: dahila.ink900, margin: '0 0 26px',
          }}>
            Seguir leyendo
          </h2>
          <div className="blog-grid" style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 28,
          }}>
            {related.map((r) => (
              <Link key={r.slug} href={`/blog/${r.slug}`} style={{
                display: 'flex', flexDirection: 'column', gap: 8,
                textDecoration: 'none', color: 'inherit', minWidth: 0,
              }}>
                <span style={{
                  fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.14em',
                  textTransform: 'uppercase', color: dahila.wine600,
                }}>
                  {nombreDeTema(r)}
                </span>
                <span style={{
                  fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 19,
                  lineHeight: 1.25, color: dahila.ink900,
                }}>
                  {r.title}
                </span>
                <span style={{
                  fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300,
                  lineHeight: 1.6, color: dahila.ink700,
                }}>
                  {r.excerpt}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  )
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
async function pickProducts(article: Article) {
  const { products } = await getCatalog()
  const active = products.filter((p) => p.status === 'active')

  const picked = (article.relatedProductSlugs ?? [])
    .map((slug) => active.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => !!p)

  if (picked.length >= 4) return picked.slice(0, 4)

  const fill = active.filter(
    (p) => p.category?.slug === article.relatedCategorySlug && !picked.includes(p)
  )
  return [...picked, ...fill].slice(0, 4)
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
