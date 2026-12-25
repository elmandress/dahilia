// Lo que el asistente de Dahila sabe de lanas. Sin librerías y sin llamar a nadie.
// La IA no elige de memoria: el programa le pasa las lanas que sirven y por qué, y ella lo cuenta.
// Datos: guia-lanas.json (una línea por lana, hecha con hacer.py) y fibras.json (lo general de cada fibra).
import GUIA from './guia-lanas.json' with { type: 'json' };
import FIBRAS from './fibras.json' with { type: 'json' };
export { GUIA, FIBRAS };
const llano = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const USOS = {
  agua: { q: /bikini|traje de bano|\bmalla\b|nadar|(meter|ba[nñ]ar)\w* (al|en el|en la) (agua|mar)|pileta|piscina/, n: 'algo para el agua', pregunta: '¿Es para meterte al agua o para andar por la playa?' },
  bebe: { q: /\bbebes?\b|recien nacid|ajuar|embaraz|mi nieta?o?\b|\bnen[ea]\b/, n: 'algo para bebé', pregunta: '¿Para qué edad y para qué época?' },
  bolso: { q: /bolso|cartera|\btote\b|morral|monedero|\bbag\b|canasta para/, n: 'un bolso', pregunta: '¿Lo querés rígido, que se pare solo, o blando?' },
  deco: { q: /canasto|cesto|alfombra|posavaso|almohadon|\bdeco|tapiz|individual/, n: 'algo para la casa', pregunta: '¿Lo querés rígido o blando?' },
  gorro: { q: /gorr[oa]|vincha de lana|boina/, n: 'un gorro', pregunta: '¿Te molesta la lana en la frente?' },
  bufanda: { q: /bufanda|cuello\b|chalina|\bchal\b|guante|mitones|calentador/, n: 'una bufanda o algo para el frío', pregunta: '¿Te pica la lana en el cuello?' },
  manta: { q: /manta|cobija|frazada|\bpie de cama/, n: 'una manta', pregunta: '¿Va para usar todos los días o de adorno?' },
  vestido: { q: /vestido|pollera|falda/, n: 'un vestido o una pollera', pregunta: '¿Lo querés con caída, que se mueva, o que marque la forma?' },
  set: { q: /\bsets?\b|conjunto|short|salida de playa/, n: 'un set', pregunta: '¿Es para la playa o para salir?' },
  poncho: { q: /poncho|\bcapa\b|kimono/, n: 'un poncho', pregunta: '¿Para verano o para el frío?' },
  top: { q: /\btops?\b|remera|musculosa|corpino|blusa/, n: 'un top', pregunta: '¿Lo querés más fresco y fluido, o que quede firme?' },
  fiesta: { q: /fiesta|casamiento|egreso|quince|salir de noche|para salir|brill/, n: 'algo de fiesta', pregunta: '¿Con brillo que se note o apenas?' },
  abrigo: { q: /buzo|sweater|sueter|pulover|campera|\bsaco\b|abrig|polar|invierno|frio/, n: 'un buzo o abrigo', pregunta: '¿Lo vas a usar directo sobre la piel o arriba de algo?' },
  entretiempo: { q: /cardigan|chaleco|entretiempo|media estacion|primavera|otono/, n: 'un cardigan o algo de entretiempo', pregunta: '¿Lo querés más para el fresco o para todo el año?' },
  accesorio: { q: /bandana|vincha|choker|chocker|scrunchie|cinturon|accesorio|pulsera/, n: 'un accesorio', pregunta: '¿Con brillo o liso?' },
};
const NO_ES = /\b(no|sin|nada de)\b[^,.;]{0,14}$/;
const dice = (t, re) => { const m = t.match(re); return !!m && !NO_ES.test(t.slice(0, m.index)); };

