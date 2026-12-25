// Muchas clientas escriben apuradas: «kiero un buso q no pike». Esto arregla las
// faltas comunes para que el programa entienda qué prenda, qué lana o qué duda es.
const SIEMPRE = [
  [/\bk(?=[ei])/g, 'qu'], [/\b(?!ok)([a-zñ]+)k(?=[ei])/g, '$1qu'], [/\bk\b|\bq\b|\bqe\b/g, 'que'], [/k(?=[aou])/g, 'c'], [/\bxq\b|\bpq\b|\bporq\b/g, 'porque'], [/\bxa\b|\bpa\b/g, 'para'], [/\bx\b(?= )/g, 'por'], [/\btmb\b|\btb\b/g, 'tambien'],
  [/\bbus(o|os|ito)\b/g, 'buz$1'], [/\bpresio(s?)\b/g, 'precio$1'], [/\btaye(s?)\b|\btalye(s?)\b/g, 'talle$1$2'], [/\bcuant?o (sale|vale) /g, 'cuanto $1 '], [/\baser\b|\baserme\b/g, 'hacer'], [/\bqual\b/g, 'cual'], [/\belij(e|en|es|ir|iste)\b/g, 'elig$1'], [/\be[mn]?[bv]io(s?)\b/g, 'envio$1'], [/\b(?:emb|emv|enb)i(an|as|a|en|ar|arlo|arla|arme|e)\b/g, 'envi$1'], [/\bgrasia/g, 'gracia'], [/\bbolzo/g, 'bolso'], [/\bay\b(?= (en|de|algo|algun|otro|mas|talle))/g, 'hay'],
]
const PALABRAS = 'sweater sueter campera cardigan cardigans chaleco poncho bandana bufanda gorro calentadores cinturon pulsera pulseras choker chocker chockers conjunto bikini pollera vestido manguitas mochila cartera algodon acrilico merino trapillo invierno verano playa fiesta casamiento cumpleaños regalar regalo medida medidas talle talles precio precios envio envios descuento cuotas transferencia tarjeta color colores celeste blanco negro verde rosado bordo marron amarillo naranja turquesa violeta abrigo abrigado abrigue pique lavar lavarropas devolver devolucion cambiar cambio demora tarda retirar comprar encargar encargo busto cadera cintura'.split(' ')
const conocidas = new Set(PALABRAS)
/** ¿Se llega de una a otra con un solo error: una letra de más, de menos, cambiada, o dos dadas vuelta? */
function cerca(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0; while (i < a.length && a[i] === b[i]) i++
  const x = a.slice(i), y = b.slice(i)
  // Una terminación distinta es otra forma de la palabra (rosada, demoran), no una falta.
  if (x.length < 2 && y.length < 2) return x === 'm' && y === 'n'
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}
export function corregir(t) {
  let s = String(t ?? '')
  // Solo toca palabras en minúscula y sin tilde: los nombres propios quedan como están.
  for (const [re, por] of SIEMPRE) s = s.replace(re, por)
  return s.replace(/[a-zñ]{6,}/g, (p) => (conocidas.has(p) ? p : PALABRAS.find((c) => c.length > 5 && c[0] === p[0] && c !== `${p}s` && `${c}s` !== p && cerca(p, c)) ?? p))
}
