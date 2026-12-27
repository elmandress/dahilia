import type { Article } from '../types'

// Temporada de verano. Search Console, Uruguay, 28/11 al 25/12/2026: "tote bag
// playa" (59 veces, puesto 5,7), "tote playa", "bolso tejido playa". El título y
// la dirección no se tocan. 27/12/2026: rehecha con prendas y fotos de la tienda.
// PARA ANUSH: ¿qué llevás vos en la tote un día de playa? Su lista va en el arranque.
export const article: Article = {
  slug: 'accesorios-tejidos-para-la-playa',
  title: 'Accesorios tejidos para la playa: bolsos, sets y bandanas que aguantan el verano',
  metaTitle: 'Bolso de playa tejido a crochet y otros accesorios',
  description:
    'Qué bolso tejido llevar a la playa, qué ponerte al salir del agua y cómo sacarle la sal y la arena al algodón para que te dure varios veranos.',
  excerpt:
    'Qué entra en el bolso, qué te ponés al salir del agua y qué hacer al volver para que todo llegue bien al verano que viene.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-09-13',
  updatedAt: '2026-12-27',
  hero: { src: '/photos/blog/tote-de-playa-arena.jpg', alt: 'Tote de playa tejida a crochet, abierta sobre la arena, con cremas, lentes de sol y flores', position: '50% 55%' },
  relatedCategorySlug: 'accesorios',
  relatedProductSlugs: ['cinturon-nudo-dia', 'bolso-lola', 'bolso-a-cuadros', 'top-summer'],
  relatedArticleSlugs: ['salida-de-playa-tejida-cual-elegir', 'tops-de-crochet-para-verano', 'como-lavar-crochet-a-mano'],
  body: [
    {
      type: 'p',
      text: 'La toalla, el mate, el protector y el libro que no vas a leer. Todo eso entra en la [tote de playa](/tienda/tote-bag-de-playa). Y a la vuelta, cuando la sacudís, la arena se va sola: el tejido es abierto y no tiene dónde quedarse.',
    },
    { type: 'callout', title: 'La versión corta', text: 'Para la playa conviene un bolso de algodón y tejido abierto. Arriba de la malla, un poncho calado o un conjunto. Para el viento, una bandana. Al volver, agua dulce y a secar a la sombra.' },

    { type: 'h2', text: 'El bolso, según el plan' },
    {
      type: 'prendas',
      items: [
        { slug: 'tote-bag-de-playa', text: '**Todo el día.** Grande y abierta, de algodón.' },
        { slug: 'mini-tote-bag', text: '**Una vuelta por la rambla.** Celular, llaves, billetera y listo.' },
        { slug: 'bolso-margot-butter', text: '**De la arena a la cena.** De trapillo, con flecos y asa que se ajusta.' },
        { slug: 'bolso-margot-cherry', text: '**Si vas de un solo color.** El mismo Margot, en los tonos del atardecer.' },
      ],
    },
    {
      type: 'image',
      src: '/photos/blog/margot-y-pulseras-en-la-playa.jpg',
      alt: 'Dos bolsos Margot con flecos y tres pulseras tejidas, sobre una toalla a rayas en la arena',
      width: 900,
      height: 1200,
      caption: 'Los dos Margot y las [pulseras Terra](/tienda/pulseras-terra), que vienen lisas, con brillo o con caracolas.',
    },

    { type: 'h2', text: 'Qué te ponés al salir del agua' },
    {
      type: 'p',
      text: 'Seguís mojada, hay viento y falta un rato para irse. Ahí sirve algo que se ponga de una y que deje pasar el aire.',
    },
    {
      type: 'prendas',
      items: [
        { slug: 'poncho-ete', text: 'Calado y con flecos. Va arriba de la malla de tarde y arriba de un jean a la noche.' },
        { slug: 'beach-set', text: 'En algodón. Las piezas se usan juntas o por separado.' },
      ],
    },
    {
      type: 'p',
      text: 'Si estás entre un poncho, una falda y un vestido, están comparados en [salida de playa tejida: cuál elegir](/blog/salida-de-playa-tejida-cual-elegir).',
    },

    { type: 'h2', text: 'La bandana, para algo más que el pelo' },
    {
      type: 'p',
      text: 'En la costa siempre hay viento, y una [bandana](/tienda/bandana) te saca el pelo de la cara. Después pasa al cuello, a la cartera o a la cadera, como en la foto.',
    },
    {
      type: 'image',
      src: '/photos/blog/bandana-flecos-cadera.jpg',
      alt: 'Bandana tejida a crochet con flecos, atada a la cadera sobre un jean claro',
      width: 1080,
      height: 1378,
      caption: 'La bandana, atada a la cadera. Lleva unas cuatro horas de tejido.',
      href: '/tienda/bandana',
    },

    { type: 'h2', text: 'Al volver, tres cosas' },
    {
      type: 'steps',
      items: [
        { title: 'Sacudí la arena', text: 'El bolso, dado vuelta. La arena que queda adentro raspa el tejido.' },
        { title: 'Enjuagá con agua dulce y fría', text: 'La sal seca deja la fibra áspera. Para sacar el agua, apretá con una toalla y no retuerzas.' },
        { title: 'Secá a la sombra, en plano', text: 'El sol se come el color. Y colgado, el tejido se estira con el peso del agua.' },
      ],
    },
    {
      type: 'p',
      text: 'Cuando toque un lavado de verdad, el paso a paso está en [cómo lavar crochet a mano](/blog/como-lavar-crochet-a-mano).',
    },
    {
      type: 'shopCta',
      title: 'Para llevarte algo estas vacaciones',
      text: 'Lo que ya está tejido sale sin espera. Lo demás se teje cuando lo pedís, y la ficha te dice entre qué fechas estaría.',
      href: '/tienda?ya=1',
      label: 'Ver lo que ya está tejido',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Un bolso tejido aguanta el peso de las cosas de playa?',
          a: 'Sí, si está bien tejido y el asa está bien unida al cuerpo del bolso. Qué mirar está en [por qué duran los bolsos de crochet](/blog/bolsos-de-crochet-por-que-duran).',
        },
        {
          q: '¿Me puedo meter al agua con un conjunto tejido?',
          a: 'Un baño tranquilo, sí. Para nadar mucho, no: mojado, el algodón pesa más y el punto cede un poco. Al salir, agua dulce.',
        },
        {
          q: '¿Qué material conviene para la playa?',
          a: 'El algodón: es fresco y se lava fácil.',
        },
      ],
    },
  ],
}
