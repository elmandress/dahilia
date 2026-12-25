'use client'

// Estrategia y crecimiento — la guía semanal del negocio.
// Pensada para Anush: pestañas cortas, lenguaje simple, mobile primero.
// El contenido vive en ./data.ts; lo vivo (precios, postulaciones, lista VIP,
// checklist) se lee de Supabase al montar.

import { Fragment, useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  ULTIMA_REVISION, NORTE,
  MARKET_BANDS, MARKET_REFS,
  PRICING_WHY, PRICING_RULES, HOUR_REFS, PRICE_TABLE, PRICING_PHASES, contribPerHour,
  MARKET_COMPARABLES, ORPHAN_PRODUCTS, MARKET_FX_NOTE,
  VALUE_ACTIONS,
  WEAVER_MODELS, WEAVER_PIPELINE, WEAVER_SYSTEM,
  GROWTH_INTRO, GROWTH_STRATEGIES, GROWTH_RECOMMENDATION, type GrowthVerdict,
  CLASSES_INTRO, CLASSES_START, CLASSES_PRICING, CLASSES_LEVELS, CLASSES_SELLING, CLASSES_SESSION, CLASSES_SCALE, CLASSES_COMMUNITY, CLASSES_FLYWHEEL, CLASSES_FUNNEL,
  DROP_CALENDAR, DROP_STAGES, DROP_BENCHMARKS, DROP_SITE_TOOLS,
  LOYALTY_INTRO, LOYALTY_BENCHMARKS, LOYALTY_LADDER, REFERRAL_RULES, COUPON_RECIPES, COUPON_PRINCIPLES,
  CHANNELS,
  IG_WHY_WORKING, IG_VIRAL_CHECKLIST, IG_WEEKLY,
  MERCHANT_WHY, MERCHANT_STEPS,
  PARA_ANUSH,
  RISKS,
  NOVEDADES_INTRO, NOVEDADES_ARTESANAL, NOVEDADES_CEPS, NOVEDADES_SEO,
  NOVEDADES_SEO_IA, NOVEDADES_CANALES_EXTRA, NOVEDADES_URUGUAY, NOVEDADES_INFORME_COMPLETO, SEO_IA_PLAN, SEO_IA_TEMPLATES,
  FOTOS_INTRO, FOTOS_LUZ, FOTOS_ORDEN, FOTOS_ERRORES, FOTOS_VIDEO, FOTOS_EDICION,
  NOVEDADES_PINTEREST_HOWTO, NOVEDADES_WHATSAPP_HOWTO, NOVEDADES_MOMENTUM, NOVEDADES_BOCA_A_BOCA,
  type TodoAction, type ActionItem, type PricePriority,
} from './data'
import { CopyReportButton } from './CopyReportButton'
import Calculadora from './Calculadora'
import { Corto, Partes } from './Corto'
import './estrategia.css'

const PROGRESS_KEY = 'estrategia_progress'

