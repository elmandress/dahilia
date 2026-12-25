'use client'

import { useEffect, useState, useTransition } from 'react'
import Image from '@/components/ui/Foto'
import Link from 'next/link'
import { dahila, Eyebrow, Icon } from './ui/Primitives'
import { BLUR_DATA_URL } from '@/lib/types'
import { subscribeToVipList } from '@/lib/subscribe'
import { markVipSeen } from './VipForm'
import { safeAction } from '@/lib/safe-action'
import { parseDropDateUY } from '@/lib/drop-date'
import type { DropArriba } from '@/lib/home-sections'

/**
 * Bloque "Próximo drop" del home — la mecánica de expectativa del playbook de
 * drops (/admin/estrategia → Drops), como pieza reutilizable:
 *
 *   - Antes de la fecha: nombre + countdown + teaser + captura VIP
 *     ("lo ves 24 horas antes"). La escasez es real: cada drop es tejido a mano.
 *   - Pasada la fecha: "Ya está online" con CTA a la colección (si está
 *     publicada) o a la tienda.
 *
 * Todo llega de Configuración → "Próximo drop" (site_settings). Sin fecha
 * válida muestra "muy pronto" — nunca un countdown roto.
 */

export interface DropTeaserProps {
  name: string
  /** ISO local ("2026-11-15 10:00"). Inválida/vacía → sin countdown. */
  dateIso: string
  teaser: string
  imageUrl: string
  /** Link a la colección, solo si el server confirmó que está publicada. */
  collectionHref: string | null
  /** Hay piezas "en stock": pasada la fecha se ofrece verlas también. */
  hasReadyToShip?: boolean
  /** 'top' = pegado debajo del hero, con menos aire arriba. */
  placement?: 'top' | 'inline'
  /** El drop ya abrió según el servidor (dropHasLaunched). Es lo que se dibuja
   *  hasta que el componente monta y lee el reloj: el HTML del servidor decía
   *  "Muy pronto" y "Verlo 24 h antes" con el drop abierto, y al hidratar
   *  cambiaba (VIS-05). Así el servidor y la hidratación dicen lo mismo. */
  initialLive?: boolean
  /** Con placement 'top', cómo va en el celular (VIS-02, ver lib/home-sections). */
  variante?: DropArriba
}

// Hora de Uruguay y el mismo parser tolerante que el aviso a la lista (lib/drop-date).
function parseDropDate(iso: string): number | null {
  return parseDropDateUY(iso)?.getTime() ?? null
}

/** Días/horas/minutos restantes, en el idioma del resto del sitio. */
function remaining(target: number, now: number): { d: number; h: number; m: number } | null {
  const diff = target - now
  if (diff <= 0) return null
  const d = Math.floor(diff / 86_400_000)
  const h = Math.floor((diff % 86_400_000) / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  return { d, h, m }
}

function VipCapture() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const res = await safeAction(() => subscribeToVipList(email, 'drop'))
      if (!res) {
        setError('No pudimos anotarte: revisá tu conexión y probá de nuevo.')
        return
      }
      if (res.ok) {
        markVipSeen()
        setDone(res.already ? 'Ya estabas en la lista — lo vas a ver primero.' : '¡Lista! Lo vas a ver 24 horas antes que el resto.')
      } else {
        setError(res.error || 'No pudimos anotarte. Probá de nuevo.')
      }
    })
  }

  if (done) {
    return (
      <p role="status" style={{
        fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 400,
        color: dahila.wine600, margin: 0,
      }}>{done}</p>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="email"
          required
          placeholder="tu@correo.uy"
          aria-label="Tu email para ver el drop antes"
          name="email"
          autoComplete="email"
          maxLength={120}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, color: dahila.ink900,
            background: 'transparent', border: 'none',
            borderBottom: `1px solid ${dahila.borderStrong}`,
            padding: '10px 0 8px', minWidth: 200, flex: '1 1 auto',
          }}
        />
        <button
          type="submit"
          disabled={isPending}
          style={{
            fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 500,
            letterSpacing: '0.08em', textTransform: 'uppercase',
            background: dahila.ink900, color: '#fff', border: 'none',
            borderRadius: 8, padding: '12px 18px', cursor: isPending ? 'wait' : 'pointer',
            opacity: isPending ? 0.7 : 1, whiteSpace: 'nowrap',
          }}
        >
          {isPending ? 'Anotando…' : 'Verlo 24 h antes'}
        </button>
      </div>
      {error && (
        <span role="alert" style={{ fontFamily: dahila.fontSans, fontSize: 12, color: '#B6314A' }}>
          {error}
        </span>
      )}
    </form>
  )
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 54 }}>
      <span style={{
        fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(26px, 4vw, 36px)',
        lineHeight: 1.1, color: dahila.ink900, fontVariantNumeric: 'tabular-nums',
      }}>{value}</span>
      <span style={{
        fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.16em',
        textTransform: 'uppercase', color: dahila.ink500,
      }}>{label}</span>
    </div>
  )
}

