import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { fotoLocal } from '@/lib/media'
import { dahila } from '@/components/ui/tokens'
import { FIBERS, FIBER_INFO, GROSORES, cartelDe, getYarns, grosorDe, temporadaDe, type Fiber, type Yarn, type YarnColor } from '@/lib/lanas'
import { getCatalog } from '@/lib/catalog'
import { LANA_DESTACADA_KEY, destacadaDe } from '@/lib/lana-destacada'
import { OG_BASE } from '@/lib/og'
import { LanasParaEmpezar } from '@/components/LanasParaEmpezar'
import { LANAS_ARRANQUE_KEY } from '@/lib/vidriera'
import { SITE_URL } from '@/lib/env'
import { jsonLdScript } from '@/lib/json-ld'
import CatalogoLanas, { type GrupoLanas } from './CatalogoLanas'
import { normalizar, slugGrosor, slugTemporada } from './filtros'
import s from './lanas.module.css'

// Las lanas con las que se puede encargar (database/lanas-2026-12.sql y
// lanas-pilares-2026-12.sql). Antes Anush mandaba estas fotos por mensaje a
// cada clienta; acá quedan todas, separadas por tipo, con sus colores y para
// qué sirve cada una explicado simple. El monto que suma cada lana depende de
// la prenda, así que se ve en el armador de /encargo.
//
// Las fotos de las tiendas pilares (Balitex, Lanería Simpson) están en
// public/lanas ya achicadas a webp: se sirven tal cual desde el CDN de
// Netlify (unoptimized), sin optimizador de imágenes ni egress de Supabase.

export const revalidate = 3600

// Dentro de los ~155 caracteres que muestra Google: con 167 se cortaba justo
// en la llamada a encargar.
const DESCRIPCION = 'Las lanas con las que teje Anush a mano: algodón, lana, mezclas y más, con sus colores y para qué sirve cada una. Elegí la tuya y encargá tu prenda.'

export const metadata: Metadata = {
  title: 'Lanas y colores para encargar tu prenda',
  description: DESCRIPCION,
  alternates: { canonical: '/lanas' },
  openGraph: { ...OG_BASE, title: 'Lanas y colores para encargar tu prenda', description: DESCRIPCION, url: '/lanas' },
}

/** Texto corto para el JSON-LD: la descripción propia de la lana o, si no
 *  tiene, la de su tipo. Sin lanería ni precios (son datos de terceros). */
function resumenLana(y: Yarn): string {
  const texto = (y.about || FIBER_INFO[y.fiber].corto).replace(/\s+/g, ' ').trim()
  return texto.length > 200 ? `${texto.slice(0, 197).replace(/\s+\S*$/, '')}…` : texto
}

/**
 * CollectionPage + ItemList de las lanas (nombre, tipo y para qué sirve) con
 * su miga de pan. Sin `url` por lana a propósito: el ancla de cada tarjeta
 * lleva el id interno, que incluye el nombre de la lanería. Sin Product: las
 * lanas no se venden sueltas, y un Product sin offers es inválido para Google.
 */
function lanasJsonLd(yarns: Yarn[]) {
  const url = `${SITE_URL}/lanas`
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#pagina`,
    name: 'Lanas y colores para encargar tu prenda',
    description: DESCRIPCION,
    url,
    inLanguage: 'es-UY',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    publisher: { '@id': `${SITE_URL}/#organization` },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Encargos a medida', item: `${SITE_URL}/encargo` },
        { '@type': 'ListItem', position: 3, name: 'Lanas', item: url },
      ],
    },
    mainEntity: {
      '@type': 'ItemList',
      name: 'Lanas para encargar',
      numberOfItems: yarns.length,
      itemListElement: yarns.map((y, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: y.name,
        description: `${FIBER_INFO[y.fiber].label}. ${resumenLana(y)}`,
      })),
    },
  }
}

const h2: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 26, color: dahila.ink900, margin: '0 0 6px', scrollMarginTop: 96,
}
const celda: React.CSSProperties = { padding: '10px 10px 10px 0', borderBottom: `1px solid ${dahila.border}`, color: dahila.ink700 }
const PRIMEROS = 12

