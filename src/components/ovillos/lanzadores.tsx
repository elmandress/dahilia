'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Icon } from '../ui/Primitives'
import { Ovillo, sinMovimiento, traer, useRodar, type Color, type Gesto, type Viaje } from './Ovillo'
import { Hilo } from './Hilo'
import { ASOMADO, esNota, hayTexto } from './notas'
import { Tejiendo } from './Tejiendo'
import { NOMBRE } from '@/lib/asistente/nombre.mjs'

/** Lo que los ovillos reciben del chat. La charla es una sola: se ve en el canasto o en el panel. */
export type Chat = {
  ruta: string; espera: boolean; abierto: boolean; hayCharla: boolean
  /** Cambia con cada respuesta: para el saltito. */
  cuantos: number
  titulo: string; opciones: { t: string; decir: string }[]
  /** En una prenda: qué es y si se puede hacer distinta. `corto` es lo que dice el cartel de la esquina. */
  dice: string; corto: string
  abrir: () => void; cerrar: () => void; decir: (t: string) => void; pedirFoto: () => void
  /** Lo último que preguntó y lo que se le contestó, para mostrar en el lugar. */
  ultimo: ReactNode; seguir: ReactNode; aviso: string
}

const VISTO = 'dahila_ovillo', NO = 'dahila_ovillo_no', CRUZ = 'dahila_ovillo_x'
const esta = (k: string) => { try { return sessionStorage.getItem(k) === '1' } catch { return false } }
const anotar = (k: string) => { try { sessionStorage.setItem(k, '1') } catch { /* sin memoria: vuelve a entrar en la próxima página */ } }

/** El saltito cuando llega la respuesta. */
function useLlego(cuantos: number, espera: boolean) {
  const [antes, setAntes] = useState(cuantos), [salta, setSalta] = useState(false)
  if (!espera && cuantos !== antes) { setAntes(cuantos); setSalta(true) }
  useEffect(() => { if (!salta) return; const t = setTimeout(() => setSalta(false), 700); return () => clearTimeout(t) }, [salta])
  return salta
}
function Escribir({ chat, alEscribir, alSalir, chico = false }: { chat: Chat; alEscribir?: (t: string) => void; alSalir?: () => void; chico?: boolean }) {
  const [t, setT] = useState('')
  return (
    <form className="ov-campo" onSubmit={(e) => { e.preventDefault(); if (!t.trim() || chat.espera) return; chat.decir(t); setT(''); alEscribir?.(''); if (window.innerWidth < 720) (document.activeElement as HTMLElement | null)?.blur() }}>
      <input value={t} onChange={(e) => { setT(e.target.value); alEscribir?.(e.target.value) }} onBlur={alSalir} maxLength={500} aria-label={`Contale a ${NOMBRE}, el asistente con IA, qué buscás`} placeholder={chat.hayCharla && !chico ? 'Seguí contándome' : 'Contame qué buscás'} autoComplete="off" enterKeyHint="send" />
      {!chico && <button type="button" className="ov-camara" aria-label="Buscar con una foto" disabled={chat.espera} onClick={chat.pedirFoto}><Icon name="camera" size={22} /></button>}
      <button type="submit" className="ov-ir" aria-label="Preguntar" disabled={chat.espera || !t.trim()}><Flecha /></button>
    </form>
  )
}
const Flecha = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
const Cruz = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
/** Una hebra que se dibuja sola, de punta a punta. */
function Dibujado({ d, ms, demora = 0, color, grueso, puntadas }: { d: string; ms: number; demora?: number; color?: Color; grueso?: number; puntadas?: boolean }) {
  const id = useId()
  return (<>
    <mask id={id} maskUnits="userSpaceOnUse" x="-20" y="-20" width="2000" height="400"><path d={d} pathLength={1} className="ov-traza" style={{ animationDuration: `${ms}ms`, animationDelay: `${demora}ms` }} /></mask>
    <g mask={`url(#${id})`}><Hilo d={d} color={color} grueso={grueso} puntadas={puntadas} /></g>
  </>)
}

