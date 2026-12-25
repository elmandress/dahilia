// "¿Me conviene?" y la lana destacada: lo que el panel le aconseja a Anush sale de sus números.
import test from 'node:test'
import assert from 'node:assert/strict'
import { decidirPrenda, decidirEncargo } from '../../src/lib/decidir.ts'
import { destacadaDe, leerDestacada, sigueVigente } from '../../src/lib/lana-destacada.ts'

const P = { id: '1', slug: 'prenda-x', nombre: 'Prenda X', precio: 2000, estado: 'active', horas: 10, material: 300, margen: 15, fotos: 4, tieneTexto: true, enStock: true, aMedida: false, descuento: 0, lugar: 9 }
const de = (o, id) => decidirPrenda({ ...P, ...o }).find((d) => d.id === id)

test('sin horas ni material no se inventa una cuenta', () => {
  const d = de({ horas: null, material: null }, 'precio')
  assert.equal(d.conviene, 'Primero falta un dato')
  assert.ok(!/\$/.test(d.no.join() + d.si.join()))
  assert.equal(de({ horas: null, material: null }, 'descuento').conviene, 'Primero cargá horas y material')
})
test('si deja menos que el mínimo, dice que sí hay que subir y no aconseja descuento', () => {
  const o = { precio: 900 }
  assert.match(de(o, 'precio').conviene, /^Sí, de a poco/)
  assert.match(de(o, 'precio').si[0], /\$60 por hora/)
  assert.equal(de(o, 'descuento').conviene, 'No conviene')
})
test('en stock y con margen: el descuento puede ser, y siempre avisa el otro lado', () => {
  assert.match(de({}, 'descuento').conviene, /^Puede ser/)
  assert.equal(de({ enStock: false }, 'descuento').conviene, 'No conviene')
  assert.ok(de({ enStock: false }, 'destacar').no.some((t) => /a pedido/.test(t)))
})
test('no destaca una agotada, un borrador ni una sin fotos', () => {
  assert.match(de({ estado: 'soldout' }, 'destacar').conviene, /^No/)
  assert.match(de({ estado: 'draft' }, 'destacar').conviene, /^No/)
  assert.match(de({ fotos: 0 }, 'destacar').conviene, /^Todavía no/)
})
test('un encargo: pide lo que falta y avisa si ya hay muchos', () => {
  const E = { base: null, talle: false, medidas: false, fotos: 0, dias: 5, enProceso: 3, respondido: false }
  const d = decidirEncargo(E)
  assert.match(d.conviene, /pedile el talle o las medidas y una foto/)
  assert.ok(d.no.some((t) => /3 en proceso/.test(t)) && d.no.some((t) => /hace 5 días/.test(t)))
  assert.equal(decidirEncargo({ ...E, base: { nombre: 'X', precio: 2000, horas: 10, material: 300 }, talle: true, enProceso: 0, dias: 0 }).conviene, 'Sí, pasale precio y plazo')
})
test('la lana destacada: vence al final del día, y una oculta no se muestra', () => {
  const v = JSON.stringify({ id: 'a', frase: ' Fresca ', hasta: '2026-12-31' })
  assert.equal(leerDestacada(v).frase, 'Fresca')
  assert.ok(sigueVigente(leerDestacada(v), new Date('2026-12-31T22:00:00-03:00')))
  assert.ok(!sigueVigente(leerDestacada(v), new Date('2027-01-01T00:10:00-03:00')))
  const hoy = new Date('2026-12-26T12:00:00Z')
  assert.equal(destacadaDe(v, [{ id: 'a', active: true }], hoy).frase, 'Fresca')
  assert.equal(destacadaDe(v, [{ id: 'a', active: false }], hoy), null)
  for (const x of [null, '', 'x', '{}', '{"id":3}']) assert.equal(leerDestacada(x), null)
})
