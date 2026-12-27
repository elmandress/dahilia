// El "Botón de arrepentimiento": el aviso que arma y que todas las páginas digan lo mismo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mensajeDeArrepentimiento } from '@/lib/arrepentimiento'
import { TEMAS } from '@/lib/asistente/nucleo.mjs'

const leer = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8')

test('el aviso lleva los cuatro datos y cuándo se mandó', () => {
  assert.equal(mensajeDeArrepentimiento({ nombre: ' Lu ', pedido: 'PED-ABC234', fecha: '2027-01-05', contacto: '099 123 456' }, '8/1/27, 10:30'),
    'Hola, me arrepentí de mi compra.\n\nNombre: Lu\nPedido: PED-ABC234\nLo recibí o lo compré el: 05/01/2027\nContacto: 099 123 456\nEnviado: 8/1/27, 10:30')
})

test('el pie lo nombra con las palabras exactas, y la página, los términos, el carrito y Lanita dicen lo mismo', () => {
  assert.match(leer('components/Footer.tsx'), /href="\/arrepentimiento"[^>]*>Botón de arrepentimiento</)
  for (const f of ['app/arrepentimiento/ArrepentimientoClient.tsx', 'app/terminos/page.tsx', 'app/carrito/CarritoClient.tsx', 'lib/whatsapp-checkout.ts', 'lib/asistente/nucleo.mjs']) {
    const t = leer(f); assert.match(t, /10 días/, f); assert.match(t, /a (tu )?medida/, f)
  }
})

test('Lanita: arrepentirse y devolver tienen su respuesta', () => {
  const de = (t) => TEMAS.find((x) => x.q.test(t))
  for (const t of ['me arrepenti de la compra', 'si me arrepiento que hago', 'ya compre y me quiero arrepentir']) assert.equal(de(t)?.id, 'arrepentimiento', t)
  assert.match(TEMAS.find((x) => x.id === 'cambios').fijo({}), /10 días corridos.*medida queda afuera.*Botón de arrepentimiento/)
})
