'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { dahila } from '@/components/ui/Primitives'
import { track, etiquetar } from '@/lib/analytics'

// "¿Te frena algo?" (13/12/2026). Las métricas dicen QUÉ hace cada persona;
// esto pregunta POR QUÉ no sigue, en un toque, y le contesta algo útil y real
// en el momento. Discreto a propósito: una tarjeta chica dentro de la página
// (no un popup), una sola vez por sesión, y solo si la persona ya empezó
// (eligió prenda o tiene algo en el carrito) y se quedó quieta un rato.

export interface OpcionFreno {
  valor: string
  label: string
  respuesta: string
  link?: { href: string; texto: string }
}

const CLAVE = 'dahila_freno_visto'

function yaVisto(contexto: string): boolean {
  try { return sessionStorage.getItem(`${CLAVE}:${contexto}`) === '1' } catch { return false }
}
function marcarVisto(contexto: string) {
  try { sessionStorage.setItem(`${CLAVE}:${contexto}`, '1') } catch { /* modo privado */ }
}

export function PreguntaFreno({ contexto, activo, opciones, esperaMs = 45_000, titulo = '¿Te frena algo?' }: {
  /** 'encargo' | 'carrito': nombre del evento (`${contexto}_freno`). */
  contexto: string
  /** Ya empezó y todavía no mandó nada. */
  activo: boolean
  opciones: OpcionFreno[]
  esperaMs?: number
  titulo?: string
}) {
  const [visible, setVisible] = useState(false)
  const [elegida, setElegida] = useState<OpcionFreno | null>(null)

  useEffect(() => {
    if (!activo || yaVisto(contexto)) return
    let t = setTimeout(mostrar, esperaMs)
    function mostrar() {
      // Una sola vez por sesión: sin esto, después de cerrarla, el próximo
      // rato quieta la volvía a mostrar (QA 13/12).
      if (yaVisto(contexto)) return
      setVisible(true)
      marcarVisto(contexto)
      track(`${contexto}_freno_visto`)
    }
    // Cualquier actividad reinicia la espera: solo aparece si se quedó quieta.
    const reiniciar = () => { clearTimeout(t); t = setTimeout(mostrar, esperaMs) }
    window.addEventListener('pointerdown', reiniciar)
    window.addEventListener('keydown', reiniciar)
    window.addEventListener('scroll', reiniciar, { passive: true })
    return () => {
      clearTimeout(t)
      window.removeEventListener('pointerdown', reiniciar)
      window.removeEventListener('keydown', reiniciar)
      window.removeEventListener('scroll', reiniciar)
    }
  }, [activo, contexto, esperaMs])

  if (!visible) return null

  return (
    // Fija abajo y chica (QA 13/12/2026): al final de la página nadie la veía.
    // Deja libre la esquina derecha, donde está la burbuja de WhatsApp.
    <aside aria-label={titulo} className="pregunta-freno" style={{
      position: 'fixed', left: 12, right: 84, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)', zIndex: 55,
      maxWidth: 440, border: `1px solid ${dahila.borderStrong}`, borderRadius: 14, background: '#fff', padding: '14px 14px 12px',
      display: 'flex', flexDirection: 'column', gap: 10, boxShadow: '0 14px 34px -14px rgba(31,26,27,0.45)',
    }}>
      <button
        type="button"
        aria-label="Cerrar"
        onClick={() => { setVisible(false); track(`${contexto}_freno`, { motivo: 'cerrado' }) }}
        style={{ position: 'absolute', top: 2, right: 2, width: 44, height: 44, border: 0, background: 'transparent', cursor: 'pointer', color: dahila.ink500, fontSize: 18 }}
      >×</button>
      {!elegida ? (
        <>
          <p style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500, color: dahila.ink900, margin: 0, paddingRight: 32 }}>{titulo}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {opciones.map((o) => (
              <button
                key={o.valor}
                type="button"
                onClick={() => { setElegida(o); track(`${contexto}_freno`, { motivo: o.valor }); etiquetar(`${contexto}_freno`, o.valor) }}
                style={{
                  minHeight: 44, padding: '0 14px', borderRadius: 999, cursor: 'pointer',
                  border: `1px solid ${dahila.borderStrong}`, background: '#fff', color: dahila.ink900,
                  fontFamily: dahila.fontSans, fontSize: 13,
                }}
              >{o.label}</button>
            ))}
          </div>
        </>
      ) : (
        <p role="status" style={{ fontFamily: dahila.fontSans, fontSize: 14, lineHeight: 1.55, color: dahila.ink700, margin: 0, paddingRight: 32 }}>
          {elegida.respuesta}{' '}
          {elegida.link && <Link href={elegida.link.href} style={{ color: dahila.ink900, textDecoration: 'underline', textDecorationColor: dahila.wine600, textUnderlineOffset: 3 }}>{elegida.link.texto}</Link>}
        </p>
      )}
    </aside>
  )
}
