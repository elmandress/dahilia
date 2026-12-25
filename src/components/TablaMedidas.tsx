import { ROWS, talleCubre } from '@/components/SizeGuide'

// Los talles de ESTA prenda en centímetros (24/12/2026). El cuerpo sale de la
// tabla que ya usa "¿Qué talle soy?". El ancho y el largo de la prenda los
// carga Anush en Configuración, "medidas:<slug>" = "S:46x52;M:49x54" (ancho x
// largo). Sin cargar, esas columnas no salen; con `medidas_pendientes` = true
// salen marcadas "a confirmar", para ver el lugar antes de tener los números.
export function parseMedidas(raw: string): Map<string, { ancho: string; largo: string }> {
  const m = new Map<string, { ancho: string; largo: string }>()
  for (const parte of raw.split(';')) {
    const r = parte.match(/^\s*([^:]+):\s*([\d.,]+)\s*[x×]\s*([\d.,]+)\s*$/i)
    if (r) m.set(r[1].trim().toUpperCase(), { ancho: r[2], largo: r[3] })
  }
  return m
}

export function TablaMedidas({ talles, medidas, pendientes }: { talles: string[]; medidas: string; pendientes?: boolean }) {
  const prenda = parseMedidas(medidas)
  const conPrenda = prenda.size > 0 || pendientes
  const filas = talles.length > 0 ? talles : ['Único']
  const cuerpo = (t: string) => ROWS.filter((r) => talleCubre(t, r.size))
  const rango = (rs: typeof ROWS, k: 'busto' | 'cadera') => rs.length === 0 ? '' : `${rs[0][k].split('–')[0]}–${rs[rs.length - 1][k].split('–')[1]}`
  const conCuerpo = filas.some((t) => cuerpo(t).length > 0)
  if (!conPrenda && !conCuerpo) return null
  return (
    <table className="tabla-medidas">
      <caption>En centímetros.</caption>
      <thead>
        <tr>
          <th scope="col">Talle</th>
          {conCuerpo && <><th scope="col">Tu busto</th><th scope="col">Tu cadera</th></>}
          {conPrenda && <th scope="col">Ancho y largo de la prenda</th>}
        </tr>
      </thead>
      <tbody>
        {filas.map((t) => {
          const c = cuerpo(t), p = prenda.get(t.toUpperCase())
          return (
            <tr key={t}>
              <th scope="row">{t}</th>
              {conCuerpo && <><td>{rango(c, 'busto')}</td><td>{rango(c, 'cadera')}</td></>}
              {conPrenda && <td>{p ? `${p.ancho} × ${p.largo}` : <em>a confirmar</em>}</td>}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
