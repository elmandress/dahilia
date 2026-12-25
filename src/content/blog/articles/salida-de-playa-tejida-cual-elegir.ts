import type { Article } from '../types'

// 25/12/2026. Search Console (24/9 al 23/12): "conjunto tejido playa" (2 clics
// de 2 impresiones), "tejidos para playa", "poncho para salir del agua",
// "conjunto crochet playa". Cada una cae en una nota distinta y ninguna
// compara. La del poncho sigue siendo la de "poncho de playa"; esta ayuda a
// elegir entre poncho, conjunto y vestido. Los datos de cada prenda salen de
// su ficha y de sus fotos; sin precios ni plazos escritos.
export const article: Article = {
  slug: 'salida-de-playa-tejida-cual-elegir',
  title: 'Salida de playa tejida: ¿poncho, conjunto o vestido?',
  metaTitle: 'Salida de playa tejida a crochet: cuál elegir',
  description:
    'Poncho, top con falda o vestido: qué tapa cada uno, cuál sirve también para la noche y cuál no depende tanto del talle. Tejidos a mano en Uruguay.',
  excerpt:
    'Las tres van arriba de la malla, pero no resuelven lo mismo. Una tabla para compararlas y qué mirar antes de comprar.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'BOFU',
  publishedAt: '2026-12-25',
  hero: {
    src: '/media/products/poncho-ete-dahila-crochet-echh.jpg',
    alt: 'Poncho Été tejido a crochet en crudo con flecos, puesto sobre la malla en la playa',
    position: '50% 55%',
  },
  relatedCategorySlug: 'sets',
  relatedProductSlugs: ['poncho-ete', 'beach-set', 'tote-bag-de-playa', 'top-summer'],
  relatedArticleSlugs: [
    'poncho-de-crochet-verano-playa-y-ciudad',
    'vestido-de-crochet-a-medida',
    'cuidar-crochet-en-verano-playa-sol-cloro',
  ],
  body: [
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Si querés algo para ponerte y sacarte rápido, [un poncho](/tienda/poncho-ete): tapa hombros y espalda y deja las piernas libres. Si querés ir de la arena a comer sin cambiarte, un conjunto de top y falda, como el de la foto de los [sets de playa](/tienda/beach-set). Si buscás cubrirte entera, un vestido, que se teje [a medida](/encargo#armar). En los tres casos, de algodón y con el punto abierto.',
    },

    { type: 'h2', text: 'Las tres, una al lado de la otra' },
    {
      type: 'table',
      head: ['En qué cambian', 'Poncho', 'Top y falda', 'Vestido'],
      rows: [
        ['Qué tapa', 'Hombros, espalda y panza', 'Cadera y piernas', 'Todo'],
        ['Para ponértelo', 'Por la cabeza, en un segundo', 'La falda sola, arriba de la malla', 'Por la cabeza, mejor ya seca'],
        ['Después de la playa', 'Con un short o un jean', 'El conjunto entero, o cada pieza por su lado', 'Con una enagua o un forro debajo'],
        ['El talle', 'Es el que más perdona', 'Importa en el top y en la cintura', 'Importa: conviene medirte'],
        ['En Dahila', '[Poncho Été](/tienda/poncho-ete)', '[Sets de playa](/tienda/beach-set): preguntá qué piezas incluye', '[Por encargo](/encargo#armar)'],
      ],
    },

    { type: 'h2', text: 'El poncho' },
    {
      type: 'p',
      text: 'El [Poncho Été](/tienda/poncho-ete) es corto, de color crudo, con flecos y un calado grande. Está tejido en algodón. En la playa va directo sobre la malla; a la noche, sobre una remera de manga larga y un jean, sirve para el fresco que se levanta cuando baja el sol. Cómo combinarlo está en [poncho de crochet para el verano](/blog/poncho-de-crochet-verano-playa-y-ciudad).',
    },
    {
      type: 'image',
      src: '/media/products/poncho-ete-dahila-crochet-tily.jpg',
      alt: 'Poncho Été de crochet en crudo, puesto sobre una remera negra de manga larga con jean',
      width: 1125,
      height: 1500,
      caption: 'El mismo [Poncho Été](/tienda/poncho-ete), en la ciudad.',
      href: '/tienda/poncho-ete',
    },

    { type: 'h2', text: 'El conjunto de top y falda' },
    {
      type: 'p',
      text: 'En la foto del [set de playa](/tienda/beach-set) se ven un top con dos flores tejidas y una falda larga calada, con volados en el borde. La falda es la que hace de salida de playa: se pone arriba de la malla, y el top queda para cuando te cambiás. Se teje por encargo, en algodón, y elegís talle y color. Antes de pedirlo, preguntale a Anush qué piezas incluye el precio.',
    },
    {
      type: 'image',
      src: '/photos/blog/beach-set-en-plano.jpg',
      alt: 'Conjunto de playa tejido a crochet: top de flores y falda larga calada con volados',
      width: 1000,
      height: 1361,
      caption: 'El [set de playa](/tienda/beach-set), en plano.',
      href: '/tienda/beach-set',
    },

    { type: 'h2', text: 'El vestido' },
    {
      type: 'p',
      text: 'En la tienda no hay un vestido armado: se pide como encargo, con una foto de lo que te gusta y tus medidas. Para la playa conviene bien calado y suelto. Qué largo y qué hilado pedir está en [vestido de crochet a medida](/blog/vestido-de-crochet-a-medida).',
    },

    { type: 'h2', text: 'Cuatro cosas para mirar antes de comprar' },
    {
      type: 'ul',
      items: [
        '**De qué está hecha.** El algodón es fresco y se lava fácil. Si la ficha no dice el material, preguntalo.',
        '**Qué tan abierto es el punto.** Cuanto más grande el calado, más aire pasa y más se ve la malla. Mirá la foto puesta, no solo la foto en plano.',
        '**El color y el protector.** Los tonos muy claros se manchan más con el protector solar. Dejá que se absorba antes de vestirte.',
        '**Cuándo la necesitás.** Si es para esta semana, buscá entre [lo que ya está tejido](/tienda?ya=1). Lo demás se teje después del pedido y cada ficha muestra el plazo.',
      ],
    },
    {
      type: 'callout',
      title: 'No reemplaza al protector',
      text: 'Un tejido calado deja pasar el sol por los huecos. Ponete protector también debajo del poncho o de la falda.',
    },

    { type: 'h2', text: 'Cuando volvés de la playa' },
    {
      type: 'p',
      text: 'Sacudile la arena, enjuagala con agua dulce y secala acostada sobre una toalla, a la sombra. Colgada y mojada se estira, porque el algodón con agua pesa bastante más. El detalle está en [cómo cuidar el crochet de la sal, el cloro y el sol](/blog/cuidar-crochet-en-verano-playa-sol-cloro).',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Me la puedo poner con la malla mojada?',
          a: 'Sí, pero el algodón absorbe el agua: el tejido pesa más y cede un poco. Si podés, secate primero con la toalla.',
        },
        {
          q: '¿Me puedo meter al agua con la salida puesta?',
          a: 'Mejor no. Mojada pesa, se estira y tarda en secarse.',
        },
        {
          q: '¿Sirve para usar en la ciudad?',
          a: 'Sí, con algo liso debajo: el poncho sobre una musculosa y la falda con una enagua o un short del color de tu piel. Hay más opciones en [qué ponerse debajo de una prenda calada](/blog/que-ponerse-debajo-de-un-top-de-crochet).',
        },
        {
          q: '¿Cuál regalo si no sé el talle?',
          a: 'El poncho, que es suelto. O un [bolso de playa](/tienda/tote-bag-de-playa), que no tiene talle.',
        },
      ],
    },

    {
      type: 'shopCta',
      title: 'Para esta temporada',
      text: 'Ponchos, conjuntos y tops tejidos a mano en Montevideo. En cada ficha ves si ya está tejido o cuánto demora.',
      href: '/tienda/sets',
      label: 'Ver los conjuntos',
    },
  ],
}
