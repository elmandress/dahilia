// Qué promete una ficha fuera del sitio: el <title>, la descripción, la tarjeta
// que viaja por WhatsApp e Instagram y la descripción de Pinterest (SEO-03,
// 04/11/2026). Las 7 piezas en stock del drop decían "tejido a mano, a tu
// medida" en el title y "en tus colores" en la descripción, y la tarjeta OG
// decía fijo "A tu talle y en tus colores" en las 41 fichas, bolsos incluidos.
// Mientras tanto la ficha decía "En stock: sale sin la espera de los
// encargos": quien llegaba de Google o de un link compartido esperaba elegir
// colores de una pieza que ya está tejida.
//
// Una sola fuente, pura (la usa también ProductDetailsClient, en el navegador).
// El estado de stock va solo en la descripción, que se renueva con el ISR: el
// title lo guarda Google durante semanas y WhatsApp guarda la vista previa por
// URL, y son piezas de pocas unidades.
import type { Discount, Product } from './types'
import {
  dropVisibility, getEffectivePrice, getFinalPrice, getListingSize, hasPriceRange,
  isReadyToShip, isTalleUnico, variantLabel,
} from './types'
import { localTermFor } from './vocabulario'

/** ¿Se elige talle de verdad? Hay filas, no es solo "Único" y son talles, no
 *  modelos (las Pulseras Terra no se hacen "a tu talle"). */
function tieneTallesReales(p: Pick<Product, 'sizes'>): boolean {
  return !isTalleUnico(p.sizes) && variantLabel(p.sizes) === 'Talle'
}

/** Se teje cuando la encargan (no está en stock): es la única que se puede
 *  hacer en otros colores o a medida. */
function aPedido(p: Product): boolean {
  return !isReadyToShip(p)
}

/**
 * El remate del title ("Spring cardigan — saco tejido a mano, a tu medida") y
 * la línea de valor de la descripción.
 *   - En stock, o sin talles reales: "tejido a mano en Uruguay". "En Uruguay"
 *     es el modificador con el que se puede rankear (ver las categorías en
 *     tienda/[slug]/page.tsx).
 *   - A pedido y con talles reales: "tejido a mano, a tu medida".
 * La palabra uruguaya va solo si el nombre no la trae (lib/vocabulario.ts).
 */
export function promesaFicha(p: Product): { titulo: string; linea: string } {
  const local = localTermFor(p)
  const termino = local ? `${local} ` : ''
  if (!aPedido(p)) {
    return {
      titulo: `${termino}tejido a mano en Uruguay`,
      linea: 'Tejido a mano en Montevideo. En stock: sale sin espera. Envío a todo Uruguay.',
    }
  }
  if (tieneTallesReales(p)) {
    return {
      titulo: `${termino}tejido a mano, a tu medida`,
      linea: 'Tejido a mano en Montevideo, en tu talle y en tus colores. Envío a todo Uruguay.',
    }
  }
  return {
    titulo: `${termino}tejido a mano en Uruguay`,
    linea: 'Tejido a mano en Montevideo, en tus colores. Envío a todo Uruguay.',
  }
}

/** El pie de la tarjeta OG. Sin el estado de stock: la imagen queda guardada
 *  en las vistas previas mucho después de que la pieza se venda. */
export function textoTarjetaOG(p: Product): string {
  if (!aPedido(p)) return 'Tejido a mano en Uruguay'
  return tieneTallesReales(p)
    ? 'Tejido a mano en Uruguay · A tu talle y en tus colores'
    : 'Tejido a mano en Uruguay · En tus colores'
}

export interface DatosTarjetaOG {
  nombre: string
  /** Precio final del talle disponible más barato (con descuentos de lote). */
  final: number
  /** Precio de lista del mismo talle: se muestra tachado si es mayor. */
  lista: number
  /** El precio cambia según el talle: va "desde". */
  desde: boolean
  pie: string
}

/**
 * Qué muestra la tarjeta OG de una ficha, o null para la tarjeta genérica de
 * la marca (SEO-13). null sin prenda, con la prenda en un drop que todavía no
 * se lanzó (colección en borrador o "Próximamente": la RLS esconde la
 * colección y el join llega vacío) o en borrador: la ruta /og no puede
 * mostrar nombre, precio ni foto a quien adivine el slug por un adelanto de
 * Instagram. Las "Solo con link" (acceso de la lista VIP) se muestran: ese
 * link se comparte a propósito. Exige el join `collection`.
 */
export function datosTarjetaOG(p: Product | null | undefined, discounts: Discount[] = []): DatosTarjetaOG | null {
  if (!p) return null
  if (dropVisibility(p) === 'hidden') return null
  if (p.status !== 'active' && p.status !== 'soldout') return null
  // El mismo precio "desde" que la tarjeta de la tienda, con los descuentos
  // de lote: antes la tarjeta de WhatsApp mostraba el precio lleno si había
  // una regla por categoría.
  const talle = getListingSize(p)
  return {
    nombre: p.name,
    final: getFinalPrice(p, talle, discounts),
    lista: getEffectivePrice(p, talle),
    desde: hasPriceRange(p),
    pie: textoTarjetaOG(p),
  }
}

