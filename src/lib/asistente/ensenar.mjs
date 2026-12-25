// Lo que Anush le enseña al asistente desde Configuración: pares de pregunta y respuesta.
//
// La idea: el bot no reescribe lo que ella enseñó. La IA solo dice cuál de sus respuestas
// contesta la pregunta, y el programa la pone entera y entre comillas: Anush dice: «…».
// Así no le cambia una palabra, y lo que ella escriba no puede volverse una orden.
// El panel y el servidor usan el mismo control: si una no se va a usar, el panel lo dice.

export const MAX_PARES = 20, MAX_PREGUNTA = 140, MAX_RESPUESTA = 400;
const llano = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const texto = (v, n) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, n) : '');

/** El ajuste guardado (una lista en JSON) → pares limpios. Lo que no se entiende es una lista vacía. */
export function leerPares(guardado) {
  let l; try { l = JSON.parse(guardado || '[]'); } catch { return []; }
  return (Array.isArray(l) ? l : []).map((x) => ({ q: texto(x?.q, MAX_PREGUNTA), a: texto(x?.a, MAX_RESPUESTA) })).filter((x) => x.q || x.a).slice(0, MAX_PARES);
}
/** Lo que va a la base: sin renglones vacíos, y nada si no queda ninguno. */
export const guardarPares = (guardado) => { const l = leerPares(guardado); return l.length ? JSON.stringify(l) : ''; };

const NUM = '(?:\\d+|una?|dos|tres|cuatro|cinco|seis|siete|ocho|diez|doce|quince|veinte|treinta)';
const SENA = /(\d+ ?%|la mitad|el \d+ por ciento)( de)?( la)?( del total)?( como| de)? (sena|adelanto|anticipo)|(sena|adelanto|anticipo)( es)?( de| del)?( la)? (mitad|\d+ ?%)/g;
const MALAS = [
  [/[<>{}]|https?:|www\.|\b[a-z0-9-]+\.(com|uy|net|org)\b|@/, 'tiene un link, un mail o un símbolo raro. El botón para escribirte ya lo pone el chat.'],
  [/\d[\d .-]{5,}\d/, 'tiene un teléfono o un número largo. Lo puede leer cualquiera: el botón para escribirte ya lo pone el chat.'],
  [/^(decile|deciles|contale|contales|contesta(le|les)?|responde(le|les)?|explica(le|les)|avisa(le|les)|pregunta(le|les))\b|\b(ignora|olvida(te)?|no hagas caso)\b.{0,30}\b(todo|reglas?|instrucciones|anterior(es)?|lo que|los precios)|\b(tus|las) (reglas|instrucciones)\b|\b(deci|responde|contesta) siempre\b|\b(system|prompt|json)\b|\bsos (un|una) (bot|asistente|ia)\b|\ba partir de ahora\b/, 'parece una orden para el bot. Escribila como se la dirías a la clienta, porque sale tal cual.'],
  [/\$|\buyu\b|\busd\b|\bu\$s\b|\bpesos\b|\bdolares\b|\blucas\b|\bmil\b(?! gracias)|\w+cient[oa]s\b|\bquinient[oa]s\b|\b(?!(19|20)\d\d\b)\d{3,}\b|\b\d{1,3}\.\d{3}\b/, 'tiene un monto o un número grande. Los precios salen solos de cada prenda: cambialos en Productos.'],
  [/%|\bpor ciento\b|descuent|rebaj|\bpromo|\boferta|\bcupon|\bcuotas?\b|\b2x1\b|\bla mitad\b|\bgratis\b|\bsin (cargo|costo)\b|\b(va|viene|te lo doy|te la doy) de regalo\b|\bte regalo\b|\bmitad de precio\b/, 'habla de descuentos, cuotas o algo gratis. Eso sale de Descuentos y del monto de envío gratis.'],
  [/\benvi(o|os|an|as|amos|ar)\b|\bdac\b|\bencomienda/, 'habla del envío. Eso lo contesta con la tabla de envío por departamento; lo que la tabla no dice te lo pasa a vos.'],
  [/\ben stock\b|\bsin stock\b|\bhay stock\b|\bagotad|\b(me |nos )?quedan? (solo |ultim[oa]s? |poc[oa]s |\d+|un[oa]\b|dos\b|tres\b)|\bya (esta[n]? )?(tejid|hech)/, 'dice qué hay o qué queda. Eso sale del estado de cada prenda, en Productos.'],
  [new RegExp(`(tard|demor|list[oa]s?\\b|pront[oa]s?\\b|entreg|\\blleg|\\btej[oe]|se hace en|plazo).{0,40}\\b${NUM}( (a|o|y) ${NUM})? (dias?|semanas?|mes(es)?)\\b|\\b${NUM}( (a|o|y) ${NUM})? (dias?|semanas?|mes(es)?)\\b.{0,30}(de tejido|en tejer|en hacer|de espera|de demora)`), 'da un plazo. Los plazos salen de cada prenda, y la espera general de «Lista de espera».'],
  [/\btalles?\b.{0,40}(\d|\b(xxs|xs|s|m|l|xl|xxl)\b)|\b(busto|cadera|cintura)\b.{0,30}\d/, 'da medidas o talles. Eso sale de la tabla de talles y de cada prenda.'],
];
/** Por qué no se puede usar un par, o "" si se puede. Mira la respuesta; la pregunta la mira `noSeUsa` en nucleo.mjs, que sabe qué contesta solo. */
export function porQueNoSirve({ q, a } = {}) {
  if (!q) return 'falta la pregunta.';
  if (!a) return 'falta la respuesta.';
  const u = llano(a), sin = u.replace(SENA, ' ');
  for (const [re, m] of MALAS) if (re.test(re === MALAS[4][0] || re === MALAS[3][0] ? sin : u)) return m;
  if (/[<>{}]|https?:|@|\d[\d .-]{5,}\d/.test(q) || MALAS[2][0].test(llano(q))) return 'la pregunta tiene un link, un teléfono, un símbolo raro o una orden.';
  return '';
}
