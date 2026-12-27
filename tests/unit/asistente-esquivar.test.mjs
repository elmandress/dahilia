import test from 'node:test'
import assert from 'node:assert/strict'
import { esquivar } from '../../src/lib/asistente/esquivar.mjs'

const yo = { top: 660, bottom: 726, left: 12, right: 196 }
const b = (top, bottom, left = 24, right = 366) => ({ top, bottom, left, right })

test('sin botones abajo, Lanita se queda en su lugar', () => {
  assert.equal(esquivar(yo, []), 0)
  assert.equal(esquivar(yo, [b(400, 450)]), 0)
  assert.equal(esquivar(yo, [b(680, 720, 230, 366)]), 0)
})
test('arriba de un botón, sube justo hasta despejarlo', () => {
  const s = esquivar(yo, [b(648, 698)])
  assert.equal(s, 86)
  assert.ok(yo.bottom - s < 648)
})
test('con dos botones seguidos sube los dos; si es demasiado, avisa', () => {
  assert.equal(esquivar(yo, [b(690, 740), b(630, 680)]), 104)
  assert.equal(esquivar(yo, [b(690, 740), b(630, 680), b(560, 620)]), null)
})
test('en una prenda deja libres el nombre, el precio, las miniaturas y el 1/4: queda sobre la foto', () => {
  const cosas = [b(610, 700), b(540, 600), b(500, 526, 40, 90)]
  const s = esquivar(yo, cosas, { tope: 360 })
  assert.equal(s, 234)
  assert.ok(yo.bottom - s < 500)
  assert.equal(esquivar(yo, cosas), null)
})