/**
 * Títulos a mano para fichas que ya rankean y casi no reciben clics (Search
 * Console, Uruguay, 28 días al 10/12/2026). La fórmula general ("Nombre —
 * tejido a mano en Uruguay") no trae la palabra con la que se las busca:
 *   - "chockers"/"choker": pos. 3,1, 55 impresiones, 2 clics;
 *   - "tote bag playa"/"bolso playa": pos. 5–8, ~72 impresiones;
 *   - "poncho de playa": la nota rankea, la ficha no tenía la palabra;
 *   - "bandana(s) uruguay": pos. 6–11, ~50/mes, 0 clics.
 * Medir el 10/01/2027 contra esos números.
 */
export const TITULOS_FICHA: Record<string, string> = {
  chockers: 'Chockers — choker de crochet tejido a mano en Uruguay',
  'tote-bag-de-playa': 'Tote bag de playa — bolso de playa tejido a crochet',
  'poncho-ete': 'Poncho Été — poncho de playa tejido a mano',
  bandana: 'Bandana tejida a crochet en Uruguay',
  // 26/12/2026, mismo criterio. En la tote y los chockers el cambio coincidió
  // con más clics (1 y 1 en noviembre; 15 y 10 después). El título automático
  // además decía "Mini BUFANDAS — tejido a mano". Medir a las cuatro semanas.
  'mini-bufandas': 'Mini bufanda tejida a crochet en algodón',
  'bufanda-sophie': 'Bufanda finita tejida a crochet en Uruguay',
  'beach-set': 'Conjunto de playa tejido a crochet en algodón',
  'manguitas-tramonto': 'Manguitas tejidas a crochet en algodón',
  calentadores: 'Calentadores de piernas tejidos a crochet',
  // 27/12/2026, búsquedas de Uruguay de tres meses (hasta el 25/12). Son fichas
  // que ya aparecen cerca de la primera página y no reciben clics porque el
  // título no trae la palabra buscada. Medir desde el 22/01/2027:
  //   - chaleco: "chaleco crochet mujer" 15 veces, puesto 10; 70 en total, 0 clics;
  //   - spring-cardigan: "saco tejido", 30 veces, puesto 4,5, 0 clics;
  //   - poncho: "poncho tejido" 5,5, "ponchos para mujer tejidos" 7;
  //   - cinturones: "cinturon tejido" 1,7; mini tote: "mini tote bag" 2,5.
  // Los sets quedan como están: decir "conjunto de crochet" en cada uno le
  // competiría a /tienda/sets, que ya está cuarta (pasó con los buzos).
  chaleco: 'Chaleco de crochet para mujer, tejido a mano',
  'chaleco-grannys': 'Chaleco granny de crochet en algodón',
  'bolso-a-cuadros': 'Bolso tejido a crochet a cuadros',
  'spring-cardigan': 'Saco tejido a crochet con flores (Spring cardigan)',
  poncho: 'Poncho tejido a mano para mujer en Uruguay',
  'mini-tote-bag': 'Mini tote bag tejida a crochet en algodón',
  'cinturon-nudo-dia': 'Cinturón tejido a crochet, color crudo',
  'cinturon-nudo-noche': 'Cinturón tejido a crochet en dos colores',
  'pulseras-terra': 'Pulseras tejidas a crochet, lisas o con caracolas',
  'donut-bag': 'Bolso redondo de crochet en trapillo (Donut bag)',
}

/**
 * Título visible (H1) y descripción para Google de cada categoría (26/12/2026).
 *   - El H1 decía "Sweaters de crochet tejido a mano": sin la palabra "buzo",
 *     que es como se busca acá, y el Sweater net es de dos agujas.
 *   - La descripción terminaba en "Se teje en tu talle y tus colores" también
 *     en Accesorios (bolsos, chockers) y decía que los buzos son "en lana y
 *     mezclas con lana": uno solo lleva lana.
 * El precio "Desde UYU…" lo sigue poniendo la página adelante.
 */
export const CATEGORIA_SEO: Record<string, { h1: string; descripcion: string }> = {
  tops: {
    h1: 'Tops de crochet y de hilo',
    descripcion: 'Tops de crochet y de hilo para el verano, casi todos en algodón. Elegís talle y color, y se tejen a mano en Montevideo. Envío a todo Uruguay.',
  },
  sweaters: {
    h1: 'Sweaters y buzos tejidos a mano',
    descripcion: 'Buzos tejidos a mano en Montevideo: con lana, en lana acrílica o en algodón. Elegís talle y color antes de que se empiece. Envío a todo Uruguay.',
  },
  cardigans: {
    h1: 'Cardigans y sacos tejidos a crochet',
    descripcion: 'Sacos y cardigans tejidos a crochet en algodón o acrílico antipilling. Elegís talle y color, y se tejen en Montevideo. Envío a todo Uruguay.',
  },
  sets: {
    h1: 'Sets y conjuntos de crochet',
    descripcion: 'Conjuntos de crochet para la playa, para salir o para el frío, con las piezas pensadas juntas. Se tejen a mano en Montevideo. Envío a todo Uruguay.',
  },
  accesorios: {
    h1: 'Bolsos y accesorios tejidos a crochet',
    descripcion: 'Bolsos de playa, chokers, bandanas, cinturones y bufandas tejidos a mano en Montevideo. No dependen del talle. Envío a todo Uruguay.',
  },
}
