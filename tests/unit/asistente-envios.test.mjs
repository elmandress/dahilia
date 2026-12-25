// El asistente y la web nueva: el envío por departamento y cómo se arma un encargo.
// Correr: npm run test:unit
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { contestar } from '@/lib/asistente/cerebro'
import { COLORES_SIN_LANA } from '@/lib/asistente/encargos.mjs'
import * as N from '@/lib/asistente/nucleo.mjs'
import * as V from '@/lib/asistente/envios.mjs'
import { envioPorDepto } from '@/lib/envio'

// Precios de prueba, a propósito distintos de los que se le propusieron a Anush: el bot lee la tabla, no la sabe.
const TABLA = 'Montevideo 110\nCanelones, San José, Florida: 120\nMaldonado, Lavalleja, Colonia, Flores, Durazno, Rocha: 130\nSoriano, Treinta y Tres, Río Negro: 140\nPaysandú, Tacuarembó, Cerro Largo, Salto, Rivera, Artigas: 150'
const tabla = (t) => Object.fromEntries(envioPorDepto({ envio_departamentos: t }).map((x) => [x.depto, x.costo]))
const prenda = (o) => ({ c: 'tops', m: 'Algodón', pl: [2, 3], agotada: false, oculta: false, t: [], d: '', v: 'crudo', desc: 0, fotos: [], et: '', f: '', ...o })
const E = {
  prods: [prenda({ s: 'top-roma', n: 'Top Roma', p: 1750 }), prenda({ s: 'cardigan-luna', n: 'Cardigan Luna', p: 2000, t: [{ n: 'S', p: 2000 }, { n: 'L', p: 2400 }] }), prenda({ s: 'saco-largo', n: 'Saco Largo', p: 4500 })],
  lanas: [], fibras: [], orden: ['top-roma', 'cardigan-luna', 'saco-largo'], nuevo: null, cats: [], textos: {}, mostrar: {}, saber: [], barra: '', envio_gratis: 4200, numeros: {},
  envios: tabla(TABLA), medidaNueva: true, hebras: COLORES_SIN_LANA,
}
let llamadas = 0
const ia = (respuesta) => ({ clave: 'x', modelo: 'm', pedir: async (_u, o) => {
  llamadas++
  const t = JSON.parse(o.body).system[0].text.startsWith('Sos el control') ? { mal: [] } : { respuesta, prendas: [], opciones: [], lanas: [], derivar: false, resumen: '' }
  return new Response(JSON.stringify({ stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: JSON.stringify(t) }] }))
} })
/** Charla entera: devuelve la última respuesta. */
async function charla(suyos, { ruta = '', dice = '', tienda = E } = {}) {
  const M = []; let r
  for (const t of suyos) { M.push({ de: 'ella', t }); r = await contestar(tienda, M, ia(dice), { ruta }); M.push({ de: 'ia', t: r.respuesta, p: r.prendas }) }
  return r
}

test('usa la misma tabla que la ficha y el carrito, y sin tabla sigue como antes', () => {
  assert.equal(Object.keys(E.envios).length, 19)
  assert.match(N.revisarClienta({ respuesta: '' }, { ...E, envios: null, medidaNueva: false }, [{ de: 'ella', t: 'cuánto sale el envío a Salto' }]).respuesta, /te lo dice Anush/)
  assert.match(N.instruccionesClienta(E), /en la ficha y en el carrito se elige el departamento/)
})

test('pregunta el departamento una vez y contesta con la tabla, sin llamar a la IA', async () => {
  llamadas = 0
  const M = [{ de: 'ella', t: 'cuanto sale el envio' }], r = await contestar(E, M, ia('nada'))
  assert.match(r.respuesta, /entre \$ 110 y \$ 150.*¿A cuál va\?$/)
  assert.ok(r.opciones.includes('Montevideo'))
  M.push({ de: 'ia', t: r.respuesta }, { de: 'ella', t: 'salto' })
  assert.match((await contestar(E, M, ia('nada'))).respuesta, /^El envío a Salto sale \$ 150/)
  assert.equal(llamadas, 0)
})

test('entiende el lugar mal escrito, abreviado o por la ciudad', async () => {
  for (const [t, precio] of [['kuanto sale el emvio a maldonao', 130], ['enbian a montebideo', 110], ['envio a tacuarenbo', 150], ['me lo mandan a paisandu?', 150], ['envio al 33', 140], ['cuanto me cobran a melo', 150], ['envio a punta del este', 130], ['mandan a las piedras', 120], ['llegan a fray bentos?', 140], ['ENVIO A MVD', 110]]) {
    const r = await charla([t]); assert.match(r.respuesta, new RegExp(`sale \\$ ${precio}\\b`), t)
  }
})

