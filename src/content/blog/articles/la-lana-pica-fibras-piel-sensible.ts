import type { Article } from '../types'

// La nota más vista del blog: 6.425 apariciones en tres meses, 1,1 % de clics.
// Se busca "la lana pica", "la lana merino pica", "que lana no pica", "la
// alpaca pica". El título y la respuesta corta no se tocan. 27/12/2026: las
// prendas por fibra suben a la mitad de arriba, con foto y precio de la tienda.
// Umbral de 30 a 32 micras y "no es alergia": Woolmark, consultado el 27/12/2026.
export const article: Article = {
  slug: 'la-lana-pica-fibras-piel-sensible',
  title: '¿La lana pica? Qué fibra elegir si tenés piel sensible',
  // Ajustado el 01/12/2026 a lo que se busca ("la lana pica en la piel", "la
  // lana merino pica", "lana que no pique"): 2.449 impresiones y 1,3 % de CTR.
  metaTitle: '¿La lana pica? Qué lana no pica (merino, alpaca, algodón)',
  description:
    // 25/12/2026: la anterior contestaba todo y no dejaba motivo para entrar.
    'Merino, alpaca, lana común, algodón y acrílico en una tabla: cuál pica, por qué, y una prueba de 30 segundos para hacer antes de comprar.',
  excerpt:
    'Hay lanas que podés usar sobre la piel todo el día y otras que no aguantás cinco minutos. Cuál es cuál, y qué ponerte si todas te molestan.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'TOFU',
  publishedAt: '2026-09-04',
  updatedAt: '2026-12-27',
  hero: { src: '/photos/blog/bufanda-lana-cruda-puesta.jpg', alt: 'Bufanda de lana tejida a crochet en crudo, puesta al cuello', position: '50% 40%' },
  relatedCategorySlug: 'tops',
  relatedProductSlugs: ['top-summer', 'granny-s-cardigan', 'bandana', 'poncho'],
  relatedArticleSlugs: [
    'comprar-crochet-en-uruguay',
    'como-lavar-crochet-a-mano',
    'cardigan-de-crochet-como-elegirlo',
  ],
  body: [
    {
      type: 'p',
      text: 'Te la probás, te queda divina y a los cinco minutos te estás rascando el cuello. No sos vos ni es "la lana": es esa lana. Otra, más fina, la podés usar sobre la piel sin enterarte.',
    },
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Lo que pica es el grosor de cada pelo. Los finos se doblan al tocarte; los gruesos no se doblan y pinchan. Por eso la merino en general no pica y una lana común sí. El algodón y el acrílico no pican.',
    },

    { type: 'h2', text: 'Qué lana pica y cuál no' },
    {
      type: 'table',
      head: ['Fibra', '¿Pica?', 'Para qué sirve'],
      rows: [
        ['Merino', 'En general, no', 'Prendas que van sobre la piel'],
        ['Alpaca', 'Suele tolerarse bien, según el grado', 'Abrigo. Si sos sensible, probala antes'],
        ['Lana común', 'Sí, a la mayoría', 'Arriba de otra ropa'],
        ['Algodón', 'No', 'Tops, bebés, piel delicada'],
        ['Acrílico', 'No', 'Todos los días. Transpira menos'],
      ],
    },
    {
      type: 'p',
      text: 'Un dato de acá: más de la mitad de las ovejas del Uruguay son Merino, [según la sociedad de criadores](https://www.elobservador.com.uy//agro/el-valor-del-merino-la-raza-ovina-que-produce-la-lana-elegida-los-trajes-los-futbolistas-uruguayos-n6046233). Así que "lana uruguaya" no quiere decir lana que pica. Lo que hay que preguntar es si es fina.',
    },

    // 12/10/2026: la nota con más impresiones del blog no decía qué prenda de
    // Dahila es de qué fibra. Sale del material cargado en cada ficha.
    { type: 'h2', text: 'Qué ponerte si te pica' },
    {
      type: 'prendas',
      items: [
        { slug: 'mini-bufandas', text: '**Algodón.** Para el cuello, que es donde más se siente.' },
        { slug: 'cardigan-3-4', text: '**Algodón.** Se puede usar con los brazos descubiertos abajo.' },
        { slug: 'spring-cardigan', text: '**Acrílico.** Abriga y no lleva nada de lana.' },
        { slug: 'sweater-cherry', text: '**Mitad lana, mitad acrílico.** Si sos sensible, con una remera de manga larga abajo.' },
      ],
    },
    {
      type: 'p',
      text: 'También son de algodón casi todos los [tops](/tienda/tops), el [Granny’s cardigan](/tienda/granny-s-cardigan) y la [bandana](/tienda/bandana). Los [calentadores](/tienda/calentadores) son de chenille. Con lana hay pocos: el Cherry, la [Bufanda SOPHIE](/tienda/bufanda-sophie) y el [set de bufanda y guantes](/tienda/set-de-bufanda-y-guantes). Y lo que se teje a pedido se puede hacer en otra fibra.',
    },
    {
      type: 'image',
      src: '/photos/blog/cardigan-granny-crochet.jpg',
      alt: 'Granny’s cardigan tejido a crochet en crudo, con cuadrados en rosas y bordó en las mangas',
      width: 1201,
      height: 1600,
      caption: 'El [Granny’s cardigan](/tienda/granny-s-cardigan) parece de invierno y es todo de algodón.',
      href: '/tienda/granny-s-cardigan',
    },

    { type: 'h2', text: 'La prueba de 30 segundos' },
    {
      type: 'p',
      text: 'Apoyá la prenda en el cuello o en la parte de adentro del brazo y dejala medio minuto. Son las zonas que más sienten. Si ahí no te molesta, difícil que te moleste en otro lado. Si comprás por internet, preguntá de qué está hecha: quien la tejió lo sabe.',
    },

    { type: 'h2', text: 'Por qué pica: el grosor de la fibra' },
    {
      type: 'p',
      text: 'El pelo de la lana se mide en micras, que son milésimas de milímetro. Pasadas las 30 micras, más o menos, el pelo es tan duro que no se dobla contra la piel: la empuja, y eso se siente como picazón. La merino anda entre 17 y 24.',
    },

    { type: 'h2', text: 'Picazón no es lo mismo que alergia' },
    {
      type: 'p',
      text: 'La picazón molesta mientras tenés la prenda puesta y se va cuando te la sacás. Se arregla con una fibra más fina o con algo abajo. La alergia a la lana es poco frecuente. Si te salen ronchas, o si sigue después de sacártela, consultá con tu médico y mientras tanto andá a algodón.',
    },

    { type: 'h2', text: 'Cosas que hacen que pique más' },
    {
      type: 'ul',
      items: [
        '**Agua caliente.** La lana se apelmaza y queda áspera. Siempre fría.',
        '**Sol directo.** La reseca. A la sombra y en plano.',
        '**Guardarla aplastada.** Después de meses en el fondo del cajón, sale dura.',
      ],
    },
    {
      type: 'p',
      text: 'El lavado, paso a paso, está en [cómo lavar crochet a mano](/blog/como-lavar-crochet-a-mano).',
    },
    {
      type: 'shopCta',
      title: 'De algodón, para usar sobre la piel',
      text: 'Tops tejidos a mano. La fibra está dicha en cada ficha.',
      href: '/tienda/tops',
      label: 'Ver los tops',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿La lana merino pica?',
          a: 'En general no. Su fibra mide aproximadamente entre 17 y 24 micras, debajo de las 30 en las que la mayoría empieza a sentir picazón. Por eso se puede usar sobre la piel.',
        },
        {
          q: '¿La alpaca pica?',
          a: 'Suele tolerarse bien porque es una fibra fina, pero depende del grado: una alpaca gruesa puede sentirse áspera.',
        },
        {
          q: '¿Qué lana no pica?',
          a: 'La merino es la lana que menos pica. Si querés descartar la lana por completo, el algodón y el acrílico no pican.',
        },
        {
          q: '¿Qué bufanda conviene si me pica la lana en el cuello?',
          a: 'Una de algodón o de acrílico, o de una lana fina como la merino. Si es de lana común, usala por arriba del cuello del abrigo.',
        },
        {
          q: '¿La lana deja de picar con los lavados?',
          a: 'Un poco, porque se ablanda con el uso. Pero el grosor de la fibra no cambia: si pica mucho el primer día, va a seguir picando.',
        },
        {
          q: '¿El crochet pica más que el tejido a dos agujas?',
          a: 'No. La picazón viene de la fibra, no de cómo se teje.',
        },
        {
          q: '¿Se puede pedir la misma prenda en otra fibra?',
          a: 'En las que se tejen a pedido, sí: la fibra se elige antes de empezar.',
        },
      ],
    },
  ],
}
