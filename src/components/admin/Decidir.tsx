'use client'

import Link from 'next/link'
import type { Decision } from '@/lib/decidir'
import { pedirle, useAyudante } from '@/app/admin/asistente/contexto'

/** Por qué sí y por qué no, corto y con números. `preguntar`: lo que se le escribe al ayudante si quiere seguir. */
export default function Decidir({ de, preguntar }: { de: Decision[]; preguntar?: string }) {
  const estado = useAyudante()
  return (
    <div className="decidir">
      <div className="decidir-grilla">
        {de.map((d) => (
          <section key={d.id} aria-label={d.pregunta}>
            <span className="decidir-pregunta">{d.pregunta}</span>
            <b>{d.conviene}</b>
            {d.si.length > 0 && <Lista t="Por qué sí" l={d.si} />}
            {d.no.length > 0 && <Lista t="Por qué no" l={d.no} no />}
            {d.paso && <Link href={d.paso.link} className="admin-btn admin-btn-secondary admin-btn-sm">{d.paso.t}</Link>}
          </section>
        ))}
      </div>
      {preguntar && estado !== 'apagado' && <button type="button" className="admin-btn admin-btn-primary admin-btn-sm" onClick={() => pedirle(preguntar)}>Hablarlo con tu ayudante</button>}
    </div>
  )
}
const Lista = ({ t, l, no = false }: { t: string; l: string[]; no?: boolean }) => (
  <div className={no ? 'decidir-no' : 'decidir-si'}><span>{t}</span><ul>{l.map((x) => <li key={x}>{x}</li>)}</ul></div>
)
