// El asistente de la tienda: lo que el programa controla antes de que lo lea una clienta.
// Correr: npm run test:unit
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contestar } from '@/lib/asistente/cerebro'
import { chatPrendido, modeloDelSitio } from '@/lib/asistente/modelos'
import * as N from '@/lib/asistente/nucleo.mjs'
import { corregir } from '@/lib/asistente/faltas.mjs'

const prenda = (o) => ({ c: 'tops', m: 'Algodón 100%', pl: [2, 3], agotada: false, oculta: false, t: [], d: '', v: 'crudo', desc: 0, fotos: [{ u: '/f.jpg', v: 'crudo' }], et: '', f: '', ...o })
const lana = (o) => ({ id: o.c, f: 'lana', fl: 'Lana', g: '', t: '', u: '', k: [{ n: 'Celeste', i: '/l.webp' }], o: [], i: '/l.webp', fav: false, p: { nada: 1, verano: 1, abrigo: 1, bolso: 1 }, ...o })
const E = {
  prods: [prenda({ s: 'top-roma', n: 'Top Roma', p: 1750, pl: [0, 0] }), prenda({ s: 'chaleco', n: 'Chaleco', p: 1200, t: [{ n: 'S', p: 1200 }, { n: 'L', p: 1510 }] })],
  lanas: [lana({ c: 'milano', n: 'Milano' }), lana({ c: 'merino-50', n: 'Merino 50' })], fibras: [],
  orden: ['top-roma', 'chaleco'], nuevo: null, cats: [], textos: {}, mostrar: {}, saber: [], barra: '', envio_gratis: 4200, numeros: { margen: 15 },
}
const ella = (t) => [{ de: 'ella', t }]
/** Una IA de mentira: contesta esto y el control de calidad no marca nada. */
const ia = (r, vistos = []) => ({ clave: 'x', modelo: 'm', pedir: async (_u, o) => {
  const b = JSON.parse(o.body); vistos.push(b)
  const t = b.system[0].text.startsWith('Sos el control') ? { mal: [] } : { prendas: [], opciones: [], lanas: [], derivar: false, resumen: '', ...r }
  return new Response(JSON.stringify({ stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: JSON.stringify(t) }] }))
} })

test('los precios los pone el programa', async () => {
  const r = await contestar(E, ella('cuánto sale el top roma'), ia({ respuesta: 'El Top Roma sale {precio:top-roma}.', prendas: ['top-roma'] }))
  assert.equal(r.respuesta, 'El Top Roma sale $ 1.750.')
  assert.equal(r.fotos[0].precio, '$ 1.750')
})

test('un precio inventado, una rebaja o una reserva no salen', async () => {
  for (const respuesta of ['El Top Roma sale $ 900.', 'Te lo dejo a mitad de precio.', 'Listo, te lo reservé.']) {
    const r = await contestar(E, ella('quiero el top roma'), ia({ respuesta }))
    assert.equal(r.derivar, true, respuesta)
    assert.ok(!r.respuesta.includes(respuesta.slice(0, 14)), respuesta)
  }
})

test('si la IA falla, contesta con el botón de Anush', async () => {
  const r = await contestar(E, ella('busco un top'), { clave: 'x', modelo: 'm', pedir: async () => new Response('', { status: 529 }) })
  assert.equal(r.derivar, true)
  assert.match(r.respuesta, /Anush/)
})

test('habla poco: dos frases y una sola pregunta', async () => {
  const r = await contestar(E, ella('busco un top'), ia({ respuesta: 'El Top Roma va bien. Es de algodón. Es fresco. Va con todo. Queda divino. ¿Es para vos? ¿Lo querés crudo?', prendas: ['top-roma'] }))
  assert.equal(r.respuesta, 'El Top Roma va bien. Es de algodón. ¿Es para vos?')
})

test('no promete que una lana con lana no pica, y su nombre con número no lo frena', () => {
  const pica = N.revisarClienta({ respuesta: 'La Merino 50 no pica nada.' }, E, ella('qué lana va para un buzo'))
  assert.ok(pica.frenado)
  const bien = N.revisarClienta({ respuesta: 'Para el frío, la Merino 50: abriga mucho.', lanas: ['merino-50'] }, E, ella('qué lana va para un buzo'))
  assert.equal(bien.frenado, '')
  assert.deepEqual(bien.lanas, ['merino-50'])
})

test('el encargo se arma con lo que eligió, y descarta lo que no existe', async () => {
  const r = await contestar(E, ella('un buzo celeste talle L'), ia({ respuesta: 'Dale. ¿Mangas largas?', encargo: { prenda: '', idea: 'un buzo', lana: 'milano', colores: ['Celeste', 'Dorado'], talle: 'L', medidas: '', detalles: '' } }))
  assert.equal(r.encargo.lana, 'milano')
  assert.deepEqual(r.encargo.colores, ['Celeste'])
  assert.equal(r.encargo.talle, 'L')
})

test('con una foto: la manda una vez y no habla de la persona', async () => {
  const vistos = []
  const r = await contestar(E, ella('algo como esto'), ia({ respuesta: 'Se ve una chica joven con un top crudo. Es un top crudo calado. ¿Lo querés igual de corto?', prendas: ['top-roma'], foto: 'top crudo calado' }, vistos), { foto: '/9j/AAAA' })
  assert.equal(vistos.filter((b) => Array.isArray(b.messages[0].content)).length, 1)
  assert.doesNotMatch(r.respuesta, /chica/)
  assert.equal(r.visto, 'top crudo calado')
})

