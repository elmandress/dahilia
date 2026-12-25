// La lana que Anush quiere mostrar estos días. Se elige en /admin/lanas y se guarda en
// site_settings (clave `lana_destacada`): no hace falta SQL. La leen el chat y la tienda.
import { puntajeLana, type UsoPrenda, type Yarn } from './lanas'

export const LANA_DESTACADA_KEY = 'lana_destacada'
export const FRASE_MAX = 90
export type LanaDestacada = { id: string; frase: string; /** AAAA-MM-DD, incluido. Vacío: hasta que la saque. */ hasta: string }

export function leerDestacada(crudo: string | null | undefined): LanaDestacada | null {
  try {
    const j = JSON.parse(crudo || 'null') as Partial<LanaDestacada> | null
    if (!j || typeof j.id !== 'string' || !j.id) return null
    return { id: j.id, frase: typeof j.frase === 'string' ? j.frase.trim().slice(0, FRASE_MAX) : '', hasta: typeof j.hasta === 'string' && /^\d{4}-\d\d-\d\d$/.test(j.hasta) ? j.hasta : '' }
  } catch { return null }
}
/** ¿Todavía va? El último día cuenta entero, en hora de Uruguay. */
export const sigueVigente = (d: LanaDestacada, hoy = new Date()) => !d.hasta || new Date(`${d.hasta}T23:59:59-03:00`) >= hoy
/** La lana lista para mostrar, o null si no hay, se venció o Anush la ocultó. */
export function destacadaDe<T extends Pick<Yarn, 'id' | 'active'>>(crudo: string | null | undefined, lanas: T[], hoy = new Date()): { lana: T; frase: string } | null {
  const d = leerDestacada(crudo), lana = d && sigueVigente(d, hoy) ? lanas.find((y) => y.id === d.id && y.active) : null
  return d && lana ? { lana, frase: d.frase } : null
}
/** ¿Le sirve a esta prenda? Una lana de abrigo no se ofrece primera para un top, aunque
 *  Anush la destaque. No cuenta que sea de las que más usa: eso no la hace fresca. */
export const vaPara = (y: Yarn, uso: UsoPrenda) => puntajeLana({ ...y, name: '' }, uso) >= 0
/** La destacada primera, si está en la lista y le va a la prenda; las demás, como estaban. */
export function primeroLaDestacada<T extends Yarn>(lanas: T[], id: string | null | undefined, uso: UsoPrenda): T[] {
  const y = id ? lanas.find((l) => l.id === id) : undefined
  return y && vaPara(y, uso) ? [y, ...lanas.filter((l) => l !== y)] : lanas
}
