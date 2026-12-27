// El mensaje del "Botón de arrepentimiento" (27/12/2026). Puro: lo prueban las unitarias.
export interface Arrepentimiento { nombre: string; pedido: string; fecha: string; contacto: string }

/** El aviso que le llega a Anush. La fecha y la hora de envío quedan escritas: es el comprobante. */
export function mensajeDeArrepentimiento(d: Arrepentimiento, enviado: string): string {
  return ['Hola, me arrepentí de mi compra.', '', `Nombre: ${d.nombre.trim()}`, `Pedido: ${d.pedido.trim()}`,
    `Lo recibí o lo compré el: ${d.fecha.split('-').reverse().join('/')}`, `Contacto: ${d.contacto.trim()}`, `Enviado: ${enviado}`].join('\n')
}
