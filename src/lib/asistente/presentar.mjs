// Lo que el chat cuenta de una prenda apenas la mirás: qué es, si está tejida o se teje cuando
// la pedís, y si se puede hacer distinta. Lo arma el programa con los datos de la tienda: no
// gasta IA y no puede inventar. Lo pide AsistenteChat a /api/asistente/prenda/[slug].
import { conTalles, enStock, llano, plazoTexto, prenda } from './nucleo.mjs'

const minuscula = (s) => (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
const punto = (s) => s.trim().replace(/[.\s]+$/, '')

/** { dice, titulo, opciones } o null si esa prenda no está a la venta. E es tiendaPara(). */
export function presentar(E, slug) {
  const p = prenda(E, slug)
  if (!p || p.oculta) return null
  // El box y otros servicios no llevan categoría: de esos no se dice que se tejen a medida.
  const esPrenda = E.cats.some((c) => c[0] === p.c) && !/^box|gift|tarjeta/.test(p.s), talles = conTalles(p)
  const puesta = p.c !== 'accesorios' && !/bufanda|guante|bolso|\bbag\b/.test(llano(p.n)) // lo que se pone en el cuerpo se teje con sus medidas
  // Lo que se ve en la foto, salvo que solo repita el nombre.
  const v = punto(p.v || ''), ve = v && !llano(v).includes(llano(p.n)) ? minuscula(v) : ''
  const m = punto(p.m || ''), hilo = m && !llano(ve).includes(llano(m)) ? `, en ${minuscula(m)}` : ''
  const es = `Estás mirando ${p.n}${ve ? `: ${ve}` : ''}${hilo}.`
  const distinta = puesta ? 'en otro color o con tus medidas' : 'en otros colores'
  const estado = p.agotada
    ? 'Ahora está agotada.'
    : p.medida ? 'Se hace a pedido: elegís la lana, los colores y el talle.'
      : enStock(p) ? (esPrenda ? 'Ya está tejida, en los colores de la foto.' : 'Sale enseguida.')
        : `Se teje cuando la pedís y lleva ${plazoTexto(p)}.`
  const puede = !esPrenda || p.medida ? '' : `${p.agotada || enStock(p) ? 'También te la puede tejer Anush' : 'Se puede hacer'} ${distinta}: el precio te lo pasa ${p.agotada || enStock(p) ? 'ella ' : 'Anush '}antes de empezar.`
  return {
    nombre: p.n,
    dice: [es, estado, puede].filter(Boolean).join(' '),
    titulo: p.agotada ? 'Está agotada. ¿Te ayudo?' : !esPrenda ? '¿Te ayudo con el regalo?' : enStock(p) && !p.medida ? 'Ya está tejida. ¿Dudas?' : 'Se teje para vos. ¿Dudas?',
    opciones: !esPrenda ? ['¿Qué trae?', 'Es para regalar', '¿Cuándo llega?']
      : talles ? ['¿Qué talle soy?', '¿Pica?', 'La quiero en otro color'] : ['La quiero en otro color', '¿Cómo se lava?', 'Es para regalar'],
  }
}
