#!/usr/bin/env node
// Trae las lanas de las dos tiendas donde compra Anush (Balitex y Lanería
// Simpson) con cada color y su foto, y genera:
//   - public/lanas/<tienda>/<lana>.webp y public/lanas/<tienda>/<lana>/<color>.webp
//   - database/lanas-pilares-2026-12.sql (idempotente: re-correrlo actualiza
//     precios, colores y fotos sin pisar lo que Anush editó a mano)
//
// Uso: npm run lanas            (todo)
//      npm run lanas -- --sin-fotos   (solo datos y SQL)
//
// Por qué las fotos van a public/ y no a Supabase: se sirven como archivos
// estáticos del CDN de Netlify, ya comprimidas a webp. No suman egress de
// Supabase (que tiró el sitio 3 veces) ni transformaciones de imagen.
//
// Respeto por las tiendas: se leen sus datos públicos (la API pública de
// WooCommerce de Balitex y el listado de Fenicio de Simpson), un pedido por
// vez con pausa, y las fotos se bajan una sola vez (si el archivo ya existe,
// no se vuelve a pedir).

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const OUT_IMG = path.join(ROOT, 'public', 'lanas')
const OUT_SQL = path.join(ROOT, 'database', 'lanas-pilares-2026-12.sql')
const CACHE = path.join(os.tmpdir(), 'dahila-lanas-cache')
const UA = 'Mozilla/5.0 (compatible; lector-de-lanas/1.0)'
const SIN_FOTOS = process.argv.includes('--sin-fotos')
const PAUSA_MS = 600

const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
fs.mkdirSync(CACHE, { recursive: true })

