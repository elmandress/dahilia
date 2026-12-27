import type { Article } from '../types'

// Segunda más vista: 2.604 apariciones en tres meses, 0,9 % de clics ("como lavar
// crochet", puesto 5,3). 27/12/2026: el paso a paso va primero y más corto.
// PARA ANUSH: faltan fotos de ella lavando (la pileta, el pionono con la toalla y
// la prenda secando). Hoy no hay ninguna y es lo que más le falta a esta nota.
export const article: Article = {
  slug: 'como-lavar-crochet-a-mano',
  title: 'Cómo lavar una prenda de crochet a mano, paso a paso',
  metaTitle: 'Cómo lavar crochet a mano sin que se deforme',
  description:
    'Seis pasos para lavar crochet a mano sin que se estire: qué agua, qué jabón, el truco de la toalla y qué cambia si es algodón, acrílico o lana.',
  excerpt:
    'Diez minutos, una palangana y dos toallas. Qué hacer, y los tres errores que más prendas arruinan.',
  cluster: 'cuidados',
  role: 'support',
  funnel: 'TOFU',
  publishedAt: '2026-08-31',
  updatedAt: '2026-12-27',
  hero: { src: '/photos/blog/mini-bufanda-rayas-en-plano.jpg', alt: 'Mini bufanda tejida a crochet a rayas verdes y crudas, apoyada en plano', position: '50% 50%' },
  relatedCategorySlug: 'tops',
  relatedProductSlugs: ['mini-tote-bag', 'mini-bufandas', 'poncho', 'cardigan-3-4'],
  relatedArticleSlugs: ['primeros-auxilios-prenda-tejida', 'como-guardar-prendas-tejidas', 'como-cuidar-prendas-de-crochet'],
  body: [
    {
      type: 'p',
      text: 'La mancha casi nunca es el problema. Las prendas tejidas se arruinan después, en el lavarropas o colgadas de un broche. A mano son diez minutos, y sale igual que entró.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Agua fría, jabón neutro disuelto antes, movimientos suaves. No la retuerzas: sacale el agua con una toalla. A secar en plano, a la sombra.',
    },

    { type: 'h2', text: 'El paso a paso' },
    {
      type: 'p',
      text: 'Necesitás una palangana, jabón neutro o para lana y dos toallas grandes. Nada con blanqueador.',
    },
    {
      type: 'steps',
      items: [
        { title: 'Primero el jabón, después la prenda', text: 'Llená la palangana con agua fría y disolvé el jabón. Si lo tirás arriba del tejido, queda en un solo lugar y cuesta sacarlo.' },
        { title: 'Dos o tres minutos', text: 'Metela y movela despacio. Dejarla horas en remojo no limpia más, y afloja el punto.' },
        { title: 'Apretá, no frotes', text: 'En cuello y puños, con la mano abierta. Frotar es lo que apelmaza la lana.' },
        { title: 'Enjuagá con agua igual de fría', text: 'Hasta que salga sin espuma. El cambio brusco de temperatura también la apelmaza.' },
        { title: 'Hacé un pionono', text: 'Extendela sobre una toalla seca, enrollá las dos juntas y apretá. La toalla se lleva el agua y el tejido no se estira.' },
        { title: 'Acomodala y dejala', text: 'En plano, a la sombra, sobre la otra toalla. Hombros derechos y largo parejo: como la dejes, así va a secar.' },
      ],
    },
    {
      type: 'image',
      src: '/photos/blog/bufanda-y-guantes-crochet-crudo.jpg',
      alt: 'Bufanda y mitones tejidos a crochet en crudo, extendidos en plano',
      width: 1200,
      height: 1600,
      caption: 'Así, extendida y sin nada encima. Calculá entre uno y dos días, y dala vuelta a la mitad.',
    },

    { type: 'h2', text: 'Los tres errores que más arruinan' },
    {
      type: 'ul',
      items: [
        '**Agua caliente.** Con movimiento, afieltra la lana. Encoge, y casi nunca vuelve.',
        '**Colgarla mojada.** El agua pesa y el tejido cede. Crece varios centímetros.',
        '**Secarropas.** Calor y golpes: encoge y aplasta el punto.',
      ],
    },
    {
      type: 'p',
      text: 'Si ya pasó, todavía puede haber arreglo: está en [primeros auxilios para una prenda tejida](/blog/primeros-auxilios-prenda-tejida).',
    },

    { type: 'h2', text: 'Algodón, acrílico o lana: qué cambia' },
    {
      type: 'table',
      head: ['Es de', 'Lo que más importa'],
      rows: [
        ['Algodón', 'Secar a la sombra, para que no pierda color. Es la más fácil'],
        ['Acrílico', 'No retorcer, para que no pierda la forma'],
        ['Lana o mezcla', 'Agua fría y nada de frotar'],
        ['Trapillo', 'Que seque bien abierto. Es grueso y guarda agua'],
      ],
    },
    {
      type: 'p',
      text: 'En la tienda, la fibra está en cada ficha, en "¿De qué es?".',
    },

    { type: 'h2', text: '¿Cada cuánto conviene lavar?' },
    {
      type: 'p',
      text: 'Menos de lo que pensás. Si no hay mancha ni olor, con airearla una noche alcanza. Cada lavado gasta un poco, aunque lo hagas bien.',
    },

    { type: 'h2', text: 'Si querés algo que no te dé trabajo' },
    {
      type: 'prendas',
      items: [
        { slug: 'top-summer', text: 'Algodón. En verano es lo que más se lava.' },
        { slug: 'bandana', text: 'Algodón, y chiquita: se lava en el momento.' },
      ],
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Se puede lavar el crochet en el lavarropas?',
          a: 'Mejor no. El tambor estira y golpea el tejido, y eso no siempre vuelve. A mano son diez minutos.',
        },
        {
          q: '¿Puedo usar suavizante?',
          a: 'Mejor no. Deja una película que apelmaza la fibra y le quita aire al punto.',
        },
        {
          q: '¿Cuánto tarda en secar?',
          a: 'Entre uno y dos días, según el grosor y el clima. Dala vuelta a la mitad para que seque parejo.',
        },
        {
          q: '¿Y si destiñe?',
          a: 'En el primer lavado puede soltar algo, sobre todo los colores fuertes. Lavala sola las primeras veces y con agua fría.',
        },
        {
          q: '¿Sirve la tintorería?',
          a: 'No hace falta. En casa, en frío y a mano queda mejor.',
        },
      ],
    },
    {
      type: 'p',
      text: 'Guardado, bolitas y arreglos están en la [guía de cuidado de prendas de crochet](/blog/como-cuidar-prendas-de-crochet).',
    },
  ],
}
