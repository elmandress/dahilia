'use client'
// "¿A qué departamento va?" (25/12/2026). Se elige una vez y se recuerda: el
// mismo dato vale en la ficha, el carrito, el cajón y el mensaje de WhatsApp.
import { useId } from 'react'
import { useCart } from './CartProvider'
import { formatPrice } from '@/lib/types'

export function EnvioDepto({ conCosto = true }: { conCosto?: boolean }) {
  const { envios, envio, elegirDepto } = useCart(), id = useId()
  if (!envios.length) return null
  return (
    <div className="envio-depto">
      <label htmlFor={id}>¿A qué departamento va?</label>
      <select id={id} className="envio-select" value={envio?.depto ?? ''} onChange={(e) => elegirDepto(e.target.value)}>
        <option value="">Elegí tu departamento</option>
        {envios.map((x) => <option key={x.depto} value={x.depto}>{x.depto}</option>)}
      </select>
      {conCosto && envio && <p aria-live="polite">Envío a {envio.depto}: <strong>{formatPrice(envio.costo)}</strong></p>}
    </div>
  )
}
