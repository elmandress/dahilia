// TEMPORAL: solo para probar con la IA real en la vista previa. Se borra antes de pasar a la tienda.
import { NextRequest, NextResponse } from 'next/server'
import { getCatalog } from '@/lib/catalog'
import { getYarns } from '@/lib/lanas'
import { tiendaPara } from '@/lib/asistente/tienda'
import { contestar, type Mensaje } from '@/lib/asistente/cerebro'
import { anotarGasto, hayTope, modeloDelSitio } from '@/lib/asistente/modelos'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const clave = process.env.ANTHROPIC_API_KEY, q = req.nextUrl.searchParams
  if (!clave || !(req.headers.get('host') ?? '').startsWith('deploy-preview-') || hayTope()) return NextResponse.json({ ok: false }, { status: 404 })
  let charlas: string[][] = []
  try { charlas = (JSON.parse(q.get('c') ?? '[]') as unknown[]).slice(0, 12).map((c) => (Array.isArray(c) ? c : [c]).slice(0, 6).map((t) => String(t).slice(0, 500))) } catch { return NextResponse.json({ ok: false }, { status: 400 }) }
  const ruta = q.get('ruta') ?? '', media = q.get('foto') ?? ''
  const E = tiendaPara(await getCatalog(), await getYarns())
  let foto: string | undefined
  if (/^\/media\/[\w/.-]+\.jpe?g$/.test(media)) foto = Buffer.from(await (await fetch(new URL(media, req.nextUrl.origin))).arrayBuffer()).toString('base64')
  let total = 0
  const salida = await Promise.all(charlas.map(async (suyos) => {
    const M: Mensaje[] = [], vueltas: unknown[] = []
    for (const t of suyos) {
      const pasos: string[] = [], antes = Date.now()
      M.push({ de: 'ella', t })
      const r = await contestar(E, M, { clave, modelo: modeloDelSitio(), esfuerzo: q.get('e') === 'm' ? 'medium' : 'low', gasto: (d) => { total += d; anotarGasto(d) }, traza: (m) => pasos.push(m) }, { ruta, foto })
      M.push({ de: 'ia', t: r.respuesta, p: r.prendas })
      vueltas.push([t, r.respuesta, r.prendas.join(' '), r.lanas.map((l) => l.id).join(' '), r.derivar ? 'ANUSH' : '', r.encargo?.texto?.join(' | ') ?? '', pasos.join(' // '), `${Date.now() - antes}ms`, r.visto ?? ''].filter(Boolean))
    }
    return vueltas
  }))
  return new NextResponse(salida.map((v) => v.map((x) => (x as string[]).join('\n   ')).join('\n')).join('\n----\n') + `\nUSD ${total.toFixed(5)}`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } })
}
