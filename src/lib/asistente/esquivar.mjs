/**
 * Cuánto tiene que subir Lanita, en px, para no quedar arriba de lo que importa: botones,
 * el nombre y el precio de la prenda. `yo` es su lugar de siempre y `cosas` lo que está a
 * la vista (con top, bottom, left, right). Sube justo hasta despejar. Si para eso se tiene
 * que ir más lejos que `tope`, devuelve null: que decida quien pregunta.
 * @typedef {{top:number,bottom:number,left:number,right:number}} Caja
 * @param {Caja} yo
 * @param {Caja[]} cosas
 * @returns {number | null}
 */
export function esquivar(yo, cosas, { aire = 8, tope = 150 } = {}) {
  let sube = 0
  for (let i = 0; i <= cosas.length; i++) {
    const c = cosas.find((c) => c.left < yo.right && c.right > yo.left && c.top < yo.bottom - sube + aire && c.bottom > yo.top - sube - aire)
    if (!c) return sube
    sube = Math.ceil(yo.bottom - c.top + aire)
    if (sube > tope) return null
  }
  return null
}
