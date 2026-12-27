/** Una hebra de lana a lo largo de una curva: sombra, cuerpo y las vueltitas del torcido. `ref` a los trazos para dibujarla de a poco. */
export function Hilo({ d, color = 'rosa', grueso = 4 }: { d: string; color?: 'rosa' | 'celeste' | 'mostaza'; grueso?: number }) {
  const [oscuro, medio, claro] = { rosa: ['#A34D5F', '#CC6E7D', '#EBA7B1'], celeste: ['#6F9DA7', '#9CC5CF', '#D2E8ED'], mostaza: ['#9A7015', '#C2922A', '#E8C56C'] }[color]
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={oscuro} strokeWidth={grueso + 0.8} />
      <path d={d} stroke={medio} strokeWidth={grueso - 0.4} />
      <path d={d} stroke={claro} strokeWidth={grueso - 1.4} strokeLinecap="butt" strokeDasharray={`${grueso * 0.36} ${grueso * 0.55}`} opacity=".75" />
    </g>
  )
}
