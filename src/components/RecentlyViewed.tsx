'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import { dahila } from './ui/Primitives'
import { BLUR_DATA_URL, productPhotoAlt } from '@/lib/types'
import { recordRecentlyViewed, type RecentItem } from '@/lib/recentlyViewed'

export type { RecentItem }

/**
 * Records the current product into the recently-viewed list and renders the
 * other recent items as a strip. Purely client-side (localStorage) — no backend,
 * no tracking, helps shoppers get back to pieces they were comparing.
 */
export function RecentlyViewed({ current }: { current: RecentItem }) {
  const [items, setItems] = useState<RecentItem[]>([])
  const { slug, name, photo, price, desde } = current

  useEffect(() => {
    // localStorage is client-only, so this read + setState has to happen in an
    // effect. It runs once per product (current.slug) and reads an external
    // store, which is exactly what effects are for — the cascading-render the
    // lint rule guards against doesn't apply here.
    const next = recordRecentlyViewed({ slug, name, photo, price, desde })
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(next.filter((p) => p.slug !== slug))
    // Valores sueltos y no el objeto: la ficha arma `current` de nuevo en
    // cada render (al elegir talle o color) y eso re-registraba la visita.
  }, [slug, name, photo, price, desde])

  if (items.length === 0) return null

  return (
    <section style={{ marginTop: 72 }}>
      <h2 style={{
        fontFamily: dahila.fontDisplay, fontWeight: 300,
        fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase',
        color: dahila.ink900, margin: '0 0 24px', paddingBottom: 12,
        borderBottom: `1px solid ${dahila.border}`,
      }}>
        Viste hace poco
      </h2>
      <div className="recent-strip" style={{
        display: 'grid', gridAutoFlow: 'column',
        // Ancho fijo: con 'minmax(150px, 1fr)' una o dos prendas vistas se
        // estiraban a todo el ancho (tarjetas de 600×800 px con la foto pedida
        // a 160 px). Ahora son tarjetas chicas y el resto queda en el scroll.
        gridAutoColumns: 'clamp(128px, 36vw, 176px)',
        justifyContent: 'start',
        gap: 16, overflowX: 'auto', paddingBottom: 6,
        scrollSnapType: 'x proximity',
      }}>
        {items.map((p) => (
          <Link
            key={p.slug}
            href={`/tienda/${p.slug}`}
            style={{ textDecoration: 'none', color: 'inherit', scrollSnapAlign: 'start' }}
          >
            <div style={{
              position: 'relative', width: '100%', aspectRatio: '3 / 4',
              borderRadius: 10, overflow: 'hidden', background: dahila.cream50, marginBottom: 8,
            }}>
              <ImagenConRespaldo slug={p.slug} src={p.photo} alt={productPhotoAlt(p.name)} fill quality={82} sizes="(max-width: 600px) 36vw, 176px" placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />
            </div>
            <div style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 14, color: dahila.ink900, lineHeight: 1.2 }}>{p.name}</div>
            {p.price > 0 && (
              <div style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink700, marginTop: 2 }}>
                {p.desde ? 'Desde ' : ''}UYU {p.price.toLocaleString('es-UY')}
              </div>
            )}
          </Link>
        ))}
      </div>
    </section>
  )
}
