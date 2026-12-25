'use client'

import { useEffect, useState } from 'react'
import { MAX_PARES, MAX_PREGUNTA, MAX_RESPUESTA } from '@/lib/asistente/ensenar.mjs'

type Par = { q: string; a: string }

/** Mientras se escribe se guardan también los renglones vacíos; al guardar se limpian (guardarPares). */
function leer(v: string): Par[] {
  try {
    const l = JSON.parse(v || '[]')
    return Array.isArray(l) ? l.map((x) => ({ q: String(x?.q ?? ''), a: String(x?.a ?? '') })) : []
  } catch {
    return []
  }
}

/**
 * Preguntas y respuestas que Anush le enseña al asistente de la tienda
 * (site_settings.asistente_saber). Al lado de cada una dice si el bot la va a
 * usar: es el mismo control que corre en el servidor.
 */
export default function EnsenarAsistente({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const pares = leer(value)
  // El control trae las reglas del bot: se baja recién acá, no con el resto del panel.
  const [noSeUsa, setNoSeUsa] = useState<((p: Par) => string) | null>(null)
  useEffect(() => {
    let vivo = true
    import('@/lib/asistente/nucleo.mjs').then((N) => { if (vivo) setNoSeUsa(() => N.noSeUsa as (p: Par) => string) }).catch(() => {})
    return () => { vivo = false }
  }, [])

  const poner = (l: Par[]) => onChange(l.length ? JSON.stringify(l) : '')
  const cambiar = (i: number, p: Partial<Par>) => poner(pares.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const gris = { fontSize: 13, lineHeight: 1.5, color: '#6b6265', margin: 0 } as const

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <p style={gris}>
        Escribí la pregunta como la haría una clienta, y tu respuesta como se la dirías a ella. El bot la reconoce aunque se la pregunten con otras palabras y la repite tal cual: Anush dice: «…».
      </p>
      <ul style={{ ...gris, paddingLeft: 18 }}>
        <li>Ejemplo: «¿Das clases de crochet?» «Sí, a veces armo talleres. Escribime y te cuento cuándo es el próximo.»</li>
        <li>Ejemplo: «¿Hacen cambios?» «Sí, si no la usaste. Escribime y lo vemos.»</li>
      </ul>
      <p style={{ ...gris, color: '#7a1e2f' }}>
        Lo que escribas acá lo puede leer cualquiera. No pongas nombres, teléfonos ni nada de una clienta.
      </p>
      <p style={gris}>
        Precios, talles, plazos, stock, descuentos y envíos no van acá: el bot los lee solo de cada prenda y de la tabla de envío.
      </p>

      {pares.map((p, i) => {
        const vacio = !p.q.trim() && !p.a.trim(), motivo = vacio || !noSeUsa ? '' : noSeUsa({ q: p.q.trim(), a: p.a.trim() })
        return (
          <div key={i} role="group" aria-label={`Enseñanza ${i + 1}`} style={{ border: '1px solid rgba(31,26,27,0.16)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            <label htmlFor={`${id}-q-${i}`} style={{ margin: 0 }}>Si preguntan</label>
            <input id={`${id}-q-${i}`} type="text" value={p.q} maxLength={MAX_PREGUNTA} onChange={(e) => cambiar(i, { q: e.target.value })} />
            <label htmlFor={`${id}-a-${i}`} style={{ margin: 0 }}>Contesto</label>
            <textarea id={`${id}-a-${i}`} rows={3} value={p.a} maxLength={MAX_RESPUESTA} onChange={(e) => cambiar(i, { a: e.target.value })} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
              <span role="status" style={{ flex: '1 1 200px', minWidth: 0, fontSize: 13, lineHeight: 1.45, color: motivo ? '#7a1e2f' : '#2e7d32' }}>
                {motivo ? `El bot no la va a usar: ${motivo}` : !vacio && noSeUsa ? 'Lista: el bot la usa cuando guardes.' : ''}
              </span>
              <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => poner(pares.filter((_, j) => j !== i))} aria-label={`Borrar la enseñanza ${i + 1}`}>
                Borrar
              </button>
            </div>
          </div>
        )
      })}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <button id={id} type="button" className="admin-btn admin-btn-secondary" disabled={pares.length >= MAX_PARES} onClick={() => poner([...pares, { q: '', a: '' }])}>
          {pares.length ? 'Sumar otra' : 'Enseñarle algo'}
        </button>
        <span style={gris}>{pares.length >= MAX_PARES ? `Llegaste al máximo de ${MAX_PARES}.` : pares.length ? `${pares.length} de ${MAX_PARES}. Acordate de tocar Guardar.` : ''}</span>
      </div>
    </div>
  )
}
