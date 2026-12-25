import * as N from './nucleo.mjs'
import { costo } from './modelos'
import * as P from './mesa.mjs'
import { corregir } from './faltas.mjs'
import { consejos } from './consejo'
import { resumir } from './resumen'
import type { Fila, Tienda, Vista } from './panel'

// Una consulta de una clienta, de punta a punta: textos fijos → Claude → control
// del programa → segunda revisión. Si algo falla en el camino, contesta "eso te
// lo dice Anush" con el botón de WhatsApp. Nunca sale una respuesta sin revisar.
/** p: las prendas cuya foto mostró ese mensaje, para no repetirlas. */
export type Mensaje = { de: 'ella' | 'ia'; t: string; p?: string[] }
export type FotoElegida = { s: string; nombre: string; foto: string; pie: string; precio: string; plazo: string }
export type LanaElegida = { id: string; nombre: string; foto: string; color: string; pie: string }
/** Lo que la clienta ya eligió para un encargo, controlado por el programa. Llena el formulario de /encargo. */
export type Encargo = { prenda: string; idea: string; lana: string; colores: string[]; talle: string; medidas: string; detalles: string }
export type Respuesta = { respuesta: string; prendas: string[]; derivar: boolean; resumen: string; fotos: FotoElegida[]; lanas: LanaElegida[]; opciones: string[]; encargo: (Encargo & { texto: string[] }) | null; visto?: string; /** La IA no pudo contestar: el chat prueba con el buscador de la tienda. */ sinIA?: boolean }
type Revisada = { respuesta: string; prendas: string[]; derivar: boolean; resumen: string; visto?: string; frenado?: string; propio?: string; dijo?: string; sacadas?: unknown; lanas?: string[]; opciones?: string[]; encargo?: (Encargo & { nombre: string; lanaNombre: string }) | null }
export type Opciones = { clave: string; modelo: string; pedir?: typeof fetch; gasto?: (dolares: number) => void; esfuerzo?: 'low' | 'medium'; /** Para las pruebas: por qué el control no dejó pasar algo. La web no lo usa. */ traza?: (motivo: string) => void }

