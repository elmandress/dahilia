// En las notas del blog, en el celular, la columna de texto empieza a 24 px del
// borde: el ovillo entero (84 px) siempre cae sobre las primeras palabras. Ahí
// queda asomado en ese margen, y sale entero cuando abajo hay una foto o aire.

export type Caja = { left: number; top: number; right: number; bottom: number }

/** Cuánto se corre para quedar asomado: el dibujo termina en 18 px y el cartelito "IA" en 22. */
export const ASOMADO = -64

/** Las notas y la página que las junta: en las dos el texto empieza en el margen. */
export const esNota = (ruta: string) => /^\/blog(\/|$)/.test(ruta)

export const sePisan = (a: Caja, b: Caja) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom

/** ¿Hay letras de la nota (o del pie) dentro de `zona`? Mira los renglones, no las cajas: el aire no cuenta. */
export function hayTexto(zona: Caja, raices: Iterable<Element>): boolean {
  for (const raiz of raices) {
    if (!sePisan(raiz.getBoundingClientRect(), zona)) continue
    const paseo = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
    for (let n = paseo.nextNode(); n; n = paseo.nextNode()) {
      if (!n.nodeValue?.trim()) continue
      const papa = n.parentElement
      if (!papa || papa.closest('script, style, .ov1') || !sePisan(papa.getBoundingClientRect(), zona)) continue
      const r = document.createRange()
      r.selectNodeContents(n)
      // Las letras escondidas para lectores de pantalla miden 1 px.
      for (const c of r.getClientRects()) if (c.width > 2 && c.height > 2 && sePisan(c, zona)) return true
    }
  }
  return false
}
