import type { Article } from '../types'

// 2.528 apariciones en tres meses. Se busca "maquinas de crochet", "maquina
// crochet", "crochet maquina" (puestos 5 a 10). 27/12/2026: la respuesta directa
// va primero. Se corrigió que no existiera ninguna máquina: hay un prototipo de
// la HSBI de Bielefeld (CroMat), contado por K-MAG el 25/07/2023.
// PARA ANUSH: un video de 10 segundos de las manos tejiendo sería la mejor prueba.
export const article: Article = {
  slug: 'el-crochet-se-hace-a-maquina',
  title: '¿El crochet se hace a máquina? Cómo saber si es hecho a mano',
  // Se busca "maquinas de crochet", "crochet industrial" (01/12/2026).
  metaTitle: '¿Existe la máquina de crochet? Crochet industrial vs a mano',
  description:
    'Existe un prototipo en Alemania, pero no hace ropa. Qué es entonces el "crochet" barato de las tiendas y cuatro cosas para mirar antes de comprar.',
  excerpt:
    'Hay máquinas de prueba en universidades, pero ninguna teje un top. Qué te venden entonces como crochet, y cómo darte cuenta.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-09-04',
  updatedAt: '2026-12-27',
  hero: { src: '/photos/blog/chokers-crochet-en-fila.jpg', alt: 'Seis chokers tejidos a crochet en fila, de crudo a marrón, vistos de cerca', position: '50% 60%' },
  relatedCategorySlug: 'tops',
  relatedProductSlugs: ['chockers', 'chaleco-grannys', 'top-duna', 'bolso-a-cuadros'],
  relatedArticleSlugs: [
    'cuanto-cuesta-una-prenda-tejida-a-mano',
    'crochet-o-dos-agujas-diferencias',
    'comprar-crochet-en-uruguay',
  ],
  body: [
    {
      type: 'p',
      text: 'Mirá de cerca los chokers de la foto. Es siempre el mismo punto, pero no salen calcados: algunos quedan apenas más flojos que otros. Eso pasa cuando teje una persona, y es lo primero que le falta a un "crochet" de fábrica.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'La ropa de crochet se hace a mano. Lo que se vende barato con ese nombre suele ser una tela de máquina que imita el calado. Para distinguirla, mirá el revés, los bordes y si todo es demasiado igual.',
    },

    { type: 'h2', text: '¿Existe la máquina de crochet?' },
    {
      type: 'p',
      text: 'De prueba, y no para ropa. Una universidad de Bielefeld, en Alemania, armó un prototipo que logra puntos de crochet de verdad. Va de a un punto por vez, trabaja con hilos lisos y [está pensado para piezas técnicas](https://www.k-expo.com/en/content-hub/magazine/machinery-production/machine-crochet-for-textiles-and-components/), no para un top.',
    },
    {
      type: 'p',
      text: 'También vas a encontrar máquinas industriales que se venden como "de crochet". Hacen tela o puntillas con ese dibujo, pero el punto es otro.',
    },

    { type: 'h2', text: 'Por qué cuesta tanto copiarlo' },
    {
      type: 'p',
      text: 'En el tejido a dos agujas los puntos esperan en fila, uno al lado del otro. Eso una máquina lo hace desde hace siglos. En el crochet hay un solo punto abierto: para hacer el siguiente, la aguja tiene que buscar dónde entrar en lo que ya está tejido, agarrar el hilo y volver a salir.',
    },
    {
      type: 'prendas',
      items: [
        { slug: 'sweater-net', text: '**Dos agujas.** La trama es pareja, en columnas. Este está hecho a mano, pero es el tipo de tejido que las máquinas copian bien.' },
        { slug: 'top-margarita', text: '**Crochet.** Cada flor se teje en redondo, desde el centro, y después se arma el top.' },
      ],
    },

    { type: 'h2', text: 'Qué es el "crochet" barato' },
    {
      type: 'p',
      text: 'Casi siempre es tela raschel: un tejido de máquina hecho para imitar el calado. No tiene nada de malo y puede servirte una temporada. Lo que no conviene es pagarla como si fuera tejida a mano.',
    },

    { type: 'h2', text: 'Cómo distinguirlos a ojo' },
    {
      type: 'steps',
      items: [
        { title: 'Dalo vuelta', text: 'El crochet se ve construido de los dos lados. La tela raschel tiene un derecho prolijo y, atrás, hebras que cruzan.' },
        { title: 'Buscá si algo cambia', text: 'Si todos los motivos son idénticos, milímetro por milímetro, es máquina.' },
        { title: 'Mirá los bordes', text: 'A mano, la prenda se teje con su forma y el borde está rematado. En una tela hay corte y costura.' },
        { title: 'Pedí una foto del revés', text: 'Quien teje la saca en el momento. Quien revende tela rara vez la tiene.' },
      ],
    },
    {
      type: 'image',
      src: '/photos/blog/top-margarita-de-cerca.jpg',
      alt: 'Top margarita tejido a crochet, con flores mostaza en cuadrados crudos, visto de cerca',
      width: 1000,
      height: 1333,
      caption: 'El [Top margarita](/tienda/top-margarita), de cerca. Mirá las uniones entre los cuadrados: también están tejidas.',
      href: '/tienda/top-margarita',
    },

    { type: 'h2', text: 'Qué tiene que ver con el precio' },
    {
      type: 'p',
      text: 'Una tela sale por metros. El crochet sale punto por punto, así que lo que pagás es sobre todo el tiempo de alguien. Si es muy barato, o no es crochet o a alguien le pagaron muy poco. Las horas y los precios de cada prenda están en [cuánto cuesta una prenda tejida a mano](/blog/cuanto-cuesta-una-prenda-tejida-a-mano).',
    },
    {
      type: 'shopCta',
      title: 'Tejido a mano, en Montevideo',
      text: 'Las fotos son de las prendas de verdad. Si querés ver un revés o un detalle, pedilo.',
      href: '/tienda',
      label: 'Ver la tienda',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Hay máquinas de crochet para tejer en casa?',
          a: 'Las que se consiguen para la casa son de tejido de punto, el de dos agujas. Para hacer crochet hacen falta una aguja, un hilo y las manos.',
        },
        {
          q: '¿Cómo lo distingo en una foto de internet?',
          a: 'Buscá una foto de cerca y otra del revés. Si no están, pedilas.',
        },
        {
          q: '¿El crochet a mano es mejor que el tejido a máquina?',
          a: 'Son cosas distintas. A mano podés elegir talle y color, y se puede arreglar punto por punto. A máquina sale más barato y hay cantidad.',
        },
        {
          q: '¿Cómo sé que lo que compro acá es hecho a mano?',
          a: 'La mayoría de las prendas se empieza a tejer después de que la encargás, en tu talle y tu color. Si querés ver un detalle o el revés, pedí una foto.',
        },
      ],
    },
  ],
}
