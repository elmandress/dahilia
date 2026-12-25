'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ProductCard } from '@/components/ProductCard'
import type { Discount, Product } from '@/lib/types'
import { track } from '@/lib/analytics'

/** Ocho prendas y dos listas: las elegidas y las que ya están tejidas. */
export function Elegidas({ destacadas, yaTejidas, totalYa, discounts }: { destacadas: Product[]; yaTejidas: Product[]; totalYa: number; discounts: Discount[] }) {
  const [ya, setYa] = useState(false)
  const ver = ya ? yaTejidas : destacadas
  return (
    <section className="sim-ancho sim-elegidas" aria-label="Prendas" data-seccion="nuevo">
      <div className="sim-elegidas-cab">
        <div role="group" aria-label="Qué mostrar">
          <button type="button" aria-pressed={!ya} onClick={() => setYa(false)}>Destacadas</button>
          {yaTejidas.length > 0 && <button type="button" aria-pressed={ya} onClick={() => { setYa(true); track('home_ya_tejidas', {}) }}>Ya tejidas</button>}
        </div>
        <Link href={ya ? '/tienda?ya=1' : '/tienda'} className="sim-link">{ya ? `Ver las ${totalYa}` : 'Ver todo'}</Link>
      </div>
      <div className="sim-grilla">
        {ver.map((p) => <ProductCard key={p.id} product={p} discounts={discounts} />)}
      </div>
    </section>
  )
}