/** Qué anda buscando, según lo último que escribió ella (o el nombre de la prenda). */
export function entender(texto, antes = '') {
  const u = llano(texto), a = llano(antes);
  // «gorro para bebé»: manda el bebé. «Cardigan para el invierno»: abrigo.
  const ver = (t) => { const l = Object.keys(USOS).filter((k) => dice(t, USOS[k].q)); if (l.includes('entretiempo') && (/invierno|abrig|frio/.test(t))) return 'abrigo'; if (l.includes('poncho') && /invierno|abrig|frio/.test(t)) return 'abrigo'; if (l.includes('bolso') && l.includes('fiesta')) return 'bolso'; if (!l.length && /playa/.test(t)) return 'set'; return l[0] || ''; };
  const t = u + ' ' + a;
  return {
    uso: ver(u) || ver(a),
    pica: /\b(me|le|nos|te) ((re|super|muy|mega|siempre) )*(pica|irrita)|(que )?no (me |le )?(pique|irrite)|piel (muy )?(sensible|delicada)|no (tolero|aguanto|banco|soporto) la lana|sin lana|que no sea lana|picazon|me da (cosa|alergia) la lana/.test(t),
    lava: /lavarropa|facil de lavar|lavar (seguido|facil|mucho)|sin cuidado|no quiero (complic|cuidar)|uso diario|todos los dias/.test(t),
    pura: /lana (100 ?%? ?)?(pura|natural|de verdad|de oveja)|100 ?% lana|\bmerino\b|pura lana/.test(u),
    fresco: /verano|calor|fresc|enero|febrero|liviana/.test(u), frio: /invierno|frio|abrig|julio|\bnieve|calent|calid/.test(u), firme: /peso|rigid|firme|fuerte|aguant|resist|\bpare\b|grande/.test(u),
    brillo: /fiesta|casamiento|egreso|\bquince\b|brill|lurex|metaliz|satin|sedos/.test(u), caida: /caida|fluid|suelt|que se mueva|seda/.test(u),
  };
}

const QUIERE = { top: ['fina', 'media'], set: ['fina', 'media'], vestido: ['fina', 'media'], agua: ['fina', 'media'], abrigo: ['media', 'gruesa'], entretiempo: ['media', 'fina'], bufanda: ['gruesa', 'media'], gorro: ['media', 'gruesa'], manta: ['gruesa', 'muy gruesa'], bebe: ['fina', 'media'], poncho: ['media', 'fina'], fiesta: ['fina', 'media'] };
// Las que Anush usa siempre (lo dejó dicho en el código de la tienda).
const FAVORITAS = [[/^sole\b/i, 16], [/merino/i, 10], [/ecosoft/i, 9]];
const noPica = (o) => FIBRAS[o.p].pica === 'no' && !!o.comp;

