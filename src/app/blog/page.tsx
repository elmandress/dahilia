import { jsonLdScript } from '@/lib/json-ld'
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { getAllArticles } from '@/content/blog'
import type { Article } from '@/content/blog/types'
import { TEMAS, temaDe } from '@/content/blog/temas'
import { readingMinutes } from '@/content/blog/toc'
import { SITE_URL } from '@/lib/env'
import { OG_BASE } from '@/lib/og'
import { BLUR_DATA_URL } from '@/lib/types'
import { getCatalog } from '@/lib/catalog'
import { withHeroOverride } from '@/content/blog/hero'

// El texto vive en el repo (src/content/blog); de la base sale solo la foto de
// portada que se cambie desde /admin/blog, y viene del catálogo ya cacheado.
// El admin revalida al guardar: la hora es solo la red de seguridad.
export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Notas sobre crochet, cuidado de prendas y tejido a mano',
  description:
    'Guías sobre cuidado de prendas tejidas, cómo comprar crochet en Uruguay, regalos tejidos a mano y encargos a medida. Escritas por quien teje.',
  // El RSS (feed.xml/route.ts), para lectores de feeds y para que Google lo encuentre.
  alternates: {
    canonical: '/blog',
    types: { 'application/rss+xml': [{ url: '/blog/feed.xml', title: 'Notas de Dahila Crochet' }] },
  },
  openGraph: {
    ...OG_BASE,
    title: 'Notas — Dahila Crochet',
    description:
      'Guías sobre cuidado de prendas tejidas, cómo comprar crochet en Uruguay y encargos a medida.',
    url: `${SITE_URL}/blog`,
  },
}

export default async function BlogIndexPage() {
  const { settings } = await getCatalog()
  const withHero = (a: Article) => withHeroOverride(a, settings)
  const articles = getAllArticles().map(withHero)
  // La destacada no se repite en su tema.
  const lead = articles[0]

  // Blog + ItemList: le dice a Google que esto es un blog y cuáles son sus
  // notas, sin repetir el Article schema que ya publica cada nota.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Notas de Dahila Crochet',
    description:
      'Guías sobre cuidado de prendas tejidas a mano, cómo comprar crochet en Uruguay y encargos a medida.',
    url: `${SITE_URL}/blog`,
    inLanguage: 'es-UY',
    publisher: { '@type': 'Organization', name: 'Dahila Crochet', url: SITE_URL },
    blogPost: articles.map((a) => ({
      '@type': 'BlogPosting',
      headline: a.title,
      url: `${SITE_URL}/blog/${a.slug}`,
      datePublished: a.publishedAt,
      ...(a.updatedAt ? { dateModified: a.updatedAt } : {}),
    })),
  }

  const temas = TEMAS.map((t) => ({ ...t, notas: articles.filter((a) => temaDe(a) === t.id) })).filter((t) => t.notas.length > 0)

  return (
    <div className="blog-page blog-article" style={{ maxWidth: 1080, margin: '0 auto', padding: '48px 24px 96px' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />

      <header className="notas-cab">
        <h1>Notas</h1>
        <p>Lo que más me preguntan, contestado con calma.</p>
        {/* Los temas a la vista: son enlaces a la misma página, andan sin JavaScript. */}
        <nav aria-label="Temas">
          <ul>{temas.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.nombre}<span aria-label={`${t.notas.length} notas`}>{t.notas.length}</span></a></li>)}</ul>
        </nav>
      </header>

      {/* La destacada: la primera del registro (criterio editorial, no fecha). */}
      {lead && (
        <Link href={`/blog/${lead.slug}`} className="notas-primera">
          {lead.hero && <span className="notas-primera-foto"><Foto a={lead} sizes="(max-width: 720px) 100vw, 620px" /></span>}
          <span className="notas-primera-texto"><strong>{lead.title}</strong><span>{lead.excerpt}</span><em>Leer la nota</em></span>
        </Link>
      )}

      {/* Por tema: tres con foto y el resto en una lista corta. Las 44 con foto y
          resumen eran más de cuarenta pantallas en el celular (25/12/2026). */}
      {temas.map((t) => {
        const suyas = t.notas.filter((a) => a !== lead), conFoto = [...suyas.filter((a) => a.hero), ...suyas.filter((a) => !a.hero)].slice(0, 3)
        const resto = suyas.filter((a) => !conFoto.includes(a))
        return (
          <section key={t.id} id={t.id} className="notas-tema" aria-labelledby={`${t.id}-t`}>
            <div className="notas-tema-cab"><h2 id={`${t.id}-t`}>{t.nombre}</h2><p>{t.bajada}</p></div>
            <ul className="notas-tres">
              {conFoto.map((a) => (
                <li key={a.slug}><Link href={`/blog/${a.slug}`}>
                  <span className="notas-foto">{a.hero && <Foto a={a} sizes="(max-width: 720px) 104px, 340px" />}</span>
                  <span className="notas-titulo">{a.title}<small>{readingMinutes(a)} min</small></span>
                </Link></li>
              ))}
            </ul>
            {resto.length > 0 && (
              <details className="notas-mas desplegable">
                <summary><span className="si-cerrado">{resto.length === 1 ? 'Ver una más' : `Ver las otras ${resto.length}`}</span><span className="si-abierto">Ver menos</span></summary>
                <ul>{resto.map((a) => <li key={a.slug}><Link href={`/blog/${a.slug}`}>{a.title}</Link></li>)}</ul>
              </details>
            )}
          </section>
        )
      })}
    </div>
  )
}

function Foto({ a, sizes }: { a: Article; sizes: string }) {
  return <Image src={a.hero!.src} alt={a.hero!.alt} fill quality={82} sizes={sizes} placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover', objectPosition: a.hero!.position }} />
}
