'use client'

import { Ovillo } from './ovillos/Ovillo'
import { track } from '@/lib/analytics'
import { NOMBRE } from '@/lib/asistente/nombre.mjs'

/**
 * Preguntarle a Lanita desde la página misma (27/12/2026): un renglón donde nace la duda.
 * Al tocarlo se abre el chat, que ya sabe qué prenda está mirando y da ejemplos. Antes era
 * una caja con ejemplos y campo a la vista, y saturaba. Donde está este renglón no hay
 * ovillo flotando (Lanita.tsx). Solo se ve con el asistente prendido (html[data-asistente]).
 */
export function PreguntaIA({ duda, invita = `Preguntale a ${NOMBRE}`, desde }: { duda: string; invita?: string; /** Para saber desde dónde preguntan. */ desde: string }) {
  return (
    <button type="button" className="pregunta-ia" onClick={() => { track('asistente_pregunta', { source: desde, como: 'renglon' }); window.dispatchEvent(new Event('dahila:abrir')) }}>
      <Ovillo gesto="asoma" lado={30} />
      <span>{duda} <b>{invita}</b></span>
    </button>
  )
}
