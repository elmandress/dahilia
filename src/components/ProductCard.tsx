'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ImagenConRespaldo } from './ui/ImagenConRespaldo'
import type { Product, Discount } from '@/lib/types'
import {
  getEffectivePrice, getFinalPrice, resolveDiscountPercent, resolveDiscountEndsAt, getPrimaryPhoto, getScarcity, BLUR_DATA_URL,
  getPrimaryPhotoAlt, getListingSize, hasPriceRange, isReadyToShip,
} from '@/lib/types'
import { tieneVariantes } from '@/lib/catalog-ids'
import { useCart } from './CartProvider'
import { FavoriteButton } from './FavoriteButton'
import { dahila, Badge } from './ui/Primitives'
import { PriceBlock } from './ui/PriceBlock'
import { descuentoHastaTexto } from '@/lib/drop-date'
import { plazoCorto } from '@/lib/plazo'
import { TallesTarjeta } from './TallesTarjeta'

export function ProductCard({
  product,
  discounts,
  onQuickView,
  priority = false,
}: {
  product: Product
  discounts?: Discount[]
  onQuickView?: () => void
  // La foto de las primeras tarjetas de una grilla sin hero (/tienda,
  // /tienda/[categoría]) ES el LCP real de esa página — auditoría 03/09/2026.
  // Next 16 deprecó `priority`; fetchPriority="high" + loading="eager" es el
  // reemplazo, mismo patrón que ProductGallery/HomeClient/colecciones/[slug].
  priority?: boolean
}) {
  const { queueNote } = useCart()
  const [hover, setHover] = useState(false)

  const photo = getPrimaryPhoto(product)
  // Precio "desde": el del talle disponible más barato. Es el mismo número que
  // muestran /ig, el buscador y el JSON-LD (getListingSize en lib/types);
  // antes cada superficie usaba uno distinto (auditoría 12/09/2026).
  const listingSize = getListingSize(product)
  const listPrice = getEffectivePrice(product, listingSize)
  const discountPct = resolveDiscountPercent(product, discounts)
  const finalPrice = getFinalPrice(product, listingSize, discounts)
  const priceFrom = hasPriceRange(product)
  const hasDiscount = discountPct > 0 && listPrice > 0
  const hastaTexto = hasDiscount ? descuentoHastaTexto(resolveDiscountEndsAt(product, discounts)) : null
  const purchasable = product.status !== 'soldout' && !product.is_custom_only
  const scarcity = getScarcity(product)
  const readyNow = isReadyToShip(product)
  const availableSizeCount = (product.sizes ?? []).filter((s) => s.available !== false).length
  // Tiene talles pero ninguno disponible: no hay nada que sumar de un toque.
  const allSizesOut = (product.sizes?.length ?? 0) > 0 && availableSizeCount === 0
  // A subtle set of colour swatches gives variety at a glance (like ASOS/Zara
  // cards) without opening the product. Cap at five so the row never wraps.
  const swatches = (product.colors ?? []).slice(0, 5)

  const handleAction = (e: React.MouseEvent) => {
    // If a quick-view handler is provided (store grid), open it so the shopper
    // can choose a size.
    if (onQuickView) {
      e.stopPropagation()
      e.preventDefault()
      onQuickView()
      return
    }
  }

  return (
    // <Link> wraps the whole card so it works with Ctrl+click, middle-click,
    // and crawlers. The inner FavoriteButton and quick-add use e.stopPropagation()
    // so they don't trigger navigation.
    <Link
      href={`/tienda/${product.slug}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        textDecoration: 'none', color: 'inherit',
        display: 'flex', flexDirection: 'column',
        // minWidth: 0 — sin esto, una tarjeta con contenido que no puede
        // achicarse (precio en una sola línea, badges) queda con su ancho
        // mínimo fijado por ese contenido, y como es un ítem de grilla eso
        // puede forzar a la columna entera a crecer más de lo disponible.
        minWidth: 0,
      }}>

      <div style={{
        position: 'relative',
        aspectRatio: '3 / 4',
        borderRadius: 12, overflow: 'hidden',
        background: dahila.cream50,
      }}>
        <ImagenConRespaldo
          slug={product.slug}
          src={photo}
          alt={getPrimaryPhotoAlt(product)}
          fill
          quality={82}
          {...(priority ? { fetchPriority: 'high' as const, loading: 'eager' as const } : {})}
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          sizes="(max-width: 480px) 50vw, (max-width: 720px) 50vw, (max-width: 1280px) 25vw, 280px"
          style={{
            objectFit: 'cover',
            transition: `transform 600ms ${dahila.ease}`,
            transform: hover ? 'scale(1.03)' : 'scale(1)',
          }}
        />

        {/* Sold-out scrim so it reads as unavailable at a glance */}
        {product.status === 'soldout' && (
          <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.45)' }} />
        )}

        {/* Badge stack — discount wins, then soldout/badge/custom. En el
            celular el −N% va más compacto (card-sale-badge, globals.css):
            con el corazón y la barra de acción tapaban un cuarto de la foto. */}
        {hasDiscount && product.status !== 'soldout' ? (
          <span style={{ position: 'absolute', top: 10, left: 10 }}>
            <span className="card-sale-badge" style={{
              display: 'inline-flex', alignItems: 'center',
              background: '#B6314A', color: '#fff',
              fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 600,
              letterSpacing: '0.06em', padding: '5px 10px', borderRadius: 999,
            }}>−{discountPct}%</span>
          </span>
        ) : product.status === 'soldout' ? (
          <span style={{ position: 'absolute', top: 10, left: 10 }}><Badge tone="sold">Agotado</Badge></span>
        ) : product.badge ? (
          <span style={{ position: 'absolute', top: 10, left: 10 }}><Badge tone="white">{product.badge}</Badge></span>
        ) : product.is_custom_only ? (
          <span style={{ position: 'absolute', top: 10, left: 10 }}><Badge tone="cream">A medida</Badge></span>
        ) : null}

        {/* Top-right stack: heart (always) + honest scarcity tag below it, so
            neither collides with the discount/soldout badge (top-left) nor the
            hover action (bottom). Only the "last one" level shows on the card.
            A 4 px del borde: el círculo visible (32 px) queda a 10, como antes,
            y el resto de los 44 de área táctil es transparente. */}
        <div style={{
          position: 'absolute', top: 4, right: 4,
          display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2,
        }}>
          {/* Con la prenda: el AddToWishlist de Meta y el add_to_wishlist de
              GA4 dicen cuál se guardó, al precio de esta tarjeta (TRK-04). */}
          <FavoriteButton
            productId={product.id}
            product={{ slug: product.slug, name: product.name, price: finalPrice, category: product.category?.slug, variantes: tieneVariantes(product) }}
          />
          {scarcity?.level === 'last' && product.status !== 'soldout' && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', marginRight: 6,
              background: 'rgba(255,255,255,0.94)', color: '#B6314A',
              fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 600,
              letterSpacing: '0.04em', padding: '4px 9px', borderRadius: 999,
              boxShadow: dahila.shadowSm,
            }}>{scarcity.short}</span>
          )}
        </div>

        {/* La foto queda limpia (24/12/2026): comprar bajó al pie de la
            tarjeta (TallesTarjeta). La vista rápida sigue, con mouse. */}
        {purchasable && onQuickView && (
          <div className="card-vista" onClick={handleAction} style={{ opacity: hover ? 1 : 0, pointerEvents: hover ? 'auto' : 'none' }}>Vista rápida</div>
        )}
      </div>

      {/* El nombre arriba y, pegados al piso de la tarjeta, precio, plazo y
          botón (24/12/2026): con nombres de uno y de dos renglones en la misma
          fila, los botones quedaban uno más arriba que otro. */}
      <span className="card-nombre">{product.name}</span>
      <div className="card-pie">
        <PriceBlock list={listPrice} final={finalPrice} size="md" align="start" from={priceFrom} />
        {/* Siempre un renglón, aunque esté vacío, para que nada se corra. Con
            lista de espera activa el plazo queda corto (la cola manda) y se oculta. */}
        <span className={readyNow ? 'plazo plazo--ya' : 'plazo'}>
          {(readyNow || !queueNote.trim()) && product.status !== 'soldout' ? plazoCorto(product) : product.status === 'soldout' ? 'Agotada' : ''}
          {hastaTexto && product.status !== 'soldout' ? ` · ${hastaTexto}` : ''}
        </span>
        {swatches.length > 0 && (
          <span className="card-colores">
            {swatches.map((c) => <i key={c.id} title={c.name} aria-hidden style={{ background: c.hex || dahila.cream200 }} />)}
            {(product.colors?.length ?? 0) > swatches.length && <span>+{(product.colors!.length) - swatches.length}</span>}
          </span>
        )}
        {purchasable && !allSizesOut
          ? <TallesTarjeta product={product} onMasTalles={onQuickView} />
          : <span className="talles-tarjeta"><span className="talle-ancho">{product.is_custom_only ? 'Pedila a medida' : 'Ver la prenda'}</span></span>}
      </div>
    </Link>
  )
}
