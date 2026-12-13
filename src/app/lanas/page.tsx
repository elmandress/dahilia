import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Image from '@/components/ui/Foto'
import { dahila } from '@/components/ui/tokens'
import { BLUR_DATA_URL } from '@/lib/types'
import { FIBERS, FIBER_INFO, GROSORES, getYarns, grosorDe, temporadaDe, type Fiber, type Yarn, type YarnColor } from '@/lib/lanas'
import { OG_BASE } from '@/lib/og'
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

export const metadata: Metadata = {
  title: 'Lanas y colores para encargar tu prenda',
  description: 'Las lanas con las que teje Anush a mano en Montevideo: algodón, lana, mezclas y más, con todos sus colores y para qué sirve cada una. Elegí la tuya y encargá a medida.',
  alternates: { canonical: '/lanas' },
  openGraph: { ...OG_BASE, title: 'Lanas y colores para encargar tu prenda', url: '/lanas' },
}

const h2: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 26, color: dahila.ink900, margin: '0 0 6px', scrollMarginTop: 96,
}
const celda: React.CSSProperties = { padding: '10px 10px 10px 0', borderBottom: `1px solid ${dahila.border}`, color: dahila.ink700 }
const PRIMEROS = 12
const local = (u: string) => u.startsWith('/lanas/')

export default async function LanasPage() {
  const yarns = await getYarns({ strict: true })
  if (yarns.length === 0) notFound()

  const porFibra = FIBERS
    .map((f) => ({ fiber: f, lista: yarns.filter((y) => y.fiber === f) }))
    .filter((g) => g.lista.length > 0)
  const tiendas = [...new Set(yarns.map((y) => y.store_name).filter(Boolean))] as string[]

  // Las tarjetas se renderizan acá (llegan en el HTML); CatalogoLanas solo
  // decide cuáles se ven según los filtros.
  const grupos: GrupoLanas[] = porFibra.map(({ fiber, lista }) => ({
    fiber,
    label: FIBER_INFO[fiber].label,
    intro: (
      <>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, color: dahila.ink700, margin: '0 0 6px', maxWidth: 640 }}>{FIBER_INFO[fiber].corto}</p>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink500, margin: '0 0 20px', maxWidth: 640 }}>Ideal para: {FIBER_INFO[fiber].ideal}</p>
      </>
    ),
    items: lista.map((y) => {
      const grosor = grosorDe(y.specs)
      const temporada = temporadaDe(y.specs)
      return {
        id: y.id,
        nombre: y.name,
        grosor: grosor ? slugGrosor(grosor.label) : null,
        temporada: temporada ? slugTemporada(temporada) : null,
        texto: normalizar([y.name, y.brand, y.store_name, y.specs, FIBER_INFO[fiber].label].filter(Boolean).join(' ')),
        colores: y.colors.map((c): [string, string | null] => [c.name, c.code ?? null]),
        card: <TarjetaLana yarn={y} fiber={fiber} />,
      }
    }),
  }))

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '40px 20px 72px' }}>
      <header style={{ maxWidth: 680, marginBottom: 28 }}>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: dahila.ink500, margin: '0 0 10px' }}>Para encargar</p>
        <h1 style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(32px, 5vw, 46px)', lineHeight: 1.05, letterSpacing: '-0.02em', color: dahila.ink900, margin: '0 0 12px' }}>
          Las lanas y sus colores
        </h1>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, lineHeight: 1.7, color: dahila.ink700, margin: 0 }}>
          Casi todas las prendas se pueden tejer con otra lana u otro color. Acá están las {yarns.length} lanas con las que trabajo
          {tiendas.length ? ` (de ${tiendas.join(' y ')})` : ''}, con todos sus colores y para qué sirve cada una.
          Filtrá por tipo, grosor o temporada, buscá un color y tocalo para verlo en grande. Si no sabés cuál elegir, contame para qué la querés y te aconsejo.
        </p>
        <Link href="/encargo#armar" style={{
          display: 'inline-flex', alignItems: 'center', marginTop: 18, minHeight: 48, padding: '0 22px', borderRadius: 999,
          background: dahila.ink900, color: '#fff', textDecoration: 'none', fontFamily: dahila.fontSans, fontSize: 13,
          fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase',
        }}>Armar mi encargo</Link>
      </header>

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
              Además de la fibra, cambia mucho el grosor del hilo. Sale de la aguja que recomienda la lanería.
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

      <CatalogoLanas grupos={grupos} />
    </div>
  )
}

