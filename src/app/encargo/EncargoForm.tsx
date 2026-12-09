'use client'

import Link from 'next/link'
import { useState, useTransition, useEffect, useRef, useSyncExternalStore } from 'react'
import { dahila, Eyebrow, Field, TextInput, TextArea, Button, Icon } from '@/components/ui/Primitives'
import { EncargosDisponibles, type EncargosCuposState } from '@/components/EncargosDisponibles'
import { SizeGuide } from '@/components/SizeGuide'
import { ProcessStepper, type ProcessStep } from '@/components/ProcessStepper'
import { ENCARGO_FAQ } from './faq'
import { submitEncargo } from './actions'
import { safeAction } from '@/lib/safe-action'
import { subscribeToVipList } from '@/lib/subscribe'
import { track } from '@/lib/analytics'
import { getAttribution } from '@/lib/attribution'
import { SITE_URL } from '@/lib/env'

/** Prenda del catálogo que puede llegar como referencia desde su ficha. */
export type EncargoReferencia = { slug: string; name: string; category: string | null }

const TALLES = ['XS', 'S', 'M', 'L', 'XL']
// Categoría de la prenda de referencia → opción de "¿Qué querés tejer?".
const TIPO_POR_CATEGORIA: Record<string, string> = { cardigans: 'Cardigan', tops: 'Top', sets: 'Set' }
const MESSAGE_MAX = 1500 // el mismo tope que aplica actions.ts
/** Tipo de prenda a partir de lo que se buscó; lo que no encaja es "Otro". */
function tipoPorIdea(idea: string): string {
  const t = idea.toLowerCase()
  if (/cardig|saco/.test(t)) return 'Cardigan'
  if (/\btop|musculosa/.test(t)) return 'Top'
  if (/\bset\b|conjunto/.test(t)) return 'Set'
  return 'Otro'
}
const noSubscribe = () => () => {}
const readSearch = () => window.location.search
/** Los atajos de arriba del formulario: links subrayados dentro de una frase. */
const encargoAtajo: React.CSSProperties = { color: dahila.wine600, fontWeight: 400, textDecoration: 'underline', textUnderlineOffset: 3 }

