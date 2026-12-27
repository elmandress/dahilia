// 27/12/2026: prendas guardadas que Google todavía manda, y notas con prendas de la tienda.
import test from 'node:test'
import assert from 'node:assert/strict'
import { getAllArticles } from '@/content/blog'
import { destinoDeGuardada } from '@/lib/slug'

test('una prenda guardada lleva a lo más parecido, nunca al inicio', () => {
  assert.equal(destinoDeGuardada('bikini-set'), '/tienda/sets')
  assert.equal(destinoDeGuardada('vestido-gala'), '/blog/vestido-de-crochet-a-medida')
  assert.equal(destinoDeGuardada('spring-cardigan'), null)
  assert.equal(destinoDeGuardada('constructor'), null)
  assert.ok(getAllArticles().some((a) => a.slug === 'vestido-de-crochet-a-medida'))
})

test('ninguna nota con prendas o precios de la tienda escribe un precio a mano', () => {
  const conPrendas = getAllArticles().filter((a) => a.body.some((b) => b.type === 'prendas' || b.type === 'precios'))
  assert.ok(conPrendas.length >= 3)
  for (const a of conPrendas) assert.doesNotMatch(JSON.stringify(a.body), /(\$|UYU)\s?\d/, a.slug)
})

// Las horas de la ficha las carga el panel y nadie anotó cómo se tomaron: hasta
// que Anush lo confirme, ninguna nota puede decir que se cronometraron.
test('ninguna nota afirma que las horas de tejido se midieron con reloj', () => {
  for (const a of getAllArticles()) assert.doesNotMatch(JSON.stringify(a), /cronometr|con reloj|horas medidas|medidas en el taller/i, a.slug)
})
