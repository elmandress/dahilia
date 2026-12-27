// Catálogo de lanas (08/12/2026): cuánto suma una lana y la lectura de la
// página de la tienda. HTML de ejemplo armado a mano, sin red.
import test from 'node:test'
import assert from 'node:assert/strict'
import { yarnExtraCost, normalizeYarn } from '@/lib/lanas'
import {
  urlPermitida, adivinarFibra, adivinarUnidad, precioNum, nodosJsonLd, meta,
  variantesEnAtributos, limpiarColor,
} from '@/lib/lanas-parse'

const base = { id: 'b', price_uyu: 200 }

test('yarnExtraCost: sin datos de la prenda no hay monto (nunca inventado)', () => {
  assert.equal(yarnExtraCost({ id: 'x', price_uyu: 300 }, null, base), null)
  assert.equal(yarnExtraCost({ id: 'x', price_uyu: 300 }, 4, null), null)
  assert.equal(yarnExtraCost({ id: 'x', price_uyu: null }, 4, base), null)
})

test('yarnExtraCost: diferencia × ovillos, redondeada hacia arriba a la decena', () => {
  assert.equal(yarnExtraCost({ id: 'x', price_uyu: 263 }, 3, base), 190) // 189 → 190
  assert.equal(yarnExtraCost({ id: 'b', price_uyu: 200 }, 3, base), 0)   // la misma lana
  assert.equal(yarnExtraCost({ id: 'x', price_uyu: 150 }, 3, base), 0)   // más barata: no resta
})

test('normalizeYarn: colores inválidos afuera, fibra desconocida = otra, precio 0 = null', () => {
  const y = normalizeYarn({ id: 1, name: 'X', fiber: 'seda', price_uyu: '0', colors: [{ name: 'Rosa' }, null, { foo: 1 }] })
  assert.equal(y.fiber, 'otra')
  assert.equal(y.price_uyu, null)
  assert.deepEqual(y.colors.map((c) => c.name), ['Rosa'])
})

test('urlPermitida: solo https a dominios públicos', () => {
  assert.ok(urlPermitida('https://tienda.com.uy/productos/lana'))
  assert.equal(urlPermitida('http://tienda.com.uy/x'), null)
  assert.equal(urlPermitida('https://127.0.0.1/x'), null)
  assert.equal(urlPermitida('https://localhost/x'), null)
  assert.equal(urlPermitida('https://[::1]/x'), null)
  assert.equal(urlPermitida('no es un link'), null)
})

test('adivinarFibra y adivinarUnidad', () => {
  assert.equal(adivinarFibra('Algodón Mercerizado Cisne'), 'algodon')
  assert.equal(adivinarFibra('Lana merino 100%'), 'lana')
  assert.equal(adivinarFibra('Lana con acrílico 50/50'), 'mezcla')
  assert.equal(adivinarFibra('Acrílico bebé'), 'acrilico')
  assert.equal(adivinarFibra('Trapillo premium'), 'trapillo')
  assert.equal(adivinarUnidad('Ovillo 100 gr'), 'ovillo de 100 g')
  assert.equal(adivinarUnidad('sin peso'), null)
})

test('precioNum entiende formatos uruguayos', () => {
  assert.equal(precioNum('$ 1.290'), 1290)
  assert.equal(precioNum('1.290,50'), 1290.5)
  assert.equal(precioNum('290.00'), 290)
  assert.equal(precioNum(0), null)
})

test('JSON-LD: encuentra el Product dentro de @graph y las metas og', () => {
  const html = `<head><meta property="og:image" content="https://t.uy/a.jpg">
    <script type="application/ld+json">{"@graph":[{"@type":"WebPage"},{"@type":"Product","name":"Lana Merino","offers":{"price":"350","priceCurrency":"UYU"}}]}</script></head>`
  const nodos = nodosJsonLd(html)
  assert.ok(nodos.some((n) => n['@type'] === 'Product' && n.name === 'Lana Merino'))
  assert.equal(meta(html, 'og:image'), 'https://t.uy/a.jpg')
})

