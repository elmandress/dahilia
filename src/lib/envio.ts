// La línea de envío que ven la ficha, el carrito y el cajón (10/11/2026).
// Si en Configuración está la tabla por departamento (25/12/2026), manda ella:
// se elige el departamento y queda un precio. Si no, los montos de Montevideo y
// del interior; y si no hay ningún monto, vuelve el texto libre ("Envío — línea
// corta"). Nunca se muestra un monto que no cargó la dueña.
//
// Puro (sin JSX ni next/*): lo usan el layout y la ficha, y lo prueban las
// unitarias (tests/unit/envio.test.mjs).
import { parseMoneyUYU } from './parse-money'
import { formatPrice } from './types'

export const DEPARTAMENTOS = ['Artigas', 'Canelones', 'Cerro Largo', 'Colonia', 'Durazno', 'Flores', 'Florida', 'Lavalleja', 'Maldonado', 'Montevideo', 'Paysandú', 'Río Negro', 'Rivera', 'Rocha', 'Salto', 'San José', 'Soriano', 'Tacuarembó', 'Treinta y Tres']
export interface EnvioDepto { depto: string; costo: number }

const liso = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

/**
 * La tabla de Configuración (envio_departamentos), un renglón por departamento:
 * "Canelones 240". También acepta varios juntos: "Salto, Rivera: 360". Lo que no
 * se entiende se saltea, y el departamento que falta se coordina por WhatsApp.
 */
export function envioPorDepto(settings: Record<string, string | undefined>): EnvioDepto[] {
  const costos = new Map<string, number>()
  for (const renglon of (settings.envio_departamentos ?? '').split(/\n|;/)) {
    // También con el precio adelante, como va en el mensaje para Anush: "240: Canelones, Florida".
    const alReves = renglon.match(/^\s*(?:UYU|\$)?\s*(\d[\d.]*)\s*[:=]?\s+(\D+)$/i)
    const m = alReves ? [renglon, alReves[2], alReves[1]] : renglon.match(/^(.*?)[\s:=]*(?:UYU|\$)?\s*(\d[\d.]*)\s*$/i), n = m ? parseMoneyUYU(m[2]) : null
    if (!m || n == null || n <= 0) continue
    for (const x of m[1].split(',')) {
      const d = DEPARTAMENTOS.find((y) => liso(y) === liso(x))
      if (d) costos.set(d, n)
    }
  }
  return DEPARTAMENTOS.filter((d) => costos.has(d)).map((depto) => ({ depto, costo: costos.get(depto)! }))
}

/** "UYU 200 a 360", o "UYU 250" si todos salen lo mismo. */
export function rangoEnvio(tabla: EnvioDepto[]): string {
  const c = tabla.map((x) => x.costo), a = Math.min(...c), b = Math.max(...c)
  return a === b ? formatPrice(a) : `${formatPrice(a)} a ${formatPrice(b).replace(/^\D+/, '')}`
}

export function lineaEnvio(settings: Record<string, string | undefined>): string | null {
  // 0 o vacío = sin dato (un "UYU 0" se leería como envío gratis, y eso se
  // configura aparte, con "Envío gratis desde").
  const monto = (v: string | undefined) => {
    const n = parseMoneyUYU(v ?? '')
    return n != null && n > 0 ? n : null
  }
  const mvd = monto(settings.envio_montevideo)
  const interior = monto(settings.envio_interior)
  const retiro = (settings.envio_retiro ?? '').trim()
  const partes: string[] = []
  const tabla = envioPorDepto(settings)
  // Montos todavía sin confirmar (envio_aproximado = true): se dicen como aproximados.
  const envio = settings.envio_aproximado === 'true' ? 'Envío aprox.' : 'Envío'
  if (tabla.length) {
    partes.push(`Envío de ${rangoEnvio(tabla)}, según tu departamento`)
  } else if (mvd != null && interior != null) {
    partes.push(`${envio}: Montevideo ${formatPrice(mvd)} · interior ${formatPrice(interior)}`)
  } else if (mvd != null) {
    partes.push(`${envio} a Montevideo ${formatPrice(mvd)} · interior a coordinar`)
  } else if (interior != null) {
    partes.push(`${envio} al interior ${formatPrice(interior)} · Montevideo a coordinar`)
  }
  if (partes.length === 0) return null
  if (retiro) partes.push(`o retiro en ${retiro}`)
  return partes.join(' · ')
}

/** El texto de "Envíos" de Configuración, cuando abajo va la tabla: la frase que manda a preguntar el costo pasa a señalarla. */
export const envioConTabla = (texto: string): string => texto.replace(/El costo depende de[^.]*?(?:coordinamos|paso)[^.]*\./i, 'El costo depende de tu departamento: está acá abajo.')
