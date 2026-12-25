// Los modelos que se pueden probar y lo que cobran, en dólares por millón de
// "tokens" (lista de precios de Anthropic, diciembre de 2026). Sirve para llevar
// la cuenta del tope diario; la factura de verdad es la de Anthropic.
export type Uso = { input_tokens?: number; output_tokens?: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null }
export const MODELOS = {
  haiku: { id: 'claude-haiku-5-5', nombre: 'Haiku', entra: 0.1, sale: 0.5, guarda: 0.125, relee: 0.01 },
  sonnet: { id: 'claude-sonnet-5-6', nombre: 'Sonnet', entra: 2, sale: 10, guarda: 2.5, relee: 0.1 },
  opus: { id: 'claude-opus-5-6', nombre: 'Opus', entra: 4, sale: 20, guarda: 5, relee: 0.2 },
} as const
export type Cual = keyof typeof MODELOS

export function costo(modelo: string, u: Uso | undefined): number {
  const m = Object.values(MODELOS).find((x) => x.id === modelo)
  if (!m || !u) return 0
  return ((u.input_tokens ?? 0) * m.entra + (u.output_tokens ?? 0) * m.sale + (u.cache_creation_input_tokens ?? 0) * m.guarda + (u.cache_read_input_tokens ?? 0) * m.relee) / 1e6
}

/**
 * Freno propio: cuánto pueden gastar por día los dos asistentes juntos
 * (ASISTENTE_TOPE_DIA, en dólares). Vive en la memoria de cada instancia, así que
 * en la web es una segunda valla: el tope de verdad es el de la cuenta de Claude.
 */
const cuenta = ((globalThis as { __gastoAsistente?: { dia: string; van: number } }).__gastoAsistente ??= { dia: '', van: 0 })
export function anotarGasto(d: number) {
  const dia = new Date().toISOString().slice(0, 10)
  if (cuenta.dia !== dia) { cuenta.dia = dia; cuenta.van = 0 }
  cuenta.van += d
}
export function hayTope(): boolean { anotarGasto(0); return cuenta.van >= (Number(process.env.ASISTENTE_TOPE_DIA) || 0.5) }

/**
 * Los dos interruptores. Sin ANTHROPIC_API_KEY no existe ninguno. El chat de la
 * tienda se apaga en /admin/configuracion (asistente_enabled) o con
 * ASISTENTE_ACTIVO=false; el ayudante del panel, con ASISTENTE_PANEL_ACTIVO=false.
 */
export const chatPrendido = (ajustes: Record<string, string | null | undefined> = {}) => !!process.env.ANTHROPIC_API_KEY && process.env.ASISTENTE_ACTIVO !== 'false' && ajustes.asistente_enabled !== 'false'
export const ayudantePrendido = () => !!process.env.ANTHROPIC_API_KEY && process.env.ASISTENTE_PANEL_ACTIVO !== 'false'

/** El que contesta en la tienda y en el panel. */
export const modeloDelSitio = () => process.env.ASISTENTE_MODELO || MODELOS.haiku.id
