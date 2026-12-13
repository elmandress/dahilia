#!/usr/bin/env node
// Convierte database/lanas-pilares-2026-12.sql en src/content/lanas-pilares.json:
// el respaldo con el que /lanas y el armador de /encargo funcionan aunque la
// tabla yarns todavía no exista (SQL sin correr) o la base no responda. Lo
// llama scripts/lanas-pilares.mjs al terminar; también se puede correr solo.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const SQL = path.join(ROOT, 'database', 'lanas-pilares-2026-12.sql')
const OUT = path.join(ROOT, 'src', 'content', 'lanas-pilares.json')

/** Lee una fila de VALUES: 'texto' (con '' escapado), NULL, números, now() y '…'::jsonb. */
function fila(linea) {
  const vals = []
  let i = linea.indexOf('(') + 1
  while (i < linea.length) {
    while (linea[i] === ' ' || linea[i] === ',') i++
    if (linea[i] === ')') break
    if (linea[i] === "'") {
      let s = ''
      i++
      for (;;) {
        if (linea[i] === "'" && linea[i + 1] === "'") { s += "'"; i += 2; continue }
        if (linea[i] === "'") { i++; break }
        s += linea[i++]
      }
      if (linea.startsWith('::jsonb', i)) { i += 7; vals.push(JSON.parse(s)) } else vals.push(s)
    } else if (linea.startsWith('now()', i)) {
      i += 5
      vals.push(new Date().toISOString())
    } else {
      const m = /^[^,)]+/.exec(linea.slice(i))
      const t = m[0].trim()
      i += m[0].length
      vals.push(t === 'NULL' ? null : t === 'now()' ? new Date().toISOString() : Number(t))
    }
  }
  return vals
}

export function sqlAJson() {
  const lineas = fs.readFileSync(SQL, 'utf8').split(/\r?\n/).filter((l) => /^\('(balitex|simpson):/.test(l))
  const yarns = lineas.map((l) => {
    const [key, name, brand, store, url, fiber, unit, price, checked, image, colors, specs, about, sort] = fila(l)
    return {
      id: key, name, brand, store_name: store, source_url: url, fiber, unit_label: unit, price_uyu: price,
      price_checked_at: checked, image_url: image, colors, specs, about, active: true, sort_order: sort,
    }
  })
  fs.writeFileSync(OUT, JSON.stringify(yarns) + '\n')
  return yarns.length
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  console.log(`${sqlAJson()} lanas → ${path.relative(ROOT, OUT)}`)
}
