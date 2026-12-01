import type { Article } from '../types'

// 01/12/2026. "chockers" tiene ~28 impresiones por mes con la ficha en la
// posición 4 y 0 clics: una nota que responde "cómo se usa" y linkea a la
// ficha la empuja, como hizo la de la bandana. Lo que se dice de la pieza sale
// de su ficha (algodón, tejido a mano, en stock). Sin precio: está en la ficha.
export const article: Article = {
  slug: 'choker-de-crochet-como-usarlo',
  title: 'Choker de crochet: cómo usarlo y con qué combinarlo',
  metaTitle: 'Choker de crochet: cómo usarlo y con qué combinarlo',
  description:
    'Cómo usar un choker tejido a crochet: con escote, con remera lisa o en capas con collares. Qué color elegir, cómo cuidarlo y por qué es un buen regalo.',
  excerpt:
    'El choker es el accesorio tejido más chico y el más fácil de sumar a lo que ya usás. Cómo llevarlo según el escote y el resto del look.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'BOFU',
  publishedAt: '2026-12-01',
  relatedCategorySlug: 'accesorios',
  relatedProductSlugs: ['chockers', 'pulseras-terra', 'bandana', 'top-summer'],
  relatedArticleSlugs: ['bandana-tejida-como-usarla', 'accesorios-tejidos-para-la-playa', 'regalos-para-una-amiga-tejidos'],
  body: [
    {
      type: 'p',
      text: 'Un choker es un collar corto que va pegado al cuello. Tejido a crochet, suma textura sin pesar y sin el frío del metal. El de Dahila es de algodón y está tejido a mano. Acá van las formas de usarlo que mejor quedan.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Lucilo con escotes abiertos (en V, bandeau, hombros al aire) o sobre una remera lisa de cuello redondo. Si usás collares, sumalo como la capa más corta. Es de algodón: liviano, no da calor y no pica.',
    },

    { type: 'h2', text: 'Con escote abierto' },
    {
      type: 'p',
      text: 'Es donde más se luce: con un escote en V, un top bandeau o una blusa de hombros al aire, el choker llena el espacio del cuello sin competir con la ropa. Con un [top de crochet](/tienda/tops) queda todo en la misma textura.',
    },

    { type: 'h2', text: 'Sobre una remera lisa' },
    {
      type: 'p',
      text: 'Con una remera de cuello redondo blanca o negra, el choker es el único detalle del look y le da personalidad a algo básico. Es la forma más fácil de usarlo todos los días.',
    },

    { type: 'h2', text: 'En capas con otros collares' },
    {
      type: 'p',
      text: 'Si te gusta mezclar, el choker va como la capa más corta y arriba de una cadena fina o un collar largo. Conviene que el resto sea simple: la textura del tejido ya llama la atención.',
    },
    {
      type: 'shopCta',
      title: 'El choker de Dahila',
      text: 'Algodón, tejido a mano en Montevideo. Envío a todo Uruguay.',
      href: '/tienda/chockers',
      label: 'Ver el choker',
    },

    { type: 'h2', text: 'Qué color elegir' },
    {
      type: 'ul',
      items: [
        '**Para usar con todo:** un neutro (crudo, beige o negro) combina con cualquier ropa.',
        '**Para el verano:** los colores vivos resaltan con la piel bronceada y la ropa blanca.',
        '**Para regalar:** un color que la persona ya use mucho. Como no tiene talle, es de los regalos más fáciles de acertar.',
      ],
    },

    { type: 'h2', text: 'Cómo cuidarlo' },
    {
      type: 'p',
      text: 'A mano, con agua fría y jabón neutro, sin retorcer, y a secar en plano a la sombra. Si lo usaste en la playa, enjuagalo el mismo día: la sal y el sol apagan el color. Más detalle en [cómo lavar crochet a mano](/blog/como-lavar-crochet-a-mano).',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        { q: '¿De qué material es el choker?', a: 'De algodón: no pica, es liviano y se lava fácil.' },
        { q: '¿Se puede usar con el pelo suelto?', a: 'Sí. Con el pelo suelto queda más disimulado; con el pelo recogido se luce más.' },
        { q: '¿Cuánto sale y cuándo llega?', a: 'El precio y si está en stock figuran en su ficha. El envío llega a todo Uruguay y se coordina por WhatsApp.' },
      ],
    },
  ],
}
