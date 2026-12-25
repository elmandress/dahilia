// Lo que sumó la web nueva (25/12/2026): el envío gratis, qué frase real va en
// cada lugar, la descripción de lo ya tejido y los ajustes que trae el código.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { envioGratis } from '@/lib/envio-gratis'
import { opinionDePrenda, opinionPara } from '@/lib/testimonios'
import { descripcionVisible } from '@/lib/descripcion'
import { AJUSTES_BASE, conBase } from '@/lib/ajustes-base'
import { DEPARTAMENTOS, envioConTabla, envioPorDepto, lineaEnvio } from '@/lib/envio'

const frase = (r) => `${r.antes}${r.monto ?? ''}${r.despues}${r.ahorro ? ` ${r.ahorro}` : ''}`
const salto = { depto: 'Salto', costo: 360 }

test('envío gratis: cuánto falta, en la ficha y en el carrito', () => {
  assert.equal(frase(envioGratis({ umbral: 4200, total: 0, suma: 1750 })), 'Con esta prenda te faltan UYU 2.450 para el envío gratis.')
  assert.equal(frase(envioGratis({ umbral: 4200, total: 1750, suma: 1600 })), 'Con lo que ya elegiste y esta prenda, te faltan UYU 850 para el envío gratis.')
  assert.equal(frase(envioGratis({ umbral: 4200, total: 1750, destino: salto })), 'Te faltan UYU 2.450 para el envío gratis. Te ahorrás los UYU 360 a Salto.')
})
test('envío gratis: al llegar cambia, justo en el umbral, y nunca con el umbral apagado', () => {
  assert.equal(frase(envioGratis({ umbral: 4200, total: 4200, destino: salto })), 'El envío a Salto te sale gratis.')
  assert.equal(frase(envioGratis({ umbral: 4200, total: 2000, suma: 2200 })), 'Con esta prenda, el envío te sale gratis.')
  assert.equal(frase(envioGratis({ umbral: 4200, total: 5000, suma: 300 })), 'El envío te sale gratis.')
  assert.equal(envioGratis({ umbral: 4200, total: 4199 }).llego, false)
  assert.equal(envioGratis({ umbral: 0, total: 5000 }), null)
  assert.equal(envioGratis({ umbral: 4200, total: 0 }), null)
})

const op = (author, text, product_id = null) => ({ id: author, author, location: null, text, product_id })
const L = [op('Belén', 'A mi y a mi bebé nos encantó!'), op('Cris', 'Bellísima la prenda que encargué', 'p1'), op('Kiara', 'Siempre con una atención hermosa'), op('Pablo', 'A mi esposa le encantó el set'), op('Natalia', 'El sweater superó mis expectativas'), op('Jimena', 'Adaptamos todos los detalles que quería')]
test('la frase de la ficha: primero quien compró esa prenda, después el mismo tipo, y si no una que no nombre otra', () => {
  assert.equal(opinionDePrenda(L, { id: 'p1', slug: 'x', name: 'Top X' }).author, 'Cris')
  assert.equal(opinionDePrenda(L, { id: 'p2', slug: 'sweater-net', name: 'Sweater net' }).author, 'Natalia')
  for (const slug of ['top-roma', 'bolso-lola', 'a', 'bc', 'def']) assert.ok(['Cris', 'Kiara', 'Jimena'].includes(opinionDePrenda(L, { id: 'p3', slug, name: 'Bolso' }).author), slug)
  assert.equal(opinionDePrenda([], { id: 'p1', slug: 'x', name: 'X' }), null)
})
test('A medida, el carrito y Regalos llevan la que habla de eso, o ninguna', () => {
  assert.equal(opinionPara(L, 'medida').author, 'Jimena')
  assert.equal(opinionPara(L, 'carrito').author, 'Kiara')
  assert.equal(opinionPara(L, 'regalo').author, 'Pablo')
  assert.equal(opinionPara([op('Ana', 'Hermoso')], 'carrito'), null)
})

test('lo ya tejido no dice que se teje al encargarlo', () => {
  const d = 'Top Roma es un top. Se teje a mano cuando la encargás. Envío a todo Uruguay.'
  assert.equal(descripcionVisible({ description: d, status: 'active', lead_time_weeks_min: 0 }), 'Top Roma es un top. Envío a todo Uruguay.')
  assert.equal(descripcionVisible({ description: d, status: 'active', lead_time_weeks_min: 2 }), d)
})

test('la tabla de envío que trae el código cubre los 19 departamentos, entre 200 y 360', () => {
  const t = envioPorDepto(AJUSTES_BASE)
  assert.deepEqual(t.map((x) => x.depto), DEPARTAMENTOS)
  assert.ok(t.every((x) => x.costo >= 200 && x.costo <= 360))
  assert.equal(lineaEnvio(AJUSTES_BASE), 'Envío de UYU 210 a 360, según tu departamento')
})
test('lo que carga Anush manda sobre lo que trae el código, también vacío', () => {
  assert.equal(envioPorDepto(conBase({ envio_departamentos: 'Salto 300' }))[0].costo, 300)
  assert.equal(envioPorDepto(conBase({ envio_departamentos: '' })).length, 0)
  assert.equal(conBase({ hero_title: 'x' }).hero_title, 'x')
})
test('con la tabla, el texto de Envíos no manda a preguntar el costo', () => {
  assert.equal(envioConTabla('Enviamos a todo Uruguay por DAC. El costo depende de dónde estés y lo coordinamos por WhatsApp antes de que pagues. Al exterior también mandamos.'), 'Enviamos a todo Uruguay por DAC. El costo depende de tu departamento: está acá abajo. Al exterior también mandamos.')
})
