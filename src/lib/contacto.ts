// Un solo casillero para "tu WhatsApp o tu mail": menos campos, se completa más.
/** Si tiene forma de mail es mail; si tiene al menos 8 números, WhatsApp. */
export function whatsappOMail(texto: string): { whatsapp: string; email: string } {
  const t = texto.trim()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return { whatsapp: '', email: t }
  if (!t.includes('@') && t.replace(/\D/g, '').length >= 8) return { whatsapp: t, email: '' }
  return { whatsapp: '', email: '' }
}