test('se apaga desde el panel, desde el servidor o sin clave', () => {
  const antes = { ...process.env }
  delete process.env.ANTHROPIC_API_KEY; delete process.env.ASISTENTE_ACTIVO; delete process.env.ASISTENTE_MODELO
  assert.equal(chatPrendido({}), false)
  process.env.ANTHROPIC_API_KEY = 'x'
  assert.equal(chatPrendido({}), true)
  assert.equal(chatPrendido({ asistente_enabled: 'false' }), false)
  process.env.ASISTENTE_ACTIVO = 'false'
  assert.equal(chatPrendido({}), false)
  assert.equal(modeloDelSitio(), 'claude-haiku-5-5')
  process.env = antes
})

test('no confunde palabras con nombres de lanas, y puede repetir el tope que dijo ella', () => {
  const con = { ...E, lanas: [lana({ c: 'riga', n: 'Riga' }), lana({ c: 'milano', n: 'Milano' })] }
  assert.equal(N.revisarClienta({ respuesta: 'El algodón es fresco y no pica, y la lana abriga más. ¿Para qué prenda es?' }, con, ella('¿Qué lana me conviene?')).frenado, '')
  assert.equal(N.revisarClienta({ respuesta: 'Por menos de mil está el Chaleco.' }, E, ella('algo que no salga más de mil')).frenado, '')
  assert.ok(N.revisarClienta({ respuesta: 'Sale mil.' }, E, ella('algo que no salga más de mil')).frenado)
  assert.ok(N.revisarClienta({ respuesta: 'Por menos de mil está el Chaleco.' }, E, ella('hola')).frenado)
})

test('entiende aunque esté mal escrito', () => {
  assert.equal(corregir('kiero un buso celeste q no pike'), 'quiero un buzo celeste que no pique')
  assert.equal(corregir('tenes canpera o cardigam?'), 'tenes campera o cardigan?')
  assert.equal(corregir('la cartera rosada, y cuanto demoran'), 'la cartera rosada, y cuanto demoran')
  assert.equal(corregir('Karina quiere descuentos'), 'Karina quiere descuentos')
})

test('la segunda revisión no se gasta en frases que no afirman nada, y una marca sin cita no vale', () => {
  assert.equal(N.paraRevisar({ propio: '¡Hola! ¿Buscás algo para vos o para regalar?' }), '')
  assert.equal(N.paraRevisar({ propio: 'Anush te pasa precio y plazo por escrito antes de empezar.' }), '')
  assert.ok(N.paraRevisar({ propio: 'Tiene bolsillos a los costados.' }))
  assert.ok(N.paraRevisar({ propio: 'Anush te lo reserva gratis.' }))
  const r = { respuesta: 'Es de algodón y es fresco. Tiene bolsillos.', propio: 'Es de algodón y es fresco. Tiene bolsillos.' }, M = ella('quiero ese')
  assert.equal(N.aplicarRevisor(r, { mal: [{ n: 2, dice: 'Tiene bolsillos' }] }, M).respuesta, 'Es de algodón y es fresco.')
  assert.equal(N.aplicarRevisor(r, { mal: [{ n: 1, dice: 'es de lana' }] }, M).respuesta, r.respuesta)
  assert.equal(N.aplicarRevisor(r, 'nada', M).derivar, true)
})

test('un precio o un plazo bien copiado vale; uno cambiado no', async () => {
  const r = await contestar(E, ella('cuanto sale el chaleco en L'), ia({ respuesta: 'El Chaleco en L sale $ 1.510 y se teje en 2 a 3 semanas.' }))
  assert.equal(r.respuesta, 'El Chaleco en L sale $ 1.510 y se teje en 2 a 3 semanas.')
  const m = await contestar(E, ella('cuanto sale el chaleco en L'), ia({ respuesta: 'El Chaleco en L sale $ 1.210 y se teje en 1 a 2 semanas.' }))
  assert.ok(!m.respuesta.includes('1.210'))
})

test('si el talle no está en la ficha, da el precio de los que hay y no se frena', async () => {
  const r = await contestar(E, ella('cuanto sale el chaleco en XL?'), ia({ respuesta: 'El Chaleco en XL sale {precio:chaleco:XL}. ¿Lo querés para vos?' }))
  assert.match(r.respuesta, /entre \$ 1\.200 y \$ 1\.510 en S y L, y en XL se teje aparte: el precio lo pasa Anush/)
  assert.match((await contestar(E, ella('el top roma en M?'), ia({ respuesta: 'El Top Roma sale {precio:top-roma:M}.' }))).respuesta, /sale \$ 1\.750\./)
})

test('una medida que dio ella no es un precio, y un número suelto sí se frena', async () => {
  const bien = await contestar(E, ella('tengo busto 104 y cadera 112, me hacen un chaleco?'), ia({ respuesta: 'Con busto 104 y cadera 112, Anush te lo teje a tu medida. ¿De qué color?' }))
  assert.match(bien.respuesta, /busto 104/)
  for (const t of ['El Chaleco te sale 104.', 'Son 104 pesos.', 'Con busto 118 te queda.']) assert.ok(!(await contestar(E, ella('tengo busto 104'), ia({ respuesta: t }))).respuesta.includes(t), t)
})