/* ---------- El de la esquina ---------- */
/** Si no pasa nada por un rato, se duerme; con el primer movimiento se despierta. */
function useSueno(activo: boolean) {
  const [duerme, setDuerme] = useState(false)
  useEffect(() => {
    if (!activo || sinMovimiento()) return
    let t: ReturnType<typeof setTimeout> | undefined, ultimo = 0
    const vive = () => {
      const ahora = Date.now()
      if (ahora - ultimo < 1000) return
      ultimo = ahora; setDuerme(false); clearTimeout(t)
      t = setTimeout(() => { ultimo = 0; traer('duerme').then(() => setDuerme(true)) }, 45_000)
    }
    vive()
    const que = ['pointermove', 'pointerdown', 'scroll', 'keydown'] as const
    que.forEach((e) => window.addEventListener(e, vive, { passive: true }))
    return () => { clearTimeout(t); que.forEach((e) => window.removeEventListener(e, vive)); setDuerme(false) }
  }, [activo])
  return duerme
}
const AFUERA = -130, CELU = 720, CABEZAL = 72
/** En el celular, en la portada, el ovillo va sobre la foto (EnLaFoto). El de la esquina espera a que los botones hayan quedado arriba. */
function usePasoLaPortada(ruta: string) {
  const [paso, setPaso] = useState(false)
  useEffect(() => {
    const mirar = () => {
      const botones = window.innerWidth <= CELU ? document.querySelector('.sim-portada-va') : null
      setPaso(!botones || botones.getBoundingClientRect().bottom <= CABEZAL)
    }
    const ya = setTimeout(mirar, 60)
    window.addEventListener('scroll', mirar, { passive: true }); window.addEventListener('resize', mirar)
    return () => { clearTimeout(ya); window.removeEventListener('scroll', mirar); window.removeEventListener('resize', mirar) }
  }, [ruta])
  return paso
}
/** ¿El cartel caería sobre un botón (talle, comprar), un campo o un título? `ov1` es la caja del ovillo. */
function tapaAlgo(ov1: HTMLElement | null) {
  if (!ov1) return true
  const o = ov1.getBoundingClientRect(), ancho = window.innerWidth, aire = 6
  if (o.left < 0 || pisa(o.left + 6, o.bottom - 80, o.left + 78, o.bottom - 4)) return true
  const x1 = o.left + 74 - aire, x2 = o.left + 74 + Math.min(286, ancho - (ancho <= CELU ? 92 : 166)) + aire, y2 = o.bottom - 6 + aire, y1 = y2 - 158 - aire
  if (esNota(window.location.pathname) && textoEnNota(x1, y1, x2, y2)) return true
  return [...document.querySelectorAll<HTMLElement>('main button, main input, main select, main textarea, main h1, main h2, main a')].some((el) => {
    const r = el.getBoundingClientRect()
    if (!r.width || r.bottom <= y1 || r.top >= y2 || r.right <= x1 || r.left >= x2) return false
    // De los enlaces cuentan los que son botones: ni las fotos ni los que van dentro de un texto.
    return el.tagName !== 'A' || (r.height >= 40 && !el.querySelector('img'))
  })
}
/** Lo que no se tapa: botones, campos, títulos y enlaces que son botones. */
const TOCAR = 'main button, main input, main select, main textarea, main h1, main h2, main h3, main a, main summary, .cart-sticky-bar'
function pisa(x1: number, y1: number, x2: number, y2: number) {
  return [...document.querySelectorAll<HTMLElement>(TOCAR)].some((el) => {
    const r = el.getBoundingClientRect()
    if (!r.width || r.bottom <= y1 || r.top >= y2 || r.right <= x1 || r.left >= x2) return false
    if (el.tagName === 'A') return r.height >= 40 && !el.querySelector('img')
    return !el.closest('.ov1') && !el.querySelector('img')
  })
}
const textoEnNota = (left: number, top: number, right: number, bottom: number) => hayTexto({ left, top, right, bottom }, document.querySelectorAll('.blog-article, footer'))
/**
 * Con la página quieta, si el ovillo quedó sobre un botón, un campo o un título
 * se corre hacia arriba lo justo. Si no hay lugar, se asoma desde el borde.
 * En las notas tampoco tapa el texto: se guarda en el margen apenas lo va a
 * pisar, sin esperar a que la página pare, y no anda saltando para arriba.
 */