/** Hasta tres lanas para lo que pide, de fibras distintas si se puede. q: lo de entender(). filtro(o): por color o por prenda. */
export function elegir(q, { cuantas = 3, filtro, mes = new Date().getMonth() } = {}) {
  if (!q.uso) return []; const verano = mes > 9 || mes < 3, seguras = q.pura && GUIA.some((o) => o.col && o.si.includes(q.uso) && /^toda lana/.test(deQueEs(o)));
  const l = [];
  for (const o of GUIA) {
    const k = o.si.indexOf(q.uso), F = FIBRAS[o.p]; if (k < 0 || !o.col || o.p === 'vellon' || (filtro && !filtro(o))) continue;
    if ((q.pica || q.uso === 'bebe') && !noPica(o)) continue;
    if (q.pura && (!['lana', 'merino', 'alpaca'].includes(o.p) || (seguras && !/^toda/.test(deQueEs(o))))) continue;
    if (q.lava && /sin frotar|lo menos posible|débil/.test(F.lavar)) continue;
    let v = 30 - k * 4 + Math.min(o.col, 40) / 5 + (FAVORITAS.find(([re]) => re.test(o.n))?.[1] || 0);
    if (!o.comp) v -= 14; if (o.p === 'nosabe') v -= 30; if (o.posible) v -= 6; if (!o.g) v -= 5;
    const g = QUIERE[q.uso]; if (g && o.g) v += g[0] === o.g ? 7 : g[1] === o.g ? 5 : -10;
    const calor = q.fresco || ['top', 'set', 'agua', 'vestido'].includes(q.uso), frio = q.frio || ['abrigo', 'bufanda', 'gorro', 'manta'].includes(q.uso);
    if (calor && !q.frio && (o.ep === 'invierno' || /invierno/.test(F.epoca))) v -= o.ep === 'verano' ? 0 : 18;
    if (frio && !q.fresco && (o.ep === 'verano' || F.epoca === 'verano')) v -= 25;
    if (q.uso === 'abrigo' && /^(mitad_lana|lana|merino)$/.test(o.p)) v += 16; if (q.uso === 'abrigo' && o.p === 'poca_lana') v += 9;
    if (/bebe|fiesta|accesorio|poncho/.test(q.uso) && !q.frio && !q.fresco) v += verano === (F.epoca === 'verano') ? 9 : 0; if (q.uso === 'abrigo' && q.frio && o.g === 'gruesa') v += 9; if (q.uso === 'manta' && o.p === 'acrilico') v += 14; if (q.uso === 'bolso' && q.firme) v += o.p === 'trapillo' ? 22 : 0;
    if (/entretiempo|accesorio/.test(q.uso) && /^(algodon|algodon_acrilico|reciclado)$/.test(o.p)) v += 8;
    if (q.brillo) v += o.brillo || /mercerizado|viscosa/.test(o.p) ? 18 : -12; if (q.caida) v += /viscosa/.test(o.p) ? 20 : /felpa|reciclado/.test(o.p) ? -8 : 0;
    if (q.uso === 'bebe' && o.bebe) v += 10; if (q.lava) v += /el más fácil/.test(F.lavar) ? 22 : /^fácil/.test(F.lavar) ? 14 : 0; if (q.uso === 'bolso' && o.p === 'trapillo') v += 6; if (q.lava && o.sinpelotitas) v += 8;
    l.push([v, o]);
  }
  const r = []; while (l.length && r.length < cuantas) { l.sort((a, b) => b[0] - a[0]); const [, o] = l.shift(); r.push(o); for (const x of l) if (x[1].p === o.p) x[0] -= 14; }
  return r;
}

/** De qué es, dicho en palabras y sin porcentajes (el control de la tienda frena los números). */
export function deQueEs(o) {
  if (o.choca) return 'de qué es lo confirma Anush';
  if (!o.comp) return 'la tienda no dice de qué es';
  if (o.de === 'ficha' && o.anush?.includes('cuánta lana lleva')) return 'la ficha dice lana, sin aclarar cuánta';
  const c = [...o.comp.matchAll(/(\d+)\s*%\s*(?:de )?([^,%\d]+)/g)].map((m) => [+m[1], m[2].trim().replace(/^Acr[ií]lico.*/i, 'acrílico').replace(/^Algod[oó]n mercerizado/i, 'algodón mercerizado').toLowerCase()]).sort((a, b) => b[0] - a[0]);
  if (!c.length) return o.comp.toLowerCase().replace('acrilico', 'acrílico').replace('algodon', 'algodón');
  const f = (x) => x.replace(/ \(.*\)/, ''); if (c[0][0] >= 98 || c.length === 1) return c[0][0] >= 98 ? `${/lana|viscosa/.test(c[0][1]) ? 'toda' : 'todo'} ${f(c[0][1])}` : f(c[0][1]);
  if (c.length > 2) return `mezcla de ${c.map((x) => f(x[1])).join(', ').replace(/, ([^,]*)$/, ' y $1')}`;
  const [a, b] = c; return a[0] - b[0] <= 4 ? `mitad ${f(a[1])}, mitad ${f(b[1])}` : b[0] <= 15 ? `${f(a[1])} con un poco de ${f(b[1])}` : `más ${f(a[1])} que ${f(b[1])}`;
}
/** Una lana en un renglón. Con uso, dice por qué sirve para eso y no manda lo que no viene al caso. */
export const renglon = (o, uso = '') => { const F = FIBRAS[o.p], s = F.sirve?.[uso]; if (o.choca) return `${o.i} | ${o.n} | LO CONFIRMA ANUSH: de qué es, si pica y cómo se lava. No lo afirmes vos${o.g ? ` | ${o.g}` : ''}${o.ep ? ` | para ${o.ep}` : ''}`; if (o.p === 'nosabe') return `${o.i} | ${o.n} | la tienda no dice de qué es${o.g ? ` | ${o.g}` : ''}${o.ep ? ` | para ${o.ep}` : ''} | no se sabe si pica ni cómo se lava: la conoce Anush`; return `${o.i} | ${o.n} | ${deQueEs(o)}${o.ojo ? ` (${o.ojo})` : ''}${o.g ? ` | ${o.g}` : ''} | ${s || `abriga ${F.abriga}; caída ${F.cae}`} | pica: ${F.pica} | lavado: ${F.lavar}${o.brillo ? ' | con brillo que se nota' : ''}${o.anush ? ` | LO CONFIRMA ANUSH: ${o.anush.join(' y ')}` : ''}`; };

