'use client'

// /ig no lleva el menú de la tienda, pero desde que se agrega con un toque el
// carrito tiene que estar siempre a la vista (25/12/2026). Mismo alto que Header.
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { Icon } from '@/components/ui/Primitives'
import { useCart } from '@/components/CartProvider'
import { precargarCajon } from '@/components/cart-drawer-carga'

export function CabezalIg() {
  const { cartCount, hasMounted, openDrawer } = useCart(), hay = hasMounted && cartCount > 0
  return (
    <header className="ig-cabezal" style={{ position: 'sticky', top: 0 }}>
      <Link href="/" className="ig-cabezal-marca"><Image src="/isotype-color.png" alt="" width={30} height={30} loading="eager" style={{ objectFit: 'contain' }} /><span>DAHILA</span></Link>
      <button type="button" className="ig-cabezal-bolsa" onClick={openDrawer} onPointerDown={precargarCajon} onFocus={precargarCajon} aria-label={`Abrir carrito${hay ? ` (${cartCount})` : ''}`}>
        <Icon name="shopping-bag" size={22} />
        {hay && <span key={cartCount} aria-hidden="true" className="cart-badge-pop">{cartCount}</span>}
      </button>
    </header>
  )
}
