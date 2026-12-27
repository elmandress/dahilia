import test from 'node:test'
import assert from 'node:assert/strict'
import { preguntasDePrenda as q } from '../../src/lib/preguntas-prenda.ts'

test('una prenda con talle L pregunta por ese talle', () => {
  assert.deepEqual(q({ nombre: 'Top Julieta', categoria: 'tops', talles: ['S', 'M', 'L'] }), ['¿Me queda si soy talle L?', '¿Pica?', '¿Da calor?'])
  assert.equal(q({ nombre: 'Cardi', categoria: 'cardigans', talles: ['S/M', 'M/L'] })[0], '¿Me queda si soy talle L?')
})
test('sin talle grande pregunta si se teje', () => {
  assert.equal(q({ nombre: 'Poncho Été', categoria: 'sweaters', talles: ['Único'] })[0], '¿La tejen en talle L?')
})
test('un bolso no pregunta si pica ni por talles', () => {
  const l = q({ nombre: 'Bolso Mar', categoria: 'accesorios', talles: ['Único'] })
  assert.ok(!l.some((x) => /pica|talle/i.test(x)))
})
test('una bufanda sí pregunta si pica', () => assert.ok(q({ nombre: 'Bufanda Sophie', categoria: 'accesorios', talles: [] }).includes('¿Pica?')))
test('la tarjeta de regalo tiene las suyas', () => assert.deepEqual(q({ nombre: 'Tarjeta', categoria: null, talles: [] })[0], '¿Qué trae?'))
test('siempre tres, cortas', () => { for (const c of ['tops', 'accesorios', null]) { const l = q({ nombre: 'X', categoria: c, talles: [] }); assert.equal(l.length, 3); assert.ok(l.every((x) => x.length <= 28)) } })
