// Lo que se ve primero: qué prendas y qué fotos van en la portada, en las secciones y
// arriba de la tienda. Lo elige Anush en /admin/vidriera y se guarda en site_settings;
// lo que no eligió sale de lib/ajustes-base.ts. Vive acá y no en el componente porque
// se arma en el servidor, y de un archivo 'use client' no se puede llamar una función.
import { getPrimaryPhoto, isReadyToShip, type Category, type Product, type ProductMedia } from '@/lib/types'
import { AJUSTES_BASE } from '@/lib/ajustes-base'
import { leerTinte, type Tinte } from '@/lib/tinte'

export interface PiezaVidriera { product: Product; foto: string; tinte: Tinte }

export const DESTACADAS_KEY = 'destacadas', SECCIONES_KEY = 'secciones_fotos', PORTADA_KEY = 'portada_fotos', LANAS_ARRANQUE_KEY = 'lanas_arranque'
/** Las prendas que Anush eligió para una nota (/admin/blog). */
export const prendasDeNotaKey = (slug: string) => `blog_prendas:${slug}`

/** Las fotos de una prenda en el orden en que se numeran: la principal es la 1. */
export const fotosDe = (p: { media?: ProductMedia[] | null }) => (p.media ?? []).filter((m) => m.type === 'image')
  .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position)

export function resolverVidriera(raw: string | undefined, productos: Product[]): PiezaVidriera[] {
  return (raw ?? '').split(',').map((x) => x.trim()).filter(Boolean).flatMap((x) => {
    const [slug, n, color] = x.split(':')
    const product = productos.find((p) => p.slug === slug && p.status === 'active')
    const fotos = product ? fotosDe(product) : []
    const foto = fotos[Math.max(0, (Number(n) || 1) - 1)] ?? fotos[0]
    return product && foto ? [{ product, foto: foto.url, tinte: leerTinte(color) }] : []
  }).slice(0, 5)
}

/** Una prenda elegida y cuál de sus fotos (1 es la principal). */
export type Elegida = { slug: string; n: number }
/** "top-roma,sweater-net:2" → la lista, sin repetir. */
export function leerLista(raw: string | null | undefined): Elegida[] {
  const l = (raw ?? '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const [slug, n] = x.split(':'); return { slug, n: Math.max(1, Math.trunc(Number(n)) || 1) } })
  return l.filter((x, i) => l.findIndex((y) => y.slug === x.slug) === i)
}
export const escribirLista = (l: Elegida[], conFoto = false) => l.map((x) => (conFoto ? `${x.slug}:${x.n}` : x.slug)).join(',')
/** "ya=top-roma:1,tops=chaleco:3" → qué prenda y foto lleva cada sección. */
export const leerSecciones = (raw: string | null | undefined): Record<string, Elegida> => Object.fromEntries((raw ?? '').split(',').flatMap((x) => {
  const [seccion, prenda] = x.trim().split('='), [e] = leerLista(prenda)
  return seccion && e ? [[seccion, e]] : []
}))
export const escribirSecciones = (s: Record<string, Elegida>) => Object.entries(s).map(([k, x]) => `${k}=${x.slug}:${x.n}`).join(',')

/** ¿Lo eligió ella, o es lo que trae la web? */
export const loEligioAnush = (settings: Record<string, string>, clave: string) => Boolean(settings[clave]?.trim()) && settings[clave] !== AJUSTES_BASE[clave]

/** Lo de Vidriera que usa la tienda. Sin nada elegido queda vacío, y la tienda sigue
 *  como siempre: arriba las primeras de Productos y la primera foto de cada sección. */
export function vidrieraDeTienda(settings: Record<string, string>, productos: Product[]): { destacadas: string[]; fotosRubros: Record<string, { slug: string; foto: string }> } {
  const fotosRubros: Record<string, { slug: string; foto: string }> = {}
  if (loEligioAnush(settings, SECCIONES_KEY)) for (const [k, x] of Object.entries(leerSecciones(settings[SECCIONES_KEY]))) {
    const [pieza] = resolverVidriera(`${x.slug}:${x.n}`, productos)
    if (pieza) fotosRubros[k] = { slug: pieza.product.slug, foto: pieza.foto }
  }
  return { destacadas: loEligioAnush(settings, DESTACADAS_KEY) ? leerLista(settings[DESTACADAS_KEY]).map((x) => x.slug) : [], fotosRubros }
}

/** Cada sección con su foto, para el inicio y el menú: la que eligió Anush, la que trae
 *  la web o, si ninguna está a la venta, la de su primera prenda. */
export function seccionesConFoto(settings: Record<string, string>, categorias: Category[], activas: Product[]): { slug: string; nombre: string; foto: string; prenda: string; cuantas: number }[] {
  const elegidas = leerSecciones(settings[SECCIONES_KEY])
  const con = (slug: string, nombre: string, suyas: Product[]) => {
    const e = elegidas[slug], [pieza] = resolverVidriera(e && `${e.slug}:${e.n}`, activas), p = pieza?.product ?? suyas[0]
    return p && suyas.length > 0 ? [{ slug, nombre, foto: pieza?.foto ?? getPrimaryPhoto(p), prenda: p.slug, cuantas: suyas.length }] : []
  }
  return [...con('ya', 'Ya tejidas', activas.filter(isReadyToShip)), ...categorias.flatMap((c) => con(c.slug, c.name, activas.filter((p) => p.category_id === c.id)))]
}
