import type { Article } from '../types'

export const article: Article = {
  slug: 'set-tejido-vs-piezas-sueltas',
  title: 'Set tejido a crochet: cuándo conviene frente a piezas sueltas',
  // 01/12/2026: también se busca como conjunto ("conjunto crochet mujer", posición 5).
  metaTitle: 'Set o conjunto de crochet para mujer: cuándo conviene',
  description:
    'Qué es un set o conjunto de crochet, en qué se diferencia de comprar las piezas sueltas, qué tipos hay (playa, salida, abrigo) y cómo elegir el talle de cada pieza.',
  excerpt:
    'Dos o tres piezas pensadas juntas, del mismo hilado y el mismo punto. Cuándo eso suma de verdad y cuándo conviene comprar suelto.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-09-04',
  updatedAt: '2026-12-01',
  hero: { src: '/photos/blog/set-lueur-lurex.jpg', alt: 'Set LUEUR tejido a crochet en hilado con lurex: ponchito calado y bufanda fina, puestos', position: '50% 40%' },
  relatedCategorySlug: 'sets',
  relatedProductSlugs: ['set-brisa', 'beach-set', 'set-lueur', 'set-lurex'],
  relatedArticleSlugs: [
    'que-talle-de-prenda-tejida-me-queda',
    'materiales-de-una-prenda-tejida',
    'comprar-crochet-en-uruguay',
  ],
  body: [
    {
      type: 'p',
      text: 'Un set tejido son dos o tres piezas hechas para usarse juntas: mismo hilado, mismo punto, mismos colores, tejidas en la misma tanda. Suena a detalle, pero es exactamente lo que no se puede lograr comprando las piezas por separado, y por eso vale la pena entender cuándo conviene y cuándo no.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'El set conviene cuando querés que las piezas combinen de verdad (mismo tono exacto, misma textura) o cuando es para regalar. Si ya tenés con qué combinar, comprar la pieza suelta suele ser más práctico.',
    },

    { type: 'h2', text: 'Qué tiene un set que no tienen dos piezas sueltas' },
    {
      type: 'steps',
      items: [
        {
          title: 'El color es exactamente el mismo',
          text: 'Dos ovillos del mismo color pero de partidas distintas pueden tener diferencias de tono que a simple vista no se ven, y puestas una al lado de la otra sí. En un set las piezas salen del mismo hilado, así que ese problema no existe.',
        },
        {
          title: 'La textura acompaña',
          text: 'Mismo punto y misma tensión en las dos piezas. Es lo que hace que se vea como un conjunto y no como dos prendas parecidas que se usan juntas.',
        },
        {
          title: 'Las proporciones están pensadas',
          text: 'El largo de una pieza está decidido en relación con la otra. Un top corto con una falda de tiro alto funciona; el mismo top con otra falda cualquiera, a veces no.',
        },
      ],
    },

    { type: 'h2', text: 'Los tipos de set, y para qué sirve cada uno' },
    {
      type: 'p',
      text: 'En el catálogo hay básicamente tres familias, y responden a usos bien distintos:',
    },
    {
      type: 'ul',
      items: [
        '**De verano / playa.** En algodón, con punto más abierto. Pensados para usar sobre la malla o con un short. Es el uso más común del set tejido.',
        '**De salida.** En hilado con brillo (algodón con lurex), para la noche. Acá el set se nota como conjunto y ese es justamente el punto.',
        '**De abrigo.** Por ejemplo bufanda y guantes, en lana. Funciona distinto: no es un "outfit", son accesorios que hacen juego entre sí.',
      ],
    },
    {
      type: 'note',
      text: 'El material de cada set está en su ficha: los hay en algodón, algodón mercerizado, algodón con lurex y lana. Qué implica cada uno está explicado en [la guía de materiales](/blog/materiales-de-una-prenda-tejida).',
    },

    {
      type: 'image',
      src: '/photos/blog/set-brisa-playa.jpg',
      alt: 'Set BRISA tejido a crochet en algodón crudo: bikini y salida de playa, puestos',
      width: 1017,
      height: 1033,
      caption: 'El [set BRISA](/tienda/set-brisa): gargantilla, bikini y salida de playa, las tres en algodón mercerizado.',
      href: '/tienda/set-brisa',
    },

    { type: 'h2', text: 'El talle, que en un set tiene una vuelta extra' },
    {
      type: 'p',
      text: 'Es la duda más frecuente y tiene solución simple: **las piezas de un set no tienen por qué ser del mismo talle**. Es bastante común que el busto dé un talle y la cadera otro, y como las prendas se tejen después del pedido, cada pieza se puede tejer en el suyo.',
    },
    {
      type: 'p',
      text: 'Lo único que hay que hacer es avisarlo al hacer el pedido, con las medidas. El paso a paso para medirte está en [qué talle de prenda tejida me queda](/blog/que-talle-de-prenda-tejida-me-queda).',
    },

    { type: 'h2', text: 'Cuándo NO conviene un set' },
    {
      type: 'ul',
      items: [
        '**Si ya tenés con qué combinar.** Si buscás sumar una pieza a lo que ya usás, la suelta es más flexible.',
        '**Si vas a usar una sola de las dos.** Pasa: alguien quiere el top y la parte de abajo le queda en el cajón. Ahí el set es plata en algo que no se usa.',
        '**Si querés dos materiales distintos.** Un set es del mismo hilado por definición; si necesitás una pieza fresca y otra abrigada, van sueltas.',
      ],
    },

    { type: 'h2', text: 'Un set como regalo' },
    {
      type: 'p',
      text: 'Es de las opciones más seguras para regalar tejido, por una razón práctica: **se ve pensado**. Dos piezas que hacen juego comunican más trabajo y más intención que una sola, aun cuando el destinatario no sepa nada de tejido.',
    },
    {
      type: 'p',
      text: 'La contra es la de siempre al regalar ropa: hay que acertarle al talle. Si no lo sabés con certeza, los sets de accesorios (bufanda y guantes, por ejemplo) esquivan el problema por completo. Hay más criterios en [regalos tejidos a mano](/blog/regalos-tejidos-a-mano).',
    },

    { type: 'h2', text: 'Cuánto demora un set' },
    {
      type: 'p',
      text: 'Más que una pieza suelta, obviamente, pero menos de lo que sería la suma de las dos por separado: al tejerse en la misma tanda, con el mismo hilado y el mismo punto, hay parte del trabajo de preparación que se hace una sola vez. El plazo vigente de cada set está en su ficha; el detalle de cómo se calcula está en [cuánto demora una prenda tejida a mano](/blog/cuanto-demora-una-prenda-tejida-a-mano).',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Puedo comprar solo una pieza del set?',
          a: 'Preguntá antes de comprar: depende del modelo. Algunas piezas funcionan bien solas y otras están pensadas para el conjunto y sueltas pierden sentido.',
        },
        {
          q: '¿Las dos piezas tienen que ser del mismo talle?',
          a: 'No. Como se tejen a pedido, cada pieza se puede hacer en el talle que corresponda a tus medidas. Solo hay que avisarlo al encargar.',
        },
        {
          q: '¿Puedo pedirlo en otro color?',
          a: 'Sí, y en un set es todavía más importante definirlo antes: las piezas se tejen del mismo hilado para que el tono coincida exactamente.',
        },
        {
          q: '¿Se lavan juntas?',
          a: 'Sí, y conviene: mismo material, mismo cuidado. Agua fría, jabón neutro, secado en horizontal a la sombra.',
        },
        {
          q: '¿Un set de playa sirve para la ciudad?',
          a: 'Depende del punto. Los más calados están pensados para usar sobre la malla; con un top liso debajo, muchos funcionan igual en la ciudad.',
        },
      ],
    },

    {
      type: 'shopCta',
      title: 'Sets tejidos a mano',
      text: 'Piezas pensadas juntas, del mismo hilado y en tus colores. Cada pieza en su talle si hace falta.',
      href: '/tienda/sets',
      label: 'Ver los sets',
    },
    {
      type: 'note',
      text: 'Ideas para usar los sets con brillo en las fiestas, en [looks tejidos para fin de año](/blog/looks-tejidos-fiestas-fin-de-ano).',
    },
  ],
}
