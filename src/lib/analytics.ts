// Medición del sitio: una sola puerta (`track`) para Umami y Google Analytics 4.
//
// - Umami recibe los eventos con los nombres del embudo (add_to_cart,
//   order_sent, encargo_sent…), igual que siempre.
// - GA4 recibe, cuando corresponde, el evento RECOMENDADO por Google con sus
//   parámetros (view_item, add_to_cart, begin_checkout, generate_lead,
//   sign_up, search). Con esos nombres se llenan los informes de e-commerce y
//   se pueden marcar como "eventos clave": hasta el 14/09/2026, GA4 mostraba 0.
// - No se mide nada en /admin ni en un navegador que alguna vez entró al admin
//   (Anush, Mati): "Admin | Dahila Crochet" tenía 66 vistas en GA4.
import { trackMeta } from './meta-pixel'
import { VISTA_PREVIA } from './vista-previa'

const WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID
const SCRIPT_URL = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID

export const ANALYTICS_ENABLED = Boolean(WEBSITE_ID && SCRIPT_URL)
export const ANALYTICS_SCRIPT_URL = SCRIPT_URL
export const ANALYTICS_WEBSITE_ID = WEBSITE_ID
export const GA_MEASUREMENT_ID = GA_ID

declare global {
  interface Window {
    umami?: { track: (event: string, data?: Record<string, unknown>) => void }
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] }
  }
}

// ── Tráfico interno ────────────────────────────────────────────────────────

const INTERNAL_KEY = 'dahila_interno'

export function isInternalVisitor(): boolean {
  if (VISTA_PREVIA) return true
  try { return localStorage.getItem(INTERNAL_KEY) === '1' } catch { return false }
}

/**
 * Marca este navegador como interno: desde ahí no se cargan los scripts de
 * medición (ver use-analytics-allowed.ts). Además prende los "apagados"
 * oficiales de cada herramienta, que cortan en el acto aunque el script ya
 * esté cargado: `umami.disabled` (Umami) y `ga-disable-<ID>` (GA4).
 */
export function markInternalVisitor(): void {
  try {
    localStorage.setItem(INTERNAL_KEY, '1')
    localStorage.setItem('umami.disabled', '1')
  } catch { /* storage bloqueado: igual se corta abajo */ }
  if (GA_ID) (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true
}

// ── GA4 ────────────────────────────────────────────────────────────────────

/**
 * Deja gtag listo ya (el snippet oficial: dataLayer + js + config), aunque la
 * librería de 171 KB se cargue recién cuando la página terminó (lazyOnload).
 * Sin esto se perdía lo que se mide al abrir una página, como la vista de la
 * ficha: gtag todavía no existía. Cuando la librería llega, procesa la cola en
 * orden.
 */
export function ensureGtag(): boolean {
  if (typeof window === 'undefined' || !GA_ID || isInternalVisitor()) return false
  if (!window.gtag) {
    window.dataLayer = window.dataLayer || []
    // gtag.js lee el objeto `arguments`, no un array: así es el snippet oficial.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments)
    }
    window.gtag('js', new Date())
    window.gtag('config', GA_ID)
  }
  return true
}

/** Un producto en el formato de e-commerce de GA4. */
export type GaItem = {
  item_id: string
  item_name: string
  price: number
  quantity?: number
  item_variant?: string
  item_category?: string
}

/** Moneda, valor y productos: los parámetros de e-commerce de GA4. */
export function gaCommerce(items: GaItem[], value?: number) {
  return {
    currency: 'UYU',
    value: value ?? items.reduce((sum, i) => sum + i.price * (i.quantity ?? 1), 0),
    items,
  }
}

// ── Umami ──────────────────────────────────────────────────────────────────

// Umami llega después de hidratar: lo que se mide antes (la vista de la ficha
// al abrirla) espera en esta cola y sale cuando carga el script.
const umamiQueue: Array<[string, Record<string, unknown> | undefined]> = []

