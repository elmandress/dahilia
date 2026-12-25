/** Una hebra de lana a lo largo de una curva: sombra, cuerpo y las vueltitas del torcido. `ref` a los trazos para dibujarla de a poco. */
export function Hilo({ d, color = 'rosa', grueso = 4, puntadas }: { d: string; puntadas?: boolean; color?: 'rosa' | 'celeste' | 'mostaza'; grueso?: number }) {
  const [oscuro, medio, claro] = { rosa: ['#A34D5F', '#CC6E7D', '#EBA7B1'], celeste: ['#6F9DA7', '#9CC5CF', '#D2E8ED'], mostaza: ['#9A7015', '#C2922A', '#E8C56C'] }[color]
  // Cosido: 8 px de hebra y 7,6 de tela. Torcido: rayitas cruzadas, como la lana.
  const p = puntadas ? '8 7.6' : undefined
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={oscuro} strokeWidth={grueso + 0.8} strokeDasharray={p} />
      <path d={d} stroke={medio} strokeWidth={grueso - 0.4} strokeDasharray={p} />
      <path d={d} stroke={claro} strokeWidth={grueso - 1.4} strokeLinecap="butt" strokeDasharray={puntadas ? '1.4 2 1.4 2 1.4 7.4' : `${grueso * 0.36} ${grueso * 0.55}`} opacity=".75" />
    </g>
  )
}
