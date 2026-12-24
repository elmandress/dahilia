import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { getCatalog } from '@/lib/catalog'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { getYarns } from '@/lib/lanas'
import { unstable_cache } from 'next/cache'
import { tiendaPara } from '@/lib/asistente/tienda'
import { datosGlobo } from '@/lib/asistente/nucleo.mjs'
import { contestar, type Mensaje } from '@/lib/asistente/cerebro'
import { anotarGasto, chatPrendido, hayTope, modeloDelSitio } from '@/lib/asistente/modelos'

// Las lanas cambian poco y son muchas: una lectura por hora alcanza.
const lanas = unstable_cache(() => getYarns(), ['asistente-lanas'], { revalidate: 3600 })

// GET /api/asistente?ruta=/encargo: qué muestra el personaje en esa página. No usa la IA ni gasta.
export async function GET(req: NextRequest) {
  const ruta = req.nextUrl.searchParams.get('ruta') ?? '', catalogo = await getCatalog()
  if (!chatPrendido(catalogo.settings)) return NextResponse.json({ ok: false }, { status: 404 })
  const globo = /^\/[\w/-]{0,120}$/.test(ruta) && catalogo.source !== 'snapshot' ? datosGlobo(tiendaPara(catalogo, await lanas()), ruta) : null
  return NextResponse.json({ ok: true, globo }, { headers: { 'cache-control': 'public, max-age=300, s-maxage=600' } })
}

// POST /api/asistente { charla: [{ de: 'ella' | 'ia', t }] }
// Los interruptores están en lib/asistente/modelos.ts.

export async function POST(req: NextRequest) {
  const clave = process.env.ANTHROPIC_API_KEY
  if (!clave || !chatPrendido()) return NextResponse.json({ ok: false }, { status: 404 })

  // Solo desde la propia web: otra página no puede usar el chat ni gastar la clave.
  if (req.headers.get('sec-fetch-site') === 'cross-site') return NextResponse.json({ ok: false }, { status: 403 })

  const ip = getClientIp(await headers())
  // Los baldes viven en la memoria de cada instancia: frenan el abuso casual.
  // El tope de verdad es el límite de gasto mensual de la cuenta de Claude.
  if (!checkRateLimit(`asistente:${ip}`, { windowMs: 60 * 60_000, max: 30 }) || !checkRateLimit('asistente:todos', { windowMs: 60 * 60_000, max: Number(process.env.ASISTENTE_POR_HORA) || 120 })) {
    return NextResponse.json({ ok: false, error: 'Por ahora no puedo contestar más. Escribile a Anush por WhatsApp.' }, { status: 429 })
  }

  if (hayTope()) return NextResponse.json({ ok: false, error: 'Por hoy no puedo contestar más. Escribile a Anush por WhatsApp.' }, { status: 429 })

  const cuerpo = await req.json().catch(() => null)
  const charla: Mensaje[] = (Array.isArray(cuerpo?.charla) ? cuerpo.charla : [])
    .slice(-12)
    .filter((m: unknown): m is Mensaje => !!m && typeof (m as Mensaje).t === 'string' && ['ella', 'ia'].includes((m as Mensaje).de))
    .map((m: Mensaje) => ({ de: m.de, t: m.t.slice(0, m.de === 'ella' ? 500 : 800), p: Array.isArray(m.p) ? m.p.filter((x) => typeof x === 'string').slice(0, 3) : [] }))
  if (charla.at(-1)?.de !== 'ella' || !charla.at(-1)?.t.trim()) return NextResponse.json({ ok: false, error: 'Escribí tu consulta.' }, { status: 400 })

  // Con la base caída la web muestra el respaldo, que puede tener precios viejos: ahí no contesta.
  const catalogo = await getCatalog()
  if (!chatPrendido(catalogo.settings)) return NextResponse.json({ ok: false, error: 'Ahora no estoy contestando. Escribile a Anush por WhatsApp.' }, { status: 404 })
  if (catalogo.source === 'snapshot') return NextResponse.json({ ok: false, error: 'Ahora no puedo ver los precios al día. Escribile a Anush por WhatsApp.' }, { status: 503 })

  // La foto llega achicada por el navegador. Se le pasa a la IA en este pedido y no se guarda en ningún lado.
  const foto = typeof cuerpo?.foto === 'string' ? cuerpo.foto : ''
  if (foto && (foto.length > 900_000 || !/^\/9j\/[A-Za-z0-9+/]+=*$/.test(foto))) return NextResponse.json({ ok: false, error: 'Esa foto no la pude abrir. Probá con otra.' }, { status: 400 })

  const r = await contestar(tiendaPara(catalogo, await lanas()), charla, { clave, modelo: modeloDelSitio(), gasto: anotarGasto }, { ruta: typeof cuerpo?.ruta === 'string' && /^\/[\w/-]{0,120}$/.test(cuerpo.ruta) ? cuerpo.ruta : '', foto: foto || undefined })
  return NextResponse.json({ ok: true, ...r }, { headers: { 'cache-control': 'no-store' } })
}
