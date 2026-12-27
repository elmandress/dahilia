// Lo que Anush elige en /admin/vidriera y en /admin/blog, y cómo llega a la web.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conBase } from '@/lib/ajustes-base'
import { paraEmpezar } from '@/lib/lanas'
import { conPrendas, delFinal } from '@/lib/nota-prendas'
import { guardarAjuste } from '@/lib/guardar-ajuste'
import { escribirLista, escribirSecciones, leerLista, leerSecciones, resolverVidriera, vidrieraDeTienda } from '@/lib/vidriera'

const foto = (url, position, is_primary = false) => ({ url, position, is_primary, type: 'image' })
const P = (slug) => ({ slug, status: 'active', media: [foto(`${slug}-b`, 2), foto(`${slug}-a`, 1, true)] })
const TIENDA = ['a', 'b', 'c'].map(P)

test('se lee lo que se escribe, sin repetidas y con la foto elegida', () => {
  assert.deepEqual(leerLista(' a, b:2 ,a,'), [{ slug: 'a', n: 1 }, { slug: 'b', n: 2 }])
  assert.equal(escribirLista(leerLista('a,b:2')), 'a,b'); assert.equal(escribirLista(leerLista('a,b:2'), true), 'a:1,b:2')
  assert.equal(escribirSecciones(leerSecciones('ya=a:1,tops=b:2')), 'ya=a:1,tops=b:2')
  assert.equal(resolverVidriera('b:2', TIENDA)[0].foto, 'b-b')
})

test('sin elegir nada la tienda sigue como estaba; al elegir, manda lo de ella', () => {
  assert.deepEqual(vidrieraDeTienda(conBase({}), TIENDA), { destacadas: [], fotosRubros: {} })
  const v = vidrieraDeTienda(conBase({ destacadas: 'c,a', secciones_fotos: 'tops=b:2,sets=no-existe:1' }), TIENDA)
  assert.deepEqual(v, { destacadas: ['c', 'a'], fotosRubros: { tops: { slug: 'b', foto: 'b-b' } } })
})

const Y = (id, name, fiber, use = []) => ({ id, name, fiber, use, brand: null, colors: [{ name: 'x', hex: '#000' }], about: null, active: true })
const LANAS = [Y('1', 'Sole', 'algodon'), Y('2', 'Fidelio', 'acrilico'), Y('3', 'Trapillo', 'algodon'), Y('4', 'Hilo fino', 'algodon'), Y('5', 'Ecosoft', 'algodon')]
test('las lanas para arrancar van en el orden de ella; un bolso arranca por el trapillo', () => {
  const de = (uso, l) => paraEmpezar(LANAS, uso, null, l).map((x) => x.yarn.id)
  assert.deepEqual(de(null, ['4', '1']), ['4', '1'].concat([]).slice(0, 2))
  assert.deepEqual(de(null, []), paraEmpezar(LANAS).map((x) => x.yarn.id))
  assert.equal(de('bolso', ['4', '1'])[0], '3')
  assert.deepEqual(de(null, ['borrada']), paraEmpezar(LANAS).map((x) => x.yarn.id))
})

test('las prendas que eligió para una nota van primero, y la que ya no se vende se saltea', () => {
  const venden = new Set(['a', 'b', 'c', 'd', 'e']), h = (t) => ({ type: 'h2', text: t }), p = (t) => ({ type: 'p', text: t })
  const nota = [p('uno'), h('1'), p('[a](/tienda/a)'), h('2'), p('x'), h('3'), p('y'), h('4'), p('z')]
  const con = conPrendas(nota, ['e'], venden, -1, ['c', 'vieja', 'd'])
  assert.deepEqual(con.find((b) => b.type === 'prendas').items.map((x) => x.slug), ['c', 'd'])
  assert.deepEqual(delFinal(con, ['e'], venden, ['c', 'vieja', 'd']).slugs.slice(0, 2), ['c', 'd'])
  assert.deepEqual(conPrendas(nota, ['e', 'b'], venden), conPrendas(nota, ['e', 'b'], venden, -1, []))
})

test('guardar relee antes: si otra pantalla lo cambió, no escribe', async () => {
  const base = (value) => { const hizo = []; const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: value === null ? null : { value }, error: null }), upsert: async (x) => { hizo.push(x.value); return { error: null } }, delete: () => ({ eq: async () => { hizo.push('borrada'); return { error: null } } }) }; return [{ from: () => q }, hizo] }
  let [s, h] = base('a'); assert.equal(await guardarAjuste(s, 'k', 'b', 'a'), ''); assert.deepEqual(h, ['b'])
  ;[s, h] = base('otra'); assert.match(await guardarAjuste(s, 'k', 'b', 'a'), /recargá/); assert.deepEqual(h, [])
  ;[s, h] = base('a'); assert.equal(await guardarAjuste(s, 'k', null, 'a'), ''); assert.deepEqual(h, ['borrada'])
})