test('Tiendanube (data-variants) y WooCommerce (data-product_variations): colores con foto y precio', () => {
  const u = new URL('https://tienda.com.uy/productos/lana-x/')
  const tn = JSON.stringify([
    { option0: 'Rosa viejo', price_number: 320, image_url: '//d2r9epyceweg5n.cloudfront.net/rosa.jpg' },
    { option0: 'Crudo', price_number: 300, image_url: null },
    { option0: 'Rosa viejo', price_number: 320 },
  ]).replace(/"/g, '&quot;')
  const woo = JSON.stringify([
    { attributes: { attribute_pa_color: 'verde-oliva' }, display_price: 280, image: { full_src: 'https://tienda.com.uy/verde.jpg' } },
  ]).replace(/"/g, '&quot;')
  const html = `<div data-variants="${tn}"></div><form data-product_variations="${woo}"></form>`
  const colores = [], precios = []
  variantesEnAtributos(html, u, 'Lana X', colores, precios)
  assert.deepEqual(colores.map((c) => c.name), ['Rosa viejo', 'Crudo', 'verde oliva'])
  assert.equal(colores[0].image_url, 'https://d2r9epyceweg5n.cloudfront.net/rosa.jpg')
  assert.equal(Math.min(...precios), 280)
})

test('limpiarColor saca el nombre de la lana del nombre de la variante', () => {
  assert.equal(limpiarColor('Lana X - Bordó', 'Lana X'), 'Bordó')
  assert.equal(limpiarColor('Bordó', 'Lana X'), 'Bordó')
})

import { grosorDe, temporadaDe } from '@/lib/lanas'

test('grosorDe: sale de la aguja de la ficha técnica, nunca inventado', () => {
  assert.equal(grosorDe('Acrílico · 100 g · aguja 2 - 3 mm')?.label, 'Fino')
  assert.equal(grosorDe('aguja 4,5 mm, Crochet 3 - 3,5')?.label, 'Medio')
  assert.equal(grosorDe('100 g · aguja 6 - 7 mm · otoño - invierno')?.label, 'Grueso')
  assert.equal(grosorDe('50 g · aguja Más de 8 mm')?.label, 'Muy grueso')
  assert.equal(grosorDe('100% Acrílico · 100g'), null)
  assert.equal(temporadaDe('aguja 5 mm · primavera - verano'), 'Para verano')
  assert.equal(temporadaDe('aguja 5 mm · otoño - invierno'), 'Para invierno')
})

import { ordenarLanas, usoDePrenda, esAmigurumi } from '@/lib/lanas'

test('orden: Sole primero siempre; según la prenda suben las fibras que le van', () => {
  const L = (name, fiber, specs = '') => ({ id: name, name, fiber, specs, colors: [], brand: null, store_name: null, source_url: null, unit_label: null, price_uyu: null, price_checked_at: null, image_url: null, about: null, active: true, sort_order: 0 })
  const lanas = [L('Acrilux', 'fantasia'), L('Lana Merino Worsted', 'lana'), L('Hawai', 'acrilico'), L('Sole', 'algodon'), L('Duna', 'algodon')]
  assert.equal(ordenarLanas(lanas)[0].name, 'Sole')
  // Para un buzo, la merino arriba y Sole (la que más usa) enseguida.
  assert.equal(ordenarLanas(lanas, usoDePrenda('Sweaters Sweater Senda'))[0].name, 'Lana Merino Worsted')
  assert.equal(ordenarLanas(lanas, usoDePrenda('Sweaters Sweater Senda'))[1].name, 'Sole')
  assert.equal(ordenarLanas(lanas, usoDePrenda('Tops Top Race'))[0].name, 'Sole')
  assert.equal(ordenarLanas(lanas, usoDePrenda('Tops Top Race'))[1].name, 'Duna')
  assert.equal(usoDePrenda('Accesorios Tote bag de playa'), 'bolso')
  assert.ok(esAmigurumi({ name: 'Ecoamigurumi' }) && esAmigurumi({ name: 'Puff Amigurumi' }) && !esAmigurumi({ name: 'Sole' }))
})

import { readFileSync } from 'node:fs'
import { cartelDe, paraEmpezar, paraQue } from '@/lib/lanas'
const CATALOGO = JSON.parse(readFileSync(new URL('../../src/content/lanas-pilares.json', import.meta.url), 'utf8')).map(normalizeYarn)

test('para empezar: pocas, la primera según la prenda y ninguna que no le vaya', () => {
  const de = (prenda) => paraEmpezar(CATALOGO, usoDePrenda(prenda)).map((x) => x.yarn.name)
  assert.deepEqual(de('').slice(0, 1), ['Sole'])
  assert.match(de('Sweaters Sweater Senda')[0], /merino/i)
  assert.equal(de('Tops Top Roma')[0], 'Sole')
  assert.ok(!de('Tops Top Roma').some((n) => /merino/i.test(n)))
  assert.ok(de('Accesorios Bolso Margot').some((n) => /trapillo/i.test(n)))
  for (const p of ['', 'Tops Top Roma', 'Sweaters Sweater Senda', 'Accesorios Bolso Margot']) {
    const l = paraEmpezar(CATALOGO, usoDePrenda(p))
    assert.ok(l.length >= 2 && l.length <= 4 && l.every((x) => x.dice && x.yarn.colors.length), p)
  }
  // Con dos habilitadas por Anush para esa prenda, salen esas dos y nada más.
  assert.equal(paraEmpezar(CATALOGO.slice(0, 2)).length, 2)
})

test('carteles: solo Sole es la que más usa; el vellón de fieltro no es de las suyas', () => {
  assert.equal(cartelDe({ name: 'Sole' }), 'La que más uso')
  assert.equal(cartelDe({ name: 'Ecosoft' }), 'También la uso')
  assert.equal(cartelDe({ name: 'Vellón Merino' }), null)
  assert.equal(cartelDe({ name: 'Duna' }), null)
  assert.ok(CATALOGO.every((y) => /^Para .+\.$/.test(paraQue(y))))
})
