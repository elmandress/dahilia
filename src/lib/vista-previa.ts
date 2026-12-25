// Vista previa de Netlify (una por pull request): usa la base de verdad para
// mostrar el catálogo, así que no puede guardar nada. next.config.ts prende la
// marca cuando el build no es el de producción.
// Se corta en dos lugares: acá, todo lo que va a Supabase (también desde el
// navegador, como el panel), y en proxy.ts, los envíos a las rutas del sitio
// (pedidos, encargos, lista, mails, avisos a Meta y a Google).
export const VISTA_PREVIA = process.env.NEXT_PUBLIC_VISTA_PREVIA === '1'
export const AVISO_VISTA_PREVIA = 'Esto es una vista previa: acá no se guarda ni se manda nada.'

/** Lo único que se deja pasar además de leer: entrar y salir del panel, y las consultas que se hacen por POST. */
const PASA = /\/auth\/v1\/(token|logout)\b|\/rest\/v1\/rpc\/(is_admin|get_order_status|get_coupon_public)\b/

export const puedePasar = (metodo: string, url: string) => ['GET', 'HEAD', 'OPTIONS'].includes(metodo.toUpperCase()) || PASA.test(url)

/** El fetch que usan los clientes de Supabase. En la tienda publicada es el de siempre. */
export const fetchBase: typeof fetch = (entra, opciones) => {
  const url = typeof entra === 'string' ? entra : entra instanceof URL ? entra.href : entra.url
  const metodo = opciones?.method ?? (entra instanceof Request ? entra.method : 'GET')
  if (VISTA_PREVIA && !puedePasar(metodo, url)) return Promise.resolve(Response.json({ code: 'vista_previa', message: AVISO_VISTA_PREVIA, error: AVISO_VISTA_PREVIA }, { status: 403 }))
  return fetch(entra, opciones)
}