export function DropTeaser({ name, dateIso, teaser, imageUrl, collectionHref, hasReadyToShip = false, placement = 'inline', initialLive = false, variante = 'compacto-movil' }: DropTeaserProps) {
  const target = parseDropDate(dateIso)
  // El countdown solo existe en el cliente (el HTML del server mostraría una
  // cuenta congelada y distinta → mismatch). Hasta montar: guiones.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    // Sincronizar con el reloj real es exactamente el caso de uso de un efecto.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const left = target && now ? remaining(target, now) : null
  // Hasta montar manda lo que calculó el servidor; después, el reloj (que
  // abre el drop en el momento justo aunque el HTML cacheado sea de antes).
  const isLive = now !== null ? target !== null && now >= target : initialLive

  // Arriba (debajo de la portada) no se anima la entrada: arranca en el primer
  // pantallazo y en reposo quedaba al 90 % de opacidad, lavado (VIS-04).
  const className = placement === 'top' ? `home-section sin-entrada drop-top drop-top--${variante}` : 'home-section'

  return (
    <section className={className} aria-label={`${isLive ? 'Ya está online' : 'Próximo drop'}: ${name}`} style={{ maxWidth: 1280, margin: placement === 'top' ? '32px auto 0' : '88px auto 0', padding: '0 24px' }}>
      <div className="home-banner" style={{
        display: 'grid', gridTemplateColumns: imageUrl ? '1fr 1.1fr' : '1fr',
        background: dahila.cream100, borderRadius: 20, overflow: 'hidden',
        alignItems: 'stretch', border: `1px solid ${dahila.border}`,
      }}>
        {imageUrl && (
          <div className="home-banner-img" style={{ position: 'relative', minHeight: 300 }}>
            <Image
              src={imageUrl}
              alt={`Adelanto del drop ${name}`}
              fill
              sizes="(max-width: 720px) 100vw, 600px"
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              style={{ objectFit: 'cover' }}
            />
          </div>
        )}
        <div className="drop-teaser-cuerpo" style={{
          padding: 'clamp(32px, 5vw, 56px)',
          display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16,
        }}>
          <Eyebrow>{isLive ? 'Ya está online' : 'Próximo drop'}</Eyebrow>
          <h2 style={{
            fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 'clamp(28px, 4vw, 42px)',
            lineHeight: 1.08, letterSpacing: '-0.02em', color: dahila.ink900, margin: 0,
          }}>{name}</h2>

          {!isLive && (
            left ? (
              <div aria-live="off" style={{ display: 'flex', gap: 'clamp(14px, 3vw, 28px)', alignItems: 'flex-start' }}>
                <CountdownUnit value={left.d} label={left.d === 1 ? 'día' : 'días'} />
                <CountdownUnit value={left.h} label="horas" />
                <CountdownUnit value={left.m} label="min" />
              </div>
            ) : (
              <span style={{
                fontFamily: dahila.fontSerif, fontStyle: 'italic', fontWeight: 300,
                fontSize: 18, color: dahila.ink700,
              }}>Muy pronto.</span>
            )
          )}

          {/* El texto del drop es de antes del lanzamiento ("Anotate en la
              Lista VIP para entrar 24 hs antes"): con el drop abierto quedaba
              diciendo algo vencido. */}
          {teaser && !isLive && (
            <p className="drop-teaser-texto" style={{
              fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 300, lineHeight: 1.7,
              color: dahila.ink700, margin: 0, maxWidth: 460,
            }}>{teaser}</p>
          )}

          {isLive ? (
            // Ya salió: la cuenta regresiva deja lugar a los caminos de compra.
            <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link
                href={collectionHref || '/tienda'}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: dahila.ink900, color: '#fff', textDecoration: 'none',
                  borderRadius: 10, padding: '13px 22px', minHeight: 44,
                  fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 400,
                  letterSpacing: '0.06em', textTransform: 'uppercase',
                }}
              >
                {collectionHref ? 'Ver la colección' : 'Ver la tienda'}
              </Link>
              {hasReadyToShip && (
                <Link
                  href="/tienda?ya=1"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    background: 'transparent', color: dahila.ink900, textDecoration: 'none',
                    borderRadius: 10, padding: '12px 21px', minHeight: 44,
                    border: `1px solid ${dahila.borderStrong}`,
                    fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 400,
                    letterSpacing: '0.06em', textTransform: 'uppercase',
                  }}
                >
                  Ver ya tejidas
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 440 }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 7,
                fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink700,
              }}>
                <Icon name="heart" size={14} color={dahila.wine600} />
                Cantidades chicas — es tejido a mano. La lista VIP compra primero.
              </span>
              <VipCapture />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