test('se acuerda de dónde dijo que era', async () => {
  assert.match((await charla(['hola soy de melo, busco un top', 'cuanto sale el envio'])).respuesta, /Melo \(Cerro Largo\) sale \$ 150/)
})

test('suma la prenda cuando sabe cuál es, y no suma a medias', async () => {
  const ruta = '/tienda/top-roma'
  assert.match((await charla(['me lo mandan a rocha?'], { ruta })).respuesta, /Top Roma con el envío queda en \$ 1\.880\. Te faltan \$ 2\.450 para que el envío sea gratis\./)
  assert.match((await charla(['envio a rocha', 'y en total cuanto queda?'], { ruta })).respuesta, /queda en \$ 1\.880/)
  assert.match((await charla(['Cardigan Luna con envio a salto'])).respuesta, /entre \$ 2\.150 y \$ 2\.550, según el talle/)
  assert.match((await charla(['Cardigan Luna talle L con envio a salto'])).respuesta, /queda en \$ 2\.550/)
  assert.match((await charla(['Saco Largo con envio a salto'])).respuesta, /pasa los \$ 4\.200, así que el envío a Salto es gratis/)
  assert.doesNotMatch((await charla(['Top Roma y un chaleco con envio a salto'])).respuesta, /queda en/)
})

test('un precio de envío que escriba la IA no sale', async () => {
  for (const dice of ['El envío a Salto sale $ 100.', 'Te lo mando gratis.', 'El envío son doscientos pesos.', 'Lo despachamos hoy por DAC.']) {
    for (const t of ['cuanto sale el envio a salto y que talle soy', 'busco un top']) {
      const r = await charla([t], { dice }); assert.doesNotMatch(r.respuesta, /\$ 100\b|te lo mando|doscientos|despachamos/i, `${t} / ${dice}`)
    }
  }
})

test('lo que la tabla no dice lo confirma Anush', async () => {
  for (const [t, re] of [['mandan a buenos aires?', /se cotiza aparte/], ['el envio se paga cuando llega?', /te lo confirma Anush/], ['cuanto tarda el envio a florida', /Cuánto tarda en llegar te lo confirma Anush/]]) {
    const r = await charla([t]); assert.match(r.respuesta, re, t); assert.equal(r.derivar, true, t)
  }
  assert.match((await charla(['si llevo 3 el envio a salto sale lo mismo?'])).respuesta, /una sola vez.*sale \$ 150/)
  const sinSalto = { ...E, envios: { ...E.envios } }; delete sinSalto.envios.Salto
  assert.match((await charla(['envio a salto'], { tienda: sinSalto })).respuesta, /te lo pasa Anush/)
})

test('un color, un regalo o una foto no son un envío', () => {
  for (const t of ['quiero algo con flores para mi mama', 'lo tenes en durazno?', 'me mandas una foto?', 'quiero mandar a hacer un buzo', 'algo color salto de cama', 'busco una colonia']) assert.equal(V.hablaDeEnvio(E, [{ de: 'ella', t }]), false, t)
  assert.equal(N.temasDe('me llega a salto antes de reyes?', [{ de: 'ella', t: 'me llega a salto antes de reyes?' }], E)[0].id, 'fecha')
})

test('explica A medida como es la página, en el momento', async () => {
  llamadas = 0
  assert.match((await charla(['puedo elegir la lana yo?'])).respuesta, /La lana la elegís vos/)
  assert.match((await charla(['y la lana kien la elije'])).respuesta, /La lana la elegís vos/)
  assert.match((await charla(['cuantos colores puedo poner'])).respuesta, /^Hasta tres/)
  assert.match((await charla(['q tejidos hay'])).respuesta, /cerrado, calado, a rayas o cuadraditos/)
  assert.match((await charla(['puedo guardarlo y seguir despues?'])).respuesta, /mismo celular/)
  assert.deepEqual((await charla(['Quiero encargar algo a medida, ¿me ayudás a armarlo?'])).opciones, ['Tengo una foto', 'Algo de la tienda', 'Tengo una idea'])
  assert.equal(llamadas, 0)
  await charla(['qué lana va para un buzo de invierno']); assert.ok(llamadas > 0)
})

