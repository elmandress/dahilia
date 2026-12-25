// La tabla del envío por departamento se puede pegar con el precio adelante o atrás.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { envioPorDepto } from '@/lib/envio'

const tabla = (t) => Object.fromEntries(envioPorDepto({ envio_departamentos: t }).map((x) => [x.depto, x.costo]))
test('la tabla se puede pegar con el precio adelante o atrás', () => {
  assert.deepEqual(tabla('210: Montevideo\n240: Canelones, San José\n320: Treinta y Tres'), { Canelones: 240, Montevideo: 210, 'San José': 240, 'Treinta y Tres': 320 })
  assert.deepEqual(tabla('Montevideo 210\nSalto, Rivera: $ 1.360'), { Montevideo: 210, Rivera: 1360, Salto: 1360 })
})
