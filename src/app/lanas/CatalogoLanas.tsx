'use client'

import { useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { dahila } from '@/components/ui/tokens'
import s from './lanas.module.css'
import { normalizar } from './filtros'

// Filtros y visor de colores de /lanas.
//
// Las tarjetas llegan ya renderizadas desde el servidor (page.tsx): todo el
// catálogo sale en el HTML para Google y para quien no tenga JS. Acá solo se
// decide cuáles se ven (hidden, sin desmontar: no se pierde un <details>
// abierto y las fotos de las ocultas no se piden, porque son lazy).
//
// El estado vive en la URL (?tipo=algodon&grosor=fino&temporada=verano&q=bordo)
// para poder compartirlo. Se lee con useSyncExternalStore: en la hidratación
// vale '' (igual que el HTML estático, sin error de hidratación) y enseguida
// toma lo que diga la barra de direcciones. No usa useSearchParams porque en
// una página estática eso manda todo el catálogo a renderizarse en el cliente.

export interface ItemLana {
  id: string
  nombre: string
  grosor: string | null
  temporada: string | null
  /** Nombre, marca, tienda, ficha y tipo, ya normalizado para buscar. */
  texto: string
  /** [nombre, código] de cada color, en el mismo orden que los swatches. */
  colores: [string, string | null][]
  card: ReactNode
}

export interface GrupoLanas {
  fiber: string
  label: string
  intro: ReactNode
  items: ItemLana[]
}

interface Opcion { value: string; label: string }

const GROSOR_OPC: Opcion[] = [
  { value: 'fino', label: 'Fino' },
  { value: 'medio', label: 'Medio' },
  { value: 'grueso', label: 'Grueso' },
  { value: 'muy-grueso', label: 'Muy grueso' },
]
const TEMPORADA_OPC: Opcion[] = [
  { value: 'verano', label: 'Verano' },
  { value: 'invierno', label: 'Invierno' },
]

// Cómo lo escribe la clienta vs. cómo lo publica la lanería.
const SINONIMOS: string[][] = [
  ['bordo', 'bordeaux', 'borgona', 'burdeos', 'vino'],
  ['gris', 'grey', 'gray'],
  ['marron', 'marrom', 'chocolate', 'cafe'],
  ['rosa', 'rosado'],
  ['violeta', 'lila', 'morado', 'purpura'],
  ['blanco', 'blanca', 'blanco optico'],
]

/** Cada palabra buscada, con sus variantes (sinónimos y sin plural). */
function terminos(q: string): string[][] {
  return normalizar(q).split(/\s+/).filter((t) => t.length > 0).map((t) => {
    const alt = new Set([t])
    if (t.length > 4 && t.endsWith('es')) alt.add(t.slice(0, -2))
    if (t.length > 4 && t.endsWith('s')) alt.add(t.slice(0, -1))
    for (const grupo of SINONIMOS) if ([...alt].some((a) => grupo.includes(a))) grupo.forEach((g) => alt.add(g))
    return [...alt]
  })
}
const contiene = (texto: string, alts: string[]) => alts.some((a) => texto.includes(a))

// ── Estado en la URL ────────────────────────────────────────────────
const oyentes = new Set<() => void>()
function suscribir(cb: () => void) {
  oyentes.add(cb)
  window.addEventListener('popstate', cb)
  return () => { oyentes.delete(cb); window.removeEventListener('popstate', cb) }
}
const leerUrl = () => window.location.search
const leerUrlServidor = () => ''

function escribirUrl(cambios: Record<string, string | null>) {
  const p = new URLSearchParams(window.location.search)
  for (const [k, v] of Object.entries(cambios)) {
    if (v) p.set(k, v)
    else p.delete(k)
  }
  const qs = p.toString()
  window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`)
  oyentes.forEach((cb) => cb())
}

interface Filtros { tipo: string | null; grosor: string | null; temporada: string | null }

/** Una lana del catálogo con su texto de búsqueda ya armado (una vez). */
interface Fila { it: ItemLana; fiber: string; todo: string; colores: string[] }

function pasa({ it, fiber, todo }: Fila, f: Filtros, ts: string[][]) {
  if (f.tipo && fiber !== f.tipo) return false
  if (f.grosor && it.grosor !== f.grosor) return false
  if (f.temporada && it.temporada !== f.temporada) return false
  return ts.every((alts) => contiene(todo, alts))
}

/** Colores que coinciden con la búsqueda (índices), para mostrarlos aparte:
 *  muchos quedan escondidos en "Ver N colores más". */
function coloresQueCoinciden({ it, colores }: Fila, ts: string[][]): number[] {
  if (ts.length === 0) return []
  const out: number[] = []
  colores.forEach((t, i) => {
    if (ts.some((alts) => contiene(t, alts)) && ts.every((alts) => contiene(t, alts) || contiene(it.texto, alts))) out.push(i)
  })
  return out
}

// ── Visor ───────────────────────────────────────────────────────────
interface ColorVisor { src: string | null; hex: string | null; nombre: string; codigo: string | null }
interface Visor { lanaId: string; lana: string; colores: ColorVisor[]; i: number }

/** Lee los colores de una lana de sus swatches en el DOM (los pone page.tsx). */
function coloresDe(lanaId: string): { lana: string; colores: ColorVisor[] } | null {
  const art = document.getElementById(`lana-${lanaId}`)
  if (!art) return null
  const colores = [...art.querySelectorAll<HTMLElement>('[data-sw]')].map((el) => ({
    src: el.dataset.src || null,
    hex: el.dataset.hex || null,
    nombre: el.dataset.nombre ?? '',
    codigo: el.dataset.codigo || null,
  }))
  return { lana: art.dataset.lanaNombre ?? '', colores }
}

export default function CatalogoLanas({ grupos }: { grupos: GrupoLanas[] }) {
  const search = useSyncExternalStore(suscribir, leerUrl, leerUrlServidor)
  const params = useMemo(() => new URLSearchParams(search), [search])
  const q = params.get('q') ?? ''
  const tiposValidos = grupos.map((g) => g.fiber)
  const f: Filtros = {
    tipo: tiposValidos.includes(params.get('tipo') ?? '') ? params.get('tipo') : null,
    grosor: GROSOR_OPC.some((o) => o.value === params.get('grosor')) ? params.get('grosor') : null,
    temporada: TEMPORADA_OPC.some((o) => o.value === params.get('temporada')) ? params.get('temporada') : null,
  }
  const ts = useMemo(() => terminos(q), [q])

  const todos = useMemo(() => grupos.flatMap((g) => g.items.map((it): Fila => {
    const colores = it.colores.map(([n, c]) => normalizar(`${n} ${c ?? ''}`))
    return { it, fiber: g.fiber, colores, todo: `${it.texto} ${colores.join(' ')}` }
  })), [grupos])
  const filas = useMemo(() => new Map(todos.map((r) => [r.it.id, r])), [todos])
  const total = todos.length
  const visibles = todos.filter((r) => pasa(r, f, ts))
  const visiblesIds = new Set(visibles.map((v) => v.it.id))
  // Cuántas quedarían eligiendo cada opción, con el resto de los filtros puestos.
  const cuantas = (cambio: Partial<Filtros>) => todos.filter((r) => pasa(r, { ...f, ...cambio }, ts)).length
  const hayFiltros = !!(f.tipo || f.grosor || f.temporada || q)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const [visor, setVisor] = useState<Visor | null>(null)

  function abrir(lanaId: string, i: number) {
    const d = coloresDe(lanaId)
    if (!d || !d.colores[i]) return
    setVisor({ lanaId, lana: d.lana, colores: d.colores, i })
    const dlg = dialogRef.current
    if (dlg && !dlg.open) dlg.showModal()
  }
  function mover(delta: number) {
    setVisor((v) => (v ? { ...v, i: Math.min(v.colores.length - 1, Math.max(0, v.i + delta)) } : v))
  }

  // Un solo manejador para los ~2.000 swatches (vienen del servidor).
  function onClickCatalogo(e: React.MouseEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-sw]')
    if (!el) return
    const lanaId = el.closest<HTMLElement>('[data-lana-id]')?.dataset.lanaId
    if (lanaId) abrir(lanaId, Number(el.dataset.sw))
  }

  const color = visor ? visor.colores[visor.i] : null

  return (
    <>
      <section id="filtros" aria-label="Filtrar lanas" style={{ marginBottom: 28, scrollMarginTop: 96 }}>
        <label htmlFor="buscar-lana" style={etiqueta}>Buscar por nombre o color</label>
        <input
          id="buscar-lana"
          type="search"
          className={s.search}
          value={q}
          onChange={(e) => escribirUrl({ q: e.target.value || null })}
          placeholder="Ej.: bordó, algodón, Pingouin"
          autoComplete="off"
          enterKeyHint="search"
          style={{ maxWidth: 520, marginBottom: 18 }}
        />
        <GrupoChips
          titulo="Tipo"
          id="f-tipo"
          activo={f.tipo}
          opciones={grupos.map((g) => ({ value: g.fiber, label: g.label }))}
          cuenta={(v) => cuantas({ tipo: v })}
          onElegir={(v) => escribirUrl({ tipo: v })}
        />
        <GrupoChips
          titulo="Grosor"
          id="f-grosor"
          activo={f.grosor}
          opciones={GROSOR_OPC}
          cuenta={(v) => cuantas({ grosor: v })}
          onElegir={(v) => escribirUrl({ grosor: v })}
        />
        <GrupoChips
          titulo="Temporada"
          id="f-temporada"
          activo={f.temporada}
          opciones={TEMPORADA_OPC}
          cuenta={(v) => cuantas({ temporada: v })}
          onElegir={(v) => escribirUrl({ temporada: v })}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
          <p role="status" style={{ fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink700, margin: 0 }}>
            {hayFiltros ? `${visibles.length} de ${total} lanas` : `${total} lanas`}
          </p>
          {hayFiltros && (
            <button type="button" className={s.chip} onClick={() => escribirUrl({ tipo: null, grosor: null, temporada: null, q: null })}>
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      {/* Delegación: los que reciben el clic son los <button> de cada color. */}
      <div onClick={onClickCatalogo}>
        {grupos.map((g) => {
          const n = g.items.filter((it) => visiblesIds.has(it.id)).length
          return (
            <section key={g.fiber} aria-labelledby={`f-${g.fiber}`} hidden={n === 0} style={{ marginBottom: 48 }}>
              <h2 id={`f-${g.fiber}`} style={h2}>
                {g.label} <span style={{ fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink500 }}>{n}</span>
              </h2>
              {g.intro}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 20 }}>
                {g.items.map((it) => {
                  const ver = visiblesIds.has(it.id)
                  const fila = filas.get(it.id)
                  const match = ver && fila ? coloresQueCoinciden(fila, ts) : []
                  return (
                    <div key={it.id} hidden={!ver} style={{ display: ver ? 'flex' : undefined, flexDirection: 'column', gap: 8 }}>
                      {match.length > 0 && (
                        <div style={{ background: dahila.cream50, border: `1px solid ${dahila.border}`, borderRadius: 12, padding: '10px 12px' }}>
                          <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink700, margin: '0 0 6px' }}>
                            {match.length === 1 ? 'Color que coincide' : `${match.length} colores que coinciden`} en {it.nombre}:
                          </p>
                          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {match.slice(0, 8).map((i) => {
                              const [nom, cod] = it.colores[i]
                              return (
                                <li key={i}>
                                  <button type="button" className={s.match} aria-haspopup="dialog" onClick={() => abrir(it.id, i)}>
                                    {nom}{cod ? ` · ${cod}` : ''}
                                  </button>
                                </li>
                              )
                            })}
                            {match.length > 8 && (
                              <li style={{ alignSelf: 'center', fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500 }}>y {match.length - 8} más</li>
                            )}
                          </ul>
                        </div>
                      )}
                      {it.card}
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      {hayFiltros && visibles.length === 0 && (
        <div style={{ border: `1px dashed ${dahila.borderStrong}`, borderRadius: 14, padding: '28px 20px', textAlign: 'center', marginBottom: 48 }}>
          <p style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 22, color: dahila.ink900, margin: '0 0 8px' }}>No hay lanas con esos filtros</p>
          <p style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, color: dahila.ink700, margin: '0 0 16px' }}>
            Probá con menos filtros, o contame qué color y qué prenda tenés en mente y te ayudo a conseguirla.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className={s.chip} onClick={() => escribirUrl({ tipo: null, grosor: null, temporada: null, q: null })}>Limpiar filtros</button>
            <Link href="/encargo#armar" className={s.chip} style={{ textDecoration: 'none' }}>Contarte qué busco</Link>
          </div>
        </div>
      )}

      {hayFiltros && visibles.length > 0 && (
        <p style={{ margin: '0 0 48px' }}>
          <a href="#filtros" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900, textUnderlineOffset: 3 }}>
            ↑ Cambiar los filtros
          </a>
        </p>
      )}

      <dialog
        ref={dialogRef}
        className={s.dialog}
        aria-labelledby="visor-titulo"
        onClose={() => setVisor(null)}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') mover(1)
          else if (e.key === 'ArrowLeft') mover(-1)
        }}
      >
        {visor && color && (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <h2 id="visor-titulo" style={{ fontFamily: dahila.fontDisplay, fontWeight: 400, fontSize: 22, lineHeight: 1.2, color: dahila.ink900, margin: 0 }}>
                  {color.nombre}
                </h2>
                <p style={{ fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink500, margin: '4px 0 0' }}>
                  {color.codigo ? `Código ${color.codigo} · ` : ''}{visor.lana}
                </p>
              </div>
              <button type="button" className={s.iconBtn} aria-label="Cerrar" onClick={() => dialogRef.current?.close()}>×</button>
            </div>
            {/* La foto del color es la misma que la del swatch (320 px, ya
                descargada): verla en grande no baja nada nuevo. */}
            <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', maxWidth: 320, alignSelf: 'center', borderRadius: 12, overflow: 'hidden', background: color.hex || dahila.cream100 }}>
              {color.src && (
                <Image
                  key={color.src}
                  src={color.src}
                  alt={`Color ${color.nombre} de la lana ${visor.lana}`}
                  fill
                  sizes="320px"
                  quality={82}
                  unoptimized={color.src.startsWith('/lanas/')}
                  style={{ objectFit: 'cover' }}
                />
              )}
            </div>
            {visor.colores.length > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <button type="button" className={s.iconBtn} aria-label="Color anterior" disabled={visor.i === 0} onClick={() => mover(-1)}>‹</button>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink500 }}>{visor.i + 1} de {visor.colores.length}</span>
                <button type="button" className={s.iconBtn} aria-label="Color siguiente" disabled={visor.i === visor.colores.length - 1} onClick={() => mover(1)}>›</button>
              </div>
            )}
            <Link href={`/encargo?lana=${encodeURIComponent(visor.lanaId)}&color=${encodeURIComponent(visor.colores[visor.i]?.nombre ?? '')}#armar`} style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '0 20px', borderRadius: 999,
              background: dahila.ink900, color: '#fff', textDecoration: 'none', fontFamily: dahila.fontSans, fontSize: 13,
              fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase',
            }}>Encargar en este color</Link>
            <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500, margin: 0, textAlign: 'center' }}>
              Este color ya va marcado en el armador. Podés sumar hasta 3.
            </p>
          </div>
        )}
      </dialog>
    </>
  )
}

function GrupoChips({ titulo, id, activo, opciones, cuenta, onElegir }: {
  titulo: string
  id: string
  activo: string | null
  opciones: Opcion[]
  cuenta: (v: string | null) => number
  onElegir: (v: string | null) => void
}) {
  return (
    <div role="group" aria-labelledby={id} style={{ marginBottom: 14 }}>
      <p id={id} style={etiqueta}>{titulo}</p>
      <div className={s.rail}>
        <button type="button" className={s.chip} aria-pressed={activo === null} onClick={() => onElegir(null)}>
          Todas <span className={s.count}>{cuenta(null)}</span>
        </button>
        {opciones.map((o) => {
          const n = cuenta(o.value)
          const on = activo === o.value
          return (
            <button
              key={o.value}
              type="button"
              className={s.chip}
              aria-pressed={on}
              disabled={n === 0 && !on}
              onClick={() => onElegir(on ? null : o.value)}
            >
              {o.label} <span className={s.count}>{n}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const etiqueta: React.CSSProperties = {
  display: 'block', fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase',
  color: dahila.ink500, margin: '0 0 8px',
}
const h2: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 26, color: dahila.ink900, margin: '0 0 6px', scrollMarginTop: 96,
}
