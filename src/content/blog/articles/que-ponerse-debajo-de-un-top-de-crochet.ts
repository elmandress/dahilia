import type { Article } from '../types'

export const article: Article = {
  slug: 'que-ponerse-debajo-de-un-top-de-crochet',
  title: 'Qué ponerse debajo de un top de crochet (y de una falda)',
  metaTitle: 'Qué ponerse debajo de un top o falda de crochet',
  description:
    'Las cuatro formas de usar un top calado de crochet (del corpiño a la vista al forro) y qué va debajo de una falda tejida para que no transparente ni marque.',
  excerpt:
    'Un top calado deja ver lo que va debajo, y esa es la gracia. La pregunta no es cómo taparlo, sino qué elegir para que lo de abajo sume en vez de cortar el diseño.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-09-04',
  updatedAt: '2026-12-01',
  hero: { src: '/photos/blog/top-duna-calado.jpg', alt: 'Top DUNA tejido a crochet en punto calado, puesto', position: '50% 40%' },
  relatedCategorySlug: 'tops',
  relatedProductSlugs: ['top-summer', 'top-halter', 'top-amelie', 'falda-serenada'],
  relatedArticleSlugs: [
    'tops-de-crochet-para-verano',
    'holgura-prenda-tejida',
    'set-tejido-vs-piezas-sueltas',
  ],
  body: [
    {
      type: 'p',
      text: 'Es la duda que frena la compra de muchos tops tejidos: "me encanta, pero ¿qué me pongo abajo?". La respuesta depende de cuánto querés que se vea y de dónde lo vas a usar, y hay cuatro caminos, de menos a más cobertura.',
    },
    { type: 'callout', title: 'La versión corta', text: 'Debajo de un top calado va algo liso y sin costuras visibles, del tono del tejido o de tu piel: un bralette, una musculosa ajustada, un body o un forro cosido, según cuánto querés que se vea. Debajo de una falda de crochet, una enagua ajustada en nude o del color del tejido, o un short del mismo tono.' },
    {
      type: 'callout',
      title: 'La regla que resuelve casi todo',
      text: 'Lo de abajo tiene que cubrir sin marcar. Por eso fallan el encaje y las costuras gruesas: se transparentan a través del calado y compiten con el tejido. Liso, sin costuras visibles, del tono de la prenda o del tono de tu piel.',
    },

    { type: 'h2', text: 'Los cuatro caminos, de menos a más cobertura' },
    {
      type: 'steps',
      items: [
        {
          title: 'Un corpiño elegido para que se vea',
          text: 'Un bralette liso, en tono piel o en un contraste buscado a propósito. Es la opción más veraniega y la que más deja lucir el calado. Funciona en la playa, en una salida de verano, o con un short.',
        },
        {
          title: 'Un top base del mismo tono',
          text: 'Una musculosa o top ajustado del color del tejido. Es la opción que menos "corta" el diseño: de lejos se lee como una sola prenda, y de cerca se ve el trabajo del punto. La más versátil para la ciudad.',
        },
        {
          title: 'Un body',
          text: 'Cuando el calado es grande y querés cobertura total sin que nada se mueva ni marque. Es la opción más prolija para usar un top calado en situaciones más formales.',
        },
        {
          title: 'Forro cosido',
          text: 'La cobertura queda resuelta dentro de la prenda misma. En una pieza que se teje a pedido, se puede pedir desde el principio.',
        },
      ],
    },
    {
      type: 'note',
      text: 'Estos criterios son de estilismo general (fuentes: Leonisa, Moda Retro e InStyle, consultadas el 04/09/2026), no una política de Dahila. Si querés una prenda con forro, preguntalo al encargar.',
    },

    {
      type: 'image',
      src: '/photos/blog/cowl-neck-top.jpg',
      alt: 'Top COWL NECK tejido a crochet en tono arena, con cuello volcado',
      width: 828,
      height: 1104,
      caption: 'El [top COWL NECK](/tienda/cowl-neck-top), con el cuello volcado que le da el nombre.',
      href: '/tienda/cowl-neck-top',
    },

    { type: 'h2', text: 'Qué color va debajo' },
    {
      type: 'ul',
      items: [
        '**Del mismo tono que el tejido:** el más seguro. La prenda se lee entera y el calado aporta textura sin mostrar lo de abajo.',
        '**Tono piel (el tuyo):** el calado se ve más abierto y liviano. Ojo que "tono piel" es el de tu piel, no un beige genérico.',
        '**Contraste buscado:** un color que dialogue con el tejido, a propósito. Es una decisión de estilo, no un error, siempre que se vea elegido.',
        '**Blanco debajo de un tejido de color:** casi nunca. Se nota a través del calado y se lee como que no había otra cosa.',
      ],
    },

    { type: 'h2', text: 'Y debajo de una falda de crochet' },
    {
      type: 'p',
      text: 'La lógica es la misma, con un par de diferencias. Una falda tejida con calado transparenta más de lo que parece, sobre todo a contraluz o al sol, y además tiene que acompañar el movimiento al caminar.',
    },
    {
      type: 'ul',
      items: [
        '**Una enagua o falda interior ajustada**, en tono nude o del color del tejido. Es la solución clásica y la más prolija.',
        '**Un short o calza corta** del mismo tono, si la falda es de playa o para el día.',
        '**Forro cosido**, si la vas a usar seguido: te olvidás del tema para siempre.',
        '**Evitá lo que tenga costuras marcadas o encaje:** se ve a través del punto.',
      ],
    },

    { type: 'h2', text: 'Según dónde lo vas a usar' },
    {
      type: 'ul',
      items: [
        '**Playa:** sobre la malla, sin nada más. Es el uso para el que el calado está pensado.',
        '**Ciudad de día:** top base del mismo tono, o bralette si el calado es chico.',
        '**Oficina o algo más formal:** top base o body, y por encima un saco o cardigan liso. El tejido aporta la textura; lo demás, liso y estructurado.',
        '**Noche:** un contraste elegido, o un body. Acá el tejido a mano se nota, y es para lucirlo.',
      ],
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Puedo usar un top de crochet sin nada debajo?',
          a: 'Depende del punto. Los de punto cerrado, sí. Los de calado grande dejan ver bastante: es una decisión tuya, no una regla. Si lo querés usar así, elegí un punto más cerrado.',
        },
        {
          q: '¿Qué corpiño va con un top calado?',
          a: 'Uno liso, sin encaje ni costuras gruesas, en tono piel o del color del tejido. Los bralettes sin aro funcionan muy bien porque no marcan líneas a través del punto.',
        },
        {
          q: '¿Una falda de crochet transparenta?',
          a: 'Si es calada, sí, sobre todo al sol. Con una enagua ajustada en tono nude o del color del tejido se resuelve, o pidiéndola con forro.',
        },
        {
          q: '¿Se le puede agregar forro a una prenda que ya tengo?',
          a: 'En general sí, cosiendo una tela liviana por dentro. En una prenda tejida a pedido es más simple pedirlo desde el principio.',
        },
      ],
    },

    {
      type: 'p',
      text: 'Si todavía estás eligiendo el top, en [tops de crochet para verano](/blog/tops-de-crochet-para-verano) está qué fibra y qué punto conviene según el uso.',
    },

    {
      type: 'shopCta',
      title: 'Tops tejidos a mano',
      text: 'En algodón, con el punto que prefieras. Y si lo querés con forro, se teje así desde el principio.',
      href: '/tienda/tops',
      label: 'Ver los tops',
    },
  ],
}
