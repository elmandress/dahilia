import type { Article } from '../types'

// 13/12/2026. Nicho sin nota: ropa de crochet en talles grandes. En Uruguay se
// vende casi solo por avisos sueltos de Mercado Libre (XL a 3XL), y ninguna
// marca de crochet dice con claridad que teje talles grandes. Para Dahila es
// la ventaja más concreta del encargo: la prenda se teje con tus centímetros.
// La tabla de talles es la de la tienda (XS a XL); arriba de eso, "A medida".
// Sin precios: el talle cambia la lana y las horas, y se cotiza.
export const article: Article = {
  slug: 'ropa-de-crochet-talles-grandes',
  title: 'Ropa de crochet en talles grandes: tejida con tus medidas',
  metaTitle: 'Ropa de crochet en talles grandes en Uruguay',
  description:
    'Si tu talle no aparece en la tabla, una prenda de crochet se teje con tus centímetros. Qué medir, qué modelos quedan mejor y cómo encargarla en Uruguay.',
  excerpt:
    'Buscar ropa tejida en talles grandes suele terminar en "último XL" o en nada. Con el tejido a mano, el talle se resuelve antes de empezar: así funciona.',
  cluster: 'a-medida',
  role: 'support',
  funnel: 'BOFU',
  publishedAt: '2026-12-13',
  hero: {
    src: '/photos/blog/cardigan-cruzado-camel.jpg',
    alt: 'Cardigan cruzado tejido a crochet en color camel, puesto',
    position: '50% 35%',
  },
  relatedCategorySlug: 'cardigans',
  relatedProductSlugs: ['cardigan-cruzado', 'cardigan-3-4', 'poncho', 'top-summer'],
  relatedArticleSlugs: [
    'que-talle-de-prenda-tejida-me-queda',
    'holgura-prenda-tejida',
    'como-encargar-prenda-a-medida',
  ],
  body: [
    {
      type: 'p',
      text: 'Me escriben bastante con la misma duda: "¿lo tenés en un talle más grande?". En una tienda de ropa hecha a máquina, la respuesta depende de lo que quedó en el depósito. Acá cada prenda se teje después del pedido, punto por punto, así que el talle no es un problema de stock: se teje con tus medidas.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Si tus medidas entran en la tabla (hasta XL), elegís el talle en la ficha. Si pasan del XL o el busto da un talle y la cadera otro, en [A medida](/encargo#armar) marcás "A medida" y ponés busto, cintura y cadera en centímetros. Te paso precio y plazo antes de empezar.',
    },

    { type: 'h2', text: 'Hasta dónde llega la tabla, y qué pasa después' },
    {
      type: 'p',
      text: 'La tabla de talles de la tienda va del XS al XL. El XL es para busto de 99 a 105 cm, cintura de 81 a 87 y cadera de 105 a 111 (son medidas del cuerpo, no de la prenda). Si tus números pasan de ahí, no tenés que elegir "el más grande y que sea lo que sea": se teje con tus centímetros.',
    },
    {
      type: 'p',
      text: 'Lo mismo si tu cuerpo no sigue la tabla en todas las medidas, que es lo más común: busto de un talle y cadera de otro, brazos más largos, o un largo de torso distinto. En el tejido a mano eso se ajusta pieza por pieza.',
    },

    { type: 'h2', text: 'Qué medir según la prenda' },
    {
      type: 'table',
      caption: 'Las medidas que importan en cada prenda',
      head: ['Prenda', 'Medidas clave', 'Ojo con'],
      rows: [
        ['**Top**', 'Busto, bajo busto y largo', 'El ancho de los breteles: si querés que sostengan, pedilos más anchos'],
        ['**Cardigan o saco**', 'Busto, contorno de brazo y largo de manga', 'Que no tire en la sisa cuando cruzás los brazos'],
        ['**Set con falda o short**', 'Cintura y cadera', 'Cada pieza puede ir en su propio talle'],
        ['**Poncho**', 'Ancho de hombros y largo', 'Casi no depende del talle: es de las prendas más fáciles'],
      ],
    },
    {
      type: 'callout',
      title: 'El truco que mejor funciona',
      text: 'Tomá una prenda tuya que te quede como te gusta, apoyala en plano sin estirar y medí el ancho de costura a costura, el largo total y el de manga. Esos números me sirven tanto como tus medidas de cuerpo, y a veces más.',
    },

    { type: 'h2', text: 'Los modelos que mejor quedan, según lo que buscás' },
    {
      type: 'ul',
      items: [
        '**Para estar cómoda sin perder forma:** un cardigan abierto o cruzado, como el [Cardigan CRUZADO](/tienda/cardigan-cruzado). Como se cruza y se ata donde vos querés, acompaña sin apretar.',
        '**Para el entretiempo:** el [Cardigan 3/4](/tienda/cardigan-3-4), en algodón, sobre una remera o un vestido.',
        '**Para no pensar en el talle:** el [Poncho](/tienda/poncho). Es de las piezas que menos dependen de las medidas.',
        '**Para el verano:** un [top](/tienda/tops) con breteles anchos y punto más cerrado sostiene mejor que uno de breteles finos y muy calado.',
      ],
    },
    {
      type: 'p',
      text: 'Si querés un efecto suelto u oversize, decilo al encargar: se teje con esa holgura a propósito. No es lo mismo que pedir un talle más, que suele quedar caído en los hombros. Está explicado en [cuánta holgura lleva una prenda tejida](/blog/holgura-prenda-tejida).',
    },

    {
      type: 'shopCta',
      title: 'Encargá tu prenda en tu medida',
      text: 'Elegí la prenda, la lana y los colores, y poné tus medidas en centímetros. Te contesto con precio y plazo.',
      href: '/encargo#armar',
      label: 'Armar mi encargo',
    },

    { type: 'h2', text: 'Lo que sí cambia con un talle más grande' },
    {
      type: 'p',
      text: 'Más centímetros son más lana y más horas de tejido, así que el precio y el plazo pueden ser algo mayores que los de la ficha. Por eso un encargo a medida se cotiza antes de empezar: sabés cuánto sale y cuándo llega antes de confirmar nada. Lo que no cambia es el modelo: los colores, el punto y la lana los elegís igual que cualquiera.',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Hacés talles más grandes que XL?',
          a: 'Sí: en el formulario de encargo elegís "A medida" y ponés busto, cintura y cadera. La prenda se teje con esos números, no con los de la tabla.',
        },
        {
          q: '¿Sale más caro?',
          a: 'Puede salir algo más, porque lleva más lana y más horas. Te paso el precio antes de empezar y no se teje nada hasta que las dos estemos de acuerdo.',
        },
        {
          q: '¿Y si el busto me da un talle y la cadera otro?',
          a: 'Pasa muchísimo. Avisalo al encargar: en un set, cada pieza puede ir en su talle, y en una prenda entera se ajusta la parte que lo necesita.',
        },
        {
          q: '¿Me puedo medir sola?',
          a: 'Sí, con una cinta métrica de costura y sin apretar. Si se te complica, medí una prenda tuya que te quede bien, apoyada en plano: con eso también lo resolvemos.',
        },
      ],
    },
  ],
}
