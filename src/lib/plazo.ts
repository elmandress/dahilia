// El plazo en pocas palabras, para tarjetas y vidriera (24/12/2026). Antes la
// tarjeta decía "2–3 sem." o "En stock" a 11 px: acá dice qué pasa con la prenda.
import type { Product } from './types'
import { isReadyToShip } from './types'

export function plazoCorto(p: Product): string {
  if (p.status === 'soldout') return 'Agotada'
  if (isReadyToShip(p)) return 'Ya tejida'
  const a = Math.min(p.lead_time_weeks_min, p.lead_time_weeks_max), b = Math.max(p.lead_time_weeks_min, p.lead_time_weeks_max)
  if (!(b > 0)) return ''
  return a > 0 && a !== b ? `Se teje en ${a} a ${b} semanas` : `Se teje en ${b} ${b === 1 ? 'semana' : 'semanas'}`
}