async function pedir(url, { json = false, intentos = 3 } = {}) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) })
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      return json ? await res.json() : await res.text()
    } catch (e) {
      if (i === intentos) throw e
      await pausa(1500 * i)
    }
  }
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60) || 'x'
const entidades = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#8217;/g, '’')
  .replace(/&#8211;/g, '–').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const titulo = (s) => {
  const t = entidades(s).trim().replace(/\s+/g, ' ').toLowerCase()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

// Nombre de la lana como se lo diría a una clienta: sin "Ovillo", sin el
// gramaje (va en la unidad), sin promos ("llevá 4 y el 5º es gratis") ni
// aclaraciones entre paréntesis, y con mayúsculas de nombre propio.
const CHICAS = new Set(['de', 'del', 'y', 'con', 'en', 'la', 'el', 'para', 'a'])
function nombreLana(raw) {
  let t = entidades(String(raw)).replace(/\s+/g, ' ').trim()
  t = t.replace(/\s+[–-]\s+(llev|oferta|promo|\d+\s*x).*$/i, '')
  t = t.replace(/\([^)]*\)/g, ' ')
  t = t.replace(/\b\d{2,4}\s*(gramos|grs?|gra|g)\b\.?/gi, ' ')
  t = t.replace(/^(ovillos?|conos?( de)?|madejas?)\s+/i, '').replace(/\s+(conos?|ovillos?)$/i, '')
  t = t.replace(/\baprox\.?/gi, ' ').replace(/\s+/g, ' ').trim()
  return t.toLowerCase().split(' ').map((w, i) => (i > 0 && CHICAS.has(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || titulo(raw)
}

/** "29 Verde Claro" → { name: "Verde claro", code: "29" } */
function color(raw) {
  const t = entidades(String(raw)).trim()
  const m = /^(\d{1,5}[a-z]?)\s*[-–]?\s+(.+)$/i.exec(t)
  return m ? { name: titulo(m[2]), code: m[1] } : { name: titulo(t), code: null }
}

// ── Fibra ───────────────────────────────────────────────────────────
// Por categorías y composición. Lo de fantasía y trapillo gana: es lo que
// define para qué se usa, más allá de la fibra.
function fibra({ nombre = '', cats = [], comp = '' }) {
  const t = slug(`${nombre} ${cats.join(' ')} ${comp}`).replace(/-/g, ' ')
  if (/trapillo|macrame|cinta|spesso/.test(t)) return 'trapillo'
  if (/fantasia|lurex|lentejuela|boucle|chenille|gusanito|caracolito|velvet|brilho|brillante|glow|perla|boreal|stella|acrilux/.test(t)) return 'fantasia'
  const lana = /\b(lana|merino|corriedale|alpaca|wool)\b/.test(t)
  const algodon = /algodon|cotton/.test(t)
  const sint = /acril|poliamida|poliester|nylon/.test(t)
  if (lana && (sint || algodon)) return 'mezcla'
  if (algodon && sint) return 'mezcla'
  if (lana) return 'lana'
  if (algodon) return 'algodon'
  if (sint) return 'acrilico'
  return 'otra'
}

// ── Balitex (WooCommerce, API pública de la tienda) ─────────────────
const NO_HILADO = /merceria|accesorios|revistas|de crochet|de tejer|para costura/i
const NO_LANA = /bolsa sorpresa|ojos de|nariz|aguja|tijera|devanador|pegamento|silicona|anilina|guata|marca punto/i

function fichaBalitex(desc) {
  const campo = (re) => (re.exec(desc)?.[1] ?? '').replace(/<[^>]+>/g, '').trim()
  const comp = campo(/Composici[oó]n:\s*<\/td>\s*<td>([\s\S]*?)<\/td>/i)
  const gramos = campo(/Gramos:\s*<\/td>\s*<td>([\s\S]*?)<\/td>/i)
  const metros = campo(/(?:Metros|Longitud|Metraje):\s*<\/td>\s*<td>([\s\S]*?)<\/td>/i)
  const aguja = campo(/Aguja[^<:]*:\s*<\/td>\s*<td>([\s\S]*?)<\/td>/i)
  return { comp, gramos, metros, aguja }
}

async function balitex() {
  const base = 'https://balitex.uy/wp-json/wc/store/v1/products'
  const todos = []
  for (let page = 1; page < 20; page++) {
    const lote = await pedir(`${base}?per_page=100&page=${page}`, { json: true })
    todos.push(...lote)
    if (lote.length < 100) break
    await pausa(PAUSA_MS)
  }
  const lanas = []
  for (const p of todos) {
    const cats = p.categories.map((c) => entidades(c.name))
    if (!cats.includes('Ovillos y Madejas') || cats.some((c) => NO_HILADO.test(c)) || NO_LANA.test(p.name)) continue
    const f = fichaBalitex(p.description || '')
    const minor = p.prices.currency_minor_unit ?? 2
    const precios = [p.prices.price, p.prices.price_range?.min_amount].filter(Boolean).map((n) => Number(n) / 10 ** minor).filter((n) => n > 0)
    let colores = []
    if (p.type === 'variable') {
      await pausa(PAUSA_MS)
      const vars = await pedir(`${base}?type=variation&parent%5B%5D=${p.id}&per_page=100`, { json: true })
      for (const v of vars) {
        // Solo los colores que la tienda tiene: uno agotado Anush no lo puede comprar.
        if (v.is_in_stock === false) continue
        const raw = String(v.variation || '').split(':').slice(1).join(':').trim() || v.name
        const vp = Number(v.prices?.price) / 10 ** minor
        if (vp > 0) precios.push(vp)
        colores.push({ ...color(raw), src: v.images?.[0]?.src || null })
      }
    }
    if (p.is_in_stock === false || (p.type === 'variable' && colores.length === 0)) continue
    const nombre = nombreLana(p.name)
    lanas.push({
      key: `balitex:${p.id}`, tienda: 'Balitex', dir: 'balitex', nombre, slug: slug(p.name),
      marca: cats.find((c) => /^(abuelita|alize|canan|circulo|faisan|lho|nako|scheepjes|euroroma|lanabel|reginella)$/i.test(c)) ?? null,
      url: p.permalink, precio: precios.length ? Math.min(...precios) : null,
      src: p.images?.[0]?.src || null,
      fibra: fibra({ nombre: p.name, cats, comp: f.comp }),
      specs: [f.comp, f.gramos, f.metros && `${f.metros}`, f.aguja && `aguja ${f.aguja}`].filter(Boolean).join(' · ') || null,
      comp: f.comp || null,
      tags: cats,
      unidad: (/(\d{2,4})\s?(g|gr|grs|gramos)\b/i.exec(p.name) || /(\d{2,4})/.exec(f.gramos))?.[1] ? `ovillo de ${(/(\d{2,4})\s?(g|gr|grs|gramos)\b/i.exec(p.name) || /(\d{2,4})/.exec(f.gramos))[1]} g` : null,
      colores,
    })
  }
  return lanas
}

// ── Lanería Simpson (Fenicio) ───────────────────────────────────────
// El listado trae, por cada color, un JSON oculto con producto, marca, color,
// precio en UYU y la foto en 1024 px. Pagina con ?js=1&pag=N (scroll infinito).
async function listadoSimpson(ruta) {
  const items = []
  const vistos = new Set()
  for (let pag = 1; pag < 300; pag++) {
    const sep = ruta.includes('?') ? '&' : '?'
    const html = await pedir(`https://laneriasimpson.com.uy/${ruta}${sep}js=1&pag=${pag}`)
    const re = /<input type="hidden" class="json"[^>]*value="([^"]+)"/g
    let m, nuevos = 0
    while ((m = re.exec(html))) {
      try {
        const it = JSON.parse(entidades(m[1]))
        const k = it?.sku?.fen ?? `${it?.producto?.codigo}:${it?.variante?.codigo}`
        if (vistos.has(k)) continue
        vistos.add(k); items.push(it); nuevos++
      } catch { /* item roto */ }
    }
    // Sin ítems nuevos = se terminó (algunos listados repiten la última
    // página en vez de devolver una vacía).
    if (nuevos === 0) break
    if (pag % 10 === 0) console.log(`  ${ruta}: página ${pag}, ${items.length} colores`)
    await pausa(PAUSA_MS)
  }
  console.log(`  ${ruta}: ${items.length} colores`)
  return items
}

async function simpson() {
  const comp = new Map() // código de producto → composición según el filtro de la tienda
  for (const ruta of ['ovillos', 'conos']) {
    for (const c of ['lana', 'acrilico', 'algodon', 'cinta']) {
      for (const it of await listadoSimpson(`${ruta}?composicion=${c}`)) comp.set(String(it.producto?.codigo), c)
    }
  }
  const porProducto = new Map()
  for (const ruta of ['ovillos', 'conos']) {
    for (const it of await listadoSimpson(ruta)) {
      const cod = String(it.producto?.codigo ?? '')
      if (!cod || it.moneda?.cod !== 'UYU') continue
      const p = porProducto.get(cod) ?? { it, ruta, colores: [], precios: [] }
      // Sin filtro de stock acá: el listado de Simpson marca TODOS los colores
      // tieneStock:false (incluso los que en su ficha figuran con stock).
      p.precios.push(Number(it.precioMonto))
      const img = it.variante?.img?.u ? `https:${String(it.variante.img.u).replace(/^https?:/, '')}` : null
      p.colores.push({ ...color(it.variante?.nombre ?? ''), src: img, url: it.variante?.url })
      porProducto.set(cod, p)
    }
  }
  // La ficha de cada producto trae "carac": composición, gramaje, aguja y
  // temporada. El listado no; se lee una página por producto, con pausa.
  const salida = []
  let i = 0
  for (const [cod, { it, ruta, colores, precios }] of porProducto) {
    let carac = {}
    if (colores[0]?.url) {
      try {
        const html = await pedir(colores[0].url)
        const m = /"carac":(\{[^}]*\})/.exec(html)
        if (m) carac = JSON.parse(m[1])
      } catch { /* sin ficha técnica */ }
      await pausa(PAUSA_MS)
    }
    if (++i % 25 === 0) console.log(`  fichas técnicas: ${i}/${porProducto.size}`)
    if (colores.length === 0) continue // sin ningún color con stock
    const nombre = nombreLana(it.producto.nombre)
    const c = comp.get(cod) ?? ''
    const composicion = carac.composicion ? titulo(String(carac.composicion)) : ({ lana: 'Lana', acrilico: 'Acrílico', algodon: 'Algodón', cinta: 'Cinta' }[c] ?? '')
    salida.push({
      key: `simpson:${cod}`, tienda: 'Lanería Simpson', dir: 'simpson', nombre, slug: slug(`${it.producto.nombre}-${cod}`),
      marca: it.producto.marca ? titulo(it.producto.marca) : null,
      url: colores[0]?.url ?? 'https://laneriasimpson.com.uy/', precio: Math.min(...precios.filter((n) => n > 0)),
      src: colores[0]?.src ?? null,
      fibra: c === 'cinta' ? 'trapillo' : fibra({ nombre: it.producto.nombre, comp: `${c} ${composicion}` }),
      specs: [
        composicion,
        carac.gramaje && `${carac.gramaje} g`,
        carac.agujas && `aguja ${carac.agujas}`,
        ruta === 'conos' ? 'cono' : null,
        carac.temporada && String(carac.temporada).toLowerCase(),
      ].filter(Boolean).join(' · ') || null,
      unidad: ruta === 'conos' ? 'cono' : carac.gramaje ? `ovillo de ${carac.gramaje} g` : 'ovillo',
      comp: composicion || null,
      tags: [it.producto.nombre, String(carac.temporada ?? '')],
      colores: colores.filter((x, j, a) => x.name && a.findIndex((y) => y.name === x.name) === j),
    })
  }
  return salida
}

