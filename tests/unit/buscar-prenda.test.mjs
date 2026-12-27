// El buscador de prenda y color de la portada.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buscarPrenda } from '../../src/lib/buscar-prenda.ts'

const P = [['top-roma', 'Top Roma', 'Tops'], ['top-margarita', 'Top margarita', 'Tops'], ['granny', 'Granny’s cardigan', 'Cardigans'], ['ete', 'Poncho Été', 'Tops'], ['net', 'Sweater net', 'Sweaters']].map(([slug, nombre, tipo]) => ({ slug, nombre, tipo, foto: '' }))
const C = ['Crudo', 'Negro', 'Rojo', 'Bordó', 'Rosa', 'Celeste', 'Marrón', 'Azul']
const b = (t) => { const r = buscarPrenda(t, P, C); return [r.hay.map((x) => x.slug), r.colores] }

test('por nombre, sin tildes, a medio escribir y con apóstrofo', () => {
  assert.deepEqual(b('poncho ete'), [['ete'], []])
  assert.deepEqual(b('marga'), [['top-margarita'], []])
  assert.deepEqual(b('grannys'), [['granny'], []])
})
test('por tipo, en singular o plural', () => {
  assert.deepEqual(b('tops')[0], ['top-roma', 'top-margarita', 'ete'])
  assert.deepEqual(b('sweater')[0], ['net'])
})
test('prenda y color juntos, con género y plural', () => {
  assert.deepEqual(b('un top roma en rojo'), [['top-roma'], ['Rojo']])
  assert.deepEqual(b('cardigan negra y bordó'), [['granny'], ['Negro', 'Bordó']])
  assert.deepEqual(b('sweaters marrones')[1], ['Marrón'])
})
test('solo un color no esconde ninguna prenda', () => {
  const r = buscarPrenda('celeste', P, C)
  assert.equal(r.hay.length, P.length); assert.deepEqual(r.colores, ['Celeste']); assert.equal(r.buscaPrenda, false)
})
test('un color no se confunde con el comienzo de una prenda, y lo que no hay da vacío', () => {
  assert.deepEqual(b('roma'), [['top-roma'], []])
  assert.deepEqual(b('bikini'), [[], []])
})
