// Un solo ícono de WhatsApp en toda la web, con el teléfono en el centro del globo.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const lee = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8')
test('el ícono de WhatsApp es el mismo en todos lados', () => {
  const iconos = lee('components/ui/icons.tsx'), d = iconos.match(/WHATSAPP_D = '([^']+)'/)[1]
  assert.equal(iconos.match(/'whatsapp-logo': WHATSAPP,/g).length, 2)
  assert.ok(lee('lib/maintenance-page.ts').includes(`d="${d}"`))
  assert.doesNotMatch(lee('components/WhatsAppFloat.tsx'), /<svg/)
})