export function flushUmamiQueue(): void {
  if (typeof window === 'undefined' || !window.umami) return
  for (const [event, props] of umamiQueue.splice(0)) window.umami.track(event, props)
}

// ── Clarity ────────────────────────────────────────────────────────────────

// Las etapas del embudo del carrito, como eventos de Clarity (CRO-04,
// 04/11/2026): así se filtran las grabaciones de quien agregó, abrió el
// carrito, mandó el pedido o se quedó con "¿No se abrió WhatsApp?". Solo
// estas cuatro: el resto no se lee con el tráfico que hay.
// 13/12/2026: también el recorrido del encargo y de las lanas, y el motivo
// de freno, para poder filtrar las grabaciones de Clarity por lo que hizo
// (y lo que dijo que la frenaba) cada persona.
const CLARITY_EVENTS = new Set([
  'add_to_cart', 'view_cart', 'order_sent', 'checkout_fallback_shown',
  'encargo_paso', 'encargo_abandono', 'encargo_whatsapp', 'encargo_sent', 'encargo_freno', 'carrito_freno',
  'lanas_color_elegido', 'lanas_encargar', 'lanas_busqueda',
])

/**
 * Clarity carga con lazyOnload (ClarityScript.tsx): un evento de los primeros
 * segundos se perdía. Sin adelantar la carga, se deja el stub oficial (la
 * cola en `.q`) y el snippet, que hace `c[a]=c[a]||…`, lo conserva y procesa
 * la cola cuando llega el script.
 */
function clarityEvent(event: string): void {
  if (!CLARITY_ID || !CLARITY_EVENTS.has(event) || window.location.pathname.startsWith('/admin')) return
  if (!window.clarity) {
    // El snippet oficial guarda el objeto `arguments`: igual que gtag más arriba.
    const stub: NonNullable<Window['clarity']> = function clarity() {
      // eslint-disable-next-line prefer-rest-params
      ;(stub.q = stub.q || []).push(arguments)
    }
    window.clarity = stub
  }
  window.clarity('event', event)
}

/**
 * Etiqueta la sesión en Clarity ("freno" = "precio", "encargo_paso" = "lana"):
 * después se filtran las grabaciones por esa etiqueta para ver el porqué.
 */
export function etiquetar(clave: string, valor: string): void {
  if (typeof window === 'undefined' || !CLARITY_ID || isInternalVisitor() || window.location.pathname.startsWith('/admin')) return
  if (!window.clarity) {
    const stub: NonNullable<Window['clarity']> = function clarity() {
      // eslint-disable-next-line prefer-rest-params
      ;(stub.q = stub.q || []).push(arguments)
    }
    window.clarity = stub
  }
  window.clarity('set', clave, valor)
}

// ── La puerta única ────────────────────────────────────────────────────────

/**
 * Un evento del sitio. `ga` (opcional) es su versión para GA4: el nombre
 * recomendado por Google y sus parámetros, que se suman a los de Umami. Si no
 * se pasa, GA4 recibe el mismo evento que Umami.
 */
export function track(
  event: string,
  props?: Record<string, unknown>,
  ga?: { name?: string; params?: Record<string, unknown> },
): void {
  if (typeof window === 'undefined' || isInternalVisitor()) return
  if (ANALYTICS_ENABLED) {
    if (window.umami) window.umami.track(event, props)
    else if (umamiQueue.length < 50) umamiQueue.push([event, props])
  }
  if (ensureGtag()) window.gtag!('event', ga?.name ?? event, ga ? { ...props, ...ga.params } : props)
  if (allowsMeta()) trackMeta(ga?.name ?? event, ga ? { ...props, ...ga.params } : props)
  clarityEvent(event)
}

// El píxel no se carga en /admin (use-analytics-allowed.ts); un evento que se
// dispare ahí tampoco tiene que salir por la API de conversiones.
function allowsMeta(): boolean {
  return !window.location.pathname.startsWith('/admin')
}
