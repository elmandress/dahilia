// El casillero único de contacto (27/12/2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { whatsappOMail } from '@/lib/contacto'

test('WhatsApp o mail en un solo casillero', () => {
  assert.deepEqual(whatsappOMail(' 099 123 456 '), { whatsapp: '099 123 456', email: '' })
  assert.deepEqual(whatsappOMail('+598 99 123 456'), { whatsapp: '+598 99 123 456', email: '' })
  assert.deepEqual(whatsappOMail('ana@correo.uy'), { whatsapp: '', email: 'ana@correo.uy' })
  for (const malo of ['', 'ana', '1234', 'ana@correo', '@ana.teje']) assert.deepEqual(whatsappOMail(malo), { whatsapp: '', email: '' }, malo)
})
