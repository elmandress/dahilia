'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { Hilo } from './Hilo'
import { sinMovimiento, type Color } from './Ovillo'

const PUNTO = 20, FILA = 11, FILAS = 5, MS = 850
const DICE = ['Buscando entre las prendas...', 'Mirando talles y plazos...', 'Ya casi está...']

/** El tejido que crece mientras llega la respuesta: una fila cada 0,85 s, del color del ovillo que lo teje, con el hilo saliendo de él. */
export function Tejiendo({ caja, color }: { caja: RefObject<HTMLElement | null>; color: Color }) {
  const tela = useRef<HTMLDivElement>(null), hechas = useRef<HTMLDivElement>(null), fila = useRef<HTMLDivElement>(null), aguja = useRef<HTMLElement>(null), hilo = useRef<SVGSVGElement>(null)
  const [dice, setDice] = useState(0)
  useEffect(() => { const t = setInterval(() => setDice((n) => Math.min(DICE.length - 1, n + 1)), 2600); return () => clearInterval(t) }, [])
  useEffect(() => {
    const T = tela.current, C = caja.current, S = hilo.current
    if (!T || !C || !S || !hechas.current || !fila.current || !aguja.current) return
    if (sinMovimiento()) { hechas.current.style.cssText = `width:100%;height:${FILA * 3}px`; aguja.current.style.display = 'none'; return }
    let id = 0
    const t0 = performance.now(), trazos = [...S.querySelectorAll('path')]
    const paso = (t: number) => {
      const B = C.querySelector('[data-elegido] .ov5-bola')
      if (!hechas.current || !fila.current || !aguja.current || !B) return
      const w = Math.floor(T.clientWidth / PUNTO) * PUNTO, k = (t - t0) / MS, n = Math.floor(k), p = k - n, va = n % 2 === 0
      const quedan = Math.min(n, FILAS - 1), y = quedan * FILA
      hechas.current.style.cssText = quedan ? `width:${w}px;height:${y}px` : 'display:none'
      fila.current.style.cssText = `top:${y}px;width:${w}px;clip-path:inset(0 ${va ? w * (1 - p) : 0}px 0 ${va ? 0 : w * (1 - p)}px)`
      const x = va ? w * p : w * (1 - p)
      aguja.current.style.transform = `translate(${x - 3}px, ${y + 6 + Math.abs(Math.sin(t / 95)) * 3}px)`
      // El hilo baja del ovillo, pasa por atrás del tejido y sube hasta la aguja, con un poco de comba.
      const c = C.getBoundingClientRect(), b = B.getBoundingClientRect(), l = T.getBoundingClientRect()
      const bx = b.left - c.left + b.width / 2, by = b.top - c.top + b.height * 0.8, ax = l.left - c.left + x, ay = l.top - c.top + y + 9, piso = l.top - c.top + y + 40 + Math.sin(t / 260) * 3
      const d = `M${bx} ${by}C${bx} ${by + 40} ${bx} ${piso} ${(bx + ax) / 2} ${piso}S${ax} ${piso - 4} ${ax} ${ay}`
      for (const z of trazos) z.setAttribute('d', d)
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [caja])
  return (
    <div className="ov-teje" data-color={color} role="status">
      <div ref={tela} className="ov-tela" aria-hidden="true"><div ref={hechas} className="ov-hechas" /><div ref={fila} className="ov-fila" /><i ref={aguja} className="ov-aguja" /></div>
      <p>{DICE[dice]}</p>
      <svg ref={hilo} className="ov-hilo-largo" aria-hidden="true"><Hilo d="M0 0" color={color} grueso={3.6} /></svg>
    </div>
  )
}
