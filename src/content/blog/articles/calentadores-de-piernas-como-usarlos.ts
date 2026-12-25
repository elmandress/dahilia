import type { Article } from '../types'

// 25/12/2026. "Calentadores" (posición 5, 1 clic de 12), "calentadores
// tejidos" y "calentadores piernas" (posición 1) llegan solo a la ficha. No
// había nota y la ficha no cuenta cómo se usan. Material y usos, de la ficha.
export const article: Article = {
  slug: 'calentadores-de-piernas-como-usarlos',
  title: 'Calentadores de piernas: cómo usarlos con botas, con calzas y en casa',
  metaTitle: 'Cómo usar calentadores de piernas (o polainas)',
  description:
    'Por encima de la bota, con calzas o en casa: cómo ponerte los calentadores para que no se bajen ni acorten la pierna, y con qué calzado quedan mejor.',
  excerpt:
    'Abrigan justo donde entra el frío: entre el pantalón y el zapato. Cómo llevarlos según el calzado y qué hacer para que no se bajen.',
  cluster: 'comprar',
  role: 'support',
  funnel: 'MOFU',
  publishedAt: '2026-12-25',
  hero: {
    src: '/photos/blog/calentadores-con-botas.jpg',
    alt: 'Calentadores tejidos a crochet en chenille rojo, puestos por encima de unas botas marrones',
    position: '50% 60%',
  },
  relatedCategorySlug: 'accesorios',
  relatedProductSlugs: ['calentadores', 'sweater-senda', 'chaleco', 'mini-bufandas'],
  relatedArticleSlugs: [
    'buzos-tejidos-a-mano-como-elegir',
    'regalar-ropa-sin-saber-el-talle',
    'materiales-de-una-prenda-tejida',
  ],
  body: [
    {
      type: 'callout',
      title: 'La versión corta',
      text: 'Con botas cortas, por encima de la caña. Con calzas, arrugados en el tobillo. Con pollera, sobre medias opacas. Los [calentadores de Dahila](/tienda/calentadores) son de chenille, un hilado suave, y se tejen en el color que elijas.',
    },
    {
      type: 'p',
      text: 'También les dicen polainas o medias sin pie. Son un tubo tejido que va del tobillo a media pierna y tapa el hueco por donde entra el frío.',
    },

    { type: 'h2', text: 'Cómo ponértelos según el calzado' },
    {
      type: 'table',
      head: ['Con', 'Cómo van', 'Qué cuidar'],
      rows: [
        ['Botas cortas', 'Por encima, tapando el borde de la caña', 'Que la suela quede libre'],
        ['Championes', 'En el tobillo, arrugados, sobre una calza', 'Que no los pises al caminar'],
        ['Zapatos o mocasines', 'Hasta el empeine, con medias opacas', 'Que sean del tono de la media, si no querés cortar la pierna'],
        ['Pantuflas', 'Sobre el pijama', 'Nada, para eso están'],
      ],
    },
    {
      type: 'image',
      src: '/photos/blog/calentadores-chenille-rojos.jpg',
      alt: 'Par de calentadores tejidos a crochet en chenille rojo, apoyados sobre una tela blanca',
      width: 900,
      height: 1600,
      caption: 'Los [calentadores](/tienda/calentadores), en rojo.',
      href: '/tienda/calentadores',
    },

    { type: 'h2', text: 'Para que no se bajen' },
    {
      type: 'ul',
      items: [
        '**Ponelos sobre algo que agarre.** Una calza o una media opaca los sostiene mejor que la piel o una media de nylon.',
        '**No los estires hasta la rodilla.** Dejalos arrugados en el tobillo: ahí es donde abrigan y donde se quedan quietos.',
        '**Con botas, apoyá el borde de abajo en la caña.** El calzado los frena.',
      ],
    },

    { type: 'h2', text: 'Cómo combinar el color' },
    {
      type: 'p',
      text: 'Del mismo tono que la calza o la bota, alargan la pierna y casi no se notan. De un color fuerte pasan a ser lo que se mira, y ahí conviene que el resto sea liso. Si dudás, repetí el color en otra cosa chica, como una [mini bufanda](/tienda/mini-bufandas).',
    },
    {
      type: 'shopCta',
      title: 'Calentadores tejidos a mano',
      text: 'En chenille y en el color que elijas. Se tejen en Montevideo cuando los pedís y se envían a todo Uruguay.',
      href: '/tienda/calentadores',
      label: 'Ver los calentadores',
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Van por adentro o por afuera de la bota?',
          a: 'De las dos formas. Por afuera tapan el borde de la caña y se lucen. Por adentro abrigan el tobillo, si la bota no te queda justa.',
        },
        {
          q: '¿Se pueden usar con pollera?',
          a: 'Sí, con medias opacas. Con una pollera corta y botas es donde más se lucen.',
        },
        {
          q: '¿Cómo se lavan?',
          a: 'A mano, con agua fría y jabón neutro, sin frotar ni retorcer, y se secan acostados a la sombra. Al chenille le conviene lavarse poco. El paso a paso está en [cómo lavar crochet a mano](/blog/como-lavar-crochet-a-mano).',
        },
        {
          q: '¿Sirven de regalo?',
          a: 'Sí: son de talle único. Más ideas así en [regalar ropa sin saber el talle](/blog/regalar-ropa-sin-saber-el-talle).',
        },
      ],
    },
  ],
}
