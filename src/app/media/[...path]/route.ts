import { unstable_cache } from 'next/cache'
import { SUPABASE_URL } from '@/lib/env'
import { EXT_FOTO, EXT_VIDEO } from '@/lib/media'

// Las fotos de la tienda, servidas desde dahila.uy/media/<ruta del storage>.
//
// Por qué existe: ver "Fotos servidas desde el propio sitio" en lib/media.ts.
// Esta ruta solo atiende lo que NO está en public/media (los archivos de ahí
// los entrega el CDN sin pasar por acá): una foto recién subida desde el
// admin. La baja de Supabase y la devuelve con caché "durable" de Netlify
// —compartido entre todos sus nodos—, así que Supabase la entrega una vez por
// deploy y no una vez por visitante. El siguiente build la copia a
// public/media (scripts/fotos.mjs) y ya no vuelve a pasar por acá.
//
// El optimizador (/_next/image → Image CDN de Netlify) acepta esta ruta como
// origen: verificado en producción el 13/11/2026 con /_next/image?url=/og.

const UN_ANIO = 31536000
const SEGMENTO = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const TIPO_POR_EXT: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif',
}

function fallo(status: number, segundosEnCdn: number): Response {
  return new Response(null, {
    status,
    headers: {
      // El navegador no lo guarda; el CDN sí, un rato corto, para que una
      // caída de Supabase no convierta cada foto en una invocación de función.
      'Cache-Control': 'no-store',
      'Netlify-CDN-Cache-Control': `public, max-age=${segundosEnCdn}`,
    },
  })
}

// ── Videos (25/12/2026) ──────────────────────────────────────
// El reproductor los pide de a partes (Range), y el iPhone ni arranca si el
// servidor no sabe contestar así. Se entregan de a 1 MB, y cada parte se baja
// UNA vez de Supabase y queda en el caché del sitio: sin eso, cinco videos por
// visita agotaban la cuota gratis en unos cientos de visitas. En el deploy
// siguiente el archivo ya está en public/media (scripts/fotos.mjs) y no pasa
// más por acá.
const PARTE = 1024 * 1024
const parteDeVideo = unstable_cache(
  async (ruta: string, n: number): Promise<{ b64: string; total: number }> => {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/public/media/${ruta}`, {
      headers: { Range: `bytes=${n * PARTE}-${(n + 1) * PARTE - 1}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    })
    const total = Number(/\/(\d+)$/.exec(res.headers.get('content-range') ?? '')?.[1])
    // Se tira para que un error no quede guardado un año.
    if (res.status !== 206 || !total || !/^video\//.test(res.headers.get('content-type') ?? '')) throw new Error(`video ${res.status}`)
    return { b64: Buffer.from(await res.arrayBuffer()).toString('base64'), total }
  },
  ['media-video'],
  { revalidate: UN_ANIO },
)

async function video(req: Request, ruta: string): Promise<Response> {
  const rango = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '')
  try {
    let desde = rango?.[1] ? Number(rango[1]) : 0
    // "bytes=-500": los últimos 500. Hace falta saber el largo antes.
    if (rango && !rango[1] && rango[2]) desde = Math.max(0, (await parteDeVideo(ruta, 0)).total - Number(rango[2]))
    const n = Math.floor(desde / PARTE)
    const { b64, total } = await parteDeVideo(ruta, n)
    const headers = new Headers({
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': `public, max-age=${UN_ANIO}, immutable`,
      // El CDN no guarda partes sueltas: podría darle a uno el pedazo de otro.
      'Netlify-CDN-Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    if (rango) {
      const hasta = Math.min(rango[1] && rango[2] ? Number(rango[2]) : total - 1, (n + 1) * PARTE - 1, total - 1)
      if (desde > hasta) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}`, 'Cache-Control': 'no-store' } })
      headers.set('Content-Range', `bytes ${desde}-${hasta}/${total}`)
      headers.set('Content-Length', String(hasta - desde + 1))
      return new Response(new Uint8Array(Buffer.from(b64, 'base64').subarray(desde - n * PARTE, hasta - n * PARTE + 1)), { status: 206, headers })
    }
    // Entero (lo pide el build para copiarlo): las partes, una atrás de otra.
    let i = 0
    headers.set('Content-Length', String(total))
    return new Response(new ReadableStream<Uint8Array>({
      async pull(c) {
        if (i * PARTE >= total) return c.close()
        c.enqueue(new Uint8Array(Buffer.from((await parteDeVideo(ruta, i++)).b64, 'base64')))
      },
    }), { status: 200, headers })
  } catch {
    return fallo(404, 60)
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  const archivo = path?.[path.length - 1] ?? ''
  if (!path?.length || path.length > 6 || !path.every((s) => SEGMENTO.test(s)) || !(EXT_FOTO.test(archivo) || EXT_VIDEO.test(archivo))) {
    return fallo(404, 300)
  }
  if (EXT_VIDEO.test(archivo)) return video(req, path.join('/'))

  let origen: Response
  try {
    origen = await fetch(`${SUPABASE_URL}/storage/v1/object/public/media/${path.join('/')}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    return fallo(502, 60)
  }
  // 400 es lo que responde el storage cuando el objeto no existe.
  if (origen.status === 404 || origen.status === 400) return fallo(404, 300)
  if (!origen.ok || !origen.body) return fallo(502, 60)

  // Solo imágenes: un archivo con extensión de foto pero otro contenido no se
  // sirve desde nuestro dominio.
  const tipo = (origen.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  const ext = archivo.split('.').pop()!.toLowerCase()
  const contentType =
    tipo.startsWith('image/') && tipo !== 'image/svg+xml'
      ? tipo
      : tipo === '' || tipo === 'application/octet-stream'
        ? TIPO_POR_EXT[ext]
        : undefined
  if (!contentType) return fallo(404, 300)

  const headers = new Headers({
    'Content-Type': contentType,
    // Inmutable por construcción: cada subida lleva un sufijo aleatorio y
    // upsert:false (lib/media.ts), así que una ruta nunca cambia de contenido.
    'Cache-Control': `public, max-age=${UN_ANIO}, immutable`,
    'Netlify-CDN-Cache-Control': `public, max-age=${UN_ANIO}, immutable, durable`,
    'X-Content-Type-Options': 'nosniff',
  })
  const largo = origen.headers.get('content-length')
  if (largo && !origen.headers.get('content-encoding')) headers.set('Content-Length', largo)
  return new Response(origen.body, { status: 200, headers })
}
