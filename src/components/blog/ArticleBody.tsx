import { Fragment } from 'react'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import type { Block } from '@/content/blog/types'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import { dahila } from '@/components/ui/tokens'
import { BLUR_DATA_URL, formatPrice } from '@/lib/types'
import { RichText } from './RichText'
import { headingId } from '@/content/blog/toc'

/**
 * Renderiza los bloques de un artículo con los tokens de Dahila. Un solo lugar
 * decide la tipografía del blog: si mañana cambia el ritmo de lectura, cambia
 * acá y no en cada nota.
 *
 * Server Component puro (sin estado, sin efectos): el artículo entero llega al
 * navegador como HTML, sin JS de hidratación propio. Es lo que hace que una
 * nota larga siga siendo liviana en un celular de gama media.
 */
/** Prenda con horas de tejido cargadas (para el bloque measuredHours). */
export type MeasuredPiece = { name: string; slug: string; hours: number; precio: string }
/** Lo que una nota muestra de una prenda, leído del catálogo (bloques prendas y precios). */
export type PrendaDeNota = { name: string; foto: string; alt: string; precio: string; min: number; max: number; /** Se elige talle. */ talles: boolean }
/** Lo que se ve al lado de un botón (page.tsx). */
export type FotoDeBoton = { slug: string; foto: string; alt: string; precio: string | null }

/** `fotos`: las lanas, antes de la tercera parte. Las prendas ya vienen como bloques
 *  (lib/nota-prendas). */
export function ArticleBody({ blocks, measured = [], prendas = {}, ctas = {}, fotos }: { blocks: Block[]; measured?: MeasuredPiece[]; prendas?: Record<string, PrendaDeNota>; ctas?: Record<string, FotoDeBoton | undefined>; fotos?: React.ReactNode }) {
  const titulos = blocks.flatMap((b, i) => (b.type === 'h2' ? [i] : [])), corte = titulos[2] ?? -1
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {blocks.map((block, i) => (
        <Fragment key={i}>
          {i === corte && fotos}
          <BlockView block={block} measured={measured} prendas={prendas} ctas={ctas} />
        </Fragment>
      ))}
    </div>
  )
}

