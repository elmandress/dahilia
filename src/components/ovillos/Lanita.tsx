'use client'

import { Ovillo } from './Ovillo'
import { NOMBRE } from '@/lib/asistente/nombre.mjs'

/** Las páginas que ya tienen a Lanita adentro (PreguntaIA): prendas, A medida y notas. Ahí no flota. */
const yaEstaAdentro = (ruta: string, enPrenda: boolean) => enPrenda || ruta.startsWith('/encargo') || /^\/blog\/[^/]+/.test(ruta)

/**
 * La entrada al asistente (27/12/2026, a pedido): solo el ovillo, chico, quieto en el rincón
 * de abajo a la izquierda. Sin cartel, sin saludo y sin moverse para esquivar nada: subirse
 * la dejaba en la mitad de la pantalla del celu. Nunca hay dos en la misma página.
 */
export function Lanita({ ruta, enPrenda, hayCharla, abrir }: { ruta: string; enPrenda: boolean; hayCharla: boolean; abrir: () => void }) {
  if (yaEstaAdentro(ruta, enPrenda)) return null
  return (
    <button type="button" className="lanita" onClick={abrir} aria-label={hayCharla ? `Seguir la charla con ${NOMBRE}, asistente con inteligencia artificial` : `Preguntarle a ${NOMBRE}, asistente con inteligencia artificial`}>
      <Ovillo gesto="asoma" lado={50} />
    </button>
  )
}
