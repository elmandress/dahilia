'use client'

import { useEffect, useRef, useState } from 'react'
import { Hilo } from './Hilo'
import { Ovillo, traer } from './Ovillo'
import { esquivar } from '@/lib/asistente/esquivar.mjs'
import { NOMBRE } from '@/lib/asistente/nombre.mjs'

const VISTA = 'dahila_lanita'
const yaSaludo = () => { try { return sessionStorage.getItem(VISTA) === '1' } catch { return false } }
const anotar = () => { try { sessionStorage.setItem(VISTA, '1') } catch { /* sin memoria: puede volver a saludar en otra visita */ } }

/** Dónde se presenta: las páginas para mirar. En las demás ya está quieta. */
const saludaEn = (ruta: string) => ruta === '/' || ruta === '/tienda' || ruta.startsWith('/colecciones')
/** Quién es y para qué sirve: una frase por vez. */
const FRASES = [`Soy ${NOMBRE}, la IA de Dahila.`, '¿Te ayudo a elegir?']
/** Lo que nunca puede tapar en el celu. */
const IMPORTA = 'main :is(.dh-btn, .sim-boton, [type="submit"], .pdp-sizes button), .producto-detail > div:first-child'
const ENTRA = 900, CADA_FRASE = 2700

/**
 * La entrada al asistente (27/12/2026). Está siempre a la vista, abajo a la izquierda:
 * el ovillo entero con su hilito y "Preguntame". Una vez por visita crece, se presenta y
 * vuelve a su tamaño en el mismo lugar. Antes se escondía mientras estaba abierto el
 * cartel de la lista privada, en las notas y en las prendas, y parecía que se había ido.
 */
export function Lanita({ ruta, hayCharla, abrir }: { ruta: string; hayCharla: boolean; abrir: () => void }) {
  const [estado, setEstado] = useState<'saluda' | 'chica'>('chica'), [frase, setFrase] = useState(0)
  useEffect(() => {
    if (yaSaludo() || hayCharla || !saludaEn(ruta)) { const t = setTimeout(() => setEstado('chica')); return () => clearTimeout(t) }
    const ts = [setTimeout(() => traer('quieto').then(() => {
      anotar(); setEstado('saluda')
      ts.push(setTimeout(() => setFrase(1), CADA_FRASE), setTimeout(() => setEstado('chica'), CADA_FRASE * 2))
    }), ENTRA)]
    // Si ya está bajando, es que está mirando: se achica enseguida.
    const y0 = window.scrollY, baja = () => { if (Math.abs(window.scrollY - y0) > 160 && yaSaludo()) { ts.forEach(clearTimeout); setEstado('chica') } }
    window.addEventListener('scroll', baja, { passive: true })
    return () => { ts.forEach(clearTimeout); window.removeEventListener('scroll', baja) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la charla empieza con el chat abierto: no hay que volver a contar
  }, [ruta])
  // En el celu, si al frenar queda arriba de un botón, del nombre o del precio, sube lo justo.
  // Si no hay un hueco cerca, queda en su esquina y se guarda la palabra.
  // En las notas, mientras se baja, queda solo el ovillo y la palabra vuelve al frenar.
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const nota = ruta.startsWith('/blog/')
    let t: ReturnType<typeof setTimeout> | undefined, y0 = window.scrollY
    const mirar = () => {
      const el = caja.current
      if (!el) return
      delete el.dataset.baja
      let sube = 0
      const { innerWidth: w, innerHeight: h } = window
      if (w <= 720) {
        const { left } = el.getBoundingClientRect(), abajo = h - parseFloat(getComputedStyle(el).bottom), [ancho, alto] = estado === 'saluda' ? [Math.min(334, w - 24), 60] : [184, 48]
        const yo = { left, right: left + ancho, top: abajo - alto - 14, bottom: abajo }
        const ver = (q: string) => [...document.querySelectorAll(q)].map((b) => b.getBoundingClientRect()).filter((b) => b.width && b.bottom > 0 && b.top < h)
        const fijo = ver(IMPORTA)
        sube = esquivar(yo, [...fijo, ...ver('.producto-thumbs, .fotos-cuenta')], { tope: h * 0.55 }) ?? esquivar(yo, fijo) ?? -1
      }
      if (sube < 0) el.dataset.baja = '' // no hay lugar libre: queda en su esquina, solo el ovillo
      el.style.marginBottom = sube > 0 ? `${sube}px` : ''
    }
    const mover = () => {
      const y = window.scrollY
      if (nota && y > y0 && window.innerWidth < 1240 && caja.current) caja.current.dataset.baja = ''
      y0 = y; clearTimeout(t); t = setTimeout(mirar, nota ? 450 : 180)
    }
    const ya = requestAnimationFrame(mirar)
    t = setTimeout(mirar, 700)
    window.addEventListener('scroll', mover, { passive: true }); window.addEventListener('resize', mover)
    return () => { cancelAnimationFrame(ya); clearTimeout(t); window.removeEventListener('scroll', mover); window.removeEventListener('resize', mover) }
  }, [ruta, estado])
  return (
    <div className="lanita" ref={caja} data-estado={estado}>
      <button type="button" className="lanita-boton" aria-label={hayCharla ? `Preguntame: seguir la charla con ${NOMBRE}, asistente con inteligencia artificial` : `Preguntame: ${NOMBRE}, asistente con inteligencia artificial`} onClick={() => { setEstado('chica'); anotar(); abrir() }}>
        <span className="lanita-bola"><Ovillo gesto={estado === 'saluda' ? 'quieto' : 'asoma'} lado={64} /></span>
        <span className="lanita-corta" aria-hidden="true">
          <svg width="92" height="8" viewBox="0 0 92 8"><Hilo d="M0 3C14 7 26 6 40 4S70 2 90 5" grueso={2.6} /></svg>
          Preguntame <i>IA</i>
        </span>
        <span className="lanita-dice" aria-hidden="true">{FRASES[frase]}</span>
      </button>
    </div>
  )
}
