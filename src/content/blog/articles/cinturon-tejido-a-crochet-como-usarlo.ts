import type { Article } from '../types'

// 13/12/2026. Las fichas de los cinturones Nudo aparecieron en Search Console
// en la posición 3 a 4 ("cinturon tejido", 15 impresiones en octubre) sin una
// nota que las respalde; la de la bandana y la del choker muestran que una
// nota de "cómo usarlo" empuja la ficha. En Mercado Libre Uruguay casi no hay
// cinturones de crochet (lo que aparece es de Argentina o macramé importado).
// Lo que se dice de la pieza sale de la ficha y de sus fotos: algodón, argolla
// de madera, calado, flecos; el combinado, marrón y crudo con cuentas. Sin
// precio: está en la ficha.
export const article: Article = {
  slug: 'cinturon-tejido-a-crochet-como-usarlo',
  title: 'Cinturón tejido a crochet: cómo usarlo con jean, vestido o en la playa',
  metaTitle: 'Cinturón tejido a crochet: cómo usarlo y combinarlo',
  description:
    'Cómo usar un cinturón tejido a crochet: con jean, con vestido liso o en la playa, a qué altura atarlo y cómo cuidarlo. Tejido a mano en Uruguay.',
  excerpt:
    'Un cinturón de crochet cambia un jean y una remera sin cambiar nada más. A qué altura va, con qué combina y cuál de los dos elegir.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'BOFU',
  publishedAt: '2026-12-13',
  hero: {
    src: '/photos/blog/bandana-flecos-cadera.jpg',
    alt: 'Bandana tejida a crochet con flecos, atada a la cintura sobre un jean',
    position: '50% 65%',
  },
  relatedCategorySlug: 'accesorios',
  relatedProductSlugs: ['cinturon-nudo-dia', 'cinturon-nudo-noche', 'bandana', 'pulseras-terra'],
  relatedArticleSlugs: [
    'bandana-tejida-como-usarla',
    'choker-de-crochet-como-usarlo',
    'accesorios-tejidos-para-la-playa',
  ],
  body: [
    {
      type: 'p',
      text: 'El cinturón es el accesorio tejido que más rápido cambia un look: un jean y una remera lisa pasan a tener otra cosa con solo atarlo. Los míos son de algodón, tejidos a mano con un calado que se ve desde lejos, y se cierran en una argolla de madera de la que cuelgan unos flecos.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Con jean de tiro alto, pasalo por las presillas o apenas por encima. Con un vestido liso o una camisa larga, atalo en la cintura para marcarla. En la playa, sobre la salida o un short. Hay dos: el [Nudo crudo](/tienda/cinturon-nudo-dia), todo en crudo, y el [Nudo combinado](/tienda/cinturon-nudo-noche), en marrón y crudo con cuentas.',
    },

    { type: 'h2', text: 'Cuál elegir' },
    {
      type: 'table',
      caption: 'Los dos cinturones Nudo',
      head: ['', 'Nudo crudo', 'Nudo combinado'],
      rows: [
        ['**Color**', 'Todo crudo', 'Marrón con el centro en crudo y cuentas'],
        ['**Se luce más con**', 'Jean claro, blanco, colores pastel', 'Jean oscuro, negro, tonos tierra'],
        ['**Estilo**', 'Más liviano, de playa y de día', 'Más marcado, también para la noche'],
        ['**Material**', 'Algodón', 'Algodón'],
      ],
    },

    { type: 'h2', text: 'Con jean' },
    {
      type: 'p',
      text: 'Es el uso más fácil. Con un jean de tiro alto y una remera o una musculosa metida adentro, el cinturón queda a la vista y es lo que se mira. El crudo sobre un jean claro da un look muy de verano; el combinado sobre un jean azul oscuro contrasta más. Dejá la argolla y los flecos a un costado, apenas corridos del centro: queda más suelto que si van justo adelante.',
    },

    { type: 'h2', text: 'Con vestido o camisa larga' },
    {
      type: 'p',
      text: 'Un vestido liso y holgado, una solera o una camisa larga usada como vestido ganan forma con el cinturón atado en la cintura. Acá conviene que el vestido sea de un color parejo: el calado del cinturón luce más sobre una tela lisa que sobre un estampado.',
    },

    { type: 'h2', text: 'En la playa' },
    {
      type: 'p',
      text: 'Sobre un short de jean, sobre una salida de playa suelta o encima de un [top de crochet](/tienda/tops) con falda. Es de algodón, así que no da calor. Lo que sí: no lo metas al agua y, si le cae arena o sal, enjuagalo con agua dulce y secalo en plano a la sombra.',
    },

    {
      type: 'shopCta',
      title: 'Cinturones tejidos a mano',
      text: 'En algodón, con argolla de madera y flecos. Se tejen cuando los encargás.',
      href: '/tienda/cinturon-nudo-dia',
      label: 'Ver el cinturón Nudo',
    },

    { type: 'h2', text: 'Si querés algo más suelto: la bandana a la cadera' },
    {
      type: 'p',
      text: 'La foto de arriba es la [bandana](/tienda/bandana) atada a la cintura sobre un jean, con el triángulo de flecos cayendo a un costado. No es un cinturón, pero cumple una función parecida y además se puede usar en el pelo o al cuello. Las tres formas de usarla están en [bandana tejida a crochet](/blog/bandana-tejida-como-usarla).',
    },

    { type: 'h2', text: 'Cómo cuidarlo' },
    {
      type: 'ul',
      items: [
        '**Lavalo a mano**, con agua fría y jabón neutro, sin frotar ni retorcer.',
        '**Secalo en horizontal**, sobre una toalla y a la sombra. Colgado y mojado se estira.',
        '**Guardalo enrollado**, no colgado de la argolla: así el calado no se deforma.',
        '**Si los flecos se enredan**, separalos con los dedos cuando están secos; mojados se apelmazan.',
      ],
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Cómo sé si me va a quedar bien de largo?',
          a: 'Medí tu contorno donde lo vas a usar (cintura o cadera, no es lo mismo) y pasámelo al encargarlo. Como se teje a mano después del pedido, el largo se ajusta.',
        },
        {
          q: '¿Lo puedo pedir en otro color?',
          a: 'Se teje a pedido, así que sí: decime qué color querés y te confirmo si lo tengo en algodón. Las lanas disponibles están en [lanas](/lanas).',
        },
        {
          q: '¿Es buen regalo?',
          a: 'Sí, es de los accesorios más fáciles de regalar: no depende del talle de ropa, alcanza con una idea de la medida de cintura. Si es para regalar y no sabés nada, también está la [tarjeta de regalo](/regalo).',
        },
      ],
    },
  ],
}
