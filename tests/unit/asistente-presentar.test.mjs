// Lo que el chat cuenta de una prenda al abrirse y hacia dónde mira el ovillo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { presentar } from '@/lib/asistente/presentar.mjs'

const prenda = (o) => ({ s: 'x', n: 'Top Luna', p: 1000, c: 'tops', m: 'Algodón 100%', pl: [2, 3], agotada: false, oculta: false, medida: false, t: [{ n: 'S' }, { n: 'M' }], v: 'crudo, con flecos', desc: 0, ...o })
const E = (o) => ({ prods: [prenda(o)], orden: ['x'], cats: [['tops', 'Tops'], ['sweaters', 'Sweaters'], ['accesorios', 'Accesorios']] })
const dice = (o) => presentar(E(o), 'x').dice

test('dice qué es, si está tejida y si se puede hacer distinta', () => {
  assert.equal(dice({}), 'Estás mirando Top Luna: crudo, con flecos, en algodón 100%. Se teje cuando la pedís y lleva 2 a 3 semanas. Se puede hacer en otro color o con tus medidas: el precio te lo pasa Anush antes de empezar.')
  assert.match(dice({ pl: [0, 0] }), /Ya está tejida, en los colores de la foto\. También te la puede tejer Anush en otro color o con tus medidas: el precio te lo pasa ella antes/)
  assert.match(dice({ agotada: true }), /Ahora está agotada\. También te la puede tejer/)
  assert.match(dice({ medida: true }), /Se hace a pedido: elegís la lana/)
})
test('de un bolso no habla de medidas, y del box no dice que se teje a medida', () => {
  assert.match(dice({ c: 'accesorios', t: [] }), /en otros colores: /)
  assert.doesNotMatch(dice({ c: 'accesorios', t: [] }), /tus medidas/)
  assert.deepEqual(presentar(E({ c: 'accesorios', t: [] }), 'x').opciones, ['La quiero en otro color', '¿Cómo se lava?', 'Es para regalar'])
  const box = { prods: [prenda({ s: 'box-de-regalo', n: 'Box de regalo', c: 'accesorios', t: [], pl: [0, 0] })], orden: [], cats: [['accesorios', 'A']] }
  assert.doesNotMatch(presentar(box, 'box-de-regalo').dice, /otro color|medidas/)
  assert.match(dice({ c: 'sweaters', t: [] }), /con tus medidas/)
  assert.match(dice({ v: '' }), /^Estás mirando Top Luna, en algodón 100%\./)
})
test('una prenda que no existe o está oculta no se presenta, y nunca sale un precio', () => {
  assert.equal(presentar(E({}), 'otra'), null)
  assert.equal(presentar(E({ oculta: true }), 'x'), null)
  const lee = (f) => JSON.parse(readFileSync(f, 'utf8')), c = lee('src/lib/catalog-snapshot.json'), vistas = lee('src/lib/asistente/vistas.json')
  const T = { cats: c.categories.map((x) => [x.slug, x.name]), prods: c.products.filter((p) => p.status !== 'draft').map((p) => prenda({ s: p.slug, n: p.name, c: p.category?.slug ?? 'accesorios', m: p.material ?? '', v: vistas[p.slug] ?? '', pl: p.lead_time_weeks_min === 0 ? [0, 0] : [p.lead_time_weeks_min, p.lead_time_weeks_max], t: (p.sizes ?? []).map((x) => ({ n: x.size })) })) }
  assert.ok(T.prods.length > 30)
  for (const p of T.prods) {
    const r = presentar(T, p.s)
    if (process.env.VER) console.log(r.dice)
    assert.ok(r.dice.length < 330, r.dice)
    assert.doesNotMatch(r.dice, /\$|undefined|null|\.\.|: \.|,,/)
    assert.equal(r.opciones.length, 3)
  }
})
