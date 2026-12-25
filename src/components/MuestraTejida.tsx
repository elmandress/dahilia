// Una idea de cómo quedarían los colores (24/12/2026): un cuadrado de tejido
// dibujado, liso, a rayas o de cuadraditos, que son las tres cosas que Anush ya
// tejió. Es un dibujo y se dice: la foto de la lana real la manda ella.
export type Dibujo = 'liso' | 'calado' | 'rayas' | 'cuadraditos'
export const DIBUJOS: [Dibujo, string, string][] = [['liso', 'Cerrado', 'Parejo, sin agujeritos'], ['calado', 'Calado', 'Abierto y fresco'], ['rayas', 'A rayas', 'Un color por franja'], ['cuadraditos', 'Cuadritos', 'Los granny, con varios colores']]
/** El punto de cerca, de prendas que Anush ya tejió: Top Roma, Sweater net, Bolso Margot y Chaleco grannys. */
export const FOTO_TEJIDO: Record<Dibujo, string> = { liso: '/pj/h/t-cerrado.webp', calado: '/pj/h/t-calado.webp', rayas: '/pj/h/t-rayas.webp', cuadraditos: '/pj/h/t-cuadraditos.webp' }

/** El dibujo que mejor cuenta esa prenda con esos colores, hasta que ella elija otro. */
export const dibujoPara = (nombre: string, colores: number): Dibujo => (/granny|cuadrad/i.test(nombre) ? 'cuadraditos' : /\bnet\b/i.test(nombre) ? 'calado' : colores > 1 ? 'rayas' : 'liso')

const VACIO = '#E4DACB'
const mezcla = (hex: string, con: number, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + con * k).toString(16).padStart(2, '0')).join('')}`

function Puntos({ cols, filas, de }: { cols: number; filas: number; de: (f: number) => string }) {
  const w = 336 / cols, h = 336 / filas
  return <>{Array.from({ length: filas }, (_, f) => {
    const c = de(f), s = mezcla(c, 0, 0.26), l = mezcla(c, 255, 0.24)
    // Una hilera es un solo trazo repetido: pesa poco y se dibuja de una.
    const v = (dx: number) => Array.from({ length: cols }, (_, i) => {
      const x = i * w + dx, y = f * h, p = (a: number, b: number) => `${(x + w * a).toFixed(1)} ${(y + h * b).toFixed(1)}`
      return `M${p(0.2, 0)}Q${p(0.24, 0.66)} ${p(0.42, 1.06)}M${p(0.8, 0)}Q${p(0.76, 0.66)} ${p(0.58, 1.06)}`
    }).join('')
    const d = v(0)
    return (
      <g key={f} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect x="0" y={f * h} width="336" height={h + 1} fill={s} />
        <path d={d} stroke={s} strokeWidth={w * 0.47} /><path d={d} stroke={c} strokeWidth={w * 0.35} /><path d={d} stroke={l} strokeWidth={w * 0.06} opacity="0.7" transform="translate(-1.2 -1)" />
      </g>
    )
  })}</>
}

/** Red abierta: arcos encadenados, como el Sweater net. */
function Red({ colores }: { colores: string[] }) {
  const p = 28, h = 24
  return (
    <g fill="none" strokeLinecap="round">
      <rect width="336" height="336" fill="#F6F0E6" />
      {Array.from({ length: 15 }, (_, f) => {
        const c = colores[Math.floor(f / 5) % colores.length], dx = f % 2 ? -p / 2 : 0
        const d = Array.from({ length: 14 }, (_, i) => { const x = i * p + dx, y = f * h; return `M${x} ${y}Q${x + p * 0.08} ${y + h * 1.25} ${x + p / 2} ${y + h}Q${x + p * 0.92} ${y + h * 1.25} ${x + p} ${y}` }).join('')
        return <g key={f}><path d={d} stroke={mezcla(c, 0, 0.24)} strokeWidth="8" /><path d={d} stroke={c} strokeWidth="6" /><path d={d} stroke={mezcla(c, 255, 0.3)} strokeWidth="1.2" opacity="0.7" transform="translate(-1 -1)" /></g>
      })}
    </g>
  )
}

function Cuadradito({ x, y, l, colores }: { x: number; y: number; l: number; colores: string[] }) {
  const n = colores.length, vueltas = 4, m = l / 2, paso = (m - 6) / vueltas
  return (
    <g transform={`translate(${x + m} ${y + m})`} strokeLinecap="round">
      <rect x={-m} y={-m} width={l} height={l} fill={mezcla(colores[(vueltas - 1) % n], 0, 0.32)} />
      {Array.from({ length: vueltas }, (_, k) => {
        const r = 6 + paso * (k + 0.5), c = colores[k % n], grupos = k + 1, L = 2 * r
        return [0, 90, 180, 270].map((g) => (
          <g key={`${k}-${g}`} transform={`rotate(${g})`} stroke={c} strokeWidth={paso * 0.3}>
            {Array.from({ length: grupos }, (_, i) => {
              const cx = k === 0 ? 0 : -r + (L * (i + 0.5)) / grupos
              return [-1, 0, 1].map((j) => { const px = cx + j * paso * 0.33; return <line key={`${i}${j}`} x1={px * 0.94} y1={-(r - paso * 0.4)} x2={px} y2={-(r + paso * 0.36)} /> })
            })}
            <path d={`M${-r} ${-(r + paso * 0.42)}H${r}`} stroke={mezcla(c, 255, 0.2)} strokeWidth={paso * 0.17} />
          </g>
        ))
      })}
      <circle r="5" fill={mezcla(colores[0], 0, 0.3)} />
    </g>
  )
}

export function MuestraTejida({ colores, dibujo }: { colores: string[]; dibujo: Dibujo }) {
  const C = colores.length ? colores : [VACIO, mezcla(VACIO, 255, 0.35)]
  return (
    <div className="muestra-marco"><svg viewBox="0 0 336 336" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Dibujo de un tejido con los colores que elegiste" className="muestra-dibujo">
      {dibujo === 'cuadraditos'
        ? <>{Array.from({ length: 9 }, (_, i) => <Cuadradito key={i} x={(i % 3) * 112} y={Math.floor(i / 3) * 112} l={112} colores={C.map((_, j) => C[(j + (C.length > 2 && i % 2 ? 1 : 0)) % C.length])} />)}</>
        : dibujo === 'calado' ? <Red colores={C} /> : <Puntos cols={14} filas={18} de={(f) => (dibujo === 'liso' ? C[Math.floor((f * C.length) / 18)] : C[Math.floor(f / 3) % C.length])} />}
    </svg></div>
  )
}
