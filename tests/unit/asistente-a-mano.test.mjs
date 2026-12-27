// El ayudante de Anush sin permiso para guardar: deja todo para copiar, lleva a la pantalla y cuenta ventas y stock.
import test from 'node:test'
import assert from 'node:assert/strict'
import { paraHacerAMano } from '../../src/lib/asistente/a-mano.ts'
import { resumir } from '../../src/lib/asistente/resumen.ts'
import { NOMBRE } from '../../src/lib/asistente/nombre.mjs'

const products = [{ id: 'p1', name: 'Poncho', status: 'active', base_price_uyu: 1560, lead_time_weeks_min: 0, lead_time_weeks_max: 0, sizes: [{ id: 't1', size: 'M' }], media: [] }, { id: 'p2', name: 'Top', status: 'soldout', base_price_uyu: 900, lead_time_weeks_min: 2, lead_time_weeks_max: 3, sizes: [], media: [] }]
const fila = (tabla, id, campo, despues) => ({ tabla, id, campo, antes: null, despues })

test('cada cambio lleva a su pantalla y los textos se copian', () => {
  const r = paraHacerAMano(products, [fila('products', 'p1', 'description', 'Un poncho liviano para la playa'), fila('product_sizes', 't1', 'price_uyu', '1700'), fila('site_settings', 'hero_title', 'value', 'Verano tejido')],
    [{ que: 'Poncho: descripción', antes: '(vacío)', despues: 'Un poncho liviano para la playa' }, { que: 'Poncho, talle M', antes: '$ 1.560', despues: '$ 1.700' }], ['Se ve en toda la web apenas aceptes.', 'Hoy hay un descuento general de 10% prendido.'])
  assert.deepEqual(r.pantallas.map((x) => x.link), ['/admin/productos/p1', '/admin/configuracion#campo-hero_title'])
  assert.deepEqual(r.cosas.map((x) => x.copiar), [true, false])
  assert.equal(r.avisos.length, 1)
})
test('lo que se crea se separa en partes, sin datos internos', () => {
  const r = paraHacerAMano(products, [fila('testimonials', 'n1', '*', JSON.stringify({ text: 'Me encantó, llegó divino', author: 'Ana', product_id: 'p1' }))], [{ que: 'Reseña nueva', antes: 'no está', despues: 'texto: x' }], [])
  assert.deepEqual(r.cosas.map((x) => [x.que, x.copiar]), [['Texto', true], ['Nombre', false]])
})
test('las ventas cuentan solo lo marcado como vendido, en el mes de Uruguay', () => {
  const o = (created_at, status, plata) => ({ created_at, status, purchase_value_uyu: plata, items: [{ name: 'Poncho', qty: 1 }] })
  // 1/12 a las 2 de la mañana UTC todavía es 30 de noviembre acá.
  const D = { products, pedidos: [o('2026-12-01T02:00:00Z', 'vendido', 1000), o('2026-12-10T12:00:00Z', 'vendido', 1560), o('2026-12-20T12:00:00Z', 'vendido', '900'), o('2026-12-21T12:00:00Z', 'nuevo', null)], encargos: [] }, hoy = new Date('2026-12-26T12:00:00Z')
  const v = (q) => Object.fromEntries(resumir(D, q, hoy).filas.map((f) => [f.t, f.v]))
  assert.equal(v('ventas_mes').Vendido, '$2.460'); assert.equal(v('ventas_mes')['Pedidos vendidos'], '2'); assert.equal(v('ventas_mes')['Pedidos sin marcar'], '1')
  assert.equal(v('ventas_mes_pasado').Vendido, '$1.000')
  assert.equal(resumir({ products }, 'ventas_mes', hoy).filas[0].v, '$0')
  assert.equal(resumir(D, 'cualquiera', hoy), null)
})
test('el stock y las agotadas salen de Productos', () => {
  assert.deepEqual(resumir({ products }, 'stock').filas, [{ t: 'Poncho', v: '$1.560' }])
  assert.equal(resumir({ products }, 'agotadas').titulo, 'Agotadas: 1')
})
test('el asistente de la tienda tiene un nombre, y uno solo', () => assert.equal(NOMBRE, 'Lanita'))
test('si preguntan el nombre junto con otra cosa, también se contesta la otra', async () => {
  const N = await import('../../src/lib/asistente/nucleo.mjs')
  const E = { prods: [], envios: { Salto: 210 }, medidaNueva: true }, dice = (t) => [{ de: 'ella', t }]
  for (const t of ['¿Cómo te llamás?', 'hola, cómo te llamás?', 'quién sos?', '¿Cuál es tu nombre?']) assert.match(N.sinClaude(E, dice(t)).respuesta, /^Soy Lanita/, t)
  const t = 'hola, cómo te llamás? este se puede hacer en negro?'
  assert.equal(N.sinClaude(E, dice(t)), null)
  assert.match(N.avisoTema(E, dice(t)), /Soy Lanita, el asistente con IA de la tienda\.».*Contestá solo lo demás/s)
})
