'use client'

// Comprar desde la tarjeta (24/12/2026). En la semana del 6 al 12/12, 103
// personas vieron una prenda y ninguna eligió talle: para elegirlo había que
// entrar a la ficha y bajar. Acá cada talle es un botón de 44 px que la suma al
// carrito con ESE talle, y el carrito se abre para confirmar (nada se cobra).
// Vive adentro del <Link> de la tarjeta: cada toque frena la navegación.
import { useState } from 'react'
import type { Product } from '@/lib/types'
import { sortSizes, variantLabel } from '@/lib/types'
import { useCart } from './CartProvider'
import { track } from '@/lib/analytics'

/** Más de cuatro no entran en media pantalla de celular. */
const MAX = 4

export function TallesTarjeta({ product, onMasTalles }: { product: Product; onMasTalles?: () => void }) {
  const { addToCart } = useCart()
  const [estado, setEstado] = useState<{ talle: string; ok: boolean } | null>(null)
  const talles = sortSizes(product.sizes)
  const disponibles = talles.filter((s) => s.available)
  const largos = talles.some((s) => s.size.length > 4)

  const sumar = async (e: React.MouseEvent, talle: string) => {
    e.preventDefault(); e.stopPropagation()
    if (estado) return
    setEstado({ talle, ok: false })
    const ok = await addToCart(product, talle, 1, { source: 'tarjeta' })
    if (!ok) { setEstado(null); return }
    track('talle_tarjeta', { product: product.slug, talle })
    setEstado({ talle, ok: true })
    setTimeout(() => setEstado(null), 1800)
  }

  if (disponibles.length <= 1) {
    const unico = disponibles[0]?.size ?? 'Único'
    return (
      <span className="talles-tarjeta">
        <button type="button" className="talle-ancho" onClick={(e) => sumar(e, unico)} aria-label={`Agregar ${product.name} al carrito`}>
          {estado?.ok ? 'Agregada' : estado ? 'Agregando…' : 'Agregar'}
        </button>
      </span>
    )
  }
  // Modelos con nombre largo ("Con caracolas") o muchos talles: a la ficha.
  if (largos || talles.length > MAX) {
    const texto = variantLabel(product.sizes) === 'Modelo' ? 'Elegir modelo' : 'Elegir talle'
    return (
      <span className="talles-tarjeta">
        {onMasTalles
          ? <button type="button" className="talle-ancho" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onMasTalles() }}>{texto}</button>
          : <span className="talle-ancho">{texto}</span>}
      </span>
    )
  }
  return (
    <span className="talles-tarjeta" role="group" aria-label={`Talles de ${product.name}`}>
      {talles.map((s) => (
        <button key={s.id} type="button" disabled={!s.available} onClick={(e) => sumar(e, s.size)}
          className={estado?.ok && estado.talle === s.size ? 'es-ok' : undefined}
          aria-label={`Agregar ${product.name} en talle ${s.size}`}>
          {estado?.talle === s.size ? (estado.ok ? '✓' : '…') : s.size}
        </button>
      ))}
    </span>
  )
}