function BlockView({ block, measured, prendas, ctas }: { block: Block; measured: MeasuredPiece[]; prendas: Record<string, PrendaDeNota>; ctas: Record<string, FotoDeBoton | undefined> }) {
  switch (block.type) {
    case 'prendas': {
      const hay = block.items.filter((x) => prendas[x.slug])
      if (hay.length === 0) return null
      return (
        <ul className={hay.length === 1 ? 'nota-prendas nota-prendas--una' : 'nota-prendas'}>
          {hay.map(({ slug, text }) => {
            const p = prendas[slug]
            return (
              <li key={slug}>
                <Link href={`/tienda/${slug}`} className="nota-prenda-foto" tabIndex={-1} aria-hidden>
                  <ImagenConRespaldo slug={slug} src={p.foto} alt={p.alt} fill quality={82} sizes="(max-width: 780px) 50vw, 350px" style={{ objectFit: 'cover' }} />
                </Link>
                <Link href={`/tienda/${slug}`} className="nota-prenda-nombre">{p.name}</Link>
                <span className="nota-prenda-precio">{p.precio}</span>
                {text && <p><RichText text={text} /></p>}
                <Link href={`/tienda/${slug}`} className="nota-prenda-ver" aria-label={`${p.talles ? 'Elegir talle de' : 'Ver'} ${p.name}`}>{p.talles ? 'Elegir talle' : 'Ver'}</Link>
              </li>
            )
          })}
        </ul>
      )
    }

    case 'precios': {
      const filas = block.rows.flatMap((r) => {
        const ps = r.slugs.flatMap((s) => (prendas[s] ? [prendas[s]] : []))
        return ps.length ? [{ ...r, min: Math.min(...ps.map((p) => p.min)), max: Math.max(...ps.map((p) => p.max)) }] : []
      })
      if (filas.length === 0) return null
      return (
        <figure style={{ margin: '8px 0 32px' }}>
          <figcaption style={{ marginBottom: 6 }}>
            <span style={{ display: 'block', fontFamily: dahila.fontSans, fontWeight: 500, fontSize: 17, color: dahila.ink900, lineHeight: 1.4 }}>{block.title}</span>
            {block.text && <span style={{ ...bodyText, margin: 0, fontSize: 16 }}><RichText text={block.text} /></span>}
          </figcaption>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: dahila.fontSans, fontSize: 16, lineHeight: 1.4 }}>
            <thead>
              <tr>
                <th scope="col" style={precioTh}>Qué</th>
                <th scope="col" style={{ ...precioTh, textAlign: 'right' }}>Hoy sale</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.label}>
                  <th scope="row" style={{ ...precioTd, textAlign: 'left', fontWeight: 400 }}>
                    <Link href={f.href} style={{ color: dahila.ink900, textDecoration: 'underline', textDecorationColor: dahila.wine600, textUnderlineOffset: 4 }}>{f.label}</Link>
                  </th>
                  <td style={{ ...precioTd, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {f.min === f.max ? formatPrice(f.min) : `${formatPrice(f.min)} a ${f.max.toLocaleString('es-UY')}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      )
    }

    case 'measuredHours':
      if (measured.length === 0) return null
      return (
        <figure style={{ ...ctaStyle, flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
          <figcaption style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 22, color: dahila.ink900, lineHeight: 1.2 }}>
              {block.title}
            </span>
            {block.text && (
              <span style={{ ...bodyText, margin: 0, fontSize: 16 }}><RichText text={block.text} /></span>
            )}
          </figcaption>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: dahila.fontSans, fontSize: 15 }}>
            <thead>
              <tr>
                <th scope="col" style={measuredTh}>Prenda</th>
                <th scope="col" style={{ ...measuredTh, textAlign: 'right' }}>Horas</th>
                <th scope="col" style={{ ...measuredTh, textAlign: 'right' }}>Hoy sale</th>
              </tr>
            </thead>
            <tbody>
              {measured.map((m) => (
                <tr key={m.slug}>
                  <td style={measuredTd}>
                    <Link href={`/tienda/${m.slug}`} style={{ color: dahila.wine600, textDecoration: 'underline', textUnderlineOffset: 3 }}>{m.name}</Link>
                  </td>
                  <td style={{ ...measuredTd, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {m.hours.toLocaleString('es-UY')} h
                  </td>
                  <td style={{ ...measuredTd, textAlign: 'right', fontVariantNumeric: 'tabular-nums', paddingLeft: 12 }}>{m.precio}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      )

    case 'p':
      return <p style={bodyText}><RichText text={block.text} /></p>

    case 'h2':
      // El h2 abre sección con el aire de arriba y la letra grande (27/12/2026: la
      // rayita bordó de antes, repetida en cada título, distraía de la lectura).
      return <h2 id={headingId(block.text)} style={h2Style}>{block.text}</h2>

    case 'h3':
      return <h3 style={h3Style}>{block.text}</h3>

    case 'ul':
      return (
        <ul style={listStyle}>
          {block.items.map((item, i) => (
            <li key={i} style={listItem}>
              <span aria-hidden style={bullet} />
              <span><RichText text={item} /></span>
            </li>
          ))}
        </ul>
      )

    case 'ol':
      return (
        <ol style={{ ...listStyle, counterReset: 'dahila-ol' }}>
          {block.items.map((item, i) => (
            <li key={i} style={listItem}>
              <span aria-hidden style={numberMark}>{i + 1}</span>
              <span><RichText text={item} /></span>
            </li>
          ))}
        </ol>
      )

    case 'callout':
      return (
        <aside style={calloutStyle}>
          {block.title && (
            <div style={{
              fontFamily: dahila.fontDisplay, fontSize: 23, fontWeight: 300, lineHeight: 1.2,
              color: dahila.ink900, marginBottom: 8,
            }}>
              {block.title}
            </div>
          )}
          <p style={{ ...bodyText, margin: 0, fontSize: 16 }}>
            <RichText text={block.text} />
          </p>
        </aside>
      )

    case 'quote':
      return (
        <blockquote style={quoteStyle}>{block.text}</blockquote>
      )

    case 'steps':
      return (
        <ol style={{ ...stepsWrap }}>
          {block.items.map((step, i) => (
            <li key={i} style={stepItem}>
              <span aria-hidden style={stepNumber}>{i + 1}</span>
              <div>
                <div style={{
                  fontFamily: dahila.fontDisplay, fontWeight: 400, fontSize: 18,
                  color: dahila.ink900, lineHeight: 1.25, marginBottom: 4,
                }}>
                  {step.title}
                </div>
                <p style={{ ...bodyText, margin: 0, fontSize: 16 }}>
                  <RichText text={step.text} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      )

    case 'table':
      return (
        <figure style={{ margin: '8px 0 30px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: dahila.fontSans, fontSize: 15, lineHeight: 1.45, hyphens: 'auto' }} lang="es">
              <thead>
                <tr>
                  {block.head.map((h, i) => (
                    <th key={i} scope="col" style={{ ...measuredTh, padding: '8px 10px 8px 0', hyphens: 'manual' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => c === 0 ? (
                      <th key={c} scope="row" style={{ ...measuredTd, padding: '10px 10px 10px 0', textAlign: 'left', fontWeight: 500, color: dahila.ink900, verticalAlign: 'top', hyphens: 'manual' }}>
                        <RichText text={cell} />
                      </th>
                    ) : (
                      <td key={c} style={{ ...measuredTd, padding: '10px 10px 10px 0', verticalAlign: 'top' }}>
                        <RichText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <figcaption style={{ ...captionStyle, textAlign: 'left' }}><RichText text={block.caption} /></figcaption>}
        </figure>
      )

    case 'note':
      return (
        <p style={noteStyle}><RichText text={block.text} /></p>
      )

    case 'shopCta': {
      const c = ctas[block.href]
      return (
        <div className="nota-cta">
          {c && <Link href={block.href} className="nota-cta-foto" tabIndex={-1} aria-hidden><ImagenConRespaldo slug={c.slug} src={c.foto} alt="" fill quality={82} sizes="(max-width: 780px) 116px, 220px" style={{ objectFit: 'cover' }} /></Link>}
          <div>
            <p className="nota-cta-titulo">{block.title}</p>
            <p><RichText text={block.text} /></p>
            <p className="nota-compra"><Link href={block.href}>{block.label}</Link>{c?.precio && <span>{c.precio}</span>}</p>
          </div>
        </div>
      )
    }

    case 'image': {
      const p = block.href ? prendas[block.href.replace('/tienda/', '')] : undefined
      // Fotos reales de las prendas en el cuerpo de la nota (13/09/2026: las
      // 21 notas se repartían 5 fotos). Son verticales: a todo el ancho de la
      // columna ocupaban una pantalla entera. Van a lo sumo a 460 px de ancho
      // y a unos 560 de alto (el ancho sale de la proporción de cada foto).
      const img = (
        <Image
          src={block.src}
          alt={block.alt}
          width={block.width}
          height={block.height}
          quality={82}
          sizes="(max-width: 520px) 100vw, 460px"
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 14 }}
        />
      )
      return (
        <figure style={{ ...figureStyle, maxWidth: Math.min(460, Math.round((560 * block.width) / block.height)) }}>
          {block.href ? <Link href={block.href} style={{ display: 'block' }}>{img}</Link> : img}
          {p && <Link href={block.href ?? ''} className="nota-foto-precio">{block.caption?.includes(block.href ?? '-') ? <span className="nota-foto-ver">{p.talles ? 'Elegir talle' : 'Ver'}</span> : <strong>{p.name}</strong>}<span>{p.precio}</span></Link>}
          {block.caption && (
            <figcaption style={captionStyle}>
              <RichText text={block.caption} />
            </figcaption>
          )}
        </figure>
      )
    }

    case 'faq':
      return (
        // Plegadas como en el resto de la web (27/12/2026); la primera, abierta, para
        // que se vea que se despliegan. El texto entero va igual en el HTML.
        <div className="nota-preguntas">
          {block.items.map((item, i) => (
            <details key={i} className="desplegable" open={i === 0}>
              <summary><h3>{item.q}</h3></summary>
              <p><RichText text={item.a} /></p>
            </details>
          ))}
        </div>
      )
  }
}

// ── Estilos ─────────────────────────────────────────────────────────────
// Ritmo de lectura: cuerpo 17px / 1.7 en peso normal y casi negro. En peso 300 y
// gris costaba leerlo en el celular al sol (27/12/2026).

const bodyText: React.CSSProperties = {
  fontFamily: dahila.fontSans, fontSize: 17, fontWeight: 400,
  lineHeight: 1.7, color: dahila.ink900, margin: '0 0 20px',
  textWrap: 'pretty',
}

const h2Style: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 300,
  fontSize: 'clamp(28px, 3.4vw, 34px)', lineHeight: 1.15,
  letterSpacing: '-0.01em', color: dahila.ink900,
  margin: '44px 0 14px', scrollMarginTop: 90, textWrap: 'balance',
}

const h3Style: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 400, fontSize: 19,
  lineHeight: 1.3, color: dahila.ink900, margin: '30px 0 8px',
}

const listStyle: React.CSSProperties = {
  listStyle: 'none', padding: 0, margin: '0 0 20px',
  display: 'flex', flexDirection: 'column', gap: 10,
}

const listItem: React.CSSProperties = {
  display: 'flex', gap: 12, alignItems: 'baseline',
  fontFamily: dahila.fontSans, fontSize: 17, fontWeight: 400,
  lineHeight: 1.65, color: dahila.ink900,
}

const bullet: React.CSSProperties = {
  width: 5, height: 5, borderRadius: 999, background: dahila.wine600,
  flexShrink: 0, transform: 'translateY(-3px)',
}

const numberMark: React.CSSProperties = {
  fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 500,
  color: dahila.wine600, flexShrink: 0, minWidth: 14,
}

const calloutStyle: React.CSSProperties = {
  background: dahila.cream100, borderRadius: 16,
  padding: '22px 24px', margin: '8px 0 28px',
}

const quoteStyle: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 300, fontStyle: 'italic',
  fontSize: 'clamp(20px, 2.6vw, 24px)', lineHeight: 1.45,
  color: dahila.ink900, margin: '20px 0 30px', padding: '4px 0 4px 22px',
  borderLeft: `2px solid ${dahila.wine600}`,
}

const stepsWrap: React.CSSProperties = {
  listStyle: 'none', padding: 0, margin: '4px 0 28px',
  display: 'flex', flexDirection: 'column', gap: 20,
}

const stepItem: React.CSSProperties = {
  display: 'flex', gap: 16, alignItems: 'flex-start',
}

const stepNumber: React.CSSProperties = {
  flexShrink: 0, width: 44,
  fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 40, lineHeight: 0.95,
  color: dahila.wine600,
}

// Antes usaba `borderTop` de ancho completo: una línea horizontal en medio
// del texto se lee como "acá termina la sección", que es justo lo que NO es.
// Con la barra a la izquierda queda claro que es una aclaración al margen.
const measuredTh: React.CSSProperties = {
  textAlign: 'left', padding: '8px 0', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase',
  fontWeight: 500, color: dahila.ink500, borderBottom: `1px solid ${dahila.borderStrong}`,
}
const measuredTd: React.CSSProperties = {
  padding: '10px 0', color: dahila.ink700, borderBottom: `1px solid ${dahila.border}`,
}

const precioTh: React.CSSProperties = { ...measuredTh, fontSize: 15, letterSpacing: 0, textTransform: 'none', color: dahila.ink700 }
const precioTd: React.CSSProperties = { padding: '13px 0', color: dahila.ink900, borderBottom: `1px solid ${dahila.border}` }

const noteStyle: React.CSSProperties = {
  fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 400,
  lineHeight: 1.6, color: dahila.ink700,
  margin: '4px 0 28px', padding: '2px 0 2px 16px',
  borderLeft: `2px solid ${dahila.border}`,
}

// Una línea entre preguntas y nada más: como tarjetas eran tres cajas seguidas
// después de la caja de la tienda (27/12/2026).
const figureStyle: React.CSSProperties = {
  margin: '8px auto 32px', width: '100%', maxWidth: 460,
}

const captionStyle: React.CSSProperties = {
  fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 400,
  lineHeight: 1.5, color: dahila.ink700, margin: '10px 2px 0',
  textAlign: 'center',
}

const ctaStyle: React.CSSProperties = {
  background: dahila.cream50,
  border: `1px solid ${dahila.border}`,
  borderRadius: 16,
  padding: '24px 26px',
  margin: '12px 0 30px',
  display: 'flex', flexDirection: 'column', gap: 16,
  alignItems: 'flex-start',
}
