'use client'

import { track } from '@/lib/analytics'

/**
 * Un <a> que registra el clic (Umami + GA4) antes de salir. Para páginas de
 * servidor que necesitan medir un link sin volverse componentes de cliente:
 * /ig tenía el WhatsApp sin medir y sin mensaje (auditoría 13/12/2026), y
 * con 0 carritos desde la bio no se sabía cuántos se iban al chat.
 */
export function LinkMedido({ href, evento, props, ga, children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  evento: string
  props?: Record<string, unknown>
  ga?: { name?: string; params?: Record<string, unknown> }
}) {
  return (
    <a {...rest} href={href} onClick={(e) => { track(evento, props, ga); rest.onClick?.(e) }}>
      {children}
    </a>
  )
}
