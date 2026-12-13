import type { Article } from '../types'

// 13/12/2026. Nicho sin nota: "vestido de crochet". En Mercado Libre Uruguay
// hay más de cien avisos de vestidos de crochet para mujer (playeros, de hilo,
// "ideal civil"), Mango Uruguay vende uno, y /encargo ya apareció en Search
// Console por "un vestido" en la posición 1. En la tienda no hay vestido: la
// nota empuja al encargo con foto de referencia. Sin precios ni plazos: se
// cotizan en el encargo y el plazo de cada pieza está en su ficha.
export const article: Article = {
  slug: 'vestido-de-crochet-a-medida',
  title: 'Vestido de crochet a medida: para la playa, un civil o una noche de verano',
  metaTitle: 'Vestido de crochet a medida en Uruguay: qué pedir',
  description:
    'Qué largo, qué hilado y qué forro conviene en un vestido de crochet para la playa, un civil o una salida de verano, y cómo encargarlo a medida en Uruguay.',
  excerpt:
    'Un vestido tejido a mano es de las prendas que más se notan en verano. Qué decidir antes de encargarlo para que te quede como lo imaginás y no transparente de más.',
  cluster: 'a-medida',
  role: 'support',
  funnel: 'BOFU',
  publishedAt: '2026-12-13',
  hero: {
    src: '/photos/blog/beach-set-en-plano.jpg',
    alt: 'BEACH set tejido a crochet en algodón: top de flores y falda larga calada con volados, apoyados en plano',
    position: '50% 60%',
  },
  relatedCategorySlug: 'sets',
  relatedProductSlugs: ['beach-set', 'top-flower', 'poncho-ete', 'cinturon-nudo-dia'],
  relatedArticleSlugs: [
    'como-encargar-prenda-a-medida',
    'que-ponerse-debajo-de-un-top-de-crochet',
    'que-talle-de-prenda-tejida-me-queda',
  ],
  body: [
    {
      type: 'p',
      text: 'Cada verano me llegan fotos de vestidos de crochet: largos para la playa, cortitos para salir, alguno blanco para un civil. En la tienda no tengo un vestido armado, así que se pide como encargo: me mandás la foto de lo que te gusta, lo adaptamos a tu cuerpo y a la lana que elijas, y te paso precio y plazo antes de empezar.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Decidí tres cosas: el largo (mini, midi o largo), qué tan calado lo querés (y qué vas a usar debajo) y el hilado (algodón para el calor, con brillo para la noche). Con eso y una foto de referencia, lo armás en [A medida](/encargo#armar) eligiendo "Otra idea, o tengo una foto de lo que quiero".',
    },

    { type: 'h2', text: 'Primero, para qué lo querés' },
    {
      type: 'p',
      text: 'El mismo vestido no sirve para todo. Uno para ponerte sobre la malla puede ser bien calado y suelto; uno para un civil de día pide un punto más cerrado y un forro. Lo que cambia según el uso es esto:',
    },
    {
      type: 'table',
      caption: 'Qué conviene según el uso',
      head: ['Uso', 'Largo', 'Punto', 'Debajo'],
      rows: [
        ['**Playa, sobre la malla**', 'Mini o largo', 'Bien calado, tipo red', 'La malla, nada más'],
        ['**Ciudad de día**', 'Midi', 'Calado medio', 'Una combinación o un short y top lisos'],
        ['**Civil o evento de día**', 'Midi o largo', 'Más cerrado', 'Forro o enagua del color de tu piel'],
        ['**Salida de noche**', 'Mini o midi', 'Cerrado, con hilado con brillo', 'Body o combinación'],
      ],
    },
    {
      type: 'note',
      text: 'Si vas como invitada a un casamiento, la costumbre es no ir de blanco entero. Un crudo con algún color, o un tono arena, resuelve el tejido sin pisarle el look a la novia.',
    },

    { type: 'h2', text: 'Lo que más se pregunta: ¿transparenta?' },
    {
      type: 'p',
      text: 'Todo crochet deja ver algo, porque el punto tiene espacios: es parte de la gracia. Lo que se decide es cuánto. Un punto de red deja ver todo lo que va debajo; un punto cerrado apenas deja pasar la luz. Si lo vas a usar en la ciudad o en un evento, contámelo al encargarlo y lo pensamos con un punto más tupido o con un forro. Las opciones de qué ponerte abajo están en [qué ponerse debajo de un top de crochet](/blog/que-ponerse-debajo-de-un-top-de-crochet), y valen igual para un vestido.',
    },

    { type: 'h2', text: 'El hilado cambia todo' },
    {
      type: 'ul',
      items: [
        '**Algodón**: fresco, absorbe la transpiración y sostiene la forma. Es lo que conviene para el verano de acá, que es húmedo.',
        '**Algodón con brillo (lurex)**: para la noche. Es el mismo algodón con un hilo metalizado finito; si tenés la piel muy sensible, te puede rozar.',
        '**Lana o mezclas abrigadas**: no para un vestido de verano. Dan calor y pesan.',
      ],
    },
    {
      type: 'p',
      text: 'Todas las lanas con las que trabajo, con sus colores, están en [lanas](/lanas). Podés elegir ahí y después armar el encargo con esa lana.',
    },

    { type: 'h2', text: 'Un detalle que casi nadie te dice: el peso' },
    {
      type: 'p',
      text: 'Un vestido largo de crochet tiene mucho tejido colgando, y el tejido cede con su propio peso: con el uso, se alarga un poco. Por eso, en un vestido largo, el largo se piensa contando con eso, y conviene un punto que no sea demasiado abierto en la parte de arriba, que es la que sostiene todo. También por eso se lava a mano y se seca en horizontal: colgado y mojado, se estira.',
    },

    {
      type: 'shopCta',
      title: 'Encargá tu vestido',
      text: 'Subí una foto de referencia, elegí la lana y pasame tus medidas. Te contesto con precio y plazo antes de empezar.',
      href: '/encargo#armar',
      label: 'Armar mi encargo',
    },

    { type: 'h2', text: 'Qué mandarme para encargarlo' },
    {
      type: 'steps',
      items: [
        { title: 'Una foto de referencia', text: 'De un vestido que viste y te gustó. Puede ser una captura de Instagram o de Pinterest: me sirve para entender la forma y el punto, y lo adapto a vos.' },
        { title: 'El largo que querés', text: 'Mejor en centímetros: medí desde el hombro hasta donde querés que llegue, o pasame el largo de un vestido tuyo que te guste.' },
        { title: 'Tus medidas', text: 'Busto, cintura y cadera, sin apretar la cinta. El paso a paso está en [qué talle de prenda tejida me queda](/blog/que-talle-de-prenda-tejida-me-queda).' },
        { title: 'Para cuándo lo necesitás', text: 'Si hay una fecha (un casamiento, un viaje), decímela desde el principio: así sabemos enseguida si llega.' },
      ],
    },
    {
      type: 'p',
      text: 'Si querés algo que ya esté en la tienda para la playa, mirá el [BEACH set](/tienda/beach-set), con top y falda que se usan juntos o por separado, o el [Poncho Été](/tienda/poncho-ete), liviano y con brillo, para ponerte encima de cualquier cosa.',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Tenés vestidos de crochet en la tienda?',
          a: 'Hoy no hay un vestido armado en la tienda: se pide como encargo, con una foto de referencia y tus medidas. Te paso precio y plazo antes de empezar, sin compromiso.',
        },
        {
          q: '¿Me podés hacer el mismo vestido que vi en Instagram?',
          a: 'Lo uso como referencia para la forma, el largo y el tipo de punto, y lo adapto a tu cuerpo y a la lana que elijas. Una copia exacta de un diseño ajeno no la hago.',
        },
        {
          q: '¿Cuánto sale un vestido de crochet a medida?',
          a: 'Depende del largo, del punto, de la lana y del talle, porque todo eso cambia las horas de tejido. Por eso se cotiza: lo armás en el formulario y te contesto con el precio antes de empezar.',
        },
        {
          q: '¿Me lo puedo meter al agua?',
          a: 'Sobre la malla para ir y volver, sí. Para nadar, no conviene: el tejido mojado absorbe agua, pesa y se estira mientras está húmedo. Después de la playa, enjuagalo con agua dulce y secalo en horizontal.',
        },
      ],
    },
  ],
}
