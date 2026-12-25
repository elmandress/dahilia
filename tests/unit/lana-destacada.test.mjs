// La lana que Anush destaca, en /lanas y en A medida. Correr: npm run test:unit
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { primeroLaDestacada, vaPara, destacadaDe } from '../../src/lib/lana-destacada.ts'

const L = (id, name, fiber, specs = null) => ({ id, name, fiber, specs, active: true, colors: [] })
const algodon = L('a', 'Algodón fino', 'algodon'), merino = L('m', 'Merino', 'lana'), otra = L('o', 'Mezcla', 'mezcla')

test('la destacada va primera y las demás quedan como estaban', () => {
  assert.deepEqual(primeroLaDestacada([algodon, otra, merino], 'o', 'abrigo').map((y) => y.id), ['o', 'a', 'm'])
})
test('una lana de abrigo no se ofrece primera para un top, aunque sea de las que más usa', () => {
  assert.equal(vaPara(merino, 'verano'), false)
  assert.deepEqual(primeroLaDestacada([algodon, otra, merino], 'm', 'verano').map((y) => y.id), ['a', 'o', 'm'])
  assert.equal(vaPara(merino, 'abrigo'), true)
})
test('sin destacada, o si no está entre las de la prenda, no cambia nada', () => {
  const l = [algodon, otra]
  assert.equal(primeroLaDestacada(l, null, null), l)
  assert.equal(primeroLaDestacada(l, 'm', 'abrigo'), l)
})
test('vencida u oculta no se muestra', () => {
  const crudo = JSON.stringify({ id: 'm', frase: ' Suave ', hasta: '2026-12-20' })
  assert.equal(destacadaDe(crudo, [merino], new Date('2026-12-25T12:00:00Z')), null)
  assert.equal(destacadaDe(crudo, [merino], new Date('2026-12-20T23:00:00-03:00')).frase, 'Suave')
  assert.equal(destacadaDe(crudo, [{ ...merino, active: false }], new Date('2026-12-19T12:00:00Z')), null)
})
