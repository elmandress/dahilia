import type { Article, Cluster } from './types'

import { article as cuidarPrendas } from './articles/como-cuidar-prendas-de-crochet'
import { article as lavarCrochet } from './articles/como-lavar-crochet-a-mano'
import { article as guardarTejidas } from './articles/como-guardar-prendas-tejidas'
import { article as buzosTejidos } from './articles/buzos-tejidos-a-mano-como-elegir'
import { article as chokerCrochet } from './articles/choker-de-crochet-como-usarlo'
import { article as comprarUruguay } from './articles/comprar-crochet-en-uruguay'
import { article as cuantoCuesta } from './articles/cuanto-cuesta-una-prenda-tejida-a-mano'
import { article as crochetODosAgujas } from './articles/crochet-o-dos-agujas-diferencias'
import { article as regalosTejidos } from './articles/regalos-tejidos-a-mano'
import { article as encargoAMedida } from './articles/como-encargar-prenda-a-medida'
import { article as queTalle } from './articles/que-talle-de-prenda-tejida-me-queda'
import { article as cuantoDemora } from './articles/cuanto-demora-una-prenda-tejida-a-mano'
import { article as cardiganComoElegir } from './articles/cardigan-de-crochet-como-elegirlo'
import { article as lanaPica } from './articles/la-lana-pica-fibras-piel-sensible'
import { article as topsVerano } from './articles/tops-de-crochet-para-verano'
import { article as bolsosDuran } from './articles/bolsos-de-crochet-por-que-duran'
import { article as materiales } from './articles/materiales-de-una-prenda-tejida'
import { article as setVsSueltas } from './articles/set-tejido-vs-piezas-sueltas'
import { article as crochetAMaquina } from './articles/el-crochet-se-hace-a-maquina'
import { article as holgura } from './articles/holgura-prenda-tejida'
import { article as queDebajo } from './articles/que-ponerse-debajo-de-un-top-de-crochet'
import { article as primerosAuxilios } from './articles/primeros-auxilios-prenda-tejida'
import { article as entretiempo } from './articles/entretiempo-uruguay-prendas-tejidas'
import { article as amigoInvisible } from './articles/regalos-amigo-invisible-tejidos'
import { article as regalosNavidad } from './articles/regalos-de-navidad-tejidos-a-mano'
import { article as regaloAmiga } from './articles/regalos-para-una-amiga-tejidos'
import { article as accesoriosPlaya } from './articles/accesorios-tejidos-para-la-playa'
import { article as chalecoCombinar } from './articles/chaleco-tejido-como-combinarlo'
import { article as pelotitas } from './articles/pelotitas-en-prendas-tejidas'
import { article as regalarSinTalle } from './articles/regalar-ropa-sin-saber-el-talle'
import { article as regalosMamaAbuela } from './articles/regalos-tejidos-para-mama-y-abuela'
import { article as cuidarVerano } from './articles/cuidar-crochet-en-verano-playa-sol-cloro'
import { article as looksFiestas } from './articles/looks-tejidos-fiestas-fin-de-ano'
import { article as cuantoDura } from './articles/cuanto-dura-una-prenda-tejida-a-mano'
import { article as bandanaUsos } from './articles/bandana-tejida-como-usarla'
import { article as manguitasCombinar } from './articles/manguitas-tejidas-como-combinarlas'
import { article as ponchoVerano } from './articles/poncho-de-crochet-verano-playa-y-ciudad'
import { article as bolsosTrapillo } from './articles/bolsos-de-trapillo-como-elegir-y-cuidar'
import { article as vestidoAMedida } from './articles/vestido-de-crochet-a-medida'
import { article as tallesGrandes } from './articles/ropa-de-crochet-talles-grandes'
import { article as cinturonTejido } from './articles/cinturon-tejido-a-crochet-como-usarlo'
import { article as salidaDePlaya } from './articles/salida-de-playa-tejida-cual-elegir'
import { article as ponchoOtono } from './articles/como-usar-un-poncho-tejido-en-otono'
import { article as calentadoresUsos } from './articles/calentadores-de-piernas-como-usarlos'

/**
 * Registro de artículos. Agregar una nota = crear el archivo en `articles/` e
 * importarlo acá. Es a propósito el único paso manual: un import explícito le
 * da a TypeScript la posibilidad de validar el artículo entero en build, cosa
 * que una lectura dinámica del directorio no permite.
 *
 * El orden de este array es el orden por defecto del listado, así que el
 * criterio editorial (qué nota queremos arriba) se decide acá, no por fecha.
 */
const ARTICLES: Article[] = [
  // 26/12/2026: verano primero. En marzo, poner arriba poncho, calentadores y buzos.
  salidaDePlaya,
  // Temporada de regalos (oct-dic 2026).
  regalarSinTalle,
  regalosMamaAbuela,
  looksFiestas,
  regalosNavidad,
  comprarUruguay,
  // 13/12/2026: nichos con compra o encargo en Uruguay (vestido a medida,
  // talles grandes, cinturón tejido).
  vestidoAMedida,
  tallesGrandes,
  cinturonTejido,
  // Drop Sunset '26 (nov 2026): notas de producto de la colección.
  ponchoVerano,
  manguitasCombinar,
  bolsosTrapillo,
  crochetAMaquina,
  queTalle,
  holgura,
  cardiganComoElegir,
  chalecoCombinar,
  entretiempo,
  topsVerano,
  queDebajo,
  materiales,
  setVsSueltas,
  bolsosDuran,
  accesoriosPlaya,
  bandanaUsos,
  cuidarVerano,
  cuidarPrendas,
  primerosAuxilios,
  pelotitas,
  encargoAMedida,
  cuantoDemora,
  lanaPica,
  regalosTejidos,
  amigoInvisible,
  regaloAmiga,
  cuantoCuesta,
  cuantoDura,
  lavarCrochet,
  crochetODosAgujas,
  guardarTejidas,
  chokerCrochet,
  buzosTejidos,
  ponchoOtono,
  calentadoresUsos,
]

