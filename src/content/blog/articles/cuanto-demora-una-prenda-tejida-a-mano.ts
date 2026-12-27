import type { Article } from '../types'

// 27/12/2026: rehecha. Las horas cargadas en cada ficha van primero; las otras se
// corrigieron para que no las contradigan (decía tops de 11 a 16 horas
// y el Top Roma lleva 5 y media; conjuntos de 16 a 20 y el de playa lleva 10).
export const article: Article = {
  slug: 'cuanto-demora-una-prenda-tejida-a-mano',
  title: 'Cuánto demora una prenda tejida a mano (y por qué)',
  metaTitle: 'Cuánto demora tejer una prenda a mano a crochet',
  description:
    'Las horas que lleva tejer un top, un cardigan o un bolso, prenda por prenda, y cuánto falta entre que lo pedís y que te llega.',
  excerpt:
    'Un bolso son unas cuatro horas. Un cardigan, dieciséis o más. Cuánto se tarda en tejer cada cosa y cuánto en llegarte, que es otra cuenta.',
  cluster: 'a-medida',
  role: 'support',
  funnel: 'BOFU',
  publishedAt: '2026-09-04',
  updatedAt: '2026-12-27',
  hero: { src: '/photos/blog/chaleco-granny-con-camisa.jpg', alt: 'Chaleco grannys tejido a crochet con cuadrados de flores, puesto sobre una camisa blanca', position: '50% 35%' },
  relatedCategorySlug: 'cardigans',
  relatedProductSlugs: ['cardigan-3-4', 'bolso-lola', 'top-summer', 'bandana'],
  relatedArticleSlugs: ['como-encargar-prenda-a-medida', 'cuanto-cuesta-una-prenda-tejida-a-mano', 'regalar-ropa-sin-saber-el-talle'],
  body: [
    {
      type: 'p',
      text: 'El chaleco de la foto lleva unas ocho horas de tejido. Una jornada entera, cuadradito por cuadradito. Pero si lo pedís hoy no te llega mañana: cuánto se tarda en tejerlo y cuánto en tenerlo en tu casa son dos cuentas distintas.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Un accesorio chico lleva unas 3 horas. Un cardigan, 16 o más. La fecha de entrega depende además de los pedidos que haya antes, y está en la ficha de cada prenda. Si estás apurada, mirá [lo que ya está tejido](/tienda?ya=1).',
    },

    { type: 'h2', text: 'Las horas de cada prenda' },
    {
      type: 'measuredHours',
      title: 'Horas aproximadas de tejido',
      text: 'Cambian un poco con el talle, el punto y el grosor del hilo.',
    },
    {
      type: 'p',
      text: 'Para lo que no está en la lista, calculá más o menos esto:',
    },
    {
      type: 'ul',
      items: [
        '**Bandana o mini bufanda:** de 3 a 5 horas.',
        '**Bufanda o calentadores:** unas 5 horas.',
        '**Bolso:** de 4 a 10 horas.',
        '**Top:** de 5 a 16 horas. Cuanto más calado y largo, más.',
        '**Poncho:** cerca de 19 horas.',
        '**Conjunto:** de 10 a 20 horas.',
        '**Cardigan:** de 16 horas para arriba. Cuanto más largo y más cerrado el punto, más.',
      ],
    },

    { type: 'h2', text: 'Por qué un cardigan lleva cuatro veces más que un bolso' },
    {
      type: 'prendas',
      items: [
        { slug: 'bolso-margot-cherry', text: '**Unas 4 horas.** Hilo grueso y un tejido que avanza parejo.' },
        { slug: 'spring-cardigan', text: '**Unas 16 horas.** Espalda, frentes, mangas y cada flor por separado.' },
      ],
    },
    {
      type: 'p',
      text: 'No es solo el tamaño. Un bolso no tiene que calzarte. Un cardigan sí: hay que darle forma a los hombros y a las mangas, contando puntos. Y si aparece un error veinte vueltas atrás, hay que destejer hasta ahí.',
    },

    { type: 'h2', text: '¿Y para cuándo me llega?' },
    {
      type: 'steps',
      items: [
        { title: 'Los pedidos que hay antes', text: 'Es lo que más cambia. Cerca de las fiestas y del Día de la Madre se junta más.' },
        { title: 'El tejido', text: 'Las horas de arriba, repartidas en varios días. Nadie teje dieciséis horas seguidas.' },
        { title: 'El envío', text: 'Va aparte y depende de a dónde sea.' },
      ],
    },
    {
      type: 'p',
      text: 'No hace falta que saques la cuenta: la ficha de cada prenda te dice entre qué fechas estaría si la pedís hoy.',
    },

    { type: 'h2', text: 'Si la necesitás para una fecha' },
    {
      type: 'p',
      text: 'Decila en el primer mensaje. Con la fecha sabida se ve enseguida si entra. Si no entra, hay salidas: una prenda con menos horas, el mismo modelo más simple o algo que ya esté tejido.',
    },
    {
      type: 'ul',
      items: [
        '**Un color que hay que ir a comprar** suma días.',
        '**Muchos cambios de color** también: cada uno es un hilo que se corta y se esconde.',
        '**Medidas fuera de la tabla** pueden necesitar una prueba en el medio.',
      ],
    },
    {
      type: 'shopCta',
      title: '¿Tenés una fecha en mente?',
      text: 'Contame qué querés y para cuándo, y te digo si llego antes de que lo encargues.',
      href: '/encargo',
      label: 'Consultar un encargo',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Puedo apurar un pedido?',
          a: 'A veces sí, según qué prenda sea y cuántas haya antes. Preguntá con la fecha exacta.',
        },
        {
          q: '¿Me avisan mientras se teje?',
          a: 'Sí. Los encargos tienen un código de seguimiento y se avisa en cada cambio de estado. También podés preguntar por WhatsApp.',
        },
        {
          q: '¿Desde cuándo cuenta el plazo?',
          a: 'Desde que el pedido queda confirmado con modelo, talle y color.',
        },
        {
          q: '¿Hay algo listo para llevar ya?',
          a: 'Suele haber. Está junto en [Ya tejidas](/tienda?ya=1).',
        },
      ],
    },
    {
      type: 'p',
      text: 'Si lo querés con tus medidas y tus colores, está explicado en [cómo encargar una prenda a medida](/blog/como-encargar-prenda-a-medida).',
    },
  ],
}
