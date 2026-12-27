import './ts-hooks.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const { tallesDe, vaEnTalle, tallesUsados, topesDePrecio, mezclarRubros } = await import('../../src/lib/talles.ts')
const p = (...t) => ({ sizes: t.map((size) => ({ size, available: true })) })

test('cada rótulo cae en talles de verdad', () => {
  assert.deepEqual(tallesDe('S/M'), ['S', 'M'])
  assert.deepEqual(tallesDe('xs - s'), ['XS', 'S'])
  assert.deepEqual(tallesDe('Talle único'), ['Único'])
  assert.deepEqual(tallesDe('Único'), ['Único'])
  for (const m of ['Lisas', 'Con lurex', 'Con caracolas', '', null]) assert.deepEqual(tallesDe(m), [])
})
test('quien pide M ve también las S/M y M/L, y no las agotadas en ese talle', () => {
  assert.ok(vaEnTalle(p('S/M', 'L'), ['M']))
  assert.ok(!vaEnTalle(p('S', 'L'), ['M']))
  assert.ok(!vaEnTalle({ sizes: [{ size: 'M', available: false }] }, ['M']))
})
test('salen una sola vez y de chico a grande', () => {
  assert.deepEqual(tallesUsados([p('M', 'L', 'S'), p('Con lurex'), p('Talle único'), p('Único'), p('XS/S')]), ['XS', 'S', 'M', 'L', 'Único'])
})
test('ningún tope de precio deja la tienda vacía ni entera', () => {
  const precios = [170, 550, 550, 1040, 1600, 1750, 2500, 2900, 3470]
  for (const t of topesDePrecio(precios)) { const n = precios.filter((x) => x <= t).length; assert.ok(n >= 2 && n < precios.length) }
  assert.ok(topesDePrecio(precios).length <= 4)
  assert.deepEqual(topesDePrecio([]), [])
})
test('mezclar rubros no pierde ni repite prendas', () => {
  const c = (slug, n) => ({ n, category: { slug } })
  const m = mezclarRubros([c('a', 1), c('a', 2), c('a', 3), c('b', 4), { n: 5 }])
  assert.deepEqual(m.map((x) => x.n), [1, 4, 5, 2, 3])
})