function useCorrerse(activo: boolean, ov1: { current: HTMLElement | null }, ruta: string): [number, number] {
  const [corre, setCorre] = useState<[number, number]>([0, 0]), ahora = useRef(corre)
  useEffect(() => {
    if (!activo) return
    let t: ReturnType<typeof setTimeout>, cuadro = 0
    const nota = esNota(ruta)
    const poner = (x: number, y: number) => { if (ahora.current[0] !== x || ahora.current[1] !== y) { ahora.current = [x, y]; setCorre([x, y]) } }
    const mirar = (parada = true) => {
      const el = ov1.current
      if (!el || el.dataset.abierto) return
      // La caja sin correr: el borde de abajo cambia con la barra de compra.
      const abajo = window.innerHeight - (parseFloat(getComputedStyle(el).bottom) || 14), x = el.offsetLeft
      const libre = (y: number) => !pisa(x + 6, abajo - 80 + y, x + 78, abajo - 4 + y) && !(nota && textoEnNota(x + 6, abajo - 80 + y, x + 82, abajo - 2 + y))
      if (nota) { if (!libre(0)) poner(ASOMADO, 0); else if (parada) poner(0, 0); return }
      if (ahora.current[0] === 0 && libre(ahora.current[1])) { if (ahora.current[1] && libre(0)) poner(0, 0); return }
      for (let y = 0; y >= -200; y -= 10) if (libre(y)) { poner(0, y); return }
      poner(window.innerWidth < 390 ? -66 : -60, 0) // queda asomado en el margen, sin tocar lo de al lado
    }
    const mueve = () => {
      clearTimeout(t); t = setTimeout(mirar, 220)
      if (nota && ahora.current[0] === 0 && !cuadro) cuadro = requestAnimationFrame(() => { cuadro = 0; mirar(false) })
    }
    mueve()
    window.addEventListener('scroll', mueve, { passive: true }); window.addEventListener('resize', mueve); document.addEventListener('click', mueve)
    return () => { clearTimeout(t); cancelAnimationFrame(cuadro); window.removeEventListener('scroll', mueve); window.removeEventListener('resize', mueve); document.removeEventListener('click', mueve) }
  }, [activo, ov1, ruta])
  return activo ? corre : [0, 0]
}
/** El ovillo de la portada en el celular: rueda hasta quedar abajo a la izquierda de la foto. */
export function EnLaFoto({ chat }: { chat: Chat }) {
  const [donde, setDonde] = useState<HTMLElement | null>(null), [llego, setLlego] = useState(false)
  useEffect(() => {
    const mirar = () => setDonde(window.innerWidth <= CELU ? document.querySelector<HTMLElement>('.sim-pase') : null)
    const ya = setTimeout(mirar, 60)
    window.addEventListener('resize', mirar)
    return () => { clearTimeout(ya); window.removeEventListener('resize', mirar) }
  }, [chat.ruta])
  const [pieza, bola] = useRodar(donde && !llego ? { de: AFUERA, a: 0, ms: 1150, demora: 500 } : null, 84, 'rosa', () => setLlego(true))
  if (!donde || (esta(NO) && !chat.hayCharla)) return null
  return createPortal(
    <div className="ov1 ov1--foto">
      <span ref={pieza} className="ov1-bola">
        <button type="button" aria-expanded={chat.abierto} aria-label={`${NOMBRE}, asistente con inteligencia artificial`} onClick={chat.abrir}>
          <Ovillo gesto={llego ? 'quieto' : 'rueda'} lado={84} caja={bola} sigue />
          {llego && <span className="ov-ia" aria-hidden="true">{NOMBRE}, IA</span>}
        </button>
      </span>
    </div>, donde)
}
/**
 * Entra rodando apenas se abre la página. El cartelito sale después, con un cartelito para
 * escribirle ahí mismo. Después queda solo, y en cada prenda nueva cuenta una frase de esa. Cuando el canasto está a la vista
 * (`enCanasto`) se va rodando, y vuelve cuando el canasto pasó.
 */
