// El envío por departamento. Los precios salen SIEMPRE de la tabla que Anush carga en su panel
// (E.envios, de lib/envio.ts), la misma que usan la ficha y el carrito: acá no hay ningún precio escrito.
// Este archivo solo sabe dónde queda cada lugar («Punta del Este» es Maldonado) y entiende
// los nombres mal escritos («montebideo», «maldonao», «el 33»).
const llano = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const plata = (n) => '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');

const LUGARES = {
  'Montevideo': 'mvd, mvdeo, mdeo, monte video, capital, pocitos, malvin, cordon, buceo, carrasco, punta carretas, parque rodo, la teja, prado, colon, sayago, union, maroñas, belvedere, paso de la arena, tres cruces, la blanqueada, aguada, ciudad vieja, parque batlle, peñarol, piedras blancas, casavalle, paso molino, lezica, reducto, goes, brazo oriental, jacinto vera, santiago vazquez, punta gorda, capurro, barrio sur',
  'Canelones': 'las piedras, la paz, pando, ciudad de la costa, solymar, lagomar, shangrila, el pinar, pinamar, atlantida, parque del plata, la floresta, salinas, marindia, neptunia, progreso, santa lucia, toledo, sauce, tala, san ramon, san jacinto, migues, montes, barros blancos, colonia nicolich, paso carrasco, joaquin suarez, los cerrillos, san bautista, santa rosa, san luis, aguas corrientes',
  'Maldonado': 'punta del este, punta, san carlos, piriapolis, pan de azucar, la barra, jose ignacio, aigua, punta ballena, manantiales, solanas',
  'Rocha': 'chuy, castillos, lascano, la paloma, la pedrera, punta del diablo, cabo polonio, aguas dulces, valizas, velazquez',
  'Colonia': 'colonia del sacramento, carmelo, nueva helvecia, rosario, juan lacaze, tarariras, nueva palmira, colonia valdense, ombues de lavalle, colonia suiza',
  'San José': 'san jose de mayo, ciudad del plata, libertad, ecilda paullier, delta del tigre, kiyu',
  'Florida': 'sarandi grande, casupa, fray marcos, 25 de mayo, 25 de agosto',
  'Flores': 'trinidad, ismael cortinas',
  'Durazno': 'sarandi del yi, blanquillo, villa del carmen, carlos reyles',
  'Lavalleja': 'minas, jose pedro varela, solis de mataojo, mariscala, batlle y ordoñez, villa serrana',
  'Treinta y Tres': '33, vergara, santa clara de olimar, cerro chato',
  'Cerro Largo': 'melo, rio branco, fraile muerto, isidoro noblia, acegua',
  'Rivera': 'tranqueras, vichadero, minas de corrales',
  'Artigas': 'bella union, tomas gomensoro, baltasar brum',
  'Salto': 'constitucion, belen, daiman, arapey',
  'Paysandú': 'guichon, quebracho, piedras coloradas, porvenir',
  'Río Negro': 'fray bentos, young, nuevo berlin, san javier',
  'Soriano': 'mercedes, dolores, cardona, palmitas, villa soriano, jose enrique rodo',
  'Tacuarembó': 'paso de los toros, san gregorio de polanco, ansina, tambores',
};
const DEPARTAMENTOS = Object.keys(LUGARES);
// Palabras de todos los días: son un lugar solo si vienen después de «a», «en», «soy de»…
const AMBIGUAS = new Set('flores,durazno,florida,salto,colonia,rivera,artigas,rocha,capital,cordon,prado,colon,union,progreso,toledo,sauce,tala,montes,salinas,la paz,la barra,punta,rosario,libertad,trinidad,minas,mercedes,dolores,constitucion,belen,porvenir,castillos,young,reducto,goes,aguada,buceo,tambores,la teja,san luis,palmitas,quebracho,carmelo,velazquez,33,25 de mayo,25 de agosto,mariscala,ansina,cardona,solanas,blanquillo,santa rosa,la paloma,la floresta'.split(','));
const AFUERA = 'argentina, buenos aires, brasil, brazil, porto alegre, chile, paraguay, bolivia, peru, mexico, colombia, españa, italia, estados unidos, eeuu, usa, miami, europa, alemania, francia, exterior, otro pais, fuera del pais, afuera del pais, fuera de uruguay, afuera de uruguay'.split(', ').map(llano);

