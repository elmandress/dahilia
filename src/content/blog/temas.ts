// Los temas de /blog, como los busca quien entra (25/12/2026): qué me pongo,
// cómo elijo, cómo la cuido. `cluster` sigue igual: arma los enlaces entre notas
// y no se toca. "Comprar crochet" juntaba 29 de las 44 y no decía nada.
import type { Article } from './types'

export type Tema = 'usar' | 'elegir' | 'a-medida' | 'regalar' | 'cuidar'
export const TEMAS: { id: Tema; nombre: string; bajada: string }[] = [
  { id: 'usar', nombre: 'Cómo combinar', bajada: 'Con qué va cada prenda y en qué momento.' },
  { id: 'elegir', nombre: 'Cómo elegir', bajada: 'Talle, lana, precio y qué mirar antes de comprar.' },
  { id: 'a-medida', nombre: 'A medida', bajada: 'Cómo se encarga una prenda para tu cuerpo y tus colores.' },
  { id: 'cuidar', nombre: 'Cuidado', bajada: 'Lavar, secar, guardar y arreglar.' },
  { id: 'regalar', nombre: 'Regalos', bajada: 'Ideas para regalar algo tejido y acertar.' },
]

const DE_USO = new Set([
  'salida-de-playa-tejida-cual-elegir', 'poncho-de-crochet-verano-playa-y-ciudad', 'manguitas-tejidas-como-combinarlas',
  'accesorios-tejidos-para-la-playa', 'bandana-tejida-como-usarla', 'cinturon-tejido-a-crochet-como-usarlo',
  'que-ponerse-debajo-de-un-top-de-crochet', 'chaleco-tejido-como-combinarlo', 'cardigan-de-crochet-como-elegirlo',
  'choker-de-crochet-como-usarlo', 'entretiempo-uruguay-prendas-tejidas', 'looks-tejidos-fiestas-fin-de-ano',
  'como-usar-un-poncho-tejido-en-otono', 'calentadores-de-piernas-como-usarlos',
])
const DE_CUIDADO = new Set(['cuanto-dura-una-prenda-tejida-a-mano'])

export function temaDe({ slug, cluster }: Pick<Article, 'slug' | 'cluster'>): Tema {
  if (DE_USO.has(slug)) return 'usar'
  if (cluster === 'cuidados' || DE_CUIDADO.has(slug)) return 'cuidar'
  if (cluster === 'regalos') return 'regalar'
  return cluster === 'a-medida' ? 'a-medida' : 'elegir'
}
export const nombreDeTema = (a: Pick<Article, 'slug' | 'cluster'>) => TEMAS.find((t) => t.id === temaDe(a))!.nombre