// Muchas lanas se llaman como palabras comunes (Soft, Free, Luna) o como prendas (Top Duna): solo cuentan si viene hablando de lana.
export function nombradas(texto) {
  const t = llano(texto), r = [];
  // Nombres que también son palabras o personas: piden «lana», «hilo» u «ovillo» justo antes.
  const COMUN = /^(luna|love|free|soft|candy|duna|stella|bella|stone|primavera|aurora|perla|lady|tango|lucia|adriana|natalie|cristina|bianca|amelia|serena|allegra|charm|pinto|bold|fog|caos|vecino|diverso|kitty|boreal|aura|perla|bambu|algodon|macrame|chenille|tibet|superstar|matisse|dynamic|crash|respect|diamante|donut|splash|twist|smile|juliet|rubi|familia|passione|raices|ecological|velvet)$/;
  for (const o of [...GUIA].sort((a, b) => b.n.length - a.n.length)) {
    const n = llano(o.n).replace(/[^a-z0-9ñ ]/g, ' ').trim(); if (n.length < 4) continue;
    const m = new RegExp(`(?<![a-z0-9])${n}(?![a-z0-9])`).exec(t); if (!m || r.some((x) => llano(x.n).includes(n))) continue;
    const antes = t.slice(Math.max(0, m.index - 22), m.index);
    if (/(lana|hilo|hilado|ovillo|algodon|tejer (?:en|con))s?( \w+)? ?(la |el |en |con |de )?$/.test(antes) || (!COMUN.test(n) && (n.includes(' ') || /\b(la|el|en|con|una?|y) $/.test(antes)))) r.push(o);
  }
  return r.slice(0, 3);
}
const PREGUNTA = /\blana|\bhilo|hilado|ovillo|material|de que (es|esta)|algodon|acrilic|\bfibra|\bpic(a|ue)\b|abriga|bambu|viscosa|\bseda\b|trapillo|chenille|merino|se lava|lavarropa|da calor|es fresc|pelotita|encoge/;
const YA = { agua: /mar\b|nadar|pileta|agua/, bebe: /recien|mes(es)?\b|a[nñ]os?\b/, vestido: /caida|suelt|marque|ajustad|firme/, set: /playa|salir/, top: /fresc|firme|fluid|caida/, bufanda: /pic/, gorro: /pic|molest/, abrigo: /pic|piel|arriba de/, bolso: /rigid|firme|bland|peso/, fiesta: /brill/, entretiempo: /todo el ano|lavarr|todos los dias|fresco/, poncho: /verano|frio|noche/, manta: /diari|todos los dias|sillon|adorno/ };
const RESUMEN = 'Ninguna es la mejor para todo: para el frío, lana o mezcla con lana; para el calor, algodón; que caiga, viscosa o bambú; que no pique y se lave fácil, acrílico; bolsos, trapillo.';
const NOMBRES = [['algodon', /algodon/], ['acrilico', /acrilic/], ['merino', /merino/], ['lana', /\blana (comun|pura|natural)|entre (la )?lana|\blana y|y (la )?lana\b/], ['viscosa', /viscosa|bambu|\bseda\b/], ['felpa', /chenille|felpa|terciopelo/], ['trapillo', /trapillo/]];
const general = (k) => { const F = FIBRAS[k]; return `${F.n}: abriga ${F.abriga}; caída ${F.cae}; pica: ${F.pica}; lavado: ${F.lavar}. ${F.ojo}` };
const sinNombre0 = (u, p) => (p?.n ? llano(u).replace(llano(p.n), ' ') : u);
const porque = (o, uso) => { const F = FIBRAS[o.p]; return ['abrigo', 'gorro', 'bufanda', 'manta'].includes(uso) ? `abriga ${F.abriga}` : uso === 'bebe' ? (F.pica === 'no' ? 'puede soltar pelusa' : 'a un bebé le puede picar') : uso === 'bolso' ? 'cede con el peso' : uso === 'agua' ? 'mojada pesa y pierde la forma' : F.pica !== 'no' ? 'es para el frío y sobre la piel puede picar' : 'queda pesada para eso' };

