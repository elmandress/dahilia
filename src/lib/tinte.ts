// El color de cada prenda de la portada (24/12/2026). Anush lo escribe junto a
// la prenda en Configuración: "slug:foto:fondo-tinta", dos colores sin #.
// Si el par no se lee bien (contraste menor a 4,5) se usa crema con tinta.
export interface Tinte { fondo: string; tinta: string }
export const TINTE_BASE: Tinte = { fondo: '#F6EEE6', tinta: '#1F1A1B' }

const luz = (hex: string): number => {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export function contraste(a: string, b: string): number {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
export function leerTinte(texto: string | undefined): Tinte {
  const m = /^([0-9a-f]{6})-([0-9a-f]{6})$/i.exec((texto ?? '').trim())
  return m && contraste(m[1], m[2]) >= 4.5 ? { fondo: `#${m[1]}`, tinta: `#${m[2]}` } : TINTE_BASE
}
