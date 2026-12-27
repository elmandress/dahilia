// Modelo de contenido del blog.
//
// POR QUÉ ARCHIVOS Y NO BASE DE DATOS: el blog no puede convertirse en una
// fuente nueva de egress (regla explícita del proyecto). Los artículos viven
// como módulos TypeScript, así que se compilan dentro del bundle del servidor y
// las páginas salen 100% estáticas: cero consultas a Supabase por visita. Lo
// único que el blog lee de la base son los productos que recomienda, y eso sale
// del catálogo YA cacheado (lib/catalog.ts), sin una sola query extra.
//
// POR QUÉ BLOQUES Y NO MARKDOWN/MDX: MDX exigiría dependencias nuevas (@next/mdx
// + plugins de remark) y deja el diseño librado a lo que escriba cada archivo.
// Con bloques tipados, el renderer aplica los tokens de Dahila una sola vez y
// TODOS los artículos salen consistentes; además el índice, el schema FAQPage y
// el tiempo de lectura se derivan solos del mismo dato, sin repetirlos a mano.
// El costo es un import por artículo — sostenible hasta cientos de notas.

/** Texto en línea. Admite `[texto](/url)` y `**negrita**` (ver RichText.tsx). */
export type Inline = string

export type Block =
  | { type: 'p'; text: Inline }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: Inline[] }
  | { type: 'ol'; items: Inline[] }
  /** Caja cream con un consejo o advertencia puntual. */
  | { type: 'callout'; title?: string; text: Inline }
  /** Cita/frase destacada en Fraunces itálica. */
  | { type: 'quote'; text: string }
  /** Pasos numerados (proceso, instructivo). */
  | { type: 'steps'; items: { title: string; text: Inline }[] }
  /** Aside chico, en gris — contexto o aclaración de fuente. */
  | { type: 'note'; text: Inline }
  /** Llamada a producto/categoría dentro del cuerpo del artículo. */
  | { type: 'shopCta'; title: string; text: Inline; href: string; label: string }
  /** Preguntas frecuentes. Alimenta también el JSON-LD FAQPage. */
  | { type: 'faq'; items: { q: string; a: Inline }[] }
  /** Foto dentro del texto (archivos de public/photos/blog). width/height son
   *  los reales del archivo: el espacio queda reservado y la foto no mueve el
   *  texto al cargar. Con href, la foto lleva a la ficha del producto. */
  | { type: 'image'; src: string; alt: string; width: number; height: number; caption?: Inline; href?: string }
  /** Horas de tejido (12/10/2026): las prendas con knit_hours cargado
   *  en el admin, leídas del catálogo en cada regeneración. Dato propio que
   *  ninguna otra página tiene, y se actualiza solo cuando se carga una
   *  pieza nueva. Hasta que Anush confirme cómo las toma, el texto dice "aproximadas"
   *  (27/12/2026). Sin prendas con horas, el bloque no se dibuja. */
  | { type: 'measuredHours'; title: string; text?: Inline }
  /** Prendas del catálogo con foto, nombre, precio de HOY y una línea propia de
   *  la nota (27/12/2026). El precio sale de la tienda en cada regeneración: en
   *  el texto quedaba viejo. Una prenda que ya no está a la venta no se dibuja. */
  | { type: 'prendas'; items: { slug: string; text?: Inline }[] }
  /** Tabla "Qué / Hoy sale" (27/12/2026). Cada fila junta prendas del mismo
   *  tipo y muestra del precio más bajo al más alto, leídos de la tienda. */
  | { type: 'precios'; title: string; text?: Inline; rows: { label: string; href: string; slugs: string[] }[] }
  /** Tabla comparativa (01/12/2026). Las respuestas de Google y de las IAs
   *  citan mucho las comparaciones en tabla: una fila = un dato que se puede
   *  levantar suelto. La primera columna es el encabezado de cada fila. */
  | { type: 'table'; caption?: string; head: string[]; rows: Inline[][] }

/** Etapa del embudo. Sirve para no llenar el blog de tráfico que no compra. */
export type Funnel = 'TOFU' | 'MOFU' | 'BOFU'

/** Clusters temáticos. El artículo `pillar` de cada cluster hace de hub: los
 *  de apoyo enlazan hacia él y él hacia ellos (modelo pillar/cluster clásico).
 *  No hay páginas de taxonomía propias a propósito: con pocos artículos por
 *  cluster serían thin content, y el pilar cumple mejor esa función. */
export type Cluster = 'cuidados' | 'comprar' | 'regalos' | 'a-medida'

export const CLUSTER_LABEL: Record<Cluster, string> = {
  cuidados: 'Cuidado de las prendas',
  comprar: 'Comprar crochet',
  regalos: 'Regalos tejidos',
  'a-medida': 'Prendas a medida',
}

/** Una línea que explica de qué va cada tema. Se usa en el índice del blog:
 *  sin esto, los grupos son solo títulos sueltos y la lectora no sabe qué va a
 *  encontrar adentro (reporte de Mati, 04/09/2026). */
export const CLUSTER_INTRO: Record<Cluster, string> = {
  cuidados: 'Cómo lavar, secar y guardar una prenda tejida para que dure años.',
  comprar: 'Qué mirar antes de comprar crochet: talles, fibras, precio y calidad.',
  regalos: 'Ideas y criterios para regalar algo tejido a mano y no errarle.',
  'a-medida': 'Cómo funciona encargar una prenda hecha para tu cuerpo y tus colores.',
}

export interface Article {
  slug: string
  /** H1 y título de la tarjeta. */
  title: string
  /** <title> del navegador si conviene uno distinto al H1 (más corto/con
   *  keyword). Opcional: por defecto se usa `title`. */
  metaTitle?: string
  /** Meta description. 140-160 caracteres, específica de esta nota. */
  description: string
  /** Bajada visible bajo el H1 y resumen en el listado. */
  excerpt: string
  cluster: Cluster
  role: 'pillar' | 'support'
  funnel: Funnel
  /** ISO date. `updatedAt` solo si de verdad se revisó el contenido. */
  publishedAt: string
  updatedAt?: string
  /** Portada. `position` es el object-position del recorte (la foto es
   *  vertical y la portada apaisada): '50% 30%' sube el encuadre hacia la
   *  prenda. Por defecto, centrada. */
  hero?: { src: string; alt: string; position?: string }
  body: Block[]
  /** Slugs de productos reales para el bloque de recomendados del pie. */
  relatedProductSlugs?: string[]
  /** Slug de categoría de la tienda hacia la que empuja la nota. */
  relatedCategorySlug?: string
  /** Otras notas relacionadas (interlinking). Si se omite, el pie muestra las
   *  del mismo cluster. */
  relatedArticleSlugs?: string[]
}