/** Lo que se le agrega a la consulta para Claude, o "" si no viene al caso. M: la charla. o.prenda: la que está mirando ({n,m}). o.medida: true en /encargo. */
export function avisoLanas(M, { prenda, medida, filtro } = {}) {
  const suyos = M.filter((m) => m.de === 'ella').map((m) => m.t), u = suyos.at(-1) || '', antes = suyos.slice(-4, -1).join(' . '), lu = llano(u);
  const dichas = nombradas(u), q = entender(sinNombre0(u, prenda), `${antes} ${prenda?.n || ''}`), propio = entender(sinNombre0(u, prenda)), sinDecirlo = propio.pica || propio.caida || propio.brillo || ['agua', 'bebe', 'manta'].includes(propio.uso);
  if (!dichas.length && !PREGUNTA.test(lu) && !sinDecirlo && !medida) return { texto: '', lanas: [], q };
  // «¿Esta me va a hacer pelotitas?» es sobre la prenda que mira: no se le ofrecen otras.
  const deEsta = prenda && !medida && !propio.uso && !/\botr[ao]s?\b|en que lana|que lana|cual|a medida|encarg|me l[oa] har/.test(lu);
  const l = deEsta ? [] : elegir(q, { filtro }).filter((o) => !dichas.includes(o)), U = USOS[q.uso];
  const p = prenda ? fibraDe(prenda.m) : '', T = [], fib = dichas.length || p ? [] : NOMBRES.filter(([, re]) => re.test(lu)).map(([k]) => k);
  if (p) T.push(`${prenda.n} está hecha en ${prenda.m.toLowerCase().replace(/ ?100 ?%/, '')}. En general, ${general(p)}`);
  if (fib.length && !l.length) T.push(`En general:\n${fib.map(general).join('\n')}`);
  if (/alerg/.test(lu)) { q.pica = true; if (!l.length) T.push(`Sin nada de lana:\n${['algodon', 'acrilico'].map(general).join('\n')}`); }
  if (dichas.length) T.push(`Las que nombró:\n${dichas.map((o) => renglon(o, o.si.includes(q.uso) ? q.uso : '') + (!q.uso ? '' : o.no.includes(q.uso) ? `. NO va para ${U.n}: ${porque(o, q.uso)}` : o.si.includes(q.uso) ? `. Sirve para ${U.n}` : '')).join('\n')}`);
  if (/\busa(s|n)?\b|favorita|preferida/.test(lu)) T.push(`Las que más usa Anush: ${GUIA.filter((o) => /^(Sole|Ecosoft)$/.test(o.n)).map((o) => `${o.n} (${o.i}, ${deQueEs(o)})`).join(' y ')}, y a veces alguna merino.`);
  if (l.length) T.push(`Las que elige el programa para ${U.n}${q.pica ? ', sin nada que pique' : ''} (la primera es la que más conviene):\n${l.map((o) => renglon(o, q.uso)).join('\n')}`);
  if (q.lava) T.push('Todo lo tejido a mano se lava a mano con agua fría y se seca en plano: no prometas lavarropas. Las primeras son las que menos cuidado piden.');
  if (!q.uso && !dichas.length && !fib.length && !deEsta && !/alerg/.test(lu)) T.push(RESUMEN);
  if (!q.uso && !deEsta) T.push('Todavía no dijo para qué prenda es: contestá lo que preguntó y preguntale eso.'); else if (!l.length && !dichas.length && !deEsta) T.push(`No hay una lana segura para ${U.n} con lo que pide: decilo y pasala con Anush.`); else if (!deEsta && !YA[q.uso]?.test(lu)) T.push(`Si falta algo para decidir, preguntá: ${U.pregunta}`);
  return { lanas: [...dichas, ...l], q, texto: `\n\nLANAS${dichas.length + l.length ? ' (código | nombre | de qué es | grosor | por qué | pica | lavado)' : ''}. ${T.join('\n')}\nREGLAS DE LANAS: ${l.length ? 'recomendá una, dos como mucho, de estas y de ninguna otra. ' : 'no nombres otras lanas. '}Contá en criollo para qué le sirve y por qué, y qué tiene en contra si importa. Sin porcentajes ni precios. Si dice LO CONFIRMA ANUSH, eso lo confirma ella. Si tiene poca lana, no la llames lana pura. Alergias: lo confirma Anush. En "lanas" poné los códigos de las que nombraste.` };
}

