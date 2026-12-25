// Cómo se arma un encargo en la página A medida nueva. Son preguntas sobre la página, no sobre gustos:
// las contesta el programa con lo que la página tiene de verdad, en el momento y sin gastar en la IA.
const llano = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Los colores que A medida deja marcar sin haber elegido lana: los mismos de lib/hebras.ts (lo controla una prueba). */
export const COLORES_SIN_LANA = 'Crudo,Blanco,Negro,Rojo,Bordó,Rosa,Fucsia,Teja,Mostaza,Amarillo,Verde,Celeste,Azul,Lila,Marrón'.split(',');
const PIDE = /\b(que|puedo|podria|puede|se puede|dejan|como|donde|cual es|que (tengo|hay) que|quien|cuantos?|hasta cuantos|tengo que|hay que|ayuda\w*|ayudas|es posible)\b|\?/;
const CASOS = [
  // [de qué habla, qué se contesta, opciones para tocar]
  [/(tengo|hay|hace falta|necesito) (que )?(saber|entender) (algo )?(de|sobre) (lanas?|hilos?|crochet|tejido|tejer)/, 'No hace falta saber nada. Contame qué querés y para cuándo lo vas a usar, y te digo qué lana le va. ¿Qué te gustaría que te teja?', []],
  [/\bguard(ar|arlo|o|a)\b.{0,40}(encargo|despues|luego|otro dia|mas tarde|pedido|armado)|seguir(lo)? (despues|otro dia|mas tarde|luego)|dejarlo (para|por) (despues|la mitad)/, 'Sí. En A medida, al final, está “Guardarlo para después”: queda en ese mismo celular y seguís donde lo dejaste. Si habías puesto una foto, hay que sumarla de nuevo.', []],
  [/(cuantos|varios|mas de un|dos|tres|combinar|mezclar)( \w+)? ?colores|colores.{0,20}(combinar|mezclar)/, 'Hasta tres. En A medida los elegís viendo la hebra de cada color. ¿En qué colores lo pensabas?', []],
  [/(que|cuales|tipos? de|elegir el|elijo el) (punto|puntos|tejido|tejidos|tramas?)\b.{0,25}(hay|tienen|tenes|son|puedo|se puede)|(elegir|elijo|elige|cambiar).{0,14}\b(punto|tejido|trama)\b/, 'Podés elegir entre cerrado, calado, a rayas o cuadraditos, con una foto de cada uno. ¿Lo querés abrigado o más fresco?', ['Abrigado', 'Más fresco']],
  [/(elijo|elegir|elige|eligen|elegis|escoger|escojo|traer|llevar).{0,24}\b(lanas?|hilos?|hilados?|material|materiales)\b|\b(lanas?|hilos?)\b.{0,24}(elijo|elegir|la elige|quien elige|las? veo|las? puedo ver)/, 'La lana la elegís vos: en A medida tocás “La elijo yo” y las ves todas con foto, grosor y precio. Si dudás te ayudo, y si no la elegís ahora la ves después con Anush. ¿Para qué la querés?', ['Que abrigue', 'Que no pique', 'Para el verano']],
  [/(como|que tengo que|que hay que|pasos|donde).{0,30}(encarg\w+|a medida|personaliz\w+|pedir (uno|una|algo))|(ayud\w+|arm\w+).{0,20}(encargo|a medida|armarlo|pedido)|(encargo|a medida).{0,30}(ayud\w+|armarlo|como (es|funciona|se hace))/, 'Se arma de a un paso: de dónde partís, la lana, el tejido y hasta tres colores, y tu talle o tus medidas. Después Anush te pasa precio y plazo antes de empezar. ¿De dónde partimos?', ['Tengo una foto', 'Algo de la tienda', 'Tengo una idea']],
];
/** La respuesta, o null si no pregunta por cómo se arma. */
export function comoSeArma(E, texto, { nombra = false } = {}) {
  if (!E?.medidaNueva || nombra) return null;
  const l = llano(texto); if (l.split(/\s+/).length > 16 || !PIDE.test(l) || /cuanto (sale|cuesta|vale|demora|tarda)|precio|\bpica|\blava|\bpropi[ao]s?\b|\bmi (lana|hilo)|tengo (lana|hilo)/.test(l)) return null;
  const c = CASOS.find(([re]) => re.test(l));
  return c ? { t: c[1], opciones: c[2] } : null;
}
