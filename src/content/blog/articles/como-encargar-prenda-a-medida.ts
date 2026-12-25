import type { Article } from '../types'

export const article: Article = {
  slug: 'como-encargar-prenda-a-medida',
  title: 'Mandar a tejer una prenda: cómo se encarga',
  // 25/12/2026: "tejedoras en uruguay", "tejedoras por encargo" y "tejidos
  // uruguay" no tenían una página que lo dijera con esas palabras.
  metaTitle: 'Mandar a tejer una prenda en Uruguay: cómo se encarga',
  description:
    'Qué llevar pensado, cómo se eligen la lana y el talle, y qué preguntar antes de confirmar. Se teje a mano en Montevideo y se envía a todo Uruguay.',
  excerpt:
    'Encargar una prenda tejida para vos es más simple de lo que parece. Lo que sí conviene es llegar con la información ordenada.',
  cluster: 'a-medida',
  role: 'pillar',
  funnel: 'BOFU',
  publishedAt: '2026-08-31',
  updatedAt: '2026-12-25',
  hero: {
    src: '/photos/blog/anush-dahila-crochet.jpg',
    alt: 'Anush, la tejedora detrás de Dahila',
    position: '50% 30%',
  },
  relatedCategorySlug: 'cardigans',
  relatedProductSlugs: ['cardigan-3-4', 'set-brisa', 'top-lagom'],
  relatedArticleSlugs: ['comprar-crochet-en-uruguay', 'cuanto-cuesta-una-prenda-tejida-a-mano'],
  body: [
    {
      type: 'p',
      text: 'Una prenda a medida no es un servicio de lujo ni algo reservado para ocasiones especiales: en un taller que teje a mano, es simplemente la forma natural de trabajar. La prenda se empieza cuando vos la pedís, así que hacerla con tus medidas y tus colores no cambia el proceso.',
    },
    { type: 'callout', title: 'La versión corta', text: 'En la sección [A medida](/encargo) elegís la prenda (o subís una foto de referencia), la lana, los colores y tu talle o tus medidas. Te paso precio y plazo sin compromiso y, antes de empezar, te confirmo los colores con fotos de la lana real. Se teje tu prenda y coordinamos entrega y pago por WhatsApp.' },
    {
      type: 'p',
      text: 'Lo que sí ayuda es llegar con la información ordenada. Con esto alcanza.',
    },

    { type: 'h2', text: 'Qué necesitás tener a mano' },
    {
      type: 'ul',
      items: [
        '**Qué prenda querés.** Un cardigan, un top, un set, o algo distinto. No hace falta que tengas el modelo exacto: alcanza con la idea.',
        '**Una referencia visual.** Una foto de algo parecido, una captura, o una prenda tuya que te guste cómo te queda. Es lo que más rápido nos pone de acuerdo.',
        '**Tu talle aproximado**, y mejor todavía, medidas reales en centímetros.',
        '**Para cuándo la querés.** Si hay una fecha (un viaje, un cumpleaños), decila desde el principio.',
        '**Colores o clima de color** que te gusten. Si ya miraste las [lanas](/lanas), mejor: elegís ahí mismo.',
      ],
    },
    {
      type: 'callout',
      title: 'La medida que más sirve',
      text: 'No te midas el cuerpo: medí una prenda tuya que te quede como querés, apoyada en plano y sin estirar. Ancho de pecho de costura a costura, largo total y largo de manga. Esos tres números valen más que cualquier talle de etiqueta.',
    },

    { type: 'h2', text: 'Cómo es el proceso' },
    {
      type: 'steps',
      items: [
        {
          title: 'Contás qué tenés en mente',
          text: 'Desde la sección [A medida](/encargo) o directamente por WhatsApp. En el formulario elegís la prenda (o subís una foto de lo que querés), la lana, los colores y tu talle, y contás los detalles: para qué la querés, el largo, para cuándo.',
        },
        {
          title: 'Te paso precio y plazo',
          text: 'Modelo, materiales y precio. Sin compromiso: es una propuesta, no una compra. Si algo no cierra, se ajusta.',
        },
        {
          title: 'Confirmamos los colores',
          text: 'Elegís lana y colores en el formulario, con las fotos de cada ovillo. Antes de empezar te confirmo los colores con fotos de la lana real, porque en pantalla siempre varían un poco.',
        },
        {
          title: 'Se teje tu prenda',
          text: 'Cuando confirmás, empiezo. Te aviso cuando arranco y cuando está lista.',
        },
        {
          title: 'Coordinamos entrega y pago',
          text: 'Por WhatsApp, igual que el resto. Envío a todo Uruguay; al exterior, bajo consulta.',
        },
      ],
    },

    { type: 'h2', text: 'Cuánto demora' },
    {
      type: 'p',
      text: 'Depende del modelo: no es lo mismo una bufanda que un cardigan de veinte horas de tejido, y también influye cuántos encargos haya en cola en ese momento. Por eso el plazo se acuerda al principio, cuando te paso la propuesta, y no después.',
    },
    {
      type: 'p',
      text: 'Si tenés una fecha, decila en el primer mensaje. Es la información que más cambia la respuesta.',
    },

    { type: 'h2', text: 'Lo que conviene saber antes de confirmar' },
    {
      type: 'p',
      text: 'Una prenda a medida se teje para vos, con tus números. Por eso insisto tanto con las medidas al principio y te acompaño durante todo el proceso: cada detalle se confirma antes de dar la primera puntada, para que no haya sorpresas al final.',
    },
    {
      type: 'quote',
      text: 'Media hora extra hablando de medidas al principio evita el único problema que no tiene arreglo al final.',
    },

    { type: 'h2', text: '¿Conviene a medida o comprar algo ya tejido?' },
    {
      type: 'p',
      text: 'Si lo que viste en la [tienda](/tienda) te sirve tal cual y hay stock, comprarlo es más rápido y más simple. El encargo a medida tiene sentido cuando:',
    },
    {
      type: 'ul',
      items: [
        'Ninguna medida estándar te queda bien.',
        'Querés un color que no está en la foto.',
        'Tenés en mente un modelo que no está en la tienda.',
        'Es un regalo y querés que sea específicamente para esa persona.',
      ],
    },

    { type: 'h2', text: 'Preguntas frecuentes' },
    {
      type: 'faq',
      items: [
        {
          q: '¿Tengo que pagar algo para pedir el presupuesto?',
          a: 'No. Armás tu encargo y te paso modelo, materiales y precio sin compromiso. Recién si confirmás, se empieza a tejer.',
        },
        {
          q: '¿Puedo mandar una foto de lo que quiero?',
          a: 'Sí, y es lo más útil que podés hacer. Una imagen de referencia acorta muchísimo la conversación.',
        },
        {
          q: '¿Puedo elegir la lana?',
          a: 'Sí: en el formulario ves todas las lanas, separadas por tipo y con sus colores (también están en [Lanas](/lanas)). Si no sabés cuál, te aconsejo.',
        },
        {
          q: '¿Hacés encargos para enviar al exterior?',
          a: 'Bajo consulta. Escribime y vemos costos y plazos según el destino.',
        },
        {
          q: '¿Me avisás cómo va?',
          a: 'Sí. Te aviso cuando empiezo y cuando está lista. Si dejás tu mail en el formulario, te llegan también los cambios de estado del encargo.',
        },
      ],
    },

    {
      type: 'shopCta',
      title: 'Contame qué tenés en mente',
      text: 'Sin compromiso: elegís prenda, lana, colores y talle, y te contesto con precio y plazo.',
      href: '/encargo#armar',
      label: 'Armar mi encargo',
    },
  ],
}
