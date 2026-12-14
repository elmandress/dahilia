#!/usr/bin/env node
// Foto propia de cada color de Balitex (corre sola dentro de `npm run lanas`;
// también suelta: `node scripts/lanas-fotos-balitex.mjs`).
//
// La API pública de WooCommerce devuelve, para muchas líneas (Sole, Nachito,
// Super Hilado…), la MISMA foto en todas las variantes. La página del
// producto, en cambio, trae un JSON con cada variante y SU foto
// ("01-blanco" → su ovillo blanco). Se lee una página por lana, con pausa, y
// a cada color sin foto propia se le pone la suya (webp de 320 px en
// public/lanas/a/<lana>/). Trabaja sobre src/content/lanas-pilares.json;
// después lanas-limpieza.mjs regenera el SQL.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const JSON_PATH = path.join(ROOT, 'src', 'content', 'lanas-pilares.json')
const CACHE = path.join(os.tmpdir(), 'dahila-lanas-cache')
const UA = 'Mozilla/5.0 (compatible; lector-de-lanas/1.0)'
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const des = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\\\//g, '/')

/** slug del atributo ("01-blanco") → URL de la foto de esa variante. */
function fotosDeVariantes(html) {
  const t = des(html)
  const mapa = new Map()
  const re = /"attributes":\{"attribute_[^"]+":"([^"]+)"\}[\s\S]*?"image":\{[^}]*?"url":"([^"]+)"/g
  let m
  while ((m = re.exec(t))) if (!mapa.has(m[1])) mapa.set(m[1], m[2])
  return mapa
}

async function bajar(url) {
  fs.mkdirSync(CACHE, { recursive: true })
  const archivo = path.join(CACHE, slug(url).slice(-120) + path.extname(new URL(url).pathname).slice(0, 5))
  if (fs.existsSync(archivo)) return fs.readFileSync(archivo)
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(archivo, buf)
  return buf
}

export async function fotosBalitex() {
  const yarns = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'))
  let puestas = 0
  for (const y of yarns) {
    if (!String(y.id).startsWith('balitex:') || !y.source_url) continue
    const sinFoto = y.colors.filter((c) => !c.image_url)
    if (sinFoto.length === 0) continue
    let mapa
    try {
      const res = await fetch(y.source_url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) })
      mapa = fotosDeVariantes(await res.text())
    } catch (e) { console.warn('  ', y.name, e.message); continue }
    await pausa(600)
    // Carpeta de la lana: la de su foto principal (/lanas/a/<lana>.webp).
    const dir = (y.image_url || '').replace(/^\/lanas\//, '').replace(/\.webp$/, '') || `a/${slug(y.name)}`
    for (const c of sinFoto) {
      const clave = [...mapa.keys()].find((k) => k === slug(`${c.code ?? ''} ${c.name}`) || k === slug(c.name) || (c.code && k.startsWith(`${slug(c.code)}-`)))
      if (!clave) continue
      try {
        const buf = await bajar(mapa.get(clave))
        const rel = path.join(dir, `${slug(`${c.code ?? ''}-${c.name}`)}.webp`)
        const abs = path.join(ROOT, 'public', 'lanas', rel)
        fs.mkdirSync(path.dirname(abs), { recursive: true })
        await sharp(buf).rotate().resize({ width: 320, height: 320, fit: 'cover' }).webp({ quality: 76 }).toFile(abs)
        c.image_url = `/lanas/${rel.replace(/\\/g, '/')}`
        puestas++
      } catch (e) { console.warn('  foto', y.name, c.name, e.message) }
    }
    console.log(`  ${y.name}: ${y.colors.filter((c) => c.image_url).length}/${y.colors.length} colores con foto`)
  }
  fs.writeFileSync(JSON_PATH, JSON.stringify(yarns) + '\n')
  return puestas
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  console.log(`${await fotosBalitex()} fotos de color puestas`)
}
