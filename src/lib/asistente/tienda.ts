import type { Catalog } from '@/lib/catalog'
import { resolveDiscountPercent, sortSizes, isUnicoLabel, isReadyToShip } from '@/lib/types'
import { parseMoneyUYU } from '@/lib/parse-money'
import { fotoLocal, slugify } from '@/lib/media'
import { envioPorDepto } from '@/lib/envio'
import { FIBER_INFO, esFavorita, grosorDe, puntajeLana, temporadaDe, type Yarn } from '@/lib/lanas'
import { getAllArticles } from '@/content/blog'
import { ENCARGO_FAQ } from '@/app/encargo/faq'
import { COLORES_SIN_LANA } from './encargos.mjs'
import { leerPares } from './ensenar.mjs'
import { LANA_DESTACADA_KEY, destacadaDe } from '@/lib/lana-destacada'
import vistas from './vistas.json'
import vistasDeFotos from './fotos.json'

// Lo que la web ya contesta: las preguntas de las notas del blog y las de la
// portada. Sale de los mismos archivos que lee la web, así nunca dice otra cosa.
const pelado = (t: string) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '')
const NOTAS = getAllArticles().flatMap((a) => a.body.flatMap((b) => (b.type === 'faq' ? b.items.map((i) => ({ q: pelado(i.q), a: pelado(i.a), n: a.slug })) : [])))
const ENCARGOS = ENCARGO_FAQ.map((x) => ({ q: pelado(x.q), a: pelado(x.a), n: '' }))
const POR_FOTO = vistasDeFotos as Record<string, Record<string, string>>

/** Las lanas de /lanas, cortas, con cuánto le va cada una a cada uso (el mismo orden que usa el armador de encargos). */
export function lanasPara(yarns: Yarn[]) {
  const usados = new Set<string>()
  return {
    fibras: Object.values(FIBER_INFO).filter((f) => f.label !== 'Más opciones').map((f) => `${f.label}: ${f.corto} Va para: ${f.ideal}`),
    lanas: yarns.map((y) => {
      const base = slugify(y.name) || 'lana'; let c = base
      for (let i = 2; usados.has(c); i++) c = `${base}-${i}`
      usados.add(c)
      const g = grosorDe(y.specs)
      return {
        c, id: y.id, n: y.name, f: y.fiber, fl: y.fiber === 'otra' ? 'fibra sin detallar' : FIBER_INFO[y.fiber].label, g: g?.label ?? '', t: temporadaDe(y.specs) ?? '',
        u: (y.about ?? g?.para ?? '').slice(0, 150), fav: esFavorita(y), i: y.image_url ?? '', k: y.colors.map((k) => ({ n: k.name, i: k.image_url ?? '' })), o: y.otrosColores ?? [],
        p: { nada: puntajeLana(y), verano: puntajeLana(y, 'verano'), abrigo: puntajeLana(y, 'abrigo'), bolso: puntajeLana(y, 'bolso') },
      }
    }),
  }
}

// El catálogo de la web, en la forma que usa el asistente. Se arma en cada
// pedido desde getCatalog(): si Anush cambia un precio en el panel, el
// asistente lo sabe con la misma caché que la tienda. Acá NO entran los costos
// ni las horas de product_costs: lo que no está, no se puede filtrar.
export function tiendaPara(c: Pick<Catalog, 'products' | 'categories' | 'discounts' | 'settings'>, yarns: Yarn[] = []) {
  const s = c.settings, destacada = destacadaDe(s[LANA_DESTACADA_KEY], yarns)
  // El envío por departamento, leído con la misma función que la ficha y el carrito. Sin tabla, el costo lo dice Anush.
  const tabla = envioPorDepto(s), envios: Record<string, number> | null = tabla.length ? Object.fromEntries(tabla.map((x) => [x.depto, x.costo])) : null
  const prods = c.products
    .filter((p) => p.status !== 'draft' && (p.base_price_uyu || p.sizes?.some((t) => t.available && t.price_uyu)))
    .map((p) => {
      const talles = sortSizes(p.sizes).filter((t) => t.available && !isUnicoLabel(t.size))
      const unico = (p.sizes ?? []).find((t) => t.available && isUnicoLabel(t.size))
      return {
        s: p.slug,
        n: p.name.trim().replace(/’/g, "'"),
        p: unico?.price_uyu || p.base_price_uyu || Math.min(...talles.map((t) => t.price_uyu || Infinity)),
        c: p.category?.slug ?? 'accesorios',
        m: p.material ?? '',
        // En stock es lo que dice isReadyToShip(). Un encargo nunca queda en 0 semanas.
        pl: isReadyToShip(p) ? [0, 0] : [Math.max(1, p.lead_time_weeks_min || 0), Math.max(1, p.lead_time_weeks_min || 0, p.lead_time_weeks_max || 0)],
        agotada: p.status === 'soldout',
        oculta: false,
        medida: !!p.is_custom_only,
        t: talles.map((t) => ({ n: t.size, p: t.price_uyu || null })),
        d: p.description ?? '',
        // Qué se ve en la foto, para contestar por color: la lista hecha a mano o,
        // en una prenda nueva, el texto alternativo de su foto principal.
        v: (vistas as Record<string, string>)[p.slug] ?? (p.media?.find((m) => m.is_primary)?.alt ?? '').slice(0, 120),
        desc: resolveDiscountPercent(p, c.discounts),
        // Las fotos de la ficha, en su orden. La IA nunca ve ni escribe una dirección: elige el programa.
        fotos: [...(p.media ?? [])].filter((m) => m.type === 'image').sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position).map((m, i) => {
          const u = fotoLocal(m.url), v = POR_FOTO[p.slug]?.[u.replace('/media/', '')]
          return { u, v: v ?? (i === 0 ? (vistas as Record<string, string>)[p.slug] ?? m.alt ?? '' : m.alt ?? '') }
        }),
        et: '',
        f: '',
      }
    })
  return {
    ...lanasPara(yarns),
    /** La lana que Anush eligió mostrar en /admin/lanas. */
    destacada: destacada && { id: destacada.lana.id, frase: destacada.frase },
    prods,
    orden: prods.map((p) => p.s),
    nuevo: [] as string[],
    cats: c.categories.map((x) => [x.slug, x.name]),
    textos: { queue_note_text: (s.queue_note_text ?? '').trim() },
    mostrar: { queue_note_enabled: s.queue_note_enabled !== 'false' && !!(s.queue_note_text ?? '').trim() },
    saber: [...[1, 2, 3, 4, 5].map((i) => ({ q: s[`faq_${i}_q`] ?? '', a: s[`faq_${i}_a`] ?? '', n: '' })).filter((x) => x.q && x.a), ...ENCARGOS, ...NOTAS].filter((x) => !envios || !/env[ií]o/i.test(x.q)),
    /** Lo que Anush le enseñó en Configuración. Qué se usa y qué no lo decide noSeUsa(), el mismo control que ve ella. */
    ensenado: leerPares(s.asistente_saber),
    envios,
    /** La web nueva: en A medida se elige la lana, el tejido y hasta tres colores, y se puede guardar. */
    medidaNueva: true,
    /** Los colores que la página deja marcar sin haber elegido lana. */
    hebras: COLORES_SIN_LANA,
    barra: 'negro',
    envio_gratis: parseMoneyUYU(s.free_shipping_threshold ?? '') ?? 0,
    numeros: { tarifa: 0, margen: 0, empaque: 0, comision: 0 },
  }
}
