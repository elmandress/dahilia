'use client'

import { useState, useSyncExternalStore } from 'react'
import { Ovillo } from './ovillos/Ovillo'
import { track } from '@/lib/analytics'

const nada = () => () => {}
const hayCharla = () => { try { return !!sessionStorage.getItem('dahila_charla') } catch { return false } }

/**
 * Preguntarle a Lanita desde la página misma (27/12/2026): para qué sirve ahí, en una
 * línea, ejemplos que se tocan y un lugar para escribir. Va fijo donde nace la duda, no
 * flota. Contesta en el chat, que ya sabe qué prenda está mirando. Solo se ve con el
 * asistente prendido (html[data-asistente], globals.css).
 */
export function PreguntaIA({ titulo, sirve, ejemplos, escribe, desde }: { titulo: string; sirve: string; ejemplos: string[]; /** Lo que dice el campo; sin esto, solo los ejemplos. */ escribe?: string; /** Para saber desde dónde preguntan. */ desde: string }) {
  const [texto, setTexto] = useState('')
  const venian = useSyncExternalStore(nada, hayCharla, () => false)
  const preguntar = (que: string, como: string) => {
    const t = que.trim()
    if (!t) return
    setTexto(''); track('asistente_pregunta', { source: desde, como })
    window.dispatchEvent(new CustomEvent('dahila:preguntar', { detail: t }))
  }
  return (
    <section className="pregunta-ia" aria-label={titulo}>
      <div className="pregunta-ia-cab">
        <Ovillo gesto="quieto" lado={76} />
        <div><h2>{titulo}</h2><p>{sirve}</p></div>
      </div>
      <div className="pregunta-ia-ej">{ejemplos.map((e) => <button key={e} type="button" onClick={() => preguntar(e, 'ejemplo')}>{e}</button>)}</div>
      {escribe && (
        <form onSubmit={(e) => { e.preventDefault(); preguntar(texto, 'escrita') }}>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} aria-label={escribe} placeholder={escribe} maxLength={300} autoComplete="off" enterKeyHint="send" />
          <button type="submit" disabled={!texto.trim()}>Preguntar</button>
        </form>
      )}
      {venian && <button type="button" className="pregunta-ia-sigue" onClick={() => window.dispatchEvent(new Event('dahila:abrir'))}>Seguir la charla de antes</button>}
    </section>
  )
}
