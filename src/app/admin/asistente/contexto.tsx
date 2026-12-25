'use client'

import { createContext, useContext } from 'react'

/** Qué puede el ayudante: `lee` contesta y deja todo listo para copiar; `guarda` además cambia la web (necesita su SQL). */
export type EstadoAyudante = 'lee' | 'guarda' | 'apagado'
export const AyudanteContexto = createContext<EstadoAyudante>('apagado')
export const useAyudante = () => useContext(AyudanteContexto)
/** Abre el ayudante con algo ya escrito. Lo escucha Ayudante.tsx. */
export const pedirle = (t: string) => window.dispatchEvent(new CustomEvent('admin:ayudante', { detail: t }))

export const Chispa = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 5.25h15v10.5h-8.25L6.75 19.5v-3.75H4.5V5.25zM8.25 9h7.5M8.25 12h4.5" /></svg>
)

/** Preguntas para tocar en cada pantalla. */
export function PedirAyuda({ ideas, grande = false }: { ideas: string[]; grande?: boolean }) {
  if (useAyudante() === 'apagado') return null
  return (
    <section className={`ayuda-caja${grande ? ' grande' : ''}`} aria-label="Tu ayudante con IA">
      <div className="ayuda-titulo"><Chispa /><b>{grande ? '¿Qué hacemos hoy?' : 'Preguntale a tu ayudante'}</b><span>Contesta una IA. Vos decidís.</span></div>
      <div className="ayuda-ideas">
        {ideas.map((t) => <button key={t} type="button" onClick={() => pedirle(t)}>{t.replace(/, DAH-\w+/, '')}</button>)}
        <button type="button" className="otra" onClick={() => pedirle('')}>Preguntar otra cosa</button>
      </div>
    </section>
  )
}