// ── Fotos ───────────────────────────────────────────────────────────
async function bajar(src) {
  const archivo = path.join(CACHE, slug(src) + path.extname(new URL(src).pathname).slice(0, 5))
  if (fs.existsSync(archivo)) return fs.readFileSync(archivo)
  const res = await fetch(src, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`${res.status} ${src}`)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(archivo, buf)
  return buf
}

/** Guarda la foto achicada como webp. Devuelve la ruta pública o null. */
async function foto(src, destino, { lado, calidad, cuadrada }) {
  if (!src) return null
  const abs = path.join(OUT_IMG, destino)
  const pub = `/lanas/${destino.replace(/\\/g, '/')}`
  if (fs.existsSync(abs)) return pub
  if (SIN_FOTOS) return null
  try {
    const buf = await bajar(src)
    fs.mkdirSync(path.dirname(abs), { recursive: true })
    await sharp(buf).rotate()
      .resize(cuadrada ? { width: lado, height: lado, fit: 'cover' } : { width: lado, height: lado, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: calidad }).toFile(abs)
    return pub
  } catch (e) {
    console.warn('  foto falló:', e.message)
    return null
  }
}

async function enTandas(lista, n, fn) {
  for (let i = 0; i < lista.length; i += n) await Promise.all(lista.slice(i, i + n).map(fn))
}

