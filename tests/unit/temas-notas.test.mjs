// Los temas de /blog: toda nota tiene uno, ninguno queda enorme ni vacío.
import test from 'node:test'
import assert from 'node:assert/strict'
import { getAllArticles } from '@/content/blog'
import { TEMAS, temaDe } from '@/content/blog/temas'

test('cada nota cae en un solo tema y los temas quedan parejos', () => {
  const notas = getAllArticles(), cuenta = Object.fromEntries(TEMAS.map((t) => [t.id, notas.filter((a) => temaDe(a) === t.id).length]))
  assert.equal(Object.values(cuenta).reduce((a, b) => a + b, 0), notas.length)
  for (const t of TEMAS) assert.ok(cuenta[t.id] >= 3 && cuenta[t.id] <= 16, `${t.id}: ${cuenta[t.id]}`)
})

test('las notas nombradas a mano en los temas existen', async () => {
  const { readFile } = await import('node:fs/promises')
  const src = await readFile(new URL('../../src/content/blog/temas.ts', import.meta.url), 'utf8')
  const slugs = new Set(getAllArticles().map((a) => a.slug))
  const nombradas = [...src.matchAll(/'([a-z0-9]+(?:-[a-z0-9]+){2,})'/g)].map((m) => m[1])
  assert.ok(nombradas.length > 10)
  for (const s of nombradas) assert.ok(slugs.has(s), s)
})
