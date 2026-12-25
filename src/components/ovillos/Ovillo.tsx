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
export function Ovillo({ gesto, color = 'rosa', lado, cuadro, caja }: { gesto: Gesto; color?: Color; lado: number; cuadro?: number; caja?: RefObject<HTMLSpanElement | null> }) {
  // Se cambia de gesto recién cuando la tira bajó: si no, parpadea.
  const [g, setG] = useState<Gesto>(gesto)
  useEffect(() => { let va = true; traer(gesto, color).then(() => { if (va) setG(gesto) }); return () => { va = false } }, [gesto, color])
  const [n, dura] = TIRA[g]
  return (
    <span
      ref={caja} key={g === 'llega' ? 'llega' : 'sigue'} aria-hidden="true" className="ov" data-gesto={g}
      style={{
        width: lado, height: lado, backgroundImage: `url("${url(g, color)}")`, backgroundSize: `${n * 100}% 100%`,
        ...(dura ? { animation: `ov-pasa ${dura}s steps(${n}) ${g === 'llega' ? '1 forwards' : 'infinite'}`, '--ov-fin': `${(n / Math.max(1, n - 1)) * 100}%` } as React.CSSProperties : {}),
        ...(cuadro !== undefined && !dura ? { backgroundPositionX: `${(Math.round(cuadro * (n - 1)) / Math.max(1, n - 1)) * 100}%` } : {}),
      }}
    />
  )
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
