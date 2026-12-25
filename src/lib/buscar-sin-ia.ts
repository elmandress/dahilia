// Si la IA no contesta (se terminó el tope del día, se cayó o no hay señal), el
// asistente igual sirve: busca esas palabras con el buscador de la tienda.
import type { FotoElegida } from '@/lib/asistente/cerebro'

const DE_MAS = new Set('para algo como quiero busco tenes tienen una uno unas unos que con sin del las los por mas muy sea este esta esto hola necesito prenda prendas tejido tejida crochet hay cual cuales mi'.split(' '))
type Hallada = { slug: string; name: string; photo: string; price: number; from?: boolean; soldout?: boolean }

export async function buscarSinIA(t: string): Promise<FotoElegida[]> {
  const n = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const palabras = n.split(/[^a-z0-9]+/).filter((p) => p.length > 2 && !DE_MAS.has(p))
  const idea = /regal|ya tejid|stock|enseguida/.test(n) ? 'en stock' : /fresc|verano|calor|playa/.test(n) ? 'top' : /abrig|invierno|frio/.test(n) ? 'sweater' : ''
  for (const q of [palabras.join(' '), ...palabras, idea].filter((x) => x.length > 1).slice(0, 6)) {
    const j = await fetch(`/api/search?q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => null) as { results?: Hallada[] } | null
    const hay = (j?.results ?? []).filter((x) => !x.soldout && x.photo)
    if (hay.length) return hay.slice(0, 3).map((x) => ({ s: x.slug, nombre: x.name, foto: x.photo, precio: `${x.from ? 'Desde ' : ''}$ ${x.price.toLocaleString('es-UY')}`, plazo: '' }) as FotoElegida)
  }
  return []
}