export default function EncargoForm({
  whatsappUrl, encargosCupos, processEnabled = false, processSteps = [], referencias = [], porWhatsApp = false, armador,
}: {
  whatsappUrl: string
  encargosCupos: EncargosCuposState
  processEnabled?: boolean
  processSteps?: ProcessStep[]
  referencias?: EncargoReferencia[]
  /** La base no responde: el formulario no podría guardar el encargo, así que
   *  se pide por WhatsApp en vez de dejar que se pierda lo escrito. */
  porWhatsApp?: boolean
  /** El armador de encargos por WhatsApp (ArmaTuEncargo): va antes del
   *  formulario, que queda para quien prefiere que le escriban. */
  armador?: React.ReactNode
}) {
  // Desde la ficha se llega con ?desde=<slug>&talle=<talle>: la prenda que
  // estaba mirando queda como referencia, con el tipo y el talle ya marcados,
  // en vez de un formulario en blanco que le hace contar de nuevo lo que ya
  // eligió. Se lee con useSyncExternalStore (vacío en el servidor): la página
  // sigue siendo estática y no hay error de hidratación.
  const search = useSyncExternalStore(noSubscribe, readSearch, () => '')
  const params = new URLSearchParams(search)
  const desde = referencias.find((p) => p.slug === params.get('desde')) ?? null
  const talleDesde = params.get('talle')
  const [sinReferencia, setSinReferencia] = useState(false)
  const referencia = sinReferencia ? null : desde
  // Desde el buscador sin resultados se llega con ?idea=<lo que buscó>
  // (21/10/2026): "chaleco hombre", "bolero", "pantalón" no están en la tienda
  // pero se pueden tejer. La idea ya viene escrita y el tipo, deducido.
  const idea = (params.get('idea') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)
  const [tipoElegido, setTipo] = useState<string | null>(null)
  const tipo = tipoElegido ?? (desde
    ? TIPO_POR_CATEGORIA[desde.category ?? ''] ?? 'Otro'
    : idea ? tipoPorIdea(idea) : 'Cardigan')
  const [talleElegido, setTalle] = useState<string | null>(null)
  const talle = talleElegido ?? (talleDesde && TALLES.includes(talleDesde) ? talleDesde : 'M')
  // La referencia viaja al principio del mensaje: Anush la ve en el admin y en
  // el mail del encargo, con el link a la ficha.
  const referenciaLinea = referencia ? `Referencia: ${referencia.name} (${SITE_URL}/tienda/${referencia.slug})` : ''
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  // null = la clienta todavía no escribió: se muestra la idea del buscador.
  const [messageEdited, setMessage] = useState<string | null>(null)
  const message = messageEdited ?? (idea ? `Lo que busco: ${idea}. ` : '')
  const [vipOptIn, setVipOptIn] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [trackingCode, setTrackingCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  // El formulario se reemplaza entero por la confirmación (sin navegar) — sin
  // mover el foco, quien usa lector de pantalla o teclado se queda "parado"
  // en un botón que ya no existe y nunca se entera de que el encargo salió.
  const successHeadingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (submitted) successHeadingRef.current?.focus()
  }, [submitted])

  if (submitted) {
    const waText = encodeURIComponent(
      `Hola! Acabo de mandar un encargo desde la web${name ? ` (soy ${name})` : ''}. Quería sumar algo más.`
    )
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '96px 24px', textAlign: 'center' }}>
        <Eyebrow>Encargo recibido</Eyebrow>
        <h1 ref={successHeadingRef} tabIndex={-1} style={{
          fontFamily: dahila.fontDisplay, fontWeight: 300,
          fontSize: 'clamp(32px, 5vw, 48px)', lineHeight: 1.1, letterSpacing: '-0.02em',
          color: dahila.ink900, margin: '14px 0 16px',
        }}>Gracias.</h1>
        <p style={{ fontFamily: dahila.fontSerif, fontStyle: 'italic', fontWeight: 300, fontSize: 18, color: dahila.ink700, marginBottom: 24 }}>
          Te escribimos cuanto antes con opciones y presupuesto.
        </p>

        {/* What happens next — sets expectations, calms anxiety */}
        <ol style={{
          listStyle: 'none', padding: 0, margin: '0 auto 32px', maxWidth: 420,
          display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'left',
        }}>
          {[
            ['1', 'Leemos tu pedido', 'Vemos el modelo, los colores y la medida que nos contaste.'],
            ['2', 'Te respondemos', 'Con opciones, materiales y el presupuesto.'],
            ['3', 'Tejemos tu pieza', 'Cuando confirmás, empezamos. Te avisamos cuando está lista.'],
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

        {/* Email tracking notice — only when the customer left an email (that's
            when the status-change emails actually fire). */}
        {email.trim() && (
          <p style={{
            fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, lineHeight: 1.6,
            color: dahila.ink700, margin: '0 auto 28px', maxWidth: 420,
          }}>
            📧 Te avisamos a <strong style={{ fontWeight: 500 }}>{email.trim()}</strong> cada vez que tu encargo cambie de estado.
          </p>
        )}

        {/* Tracking code — so the customer can check the status later. */}
        {trackingCode && (
          <div style={{
            background: dahila.cream100, borderRadius: 12, padding: '18px 20px',
            margin: '0 auto 28px', maxWidth: 420,
          }}>
            <div style={{ fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: dahila.ink500, marginBottom: 6 }}>
              Tu código de seguimiento
            </div>
            <div style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 26, letterSpacing: '0.08em', color: dahila.ink900 }}>
              {trackingCode}
            </div>
            <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink700, margin: '8px 0 0', lineHeight: 1.5 }}>
              Guardalo. Con este código podés ver el estado de tu encargo cuando quieras.
            </p>
            <Link
              href={`/encargo/estado?codigo=${encodeURIComponent(trackingCode)}`}
              style={{
                display: 'inline-block', marginTop: 12, padding: '4px 0',
                fontFamily: dahila.fontSans, fontSize: 13, color: dahila.wine600, textDecoration: 'underline',
              }}
            >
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!name.trim()) { setError('Contame cómo te llamás.'); return }
    if (!whatsapp.trim() && !email.trim()) { setError('Dejá tu WhatsApp o email para poder responderte.'); return }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('El email no parece válido.'); return }

    const fd = new FormData()
    fd.set('name', name)
    fd.set('email', email)
    fd.set('whatsapp', whatsapp)
    fd.set('tipo', tipo)
    fd.set('talle', talle)
    fd.set('message', referenciaLinea ? `${referenciaLinea}\n\n${message}` : message)
    const attribution = getAttribution()
    if (attribution) {
      if (attribution.utm_source) fd.set('utm_source', attribution.utm_source)
      if (attribution.utm_medium) fd.set('utm_medium', attribution.utm_medium)
      if (attribution.utm_campaign) fd.set('utm_campaign', attribution.utm_campaign)
      if (attribution.referrer_host) fd.set('referrer_host', attribution.referrer_host)
    }
    startTransition(async () => {
      const res = await safeAction(() => submitEncargo(fd))
      if (!res) {
        setError('No se pudo enviar: parece que se cortó la conexión. Lo que escribiste sigue acá; probá de nuevo o escribime por WhatsApp.')
        return
      }
      if (res.ok) {
        // El encargo a medida es la otra "venta" del sitio — sin este evento,
        // el embudo de Umami solo veía el camino carrito→WhatsApp.
        // GA4: generate_lead (un encargo es un pedido de presupuesto).
        track('encargo_sent', referencia ? { tipo, desde: referencia.slug } : idea ? { tipo, busqueda: idea } : { tipo }, {
          name: 'generate_lead', params: { lead_source: idea && !referencia ? 'encargo_buscador' : 'encargo' },
        })
        // Alta en la lista VIP si la pidió — nunca bloquea el encargo.
        if (vipOptIn && email.trim()) {
          subscribeToVipList(email.trim(), 'encargo').catch(() => { /* best-effort */ })
        }
        setTrackingCode(res.code ?? null)
        setSubmitted(true)
      } else {
        setError(res.error || 'No se pudo enviar el encargo.')
      }
    })
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px 0' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 36 }}>
        <Eyebrow>Encargos a medida</Eyebrow>
        <h1 style={{
          fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(32px, 5vw, 48px)',
          lineHeight: 1.05, letterSpacing: '-0.02em', color: dahila.ink900, margin: 0,
        }}>Contame qué tenés en mente</h1>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, lineHeight: 1.7, color: dahila.ink700, margin: 0 }}>
          Te respondo cuanto antes con un boceto, los materiales que tengo y el presupuesto.
        </p>
        {/* Los dos atajos en un renglón de 13 px (VIS-14, 04/11/2026): eran dos
            links de dos renglones cada uno, con la flecha sola abajo, y el
            formulario empezaba debajo del corte del celular. Cada frase va
            entera; si no entran juntas, la segunda baja completa. Quien ya
            compró no necesita el formulario: va directo al chat, con la prenda
            de referencia si llegó desde una ficha (recorridos 04/11/2026). */}
        <p style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, lineHeight: 1.6, color: dahila.ink700, margin: 0 }}>
          {!porWhatsApp && (
            <>
              <span style={{ whiteSpace: 'nowrap' }}>
                ¿Ya me compraste?{' '}
                <a
                  href={`${whatsappUrl.replace(/\/+$/, '')}?text=${encodeURIComponent(`Hola Anush! Ya te compré antes y quiero encargar${referencia ? ` algo como ${referencia.name}` : ''}: `)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Escribime por WhatsApp"
                  onClick={() => track('whatsapp_click', { source: 'encargo_clienta' })}
                  style={encargoAtajo}
                >
                  Escribime
                </a>
              </span>
              <span aria-hidden="true">&nbsp;· </span>
            </>
          )}
          <span style={{ whiteSpace: 'nowrap' }}>
            ¿Ya encargaste?{' '}
            <Link href="/encargo/estado" style={encargoAtajo}>Seguí tu encargo&nbsp;→</Link>
          </span>
        </p>
        <EncargosDisponibles state={encargosCupos} />
      </div>

      {/* En el celular, una fila numerada sin íconos (VIS-14): el formulario
          tiene que asomar en la primera pantalla. */}
      {processEnabled && (
        <div className="encargo-como-funciona" style={{ marginBottom: 32 }}>
          <ProcessStepper steps={processSteps} compact />
        </div>
      )}

      {armador}
      {armador && !porWhatsApp && (
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 24, color: dahila.ink900, margin: '0 0 4px' }}>¿Preferís que te escriba yo?</h2>
          <p style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, color: dahila.ink700, margin: 0 }}>Dejá tus datos y la idea, y te respondo con propuesta y presupuesto.</p>
        </div>
      )}

      {porWhatsApp ? (
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 12,
          background: dahila.cream50, border: `1px solid ${dahila.border}`,
          borderRadius: 16, padding: '22px 20px',
        }}>
          <p style={{ fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink700, margin: 0, lineHeight: 1.6 }}>
            El formulario está pausado unos días por un mantenimiento. Los encargos los tomamos
            por WhatsApp, igual que siempre: contame qué prenda querés, tu talle y los colores, y
            te paso el presupuesto y el plazo sin compromiso.
          </p>
          <a
            href={`${whatsappUrl.replace(/\/+$/, '')}?text=${encodeURIComponent('Hola! Quiero encargar una prenda a medida 🧶')}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9,
              background: dahila.whatsapp, color: '#fff', textDecoration: 'none',
              borderRadius: 12, padding: '16px 20px', minHeight: 52,
              fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 500,
              letterSpacing: '0.06em', textTransform: 'uppercase',
            }}
          >
            <Icon name="whatsapp-logo" weight="fill" size={18} /> Pedir por WhatsApp
          </a>
        </div>
      ) : (
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 28 }} noValidate>

        {referencia && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            background: dahila.cream100, borderRadius: 10, padding: '10px 6px 10px 14px',
            fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink700, lineHeight: 1.5,
          }}>
            <span style={{ flex: 1 }}>
              Tu referencia: <strong style={{ fontWeight: 500, color: dahila.ink900 }}>{referencia.name}</strong>. Abajo contame qué le cambiarías: colores, largo, lana.
            </span>
            <button
              type="button"
              onClick={() => setSinReferencia(true)}
              aria-label={`Quitar ${referencia.name} como referencia`}
              style={{
                flexShrink: 0, width: 36, height: 36, background: 'transparent', border: 'none',
                cursor: 'pointer', color: dahila.ink500,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Icon name="x" size={14} />
            </button>
          </div>
        )}

        <Field label="¿Qué querés tejer?">
          <div className="encargo-grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
            {['Cardigan', 'Top', 'Set', 'Otro'].map((t) => (
              <button key={t} type="button" onClick={() => setTipo(t)} aria-pressed={tipo === t} style={{
                padding: '14px 8px', minHeight: 44, borderRadius: 8,
                background: tipo === t ? dahila.ink900 : '#fff',
                color: tipo === t ? '#fff' : dahila.ink900,
                border: `1px solid ${tipo === t ? dahila.ink900 : dahila.borderStrong}`,
                cursor: 'pointer',
                fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 400, letterSpacing: '0.04em',
                transition: `all 140ms ${dahila.ease}`,
              }}>{t}</button>
            ))}
          </div>
        </Field>

        <Field label="Tu nombre">
          <TextInput placeholder="¿Cómo te llamás?" value={name} onChange={setName} name="name" autoComplete="name" maxLength={80} />
        </Field>

        <div className="encargo-grid-2" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 24 }}>
          <Field label="WhatsApp" helper="Te respondo más rápido por acá.">
            <TextInput placeholder="+598 ..." value={whatsapp} onChange={setWhatsapp} type="tel" name="tel" autoComplete="tel" inputMode="tel" maxLength={40} />
          </Field>
          <Field label="Mail" helper="Si lo dejás, te avisamos por mail cada cambio de estado de tu encargo.">
            <TextInput placeholder="vos@correo.uy" type="email" value={email} onChange={setEmail} name="email" autoComplete="email" inputMode="email" maxLength={120} />
          </Field>
        </div>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500, margin: '-14px 0 0' }}>
          Con uno de los dos alcanza.
        </p>

        {email.trim() && (
          <label style={{
            display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer',
            fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, color: dahila.ink700,
            margin: '-8px 0 0', lineHeight: 1.5,
          }}>
            <input
              type="checkbox"
              checked={vipOptIn}
              onChange={(e) => setVipOptIn(e.target.checked)}
              style={{ marginTop: 2, width: 17, height: 17, accentColor: dahila.wine600, flexShrink: 0, cursor: 'pointer' }}
            />
            Quiero ver cada colección nueva 24 horas antes que el resto (lista VIP).
          </label>
        )}

        <Field label="Talle aproximado">
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {['XS', 'S', 'M', 'L', 'XL'].map((t) => (
              <button key={t} type="button" onClick={() => setTalle(t)} aria-pressed={talle === t} style={{
                width: 44, height: 44, borderRadius: 8,
                fontFamily: dahila.fontSans, fontSize: 12,
                border: `1px solid ${talle === t ? dahila.ink900 : dahila.borderStrong}`,
                background: talle === t ? dahila.ink900 : '#fff',
                color: talle === t ? '#fff' : dahila.ink900,
                cursor: 'pointer', transition: `all 140ms ${dahila.ease}`,
              }}>{t}</button>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>
            <SizeGuide />
          </div>
        </Field>

        <Field label="Contame de tu prenda" helper="Para qué la querés, qué colores te gustan, en qué lana — cuanto más detalles, mejor.">
          {/* Con la misma caja que los otros campos (VIS-14). */}
          <TextArea
            rows={5}
            // La línea de referencia sale del mismo tope: sin restarla, el
            // servidor recortaba el final de lo que escribió la clienta.
            maxLength={referenciaLinea ? MESSAGE_MAX - referenciaLinea.length - 2 : MESSAGE_MAX}
            value={message}
            onChange={setMessage}
          />
        </Field>

        {error && (
          <div role="alert" style={{
            background: 'rgba(182,49,74,0.06)',
            border: '1px solid rgba(182,49,74,0.24)',
            color: '#7a1e2f',
            padding: '12px 14px',
            borderRadius: 8,
            fontFamily: dahila.fontSans, fontSize: 13,
          }}>
            {error}
            {/* Resiliencia: si el guardado falló (base caída, sin red), el
                encargo no muere — WhatsApp con el pedido ya escrito es la
                salida que no depende de ningún servicio nuestro. Solo se
                ofrece cuando el formulario estaba completo (no en errores
                de validación, que se arreglan en el propio form). */}
            {name.trim() && (whatsapp.trim() || email.trim()) && (
              <a
                href={`${whatsappUrl.replace(/\/+$/, '')}?text=${encodeURIComponent(
                  `Hola Anush! Intenté mandar un encargo por la web y no pasó. Soy ${name.trim()}.\n` +
                  (referenciaLinea ? `${referenciaLinea}\n` : '') +
                  `Tipo de prenda: ${tipo || 'a definir'}\nTalle: ${talle || 'a definir'}\n` +
                  (message.trim() ? `Idea: ${message.trim()}\n` : '') +
                  '¿Lo coordinamos por acá?'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 10,
                  fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 500, color: '#1E8449',
                  textDecoration: 'underline', textUnderlineOffset: 3,
                }}
              >
                Mandalo directo por WhatsApp — ya va escrito →
              </a>
            )}
          </div>
        )}

        <Button variant="primary" size="lg" full type="submit" disabled={isPending}>
          {isPending ? 'Enviando...' : 'Enviar encargo'}
        </Button>
      </form>
      )}

      {/* Contenido propio debajo del formulario. Auditoría SEO 04/09/2026:
          "tejidos a medida montevideo" es la única consulta del rubro sin
          competencia real en Uruguay (devuelve clasificados y un directorio),
          y esta página era title + H1 + formulario, sin una línea que
          explicara cómo funciona. Las respuestas de acá alimentan además el
          FAQPage JSON-LD que publica la página (ver page.tsx). */}
      <section style={{ marginTop: 56, paddingTop: 36, borderTop: `1px solid ${dahila.border}` }}>
        <h2 style={{
          fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 26,
          lineHeight: 1.2, color: dahila.ink900, margin: '0 0 20px',
        }}>
          Cómo funciona un encargo a medida
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {ENCARGO_FAQ.map((f) => (
            <div key={f.q}>
              <h3 style={{
                fontFamily: dahila.fontSans, fontSize: 15.5, fontWeight: 500,
                color: dahila.ink900, margin: '0 0 6px', lineHeight: 1.45,
              }}>
                {f.q}
              </h3>
              <p style={{
                fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300,
                lineHeight: 1.75, color: dahila.ink700, margin: 0,
              }}>
                {f.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
