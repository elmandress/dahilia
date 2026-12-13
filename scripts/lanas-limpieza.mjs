#!/usr/bin/env node
// Limpieza final del catálogo de lanas (corre sola al final de
// scripts/lanas-pilares.mjs; también se puede correr suelta: `node scripts/lanas-limpieza.mjs`).
//
// 1. Erratas que vienen de las lanerías ("Vede esmeralda", "Vellon", "Ligth").
// 2. Fotos de color repetidas: en algunas lanas la lanería usa la MISMA foto
//    (el ovillo o una grilla con todos los colores) para cada color, y así el
//    círculo de color no sirve para elegir. Si una foto de color es idéntica
//    (mismo contenido) a otra de la misma lana o a la foto principal, se saca:
//    mejor un círculo con el nombre que una foto que engaña.
// Reescribe src/content/lanas-pilares.json y regenera
// database/lanas-pilares-2026-12.sql con los mismos datos.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const JSON_PATH = path.join(ROOT, 'src', 'content', 'lanas-pilares.json')
const SQL_PATH = path.join(ROOT, 'database', 'lanas-pilares-2026-12.sql')

const ERRATAS = [
  [/\bVede\b/g, 'Verde'], [/\bVellon\b/g, 'Vellón'], [/\bvellon\b/g, 'vellón'], [/\bLigth\b/g, 'Light'],
  [/\bAlgodon\b/g, 'Algodón'], [/\bMacrame\b/g, 'Macramé'], [/\bRapido\b/g, 'Rápido'], [/\bRaices\b/g, 'Raíces'],
  [/\bBebe\b/g, 'Bebé'], [/\bSalmon\b/g, 'Salmón'], [/\bLimon\b/g, 'Limón'], [/\bMarron\b/g, 'Marrón'],
  [/\bmarron\b/g, 'marrón'],
  // Pingouin (Simpson) trae nombres en portugués.
  [/\bBranco\b/g, 'Blanco'], [/\bbranco\b/g, 'blanco'], [/\bPreto\b/g, 'Negro'], [/\bpreto\b/g, 'negro'],
  [/\bVermelho\b/g, 'Rojo'], [/\bvermelho\b/g, 'rojo'], [/\bAmarelo\b/g, 'Amarillo'], [/\bamarelo\b/g, 'amarillo'],
  [/\bCinza\b/g, 'Gris'], [/\bcinza\b/g, 'gris'], [/\bMarrom\b/g, 'Marrón'], [/\bmarrom\b/g, 'marrón'],
  [/\bClaro\b/g, 'Claro'], [/\bEscuro\b/g, 'Oscuro'], [/\bescuro\b/g, 'oscuro'], [/\bBordo\b/g, 'Bordó'], [/\bbordo\b/g, 'bordó'], [/\bVison\b/g, 'Visón'],
]
const corregir = (s) => (s ? ERRATAS.reduce((t, [re, b]) => t.replace(re, b), s) : s)

const hash = (pub) => {
  if (!pub || !pub.startsWith('/lanas/')) return null
  const f = path.join(ROOT, 'public', pub)
  return fs.existsSync(f) ? crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex') : null
}

const q = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`)

export function limpiar() {
  const yarns = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'))
  let sinFoto = 0
  for (const y of yarns) {
    y.name = corregir(y.name)
    y.about = corregir(y.about)
    const principal = hash(y.image_url)
    const cuenta = new Map()
    const hs = y.colors.map((c) => hash(c.image_url))
    for (const h of hs) if (h) cuenta.set(h, (cuenta.get(h) ?? 0) + 1)
    y.colors = y.colors.map((c, i) => {
      const h = hs[i]
      const repetida = h && (cuenta.get(h) > 1 || h === principal)
      if (repetida) sinFoto++
      return { ...c, name: corregir(c.name), image_url: repetida ? null : c.image_url }
    })
  }
  fs.writeFileSync(JSON_PATH, JSON.stringify(yarns) + '\n')

  // El SQL con los mismos datos (mismo formato que genera lanas-pilares.mjs).
  const sql = fs.readFileSync(SQL_PATH, 'utf8')
  const ini = sql.indexOf('VALUES\n') + 'VALUES\n'.length
  const fin = sql.indexOf('\nON CONFLICT (source_key)')
  const filas = yarns.map((y) => `(${[
    q(y.id), q(y.name), q(y.brand), q(y.store_name), q(y.source_url), q(y.fiber), q(y.unit_label), y.price_uyu ?? 'NULL',
    'now()', q(y.image_url), `${q(JSON.stringify(y.colors))}::jsonb`, q(y.specs), q(y.about), y.sort_order,
  ].join(', ')})`)
  fs.writeFileSync(SQL_PATH, sql.slice(0, ini) + filas.join(',\n') + sql.slice(fin))
  return { lanas: yarns.length, sinFoto }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const r = limpiar()
  console.log(`${r.lanas} lanas; ${r.sinFoto} fotos de color repetidas sacadas`)
}