export async function claude(sistema: string, texto: string, { clave, modelo, pedir = fetch, gasto, esfuerzo = 'low' }: Opciones, foto?: string) {
  // ASISTENTE_URL solo la usa la copia local, para contestar con una IA de muestra.
  const r = await pedir(`${process.env.ASISTENTE_URL || 'https://api.anthropic.com'}/v1/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: modelo,
      // Estos modelos piensan antes de contestar y eso también cuenta: con poco
      // esfuerzo alcanza para esto, y el tope queda holgado para que no se corte.
      max_tokens: 4000,
      output_config: { effort: esfuerzo },
      // La hoja de la tienda queda guardada: releerla sale mucho menos.
      system: [{ type: 'text', text: sistema, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: foto ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: foto } }, { type: 'text', text: texto }] : texto }],
    }),
    signal: AbortSignal.timeout(foto ? 40_000 : 25_000),
  })
  if (!r.ok) throw new Error(`claude ${r.status}`)
  const j = await r.json()
  gasto?.(costo(modelo, j.usage))
  if (j.stop_reason !== 'end_turn') throw new Error(`claude cortó: ${j.stop_reason}`)
  return N.leerJson((j.content as { type: string; text?: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join(''))
}

/** ruta: en qué página está, para entender «¿y esta cuánto sale?». foto: JPEG en base64; se mira en este mensaje y no se guarda. */
export async function contestar(tienda: object, M: Mensaje[], o: Opciones, { ruta = '', foto }: { ruta?: string; foto?: string } = {}): Promise<Respuesta> {
  const E = { ...tienda, ruta, mira: ruta.match(/^\/tienda\/([a-z0-9-]+)$/)?.[1] ?? '' }
  const ultimo = M.filter((m) => m.de === 'ella').at(-1)?.t ?? ''
  const vistas = M.filter((m) => m.de === 'ia').slice(-2).flatMap((m) => m.p ?? [])
  const limpia = (r: Revisada): Respuesta => {
    const fotos = N.fotosPara(E, M, r, vistas) as FotoElegida[]
    const e = r.encargo ?? null, lanas = N.lanasFotos(E, M, r.lanas ?? [], e) as LanaElegida[]
    // El mensaje para Anush lo arma el programa con lo que ella eligió.
    return { respuesta: r.respuesta, prendas: fotos.map((f) => f.s), derivar: r.derivar, resumen: r.derivar && e ? `Quiero encargar: ${N.encargoTexto(e).join('. ')}.` : r.resumen, fotos: lanas.length && !foto && !N.muestraPrendas(M) ? [] : fotos, lanas, opciones: r.opciones ?? [], encargo: e && { prenda: e.prenda, idea: e.idea, lana: e.lana, colores: e.colores, talle: e.talle, medidas: e.medidas, detalles: e.detalles, texto: N.encargoTexto(e) }, ...(r.visto ? { visto: r.visto } : {}) }
  }
  // Para entender qué busca se arreglan las faltas; la IA lee lo que ella escribió.
  const suyo = M
  M = suyo.map((m) => (m.de === 'ella' ? { ...m, t: corregir(m.t) } : m))
  const fija = N.sinClaude(E, M)
  if (fija && (!foto || fija.derivar)) return limpia(fija as Revisada)
  try {
    const sistema = N.instruccionesClienta(E), charla = N.charla(suyo) + N.avisoTema(E, M) + N.avisoSaber(N.saberPara(E, M)) + N.avisoLanas(E, M) + N.avisoDonde(E) + N.avisoPedido(E, M) + (foto ? N.avisoFoto : '')
    const revisar = (x: unknown) => N.revisarClienta(x, E, M, { conRevisor: true, foto: !!foto }) as unknown as Revisada
    let r = revisar(await claude(sistema, charla, o, foto))
    if (r.frenado) o.traza?.(`frenado: ${r.frenado} << ${r.dijo ?? ''}`)
    if (r.frenado) r = revisar(await claude(sistema, `${charla}\n\nTu respuesta anterior no salió: ${r.frenado}. Escribila de nuevo, con casilleros para precios, plazos y fechas.`, o, foto))
    if (r.frenado) o.traza?.(`frenado dos veces: ${r.frenado} << ${r.dijo ?? ''}`)
    if (N.paraRevisar(r)) r = N.aplicarRevisor(r, await claude(N.hojaRevisor(E), N.casoRevisor(M, r, E), o), M) as unknown as Revisada
    if (r.sacadas) o.traza?.(`segunda revisión: ${JSON.stringify(r.sacadas)}`)
    return limpia(r)
  } catch (e) {
    console.error('asistente', e instanceof Error ? e.message : 'error')
    o.traza?.(`error: ${e instanceof Error ? e.message : ''}`)
    // Lo que el programa sabe solo (el envío, cómo se paga, los cambios) sale igual, aunque la IA no conteste.
    const fijo = foto ? null : (N.revisarClienta({ respuesta: '' }, E, M) as unknown as Revisada & { fijo?: string })
    if (fijo?.fijo && !fijo.frenado) return limpia(fijo)
    const suya = foto ? null : N.ensenadaSinIA(E, M)
    if (suya) return limpia(suya as Revisada)
    return { ...limpia(N.pasarConAnush(ultimo.slice(0, 500)) as Revisada), sinIA: true }
  }
}

/* ---------- el ayudante de Anush, en el panel ---------- */
export type Ficha = { nombre: string; categoria: string; material: string; descripcion: string; talles: string[]; horas: number | null; costoMaterial: number | null; plazo: [number, number] | null; avisos: string[]; visto: string; partesHoras: number[]; materiales: { que: string; cantidad: number; precio: number }[] }
export type Revision = { s: string; nombre: string; horas: number | null; material: number | null; dePanel: boolean; hoy: number; margen: number }

export type Guia = { id: string; q: string; link: string; boton: string; pasos: string[]; ojo?: string }
export type Caso = { codigo: string; donde: 'encargo' | 'pedido'; nombre: string; que: string; estado: string; dias: number; alertas: string[]; total: number | null; debe: number | null }
export type MensajeListo = { codigo: string; donde: string; nombre: string; texto: string; tel: string | null; mail: string | null; avisos: string[] }
type CasoEntero = Caso & { nuevo: boolean; tejer: boolean }
type Salida = { cambios?: unknown; guia?: unknown; pedidos?: { ver?: unknown } | null; mensaje?: unknown; para_siar?: { titulo?: unknown; detalle?: unknown } | null; decidir?: unknown; resumen?: unknown }

/** No escribe nada en la base: devuelve lo que propone, ya revisado por el programa. */
export async function contestarAnush(E: Tienda, D: object, M: Mensaje[], o: Opciones, { foto, ruta = '', soloLee = false }: { foto?: string; ruta?: string; /** No puede guardar: lo que propone va para copiar. */ soloLee?: boolean } = {}) {
  const casos = P.casosDe(D) as unknown as CasoEntero[], suyo = M.filter((m) => m.de === 'ella').map((m) => m.t).join(' . ')
  const j = ((await claude(N.instruccionesAnush(E, !!foto, P.hojaMesa(D, soloLee), soloLee), N.charla(M, 'Anush') + P.contextoMesa(D, M, { ruta, casos: casos as never[] }) + (foto ? '\nMandó una foto.' : ''), o, foto)) ?? null) as Salida | null
  const l = (Array.isArray(j?.cambios) ? j.cambios : []) as object[], dichos = N.numerosDichos(suyo)
  const mesa = P.proponerTodos(D, l.filter(P.esDeMesa), { dichos, foto: !!foto })
  const guia = ((P.GUIA as Guia[]).find((g) => g.id === j?.guia) ?? null) as Guia | null
  const sinCobros = !casos.some((c) => c.debe != null)
  const grupo = j?.pedidos && !(j.pedidos.ver === 'cobrar' && sinCobros) && Object.hasOwn(P.GRUPOS, String(j.pedidos.ver)) ? (P.GRUPOS as unknown as Record<string, [string, (c: CasoEntero) => boolean]>)[String(j.pedidos.ver)] : null
  const pedidos = grupo ? { titulo: grupo[0], casos: casos.filter(grupo[1]).map(({ codigo, donde, nombre, que, estado, dias, alertas, total, debe }): Caso => ({ codigo, donde, nombre, que, estado, dias, alertas, total, debe })) } : null
  const mensaje = P.mensajePara(casos, j?.mensaje, dichos) as MensajeListo | null
  const s = j?.para_siar, siar = typeof s?.titulo === 'string' && typeof s.detalle === 'string' && s.titulo.trim() && s.detalle.trim() ? { titulo: s.titulo.trim().slice(0, 120), detalle: s.detalle.trim().slice(0, 1500) } : null
  const consejo = consejos(D as Parameters<typeof consejos>[0], j?.decidir)
  const resumen = resumir(D as Parameters<typeof resumir>[0], j?.resumen)
  const permitidos = new Set(casos.flatMap((c) => [c.dias, c.total, c.debe]).filter((x) => x != null))
  const otros = j?.pedidos?.ver === 'cobrar' && sinCobros ? 'El panel no guarda quién te pagó. Los vendidos están en Pedidos.' : resumen ? 'Estos son los números.' : consejo.length ? 'Esto es lo que da la cuenta. Decidís vos.' : pedidos ? (pedidos.casos.length ? 'Esto es lo que hay.' : 'No hay nada en esa lista.') : mensaje ? 'Te lo dejé escrito. Miralo y mandalo vos.' : guia ? 'Se hace así.' : siar ? soloLee ? 'Eso no está en el panel. Te lo dejo escrito para SIAR.' : 'Eso no está en el panel. Se lo dejo escrito a SIAR.' : mesa.negados[0]
  const r = N.revisarAnush(j && { ...j, cambios: l.filter((c) => !P.esDeMesa(c)) }, E, M, { otros, cambia: mesa.filas.length > 0, permitidos, soloLee, informa: !!(resumen || pedidos || mensaje || guia || consejo.length) })
  const c = r.cambios as { E: Tienda; hechos: { titulo: string; avisos: string[] }[] } | null
  const p = r.revisar && E.prods.find((x) => x.s === r.revisar!.s)
  return {
    respuesta: r.respuesta as string,
    ficha: r.ficha as Ficha | null,
    revisar: r.revisar && p ? ({ ...r.revisar, nombre: p.n, hoy: N.final(p) as number, margen: p.co?.margen ?? E.numeros.margen } as Revision) : null,
    negados: [...new Set([...(r.negados as string[]), ...mesa.negados])].filter((x) => x !== r.respuesta),
    E: c?.E ?? null,
    mesa: { filas: mesa.filas as Fila[], vista: mesa.vista as Vista[] },
    titulo: [...(c?.hechos ?? []).map((h) => h.titulo), ...mesa.titulos].join('; '),
    avisos: [...new Set([...(c?.hechos ?? []).flatMap((h) => h.avisos), ...mesa.avisos])],
    guia, pedidos, mensaje, siar, consejo, resumen,
  }
}
