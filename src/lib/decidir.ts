// "¿Me conviene?": por qué sí y por qué no, con los números de Anush. Lo arma el programa con
// lo que está cargado en el panel, así que no inventa ni gasta IA, y anda aunque el ayudante
// esté apagado. El ayudante usa esto mismo cuando ella le pregunta charlando (cerebro.ts).
import { formatUyu, HOURLY_FLOOR_UYU, recommendPrice, type PricingPeer } from './pricing'

export type Decision = { id: 'precio' | 'destacar' | 'descuento' | 'encargo'; pregunta: string; conviene: string; si: string[]; no: string[]; paso?: { t: string; link: string } }
export type PrendaParaDecidir = {
  id: string; slug: string; nombre: string; precio: number | null; estado: 'active' | 'draft' | 'soldout'
  horas?: number | null; material?: number | null; margen?: number | null; categoriaId?: string | null; peers?: PricingPeer[]
  fotos: number; tieneTexto: boolean; enStock: boolean; aMedida: boolean; descuento: number; /** 0 es la primera de la tienda. */ lugar: number; reel?: boolean
}
/** El descuento con el que se hace la cuenta: uno chico, de los que se usan. */
export const DESCUENTO_DE_PRUEBA = 15
const horasTexto = (h: number) => `${h.toLocaleString('es-UY')} ${h === 1 ? 'hora' : 'horas'}`

export function decidirPrenda(p: PrendaParaDecidir): Decision[] {
  const r = recommendPrice({ slug: p.slug, price: p.precio, hours: p.horas, materials: p.material, margin: p.margen, categoryId: p.categoriaId, peers: p.peers })
  const cobra = p.precio ? Math.round(p.precio * (100 - p.descuento) / 100) : null
  const porHora = (precio: number | null) => (precio && r.hours && r.materials != null ? Math.round((precio - r.materials) / r.hours) : null)
  const queda = porHora(cobra), conMenos = p.precio ? porHora(Math.round(p.precio * (100 - DESCUENTO_DE_PRUEBA) / 100)) : null
  const editar = `/admin/productos/${p.id}`, faltaCuenta = r.status === 'no-data', piso = formatUyu(HOURLY_FLOOR_UYU)

  const precio: Decision = { id: 'precio', pregunta: '¿Le subo el precio?', conviene: '', si: [], no: [], paso: { t: 'Abrir la prenda', link: editar } }
  if (faltaCuenta) {
    precio.conviene = 'Primero falta un dato'
    precio.no.push(p.precio ? 'No están cargadas las horas de tejido ni el gasto en material: sin eso no hay cuenta.' : 'No tiene precio cargado.')
    precio.paso = { t: 'Cargar horas y material', link: editar }
  } else {
    if (queda != null) (queda < HOURLY_FLOOR_UYU ? precio.si : precio.no).push(`Hoy te deja ${formatUyu(queda)} por hora de tejido. El mínimo legal es ${piso}.`)
    if (r.status === 'under') {
      precio.conviene = `Sí, de a poco: primero a ${formatUyu(r.nextPrice ?? r.fairPrice!)}`
      if (r.peer) precio.si.push(`${r.peer.name} ya se vende a ${formatUyu(r.peer.price)}, y es del mismo tipo.`)
      if (p.descuento > 0) precio.no.push(`Tiene ${p.descuento}% de descuento: antes de subirla, sacáselo.`)
      if (p.fotos < 3) precio.no.push(`Tiene ${p.fotos === 1 ? 'una sola foto' : `${p.fotos} fotos`}: sumale antes de subirla.`)
    } else if (r.status === 'hold') { precio.conviene = 'No, dejala así'; precio.no.push('Es barata a propósito: es la puerta para que te prueben o hagan un regalo.') }
    else { precio.conviene = 'No hace falta'; precio.no.push(r.margin > 0 ? `Ya cubre tu hora, el material y ${r.margin.toLocaleString('es-UY')}% de margen.` : 'Ya cubre tu hora y el material.') }
    if (r.source === 'tabla') precio.no.push('Las horas son estimadas, no las cargaste vos: confirmalas primero.')
  }

  const destacar: Decision = { id: 'destacar', pregunta: '¿La pongo primera en la tienda?', conviene: '', si: [], no: [] }
  if (p.enStock) destacar.si.push('Ya está tejida: quien la compra la recibe enseguida.')
  if (p.fotos >= 3) destacar.si.push(`Tiene ${p.fotos} fotos.`)
  if (p.reel) destacar.si.push('Tiene un video que la muestra puesta.')
  if (queda != null && queda >= HOURLY_FLOOR_UYU) destacar.si.push(`Te deja ${formatUyu(queda)} por hora: conviene vender más de esta.`)
  if (p.fotos < 3) destacar.no.push(p.fotos === 0 ? 'No tiene fotos.' : `Tiene ${p.fotos === 1 ? 'una sola foto' : 'solo dos fotos'}.`)
  if (!p.tieneTexto) destacar.no.push('No tiene descripción.')
  if (!p.enStock && p.estado === 'active') destacar.no.push('Se teje a pedido: si entran varias juntas, se alarga la espera.')
  if (queda != null && queda < HOURLY_FLOOR_UYU) destacar.no.push(`Te deja ${formatUyu(queda)} por hora, menos que el mínimo.`)
  destacar.conviene = p.estado === 'soldout' ? 'No, está agotada' : p.estado === 'draft' ? 'No, todavía es un borrador' : p.fotos === 0 || !p.tieneTexto ? 'Todavía no: completala primero' : p.lugar < 4 ? 'Ya está entre las primeras' : queda != null && queda < HOURLY_FLOOR_UYU * 0.75 ? 'Mejor otra que te deje más' : p.fotos < 3 ? 'Sí, pero sumale fotos' : 'Sí'
  if (p.estado === 'active' && (p.fotos < 3 || !p.tieneTexto)) destacar.paso = { t: 'Completar la prenda', link: editar }

  const descuento: Decision = { id: 'descuento', pregunta: '¿Le hago un descuento?', conviene: '', si: [], no: [] }
  if (p.enStock) descuento.si.push('Ya está tejida: es trabajo hecho que todavía no cobraste.')
  else descuento.no.push('Se teje a pedido: no hay nada parado para liquidar.')
  if (conMenos != null) (conMenos >= HOURLY_FLOOR_UYU ? descuento.si : descuento.no).push(`Con ${DESCUENTO_DE_PRUEBA}% menos te ${conMenos >= HOURLY_FLOOR_UYU ? 'seguirían quedando' : 'quedarían'} ${formatUyu(Math.max(0, conMenos))} por hora${conMenos >= HOURLY_FLOOR_UYU ? '' : `, abajo del mínimo de ${piso}`}.`)
  if (p.descuento > 0) descuento.no.push(`Ya tiene ${p.descuento}%.`)
  descuento.conviene = p.descuento > 0 ? 'Ya tiene uno' : p.estado !== 'active' ? 'No, ahora no se vende' : conMenos == null ? 'Primero cargá horas y material' : p.enStock && conMenos >= HOURLY_FLOOR_UYU ? `Puede ser: ${DESCUENTO_DE_PRUEBA}% y por pocos días` : 'No conviene'
  if (conMenos == null) descuento.paso = { t: 'Cargar horas y material', link: editar }
  else if (descuento.conviene.startsWith('Puede')) descuento.paso = { t: 'Abrir Descuentos', link: '/admin/descuentos' }

  return p.aMedida ? [precio, destacar].map((d) => (d.id === 'precio' && !p.precio ? { ...d, conviene: 'Se cotiza cada vez', no: ['Es solo a medida: el precio lo pasás en cada encargo.'], paso: undefined } : d)) : [precio, destacar, descuento]
}

