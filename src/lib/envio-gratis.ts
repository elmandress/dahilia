// Cuánto falta para el envío gratis (25/12/2026). Una sola cuenta para la ficha,
// el cajón y el carrito: el umbral es el de Configuración y el ahorro es el
// precio del departamento elegido. Puro, lo prueban las unitarias.
import { formatPrice } from './types'

export interface Gratis { llego: boolean; antes: string; monto?: string; despues: string; ahorro?: string; /** 0 a 1 */ avance: number }

export function envioGratis({ umbral, total, suma = 0, destino = null }: {
  umbral: number
  /** Lo que ya está en el carrito, con el cupón descontado. */
  total: number
  /** El precio de la prenda que se está mirando y todavía no se agregó. */
  suma?: number
  destino?: { depto: string; costo: number } | null
}): Gratis | null {
  if (!(umbral > 0) || total + suma <= 0) return null
  const va = total + suma, falta = umbral - va, a = destino ? ` a ${destino.depto}` : ''
  if (falta <= 0) return { llego: true, antes: suma > 0 && total < umbral ? `Con esta prenda, el envío${a} te sale gratis.` : `El envío${a} te sale gratis.`, despues: '', avance: 1 }
  return {
    llego: false,
    antes: suma <= 0 ? 'Te faltan ' : total > 0 ? 'Con lo que ya elegiste y esta prenda, te faltan ' : 'Con esta prenda te faltan ',
    monto: formatPrice(falta),
    despues: ' para el envío gratis.',
    ahorro: destino ? `Te ahorrás los ${formatPrice(destino.costo)} a ${destino.depto}.` : undefined,
    avance: Math.min(1, va / umbral),
  }
}
