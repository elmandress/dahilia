/**
 * Las preguntas de ejemplo de cada prenda (27/12/2026): lo que se duda antes de comprar
 * y la ficha no contesta de un vistazo. Tres, cortas, para tocar.
 */
export function preguntasDePrenda({ nombre, categoria, talles }: { nombre: string; categoria?: string | null; talles: string[] }): string[] {
  const n = nombre.toLowerCase(), t = talles.map((x) => x.trim().toUpperCase())
  if (!categoria || /tarjeta|gift|\bbox\b/.test(n)) return ['¿Qué trae?', '¿Cuándo llega?', 'Es para regalar']
  if (categoria === 'accesorios') {
    if (/bufanda|cuello|gorr|guante|manguita|calentador|vincha|bandana/.test(n)) return ['¿Pica?', '¿Cómo se lava?', '¿Sirve para regalar?']
    return ['¿Cómo se lava?', '¿Se hace en otro color?', '¿Sirve para regalar?']
  }
  // El talle por el que más se duda es el grande: si está, si le queda; si no, si se lo tejen.
  const grande = t.find((x) => x === 'L' || x === 'XL') ?? (t.includes('M/L') ? 'L' : null)
  return [grande ? `¿Me queda si soy talle ${grande}?` : '¿La tejen en talle L?', '¿Pica?', '¿Da calor?']
}