/** Material de una prenda de la tienda → fibra de la guía. "Lana acrílica" es acrílico. */
export function fibraDe(m) {
  const t = llano(m); if (/trapillo|totora/.test(t)) return 'trapillo'; if (/chenille/.test(t)) return 'felpa'; if (/viscosa|bambu|seda/.test(t)) return /algodon/.test(t) ? 'algodon_viscosa' : 'viscosa';
  const ac = /acril/.test(t), al = /algodon|hilo/.test(t), la = /\blana\b/.test(t.replace(/lana acrilica/g, '')); if (la && ac) return 'mitad_lana'; if (la) return /merino/.test(t) ? 'merino' : 'lana'; if (al && ac && /algodon/.test(t)) return 'algodon_acrilico'; if (ac) return 'acrilico'; if (/mercerizad/.test(t)) return 'mercerizado'; return al ? 'algodon' : '';
}

/** El nombre entero, no un pedazo de otra palabra: «abriga» no es la lana Riga. */
const esta = (f, n) => ` ${llano(f).replace(/[^a-z0-9ñ]+/g, ' ')} `.includes(` ${llano(n).replace(/[^a-z0-9ñ]+/g, ' ').trim()} `);
/** Control del programa sobre lo que escribió la IA: por qué no puede salir, o "". */
export function lanasMal(texto, lanas = []) {
  const F = String(texto).split(/(?<=[.!?])\s+/), ok = new Set(lanas.map((o) => o.i));
  for (const f of F) for (const o of nombradas('lana ' + f).concat(lanas.filter((x) => esta(f, x.n)))) {
    const t = llano(f), P = FIBRAS[o.p].pica; if (/\bno (es|va|sirve|lleva|tiene|la)\b|\bsi (te|sos|tenes)\b/.test(t) && !/no (te )?pica/.test(t)) continue;
    // La ficha de la tienda y la marca dicen cosas distintas: de qué es lo dice Anush, y la frase tiene que nombrarla.
    if (o.choca && !/anush/.test(t) && /poliester|acrilic|algodon|merino(?! ?50)|\bmezcla|\bseda\b|angora|mohair|es de lana|de lana\b|(no|puede|casi no) (te )?pica/.test(t.replace(llano(o.n), ' '))) return `dice de qué es ${o.n}, y eso lo confirma Anush`;
    if (lanas.length && !ok.has(o.i)) return `recomienda ${o.n}, que no estaba en la lista`;
    if (/no (te )?(va a )?pica|cero picazon|no irrita/.test(t) && P !== 'no' && !(o.p === 'merino' && /en general|casi|suele/.test(t))) return `dice que ${o.n} no pica y no se puede asegurar`;
    if (/(pura lana|lana pura|100 ?% lana|toda (de )?lana)/.test(t) && !(o.p === 'lana' && !o.anush) && o.p !== 'merino') return `dice que ${o.n} es lana pura y no lo es`;
    if (/algodon/.test(t) && o.comp && !/algod/i.test(o.comp) && lanas.filter((x) => t.includes(llano(x.n))).length === 1) return `dice que ${o.n} es de algodón y no lo es`;
    if (/\bseda\b/.test(t) && !/no es seda/.test(t)) return `llama seda a ${o.n}`;
  }
  return '';
}