export default async function LanasPage() {
  const [yarns, { settings }] = await Promise.all([getYarns({ strict: true }), getCatalog()])
  if (yarns.length === 0) notFound()

  const destacada = destacadaDe(settings[LANA_DESTACADA_KEY], yarns)

  const porFibra = FIBERS
    .map((f) => ({ fiber: f, lista: yarns.filter((y) => y.fiber === f) }))
    .filter((g) => g.lista.length > 0)

  // Las tarjetas se renderizan acá, en el HTML y FUERA del componente de
  // cliente: si viajaban como prop (ReactNode) a CatalogoLanas, el catálogo
  // salía dos veces (HTML + payload RSC) y la página pasaba los 5 MB. El
  // cliente recibe solo los datos para filtrar y oculta/muestra por id.
  const grupos: GrupoLanas[] = porFibra.map(({ fiber, lista }) => ({
    fiber,
    label: FIBER_INFO[fiber].label,
    items: lista.map((y) => {
      const grosor = grosorDe(y.specs)
      const temporada = temporadaDe(y.specs)
      return {
        id: y.id,
        nombre: y.name,
        grosor: grosor ? slugGrosor(grosor.label) : null,
        temporada: temporada ? slugTemporada(temporada) : null,
        // Los colores sin foto también se buscan (la lana aparece), aunque no tengan círculo.
        texto: normalizar([y.name, y.brand, y.specs, FIBER_INFO[fiber].label, ...(y.otrosColores ?? [])].filter(Boolean).join(' ')),
        colores: y.colors.map((c): [string, string | null] => [c.name, c.code ?? null]),
      }
    }),
  }))

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '40px 20px 72px' }}>
      {/* Arriba de todo: el HTML de esta página es largo y un rastreador que
          corte el final igual se lleva el marcado. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(lanasJsonLd(yarns)) }} />
      <header style={{ maxWidth: 680, marginBottom: 28 }}>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: dahila.ink500, margin: '0 0 10px' }}>Para encargar</p>
        <h1 style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(32px, 5vw, 46px)', lineHeight: 1.05, letterSpacing: '-0.02em', color: dahila.ink900, margin: '0 0 12px' }}>
          Las lanas y sus colores
        </h1>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, lineHeight: 1.7, color: dahila.ink700, margin: 0 }}>
          Casi todas las prendas se pueden tejer con otra lana u otro color. Son {yarns.length} para elegir; si no sabés de lanas, arrancá por estas cuatro.
        </p>
        <Link href="/encargo#armar" style={{
          display: 'inline-flex', alignItems: 'center', marginTop: 18, minHeight: 48, padding: '0 22px', borderRadius: 999,
          background: dahila.ink900, color: '#fff', textDecoration: 'none', fontFamily: dahila.fontSans, fontSize: 13,
          fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase',
        }}>Armar mi encargo</Link>
      </header>

      {/* La que Anush promociona estos días (/admin/lanas): una sola, arriba. */}
      {destacada && (
        <section className={s.destacada} aria-labelledby="lana-destacada">
          {destacada.lana.image_url && (
            <div className={s.destacadaFoto}>
              {/* eslint-disable-next-line @next/next/no-img-element -- ya achicada en public/lanas */}
              <img src={fotoLocal(destacada.lana.image_url)} alt={`Lana ${destacada.lana.name}`} width={340} height={340} decoding="async" />
            </div>
          )}
          <div className={s.destacadaTexto}>
            <p className={s.rotulo}>La que recomiendo estos días</p>
            <h2 id="lana-destacada" className={s.nombre}>{destacada.lana.name}</h2>
            <p className={s.texto}>{destacada.frase || destacada.lana.about || FIBER_INFO[destacada.lana.fiber].corto}</p>
            <div className={s.destacadaLinks}>
              <Link href={`/encargo?lana=${encodeURIComponent(destacada.lana.id)}#armar`} className={s.encargar}>Encargar con esta lana →</Link>
              <a href={`#lana-${destacada.lana.id}`} className={s.encargar}>Ver sus colores</a>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="para-arrancar" style={{ marginBottom: 32 }}>
        <h2 id="para-arrancar" style={{ ...h2, marginBottom: 16 }}>Para arrancar</h2>
        <LanasParaEmpezar yarns={yarns} primero={settings[LANAS_ARRANQUE_KEY]} colores="ancla" />
      </section>

      {/* La guía queda plegada: el HTML la trae entera (Google y las IA la
          leen igual), pero la clienta llega directo a elegir. */}
      <details style={{ marginBottom: 32, border: `1px solid ${dahila.border}`, borderRadius: 14, background: dahila.cream50 }}>
        <summary className={`${s.desplegable} ${s.alFinal}`} style={{ minHeight: 48, padding: '12px 18px', fontFamily: dahila.fontSans, fontSize: 15, lineHeight: 1.4, color: dahila.ink900 }}>
          ¿No sabés cuál elegir? Guía rápida de tipos y grosores
        </summary>
        <div style={{ padding: '4px 18px 20px' }}>
          <section aria-labelledby="guia" style={{ marginBottom: 32 }}>
            <h2 id="guia" style={h2}>Cuál elegir, en una tabla</h2>
            <div style={{ overflowX: 'auto' }}>
              <table className={s.tabla} style={{ width: '100%', borderCollapse: 'collapse', fontFamily: dahila.fontSans, fontSize: 14, lineHeight: 1.45 }}>
                <thead>
                  <tr>{['Tipo', 'Abriga', '¿Pica?', 'Ideal para'].map((t) => (
                    <th key={t} scope="col" style={{ ...celda, fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: dahila.ink500, fontWeight: 500, textAlign: 'left' }}>{t}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {porFibra.map(({ fiber }) => {
                    const i = FIBER_INFO[fiber]
                    return (
                      <tr key={fiber}>
                        <th scope="row" style={{ ...celda, textAlign: 'left', fontWeight: 500, color: dahila.ink900 }}>{i.label}</th>
                        <td style={celda} data-label="Abriga:">{i.abriga}</td>
                        <td style={celda} data-label="¿Pica?">{i.pica}</td>
                        <td style={{ ...celda, paddingRight: 0 }} data-label="Ideal para:">{i.ideal}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="grosor">
            <h2 id="grosor" style={h2}>El grosor, en simple</h2>
            <p style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, color: dahila.ink700, margin: '0 0 12px', maxWidth: 640 }}>
              Además de la fibra, cambia mucho el grosor del hilo. Sale de la aguja recomendada para cada hilado.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 10 }}>
              {GROSORES_GUIA.map(([label, para]) => (
                <li key={label} style={{ border: `1px solid ${dahila.border}`, borderRadius: 12, padding: '12px 14px', background: '#fff' }}>
                  <strong style={{ display: 'block', fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500, color: dahila.ink900, marginBottom: 4 }}>{label}</strong>
                  <span style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, lineHeight: 1.5, color: dahila.ink700 }}>{para}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </details>

      <h2 style={{ ...h2, marginBottom: 16 }}>Todas las lanas</h2>
      <CatalogoLanas grupos={grupos} />

      {/* Delegación: CatalogoLanas escucha los clics de los colores acá. */}
      <div id="catalogo-lanas">
        {porFibra.map(({ fiber, lista }) => (
          <section key={fiber} data-grupo={fiber} aria-labelledby={`f-${fiber}`} className={s.grupo}>
            <h2 id={`f-${fiber}`} className={s.h2}>
              {FIBER_INFO[fiber].label} <span data-cuenta>{lista.length}</span>
            </h2>
            <p className={s.introCorto}>{FIBER_INFO[fiber].corto}</p>
            <p className={s.introIdeal}>Ideal para: {FIBER_INFO[fiber].ideal}</p>
            <div className={s.grilla}>
              {lista.map((y) => (
                <div key={y.id} data-item={y.id} className={s.item}>
                  <div data-coinciden={y.id} />
                  <TarjetaLana yarn={y} fiber={fiber} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div id="catalogo-lanas-fin" />
    </div>
  )
}

// Cada color es un botón: CatalogoLanas escucha el clic en el contenedor (un
// solo manejador para ~2.000 colores) y lee nombre, código y foto del propio
// botón. Marcado mínimo a propósito (sin clases ni data-* repetidos, estilos
// por .colores en el CSS): cada byte acá se multiplica por 2.000 colores y
// sale dos veces (HTML + payload RSC). El <img> es común porque las fotos ya
// están achicadas en public/lanas (320 px).
function Swatch({ c, i }: { c: YarnColor; i: number }) {
  return (
    <li>
      <button type="button" aria-haspopup="dialog" data-sw={i} data-hex={c.hex && !c.image_url ? c.hex : undefined}>
        <span style={c.hex && !c.image_url ? { background: c.hex } : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.image_url && <img src={fotoLocal(c.image_url)} alt="" loading="lazy" />}
        </span>
        <span>
          {`${c.name.replace(/\//g, '/\u200b')} `}
          {c.code ? <span>{c.code}</span> : null}
        </span>
      </button>
    </li>
  )
}

// La guía de grosor sale de la misma lista que grosorDe (lib/lanas.ts): un
// solo texto, el mismo que se ve en cada lana.
const GROSORES_GUIA: [string, string][] = GROSORES.map((x) => [x.g.label, x.g.para])

function TarjetaLana({ yarn, fiber }: { yarn: Yarn; fiber: Fiber }) {
  // Sin la lanería (Mati 13/12: "no aclares de qué local son"); la marca sí.
  const credito = yarn.brand ?? ''
  const otros = yarn.otrosColores ?? []
  const totalColores = yarn.colors.length + otros.length
  const resto = yarn.colors.slice(PRIMEROS)
  const grosor = grosorDe(yarn.specs)
  const temporada = temporadaDe(yarn.specs)
  return (
    <article id={`lana-${yarn.id}`} data-lana-id={yarn.id} data-lana-nombre={yarn.name} className={s.card}>
      {yarn.image_url && (
        <div className={s.foto}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ya achicada en public/lanas (ver Swatch) */}
          <img src={fotoLocal(yarn.image_url)} alt={`Lana ${yarn.name}`} width={340} height={340} loading="lazy" decoding="async" />
        </div>
      )}
      <div className={s.cuerpo}>
        <div>
          {cartelDe(yarn) && <span className={`${s.chipInfo} ${s.favorita}`}>{cartelDe(yarn)}</span>}
          <h3 className={s.nombre}>{yarn.name}</h3>
          {credito && <p className={s.dato}>{credito}</p>}
          {yarn.specs && <p className={s.dato}>{yarn.specs}</p>}
        </div>
        {(grosor || temporada) && (
          <div className={s.chips}>
            {grosor && <span className={s.chipInfo}>Grosor {grosor.label.toLowerCase()}</span>}
            {temporada && <span className={s.chipInfo}>{temporada}</span>}
          </div>
        )}
        <p className={s.texto}>
          {yarn.about || (grosor ? `${FIBER_INFO[fiber].corto} ${grosor.para}` : FIBER_INFO[fiber].corto)}
        </p>
        {totalColores > 0 && (
          <div>
            <p className={s.rotulo}>
              {totalColores} {totalColores === 1 ? 'color' : 'colores'}{yarn.colors.length ? ' · tocá uno para verlo y elegirlo' : ''}
            </p>
            <ul className={s.colores}>{yarn.colors.slice(0, PRIMEROS).map((c, i) => <Swatch key={i} c={c} i={i} />)}</ul>
            {resto.length > 0 && (
              <details className={s.masColores}>
                <summary className={s.desplegable}>
                  <span className={s.siCerrado}>Ver {resto.length} colores más</span>
                  <span className={s.siAbierto}>Ver menos colores</span>
                </summary>
                <ul className={s.colores}>{resto.map((c, i) => <Swatch key={PRIMEROS + i} c={c} i={PRIMEROS + i} />)}</ul>
              </details>
            )}
            {otros.length > 0 && (
              <p className={s.otros}>
                {yarn.colors.length ? 'También en' : 'Colores'}: {otros.join(', ')}. <span>Te los muestro por WhatsApp.</span>
              </p>
            )}
          </div>
        )}
        <Link href={`/encargo?lana=${encodeURIComponent(yarn.id)}#armar`} className={s.encargar}>Encargar con esta lana →</Link>
      </div>
    </article>
  )
}