export function Rueda({ chat, enCanasto }: { chat: Chat; enCanasto: boolean }) {
  const [entro, setEntro] = useState(() => esta(VISTO) || chat.hayCharla), [noQuiere, setNoQuiere] = useState(() => esta(NO))
  const [lugar, setLugar] = useState<'fuera' | 'yendo' | 'dentro' | 'saliendo'>('fuera')
  const [cartel, setCartel] = useState(() => !entro), usando = useRef(false)
  const [libre, setLibre] = useState(false), ov1 = useRef<HTMLDivElement>(null), paso = usePasoLaPortada(chat.ruta)
  const [escrito, setEscrito] = useState(''), salta = useLlego(chat.cuantos, chat.espera)
  // El ovillo está desde el principio; el cartel espera a que haya mirado un poco.
  const [listo, setListo] = useState(false)
  useEffect(() => {
    if (entro || !paso) return
    const entrar = () => { setEntro(true); setListo(true); anotar(VISTO) }
    const baja = () => { if (window.scrollY > 260) entrar() }
    const t = setTimeout(entrar, 5000), ya = setTimeout(baja, 1600)
    window.addEventListener('scroll', baja, { passive: true })
    return () => { clearTimeout(t); clearTimeout(ya); window.removeEventListener('scroll', baja) }
  }, [entro, paso])
  // En cada prenda nueva dice una frase de esa, con el lugar libre: hasta tres por visita, y ninguna más si lo cerró.
  const contadas = useRef(new Set<string>()), { corto, ruta } = chat
  useEffect(() => {
    if (!corto || contadas.current.has(ruta) || contadas.current.size >= 3) return
    const t = setTimeout(() => { contadas.current.add(ruta); if (!esta(CRUZ) && !esta(NO)) { setEntro(true); anotar(VISTO); setListo(true); setLibre(false); setCartel(true) } }, 4500)
    return () => clearTimeout(t)
  }, [corto, ruta])
  const quiere = paso && !enCanasto && (!noQuiere || chat.hayCharla)
  if (quiere && lugar === 'fuera') setLugar('yendo')
  if (!quiere && lugar === 'dentro') setLugar('saliendo')
  const viaje: Viaje | null = lugar === 'yendo' ? { de: AFUERA, a: 0, ms: 1150 } : lugar === 'saliendo' ? { de: 0, a: AFUERA, ms: 520 } : null
  const [pieza, bola] = useRodar(viaje, 84, 'rosa', () => setLugar((l) => (l === 'yendo' ? 'dentro' : 'fuera')))
  // Si no lo usa, el cartel se guarda solo y queda el ovillo.
  const puede = cartel && listo && lugar === 'dentro' && !chat.abierto && !chat.hayCharla, abierto = puede && libre
  // Se abre con la página quieta y el lugar libre. Si al bajar va a caer sobre un botón, se guarda y queda el ovillo solo.
  useEffect(() => {
    if (!puede) return
    let quieta: ReturnType<typeof setTimeout>
    const abrir = () => { if (!tapaAlgo(ov1.current)) setLibre(true) }
    const mueve = () => {
      if (libre) { if (!usando.current && tapaAlgo(ov1.current)) { setCartel(false); setLibre(false) } return }
      clearTimeout(quieta); quieta = setTimeout(abrir, 350)
    }
    mueve()
    window.addEventListener('scroll', mueve, { passive: true }); window.addEventListener('resize', mueve)
    return () => { clearTimeout(quieta); window.removeEventListener('scroll', mueve); window.removeEventListener('resize', mueve) }
  }, [puede, libre])
  useEffect(() => {
    if (!abierto) return
    const t = setTimeout(() => { if (!usando.current) setCartel(false) }, 14_000)
    return () => clearTimeout(t)
  }, [abierto])
  const [cx, cy] = useCorrerse((lugar === 'dentro' || (lugar === 'yendo' && esNota(chat.ruta))) && !chat.abierto, ov1, chat.ruta)
  // Al pasarle el cursor por arriba, un saltito.
  const [brinca, setBrinca] = useState(false)
  useEffect(() => { if (!brinca) return; const t = setTimeout(() => setBrinca(false), 640); return () => clearTimeout(t) }, [brinca])
  const duerme = useSueno(lugar === 'dentro' && !abierto && !chat.espera && !chat.abierto)
  const gesto: Gesto = lugar !== 'dentro' ? 'rueda' : salta || brinca ? 'llega' : chat.espera ? 'teje' : escrito ? 'mira' : duerme ? 'duerme' : 'quieto'
  if (lugar === 'fuera') return null
  return (
    <div ref={ov1} className="ov1" data-abierto={abierto || undefined} data-ruta={chat.ruta} style={cx || cy ? { transform: `translate(${cx}px, ${cy}px)` } : undefined}>
      {abierto && (
        <div className="ov1-cartel" onFocus={() => { usando.current = true }}>
          <b>{chat.corto || '¿Te ayudo a elegir?'}</b>
          <button type="button" className="ov-cerrar" aria-label="Cerrar" onClick={() => { setCartel(false); anotar(CRUZ) }}><Cruz /></button>
          <Escribir chat={{ ...chat, decir: (t) => { setCartel(false); chat.abrir(); chat.decir(t) } }} alEscribir={setEscrito} alSalir={() => { usando.current = false }} chico />
          <small>{NOMBRE}, asistente con IA <button type="button" onClick={() => { setCartel(false); setNoQuiere(true); anotar(NO) }}>No, gracias</button></small>
        </div>
      )}
      {abierto && (
        <svg className="ov1-hilo" width="300" height="130" viewBox="0 0 300 130" aria-hidden="true">
          <Dibujado d="M52 119C70 124 76 112 80 78C83 50 84 41 98 40.5C126 39 142 42 166 40.5C196 39 214 42 236 40.5" ms={1100} demora={260} />
        </svg>
      )}
      <span ref={pieza} className="ov1-bola">
        <button type="button" aria-expanded={chat.abierto} aria-label={`${NOMBRE}, asistente con inteligencia artificial`} onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !sinMovimiento()) setBrinca(true) }} onClick={() => { if (chat.abierto) chat.cerrar(); else if (chat.hayCharla || abierto || tapaAlgo(ov1.current)) chat.abrir(); else { setListo(true); setLibre(true); setCartel(true) } }}>
          <Ovillo gesto={gesto} lado={84} caja={bola} sigue cuadro={gesto === 'mira' ? 0.55 + Math.min(1, escrito.length / 26) * 0.45 : undefined} />
          {lugar === 'dentro' && !abierto && <span className="ov-ia" aria-hidden="true">{NOMBRE}, IA</span>}
        </button>
      </span>
    </div>
  )
}