export function getAllArticles(): Article[] {
  return ARTICLES
}

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug)
}

/**
 * Notas para la franja "Notas del taller" de la home. La home es la página que
 * Google rastrea más seguido (Search Console, 13/09/2026): un enlace desde ahí
 * es la forma más rápida de que descubra una nota nueva. Se eligen a mano, por
 * criterio editorial y de temporada; si alguna deja de existir, se completa
 * con las más nuevas.
 */
// 14/09/2026: "regalos tejidos a mano" entra primera. Search Console avisó que
// sus impresiones subieron 232% (125 en 28 días, posición 6,8): el enlace
// desde la home le da más fuerza justo a la página que Google está probando.
// 12/10/2026: las dos notas nuevas de regalos (la home es lo que Google
// rastrea más seguido: así las descubre rápido) + Navidad.
// 04/11/2026 (VIS-06): sin Navidad en la home (decisión del 21/10; la de mamá
// y abuela también la nombraba). Entran las notas del drop de verano. Las
// sacadas siguen en /blog y en su grupo de notas.
const HOME_ARTICLE_SLUGS = [
  // 26/12/2026: pasó la temporada de regalos (regalar sin talle: 303
  // apariciones y 0 clics en 3 meses). Entran las que llevan a prendas de verano.
  'salida-de-playa-tejida-cual-elegir',
  'tops-de-crochet-para-verano',
  'poncho-de-crochet-verano-playa-y-ciudad',
]

export function getHomeArticles(limit = 3): Article[] {
  const picked = HOME_ARTICLE_SLUGS
    .map((slug) => getArticle(slug))
    .filter((a): a is Article => !!a)
  const newest = [...ARTICLES]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter((a) => !picked.includes(a))
  return [...picked, ...newest].slice(0, limit)
}

/** Artículos de un cluster, con el pilar primero. */
export function getClusterArticles(cluster: Cluster): Article[] {
  return ARTICLES
    .filter((a) => a.cluster === cluster)
    .sort((a, b) => (a.role === 'pillar' ? -1 : 0) - (b.role === 'pillar' ? -1 : 0))
}

/** Clusters que tienen al menos un artículo, en el orden en que aparecen. */
export function getUsedClusters(): Cluster[] {
  const seen: Cluster[] = []
  for (const a of ARTICLES) if (!seen.includes(a.cluster)) seen.push(a.cluster)
  return seen
}

/**
 * Notas para el pie de una categoría de la tienda (/tienda/cardigans…): las que
 * empujan hacia esa categoría, primero las que la nombran en el slug
 * ("cardigan-de-crochet-como-elegirlo" en cardigans). Las notas ya enlazaban a
 * su categoría, pero las categorías no enlazaban a ninguna nota, y una nota
 * nueva depende de esos enlaces para que Google la encuentre (Search Console,
 * 13/09/2026: las 3 notas que "no reconoce" son las de cardigans, tops y sets).
 */
export function getCategoryGuides(categorySlug: string, limit = 3): Article[] {
  const root = categorySlug.replace(/s$/, '')
  const score = (a: Article) => (a.slug.includes(root) ? 2 : 0) + (a.role === 'pillar' ? 1 : 0)
  return ARTICLES
    .filter((a) => a.relatedCategorySlug === categorySlug)
    .sort((a, b) => score(b) - score(a) || b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit)
}

/**
 * Notas que recomiendan alguna de estas prendas (su relatedProductSlugs), las
 * que tocan más prendas primero y, entre iguales, en el orden editorial. Para
 * el pie de una colección (SEO-06, 04/11/2026): las notas del drop enlazaban a
 * la colección, pero la colección no enlazaba a ninguna nota.
 */
export function getArticlesForProducts(slugs: string[], limit = 3): Article[] {
  const prendas = new Set(slugs)
  const toques = (a: Article) => (a.relatedProductSlugs ?? []).filter((s) => prendas.has(s)).length
  return ARTICLES
    .map((a) => ({ a, n: toques(a) }))
    .filter((x) => x.n > 0)
    .sort((x, y) => y.n - x.n)
    .slice(0, limit)
    .map((x) => x.a)
}

/**
 * Notas relacionadas para el pie de un artículo. Usa las declaradas a mano y,
 * si faltan, completa con las del mismo cluster: así una nota nueva nunca
 * queda sin salida hacia el resto del blog (que es donde se pierde el
 * enlazado interno cuando el contenido crece).
 */
export function getRelatedArticles(article: Article, limit = 3): Article[] {
  const explicit = (article.relatedArticleSlugs ?? [])
    .map((slug) => getArticle(slug))
    .filter((a): a is Article => !!a && a.slug !== article.slug)

  if (explicit.length >= limit) return explicit.slice(0, limit)

  const sameCluster = ARTICLES.filter(
    (a) => a.cluster === article.cluster && a.slug !== article.slug && !explicit.includes(a)
  )
  const rest = ARTICLES.filter(
    (a) => a.cluster !== article.cluster && a.slug !== article.slug && !explicit.includes(a)
  )
  return [...explicit, ...sameCluster, ...rest].slice(0, limit)
}
