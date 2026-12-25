'use client'

// Lo que se pregunta antes de comprar, junto y en orden (24/12/2026). Antes
// estaba repartido en la ficha: una tira de cuatro íconos, dos links sueltos,
// una lista de cinco renglones y "Cuidados". Cada fila contesta algo sin
// abrirla, y al abrirla dice el resto. Mismos datos, de los mismos lugares.
import { Icon } from '@/components/ui/Primitives'
import { track } from '@/lib/analytics'

export interface Respuesta { clave: string; pregunta: string; corta?: string; cuerpo: React.ReactNode }

export function RespuestasCompra({ items, producto }: { items: Respuesta[]; producto: string }) {
  return (
    <div className="respuestas">
      {items.map((r) => (
        <details key={r.clave} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) track('ficha_respuesta', { product: producto, tema: r.clave }) }}>
          <summary>
            <span className="respuesta-p">{r.pregunta}</span>
            {r.corta && <span className="respuesta-c">{r.corta}</span>}
            <span className="respuesta-mas" aria-hidden><Icon name="plus" size={15} /></span>
          </summary>
          <div className="respuesta-cuerpo">{r.cuerpo}</div>
        </details>
      ))}
    </div>
  )
}