// ── Qué es y para qué sirve cada lana ───────────────────────────────
// 2 o 3 frases armadas SOLO con lo que publica la tienda: composición,
// aguja recomendada (grosor), temporada y sus etiquetas (anti-pilling,
// bebé, lurex, mercerizado, Oeko-Tex, XXL…). Va en `about`, que Anush puede
// reescribir en /admin/lanas; re-correr el import no pisa lo que ella edite.
function mmAguja(specs) {
  const m = /aguja\s+(m[aá]s de\s+)?(\d+(?:[.,]\d+)?)/i.exec(specs || '')
  return m ? Number(m[2].replace(',', '.')) + (m[1] ? 1 : 0) : null
}
const USOS = {
  algodon: { fino: 'tops, sets de playa y prendas caladas', medio: 'tops, cardigans livianos y bolsos', grueso: 'bolsos y cardigans de entretiempo', otro: 'tops, sets y prendas de verano' },
  lana: { fino: 'cardigans y buzos livianos de invierno', medio: 'buzos y cardigans de invierno', grueso: 'buzos, bufandas y gorros bien abrigados', otro: 'prendas de abrigo' },
  mezcla: { fino: 'prendas livianas de todos los días', medio: 'buzos y cardigans de todos los días', grueso: 'buzos y bufandas abrigados', otro: 'prendas de todos los días' },
  acrilico: { fino: 'prendas livianas de colores, fáciles de lavar', medio: 'buzos y cardigans de colores, fáciles de lavar', grueso: 'buzos y bufandas abrigados', otro: 'prendas de colores, fáciles de lavar' },
  fantasia: { otro: 'tops de salir, detalles y bordes con efecto' },
  trapillo: { otro: 'bolsos, canastos y accesorios firmes' },
  otra: { fino: 'prendas livianas', medio: 'tops y cardigans', grueso: 'buzos y bufandas', otro: 'prendas especiales' },
}
export function descripcion(l) {
  const t = slug(`${l.nombre} ${(l.tags || []).join(' ')} ${l.comp || ''}`).replace(/-/g, ' ')
  // Sin aguja publicada: XXL/chunky se sabe por su categoría o su nombre.
  const mm = mmAguja(l.specs) ?? (/gigante|xxl|chunky/.test(t) ? 9 : null)
  const g = mm == null ? null : mm <= 3.25 ? 'fino' : mm <= 5.25 ? 'medio' : 'grueso'
  const grosorTxt = mm == null ? '' : mm <= 3.25 ? ' fino' : mm <= 5.25 ? ' de grosor medio' : mm <= 8 ? ' grueso' : ' muy grueso'
  const temporada = /invierno|otono/.test(t) ? 'el invierno' : /verano|primavera/.test(t) ? 'el verano' : null
  // Sin composición publicada: la fibra que dice su categoría en la lanería.
  const compCat = /lana merino/.test(t) ? 'lana merino' : /corriedale/.test(t) ? 'lana corriedale' : /alpaca/.test(t) ? 'alpaca'
    : /\bvellon\b/.test(t) ? 'vellón de lana' : ''
  const comp = (l.comp || compCat).trim().toLowerCase().replace(/acrilico/g, 'acrílico').replace(/algodon/g, 'algodón').replace(/poliester/g, 'poliéster')
  const s1 = (grosorTxt || comp)
    ? `Es un hilado${grosorTxt}${comp ? ` de ${comp}` : ''}${temporada ? `, pensado para ${temporada}` : ''}.`
    : temporada ? `Pensado para ${temporada}.` : ''
  const r = []
  if (/anti ?pilling/.test(t)) r.push('no hace pelotitas')
  if (/mercerizad/.test(t)) r.push('tiene brillo suave y colores intensos')
  else if (/lurex|brilho|brillante|glitter|silver|lentejuela|\bperla\b|boreal|stella|acrilux|cotton lux/.test(t)) r.push('tiene brillo')
  if (/boucle|chenille|velvet|gusanito|caracolito|puff|amour/.test(t)) r.push('tiene textura esponjosa')
  if (/\bbebe\b|\bbaby\b/.test(t)) r.push('es muy suave (la lanería la recomienda para bebé)')
  // Por el NOMBRE y no por la etiqueta: Balitex marca "Multicolor" líneas que
  // también tienen colores lisos (Sole).
  if (/matizad|batik|print|estampad|degrad|stripe|arcoiris|tortita|cake|acuarela|multicolor/.test(slug(l.nombre).replace(/-/g, ' '))) r.push('cambia de color sola a lo largo del hilo')
  if (/bambu|bamboo/.test(t)) r.push('tiene la frescura y la caída del bambú')
  else if (/seda|viscosa/.test(t)) r.push('tiene la caída de la viscosa')
  if (/gigante|xxl|chunky/.test(t) && !(mm > 8)) r.push('da prendas con mucho cuerpo')
  if (/oeko/.test(t)) r.push('tiene certificación Oeko-Tex (sin sustancias nocivas)')
  const s2 = r.length ? ` ${(r.length > 1 ? `${r.slice(0, -1).join(', ')} y ${r.at(-1)}` : r[0]).replace(/^./, (c) => c.toUpperCase())}.` : ''
  const usos = USOS[l.fibra] || USOS.otra
  const s3 = ` Ideal para ${usos[g] || usos.otro}.`
  return (s1 + s2 + s3).replace(/\s+/g, ' ').trim()
}