// Cada color es un botón: CatalogoLanas escucha el clic en el contenedor (un
// solo manejador para ~2.000 colores) y abre el visor con estos data-*.
function Swatch({ c, i }: { c: YarnColor; i: number }) {
  return (
    <li>
      <button
        type="button"
        className={s.swatch}
        aria-haspopup="dialog"
        aria-label={`${c.name}${c.code ? `, código ${c.code}` : ''}: ver en grande`}
        data-sw={i}
        data-src={c.image_url || undefined}
        data-hex={c.hex || undefined}
        data-nombre={c.name}
        data-codigo={c.code || undefined}
      >
        <span className={s.swatchCircle} style={{ background: c.hex || dahila.cream100 }}>
          {c.image_url && <Image src={c.image_url} alt="" fill sizes="48px" quality={82} unoptimized={local(c.image_url)} style={{ objectFit: 'cover' }} />}
        </span>
        <span style={{ fontFamily: dahila.fontSans, fontSize: 11, lineHeight: 1.25, color: dahila.ink700, textAlign: 'center', overflowWrap: 'anywhere', maxWidth: '100%' }}>
          {c.name.replace(/\//g, '/\u200b')}
          {c.code ? <span style={{ display: 'block', color: dahila.ink500 }}>{c.code}</span> : null}
        </span>
      </button>
    </li>
  )
}

// La guía de grosor sale de la misma lista que grosorDe (lib/lanas.ts): un
// solo texto, el mismo que se ve en cada lana.
const GROSORES_GUIA: [string, string][] = GROSORES.map((x) => [x.g.label, x.g.para])

const chipInfo: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', minHeight: 26, padding: '0 10px', borderRadius: 999,
  background: dahila.cream100, fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink700,
}

const listaColores: React.CSSProperties ={ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: 8 }

function TarjetaLana({ yarn, fiber }: { yarn: Yarn; fiber: Fiber }) {
  const credito = [yarn.brand, yarn.store_name].filter(Boolean).join(' · ')
  const resto = yarn.colors.slice(PRIMEROS)
  const grosor = grosorDe(yarn.specs)
  const temporada = temporadaDe(yarn.specs)
  return (
    <article id={`lana-${yarn.id}`} data-lana-id={yarn.id} data-lana-nombre={yarn.name} style={{ border: `1px solid ${dahila.border}`, borderRadius: 14, overflow: 'hidden', background: '#fff', display: 'flex', flexDirection: 'column', flex: 1, scrollMarginTop: 96 }}>
      {yarn.image_url && (
        <div style={{ position: 'relative', aspectRatio: '1 / 1', background: dahila.cream50 }}>
          <Image src={yarn.image_url} alt={`Lana ${yarn.name}`} fill sizes="(max-width: 700px) 100vw, 340px" quality={82} unoptimized={local(yarn.image_url)} placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />
        </div>
      )}
      <div style={{ padding: '16px 16px 18px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
        <div>
          <h3 style={{ fontFamily: dahila.fontDisplay, fontWeight: 400, fontSize: 19, color: dahila.ink900, margin: 0 }}>{yarn.name}</h3>
          {credito && <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500, margin: '2px 0 0' }}>{credito}</p>}
          {yarn.specs && <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500, margin: '4px 0 0' }}>{yarn.specs}</p>}
        </div>
        {(grosor || temporada) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {grosor && <span style={chipInfo}>Grosor {grosor.label.toLowerCase()}</span>}
            {temporada && <span style={chipInfo}>{temporada}</span>}
          </div>
        )}
        <p style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, lineHeight: 1.6, color: dahila.ink700, margin: 0 }}>
          {yarn.about || (grosor ? `${FIBER_INFO[fiber].corto} ${grosor.para}` : FIBER_INFO[fiber].corto)}
        </p>
        {yarn.colors.length > 0 && (
          <div>
            <p style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: dahila.ink500, margin: '0 0 8px' }}>
              {yarn.colors.length} {yarn.colors.length === 1 ? 'color' : 'colores'}
            </p>
            <ul style={listaColores}>{yarn.colors.slice(0, PRIMEROS).map((c, i) => <Swatch key={i} c={c} i={i} />)}</ul>
            {resto.length > 0 && (
              <details style={{ marginTop: 8 }}>
                <summary className={s.desplegable} style={{ minHeight: 44, fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink900 }}>
                  <span className={s.siCerrado}>Ver {resto.length} colores más</span>
                  <span className={s.siAbierto}>Ver menos colores</span>
                </summary>
                <ul style={listaColores}>{resto.map((c, i) => <Swatch key={PRIMEROS + i} c={c} i={PRIMEROS + i} />)}</ul>
              </details>
            )}
          </div>
        )}
        <Link href={`/encargo?lana=${encodeURIComponent(yarn.id)}#armar`} style={{
          marginTop: 'auto', alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: 44,
          fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink900, textDecoration: 'underline',
          textDecorationColor: dahila.wine600, textUnderlineOffset: 3,
        }}>Encargar con esta lana →</Link>
      </div>
    </article>
  )
}