/** El JSON del progreso tal como está en la base. Corrupto o vacío → nada marcado. */
function parseProgress(raw: unknown): Record<string, boolean> {
  if (typeof raw !== 'string' || !raw.trim()) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

type TabId = 'resumen' | 'precios' | 'calculadora' | 'tejedoras' | 'clases' | 'clientas' | 'drops' | 'canales' | 'novedades' | 'riesgos'

// 25/12/2026: "demasiado texto, algunas no tan legibles". Las diez pestañas quedan en seis
// (las parecidas van juntas), cada una en partes que se abren y los textos de a una oración.
const GRUPOS: Array<[string, Array<[TabId, string]>]> = [
  ['Para hacer', [['resumen', 'Para hacer']]],
  ['Precios', [['precios', 'Precios']]],
  ['Calculadora', [['calculadora', 'Calculadora']]],
  ['Vender', [['canales', 'Dónde vender'], ['drops', 'Drops'], ['clientas', 'Clientas']]],
  ['Crecer', [['tejedoras', 'Tejedoras'], ['clases', 'Clases']]],
  ['Ideas y riesgos', [['novedades', 'Ideas'], ['riesgos', 'Riesgos']]],
]
const esTitulo = (t: unknown) => t === SectionHead

const PRIO_LABEL: Record<PricePriority, string> = {
  urgente: 'Urgente', alta: 'Alta', media: 'Media', baja: 'Baja', hold: 'No tocar',
}

const money = (n: number) => `$${n.toLocaleString('es-UY')}`

/**
 * Estado de un precio de la tabla contra lo que hay hoy en la tienda.
 *
 * Antes era binario (`live === today` o "Pendiente"), y eso mentía: una pieza
 * que Anush ya subió POR ENCIMA del plan aparecía como pendiente, como si le
 * faltara hacer algo. Pasa de verdad con 4 productos hoy — subieron más que
 * la columna de 12 meses, que es exactamente lo que la regla de la lista de
 * espera manda hacer. Marcarlo "Pendiente" convierte una decisión correcta en
 * una tarea fantasma.
 */
type PriceState = 'hold' | 'ok' | 'above' | 'pending' | 'unknown'
function priceState(today: number | null, live: number | null | undefined): PriceState {
  if (today == null) return 'hold'
  if (live == null) return 'unknown'
  if (live === today) return 'ok'
  return live > today ? 'above' : 'pending'
}

function PriceStateBadge({ state }: { state: PriceState }) {
  switch (state) {
    case 'hold':
      return <span className="est-badge prio-hold">No tocar</span>
    case 'ok':
      return <span className="est-badge ok">✓</span>
    case 'above':
      return <span className="est-badge ok" title="En la tienda está más caro que el plan — probablemente lo subiste por la lista de espera. No hay nada que hacer.">✓ más alto</span>
    case 'pending':
      return <span className="est-badge pend">Pendiente</span>
    default:
      return <span className="est-badge pend">—</span>
  }
}

const GROWTH_VERDICT_LABEL: Record<GrowthVerdict, string> = {
  recomendado: '✓ Recomendado',
  'con-condicion': 'Con una condición',
  'no-recomendado': 'Todavía no',
}
const GROWTH_VERDICT_CLASS: Record<GrowthVerdict, string> = {
  recomendado: 'ok',
  'con-condicion': 'pend',
  'no-recomendado': 'riesgo-alta',
}
function GrowthVerdictBadge({ verdict }: { verdict: GrowthVerdict }) {
  return <span className={`est-badge ${GROWTH_VERDICT_CLASS[verdict]}`}>{GROWTH_VERDICT_LABEL[verdict]}</span>
}

// Posición porcentual en escala logarítmica para el gráfico de bandas.
const LOG_MIN = Math.log(300)
const LOG_MAX = Math.log(15000)
const logPos = (v: number) => ((Math.log(v) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100

function SectionHead({ kicker, title, desc }: { kicker?: string; title: string; desc?: string }) {
  return (
    <div className="est-section-head">
      {kicker && <span className="est-kicker">{kicker}</span>}
      <h3>{title}</h3>
      {desc && <p><Corto t={desc} /></p>}
    </div>
  )
}

export default function EstrategiaPage() {
  const [tab, setTab] = useState<TabId>('resumen')
  const [livePrices, setLivePrices] = useState<Record<string, number | null>>({})
  const [weaverCount, setWeaverCount] = useState<number | null>(null)
  const [vipCount, setVipCount] = useState<number | null>(null)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  // Si no se pudo leer el progreso, la lista arrancaba vacía y el primer
  // tilde borraba todo lo marcado (QA-09). Sin lectura, los tildes no andan.
  const [progressError, setProgressError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  // Qué filas de la tabla de precios tienen abierto el panel de "comparables
  // de mercado" (auditoría 03/09/2026) — colapsado por defecto para no
  // recargar la pantalla, se abre fila por fila.
  const [openMarket, setOpenMarket] = useState<Set<string>>(new Set())
  const toggleMarket = (slug: string) => setOpenMarket((prev) => {
    const next = new Set(prev)
    if (next.has(slug)) next.delete(slug); else next.add(slug)
    return next
  })

  const load = useCallback(async () => {
    const supabase = createClient()
    const [productsRes, weaversRes, vipRes, progressRes] = await Promise.all([
      supabase.from('products').select('slug, base_price_uyu'),
      supabase.from('weaver_applications').select('id', { count: 'exact', head: true }),
      supabase.from('subscribers').select('id', { count: 'exact', head: true }),
      supabase.from('site_settings').select('value').eq('key', PROGRESS_KEY).maybeSingle(),
    ])

    const prices: Record<string, number | null> = {}
    for (const p of (productsRes.data ?? []) as Array<{ slug: string; base_price_uyu: number | null }>) {
      prices[p.slug] = p.base_price_uyu
    }
    setLivePrices(prices)
    setWeaverCount(weaversRes.error ? null : (weaversRes.count ?? 0))
    setVipCount(vipRes.error ? null : (vipRes.count ?? 0))

    if (progressRes.error) {
      setProgressError('No se pudo leer lo que ya marcaste: recargá la página antes de tildar algo.')
    } else {
      setProgressError(null)
      setChecked(parseProgress(progressRes.data?.value))
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  // El progreso es un solo JSON: escribir el de esta pantalla pisaba lo que se
  // marcó desde otra (QA-09). Cada tilde relee la base justo antes y cambia
  // solo su tarea. Los de esta pantalla van en fila: con dos seguidos, el
  // segundo podía releer antes de que el primero llegara y borrarlo.
  const writes = useRef<Promise<void>>(Promise.resolve())
  const queued = useRef(0)

  const toggle = (id: string) => {
    if (progressError) return
    const value = !checked[id]
    setChecked((prev) => ({ ...prev, [id]: value }))
    queued.current += 1
    writes.current = writes.current.then(async () => {
      let next: Record<string, boolean> | null = null
      try {
        const supabase = createClient()
        const { data, error: readErr } = await supabase.from('site_settings').select('value').eq('key', PROGRESS_KEY).maybeSingle()
        if (!readErr) {
          const merged = { ...parseProgress(data?.value), [id]: value }
          const { error } = await supabase
            .from('site_settings')
            .upsert({ key: PROGRESS_KEY, value: JSON.stringify(merged), updated_at: new Date().toISOString() }, { onConflict: 'key' })
          if (!error) next = merged
        }
      } catch {
        // Sin red: se deshace abajo, y la fila sigue andando para el próximo tilde.
      }
      queued.current -= 1
      if (!next) {
        setChecked((prev) => ({ ...prev, [id]: !value }))
        showToast('No se pudo guardar. Probá de nuevo.')
      } else if (queued.current === 0) {
        // Sin tildes en camino, manda la base: aparece también lo que se
        // marcó desde otra pantalla.
        setChecked(next)
      }
    })
  }

  // Estado vivo de los precios. Cuenta como hecho tanto el que coincide con el
  // aprobado como el que está MÁS caro en la tienda: subirlo de más es lo que
  // manda la regla de la lista de espera, no una tarea pendiente. Contarlos
  // como pendientes hacía que el panel pidiera trabajo ya hecho.
  const priceRows = PRICE_TABLE.filter((r) => r.today != null)
  const appliedCount = priceRows.filter((r) => {
    const st = priceState(r.today, livePrices[r.slug])
    return st === 'ok' || st === 'above'
  }).length
  const pricesApplied = priceRows.length > 0 && appliedCount === priceRows.length

  const currentMonth = new Date().getMonth() + 1
  const nextDrop = DROP_CALENDAR.find((d) => d.month >= currentMonth) ?? DROP_CALENDAR[0]

  const pendientes = PARA_ANUSH.filter((a) => !checked[a.id]), doneCount = PARA_ANUSH.length - pendientes.length

  const renderCheckItem = (a: ActionItem) => (
    <label key={a.id} className={`est-check ${checked[a.id] ? 'done' : ''}`}>
      <input
        type="checkbox"
        checked={!!checked[a.id]}
        onChange={() => toggle(a.id)}
        disabled={!!progressError}
        aria-label={a.label}
      />
      <span className="txt">
        <span className="t">{a.label}</span>
        <span className="d" style={{ display: 'block' }}><Corto t={a.detail} /></span>
      </span>
    </label>
  )

  const renderTodoGroup = (title: string, items: TodoAction[]) =>
    items.length > 0 && (
      <div style={{ marginBottom: '1.1rem' }}>
        <div className="est-group-label">{title}</div>
        <div className="est-checklist">{items.map(renderCheckItem)}</div>
      </div>
    )

  // Panel de comparables de mercado de un producto (auditoría 03/09/2026) —
  // compartido entre la tabla de escritorio y las tarjetas de mobile.
  const renderMarketPanel = (slug: string) => {
    const note = MARKET_COMPARABLES[slug]
    if (!note) return null
    return (
      <div className="est-market-panel">
        {note.comparables.length > 0 && (
          <ul className="est-market-list">
            {note.comparables.map((c, i) => (
              <li key={i}>
                {c.url ? (
                  <a href={c.url} target="_blank" rel="noopener noreferrer">{c.label}</a>
                ) : (
                  <strong>{c.label}</strong>
                )}
                : {c.price}
              </li>
            ))}
          </ul>
        )}
        <p className="est-market-reco">{note.recommendation}</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-spinner" />
      </div>
    )
  }

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Estrategia</h2>
          <p>La guía del negocio · actualizada en {ULTIMA_REVISION}</p>
        </div>
      </div>

      {toast && (
        <div role="status" style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 100,
          background: '#1F1A1B', color: '#fff', borderRadius: 10,
          padding: '12px 18px', fontSize: '0.85rem', boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
        }}>{toast}</div>
      )}

      {progressError && (
        <div role="alert" style={{
          background: 'rgba(182,49,74,0.06)', border: '1px solid rgba(182,49,74,0.24)',
          color: '#7a1e2f', padding: '12px 14px', borderRadius: 8, marginBottom: 18, fontSize: 13,
        }}>{progressError}</div>
      )}

      {/* Pestañas */}
      <nav className="est-tabs" aria-label="Secciones de la estrategia">
        {GRUPOS.map(([label, partes]) => {
          const activa = partes.some(([id]) => id === tab)
          return (
            <button
              key={label}
              type="button"
              className={activa ? 'active' : ''}
              aria-current={activa ? 'true' : undefined}
              onClick={() => { if (!activa) setTab(partes[0][0]) }}
            >
              {label}
            </button>
          )
        })}
      </nav>
      {GRUPOS.filter(([, partes]) => partes.length > 1 && partes.some(([id]) => id === tab)).map(([label, partes]) => (
        <nav key={label} className="est-sub" aria-label={label}>
          {partes.map(([id, t]) => <button key={id} type="button" aria-current={tab === id ? 'true' : undefined} onClick={() => setTab(id)}>{t}</button>)}
        </nav>
      ))}

      {/* ══ RESUMEN ══ */}
      {tab === 'resumen' && (
        <section aria-label="Resumen">
          <SectionHead
            title="Lo próximo"
            desc="Marcá lo que termines y aparece lo que sigue."
          />
          <div className="est-checklist">{pendientes.slice(0, 5).map(renderCheckItem)}</div>
          {pendientes.length > 5 && (
            <details className="est-parte" style={{ marginTop: '1.25rem' }}>
              <summary>Las otras {pendientes.length - 5}</summary>
              {renderTodoGroup('Ahora', pendientes.slice(5).filter((a) => a.horizon === 'ya'))}
              {renderTodoGroup('Este mes', pendientes.slice(5).filter((a) => a.horizon === 'mes'))}
              {renderTodoGroup('Próximos meses', pendientes.slice(5).filter((a) => a.horizon === 'trimestre'))}
            </details>
          )}
          {doneCount > 0 && (
            <details className="est-parte">
              <summary>Ya hechas ({doneCount})</summary>
              <div className="est-checklist">{PARA_ANUSH.filter((a) => !pendientes.includes(a)).map(renderCheckItem)}</div>
            </details>
          )}
          <details className="est-parte">
            <summary>Cómo viene y hacia dónde vamos</summary>
          <div className="est-stats" style={{ marginBottom: '2rem' }}>
            <div className="est-stat">
              <div className="value">{pricesApplied ? '✓' : `${appliedCount}/${priceRows.length}`}</div>
              <div className="label">{pricesApplied ? 'Precios nuevos aplicados' : 'aumentos aplicados'}</div>
              <div className="sub">{pricesApplied ? 'Todo el catálogo al precio aprobado' : 'Detalle en la pestaña Precios'}</div>
            </div>
            <div className="est-stat">
              <div className="value">{weaverCount ?? '—'}</div>
              <div className="label">postulaciones de tejedoras</div>
              <div className="sub"><Link href="/admin/tejedoras" style={{ color: '#8F3B53' }}>Ver bandeja →</Link></div>
            </div>
            <div className="est-stat">
              <div className="value">{vipCount ?? '—'}</div>
              <div className="label">anotadas en la lista VIP</div>
              <div className="sub"><Link href="/admin/suscriptores" style={{ color: '#8F3B53' }}>Ver lista →</Link></div>
            </div>
          </div>

          <div className="est-callout" style={{ marginBottom: '2rem' }}>
            <strong>Próximo drop: {nextDrop.name} ({nextDrop.monthLabel}).</strong>{' '}
            {nextDrop.hook}. El paso a paso completo está en Vender, Drops.
          </div>
          <div className="est-north">
            <span className="est-kicker">El norte</span>
            <blockquote>{NORTE}</blockquote>
            <div className="est-north-meta">Cada decisión de precio, producto o canal se mide contra esta frase.</div>
          </div>
          </details>
        </section>
      )}

      {/* ══ PRECIOS ══ */}
      {tab === 'precios' && (
        <Partes nombre="Precios" esTitulo={esTitulo}>
          <SectionHead
            kicker="Por qué suben unos antes que otros"
            title="La regla del valor por hora"
          />
          <div className="est-callout" style={{ marginBottom: '1.25rem' }}><Corto t={PRICING_WHY} /></div>

          <div className="est-stats" style={{ marginBottom: '2rem' }}>
            {HOUR_REFS.map((s) => (
              <div key={s.label} className="est-stat">
                <div className="value wine">{s.value}</div>
                <div className="label">{s.label}</div>
                <div className="sub">{s.sub}</div>
              </div>
            ))}
          </div>

          <SectionHead title="Las 5 reglas de tus precios" />
          <div className="est-grid" style={{ marginBottom: '2rem' }}>
            {PRICING_RULES.map((r) => (
              <div key={r.title} className="est-card cream">
                <h4>{r.title}</h4>
                <p><Corto t={r.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="Dónde está Dahila en el mercado"
            desc="Precios reales relevados en Uruguay (la barra granate sos vos):"
          />
          <div className="est-card" style={{ marginBottom: '1rem' }}>
            <div className="est-bands">
              {MARKET_BANDS.map((b) => {
                const left = logPos(b.min)
                const width = Math.max(logPos(b.max) - left, 6)
                return (
                  <div key={b.name} className={`est-band ${b.self ? 'self' : ''}`}>
                    <div className="name">
                      {b.name}
                      <small>{b.detail}</small>
                    </div>
                    <div className="track">
                      <div className="range" style={{ left: `${left}%`, width: `${width}%` }}>
                        {money(b.min)}–{money(b.max)}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="est-grid" style={{ marginBottom: '2rem' }}>
            {MARKET_REFS.map((r) => (
              <div key={r.name} className="est-card">
                <div className="est-card-top">
                  <h4>{r.name}</h4>
                  <span className="est-badge prio-hold">{r.price}</span>
                </div>
                <p><Corto t={r.lesson} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="La tabla, producto por producto"
            desc={'"$/h" es lo que te queda por hora de trabajo (precio menos materiales, dividido las horas). "Meta 12m" es el precio a alcanzar en un año, de a pasos.'}
          />
          <div style={{ marginBottom: '0.75rem' }}>
            <span className={`est-badge ${pricesApplied ? 'ok' : 'pend'}`}>
              {pricesApplied
                ? '✓ Los precios aprobados están aplicados en la tienda'
                : `${appliedCount}/${priceRows.length} aplicados en la tienda`}
            </span>
          </div>

          {/* Escritorio: tabla */}
          <div className="admin-card est-only-desktop" style={{ marginBottom: '1rem' }}>
            <div className="admin-table-wrap">
              <table className="admin-table est-price-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Horas</th>
                    <th>Antes</th>
                    <th>Ahora</th>
                    <th>Meta 12m</th>
                    <th>$/h ahora</th>
                    <th>$/h meta</th>
                    <th>Estado</th>
                    <th>Mercado</th>
                  </tr>
                </thead>
                <tbody>
                  {PRICE_TABLE.map((r) => {
                    const live = livePrices[r.slug]
                    const state = priceState(r.today, live)
                    const phNow = contribPerHour(r, r.today ?? r.before)
                    const phTarget = contribPerHour(r, r.target)
                    const hasMarket = !!MARKET_COMPARABLES[r.slug]
                    const isOpen = openMarket.has(r.slug)
                    return (
                      <Fragment key={r.slug}>
                        <tr>
                          <td className="name-cell">
                            <span className={`est-dot prio-${r.priority}`} title={`Prioridad: ${PRIO_LABEL[r.priority]}`} />
                            {r.name}
                            {r.note && <small>{r.note}</small>}
                          </td>
                          <td>{r.hours != null ? `${r.hours} h` : '—'}</td>
                          <td style={{ color: '#8C8285' }}>{money(r.before)}</td>
                          <td>{r.today != null ? <span className="up">{money(r.today)}</span> : money(r.before)}</td>
                          <td>{r.target != null ? money(r.target) : '—'}</td>
                          <td>{phNow != null ? money(phNow) : '—'}</td>
                          <td>{phTarget != null ? <span className="up">{money(phTarget)}</span> : '—'}</td>
                          <td>
                            <PriceStateBadge state={state} />
                            {state === 'above' && live != null && (
                              <small style={{ display: 'block', color: '#8C8285' }}>en la tienda: {money(live)}</small>
                            )}
                          </td>
                          <td>
                            {hasMarket && (
                              <button type="button" className="est-market-toggle" onClick={() => toggleMarket(r.slug)} aria-expanded={isOpen}>
                                {isOpen ? 'Ocultar' : 'Ver precios'}
                              </button>
                            )}
                          </td>
                        </tr>
                        {hasMarket && isOpen && (
                          <tr>
                            <td colSpan={9} style={{ background: '#FBF6EC' }}>{renderMarketPanel(r.slug)}</td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Móvil: tarjetas */}
          <div className="est-price-cards est-only-mobile" style={{ marginBottom: '1rem' }}>
            {PRICE_TABLE.map((r) => {
              const live = livePrices[r.slug]
              const state = priceState(r.today, live)
              const phNow = contribPerHour(r, r.today ?? r.before)
              const phTarget = contribPerHour(r, r.target)
              const hasMarket = !!MARKET_COMPARABLES[r.slug]
              const isOpen = openMarket.has(r.slug)
              return (
                <div key={r.slug} className="est-price-card">
                  <div className="row1">
                    <span className="pname">
                      <span className={`est-dot prio-${r.priority}`} />
                      {r.name}
                    </span>
                    <PriceStateBadge state={state} />
                  </div>
                  <div className="row2">
                    <span className="was">{money(r.before)}</span>
                    <span className="arrow" aria-hidden="true">→</span>
                    <span className="now">{r.today != null ? money(r.today) : money(r.before)}</span>
                    {r.target != null && <span className="target">meta {money(r.target)}</span>}
                  </div>
                  <div className="row3">
                    {r.hours != null && <span>{r.hours} h de trabajo</span>}
                    {phNow != null && <span>{money(phNow)}/h ahora</span>}
                    {phTarget != null && <span>{money(phTarget)}/h en la meta</span>}
                  </div>
                  {r.note && <div className="pnote">{r.note}</div>}
                  {hasMarket && (
                    <>
                      <button type="button" className="est-market-toggle" onClick={() => toggleMarket(r.slug)} aria-expanded={isOpen} style={{ marginTop: 8 }}>
                        {isOpen ? 'Ocultar precios de la competencia' : 'Ver precios de la competencia'}
                      </button>
                      {isOpen && renderMarketPanel(r.slug)}
                    </>
                  )}
                </div>
              )
            })}
          </div>
          <p style={{ fontSize: '0.78rem', color: '#8C8285', margin: '0 0 1rem' }}>
            Materiales y horas son estimados — ajustalos con tus números reales cuando puedas.
            El punto de color indica la prioridad con la que se decidió cada aumento.
          </p>
          <p style={{ fontSize: '0.78rem', color: '#8C8285', margin: '0 0 2rem' }}>{MARKET_FX_NOTE}</p>

          <SectionHead
            kicker="Auditoría 03/09/2026"
            title="Productos sin estrategia de precio todavía"
            desc="Existen en tu tienda pero no tienen fila arriba — nadie cargó horas ni materiales, así que no se les puede calcular el $/h."
          />
          <div className="est-grid" style={{ marginBottom: '2rem' }}>
            {ORPHAN_PRODUCTS.map((o) => {
              const live = livePrices[o.slug]
              const note = MARKET_COMPARABLES[o.slug]
              return (
                <div key={o.slug} className="est-card cream">
                  <div className="est-card-top">
                    <h4>{o.name}</h4>
                    <span className="est-badge prio-hold">{live != null ? money(live) : '—'}</span>
                  </div>
                  {note && renderMarketPanel(o.slug)}
                </div>
              )
            })}
          </div>

          <SectionHead title="El plan de los próximos 12 meses" />
          <div className="est-timeline" style={{ marginBottom: '2rem' }}>
            {PRICING_PHASES.map((p) => (
              <div key={p.title} className={`est-timeline-item ${p.done ? 'done' : ''}`}>
                <div className="when">{p.when}</div>
                <div className="title">{p.title}</div>
                <p className="body"><Corto t={p.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="Las mejoras que acompañan los precios"
            desc="La regla dice: ningún aumento sin una mejora visible. Estas son — casi todas cuestan monedas. Marcá las que ya tengas andando."
          />
          <div className="est-checklist">{VALUE_ACTIONS.map(renderCheckItem)}</div>
        </Partes>
      )}

      {/* ══ CALCULADORA ══ */}
      {tab === 'calculadora' && (
        <section aria-label="Calculadora de precios">
          <SectionHead
            kicker="Herramienta"
            title="Calculadora de precios"
            desc="Para decidir el precio de una pieza nueva o revisar una existente. Cargá los datos y te recomienda un precio con la cuenta clara — nada de números mágicos."
          />
          <Calculadora livePrices={livePrices} />
        </section>
      )}

      {/* ══ TEJEDORAS ══ */}
      {tab === 'tejedoras' && (
        <Partes nombre="Tejedoras" esTitulo={esTitulo}>
          <SectionHead
            kicker="Crecer sin perder lo artesanal"
            title="La red de tejedoras"
            desc="Estudiamos cómo lo hacen los mejores del mundo y armamos un sistema para Dahila con lo mejor de cada uno."
          />
          <div style={{ marginBottom: '1.5rem', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="est-badge ok">✓ Página pública andando: /tejedoras</span>
            <span className="est-badge ok">✓ Aviso al mail con cada postulación</span>
            {weaverCount != null && weaverCount > 0 && (
              <Link href="/admin/tejedoras" className="est-badge pend" style={{ textDecoration: 'none' }}>
                {weaverCount} postulación{weaverCount === 1 ? '' : 'es'} para revisar →
              </Link>
            )}
          </div>

          <SectionHead
            kicker="03/09/2026"
            title="¿Subir precio, sumar tejedoras, o las dos cosas?"
            desc="Comparación de caminos con tus propios números — no hay una respuesta única, hay un orden."
          />
          <div className="est-callout" style={{ marginBottom: '1.5rem' }}><Corto t={GROWTH_INTRO} /></div>

          <div className="est-grid wide" style={{ marginBottom: '1.5rem' }}>
            {GROWTH_STRATEGIES.map((s) => (
              <div key={s.id} className="est-card">
                <div className="est-card-top">
                  <h4>{s.name}</h4>
                  <GrowthVerdictBadge verdict={s.verdict} />
                </div>
                <p style={{ marginBottom: 10 }}><Corto t={s.what} /></p>
                {s.pros.length > 0 && (
                  <ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: '0.82rem', color: '#1E8449', lineHeight: 1.6 }}>
                    {s.pros.map((p) => <li key={p.slice(0, 24)}><Corto t={p} /></li>)}
                  </ul>
                )}
                {s.cons.length > 0 && (
                  <ul style={{ margin: '0 0 10px', paddingLeft: 18, fontSize: '0.82rem', color: '#B03A2E', lineHeight: 1.6 }}>
                    {s.cons.map((c) => <li key={c.slice(0, 24)}><Corto t={c} /></li>)}
                  </ul>
                )}
                <p style={{
                  margin: 0, paddingTop: 10, borderTop: '1px solid rgba(31,26,27,0.08)',
                  fontSize: '0.85rem', color: '#1F1A1B', fontWeight: 500, lineHeight: 1.6,
                }}>{s.verdictNote}</p>
              </div>
            ))}
          </div>

          <div className="est-card cream" style={{ marginBottom: '2rem' }}>
            <h4>{GROWTH_RECOMMENDATION.title}</h4>
            <p style={{ marginBottom: 14 }}>{GROWTH_RECOMMENDATION.body}</p>
            <div className="est-pipeline">
              {GROWTH_RECOMMENDATION.steps.map((s, i) => (
                <div key={s.step} className="est-pipeline-step">
                  <span className="num">{i + 1}</span>
                  <div className="step">{s.step}</div>
                  <div className="detail"><Corto t={s.detail} /></div>
                </div>
              ))}
            </div>
          </div>

          <SectionHead title="Cuatro modelos reales, cuatro lecciones" />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {WEAVER_MODELS.map((m) => (
              <div key={m.name} className="est-card">
                <div className="est-card-top">
                  <h4>{m.name}</h4>
                  <span className="est-badge prio-hold">{m.where}</span>
                </div>
                <p style={{ marginBottom: 8 }}><Corto t={m.how} /></p>
                <p style={{ fontSize: '0.8rem', color: '#8F3B53', fontWeight: 500 }}>{m.takeaway}</p>
              </div>
            ))}
          </div>

          <SectionHead title="El camino de una tejedora en Dahila" />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {WEAVER_PIPELINE.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead title="Las reglas del sistema" />
          <div className="est-grid wide">
            {WEAVER_SYSTEM.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>
        </Partes>
      )}

      {/* ══ CLASES ══ */}
      {tab === 'clases' && (
        <Partes nombre="Clases" esTitulo={esTitulo}>
          <SectionHead
            kicker="El mejor negocio de tu tiempo"
            title="Clases de crochet"
          />
          <div className="est-callout" style={{ marginBottom: '2rem' }}><Corto t={CLASSES_INTRO} /></div>

          <SectionHead title="Cómo arrancar, en 4 pasos" />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {CLASSES_START.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead title={CLASSES_PRICING.title} />
          <div className="est-card" style={{ marginBottom: '2rem' }}>
            <ul style={{ margin: '0 0 10px', paddingLeft: 18, fontSize: '0.85rem', color: '#5c5556', lineHeight: 1.7 }}>
              {CLASSES_PRICING.refs.map((r) => <li key={r.slice(0, 20)}><Corto t={r} /></li>)}
            </ul>
            <p style={{ fontWeight: 500, color: '#1F1A1B' }}>{CLASSES_PRICING.suggestion}</p>
            <p style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(31,26,27,0.08)', fontSize: '0.88rem', color: '#5c5556', lineHeight: 1.65 }}>
              {CLASSES_PRICING.anchor}
            </p>
          </div>

          <SectionHead
            title="Los tres niveles"
            desc="Cada nivel termina con algo puesto o usado — la gente vuelve cuando termina cosas, no cuando aprende puntos sueltos."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {CLASSES_LEVELS.map((l) => (
              <div key={l.level} className="est-card cream">
                <h4>{l.level}</h4>
                <p><Corto t={l.detail} /></p>
              </div>
            ))}
          </div>

          <SectionHead title="Cómo se vende cada ciclo" />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {CLASSES_SELLING.map((s, i) => (
              <div key={s.slice(0, 20)} className="est-card">
                <h4>Paso {i + 1}</h4>
                <p><Corto t={s} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="El guion de un encuentro de 2 horas"
            desc="Para que enseñar no sea improvisar: el mismo esqueleto en todos los encuentros, cambia solo la técnica del proyecto."
          />
          <div className="est-timeline" style={{ marginBottom: '2rem' }}>
            {CLASSES_SESSION.map((s) => (
              <div key={s.time} className="est-timeline-item">
                <div className="when">{s.time}</div>
                <p className="body"><Corto t={s.what} /></p>
              </div>
            ))}
          </div>

          <SectionHead title="Cómo escala (sin quemarte)" />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {CLASSES_SCALE.map((c) => (
              <div key={c.title} className="est-card cream">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead title="Las clases también son comunidad" />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {CLASSES_COMMUNITY.map((c) => (
              <div key={c.slice(0, 20)} className="est-card">
                <p><Corto t={c} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="De dónde salen las alumnas (el embudo)"
            desc="Cada canal que ya existe alimenta las clases sin trabajo extra."
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {CLASSES_FUNNEL.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <div className="est-callout"><strong>El círculo virtuoso.</strong> <Corto t={CLASSES_FLYWHEEL} /></div>
        </Partes>
      )}

      {/* ══ CLIENTAS ══ */}
      {tab === 'clientas' && (
        <Partes nombre="Clientas" esTitulo={esTitulo}>
          <SectionHead
            kicker="Recompra, referidos y fidelización"
            title="Que cada clienta valga por tres"
          />
          <div className="est-callout" style={{ marginBottom: '2rem' }}><Corto t={LOYALTY_INTRO} /></div>

          <SectionHead title="Los números reales (para decidir sin humo)" />
          <div className="est-stats" style={{ marginBottom: '2rem' }}>
            {LOYALTY_BENCHMARKS.map((b) => (
              <div key={b.label} className="est-stat">
                <div className="value wine">{b.value}</div>
                <div className="label">{b.label}</div>
                <div className="sub">{b.sub}</div>
              </div>
            ))}
          </div>

          <SectionHead
            title="La escalera de la clienta"
            desc="Qué pasa después de cada compra. Cinco pasos, todos por WhatsApp, ninguno automático — por ahora así está bien."
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {LOYALTY_LADDER.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead title="Las reglas del programa AMIGA (y los cumpleaños)" />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {REFERRAL_RULES.map((r) => (
              <div key={r.title} className="est-card">
                <h4>{r.title}</h4>
                <p><Corto t={r.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="El recetario de cupones"
            desc="Cada campaña con su receta exacta. Todos se crean en el módulo Cupones — nada nuevo que aprender."
          />
          <div className="est-grid wide" style={{ marginBottom: '1rem' }}>
            {COUPON_RECIPES.map((r) => (
              <div key={r.name} className="est-card cream">
                <div className="est-card-top">
                  <h4 style={{ letterSpacing: '0.04em' }}>{r.name}</h4>
                </div>
                <p style={{ marginBottom: 8, fontSize: '0.8rem', color: '#8F3B53', fontWeight: 500 }}>{r.when}</p>
                <p><Corto t={r.how} /></p>
              </div>
            ))}
          </div>
          <div style={{ marginBottom: '2rem' }}>
            <Link href="/admin/cupones" className="admin-btn admin-btn-secondary admin-btn-sm">
              Ir a crear cupones →
            </Link>
          </div>

          <SectionHead title="Las 4 reglas de oro de los descuentos" />
          <div className="est-grid wide">
            {COUPON_PRINCIPLES.map((r) => (
              <div key={r.title} className="est-card">
                <h4>{r.title}</h4>
                <p><Corto t={r.body} /></p>
              </div>
            ))}
          </div>
        </Partes>
      )}

      {/* ══ DROPS ══ */}
      {tab === 'drops' && (
        <Partes nombre="Drops" esTitulo={esTitulo}>
          <SectionHead
            kicker="Colecciones limitadas"
            title="Drops: lanzar poco, lanzar fuerte"
            desc="Tu producto es escaso de verdad — cada lanzamiento se trabaja como un evento. Calendario del año:"
          />
          <div className="est-drops" style={{ marginBottom: '2rem' }}>
            {DROP_CALENDAR.map((d) => (
              <div key={d.name} className={`est-drop ${d.name === nextDrop.name ? 'next' : ''}`}>
                <div className="month">{d.monthLabel}{d.name === nextDrop.name ? ' · PRÓXIMO' : ''}</div>
                <div className="name">{d.name}</div>
                <div className="hook">{d.hook}</div>
              </div>
            ))}
          </div>

          <SectionHead title="El paso a paso de cada drop" />
          <div className="est-stages" style={{ marginBottom: '2rem' }}>
            {DROP_STAGES.map((s, i) => (
              <div key={s.stage} className="est-stage">
                <div className="est-stage-head">
                  <span className="num">{i + 1}</span>
                  <div>
                    <div className="stage">{s.stage}</div>
                    <div className="when">{s.when}</div>
                  </div>
                </div>
                <ul>
                  {s.items.map((it) => <li key={it.slice(0, 24)}><Corto t={it} /></li>)}
                </ul>
              </div>
            ))}
          </div>

          <SectionHead
            title="La maquinaria del sitio, paso a paso"
            desc="El sitio ya tiene todo listo para cada drop: countdown en el home, captura VIP y los estados de colección. Así se usa:"
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {DROP_SITE_TOOLS.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead title="Los números reales (para planificar sin humo)" />
          <div className="est-stats">
            {DROP_BENCHMARKS.map((b) => (
              <div key={b.label} className="est-stat">
                <div className="value wine">{b.value}</div>
                <div className="label">{b.label}</div>
                <div className="sub">{b.sub}</div>
              </div>
            ))}
          </div>
        </Partes>
      )}

      {/* ══ CANALES ══ */}
      {tab === 'canales' && (
        <Partes nombre="Canales" esTitulo={esTitulo}>
          <SectionHead
            kicker="Dónde poner la energía"
            title="Los canales, en orden"
            desc="Regla de oro: no sumar un canal nuevo hasta que el anterior funcione. Instagram trae la gente; WhatsApp cierra la venta; el resto multiplica."
          />
          <div className="est-channels">
            {CHANNELS.map((c) => (
              <div key={c.channel} className="est-channel">
                <span className="rank" aria-hidden="true">{c.rank}</span>
                <div className="body">
                  <div className="head">
                    <h4>{c.channel}</h4>
                    <span className="est-badge prio-hold">{c.role}</span>
                  </div>
                  <p className="why"><Corto t={c.why} /></p>
                  <p className="action"><strong>Hacé esto:</strong> <Corto t={c.action} /></p>
                </div>
              </div>
            ))}
          </div>

          <SectionHead
            kicker="Instagram está explotando — que no se escape"
            title="Por qué están funcionando tus reels"
            desc="Reels de 19–20.000 vistas con 2.900 seguidores no son suerte: son señales del algoritmo respondiendo a tu contenido. Esto es lo que está pasando y cómo aprovecharlo."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {IG_WHY_WORKING.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="El checklist del reel que despega"
            desc="Las primeras 24 horas de un reel viral valen más que la semana entera. Cuando uno pase de 5.000 vistas, esto — en orden:"
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {IG_VIRAL_CHECKLIST.map((s, i) => (
              <div key={s.slice(0, 24)} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="detail"><Corto t={s} /></div>
              </div>
            ))}
          </div>

          <SectionHead
            title="La rutina de medición (15 minutos por semana)"
            desc="Con lo gratis alcanza y sobra. Lo importante no es la herramienta: es mirar los mismos números todas las semanas."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {IG_WEEKLY.map((s) => (
              <div key={s.slice(0, 24)} className="est-card">
                <p><Corto t={s} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            kicker="Del canal Google, cuando llegue el momento"
            title="Google Merchant Center"
            desc={MERCHANT_WHY}
          />
          <div className="est-pipeline">
            {MERCHANT_STEPS.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>
        </Partes>
      )}

      {/* ══ NOVEDADES ══ */}
      {tab === 'novedades' && (
        <Partes nombre="Novedades" esTitulo={esTitulo}>
          <SectionHead
            kicker="Investigado en agosto 2026"
            title="Novedades y descubrimientos"
            desc={NOVEDADES_INTRO}
          />

          <SectionHead
            title="Por qué se paga más por algo hecho a mano"
            desc="Y cómo contarlo sin que suene a que lo estás vendiendo."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {NOVEDADES_ARTESANAL.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="4 momentos para armar colecciones propias"
            desc="En vez de competir por la palabra 'crochet', ocupar el momento puntual en el que alguien ya está pensando en comprar. Cada uno puede ser una colección con su propia URL."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {NOVEDADES_CEPS.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="El nombre de la marca y cómo te encuentran"
            desc="Dos preguntas que surgieron: las variantes del nombre mal escrito, y si conviene meter inglés."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {NOVEDADES_SEO.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="Google, la IA y las búsquedas — en profundidad"
            desc="Todo lo que cambió con las respuestas automáticas de Google (AI Overviews) y qué de eso importa de verdad para un sitio chico."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {NOVEDADES_SEO_IA.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="Plan para que te encuentren Google y las IAs — en orden"
            desc="Lo que más rinde primero. Casi nada es técnico: el sitio ya está preparado y lo que falta pasa fuera de él. Investigado el 12/09/2026; detalle y fuentes en research/seo-ia-2026-09.md."
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {SEO_IA_PLAN.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead
            title="Textos listos para copiar"
            desc="Para no arrancar de cero cada vez. Cambiá lo que está entre llaves por lo real."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {SEO_IA_TEMPLATES.map((t) => (
              <div key={t.title} className="est-card">
                <h4>{t.title}</h4>
                <p style={{ whiteSpace: 'pre-line' }}>{t.text}</p>
                <p style={{ fontSize: 12.5, opacity: 0.75 }}>{t.note}</p>
                <CopyButton text={t.text} />
              </div>
            ))}
          </div>

          <SectionHead
            kicker="Instagram y TikTok ya están funcionando"
            title="No hace falta salir a buscar alcance todavía"
            desc={NOVEDADES_MOMENTUM}
          />

          <SectionHead
            title="Dos canales que faltaban"
            desc="No cambian el orden de la parte Dónde vender — se suman."
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {NOVEDADES_CANALES_EXTRA.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            kicker="Para quedarte tranquila"
            title="Uruguay ya compra así"
            desc={NOVEDADES_URUGUAY}
          />

          <SectionHead
            title="Cómo pasar el catálogo a Pinterest"
            desc="Pinterest ya estaba en la parte Dónde vender como canal recomendado — esto es el paso a paso para hacerlo en una tarde."
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {NOVEDADES_PINTEREST_HOWTO.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead
            title="Cómo armar la difusión de WhatsApp"
            desc="El paso a paso en la app — es distinto de un grupo."
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {NOVEDADES_WHATSAPP_HOWTO.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead
            kicker="El boca a boca sigue siendo lo más grande"
            title="Cómo ayudarlo sin depender de que se acuerden"
            desc={NOVEDADES_BOCA_A_BOCA}
          />

          <SectionHead
            kicker="Lo que más mueve la aguja y no cuesta nada"
            title="Fotos: cómo sacarlas bien con el teléfono"
            desc={FOTOS_INTRO}
          />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {FOTOS_LUZ.map((c) => (
              <div key={c.title} className="est-card">
                <h4>{c.title}</h4>
                <p><Corto t={c.body} /></p>
              </div>
            ))}
          </div>

          <SectionHead
            title="Las 5 fotos de cada producto, en este orden"
            desc="Siempre el mismo orden, en los 34. Así la tienda se ve pareja y la clienta sabe dónde mirar."
          />
          <div className="est-pipeline" style={{ marginBottom: '2rem' }}>
            {FOTOS_ORDEN.map((s, i) => (
              <div key={s.step} className="est-pipeline-step">
                <span className="num">{i + 1}</span>
                <div className="step">{s.step}</div>
                <div className="detail"><Corto t={s.detail} /></div>
              </div>
            ))}
          </div>

          <SectionHead title="Los 5 errores que arruinan una foto de tejido" />
          <div className="est-grid wide" style={{ marginBottom: '2rem' }}>
            {FOTOS_ERRORES.map((e) => (
              <div key={e.slice(0, 24)} className="est-card">
                <p><Corto t={e} /></p>
              </div>
            ))}
          </div>

          <SectionHead title="El video de 5 segundos" desc={FOTOS_VIDEO} />
          <SectionHead title="Con qué editar" desc={FOTOS_EDICION} />

          <div className="est-card" style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
            <h4>¿Querés el informe original, con todas las fuentes?</h4>
            <p>Todo lo de arriba es la traducción en criollo. Esto de acá es el texto original completo — con los links a los estudios y los avisos de qué fuente es más o menos confiable — por si lo querés guardar, leer despacio o mandárselo a alguien.</p>
            <CopyReportButton text={NOVEDADES_INFORME_COMPLETO} />
          </div>
        </Partes>
      )}

      {/* ══ RIESGOS ══ */}
      {tab === 'riesgos' && (
        <Partes nombre="Riesgos" esTitulo={esTitulo}>
          <SectionHead
            kicker="Qué puede salir mal"
            title="Riesgos y cómo los cubrimos"
          />
          <div className="est-grid wide">
            {RISKS.map((r) => (
              <div key={r.title} className="est-card">
                <div className="est-card-top">
                  <h4>{r.title}</h4>
                  <span className={`est-badge riesgo-${r.severity}`}>{r.severity === 'alta' ? 'ALTO' : 'MEDIO'}</span>
                </div>
                <p style={{ marginBottom: 8 }}><Corto t={r.detail} /></p>
                <p style={{ fontSize: '0.8rem' }}><strong style={{ color: '#1E8449' }}>La cobertura:</strong> <Corto t={r.mitigation} /></p>
              </div>
            ))}
          </div>
        </Partes>
      )}
    </>
  )
}

/** Copia una plantilla al portapapeles (Novedades → "Textos listos para copiar"). */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="admin-btn admin-btn-secondary admin-btn-sm"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        }).catch(() => {})
      }}
    >
      {copied ? 'Copiado ✓' : 'Copiar'}
    </button>
  )
}
