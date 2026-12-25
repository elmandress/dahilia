'use client'
// La línea del envío gratis: una frase y una raya fina que se va llenando. Sin
// carteles, sin cuenta regresiva y siempre en su lugar (25/12/2026).
import { useSyncExternalStore } from 'react'
import { Icon } from '@/components/ui/Primitives'
import { useCart } from '@/components/CartProvider'
import { couponMemory } from '@/lib/coupon-memory'
import { envioGratis } from '@/lib/envio-gratis'

const nada = () => () => {}

export function EnvioGratis({ total, suma = 0, id }: { total: number; suma?: number; /** Dónde está, para los estilos. */ id: 'ficha' | 'cajon' | 'carrito' }) {
  const { freeShippingThreshold, envio } = useCart()
  const r = envioGratis({ umbral: freeShippingThreshold, total, suma, destino: envio })
  if (!r) return null
  return (
    <div className={`gratis gratis--${id}${r.llego ? ' gratis--ya' : ''}`}>
      <p aria-live="polite"><Icon name={r.llego ? 'check' : 'truck'} size={18} /><span>{r.antes}{r.monto && <strong>{r.monto}</strong>}{r.despues}{r.ahorro ? ` ${r.ahorro}` : ''}</span></p>
      <span className="gratis-raya" aria-hidden><i style={{ transform: `scaleX(${r.avance})` }} /></span>
    </div>
  )
}

/** En la ficha: cuenta lo que ya hay en el carrito más esta prenda, sin contarla dos veces. */
export function EnvioGratisFicha({ productoId, precio }: { productoId: string; precio: number }) {
  const { cartTotal, buyableItems, hasMounted } = useCart()
  // Con un cupón guardado la cuenta la hace /carrito, que lo valida.
  const cupon = useSyncExternalStore(nada, couponMemory.read, () => null)
  if (cupon) return null
  const esta = hasMounted && buyableItems.some((i) => i.product.id === productoId)
  return <EnvioGratis id="ficha" total={hasMounted ? cartTotal : 0} suma={esta ? 0 : precio} />
}