// ── SQL ─────────────────────────────────────────────────────────────
const q = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`)

function sql(lanas) {
  const filas = lanas.map((l, i) => `(${[
    q(l.key), q(l.nombre), q(l.marca), q(l.tienda), q(l.url), q(l.fibra), q(l.unidad), l.precio ?? 'NULL',
    'now()', q(l.image_url), `${q(JSON.stringify(l.colors))}::jsonb`, q(l.specs), q(l.about), 1000 + i * 10,
  ].join(', ')})`)
  return `-- ============================================================
-- Dahila Crochet — lanas de Balitex y Lanería Simpson (lanas-pilares-2026-12.sql)
-- GENERADO por scripts/lanas-pilares.mjs el ${new Date().toISOString().slice(0, 10)}. No editar a mano:
-- volver a correr \`npm run lanas\` y este SQL.
-- Requiere database/lanas-2026-12.sql. Idempotente: re-correrlo actualiza
-- precio, colores, fotos y ficha técnica, pero NO toca nombre, fibra,
-- explicación, orden ni si está visible (lo que Anush edita en /admin/lanas).
-- ${lanas.length} lanas, ${lanas.reduce((n, l) => n + l.colors.length, 0)} colores.
-- ============================================================

INSERT INTO yarns (source_key, name, brand, store_name, source_url, fiber, unit_label, price_uyu, price_checked_at, image_url, colors, specs, about, sort_order)
VALUES
${filas.join(',\n')}
ON CONFLICT (source_key) DO UPDATE SET
  brand = EXCLUDED.brand,
  source_url = EXCLUDED.source_url,
  unit_label = EXCLUDED.unit_label,
  price_uyu = EXCLUDED.price_uyu,
  price_checked_at = EXCLUDED.price_checked_at,
  image_url = COALESCE(EXCLUDED.image_url, yarns.image_url),
  colors = EXCLUDED.colors,
  specs = EXCLUDED.specs,
  updated_at = now();

-- Verificación:
-- SELECT store_name, fiber, count(*) FROM yarns GROUP BY 1, 2 ORDER BY 1, 2;
`
}

