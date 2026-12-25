// La vista previa de Netlify lee la base de verdad: no puede guardar ni mandar nada.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { puedePasar } from '@/lib/vista-previa'

const B = 'https://x.supabase.co'
test('leer y entrar al panel, sí', () => {
  for (const [m, u] of [['GET', '/rest/v1/products'], ['HEAD', '/rest/v1/orders'], ['POST', '/auth/v1/token?grant_type=password'], ['POST', '/rest/v1/rpc/is_admin'], ['POST', '/rest/v1/rpc/get_coupon_public']]) assert.equal(puedePasar(m, B + u), true, u)
})
test('guardar, borrar, subir o crear cuentas, no', () => {
  for (const [m, u] of [['POST', '/rest/v1/orders'], ['PATCH', '/rest/v1/products?id=eq.1'], ['DELETE', '/rest/v1/cart_items'], ['PUT', '/rest/v1/site_settings'], ['POST', '/storage/v1/object/products/a.jpg'], ['POST', '/rest/v1/rpc/redeem_coupon'], ['POST', '/rest/v1/rpc/asistente_aplicar'], ['POST', '/auth/v1/signup'], ['PUT', '/auth/v1/user']]) assert.equal(puedePasar(m, B + u), false, u)
})
