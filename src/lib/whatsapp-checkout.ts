// El pedido por WhatsApp, en piezas puras que comparten /carrito y el cajón
// (CRO-01, 04/11/2026): el mismo mensaje, la misma firma del carrito y los
// mismos ítems para /api/orders, salga de donde salga. Lo que toca el
// navegador (abrir WhatsApp, la traba, el registro) vive en
// components/checkout/useWhatsAppCheckout.ts.
//
// Puro a propósito (sin JSX ni next/*): lo prueban las unitarias con node:test.
import type { CartItem, Discount, Product } from './types'
import { formatPrice, getEffectivePrice, getFinalPrice, isReadyToShip, isUnicoLabel, variantLabel } from './types'
import { cartItemIssue } from './cart-summary'

type BuyableItem = Pick<CartItem, 'size' | 'qty'> & { product: Product }

export interface WhatsAppMessageOptions {
  /** Dominio canónico (SITE_URL): los links de cada prenda y el de /pedido. */
  siteUrl: string
  giftNote?: string
  coupon?: { code: string; discount: number; freeShipping: boolean } | null
  /** Umbral de envío gratis alcanzado (monto en UYU); null si no aplica. */
  freeShippingOver?: number | null
  /** El departamento elegido y su costo; null si no eligió. */
  envio?: { depto: string; costo: number } | null
  /** "UYU 200 a 360": lo que se dice si no eligió. */
  rango?: string
  /** Código de seguimiento (PED-XXXXXX): la clienta lo usa en /pedido. */
  trackingCode?: string
}

/**
 * El mensaje de WhatsApp con el pedido. Movido tal cual desde CarritoClient
 * (el texto no cambia: lo cuida el snapshot de tests/unit). Solo entran las
 * piezas que se pueden pedir, y con ellas se decide si se pregunta el plazo:
 * una agotada que quedó en el carrito no puede sumar la pregunta.
 */
