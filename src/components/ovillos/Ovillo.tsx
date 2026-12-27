'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

export type Gesto = 'quieto' | 'mira' | 'teje' | 'llega' | 'duerme' | 'asoma'
export type Color = 'rosa' | 'celeste' | 'mostaza'
/** cuadros de cada tira y cuántos segundos dura una vuelta */
const TIRA: Record<Gesto, [number, number]> = { quieto: [16, 2.6], mira: [11, 0], teje: [12, 1], llega: [10, 0.62], duerme: [1, 0], asoma: [1, 0] }
const COLA: Record<Color, string> = { rosa: '', celeste: '-cel', mostaza: '-mos' }
const url = (g: Gesto, c: Color) => `/pj/o/${g}${COLA[c]}.webp`
const listas = new Map<string, Promise<boolean>>()
/** Baja la tira de un gesto. Da false si no bajó: ahí el ovillo sigue con el dibujo que tenía. */
export function traer(g: Gesto, c: Color = 'rosa') {
  if (g === 'asoma') return Promise.resolve(true) // viaja adentro de ovillos.css
  const u = url(g, c)
  if (!listas.has(u)) listas.set(u, new Promise((ok) => { const im = new Image(); im.onload = () => ok(true); im.onerror = () => { listas.delete(u); ok(false) }; im.src = u }))
  return listas.get(u)!
}
export const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * El ovillo: una tira de cuadros ya dibujados en 3D. No gasta batería ni
 * depende de la placa del celular. `lado` es el recuadro; la bola ocupa dos
 * tercios.
 */
export function Ovillo({ gesto: pedido, color = 'rosa', lado, sigue = false }: { gesto: Gesto; color?: Color; lado: number; /** Quieto, mira apenas hacia el cursor o el dedo, y solo adentro del chat. */ sigue?: boolean }) {
  const bola = useRef<HTMLSpanElement>(null)
  const mirando = useMirada(bola, sigue && pedido === 'quieto', color)
  const gesto: Gesto = mirando ? 'mira' : pedido
  // Se cambia de gesto recién cuando la tira bajó: si no, parpadea.
  const [g, setG] = useState<Gesto>(gesto)
  useEffect(() => { let va = true; traer(gesto, color).then((bajo) => { if (va && bajo) setG(gesto) }); return () => { va = false } }, [gesto, color])
  const [n, dura] = TIRA[g]
  return (
    <span
      ref={bola} key={g === 'llega' ? 'llega' : 'sigue'} aria-hidden="true" className="ov" data-gesto={g}
      style={{
        width: lado, height: lado,
        ...(g === 'asoma' ? {} : { backgroundImage: `url("${url(g, color)}")`, backgroundSize: `${n * 100}% 100%` }),
        ...(dura ? { animation: `ov-pasa ${dura}s steps(${n}) ${g === 'llega' ? '1 forwards' : 'infinite'}`, '--ov-fin': `${(n / Math.max(1, n - 1)) * 100}%` } as React.CSSProperties : {}),
      }}
    />
  )
}

/** A dónde mira, de 0 (izquierda) a 1 (derecha), y cuánto levanta la vista en px. `dx` y `dy` van del ovillo al cursor. */
export function haciaDonde(dx: number, dy: number): [number, number] {
  const ancho = Math.abs(dy) + 90
  return [0.5 + 0.22 * (dx / Math.hypot(dx, ancho)), 1.2 * (dy / Math.hypot(dy, 260))]
}
/**
 * Mira apenas hacia el cursor o el dedo mientras andan por el chat; por el resto
 * de la página, no. Con el cursor quieto un rato vuelve a lo suyo. Mueve el dibujo a mano,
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
      x += (ax - x) * 0.12; y += (ay - y) * 0.12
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
    const el = bola.current, chat = el?.closest<HTMLElement>('.asistente-chat')
    if (!chat) return
    chat.addEventListener('pointermove', seguir, { passive: true }); chat.addEventListener('pointerdown', seguir, { passive: true })
    return () => {
      chat.removeEventListener('pointermove', seguir); chat.removeEventListener('pointerdown', seguir)
      clearTimeout(basta); cancelAnimationFrame(id); setMira(false); if (el) el.style.transform = ''
    }
  }, [activo, bola, color])
  return activo && mira
}
