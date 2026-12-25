// Colores para probar cómo quedaría una prenda (24/12/2026). Son nombres que
// cualquiera dice, no una carta de lanas: el tono exacto lo confirma Anush con
// fotos de la lana. El tono de una lana elegida se busca por su nombre.
export const PALETA: [string, string][] = [
  ['Crudo', '#EFE4D0'], ['Blanco', '#FAFAF7'], ['Negro', '#231F20'], ['Rojo', '#B8202F'], ['Bordó', '#6A1A2E'], ['Rosa', '#EDA3B4'], ['Fucsia', '#C22A72'],
  ['Teja', '#A8482A'], ['Mostaza', '#D9A02F'], ['Amarillo', '#F1D36B'], ['Verde', '#5E7B4C'], ['Celeste', '#A9D2DA'], ['Azul', '#274472'], ['Lila', '#B59AC8'], ['Marrón', '#6B4630'],
]
const MAS: [RegExp, string][] = [
  [/natural|marfil|vainilla|manteca|crema|ecru|hueso/, '#EFE4D0'], [/fucsia|magenta|chicle/, '#C22A72'], [/bord|vino|cereza|granate/, '#6A1A2E'], [/coral|salmon/, '#E8836B'], [/naranja|teja|terracota|ladrillo|zanahoria/, '#BE5A2B'],
  [/mostaza|ocre|oro|dorad/, '#CF9A35'], [/amarill|limon|maiz/, '#F1D36B'], [/oliva|musgo|militar/, '#6A6B3A'], [/menta|agua|turquesa|aqua/, '#8CCDBF'], [/verde/, '#5E7B4C'], [/celeste|cielo|bebe/, '#A9D2DA'], [/marino|noche/, '#1E2A48'], [/azul|francia|jean|petroleo/, '#2F5590'],
  [/lila|lavanda|malva/, '#B59AC8'], [/viole|purpur|uva|ciruela/, '#5D3A72'], [/rosa|rosad/, '#EDA3B4'], [/rojo|roja|carmin/, '#B8202F'], [/chocolate|marron|cafe|habano|tabaco/, '#6B4630'], [/beige|arena|camel|tostad|avellana|nude/, '#CDAE87'], [/gris|plata|perla|topo|humo|plomo/, '#A8A3A0'], [/negr/, '#231F20'], [/blanc/, '#FAFAF7'],
]
/** El color aproximado de un nombre, o null si no se reconoce. */
export function tonoDe(nombre: string): string | null {
  const n = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return PALETA.find(([p]) => p.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === n)?.[1] ?? MAS.find(([re]) => re.test(n))?.[1] ?? null
}