/* ---------- El canasto, al bajar ---------- */
const COLORES: Color[] = ['celeste', 'rosa', 'mostaza']
const pildora = (w: number, h: number, m = 2) => { const r = (h - 2 * m) / 2, x = m + r; return `M${x} ${m}H${w - x}A${r} ${r} 0 0 1 ${w - x} ${h - m}H${x}A${r} ${r} 0 0 1 ${x} ${m}` }
/**
 * Tres ovillos que llegan rodando y duermen. Se escribe o se toca uno: salta,
 * se despierta y teje con su color hasta que llega la respuesta, ahí mismo.
 */
export function Canasto({ chat, enTienda }: { chat: Chat; enTienda: boolean }) {
  const caja = useRef<HTMLDivElement>(null), campo = useRef<HTMLDivElement>(null)
  const [ve, setVe] = useState(false), [cual, setCual] = useState(1), [llegaron, setLlegaron] = useState(0), [escrito, setEscrito] = useState(''), [m, setM] = useState<[number, number] | null>(null)
  const salta = useLlego(chat.cuantos, chat.espera)
  useEffect(() => {
    const el = caja.current
    if (!el) return
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVe(true); o.disconnect(); COLORES.forEach((c) => { traer('duerme', c); traer('llega', c); traer('teje', c) }) } }, { threshold: 0.35 })
    o.observe(el)
    return () => o.disconnect()
  }, [])
  useLayoutEffect(() => {
    const el = campo.current
    if (!el) return
    const o = new ResizeObserver(() => setM([el.offsetWidth, el.offsetHeight]))
    o.observe(el); return () => o.disconnect()
  }, [])
  const decir = (t: string) => { if (!chat.espera) chat.decir(t) }
  const hay = chat.hayCharla || chat.espera
  return (
    <section ref={caja} className="ov5" aria-label={`${NOMBRE}, asistente con IA`}>
      <h2>{chat.titulo}</h2>
      {chat.dice && <p className="ov5-dice">{chat.dice}</p>}
      <div ref={campo} className="ov5-campo">
        <Escribir chat={{ ...chat, decir }} alEscribir={setEscrito} />
        {m && ve && <svg className="ov5-costura" width={m[0]} height={m[1]} aria-hidden="true"><Dibujado d={pildora(...m)} ms={1900} demora={500} grueso={3.6} puntadas /></svg>}
      </div>
      <p className="ov5-o">o tocá un ovillo</p>
      <div className="ov5-canasto">
        {chat.opciones.slice(0, 3).map((o, i) => {
          const activo = cual === i && hay, mirando = !!escrito && !chat.espera
          return (
            <Uno key={i} i={i} color={COLORES[i]} texto={o.t} ve={ve} todos={llegaron >= 3} elegido={activo}
              gesto={chat.espera ? (activo ? 'teje' : 'mira') : salta && activo ? 'llega' : mirando ? 'mira' : activo ? 'quieto' : null}
              // Mientras uno teje, los otros dos lo miran. Mientras se escribe, los tres miran el campo.
              mira={chat.espera ? (i < cual ? 1 : 0) : 0.5 + (1 - i) * 0.22 + (Math.min(1, escrito.length / 30) - 0.5) * 0.3}
              alLlegar={() => setLlegaron((n) => n + 1)}
              onClick={() => { if (chat.espera) return; setCual(i); setTimeout(() => decir(o.decir), sinMovimiento() ? 0 : 520) }} />
          )
        })}
      </div>
      {(hay || chat.aviso) && (
        <div className="ov-respuesta" aria-live="polite" data-clarity-mask="true">
          {chat.aviso && <p className="ov-aviso">{chat.aviso}</p>}
          {chat.ultimo}
          {chat.espera && <Tejiendo caja={caja} color={COLORES[cual]} />}
          {!chat.espera && chat.seguir}
          {!chat.espera && chat.hayCharla && <button type="button" className="ov-toda" onClick={chat.abrir}>Ver toda la charla</button>}
        </div>
      )}
      <p className="ov-nota">Te contesta {NOMBRE}, una IA, y puede equivocarse. {enTienda ? 'Si preferís mirar vos, seguí bajando.' : <>¿Preferís mirar vos? <Link href="/tienda">Ver todas las prendas</Link></>}</p>
    </section>
  )
}
function Uno({ i, color, texto, ve, todos, elegido, gesto: pedido, mira, alLlegar, onClick }: { i: number; color: Color; texto: string; ve: boolean; todos: boolean; elegido: boolean; gesto: Gesto | null; mira: number; alLlegar: () => void; onClick: () => void }) {
  const [llego, setLlego] = useState(false), [salto, setSalto] = useState(false), [encima, setEncima] = useState(false)
  const [pieza, bola] = useRodar(ve && !llego ? { de: 420, a: 0, ms: 1050 - i * 60, demora: i * 260 } : null, 92, color, () => { setLlego(true); alLlegar() })
  // El del medio abre los ojos cuando ya llegaron todos: así se entiende que se pueden tocar.
  const gesto: Gesto = !llego ? 'rueda' : salto ? 'llega' : pedido ?? (encima || (i === 1 && todos) ? 'quieto' : 'duerme')
  return (
    <button type="button" className="ov5-uno" data-elegido={elegido || undefined} data-salta={salto || undefined} style={{ visibility: ve ? 'visible' : 'hidden' }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setEncima(true) }} onPointerLeave={() => setEncima(false)} onFocus={() => setEncima(true)} onBlur={() => setEncima(false)}
      onClick={() => { setSalto(true); setTimeout(() => setSalto(false), 640); onClick() }}>
      <span ref={pieza} className="ov5-bola"><Ovillo gesto={gesto} color={color} lado={92} caja={bola} sigue cuadro={gesto === 'mira' ? Math.max(0, Math.min(1, mira)) : undefined} /></span>
      <b>{texto}</b>
      {elegido && <svg width="84" height="10" viewBox="0 0 84 10" aria-hidden="true"><Dibujado d="M4 5C18 3 28 7 42 5S66 3 80 5" ms={420} color={color} grueso={3.4} /></svg>}
    </button>
  )
}

/** Avisa si el canasto está a la vista, para que el de la esquina le deje el lugar. */
export function useALaVista(el: HTMLElement | null) {
  const [ve, setVe] = useState(false)
  useEffect(() => {
    if (!el) return
    const o = new IntersectionObserver(([e]) => setVe(e.isIntersecting), { rootMargin: '-12% 0px -12% 0px' })
    o.observe(el)
    return () => { o.disconnect(); setVe(false) }
  }, [el])
  return ve
}
