import type { Article } from '../types'

// 27/12/2026: rehecha. Google Uruguay sugiere "¿Cuánto cuesta un vestido en
// crochet?" y no hay una respuesta uruguaya con precios. Ningún precio está
// escrito acá: los dos cuadros los leen de la tienda (bloques precios y
// measuredHours), así que cambian solos cuando Anush los cambia.
// PARA ANUSH: un "desde" para un vestido a medida, y cuánto se le va en hilado.
export const article: Article = {
  slug: 'cuanto-cuesta-una-prenda-tejida-a-mano',
  title: 'Cuánto cuesta una prenda tejida a mano, y por qué',
  metaTitle: 'Cuánto cuesta una prenda tejida a mano en Uruguay',
  description:
    'Precios de hoy en Uruguay para tops, cardigans, conjuntos y bolsos de crochet, y las horas de tejido que lleva cada prenda, más o menos.',
  excerpt:
    'Los precios de hoy, prenda por prenda, al lado de las horas que lleva tejer cada una.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-08-31',
  updatedAt: '2026-12-27',
  hero: {
    src: '/photos/blog/spring-cardigan-flores.jpg',
    alt: 'Spring cardigan tejido a crochet en crudo, con flores de colores aplicadas en las mangas',
    position: '50% 40%',
  },
  relatedCategorySlug: 'cardigans',
  relatedProductSlugs: ['bandana', 'mini-bufandas', 'top-duna', 'cardigan-3-4'],
  relatedArticleSlugs: ['comprar-crochet-en-uruguay', 'cuanto-demora-una-prenda-tejida-a-mano', 'cuanto-dura-una-prenda-tejida-a-mano'],
  body: [
    {
      type: 'p',
      text: 'El cardigan de la foto lleva unas dieciséis horas de tejido. Son dos jornadas enteras de una sola persona, punto por punto. Cuando alguien pregunta por qué sale lo que sale, la respuesta empieza ahí.',
    },
    {
      type: 'precios',
      title: 'Cuánto sale cada cosa en Dahila',
      text: 'Del más barato al más caro de cada tipo. Son los precios que están hoy en la tienda.',
      rows: [
        { label: 'Chokers y pulseras', href: '/tienda/accesorios', slugs: ['chockers', 'pulseras-terra'] },
        { label: 'Bandanas y bufandas', href: '/tienda/accesorios', slugs: ['bandana', 'mini-bufandas', 'bufanda-sophie'] },
        { label: 'Bolsos', href: '/tienda/accesorios', slugs: ['tote-bag-de-playa', 'mini-tote-bag', 'bolso-a-cuadros', 'bolso-lola', 'donut-bag', 'bolso-de-estudiante', 'bolso-margot-butter', 'bolso-margot-cherry'] },
        { label: 'Tops', href: '/tienda/tops', slugs: ['top-duna', 'cowl-neck-top', 'top-summer', 'top-roma', 'top-amelie', 'top-julieta', 'top-margarita', 'top-flower'] },
        { label: 'Chalecos y ponchos', href: '/tienda/tops', slugs: ['chaleco', 'chaleco-grannys', 'poncho', 'poncho-ete'] },
        { label: 'Conjuntos', href: '/tienda/sets', slugs: ['set-lueur', 'set-lurex', 'beach-set', 'conjunto-tessa', 'conjunto-vega'] },
        { label: 'Sweaters', href: '/tienda/sweaters', slugs: ['sweater-net', 'sweater-senda', 'sweater-cherry'] },
        { label: 'Cardigans', href: '/tienda/cardigans', slugs: ['cardigan-3-4', 'cardigan-cruzado', 'spring-cardigan', 'cardigan-amour', 'granny-s-cardigan'] },
      ],
    },

    { type: 'h2', text: 'Lo que más pesa son las horas' },
    {
      type: 'p',
      text: 'El crochet se hace con una aguja y un hilo, punto por punto. [Las fábricas de ropa no lo pueden hacer a máquina](/blog/el-crochet-se-hace-a-maquina). Por eso una prenda no se apura: si lleva ocho horas, lleva ocho horas.',
    },
    {
      type: 'measuredHours',
      title: 'Las horas, al lado del precio',
      text: 'Son horas aproximadas: cambian un poco con el talle y el punto.',
    },
    {
      type: 'p',
      text: 'Las horas no explican todo. También cuenta el material: un bolso de trapillo se teje rápido porque el hilo es grueso, pero lleva bastante más hilo que una bandana.',
    },

    { type: 'h2', text: 'Dos prendas parecidas, dos precios' },
    {
      type: 'prendas',
      items: [
        { slug: 'chaleco', text: 'Un solo punto que se repite, con el borde en otro color.' },
        { slug: 'chaleco-grannys', text: 'Cuadraditos con una flor en cada uno, que después hay que unir.' },
      ],
    },
    {
      type: 'p',
      text: 'Los dos son chalecos y los dos son de algodón. Lo que cambia es cómo se tejen: uno avanza derecho y el otro corta y vuelve a empezar en cada cuadradito. Lo mismo pasa con un punto más cerrado o un hilo más fino: de lejos no se nota, y en horas sí.',
    },

    { type: 'h2', text: 'Cuánto sale un vestido de crochet' },
    {
      type: 'p',
      text: 'En la tienda no hay un vestido con precio fijo: se pide a medida. Lo que mueve el número es el largo, qué tan calado lo querés y el hilado. Mandás una foto de lo que te gusta y tus medidas, y te paso el precio antes de empezar. Qué decidir primero está en [vestido de crochet a medida](/blog/vestido-de-crochet-a-medida).',
    },

    { type: 'h2', text: 'Si querés empezar por algo chico' },
    {
      type: 'p',
      text: 'Una bandana o una mini bufanda te dejan ver de cerca el punto y la terminación sin gastar lo de un cardigan. No tienen talle, así que también sirven para regalar.',
    },
    {
      type: 'image',
      src: '/photos/blog/mini-bufandas-colores.jpg',
      alt: 'Mini bufandas tejidas a crochet, de colores distintos, colgadas en una percha',
      width: 900,
      height: 1600,
      caption: 'Las [mini bufandas](/tienda/mini-bufandas), en algodón.',
      href: '/tienda/mini-bufandas',
    },
    {
      type: 'shopCta',
      title: 'Accesorios tejidos a mano',
      text: 'Con el precio a la vista, desde un choker hasta un bolso.',
      href: '/tienda/accesorios',
      label: 'Ver accesorios',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Se puede pedir una versión más económica?',
          a: 'A veces sí. Un largo menor, un detalle menos o un punto más simple bajan las horas. Contame hasta cuánto querés gastar y vemos qué se puede hacer.',
        },
        {
          q: '¿Sale más caro si lo pido a medida?',
          a: 'No siempre. Casi todo se teje cuando lo encargás, así que usar tus medidas o tus colores es parte del trabajo normal. Está explicado en [cómo encargar una prenda a medida](/blog/como-encargar-prenda-a-medida).',
        },
        {
          q: '¿El precio incluye el envío?',
          a: 'No, va aparte. El costo está en la ficha de cada prenda, y a partir de cierto monto el envío es gratis.',
        },
        {
          q: '¿Cuánto dura una prenda tejida a mano?',
          a: 'Años, si la lavás a mano y la guardás doblada. Los números están en [cuánto dura una prenda tejida a mano](/blog/cuanto-dura-una-prenda-tejida-a-mano).',
        },
      ],
    },
  ],
}
