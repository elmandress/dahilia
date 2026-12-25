// En las notas, el ovillo no tapa el texto (25/12/2026). Con una página de
// mentira: solo lo que hayTexto mira (cajas, letras y renglones).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ASOMADO, esNota, hayTexto } from '../../src/components/ovillos/notas.ts'

const caja = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top })
const letras = (texto, renglones, { fuera = false } = {}) => {
  const c = caja(Math.min(...renglones.map((r) => r.left)), Math.min(...renglones.map((r) => r.top)), Math.max(...renglones.map((r) => r.right)), Math.max(...renglones.map((r) => r.bottom)))
  return { nodeValue: texto, renglones, parentElement: { getBoundingClientRect: () => c, closest: () => (fuera ? {} : null) } }
}
const pagina = (...nodos) => ({ getBoundingClientRect: () => caja(0, -4000, 390, 4000), nodos })
globalThis.NodeFilter = { SHOW_TEXT: 4 }
globalThis.document = {
  createTreeWalker: (raiz) => { let i = 0; return { nextNode: () => raiz.nodos[i++] ?? null } },
  createRange: () => { let n; return { selectNodeContents: (x) => { n = x }, getClientRects: () => n.renglones } },
}

// El ovillo entero, abajo a la izquierda de un celular de 800 de alto, y asomado.
const entero = { left: 14, top: 706, right: 90, bottom: 784 }
const asomado = { left: 14 + ASOMADO, top: 706, right: 86 + ASOMADO, bottom: 784 }

test('solo las notas, no la lista ni la tienda', () => {
  assert.equal(esNota('/blog/como-lavar-crochet-a-mano'), true)
  for (const r of ['/', '/tienda/top-roma', '/encargo']) assert.equal(esNota(r), false, r)
})
test('un párrafo a 24 px del borde: entero lo tapa, asomado no', () => {
  const p = pagina(letras('Un poncho no tiene mangas', [caja(24, 700, 360, 724), caja(24, 730, 200, 754)]))
  assert.equal(hayTexto(entero, [p]), true)
  assert.equal(hayTexto(asomado, [p]), false)
})
test('sobre una foto o entre párrafos sale entero', () => {
  assert.equal(hayTexto(entero, [pagina(letras('Arriba', [caja(24, 600, 360, 624)]), letras('Abajo', [caja(24, 790, 360, 812)]))]), false)
})
test('mira cada renglón: un texto a la derecha no lo corre', () => {
  assert.equal(hayTexto(entero, [pagina(letras('1.560', [caja(210, 720, 260, 740)]))]), false)
})
test('no cuenta espacios, letras escondidas ni lo del propio ovillo', () => {
  const r = [caja(24, 720, 360, 744)]
  assert.equal(hayTexto(entero, [pagina(letras('  \n ', r), letras('IA', r, { fuera: true }), letras('Saltar', [caja(24, 720, 25, 721)]))]), false)
})
test('el margen de las notas sigue siendo de 24 px y el ovillo de 84', () => {
  assert.match(readFileSync('src/app/blog/[slug]/page.tsx', 'utf8'), /className="blog-article"[^>]*padding: '32px 24px 96px'/)
  const css = readFileSync('src/components/ovillos/ovillos.css', 'utf8')
  assert.match(css, /\.ov1 \{[^}]*left: max\(8px[^}]*width: 84px/)
  // Lo más a la derecha que se dibuja es el cartelito "IA": 8 + 84 - 6.
  assert.ok(8 + 84 - 6 + ASOMADO < 24)
})
