import type { Article } from '../types'

// Search Console (13/09/2026): "chaleco tejido mujer" y variantes caían en la
// ficha, en posición 44 a 66. Uruguay, 28/11 al 25/12/2026: "chaleco crochet
// mujer" (12 veces, puesto 8,3) y "chaleco crochet" (7), sin un clic.
// 27/12/2026: rehecha comparando los dos chalecos de la tienda. Se corrigió que
// los sweaters fueran "en lana": solo el Cherry lleva lana (mitad y mitad).
// PARA ANUSH: ¿cuántas horas lleva el chaleco de botones? ¿Con qué lo usa ella?
export const article: Article = {
  slug: 'chaleco-tejido-como-combinarlo',
  title: 'Chaleco tejido a crochet: cómo usarlo y con qué combinarlo',
  // Se busca "como usar un chaleco tejido" (01/12/2026).
  metaTitle: 'Cómo usar un chaleco tejido y con qué combinarlo',
  description:
    'Dos chalecos de crochet lado a lado, con qué ponerte cada uno abajo, cuál conviene según tu ropa y qué talle pedir para que entre la camisa.',
  excerpt:
    'Uno tapa y abriga. El otro es para que se vea. Los dos chalecos de la tienda, con qué va cada uno y cómo elegir.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-09-13',
  updatedAt: '2026-12-27',
  hero: { src: '/photos/blog/chaleco-crochet-botones.jpg', alt: 'Chaleco tejido a crochet con botones y borde marrón, puesto sobre una polera blanca', position: '50% 40%' },
  relatedCategorySlug: 'tops',
  relatedProductSlugs: ['cardigan-3-4', 'poncho', 'cowl-neck-top', 'sweater-cherry'],
  relatedArticleSlugs: ['entretiempo-uruguay-prendas-tejidas', 'cardigan-de-crochet-como-elegirlo', 'holgura-prenda-tejida'],
  body: [
    {
      type: 'p',
      text: 'Salís con sol y volvés con viento. Con remera sola te quedás corta y el buzo termina atado a la cintura toda la tarde. Para esos días está el chaleco: te abriga el torso, te deja los brazos libres y la camisa de siempre parece otra.',
    },
    { type: 'callout', title: 'La versión corta', text: 'Abajo, algo liso: polera, camisa o vestido liviano. El [chaleco de botones](/tienda/chaleco) cubre todo el torso y va con casi cualquier cosa. El [de cuadraditos](/tienda/chaleco-grannys) es corto y llama más la atención. Pedilo con lugar para la manga de abajo.' },

    { type: 'h2', text: 'Dos chalecos, dos planes' },
    {
      type: 'prendas',
      items: [
        { slug: 'chaleco', text: '**Para todos los días.** Punto parejo, botones y un borde que contrasta. Llega a la cintura del jean.' },
        { slug: 'chaleco-grannys', text: '**Para que se note.** Cuadraditos con una flor en cada uno. Son unas ocho horas de tejido.' },
      ],
    },
    {
      type: 'p',
      text: 'Los dos son de algodón y los dos se tejen cuando los pedís. Si dudás, pensá en lo que ya tenés: con mucha ropa estampada, el de botones. Con mucho liso, el de cuadraditos.',
    },

    { type: 'h2', text: 'Con qué ponértelo' },
    {
      type: 'steps',
      items: [
        { title: 'Con polera de manga larga', text: 'La combinación más abrigada. Así está en la foto de arriba, con una polera blanca acanalada.' },
        { title: 'Con camisa blanca', text: 'El cuello por afuera y los puños a la vista. El de cuadraditos está fotografiado así, con la camisa bien suelta.' },
        { title: 'Con un vestido liviano', text: 'El vestido de verano sigue sirviendo en marzo. Mejor si es de un solo color.' },
        { title: 'Con una musculosa', text: 'Para una noche de enero que refrescó. En algodón no da calor.' },
      ],
    },
    {
      type: 'image',
      src: '/photos/blog/chaleco-en-percha.jpg',
      alt: 'Chaleco tejido a crochet en algodón beige con borde marrón, colgado en una percha',
      width: 1080,
      height: 1440,
      caption: 'El borde marrón del [chaleco de botones](/tienda/chaleco) va por todo el contorno. Se puede pedir en otros colores.',
      href: '/tienda/chaleco',
    },

    { type: 'h2', text: 'Qué talle pedir' },
    {
      type: 'p',
      text: 'Probá esto antes de medirte: ponete lo que vas a usar abajo y tomá el busto por arriba de esa ropa. Una camisa o una polera ocupan lugar, y si el chaleco queda justo, tira en las sisas.',
    },
    {
      type: 'p',
      text: 'Con ese número mirá la tabla de la ficha. Si caés entre dos talles, escribí antes de pedirlo. Cuánto lugar dejar está explicado en [la holgura](/blog/holgura-prenda-tejida).',
    },

    { type: 'h2', text: '¿Y para el invierno?' },
    {
      type: 'p',
      text: 'Un chaleco de algodón no reemplaza al buzo en julio. Abajo de una campera sí suma. Si buscás abrigo en serio, el [Sweater cherry](/tienda/sweater-cherry) es mitad lana, y en [cómo elegir un buzo tejido](/blog/buzos-tejidos-a-mano-como-elegir) están comparados los tres.',
    },
    {
      type: 'shopCta',
      title: '¿Lo querés en otro color?',
      text: 'Elegís la lana, los colores y el talle, y se teje así.',
      href: '/encargo#armar',
      label: 'Armar el mío',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Con qué se combina un chaleco tejido?',
          a: 'Con una polera, una camisa o un vestido liviano, mejor si son lisos. Abajo, jean, pantalón de vestir o falda.',
        },
        {
          q: '¿Un chaleco tejido abriga?',
          a: 'Abriga el torso: más que un top y menos que un cardigan. En algodón es para el entretiempo y las noches de verano.',
        },
        {
          q: '¿Cómo se lava?',
          a: 'A mano, con agua fría, y se seca acostado. Se guarda doblado, porque la percha lo estira. Está todo en la [guía de cuidado](/blog/como-cuidar-prendas-de-crochet).',
        },
      ],
    },
  ],
}