// ── Principal ───────────────────────────────────────────────────────
console.log('Balitex…')
const b = await balitex()
console.log(`  ${b.length} lanas`)
console.log('Lanería Simpson…')
const s = await simpson()
console.log(`  ${s.length} lanas`)

// Dentro de cada tipo, primero las líneas con más colores: son las que la
// tienda mantiene y las que más se pueden elegir.
const lanas = [...b, ...s].sort((x, y) => x.fibra.localeCompare(y.fibra) || y.colores.length - x.colores.length || x.nombre.localeCompare(y.nombre, 'es'))
let n = 0
for (const l of lanas) {
  l.image_url = await foto(l.src, path.join(l.dir, `${l.slug}.webp`), { lado: 900, calidad: 80 })
  l.colors = []
  const vistos = new Set()
  await enTandas(l.colores, 3, async (c) => {
    let cs = slug(`${c.code ?? ''}-${c.name}`)
    while (vistos.has(cs)) cs += '-2'
    vistos.add(cs)
    const img = await foto(c.src, path.join(l.dir, l.slug, `${cs}.webp`), { lado: 320, calidad: 76, cuadrada: true })
    l.colors.push({ name: c.name, code: c.code, image_url: img })
  })
  // Mismo orden que la tienda (Promise.all puede terminar desordenado).
  l.colors.sort((a, z) => l.colores.findIndex((c) => c.name === a.name) - l.colores.findIndex((c) => c.name === z.name))
  if (!l.image_url && l.colors[0]?.image_url) l.image_url = l.colors[0].image_url
  if (++n % 10 === 0) console.log(`  fotos: ${n}/${lanas.length}`)
}

for (const l of lanas) l.about = descripcion(l)
fs.writeFileSync(OUT_SQL, sql(lanas))
// El mismo catálogo como JSON de respaldo (src/content/lanas-pilares.json).
const { sqlAJson } = await import('./lanas-json.mjs')
sqlAJson()
// Erratas y fotos de color repetidas (scripts/lanas-limpieza.mjs).
const { limpiar } = await import('./lanas-limpieza.mjs')
const limpio = limpiar()
console.log(`  limpieza: ${limpio.sinFoto} fotos de color repetidas sacadas`)
const resumen = {}
for (const l of lanas) resumen[`${l.tienda} · ${l.fibra}`] = (resumen[`${l.tienda} · ${l.fibra}`] ?? 0) + 1
console.table(resumen)
console.log(`Listo: ${lanas.length} lanas, ${lanas.reduce((k, l) => k + l.colors.length, 0)} colores → ${path.relative(ROOT, OUT_SQL)}`)
