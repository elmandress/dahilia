'use client'

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

export type Gesto = 'quieto' | 'mira' | 'teje' | 'llega' | 'duerme' | 'rueda'
export type Color = 'rosa' | 'celeste' | 'mostaza'
/** cuadros de cada tira y cuántos segundos dura una vuelta */
const TIRA: Record<Gesto, [number, number]> = { quieto: [16, 2.6], mira: [11, 0], teje: [12, 1], llega: [10, 0.62], duerme: [1, 0], rueda: [16, 0] }
const COLA: Record<Color, string> = { rosa: '', celeste: '-cel', mostaza: '-mos' }
const url = (g: Gesto, c: Color) => `/pj/o/${g}${COLA[c]}.webp`
const listas = new Map<string, Promise<void>>()
export function traer(g: Gesto, c: Color = 'rosa') {
  const u = url(g, c)
  if (!listas.has(u)) listas.set(u, new Promise((ok) => { const im = new Image(); im.onload = im.onerror = () => ok(); im.src = u }))
  return listas.get(u)!
}
export const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * El ovillo: una tira de cuadros ya dibujados en 3D. No gasta batería ni
 * depende de la placa del celular. `cuadro` (0 a 1) lo maneja quien lo usa:
 * para que mire lo que se escribe o para rodar. `lado` es el recuadro; la bola
 * ocupa dos tercios.
 */
export function Ovillo({ gesto: pedido, color = 'rosa', lado, cuadro, caja, sigue = false }: { gesto: Gesto; color?: Color; lado: number; cuadro?: number; caja?: RefObject<HTMLSpanElement | null>; /** Quieto, sigue con la mirada al cursor o al dedo. */ sigue?: boolean }) {
  const propia = useRef<HTMLSpanElement>(null), bola = caja ?? propia
  const mirando = useMirada(bola, sigue && pedido === 'quieto', color)
  const gesto: Gesto = mirando ? 'mira' : pedido
  // Se cambia de gesto recién cuando la tira bajó: si no, parpadea.
  const [g, setG] = useState<Gesto>(gesto)
  useEffect(() => { let va = true; traer(gesto, color).then(() => { if (va) setG(gesto) }); return () => { va = false } }, [gesto, color])
  const [n, dura] = TIRA[g]
  return (
    <span
      ref={bola} key={g === 'llega' ? 'llega' : 'sigue'} aria-hidden="true" className="ov" data-gesto={g}
      style={{
        width: lado, height: lado, backgroundImage: `url("${url(g, color)}")`, backgroundSize: `${n * 100}% 100%`,
        ...(dura ? { animation: `ov-pasa ${dura}s steps(${n}) ${g === 'llega' ? '1 forwards' : 'infinite'}`, '--ov-fin': `${(n / Math.max(1, n - 1)) * 100}%` } as React.CSSProperties : {}),
        ...(cuadro !== undefined && !dura ? { backgroundPositionX: `${(Math.round(cuadro * (n - 1)) / Math.max(1, n - 1)) * 100}%` } : {}),
      }}
    />
  )
}

/** A dónde mira, de 0 (izquierda) a 1 (derecha), y cuánto levanta la vista en px. `dx` y `dy` van del ovillo al cursor. */
export function haciaDonde(dx: number, dy: number): [number, number] {
  const ancho = Math.abs(dy) + 90
  return [0.5 + 0.5 * (dx / Math.hypot(dx, ancho)), 3 * (dy / Math.hypot(dy, 260))]
}
/**
 * Sigue con la mirada al cursor; en el celular, al dedo mientras toca o baja la
 * página. Con el cursor quieto un rato vuelve a lo suyo. Mueve el dibujo a mano,
 * sin volver a armar nada, y con movimiento reducido no hace nada.
 */
function useMirada(bola: RefObject<HTMLSpanElement | null>, activo: boolean, color: Color) {
  const [mira, setMira] = useState(false)
  useEffect(() => {
    if (!activo || sinMovimiento()) return
    let id = 0, x = 0.5, y = 0, cx = 0, cy = 0, lejos = true, basta: ReturnType<typeof setTimeout> | undefined
    const paso = () => {
      id = 0
      const el = bola.current, r = el?.getBoundingClientRect()
      if (!el || !r?.width) return
      const [ax, ay] = lejos ? [0.5, 0] : haciaDonde(cx - (r.left + r.width / 2), cy - (r.top + r.height / 2))
      x += (ax - x) * 0.22; y += (ay - y) * 0.22
      el.style.backgroundPositionX = `${Math.round(x * 10) * 10}%`
      el.style.transform = Math.abs(y) < 0.15 ? '' : `translateY(${y.toFixed(1)}px)`
      if (Math.abs(ax - x) > 0.01 || Math.abs(ay - y) > 0.1) id = requestAnimationFrame(paso)
      else if (lejos) setMira(false)
    }
    const seguir = (e: PointerEvent) => {
      cx = e.clientX; cy = e.clientY; lejos = false
      traer('mira', color) // la tira baja una sola vez, y recién cuando hace falta
      setMira(true)
      if (!id) id = requestAnimationFrame(paso)
      clearTimeout(basta)
      basta = setTimeout(() => { lejos = true; if (!id) id = requestAnimationFrame(paso) }, e.pointerType === 'mouse' ? 3500 : 1600)
    }
    window.addEventListener('pointermove', seguir, { passive: true }); window.addEventListener('pointerdown', seguir, { passive: true })
    const el = bola.current
    return () => {
      window.removeEventListener('pointermove', seguir); window.removeEventListener('pointerdown', seguir)
      clearTimeout(basta); cancelAnimationFrame(id); setMira(false); if (el) el.style.transform = ''
    }
  }, [activo, bola, color])
  return activo && mira
}

export type Viaje = { de: number; a: number; ms: number; demora?: number }
/** Lo lleva rodando de un lado a otro: cada píxel que avanza son los grados que gira. En px; 0 es su lugar. */
export function useRodar(viaje: Viaje | null, lado: number, color: Color, alLlegar: () => void) {
  const pieza = useRef<HTMLSpanElement>(null), bola = useRef<HTMLSpanElement>(null), fin = useRef(alLlegar)
  const { de = 0, a = 0, ms = 0, demora = 0 } = viaje ?? {}, va = !!viaje
  useEffect(() => { fin.current = alLlegar })
  useLayoutEffect(() => {
    const p = pieza.current
    if (!va || !p) return
    if (sinMovimiento()) { p.style.transform = a ? `translateX(${a}px)` : ''; fin.current(); return }
    p.style.transform = de ? `translateX(${de}px)` : ''
    let id = 0, sigue = true
    const vuelta = Math.PI * lado * 0.684
    traer('rueda', color).then(() => {
      if (!sigue) return
      const t0 = performance.now() + demora
      const paso = (t: number) => {
        // Entra frenando; se va tomando envión.
        const k = Math.min(1, Math.max(0, (t - t0) / ms)), x = de + (a - de) * (a ? k * k : 1 - (1 - k) ** 3)
        p.style.transform = `translateX(${x.toFixed(1)}px)`
        const c = ((Math.round((x / vuelta) * 16) % 16) + 16) % 16
        if (bola.current?.dataset.gesto === 'rueda') bola.current.style.backgroundPositionX = `${(c / 15) * 100}%`
        if (k < 1) id = requestAnimationFrame(paso); else { if (!a) p.style.transform = ''; fin.current() }
      }
      id = requestAnimationFrame(paso)
    })
    return () => { sigue = false; cancelAnimationFrame(id) }
  }, [va, de, a, lado, ms, demora, color])
  return [pieza, bola] as const
}
