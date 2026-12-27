// TypeScript types for Dahila Crochet database

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
  created_at: string;
}

export interface Color {
  id: string;
  name: string;
  hex: string;
  sort_order: number;
  /** Foto de cerca del ovillo real (fotos-clientas-y-lanas-2026-10.sql). */
  image_url?: string | null;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category_id: string | null;
  badge: string | null;
  status: 'active' | 'soldout' | 'draft';
  base_price_uyu: number | null;
  sort_order: number;
  lead_time_weeks_min: number;
  lead_time_weeks_max: number;
  material: string | null;
  care_instructions: string | null;
  is_custom_only: boolean;
  discount_percent: number;   // 0-90, per-product discount
  discount_active: boolean;
  collection_id: string | null;
  /** Horas de tejido que se muestran en la ficha. NULL = no se muestran.
   *  Requiere database/horas-de-tejido-2026-10.sql (opcional hasta entonces). */
  knit_hours?: number | string | null;
  /** Ovillos que lleva en el talle más chico y la lana con la que se cotiza
   *  el precio de lista (database/lanas-2026-12.sql). Con los dos, el armador
   *  de /encargo calcula cuánto suma otra lana. */
  yarn_units?: number | string | null;
  yarn_base_id?: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  category?: Category;
  media?: ProductMedia[];
  sizes?: ProductSize[];
  colors?: Color[];
  collection?: Collection;
  /** Nombre de la colección, para el buscador: el catálogo descarta el join
   *  `collection` (peso) y deja solo esto. */
  collection_name?: string;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  published: boolean;
  // Estados de drop. Requieren database/drops-2026-07.sql; opcionales para que
  // nada rompa si la columna todavía no existe (undefined = false).
  //   coming_soon: portada visible en /colecciones como "Próximamente", sin link.
  //   unlisted: página activa pero fuera de listados/sitemap ("solo con link",
  //   el acceso anticipado de la lista VIP).
  coming_soon?: boolean;
  unlisted?: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Qué tan visible es un producto según el estado de su colección (el drop).
 * Así Anush puede dejar las prendas del drop ACTIVAS de antemano sin que nadie
 * las vea: antes había que tenerlas en borrador y, al ponerlas activas,
 * aparecían para todo el mundo y no solo para la lista VIP.
 *   'public' → sin colección, o colección publicada: en todos lados.
 *   'link'   → colección "Solo con link": la colección y las fichas abren, pero
 *              no aparecen en /tienda, home, buscador, sitemap ni feeds.
 *   'hidden' → colección en borrador o "Próximamente": no existe.
 * Exige el join `collection:collections(*)`. Si el producto tiene colección y el
 * join vino vacío es porque la RLS no deja leerla (borrador) → 'hidden'.
 */
export function dropVisibility(p: {
  collection_id?: string | null;
  collection?: Pick<Collection, 'published' | 'unlisted'> | null;
}): 'public' | 'link' | 'hidden' {
  if (!p.collection_id) return 'public';
  if (!p.collection?.published) return 'hidden';
  return p.collection.unlisted ? 'link' : 'public';
}

export interface Discount {
  id: string;
  label: string;
  scope: 'all' | 'category';
  category_id: string | null;
  percent: number;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export interface ProductMedia {
  id: string;
  product_id: string;
  url: string;
  type: 'image' | 'video';
  alt: string | null;
  position: number;
  is_primary: boolean;
  created_at: string;
}

export interface ProductSize {
  id: string;
  product_id: string;
  size: string;
  price_uyu: number | null;
  available: boolean;
  sort_order: number;
  // Optional precise count. NULL = the owner only tracks the boolean `available`
  // (the common case). When set to a small number we can show "Quedan N".
  stock_qty?: number | null;
}

export interface ProductColor {
  product_id: string;
  color_id: string;
  color?: Color;
}

export interface CustomOrder {
  id: string;
  customer_name: string;
  customer_email: string;
  whatsapp: string | null;
  garment_type: string;
  size: string | null;
  measurements: { busto?: string; cintura?: string; largo?: string } | null;
  color_preference: string | null;
  message: string | null;
  status: 'new' | 'replied' | 'in_progress' | 'done' | 'cancelled';
  admin_notes: string | null;
  tracking_code: string | null;
  created_at: string;
  updated_at: string;
  // Soft-delete / papelera. Requires schema-archive-orders.sql. Undefined when the
  // column doesn't exist yet → treated as "not archived" so nothing breaks.
  archived_at?: string | null;
  // Canal de origen. Requires schema-encargos-attribution.sql. Undefined when
  // the columns don't exist yet — se maneja igual que archived_at.
  utm_source?: string | null;
  referrer_host?: string | null;
  /** Fotos de referencia en el bucket privado "encargos" (encargos-fotos-2026-12.sql). */
  reference_photos?: string[] | null;
}

// Cupón (vista completa del admin). Requires schema-cupones.sql.
// El público nunca lee esta tabla: valida por RPC (ver src/lib/coupons.ts).
export interface Coupon {
  id: string;
  code: string;
  label: string | null;
  kind: 'percent' | 'fixed' | 'free_shipping';
  value: number | null;           // % (1-90) o monto UYU; null para envío gratis
  min_subtotal_uyu: number | null;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  max_uses_per_customer: number | null;
  product_ids: string[];
  category_ids: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

// Postulación de tejedora (página pública /tejedoras). Requires schema-tejedoras.sql.
export interface WeaverApplication {
  id: string;
  name: string;
  location: string | null;
  whatsapp: string | null;
  email: string | null;
  experience: string | null;      // '<1' | '1-3' | '3-5' | '5+' años
  skills: string | null;          // qué sabe tejer, lista separada por comas
  availability: string | null;    // horas semanales
  has_materials: boolean | null; // null: no se le preguntó (desde el 27/12/2026)
  portfolio: string | null;       // links a trabajos
  message: string | null;
  status: 'new' | 'contacted' | 'sample' | 'approved' | 'rejected';
  admin_notes: string | null;
  // Resultado de la muestra pagada (pruebas-tejedoras-2026-10.sql; opcionales
  // hasta correrlo).
  sample_product_id?: string | null;
  sample_hours?: number | string | null;
  sample_quality?: number | null;
  sample_rate_uyu?: number | null;
  created_at: string;
  updated_at: string;
}

// Suscriptora de la lista VIP (drops/lanzamientos). Requires schema-suscriptores.sql.
export interface Subscriber {
  id: string;
  email: string;
  name: string | null;
  source: 'footer' | 'encargo' | 'drop' | 'manual' | 'popup' | 'vip' | 'home' | 'gracias';
  created_at: string;
  unsubscribed_at: string | null;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  size: string;
  qty: number;
  added_at: string;
  // Joined
  product?: Product;
}

export interface SiteSetting {
  key: string;
  value: string;
  updated_at: string;
}

// Helper: get the LIST price for a product + size (before any discount).
export function getEffectivePrice(product: Product, sizeLabel?: string): number {
  if (sizeLabel && product.sizes) {
    const sizeObj = product.sizes.find(s => s.size === sizeLabel);
    if (sizeObj?.price_uyu) return sizeObj.price_uyu;
  }
  return product.base_price_uyu || 0;
}

// Resolve the discount percentage that applies to a product, taking the best
// (highest) between the per-product discount and any active batch rule passed in.
export function resolveDiscountPercent(product: Product, batch?: Discount[]): number {
  let pct = product.discount_active ? (product.discount_percent || 0) : 0;
  if (batch && batch.length > 0) {
    const now = Date.now();
    for (const d of batch) {
      if (!d.active) continue;
      if (d.starts_at && new Date(d.starts_at).getTime() > now) continue;
      if (d.ends_at && new Date(d.ends_at).getTime() < now) continue;
      const applies =
        d.scope === 'all' ||
        (d.scope === 'category' && d.category_id && d.category_id === product.category_id);
      if (applies) pct = Math.max(pct, d.percent || 0);
    }
  }
  return Math.min(90, Math.max(0, pct));
}

/**
 * Cuándo termina el descuento que se está aplicando, o null. Solo cuenta si el
 * que gana es uno de la tabla `discounts` y tiene `ends_at`: el descuento propio
 * de la prenda no tiene fecha de fin, así que no se muestra ninguna.
 */
export function resolveDiscountEndsAt(product: Product, batch?: Discount[]): string | null {
  const own = product.discount_active ? (product.discount_percent || 0) : 0;
  if (!batch || batch.length === 0) return null;
  const now = Date.now();
  let best: Discount | null = null;
  for (const d of batch) {
    if (!d.active) continue;
    if (d.starts_at && new Date(d.starts_at).getTime() > now) continue;
    if (d.ends_at && new Date(d.ends_at).getTime() < now) continue;
    const applies =
      d.scope === 'all' ||
      (d.scope === 'category' && d.category_id && d.category_id === product.category_id);
    if (!applies || !(d.percent > 0)) continue;
    if (!best || d.percent > best.percent) best = d;
  }
  if (!best || best.percent <= own) return null;
  return best.ends_at ?? null;
}

// Final price a customer pays: list price minus the resolved discount.
export function getFinalPrice(product: Product, sizeLabel?: string, batch?: Discount[]): number {
  const list = getEffectivePrice(product, sizeLabel);
  const pct = resolveDiscountPercent(product, batch);
  if (pct <= 0) return list;
  return Math.round((list * (100 - pct)) / 100);
}

// ── Precio "de listado" y orden de talles ────────────────────────────
// Auditoría 12/09/2026: la tarjeta y la ficha tomaban el precio del PRIMER
// talle que devolvía la base (sin ordenar), mientras /ig, el buscador, el
// orden por precio y el JSON-LD usaban base_price_uyu. El Granny's cardigan
// salía 3.300 en /ig y 3.800 en la tienda. Todo lo que muestra UN precio por
// producto usa ahora el mismo: el del talle disponible más barato, con
// "desde" cuando el precio cambia según el talle.

/** Talles en el orden que eligió la dueña (sort_order); sin orden, al final. */
export function sortSizes<T extends { sort_order?: number | null }>(sizes: T[] | null | undefined): T[] {
  return [...(sizes ?? [])].sort(
    (a, b) => (a.sort_order ?? Number.MAX_SAFE_INTEGER) - (b.sort_order ?? Number.MAX_SAFE_INTEGER)
  );
}

/** "Único" / "Talle único": el rótulo que se pone cuando no hay talle que elegir. */
export function isUnicoLabel(size: string | null | undefined): boolean {
  return /^(talle\s+)?[uú]nico$/i.test((size ?? '').trim());
}

/** Pieza sin talle que elegir: sin filas de talle, o una sola que dice "Único". */
export function isTalleUnico(sizes: { size: string }[] | null | undefined): boolean {
  const list = sizes ?? [];
  return list.length === 0 || (list.length === 1 && isUnicoLabel(list[0].size));
}

// Un talle con letras: XXXS a XXXL, y la forma con número (2XL, 3XS).
const LETRA_TALLE = '(?:[2-5]X[SL]|X{0,3}S|M|X{0,3}L)';
// Combinados con barra o guion: XS/S, M/L, S-M, XS - S.
const TALLE_LETRAS = new RegExp(`^${LETRA_TALLE}(?:\\s*[/-]\\s*${LETRA_TALLE})*$`, 'i');
const TALLE_NUMERO = /^\d{1,2}(?:\s*[/-]\s*\d{1,2})*$/;

/**
 * ¿El rótulo de la variante es un talle? "Único", XXXS a XXXL (también 2XL),
 * combinaciones con barra o guion (XS/S, M/L, S-M) o números de 1 o 2 cifras
 * (36, 2, 36-38). Pulseras Terra tiene "Lisas", "Con lurex" y "Con caracolas":
 * eso no es un talle, y la ficha le ponía "Talle" y una guía de talles
 * (VIS-M4, 04/11/2026). Un talle que no se reconoce pasa toda la prenda a
 * "Modelo" (sin guía de talles ni "a tu medida"), así que la regla es amplia.
 */
export function isSizeLike(label: string | null | undefined): boolean {
  const s = (label ?? '').trim();
  return isUnicoLabel(s) || TALLE_LETRAS.test(s) || TALLE_NUMERO.test(s);
}

/**
 * Cómo se llaman las variantes de una pieza: "Talle" si todas son talles (o
 * no hay filas) y "Modelo" si alguna no lo es. Cambia solo el rótulo: el valor
 * de la variante (lo que se guarda en el carrito y va al feed) sigue igual.
 */
export function variantLabel(sizes: { size: string }[] | null | undefined): 'Talle' | 'Modelo' {
  return (sizes ?? []).every((s) => isSizeLike(s.size)) ? 'Talle' : 'Modelo';
}

/** El talle disponible más barato (define el precio "desde"). Sin talles disponibles → undefined. */
export function getListingSize(product: Product): string | undefined {
  let best: string | undefined;
  let bestPrice = Infinity;
  for (const s of sortSizes(product.sizes)) {
    if (s.available === false) continue;
    const price = getEffectivePrice(product, s.size);
    if (price < bestPrice) {
      best = s.size;
      bestPrice = price;
    }
  }
  return best;
}

/** Precio final que se muestra por producto en listados, JSON-LD y buscador. */
export function getListingPrice(product: Product, batch?: Discount[]): number {
  return getFinalPrice(product, getListingSize(product), batch);
}

/** ¿El precio cambia según el talle (entre los disponibles)? → se antepone "desde". */
export function hasPriceRange(product: Product): boolean {
  const prices = new Set(
    (product.sizes ?? []).filter((s) => s.available !== false).map((s) => getEffectivePrice(product, s.size))
  );
  return prices.size > 1;
}

/** "UYU 2.560" o "desde UYU 2.560", para textos y listas. */
export function formatListingPrice(product: Product, batch?: Discount[]): string {
  const price = formatPrice(getListingPrice(product, batch));
  return hasPriceRange(product) ? `desde ${price}` : price;
}

/** Cuánto tarda una pieza, en una frase: lo mismo en la ficha y en la vista
 *  rápida. Pieza ya tejida → "en stock" (la cola es de los encargos y no la
 *  alcanza); si no, el aviso de cola manda sobre la fecha estimada (prometer
 *  "lista en 3 semanas" con cola sería mentir). null si no hay nada cierto
 *  que decir. */
export function leadTimeMessage(product: Product, queueNote: string): { text: string; ready: boolean } | null {
  if (product.status === 'soldout') return null;
  if (isReadyToShip(product)) return { text: 'Ya tejida: sale sin espera.', ready: true };
  const note = queueNote.trim();
  if (note) return { text: note, ready: false };
  const estimate = readyDateEstimate(product.lead_time_weeks_min, product.lead_time_weeks_max);
  return estimate ? { text: `Se teje al encargar: si la pedís hoy, lista ${estimate}.`, ready: false } : null;
}

// Normalizacion de texto para busqueda: saca tildes y pasa a minusculas, asi
// "amelie" encuentra "Top AMELIE". Vive aca (y no duplicada) porque la usan
// DOS lugares que TIENEN que coincidir: el dropdown del header (/api/search)
// y la grilla de /tienda (matchesFilters). Cuando solo uno de los dos
// normalizaba, la sugerencia mostraba la pieza y al apretar Enter la grilla
// contestaba "No encontramos prendas con esos filtros".
// El rango de marcas combinantes va en escapes explicitos (U+0300-U+036F) y no
// como caracteres literales, para que no lo corrompa un guardado con otra
// codificacion.
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

// Helper: format price in UYU
export function formatPrice(price: number): string {
  return `UYU ${price.toLocaleString('es-UY')}`;
}

// Fecha estimada de una pieza tejida a pedido, a partir del plazo en semanas.
// Urgencia honesta: convierte el abstracto "2–6 semanas" en fechas concretas
// ("entre el 22 de julio y el 19 de agosto"). Devuelve null sin datos de plazo.
export function readyDateEstimate(minWeeks: number, maxWeeks: number): string | null {
  const fmt = (weeks: number) =>
    new Date(Date.now() + weeks * 7 * 86_400_000).toLocaleDateString('es-UY', {
      day: 'numeric',
      month: 'long',
    });
  // El editor de producto no impide cargar min > max (dos inputs sueltos, sin
  // validación cruzada). Sin ordenarlos, un 5/2 mal tipeado imprime "entre el
  // 26 de setiembre y el 5 de setiembre" — un rango al revés en la ficha.
  // Mismo criterio que el bloque de schema.org, que ya usa Math.min/Math.max.
  const lo = Math.min(minWeeks, maxWeeks);
  const hi = Math.max(minWeeks, maxWeeks);
  if (lo > 0 && hi > 0 && lo !== hi) {
    return `entre el ${fmt(lo)} y el ${fmt(hi)}`;
  }
  const weeks = hi || lo;
  if (weeks > 0) return `alrededor del ${fmt(weeks)}`;
  return null;
}

// Neutral placeholder for products without media. Beats reusing a real
// photo from another product as a fallback (which is misleading) and lives
// in /public so next/image can serve it normally.
export const PHOTO_PLACEHOLDER = '/placeholder-product.svg';

/**
 * Texto de cuidados estándar del catálogo. Es el que ya tienen 35 de los 37
 * productos activos; los otros dos se cargaron a mano y decían "agua tibia",
 * que contradice al resto (el salto de temperatura entre lavado y enjuague es
 * lo que apelmaza la fibra). Vive acá para que el alta de producto lo precargue
 * y el texto no se vuelva a desviar. Ver database/unificar-cuidados-2026-09.sql.
 */
export const DEFAULT_CARE_INSTRUCTIONS = [
  'Lavá a mano con agua fría y jabón neutro, sin frotar ni retorcer. Enjuagá con agua a la misma temperatura: el cambio brusco es lo que apelmaza la fibra.',
  'Para secar: apoyala en horizontal sobre una toalla, a la sombra. Nunca colgada — el peso del agua la estira. Nada de secarropas.',
  'Si la guardás mucho tiempo, sacala del placard cada tanto para que la fibra respire.',
].join('\n');

// Tiny cream-tone blur placeholder for next/image `placeholder="blur"`.
// A single solid colour keeps the data URL small (good for LCP) while
// avoiding the harsh empty→image pop. Cream = #FAF1DF.
// Ya codificado (es este SVG: un rectángulo de 4×5 color #FAF1DF). Antes se
// armaba con btoa/Buffer al cargar: la sola mención de `Buffer` en un archivo
// que usa el navegador le sumaba a TODAS las páginas un polyfill de Buffer de
// ~9 KB comprimidos (auditoría de velocidad, 13/09/2026).
export const BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjUiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjUiIGZpbGw9IiNGQUYxREYiLz48L3N2Zz4=';

// Helper: get primary photo URL
// Si más de una foto quedó marcada is_primary (dato inconsistente, visto en
// producción), `.find()` sin orden dependía del orden que devolviera
// Postgres — no garantizado sin un ORDER BY explícito. Ordenar por
// `position` primero hace el desempate determinístico: siempre gana la de
// menor posición, sin importar cómo llegue la fila de la base.
function getPrimaryMedia(product: Product): ProductMedia | undefined {
  const sorted = [...(product.media ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  return sorted.find(m => m.is_primary && m.type === 'image') ?? sorted.find(m => m.type === 'image');
}

export function getPrimaryPhoto(product: Product): string {
  if (!product.media || product.media.length === 0) {
    return PHOTO_PLACEHOLDER;
  }
  return getPrimaryMedia(product)?.url || product.media[0].url || PHOTO_PLACEHOLDER;
}

// Texto alternativo de las fotos de producto (12/09/2026): las 101 fotos
// cargadas no tienen descripción, y el nombre solo ("Spring cardigan") no le
// dice a Google Imágenes ni a un lector de pantalla qué es. "Pieza" sirve
// para cualquier categoría (prenda, bolso, accesorio) sin errores de género.
// Si Anush escribe una descripción en el admin, esa manda siempre.
/** "Tops" → "top", "Accesorios" → "accesorio": el tipo de prenda, en singular. */
export function productKindLabel(product: Product): string | undefined {
  // El poncho y los chalecos están cargados en otra categoría ("Tops"): sin
  // esto, la foto decía "Poncho: top de crochet".
  const propio = /^(poncho|chaleco)\b/i.exec(product.name.trim())?.[1]
  if (propio) return propio.toLowerCase()
  const name = product.category?.name?.trim().toLowerCase();
  if (!name) return undefined;
  return name.endsWith('s') ? name.slice(0, -1) : name;
}

// Texto alternativo de las fotos que no tienen uno propio cargado (al
// 16/09/2026, 101 de las fotos del catálogo). Es la única señal que controla
// el sitio para Google Imágenes, que ya trae más de 200 impresiones pero en
// posiciones 20 a 50: por eso nombra el tipo de prenda ("top de crochet"),
// que es como se busca, y no solo "pieza". Corto a propósito: también lo lee
// en voz alta un lector de pantalla.
export function productPhotoAlt(name: string, index = 0, kind?: string): string {
  const que = kind ? `${kind} de crochet tejido a mano en Uruguay` : 'pieza de crochet tejida a mano en Uruguay';
  const base = `${name}: ${que}`;
  return index > 0 ? `${base} (foto ${index + 1})` : base;
}

export function getPrimaryPhotoAlt(product: Product): string {
  return getPrimaryMedia(product)?.alt?.trim() || productPhotoAlt(product.name, 0, productKindLabel(product));
}

// "Disponible ahora": la pieza ya está tejida y lista, sin la espera habitual
// de a-medida. Reusa el campo lead_time_weeks_min que el catálogo ya tiene
// (no agrega ninguna columna nueva) — la dueña lo pone en 0 en el editor de
// producto cuando corresponde. Nunca se infiere solo: es una decisión suya.
export function isReadyToShip(product: Product): boolean {
  return product.status === 'active' && !product.is_custom_only && product.lead_time_weeks_min === 0;
}

// Honest scarcity for a handmade catalogue. Everything here is derived from data
// the owner already maintains (`available` per size, optional `stock_qty`) — we
// never invent urgency. Returns null when there's nothing truthful to say.
//   - `low`  → soft nudge worth showing on the card ("Pocas unidades").
//   - `level: 'last'` when there is exactly one way to buy it left.
export function getScarcity(product: Product): {
  level: 'last' | 'low';
  label: string;
  /** Short label for the compact card badge. */
  short: string;
} | null {
  if (product.status !== 'active' || product.is_custom_only) return null;
  const sizes = product.sizes ?? [];

  // If the owner tracks precise quantities, prefer them.
  const counted = sizes.filter((s) => typeof s.stock_qty === 'number');
  if (counted.length > 0) {
    const total = counted.reduce((n, s) => n + Math.max(0, s.stock_qty as number), 0);
    if (total <= 0) return null; // soldout handled elsewhere
    if (total === 1) return { level: 'last', label: 'Última disponible', short: 'Última' };
    if (total <= 3) return { level: 'low', label: `Quedan ${total}`, short: `Quedan ${total}` };
    return null;
  }

  // Boolean-only mode: scarcity = how many sizes are still available.
  const withSizes = sizes.length > 0;
  if (!withSizes) return null; // single-size piece with no size rows — no signal
  const avail = sizes.filter((s) => s.available);
  if (avail.length === 0) return null; // effectively sold out
  if (avail.length === 1 && sizes.length > 1) {
    return { level: 'last', label: `Última en talle ${avail[0].size}`, short: 'Último talle' };
  }
  return null;
}
