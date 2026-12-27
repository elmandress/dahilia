'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { dahila, Eyebrow, Button, Icon } from '@/components/ui/Primitives'
import { EncargosDisponibles, type EncargosCuposState } from '@/components/EncargosDisponibles'
import { ProcessStepper, type ProcessStep } from '@/components/ProcessStepper'
import type { Yarn } from '@/lib/lanas'
import type { Opinion } from '@/lib/testimonios'
import { track } from '@/lib/analytics'
import { useCart } from '@/components/CartProvider'
import { ENCARGO_FAQ } from './faq'
import { ArmaTuEncargo, type EncargoEnviado, type PrendaArmador } from './ArmaTuEncargo'

// /encargo (08/12/2026): un solo formulario, el armador. Hasta hoy había dos
// (el armador arriba y el formulario viejo abajo) y no se entendía cuál usar.
// Esta página queda como marco: título, cupos, cómo funciona, el armador,
// la confirmación con el código de seguimiento y las preguntas frecuentes.

/** Los atajos de arriba: links subrayados dentro de una frase. */
const encargoAtajo: React.CSSProperties = { color: dahila.wine600, fontWeight: 400, textDecoration: 'underline', textUnderlineOffset: 3 }

export default function EncargoForm({
  whatsappUrl, encargosCupos, processEnabled = false, processSteps = [], porWhatsApp = false, prendas, yarns, destacada = null, arranque, opinion = null,
}: {
  whatsappUrl: string
  encargosCupos: EncargosCuposState
  processEnabled?: boolean
  processSteps?: ProcessStep[]
  /** La base no responde: el encargo solo puede salir por WhatsApp. */
  porWhatsApp?: boolean
  prendas: PrendaArmador[]
  yarns: Yarn[]
  /** La lana que Anush promociona estos días (/admin/lanas). */
  destacada?: { id: string; frase: string } | null
  /** Las lanas para arrancar que eligió Anush en Vidriera. */
  arranque?: string[]
  opinion?: Opinion | null
}) {
  const { shippingEstimate } = useCart()
  const [enviado, setEnviado] = useState<EncargoEnviado | null>(null)
  // El formulario se reemplaza entero por la confirmación (sin navegar): el
  // foco va al título para que lector de pantalla y teclado se enteren.
  const successHeadingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (enviado) successHeadingRef.current?.focus()
  }, [enviado])

  if (enviado) {
    const { code, name, email, fotosFallidas } = enviado
    const waText = encodeURIComponent(
      `Hola! Acabo de mandar un encargo desde la web${name ? ` (soy ${name})` : ''}${code ? `, código ${code}` : ''}. Quería sumar algo más.`
    )
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '96px 24px', textAlign: 'center' }}>
        <Eyebrow>Encargo recibido</Eyebrow>
        <h1 ref={successHeadingRef} tabIndex={-1} style={{
          fontFamily: dahila.fontDisplay, fontWeight: 300,
          fontSize: 'clamp(32px, 5vw, 48px)', lineHeight: 1.1, letterSpacing: '-0.02em',
          color: dahila.ink900, margin: '14px 0 16px',
        }}>Gracias{name ? `, ${name.split(' ')[0]}` : ''}.</h1>
        <p style={{ fontFamily: dahila.fontSerif, fontStyle: 'italic', fontWeight: 300, fontSize: 18, color: dahila.ink700, marginBottom: 24 }}>
          Te escribo cuanto antes con el precio y el plazo.
        </p>

        {fotosFallidas > 0 && (
          <p role="status" style={{ fontFamily: dahila.fontSans, fontSize: 14, color: '#7a1e2f', background: 'rgba(182,49,74,0.06)', borderRadius: 10, padding: '12px 14px', margin: '0 auto 24px', maxWidth: 420 }}>
            {fotosFallidas === 1 ? 'Una foto no se pudo guardar' : `${fotosFallidas} fotos no se pudieron guardar`}. Mandámelas por WhatsApp, así no se pierden.
          </p>
        )}

        <ol style={{
          listStyle: 'none', padding: 0, margin: '0 auto 32px', maxWidth: 420,
          display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'left',
        }}>
          {[
            ['1', 'Leo tu pedido', 'El modelo, la lana, los colores, la medida y tus fotos.'],
            ['2', 'Te paso precio y plazo', 'Y te confirmo la lana y los colores con fotos.'],
            ['3', 'Te lo tejo', 'Cuando confirmás, empiezo. Te aviso cuando está pronta para enviar.'],
          ].map(([n, t, b]) => (
            <li key={n} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{
                flexShrink: 0, width: 26, height: 26, borderRadius: 999,
                background: dahila.cream100, color: dahila.wine700,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 600,
              }}>{n}</span>
              <div>
                <div style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500, color: dahila.ink900 }}>{t}</div>
                <div style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, color: dahila.ink700, lineHeight: 1.5 }}>{b}</div>
              </div>
            </li>
          ))}
        </ol>

        {email && (
          <p style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, lineHeight: 1.6, color: dahila.ink700, margin: '0 auto 28px', maxWidth: 420 }}>
            📧 Te aviso a <strong style={{ fontWeight: 500 }}>{email}</strong> cada vez que tu encargo cambie de estado.
          </p>
        )}

        {code && (
          <div style={{ background: dahila.cream100, borderRadius: 12, padding: '18px 20px', margin: '0 auto 28px', maxWidth: 420 }}>
            <div style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: dahila.ink500, marginBottom: 6 }}>
              Tu código de seguimiento
            </div>
            <div style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 26, letterSpacing: '0.08em', color: dahila.ink900 }}>{code}</div>
            <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink700, margin: '8px 0 0', lineHeight: 1.5 }}>
              Guardalo. Con este código podés ver el estado de tu encargo cuando quieras.
            </p>
            <Link href={`/encargo/estado?codigo=${encodeURIComponent(code)}`} style={{
              display: 'inline-block', marginTop: 12, padding: '4px 0',
              fontFamily: dahila.fontSans, fontSize: 13, color: dahila.wine600, textDecoration: 'underline',
            }}>
              Ver el estado de mi encargo →
            </Link>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a
            href={`${whatsappUrl.replace(/\/+$/, '')}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: dahila.whatsapp, color: '#fff', textDecoration: 'none',
              borderRadius: 10, padding: '13px 22px',
              fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 500,
              letterSpacing: '0.06em', textTransform: 'uppercase',
            }}
          >
            Seguir por WhatsApp
          </a>
          <Button variant="secondary" href="/tienda">Ver la tienda</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="encargo-pagina" style={{ maxWidth: 760, margin: '0 auto', padding: '40px 20px 0' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
        <h1 style={{
          fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(32px, 5vw, 48px)',
          lineHeight: 1.05, letterSpacing: '-0.02em', color: dahila.ink900, margin: 0,
        }}>Encargá tu prenda a medida</h1>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 17, fontWeight: 300, lineHeight: 1.6, color: dahila.ink700, margin: 0 }}>
          Mostrame qué querés, tu talle y el color. Te paso precio y plazo por WhatsApp, sin compromiso.
        </p>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, lineHeight: 1.6, color: dahila.ink700, margin: 0 }}>
          <span style={{ whiteSpace: 'nowrap' }}>
            ¿Preferís contarme directo?{' '}
            <a
              href={`${whatsappUrl.replace(/\/+$/, '')}?text=${encodeURIComponent('Hola Anush! Quiero encargar una prenda a medida: ')}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('whatsapp_click', { source: 'encargo_directo' })}
              style={encargoAtajo}
            >
              Escribime
            </a>
          </span>
          <span aria-hidden="true">&nbsp;· </span>
          <span style={{ whiteSpace: 'nowrap' }}>
            ¿Ya encargaste?{' '}
            <Link href="/encargo/estado" style={encargoAtajo}>Seguí tu encargo&nbsp;→</Link>
          </span>
        </p>
        <EncargosDisponibles state={encargosCupos} />
      </div>

      <ArmaTuEncargo
        whatsappUrl={whatsappUrl}
        prendas={prendas}
        yarns={yarns} destacada={destacada} arranque={arranque}
        soloWhatsApp={porWhatsApp}
        onEnviado={setEnviado}
        opinion={opinion}
      />

      {processEnabled && (
        <div className="encargo-como-funciona" style={{ marginTop: 40 }}>
          <ProcessStepper steps={processSteps} compact />
        </div>
      )}

      {/* Contenido propio debajo del formulario (auditoría SEO 04/09/2026):
          "tejidos a medida montevideo" casi no tiene competencia real, y las
          respuestas de acá alimentan el FAQPage JSON-LD (ver page.tsx). */}
      <section style={{ marginTop: 56, paddingTop: 36, borderTop: `1px solid ${dahila.border}` }}>
        <h2 style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 26, lineHeight: 1.2, color: dahila.ink900, margin: '0 0 20px' }}>
          Cómo funciona un encargo a medida
        </h2>
        {/* Cerradas, como en la portada: abiertas eran más largas que el formulario. */}
        <div className="preguntas">
          {ENCARGO_FAQ.map((f) => (
            <details key={f.q}>
              <summary><h3>{f.q}</h3><Icon name="plus" size={18} /></summary>
              <p>{/interior/.test(f.q) ? `Sí. ${/\d/.test(shippingEstimate) ? shippingEstimate : 'El costo a todo Uruguay te lo paso por WhatsApp'}. Se manda cuando la pieza está terminada.` : f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
