import type { Article } from '../types'

// 25/12/2026. La ficha del Poncho es de las que mejor responden en Google (184
// apariciones, 13 clics) y no tenía nota propia: la que hay es del poncho de
// playa. Search Console: "poncho uruguay" (2 clics de 10), "poncho tejido"
// (posición 5,5), "ponchos para mujer tejidos" (7). Esta contesta "cómo se usa"
// y deja la búsqueda de compra a la ficha. Datos: ficha y foto; sin precios.
export const article: Article = {
  slug: 'como-usar-un-poncho-tejido-en-otono',
  title: 'Cómo usar un poncho tejido cuando refresca',
  metaTitle: 'Cómo usar un poncho tejido en otoño y primavera',
  description:
    'Con jean, sobre un vestido, con un hombro al aire o arriba de una polera: cómo llevar un poncho tejido sin que te tape la figura y qué ponerte abajo según el frío.',
  excerpt:
    'Un poncho no tiene mangas ni botones, y ahí está la duda: qué ponerse abajo y qué hacer con el volumen. Cuatro formas que funcionan.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-12-25',
  hero: {
    src: '/photos/blog/poncho-azul.jpg',
    alt: 'Poncho tejido a crochet en azul marino con un hombro al aire, sobre una musculosa blanca y con jean',
    position: '50% 45%',
  },
  relatedCategorySlug: 'cardigans',
  relatedProductSlugs: ['poncho', 'cardigan-3-4', 'chaleco', 'cinturon-nudo-dia'],
  relatedArticleSlugs: [
    'entretiempo-uruguay-prendas-tejidas',
    'chaleco-tejido-como-combinarlo',
    'cardigan-de-crochet-como-elegirlo',
  ],
  body: [
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Abajo, algo al cuerpo: una musculosa, una remera de manga larga o una polera fina. En las piernas, un jean o un pantalón recto. El [poncho](/tienda/poncho) ya pone el volumen, así que lo demás va angosto y liso.',
    },

    { type: 'h2', text: 'Cuatro formas de llevarlo' },
    {
      type: 'steps',
      items: [
        {
          title: 'Con un hombro al aire',
          text: 'Corré el escote hacia un costado y dejá que caiga en diagonal. Con una musculosa abajo, sirve para una tarde de marzo o una salida.',
        },
        {
          title: 'Derecho, sobre una polera',
          text: 'Los dos hombros cubiertos y manga larga abajo. Es la forma más abrigada, para la mañana o la vuelta del trabajo.',
        },
        {
          title: 'Sobre un vestido liso',
          text: 'Con un vestido corto o al cuerpo, el poncho hace de abrigo y se ve la forma de abajo. Con uno muy amplio se junta demasiada tela.',
        },
        {
          title: 'Con un cinturón a la vista',
          text: 'El poncho termina en la cintura, así que lo que llevás ahí se ve. Un [cinturón tejido](/tienda/cinturon-nudo-dia) con el jean alcanza como único accesorio.',
        },
      ],
    },

    { type: 'h2', text: 'Cuánto abriga' },
    {
      type: 'p',
      text: 'El de Dahila es de algodón. Con una manga larga abajo abriga de verdad, y es como más se usa en otoño y primavera. Con una musculosa, el punto calado deja pasar el aire y va para cuando recién refresca. Los días de viento de julio, sumale arriba una campera amplia.',
    },
    {
      type: 'p',
      text: 'Si lo que buscás es para la playa, conviene otro, más corto y abierto. Está en [poncho de crochet para el verano](/blog/poncho-de-crochet-verano-playa-y-ciudad).',
    },

    { type: 'h2', text: '¿Poncho, cardigan o chaleco?' },
    {
      type: 'table',
      head: ['En qué cambian', 'Poncho', 'Cardigan', 'Chaleco'],
      rows: [
        ['Brazos', 'Tapados hasta el codo, más o menos', 'Con manga', 'Libres'],
        ['Con cartera cruzada', 'Incómodo: mejor de mano', 'Sin problema', 'Sin problema'],
        ['Abajo de una campera', 'Solo si es amplia', 'Sí', 'Sí'],
        ['El talle', 'Es único', 'Importa el hombro y la manga', 'Importa la sisa'],
      ],
    },
    {
      type: 'shopCta',
      title: 'El poncho de Dahila',
      text: 'De algodón y en talle único. Se empieza cuando lo pedís, en el color que elijas.',
      href: '/tienda/poncho',
      label: 'Ver el poncho',
    },

    { type: 'h2', text: 'Cómo guardarlo y lavarlo' },
    {
      type: 'p',
      text: 'Doblado en un estante. En una percha, el peso lo estira y pierde la caída. Se lava a mano con agua fría y se seca acostado, porque mojado pesa mucho. El paso a paso está en [cómo lavar crochet a mano](/blog/como-lavar-crochet-a-mano).',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿El poncho hace más ancha?',
          a: 'Suma volumen arriba. Para compensar, llevá abajo un pantalón recto o angosto y dejá que se vea la cintura.',
        },
        {
          q: '¿Sirve para regalar sin saber el talle?',
          a: 'Sí: es talle único y cae suelto. Queda elegir el color.',
        },
        {
          q: '¿Se puede usar para un evento?',
          a: 'Sí, sobre un vestido liso y sin otra prenda tejida. Un color oscuro queda más formal.',
        },
      ],
    },
  ],
}