export type EncargoParaDecidir = { /** La prenda de la tienda de la que parte, si la nombró. */ base: { nombre: string; precio: number | null; horas: number | null; material: number | null } | null; talle: boolean; medidas: boolean; fotos: number; dias: number; /** Lo que ya está tejiendo, sin este. */ enProceso: number; respondido: boolean }
export function decidirEncargo(e: EncargoParaDecidir): Decision {
  const d: Decision = { id: 'encargo', pregunta: '¿Lo tomo?', conviene: '', si: [], no: [] }, b = e.base
  const queda = b?.precio && b.horas && b.material != null ? Math.round((b.precio - b.material) / b.horas) : null
  if (b) d.si.push(b.horas ? `${b.nombre} ya la tejés: ${horasTexto(b.horas)}${b.material != null ? ` y ${formatUyu(b.material)} de material` : ''}.` : `${b.nombre} ya la tejés.`)
  else d.no.push('Es una idea suya: calculá horas y material antes de pasarle un precio.')
  if (queda != null) (queda >= HOURLY_FLOOR_UYU ? d.si : d.no).push(queda >= HOURLY_FLOOR_UYU ? `Al precio de la ficha te deja ${formatUyu(queda)} por hora.` : `Al precio de la ficha te deja ${formatUyu(queda)} por hora, menos que el mínimo: cobrale más.`)
  if (e.fotos > 0) d.si.push(e.fotos === 1 ? 'Mandó una foto de lo que quiere.' : `Mandó ${e.fotos} fotos de lo que quiere.`)
  if (e.talle || e.medidas) d.si.push(e.medidas ? 'Ya dejó sus medidas.' : 'Ya dejó el talle.')
  const falta = [!e.talle && !e.medidas ? 'el talle o las medidas' : '', !b && e.fotos === 0 ? 'una foto de lo que imagina' : ''].filter(Boolean)
  if (falta.length) d.no.push(`Falta ${falta.join(' y ')}.`)
  if (e.enProceso >= 3) d.no.push(`Ya tenés ${e.enProceso} en proceso: dale un plazo más largo.`)
  if (!e.respondido && e.dias > 2) d.no.push(`Espera respuesta hace ${e.dias} días: empezá por contestarle.`)
  d.conviene = falta.length ? `Sí, pero antes pedile ${falta.join(' y ')}` : !b ? 'Sí, si te cierra la cuenta' : e.enProceso >= 3 ? 'Sí, con más plazo' : 'Sí, pasale precio y plazo'
  return d
}
