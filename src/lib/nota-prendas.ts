// Qué prendas muestra cada nota y dónde (27/12/2026). Mirado en Quince, Marks & Spencer
// y Jenni Kayne: botón arriba, al lado del título; prendas puestas después de cada idea
// y no todas juntas al final; ningún cartel que salte.
import type { Block } from '@/content/blog/types'

const FOTOS = new Set<Block['type']>(['image', 'prendas', 'precios', 'measuredHours', 'shopCta'])

/** Las direcciones de la tienda que nombra un pedazo de nota, en orden y sin repetir. */
export function nombradas(blocks: Block[]): string[] {
  const todo = JSON.stringify(blocks.map((b) => (b.type === 'prendas' ? { ...b, items: b.items.map((x) => ({ ...x, href: `/tienda/${x.slug}` })) } : b)))
  return [...new Set([...todo.matchAll(/\/tienda\/([a-z0-9-]+)/g)].map((m) => m[1]))]
}

/** Antes de qué bloques van las parejas de prendas: a lo sumo dos, después de la primera
 *  idea y más abajo, nunca pegadas a otra foto ni a un botón. `reservado`: el título
 *  (contando desde cero) donde ya va otra cosa. */
export function lugares(blocks: Block[], reservado = -1): number[] {
  const t = blocks.flatMap((b, i) => (b.type === 'h2' ? [i] : []))
  const conFoto = (desde: number, hasta: number) => blocks.slice(desde, hasta).some((b) => FOTOS.has(b.type))
  const van: number[] = []
  let ultimo = -9
  for (let i = 1; i < t.length - 1 && van.length < 2; i++) {
    if (i - ultimo < 2 || Math.abs(i - reservado) < 2 && reservado >= 0) continue
    if (conFoto(t[i - 1], t[i]) || conFoto(t[i], Math.min(t[i] + 3, t[i + 1]))) continue
    van.push(t[i]); ultimo = i
  }
  return van
}

/** La nota con sus parejas de prendas puestas. En cada lugar entran primero las que se
 *  acaban de nombrar y después las elegidas para la nota; ninguna sale dos veces.
 *  `deAnush`: las que ella eligió en el panel, que van antes que todas. */
export function conPrendas(blocks: Block[], elegidas: string[], seVenden: Set<string>, reservado = -1, deAnush: string[] = []): Block[] {
  const vistas = new Set(blocks.flatMap((b) => (b.type === 'prendas' ? b.items.map((x) => x.slug) : b.type === 'image' && b.href ? [b.href.replace('/tienda/', '')] : [])))
  const salida = [...blocks], puestos: [number, Block][] = []
  for (const donde of lugares(blocks, reservado)) {
    const dos = [...new Set([...deAnush, ...nombradas(blocks.slice(0, donde)).reverse(), ...elegidas])].filter((s) => seVenden.has(s) && !vistas.has(s)).slice(0, 2)
    if (dos.length < 2) break
    dos.forEach((s) => vistas.add(s))
    puestos.push([donde, { type: 'prendas', items: dos.map((slug) => ({ slug })) }])
  }
  for (const [donde, b] of puestos.reverse()) salida.splice(donde, 0, b)
  return salida
}

/** Las del final: las que la nota nombró, en ese orden, y si faltan, las elegidas para ella. */
export function delFinal(blocks: Block[], elegidas: string[], seVenden: Set<string>, deAnush: string[] = [], cuantas = 4): { slugs: string[]; todasDeLaNota: boolean } {
  const suyas = deAnush.filter((s) => seVenden.has(s)), habladas = [...new Set([...suyas, ...nombradas(blocks).filter((s) => seVenden.has(s))])]
  const slugs = [...new Set([...habladas, ...elegidas.filter((s) => seVenden.has(s))])].slice(0, cuantas)
  return { slugs, todasDeLaNota: slugs.length > 0 && slugs.every((s) => habladas.includes(s)) }
}
