// 27/12/2026: las prendas dentro de las notas, en las 44.
import test from 'node:test'
import assert from 'node:assert/strict'
import { getAllArticles } from '@/content/blog'
import { conPrendas, delFinal, lugares, nombradas } from '@/lib/nota-prendas'

const P = ['a', 'b', 'c', 'd', 'e', 'f'], venden = new Set(P)

test('en cada nota entran a lo sumo dos parejas, nunca pegadas a otra foto', () => {
  let con = 0
  for (const n of getAllArticles()) {
    const van = lugares(n.body)
    assert.ok(van.length <= 2, n.slug)
    for (const i of van) { assert.equal(n.body[i].type, 'h2'); assert.ok(!['image', 'prendas', 'precios', 'shopCta'].includes(n.body[i - 1].type), n.slug) }
    // Todas muestran algo para comprar antes de la mitad: pareja nueva o foto propia.
    const cuerpo = conPrendas(n.body, P, venden), i = cuerpo.findIndex((b) => ['prendas', 'image', 'shopCta', 'precios'].includes(b.type))
    assert.ok(i >= 0 && i / cuerpo.length <= .55, `${n.slug}: recién en ${i} de ${cuerpo.length}`)
    if (van.length) con++
  }
  assert.ok(con > 30, String(con))
})
test('ninguna prenda sale dos veces en el medio y primero van las recién nombradas', () => {
  const b = [{ type: 'h2', text: '1' }, { type: 'p', text: 'mirá [esta](/tienda/f)' }, { type: 'h2', text: '2' }, { type: 'p', text: 'x' }, { type: 'h2', text: '3' }, { type: 'p', text: 'x' }, { type: 'h2', text: '4' }, { type: 'h2', text: '5' }]
  const out = conPrendas(b, P, venden).filter((x) => x.type === 'prendas').map((x) => x.items.map((y) => y.slug))
  assert.deepEqual(out, [['f', 'a'], ['b', 'c']])
})
test('una prenda que no está a la venta no entra', () => {
  const b = [{ type: 'h2', text: '1' }, { type: 'p', text: '[x](/tienda/vieja)' }, { type: 'h2', text: '2' }, { type: 'p', text: 'x' }, { type: 'h2', text: '3' }]
  assert.ok(!JSON.stringify(conPrendas(b, P, venden).filter((x) => x.type === 'prendas')).includes('vieja'))
  assert.deepEqual(nombradas(b), ['vieja'])
})
test('al final, las que la nota nombró; si completa con otras, no dice que son de la nota', () => {
  const b = [{ type: 'p', text: '[1](/tienda/c) y [2](/tienda/d)' }]
  assert.deepEqual(delFinal(b, P, venden), { slugs: ['c', 'd', 'a', 'b'], todasDeLaNota: false })
  assert.deepEqual(delFinal(b, [], venden), { slugs: ['c', 'd'], todasDeLaNota: true })
})