/** Cómo suena, para juntar «montebideo» con Montevideo y «paisandu» con Paysandú. */
const suena = (t) => llano(t).replace(/ll/g, 'y').replace(/y/g, 'i').replace(/v/g, 'b').replace(/z/g, 's').replace(/c(?=[ei])/g, 's').replace(/qu(?=[ei])|k/g, 'c').replace(/h/g, '').replace(/m(?=[bp])/g, 'n').replace(/([a-z])\1/g, '$1');
const NOMBRES = DEPARTAMENTOS.flatMap((d) => [d, ...LUGARES[d].split(', ')].map((n, i) => ({ d, n: llano(n), s: suena(n), depto: i === 0, largo: llano(n).split(' ').length })));
const MAXIMO = Math.max(...NOMBRES.map((x) => x.largo));
function unaFalta(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const buscar = (frase) => {
  const s = suena(frase);
  return NOMBRES.find((x) => x.n === frase) ?? NOMBRES.find((x) => x.s === s && s.length > 3) ?? (frase.length > 6 ? NOMBRES.find((x) => x.n.length > 6 && x.s[0] === s[0] && unaFalta(s, x.s)) : undefined);
};
const lindo = (n) => n.replace(/(^| )(?!(?:de|del|la|las|los|el|y)(?: |$))([a-zñ])/g, (_, a, b) => a + b.toUpperCase()).replace(/^./, (c) => c.toUpperCase());
const TILDES = { 'Malvin': 'Malvín', 'Atlantida': 'Atlántida', 'Piriapolis': 'Piriápolis', 'Pan de Azucar': 'Pan de Azúcar', 'Aigua': 'Aiguá', 'Colon': 'Colón', 'Cordon': 'Cordón', 'Union': 'Unión', 'Santa Lucia': 'Santa Lucía', 'Parque Rodo': 'Parque Rodó', 'Rio Branco': 'Río Branco', 'Bella Union': 'Bella Unión', 'San Ramon': 'San Ramón', 'Jose Ignacio': 'José Ignacio', 'Guichon': 'Guichón', 'Sarandi del Yi': 'Sarandí del Yí', 'Sarandi Grande': 'Sarandí Grande', 'Ombues de Lavalle': 'Ombúes de Lavalle', 'Casupa': 'Casupá', 'Belen': 'Belén', 'Constitucion': 'Constitución', 'Nuevo Berlin': 'Nuevo Berlín', 'Santiago Vazquez': 'Santiago Vázquez', 'Joaquin Suarez': 'Joaquín Suárez' };
const deMvd = new Set(['mvd', 'mvdeo', 'mdeo', 'monte video', 'capital']);
const nombre = (x) => { if (x.depto || x.n === '33' || deMvd.has(x.n)) return x.d; if (x.n === 'punta') return 'Punta del Este (Maldonado)'; const l = lindo(x.n); return `${TILDES[l] ?? l} (${x.d})`; };
const ANTES = /(?:^| )(?:a|al|en|para|hasta|por|soy de|somos de|es de|vivo en|vive en|estoy en|dpto|departamento|depto|ciudad)(?: (?:el|la))?$/;

/** Los lugares que nombra: [{ d: 'Maldonado', n: 'Punta del Este (Maldonado)' }]. solo: le acabamos de preguntar a dónde va. */
export function lugaresEn(texto, { solo = false } = {}) {
  const t = llano(texto).replace(/[^a-zñ0-9 ]+/g, ' , ').replace(/\s+/g, ' ').trim(), w = t.split(' '), r = [];
  const corta = w.filter((x) => x !== ',').length <= 5 && solo;
  for (let i = 0; i < w.length; i++) for (let k = Math.min(MAXIMO, w.length - i); k > 0; k--) {
    const f = w.slice(i, i + k).join(' '); if (f.includes(',')) continue;
    const x = buscar(f); if (!x) continue;
    const antes = w.slice(Math.max(0, i - 3), i).join(' ');
    if (AMBIGUAS.has(x.n) && !corta && !ANTES.test(antes) && !(r.length && /(?:^| )(?:o|y|e|u|,)(?: a| para)?$/.test(antes)) && !(i === 0 && k === w.length)) continue;
    if (!r.some((y) => y.d === x.d)) r.push({ d: x.d, n: nombre(x) });
    i += k - 1; break;
  }
  return r;
}
export const vaAfuera = (texto) => { const t = ` ${llano(texto).replace(/[^a-zñ ]+/g, ' ').replace(/\s+/g, ' ')} `; return AFUERA.some((x) => t.includes(` ${x} `)) && !/ (barrio|calle) /.test(t); };

/* ---------- la charla ---------- */
const PREGUNTO = /¿A (?:cuál|qué departamento) va\?|¿De qué departamento es\?|Escribime el departamento|Which department is it|Para qual departamento vai/;
export const lePregunte = (M) => PREGUNTO.test(M.filter((m) => m.de === 'ia').at(-1)?.t ?? '') && M.at(-1)?.de === 'ella';
const DICE_ENVIO = /\benvi(o|os|an|as|en|ar|arlo|arla|arme|armelo|armela)\b|\bmand(an|as|en|arlo|arla|armelo|armela|arme)\b|\bdelivery\b|\bdac\b|\bencomienda\b|\bflete\b|\bfrete\b|\bshipping\b|\bship\b/;
const CON_FECHA = /cuando|tarda|demora|a tiempo|antes de|reyes|navidad|fin de ano|manana|\bhoy\b|semana|\bdias?\b|para el \d/;
/** ¿Está preguntando por el envío? Cuenta también «cuánto me sale a Rivera», «¿llegan a Salto?» y el lugar solo, si se lo preguntamos. */
export function hablaDeEnvio(E, M) {
  if (!E?.envios) return false;
  const u = M.filter((m) => m.de === 'ella').at(-1)?.t ?? '', l = llano(u);
  if (DICE_ENVIO.test(l) && !/mandar(me)? a hacer/.test(l) && !(/\bmand(an|as|en|arme)\b/.test(l) && /fotos?|imagen|catalogo|link|mensaje|whatsapp|numero|audio/.test(l) && !/envio/.test(l))) return true;
  const donde = lugaresEn(u, { solo: lePregunte(M) }).length > 0 || vaAfuera(u);
  if (lePregunte(M) && (donde || /^\W*(a |es |para )?(otro|otra|el otro|interior|al interior|no se)\b/.test(l) || SIN_UBICAR.test(l))) return true;
  if (/El envío a |con el envío/.test(M.filter((m) => m.de === 'ia').at(-1)?.t ?? '') && /\b(en total|el total|todo junto|sumado|queda en|quedaria)\b/.test(l)) return true;
  if (!donde) return false;
  // «¿y a Rocha?» justo después de que le dijimos un envío.
  if (/El envío a |El envío sale/.test(M.filter((m) => m.de === 'ia').at(-1)?.t ?? '') && l.split(/\s+/).length <= 7) return true;
  if (/\bllega(n|s)?\b|\bmand[ao]|\bvenden\b|\bentreg/.test(l) && !CON_FECHA.test(l)) return true;
  return /(cuanto|que) (me |te |nos )?(sale|cuesta|cobra[ns]?|saldria|vale)( el envio)? (a|al|hasta|para) /.test(l);
}
const SIN_UBICAR = /^\W*(?:soy de|vivo en|es en|es para|a|en|para) [a-zñ' ]{3,30}\W*$/;
// Lo que puede acompañar a la pregunta sin ser otra pregunta.
const RELLENO = new Set('tal andas d m k t n q x total queda junto sumado gratis es caro gracias shipping how much is to hola holaa buenas buenos dias tardes noches y e o a al el la los las lo le les me te se nos de del en es para por hasta con si no que cual cuanto cuanta sale salen cuesta cobran cobras cobra costo costos precio precios valor vale saldria seria hacen hace hay tienen tenes envio envios envian envias envie enviar enviarlo enviarla enviarmelo enviarme mandan mandas mandarlo mandarla mandarmelo mandarme llega llegan hacer soy somos vivo vive estoy mi casa interior todo pais uruguay departamento departamentos dac gracias porfa favor un una consulta queria quiero saber como mas menos aprox tambien otro otra eso esto esta este ese esa ahi alla aca encomienda delivery flete dale ok bien perfecto che ciudad barrio puede pueden podes hija hermana mama amiga regalo'.split(' '));
/** Solo preguntó por el envío: el programa contesta sin llamar a la IA. */
export function soloEnvio(texto, nombresDePrendas = []) {
  let t = llano(texto).replace(/[^a-zñ0-9 ]+/g, ' ');
  for (const n of nombresDePrendas) t = t.replaceAll(llano(n), ' ');
  const w = t.split(/\s+/).filter(Boolean), usadas = new Set();
  for (let i = 0; i < w.length; i++) for (let k = Math.min(MAXIMO, w.length - i); k > 0; k--) if (buscar(w.slice(i, i + k).join(' '))) { for (let j = 0; j < k; j++) usadas.add(i + j); break; }
  return w.every((x, i) => usadas.has(i) || RELLENO.has(x));
}

const PAGAR_ENVIO = /\b(pag\w+|abon\w+)\b.{0,30}\b(envio|dac)\b|\b(envio|dac)\b.{0,20}\b(pag\w+|abon\w+)\b/;
const TARDA_ENVIO = /\b(tarda|demora|dias)\b.{0,20}\b(envio|en llegar|dac)\b|\benvio\b.{0,14}\b(tarda|demora)\b/;
const UNA_VEZ = 'En el carrito el envío se suma una sola vez, aunque lleves varias.';
const enOtroIdioma = (l) => (/\b(shipping|ship|deliver|how much)\b/.test(l) ? 'en' : /\b(frete|quanto|voces|envia para|ate)\b/.test(l) ? 'pt' : '');
/** Preguntó a quién o cuándo se paga el envío: lo contesta este tema y no el del pago. */
export const pagaEnvio = (t) => PAGAR_ENVIO.test(llano(t));
const enLista = (l) => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
export const rango = (E) => { const v = Object.values(E.envios); return [Math.min(...v), Math.max(...v)]; };
const entre = (a, b) => (a === b ? plata(a) : `entre ${plata(a)} y ${plata(b)}`);
/** suma: lo que sale la prenda de la que hablan, { n, min, max }, o null. */
export function envioTexto(E, M, suma = null) {
  const u = M.filter((m) => m.de === 'ella').at(-1)?.t ?? '', pregunte = lePregunte(M), gratis = E.envio_gratis > 0 ? E.envio_gratis : 0;
  // Una vez por charla alcanza: repetirlo en cada mensaje cansa.
  const yaDijo = /gratis desde/.test(M.filter((m) => m.de === 'ia').at(-1)?.t ?? ''), alPais = gratis && !yaDijo ? `, y es gratis desde ${plata(gratis)}` : '';
  const l0 = llano(u), otro = enOtroIdioma(l0);
  // Lo que la tabla no dice: a quién se le paga y cuánto tarda DAC. Con varias prendas, lo mismo que hace el carrito.
  const aConfirmar = PAGAR_ENVIO.test(l0) ? 'Si el envío lo pagás junto con la prenda o al recibirlo, te lo confirma Anush.' : TARDA_ENVIO.test(l0) ? 'Cuánto tarda en llegar te lo confirma Anush.' : /\bsi (llevo|compro|pido)\b|\bun solo envio\b|\bcada (prenda|una)\b/.test(l0) && !/gratis|regal/.test(l0) ? UNA_VEZ : '';
  const cierra = (r) => (aConfirmar === UNA_VEZ ? { ...r, t: `${UNA_VEZ} ${r.t}` } : aConfirmar ? { ...r, t: `${r.t.replace(/\s*(¿A cuál va|Which department is it going to|Para qual departamento vai)\?$/, '')} ${aConfirmar}`, derivar: true, opciones: [] } : r);
  return cierra(armar());
  function armar() {
  if (vaAfuera(u)) return { t: 'Al exterior también se manda, pero el costo se cotiza aparte: te lo pasa Anush.', derivar: true, opciones: [] };
  let l = lugaresEn(u, { solo: pregunte });
  if (/barat|economic/.test(llano(u)) && !l.length) { const [a] = rango(E); return { t: `El envío más barato es a ${enLista(Object.keys(E.envios).filter((d) => E.envios[d] === a))}: ${plata(a)}${alPais}.`, derivar: false, opciones: [] }; }
  // Lo dijo antes, en cualquier momento de la charla: no se le vuelve a preguntar.
  if (!l.length && !/interior|otro (lado|lugar|departamento)/.test(llano(u))) for (const m of M.filter((x) => x.de === 'ella').slice(0, -1).reverse()) { const x = lugaresEn(m.t).filter(() => /\b(soy|vivo|estoy|somos|vive|envi\w+|mand\w+|lleg\w+|departamento)\b/.test(llano(m.t)) || m.t.trim().split(/\s+/).length <= 4); if (x.length) { l = x; break; } }
  if (!l.length) {
    if (pregunte && SIN_UBICAR.test(llano(u))) return { t: 'Ese lugar no lo ubico. ¿De qué departamento es?', derivar: false, opciones: ['Montevideo', 'Canelones', 'Maldonado', 'Otro'] };
    if (pregunte && /\botr[oa]\b/.test(llano(u))) return { t: 'Escribime el departamento o la ciudad y te digo cuánto sale.', derivar: false, opciones: [] };
    if (/\bcar[oa]\b|carisimo|un monton/.test(l0)) return { t: `El envío cambia según el departamento${gratis ? ` y desde ${plata(gratis)} es gratis` : ''}. Si estás en Montevideo, preguntale a Anush si se puede retirar.`, derivar: true, opciones: [] };
    if (otro) { const [a, b] = rango(E); return { t: otro === 'en' ? `Yes, we ship all over Uruguay. It costs ${entre(a, b).replace('entre', 'between').replace(' y ', ' and ')} depending on the area${gratis ? `, and it's free over ${plata(gratis)}` : ''}. Which department is it going to?` : `Enviamos para todo o Uruguai. Custa ${entre(a, b).replace(' y ', ' e ')} conforme o departamento${gratis ? `, e é grátis a partir de ${plata(gratis)}` : ''}. Para qual departamento vai?`, derivar: false, opciones: ['Montevideo', 'Maldonado', 'Rivera', 'Rocha'] }; }
    if (gratis && /gratis|regal|sin (costo|cargo)/.test(l0)) return { t: `Es gratis desde ${plata(gratis)}. Si no llega a ese monto, sale ${entre(...rango(E))} según el departamento. ¿A cuál va?`, derivar: false, opciones: ['Montevideo', 'Canelones', 'Maldonado', 'Otro'] };
    const interior = /interior/.test(llano(u)), v = interior ? Object.entries(E.envios).filter(([d]) => d !== 'Montevideo').map((x) => x[1]) : rango(E);
    return { t: `${interior ? 'Sí, se manda a todo el interior por DAC. El envío' : 'Se manda a todo Uruguay por DAC. El envío'} sale ${entre(Math.min(...v), Math.max(...v))} según el departamento${alPais}. ¿A cuál va?`, derivar: false, opciones: interior ? ['Canelones', 'Maldonado', 'Colonia', 'Otro'] : ['Montevideo', 'Canelones', 'Maldonado', 'Otro'] };
  }
  l = l.slice(0, 3);
  if (otro && l.length === 1 && E.envios[l[0].d]) return { t: otro === 'en' ? `Shipping to ${l[0].n} is ${plata(E.envios[l[0].d])}${gratis ? `, and it's free over ${plata(gratis)}` : ''}.` : `O envio para ${l[0].n} custa ${plata(E.envios[l[0].d])}${gratis ? `, e é grátis a partir de ${plata(gratis)}` : ''}.`, derivar: false, opciones: [] };
  const falta = l.filter((x) => !E.envios[x.d]), hay = l.filter((x) => E.envios[x.d]);
  if (!hay.length) return { t: `Se manda por DAC, pero el costo a ${enLista(falta.map((x) => x.n))} te lo pasa Anush.`, derivar: true, opciones: [] };
  const p = suma && hay.length === 1 && !falta.length ? suma : null, e = E.envios[hay[0].d];
  if (p && gratis && p.min >= gratis) return { t: `${p.n} ${p.varias ? 'pasan' : 'pasa'} los ${plata(gratis)}, así que el envío a ${hay[0].n} es gratis.`, derivar: false, opciones: [] };
  const mismo = hay.every((x) => E.envios[x.d] === e);
  const sale = mismo && hay.length > 1 ? `El envío sale ${plata(e)} a cada lugar: ${enLista(hay.map((x) => x.n))}` : mismo ? `El envío a ${enLista(hay.map((x) => x.n))} sale ${plata(e)}` : `El envío a ${enLista(hay.map((x) => `${x.n} sale ${plata(E.envios[x.d])}`)).replace(/(, | y )(?=\S)/g, '$1a ')}`;
  const porQue = /por ?que|tan car/.test(l0) && hay.length === 1 ? ` Cambia según el departamento: va de ${plata(rango(E)[0])} a ${plata(rango(E)[1])}.` : '';
  const total = p && !(gratis && p.max >= gratis) ? ` ${p.n} con el envío ${p.varias ? 'quedan' : 'queda'} ${p.min === p.max ? `en ${plata(p.min + e)}` : `entre ${plata(p.min + e)} y ${plata(p.max + e)}, según el talle`}.` : '';
  // Cuánto falta para el envío gratis, si se sabe justo: el mismo empujón que da el carrito.
  const paraGratis = total && gratis && p.min === p.max ? ` Te faltan ${plata(gratis - p.min)} para que el envío sea gratis.` : '';
  return { t: `${sale}${paraGratis ? '' : alPais}.${porQue}${total}${paraGratis}${falta.length ? ` A ${enLista(falta.map((x) => x.n))} te lo pasa Anush.` : ''}`, derivar: falta.length > 0, opciones: [] };
  }
}
