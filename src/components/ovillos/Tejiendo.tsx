'use client'

import { useEffect, useRef, useState } from 'react'
import { sinMovimiento } from './Ovillo'

const PUNTO = 20, FILA = 11, FILAS = 3, MS = 850
const DICE = ['Buscando entre las prendas...', 'Mirando talles y plazos...', 'Ya casi está...']

/** El tejido que crece mientras llega la respuesta: una fila cada 0,85 s, con la aguja que va y viene. */
export function Tejiendo() {
  const tela = useRef<HTMLDivElement>(null), hechas = useRef<HTMLDivElement>(null), fila = useRef<HTMLDivElement>(null), aguja = useRef<HTMLElement>(null)
  const [dice, setDice] = useState(0)
  useEffect(() => { const t = setInterval(() => setDice((n) => Math.min(DICE.length - 1, n + 1)), 2600); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!tela.current || !hechas.current || !fila.current || !aguja.current) return
    if (sinMovimiento()) { hechas.current.style.cssText = `width:100%;height:${FILA * 3}px`; aguja.current.style.display = 'none'; return }
    let id = 0
    const t0 = performance.now(), w = Math.floor(tela.current.clientWidth / PUNTO) * PUNTO
    const paso = (t: number) => {
      if (!hechas.current || !fila.current || !aguja.current) return
      const k = (t - t0) / MS, n = Math.floor(k), p = k - n, va = n % 2 === 0, quedan = Math.min(n, FILAS - 1), y = quedan * FILA
      hechas.current.style.cssText = quedan ? `width:${w}px;height:${y}px` : 'display:none'
      fila.current.style.cssText = `top:${y}px;width:${w}px;clip-path:inset(0 ${va ? w * (1 - p) : 0}px 0 ${va ? 0 : w * (1 - p)}px)`
      aguja.current.style.transform = `translate(${(va ? w * p : w * (1 - p)) - 3}px, ${y + 6 + Math.abs(Math.sin(t / 95)) * 3}px)`
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <div className="ov-teje" role="status">
      <div ref={tela} className="ov-tela" aria-hidden="true"><div ref={hechas} className="ov-hechas" /><div ref={fila} className="ov-fila" /><i ref={aguja} className="ov-aguja" /></div>
      <p>{DICE[dice]}</p>
    </div>
  )
}
