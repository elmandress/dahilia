import type { Article } from '../types'

// 01/12/2026. "buzos tejidos" (31 impresiones, posición 8,7) y "buzos de lana
// tejidos a mano uruguay" (posición 6,7, 2 clics) caen hoy en /tienda/sweaters,
// que no responde "cuál me conviene". Es búsqueda uruguaya y con ganas de
// comprar. Lo que se dice de cada buzo sale de su ficha; sin precios.
export const article: Article = {
  slug: 'buzos-tejidos-a-mano-como-elegir',
  title: 'Cómo elegir un buzo tejido que abrigue y te dure',
  // 25/12/2026: el título era casi igual al de /tienda/sweaters y, desde que
  // salió la nota, "buzos tejidos" pasó de la posición 8,7 a la 30. La búsqueda
  // de compra queda para la tienda; la nota contesta cuál elegir.
  metaTitle: 'Cómo elegir un buzo tejido: lana, algodón o acrílico',
  description:
    'Cómo elegir un buzo tejido a mano: lana, mezcla o algodón, punto cerrado o calado, crochet o dos agujas, y qué talle pedir. Con ejemplos de buzos reales.',
  excerpt:
    'Lo que más cambia en un buzo tejido es el hilado y el punto. Cómo elegir según cuánto abrigo buscás, si la lana te pica y cómo te gusta que quede.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'BOFU',
  publishedAt: '2026-12-01',
  updatedAt: '2026-12-25',
  hero: {
    src: '/photos/blog/sweater-senda-puesto.jpg',
    alt: 'Sweater Senda tejido a crochet en bloques de rojo, bordó y negro, puesto',
    position: '50% 35%',
  },
  relatedCategorySlug: 'sweaters',
  relatedProductSlugs: ['sweater-senda', 'sweater-cherry', 'sweater-net'],
  relatedArticleSlugs: ['la-lana-pica-fibras-piel-sensible', 'holgura-prenda-tejida', 'que-talle-de-prenda-tejida-me-queda'],
  body: [
    {
      type: 'p',
      text: 'En Uruguay le decimos buzo a lo que en otros lados es un sweater o un pulóver. Uno tejido a mano abriga distinto que uno de tienda y dura años si lo cuidás. La pregunta es cuál elegir, porque dos buzos que en la foto parecen parecidos pueden ser muy distintos puestos.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Para el invierno de verdad, buscá lana o una mezcla con lana y un punto cerrado. Si la lana te pica, una mezcla con acrílico o el algodón son más suaves. El punto calado abriga menos y se lleva con algo abajo. Si estás entre dos talles, mandá tus medidas antes de pedirlo: se teje después del pedido, así que se ajusta. Los que hay hoy están en [buzos tejidos a mano](/tienda/sweaters).',
    },

    { type: 'h2', text: 'Qué hilado elegir' },
    {
      type: 'ul',
      items: [
        '**Lana natural:** es la que más abriga y la que mejor regula la temperatura. Pide más cuidado al lavar y a algunas pieles les pica.',
        '**Mezcla de lana y acrílico:** la lana pone el abrigo y el acrílico lo hace más fácil de cuidar y menos propenso a picar. Es el punto medio para el uso diario.',
        '**Lana acrílica:** liviana, se lava fácil y no pica. Abriga bien con un punto cerrado.',
        '**Algodón:** fresco, para entretiempo o para quien no tolera la lana. No es un buzo para el frío fuerte.',
      ],
    },
    {
      type: 'p',
      text: 'Si tenés la piel sensible, en [¿la lana pica?](/blog/la-lana-pica-fibras-piel-sensible) está explicado qué fibras irritan y cuáles no.',
    },

    { type: 'h2', text: 'Punto cerrado o calado' },
    {
      type: 'p',
      text: 'El **punto cerrado** deja pasar poco aire: es el que abriga. El **calado** tiene huecos que dejan ver la trama; abriga menos y está pensado para usarse con una remera o una camisa abajo que se asome. Los dos son buzos de invierno, pero para climas distintos del día.',
    },

    { type: 'h2', text: 'Crochet o dos agujas' },
    {
      type: 'p',
      text: 'Un buzo de crochet tiene más cuerpo y relieve y mantiene su forma. Uno de dos agujas es más elástico y cae más pegado al cuerpo. La diferencia completa está en [crochet o dos agujas](/blog/crochet-o-dos-agujas-diferencias).',
    },

    { type: 'h2', text: 'Tres buzos reales para comparar' },
    {
      type: 'ul',
      items: [
        '**[Sweater Senda](/tienda/sweater-senda):** crochet en bloques de rojo, bordó y negro, cuello alto y punto cerrado que abriga. Es corto y de mangas anchas, en lana acrílica. Queda bien con jean de tiro alto.',
        '**[Sweater Cherry](/tienda/sweater-cherry):** crochet rojo cereza con punto calado, holgado y de cuello redondo, en mitad lana natural y mitad acrílico. Se lleva con una remera abajo.',
        '**[Sweater Net](/tienda/sweater-net):** tejido a dos agujas en algodón rústico.',
      ],
    },
    {
      type: 'shopCta',
      title: 'Buzos tejidos a mano en Montevideo',
      text: 'Se tejen cuando los encargás, en tu talle y con la posibilidad de pedir otros colores. Envío a todo Uruguay.',
      href: '/tienda/sweaters',
      label: 'Ver los buzos',
    },

    { type: 'h2', text: 'Qué talle pedir' },
    {
      type: 'p',
      text: 'Primero, tus medidas de busto, cintura y cadera contra la tabla de talles de la ficha. Después, cómo te guste que quede: un buzo holgado ya trae espacio de más, y si lo querés para usar con ropa gruesa abajo, avisalo. Si quedás entre dos talles, mandá tus medidas por WhatsApp antes de comprar: como se teje después del pedido, se ajusta. Está todo en [qué talle de prenda tejida me queda](/blog/que-talle-de-prenda-tejida-me-queda) y en [cuánta holgura tiene una prenda tejida](/blog/holgura-prenda-tejida).',
    },

    { type: 'h2', text: 'Por qué encargarlo antes del frío' },
    {
      type: 'p',
      text: 'Un buzo tejido a mano se hace después de que lo pedís, punto por punto. Si lo querés para los primeros fríos, conviene encargarlo con tiempo. En [cuánto demora una prenda tejida a mano](/blog/cuanto-demora-una-prenda-tejida-a-mano) está qué influye en el tiempo.',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        { q: '¿Qué buzo tejido abriga más?', a: 'Uno de lana o de mezcla con lana, con punto cerrado. El calado abriga menos porque deja pasar el aire.' },
        { q: '¿Qué buzo tejido no pica?', a: 'Los de acrílico, algodón o mezclas con acrílico. La lana natural es la que más suele picar en pieles sensibles.' },
        { q: '¿Se puede pedir un buzo en otro color?', a: 'En los que se tejen a pedido, sí: Senda y Cherry se pueden encargar en otras combinaciones de colores. Lo coordinás al hacer el pedido.' },
        { q: '¿Cómo se lava un buzo tejido a mano?', a: 'A mano, con agua fría y jabón neutro, sin retorcer y secado en plano a la sombra. Nunca al secarropas: es lo que más encoge.' },
      ],
    },
  ],
}