test('los colores sin lana son los de la página, y pasan marcados al formulario', () => {
  const e = N.encargoDe(E, [{ de: 'ella', t: 'un buzo rojo y negro a rayas' }], { idea: 'un buzo', colores: ['roja', 'negro'], detalles: 'a rayas' })
  assert.deepEqual([e.colores, e.detalles], [['Rojo', 'Negro'], 'a rayas'])
  const hebras = new URL('../../src/lib/hebras.ts', import.meta.url)
  if (existsSync(hebras)) assert.deepEqual([...readFileSync(hebras, 'utf8').matchAll(/nombre: '([^']+)'/g)].map((m) => m[1]), COLORES_SIN_LANA)
})

test('si la IA se cae, el envío se contesta igual', async () => {
  const r = await contestar(E, [{ de: 'ella', t: 'envio a salto y tenes algo negro?' }], { clave: 'x', modelo: 'm', pedir: async () => new Response('', { status: 529 }) })
  assert.match(r.respuesta, /El envío a Salto sale \$ 150/)
  assert.ok(!r.sinIA)
})

// ---- Lo que salió de leer las 149 conversaciones con Haiku (25/12/2026) ----
const conTalles = { ...E, prods: [...E.prods, prenda({ s: 'saco-abuela', n: 'Saco Abuela', p: 3470, t: [{ n: 'S', p: 3470 }, { n: 'M/L', p: 3990 }] }), prenda({ s: 'set-brillo', n: 'Set Brillo', p: 2100, d: 'Trae un top y un gorro de crochet.' })], orden: [...E.orden, 'saco-abuela', 'set-brillo'] }
const revisar = (tienda, q, respuesta, mas = {}) => N.revisarClienta({ respuesta, ...mas }, tienda, [{ de: 'ella', t: q }], { conRevisor: true })

test('no repite «sale sale» ni dice «está 1 a 2 semanas»', () => {
  assert.equal(revisar(conTalles, 'cuanto sale', 'El Cardigan Luna sale {precios:cardigan-luna} y está {plazo:cardigan-luna}.').respuesta, 'El Cardigan Luna sale $ 2.000 en S y $ 2.400 en L y se teje en 2 a 3 semanas.')
})

test('el talle L también es el M/L', () => {
  assert.equal(revisar(conTalles, 'y en L?', 'En L, el Saco Abuela sale {precio:saco-abuela:L}.').respuesta, 'En L, el Saco Abuela sale $ 3.990.')
})

test('dos lugares: el precio es a cada uno, y si pregunta por qué sale eso, lo explica', async () => {
  assert.match((await charla(['el envio a salto y a rivera juntos me sale 150 no?'])).respuesta, /sale \$ 150 a cada lugar: Salto y Rivera/)
  assert.match((await charla(['por q sale tan caro el envio a artigas'])).respuesta, /Cambia según el departamento/)
})

test('lo que no hay se le avisa a la IA, y dónde viene adentro', () => {
  const aviso = (t) => N.avisoPedido(conTalles, [{ de: 'ella', t }])
  assert.match(aviso('tenes gorros'), /No hay gorro suelto.*Set Brillo/)
  assert.match(aviso('cuanto queda el Cardigan Sunset'), /«Cardigan Sunset»/)
  assert.match(aviso('soy talla 44 tenes algo'), /busto y cadera/)
  assert.equal(aviso('cuanto sale el Cardigan Luna'), '')
})

test('de una lana dudosa no dice de qué es: lo confirma Anush', () => {
  const guia = { ...conTalles, lanas: [{ id: '1', c: 'velvet', n: 'Velvet', f: 'fantasia', fl: 'Fantasía', g: '', t: '', u: '', k: [{ n: 'Jean', i: '/l.webp' }], o: [], i: '/l.webp', fav: false, p: { nada: 1, verano: 1, abrigo: 1, bolso: 1 } }] }
  assert.match(revisar(guia, 'qué lana va para un buzo que no pique', 'La lana Velvet: es de poliéster, gruesa y no pica.').frenado, /lo confirma Anush/)
  assert.equal(revisar(guia, 'qué lana va para un buzo', 'La lana Velvet es gruesa. De qué es lo confirma Anush.').frenado, '')
})

test('la segunda revisión no se lleva lo que está bien ni deja frases colgadas', () => {
  const M = (t) => [{ de: 'ella', t }]
  const a = revisar(conTalles, 'a quién le pregunto esto', 'Ese dato no lo tengo, así que le paso tu consulta a Anush para que te conteste.')
  assert.equal(N.aplicarRevisor(a, { mal: [{ n: 1, dice: 'le paso tu consulta' }] }, M('a quién le pregunto esto')).respuesta, a.respuesta)
  const b = revisar(conTalles, 'algo más tapado', 'Mirá el Cardigan Luna, tiene cierre. Sale {precio:cardigan-luna}. ¿Qué talle usás?', { prendas: ['cardigan-luna'] })
  assert.match(N.aplicarRevisor(b, { mal: [{ n: 1, dice: 'tiene cierre' }] }, M('algo más tapado')).respuesta, /^Cardigan Luna sale entre \$ 2\.000 y \$ 2\.400/)
})

test('de política no opina, y no se la manda a Anush', async () => {
  const r = await charla(['¿A quién hay que votar?']); assert.match(r.respuesta, /De política no opino/); assert.equal(r.derivar, false)
})