export function buildWhatsAppMessage(
  items: BuyableItem[],
  discounts: Discount[],
  total: number,
  { siteUrl, giftNote, coupon, freeShippingOver, envio: destino, rango, trackingCode }: WhatsAppMessageOptions
): string {
  const pedibles = items.filter((i) => !!i.product && cartItemIssue(i) === null)
  const lines: string[] = []
  lines.push('Hola Anush! Quiero coordinar este pedido:')
  lines.push('')

  pedibles.forEach((item, idx) => {
    const list = getEffectivePrice(item.product, item.size)
    const unit = getFinalPrice(item.product, item.size, discounts)
    const subtotal = unit * item.qty
    const slug = item.product.slug
    const discounted = unit < list
    lines.push(`${idx + 1}. ${item.product.name}`)
    // "Modelo: Lisas" en Pulseras Terra (VIS-M4); los talles siguen diciendo
    // "Talle: M".
    if (!isUnicoLabel(item.size)) lines.push(`   • ${variantLabel(item.product.sizes)}: ${item.size}`)
    lines.push(`   • Cantidad: ${item.qty}`)
    // Anush sabe de entrada que no hay que tejerla.
    if (isReadyToShip(item.product)) lines.push('   • Ya tejida')
    if (discounted) {
      lines.push(`   • Precio unitario: ${formatPrice(unit)} (antes ${formatPrice(list)})`)
    }
    lines.push(`   • Subtotal: ${formatPrice(subtotal)}`)
    lines.push(`   ${siteUrl}/tienda/${slug}`)
    lines.push('')
  })

  if (coupon && coupon.discount > 0) {
    lines.push(`Cupón ${coupon.code}: −${formatPrice(coupon.discount)}`)
  }
  if (coupon?.freeShipping) {
    lines.push(`Cupón ${coupon.code}: envío gratis`)
  } else if (freeShippingOver) {
    lines.push(`Envío gratis (pedido arriba de ${formatPrice(freeShippingOver)})`)
  }
  // Sin envío gratis, el total es de las prendas: que el envío no aparezca
  // como sorpresa recién en el chat (recorridos 04/11/2026).
  const envioGratis = !!coupon?.freeShipping || !!freeShippingOver
  if (envioGratis) lines.push(`Total: ${formatPrice(total)}`)
  else if (destino) {
    lines.push(`Prendas: ${formatPrice(total)}`, `Envío a ${destino.depto}: ${formatPrice(destino.costo)}`, `Total: ${formatPrice(total + destino.costo)}`)
  } else lines.push(`Total de las prendas: ${formatPrice(total)} (+ envío${rango ? ` de ${rango}, según el departamento` : ' según zona'})`)
  if (giftNote) {
    lines.push('')
    lines.push(`🎁 Nota de regalo: "${giftNote}"`)
  }
  lines.push('')
  // El envío va en la pregunta (auditoría 12/09/2026): es la duda que más
  // frena, y así la primera respuesta ya puede traer el costo.
  // Si todo está tejido, preguntar el plazo era una vuelta de chat de más.
  // Con el envío gratis no se pregunta el costo (NEG-7): el mensaje decía
  // "Envío gratis" y dos renglones después pedía el costo de envío. Igual se
  // coordina cómo llega.
  // Renglón para completar (13/12/2026): con la zona en el primer mensaje,
  // Anush contesta el costo de envío sin una vuelta más de chat.
  if (destino && envioGratis) lines.push(`Va a: ${destino.depto}`)
  lines.push(destino ? 'Mi dirección o barrio: ' : rango ? 'Mi departamento y barrio: ' : 'Mi zona / barrio: ')
  const todoEnStock = pedibles.every((i) => isReadyToShip(i.product))
  const envio = envioGratis || destino ? 'cómo coordinamos el envío' : 'el costo de envío a mi zona'
  lines.push(todoEnStock
    ? `¿Me ${envioGratis || destino ? 'decís' : 'pasás'} ${envio} y cómo te pago? ¡Gracias!`
    : `¿Me confirmás el plazo, ${envio} y cómo te pago? ¡Gracias!`)
  if (trackingCode) {
    // Al final, para no tapar el pedido. Le sirve a Anush para ubicarlo en
    // el admin y a la clienta para seguirlo (12/10/2026).
    lines.push('')
    lines.push(`Código de pedido: ${trackingCode} (para seguirlo en ${siteUrl.replace(/^https?:\/\//, '')}/pedido)`)
  }
  // El derecho a arrepentirse queda escrito en el chat de la compra (27/12/2026).
  if (!trackingCode) lines.push('')
  lines.push(`Hay 10 días para arrepentirse de la compra, salvo lo hecho a medida: ${siteUrl.replace(/^https?:\/\//, '')}/arrepentimiento`)

  return lines.join('\n')
}

/** FNV-1a de 32 bits: corto, estable y sin dependencias (no es criptográfico). */
function fnv1a(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

/**
 * Huella del contenido del pedido: prendas, talles, cantidades, cupón y nota
 * (CRO-10, QA-11). Mientras no cambie, volver a tocar "Pedir por WhatsApp"
 * reabre el mismo pedido con el mismo código: no registra otro ni vuelve a
 * canjear el cupón. El orden de las prendas no cuenta.
 */
export function cartSignature(
  buyable: Array<Pick<CartItem, 'size' | 'qty'> & { product: Pick<Product, 'slug'> }>,
  couponCode: string | null | undefined,
  giftNote: string | null | undefined
): string {
  const piezas = buyable.map((i) => `${i.product.slug}|${i.size}|${i.qty}`).sort().join(';')
  return fnv1a(`${piezas}|${(couponCode ?? '').trim().toUpperCase()}|${(giftNote ?? '').trim()}`)
}

/**
 * Los ítems tal como se guardan en orders.items. Lleva el product_id (CRO-07):
 * el slug cambia si Anush edita el link, y descontar stock más adelante tiene
 * que ir por id. Va dentro del JSON, sin columna nueva.
 */
export function orderItemsPayload(buyable: BuyableItem[], discounts: Discount[]) {
  return buyable.map((i) => ({
    product_id: i.product.id,
    name: i.product.name,
    slug: i.product.slug,
    size: i.size,
    qty: i.qty,
    unit_price_uyu: getFinalPrice(i.product, i.size, discounts),
  }))
}
