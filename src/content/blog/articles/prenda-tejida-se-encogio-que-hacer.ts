import type { Article } from '../types'

// 01/12/2026. "encogio" y variantes aparecen en Search Console (~19
// impresiones, posición 17) sin una nota que lo responda, y los temas de
// cuidado son los que mejor rinden del blog. Es información textil general,
// sin datos de Dahila inventados.
export const article: Article = {
  slug: 'prenda-tejida-se-encogio-que-hacer',
  title: 'Se encogió una prenda tejida: qué hacer y cómo evitarlo',
  metaTitle: 'Se me encogió una prenda tejida: qué hacer',
  description:
    'Por qué se encogen las prendas tejidas, cuándo se pueden recuperar y cuándo no, cómo intentarlo paso a paso y cómo lavar para que no vuelva a pasar.',
  excerpt:
    'Un lavado con agua caliente o un secarropas alcanzan para achicar una prenda tejida. A veces tiene arreglo y a veces no: cómo darte cuenta y qué probar.',
  cluster: 'cuidados',
  role: 'support',
  funnel: 'TOFU',
  publishedAt: '2026-12-01',
  hero: {
    src: '/photos/blog/sweater-senda-rayas.jpg',
    alt: 'Sweater Senda tejido a mano, a rayas',
  },
  relatedCategorySlug: 'sweaters',
  relatedProductSlugs: ['sweater-senda', 'cardigan-cruzado', 'bufanda-sophie', 'top-summer'],
  relatedArticleSlugs: ['como-lavar-crochet-a-mano', 'primeros-auxilios-prenda-tejida', 'como-guardar-prendas-tejidas'],
  body: [
    {
      type: 'p',
      text: 'Pasa más de lo que parece: una prenda tejida entra al lavarropas con agua tibia o pasa por el secarropas y sale una o dos tallas más chica. Antes de darla por perdida, conviene saber qué le pasó, porque según la fibra tiene arreglo o no.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'La lana se encoge por calor más movimiento, y si llegó a apelmazarse (afieltrarse) no vuelve atrás. Si solo se achicó y el punto se sigue viendo, se puede intentar recuperar: remojo en agua tibia con un poco de acondicionador de pelo, estirar con cuidado y secar en plano. El algodón se recupera más fácil.',
    },

    { type: 'h2', text: 'Por qué se encoge' },
    {
      type: 'p',
      text: 'En la lana, las fibras tienen escamas microscópicas. Con calor, agua y movimiento (un lavarropas o un secarropas), esas escamas se enganchan entre sí y las fibras se aprietan: la prenda se achica y se vuelve más gruesa y dura. Eso se llama afieltrado. El algodón no se afieltra, pero también puede achicarse con agua caliente, sobre todo en los primeros lavados.',
    },
    {
      type: 'note',
      text: 'Esto es información textil general. Cada prenda dice en su ficha de qué material está hecha y cómo lavarla.',
    },

    { type: 'h2', text: 'Cómo saber si tiene arreglo' },
    {
      type: 'ul',
      items: [
        '**Tiene arreglo:** se achicó, pero el punto se sigue viendo y la prenda sigue blanda.',
        '**Es difícil:** el tejido quedó grueso, duro y sin puntos visibles, como un paño. La lana se afieltró y eso no se revierte del todo.',
        '**Algodón o acrílico:** casi siempre se recuperan bastante, porque no se afieltran.',
      ],
    },

    { type: 'h2', text: 'Cómo intentar recuperarla, paso a paso' },
    {
      type: 'steps',
      items: [
        { title: 'Remojo', text: 'Llená una palangana con agua tibia (no caliente) y agregá una cucharada de acondicionador de pelo. Sumergí la prenda y dejala 20 a 30 minutos.' },
        { title: 'Sacar el agua sin retorcer', text: 'Apretala con las manos y después enrollala dentro de una toalla para sacar la humedad. Nunca la retuerzas.' },
        { title: 'Estirar de a poco', text: 'Sobre una toalla seca, estirala suavemente hacia los lados y hacia abajo, hasta acercarla a su tamaño. Si tenés otra prenda de la medida correcta, usala como molde.' },
        { title: 'Secar en plano', text: 'Dejala secar extendida, a la sombra. Si se va achicando mientras seca, volvé a estirarla con cuidado.' },
      ],
    },
    {
      type: 'p',
      text: 'Puede que no vuelva al tamaño original, pero muchas veces recupera una o dos tallas. Si no se puede salvar, una prenda afieltrada sirve igual para otra cosa: un almohadón, un posavasos o una funda.',
    },

    { type: 'h2', text: 'Cómo evitar que vuelva a pasar' },
    {
      type: 'ul',
      items: [
        '**Agua fría** y jabón neutro, siempre.',
        '**A mano,** con movimientos suaves. Nada de lavarropas, salvo que la etiqueta lo permita.',
        '**Nunca al secarropas.** El calor es lo que más encoge.',
        '**Secado en plano, a la sombra.** Colgada se estira; al sol se decolora.',
      ],
    },
    {
      type: 'p',
      text: 'El paso a paso completo está en [cómo lavar crochet a mano](/blog/como-lavar-crochet-a-mano), y si se te enganchó o se te soltó un punto, en [primeros auxilios para una prenda tejida](/blog/primeros-auxilios-prenda-tejida).',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        { q: '¿Se puede agrandar una prenda de lana encogida?', a: 'Si no se afieltró, sí: con remojo en agua tibia y acondicionador, y estirándola mientras seca. Si quedó dura y sin puntos visibles, ya no vuelve del todo.' },
        { q: '¿El algodón se encoge?', a: 'Puede achicarse con agua caliente, sobre todo al principio, pero no se afieltra como la lana y suele recuperarse estirándolo en húmedo.' },
        { q: '¿Por qué se encoge en el secarropas?', a: 'Por la combinación de calor y movimiento, que es justo lo que hace que la lana se afieltre.' },
      ],
    },
  ],
}
