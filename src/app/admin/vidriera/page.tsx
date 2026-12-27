'use client'

// Vidriera (27/12/2026, pedido de SIAR: "lo de destacadas y todo eso se puede mover desde
// el admin espero"). Lo que se ve primero en el inicio, en la Tienda y en A medida, todo
// en una pantalla. Se guarda en site_settings: no hace falta SQL. Lo que Anush no toca
// sigue como venía, y siempre puede volver atrás.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { notifySiteWideChange } from '@/lib/seo-notify'
import { useUnsavedWarning } from '@/lib/use-unsaved-warning'
import { conBase } from '@/lib/ajustes-base'
import { guardarAjuste } from '@/lib/guardar-ajuste'
import { getYarns, paraEmpezar, type Yarn } from '@/lib/lanas'
import { isReadyToShip, type Category, type Product } from '@/lib/types'
import { DESTACADAS_KEY, LANAS_ARRANQUE_KEY, PORTADA_KEY, SECCIONES_KEY, escribirLista, escribirSecciones, fotosDe, leerLista, leerSecciones, type Elegida } from '@/lib/vidriera'
import { ElegirPrendas, Grilla, Mini, QueFoto } from '@/components/admin/ElegirPrendas'

const CLAVES = [DESTACADAS_KEY, SECCIONES_KEY, PORTADA_KEY, LANAS_ARRANQUE_KEY]
type Datos = { prendas: Product[]; categorias: Category[]; lanas: Yarn[]; guardado: Record<string, string> }

export default function VidrieraPage() {
  const [d, setD] = useState<Datos | null>(null)
  const [falla, setFalla] = useState(false)
  const [sucios, setSucios] = useState<string[]>([])
  useUnsavedWarning(sucios.length > 0)

  const cargar = useCallback(async () => {
    const s = createClient()
    const [p, c, lanas, a] = await Promise.all([
      s.from('products').select('*, category:categories(*), media:product_media(*), sizes:product_sizes(*)').eq('status', 'active').order('sort_order'),
      s.from('categories').select('*').order('sort_order'),
      getYarns(), // las mismas, y con el mismo id, que ve la clienta
      s.from('site_settings').select('key, value').in('key', CLAVES),
    ])
    // Sin leer bien, no se muestra nada para guardar: arriba de una lista vacía se perdía todo.
    if (p.error || c.error || a.error) { setFalla(true); return }
    setD({
      prendas: (p.data ?? []) as Product[], categorias: (c.data ?? []) as Category[],
      lanas,
      guardado: Object.fromEntries(((a.data ?? []) as { key: string; value: string }[]).map((x) => [x.key, x.value])),
    })
  }, [])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar()
  }, [cargar])

  if (falla) return <div role="alert" className="admin-card">No se pudo leer la tienda. Recargá la página y probá de nuevo.</div>
  if (!d) return <div className="admin-loading"><div className="admin-spinner" /></div>

  const hoy = conBase(d.guardado), enVenta = d.prendas.map((x) => x.slug)
  const alGuardar = (clave: string) => (valor: string | null) => setD((x) => { if (!x) return x; const g = { ...x.guardado }; if (valor === null) delete g[clave]; else g[clave] = valor; return { ...x, guardado: g } })
  const comun = (clave: string) => ({ clave, guardado: d.guardado[clave] ?? null, alGuardar: alGuardar(clave), ensucia: (si: boolean) => setSucios((l) => (l.includes(clave) === si ? l : si ? [...l, clave] : l.filter((x) => x !== clave))) })
  // Lo que ya no se vende no se ofrece para ordenar: la web igual lo saltea.
  const vivas = (raw: string | undefined, max: number) => leerLista(raw).filter((x) => enVenta.includes(x.slug)).slice(0, max)

  return (
    <>
      <div className="admin-page-header"><div>
        <h2>Vidriera</h2>
        <p>Lo que se ve primero en la web. Lo que no toques queda como está.</p>
      </div></div>
      <div className="config-grupo">
        <Bloque {...comun(DESTACADAS_KEY)} abierto titulo="Destacadas" dice="Las cuatro primeras abren la Tienda. Las ocho salen en el inicio, en este orden."
          sinTocar="Todavía no las elegiste: en la Tienda abren las cuatro primeras de Productos. Cuando guardes, abren las de acá."
          inicial={vivas(hoy[DESTACADAS_KEY], 8)} escribir={(l) => escribirLista(l)}>
          {(l, cambiar) => <ElegirPrendas prendas={d.prendas} lista={l} cambiar={cambiar} max={8} corte={{ en: 4, dice: 'Hasta acá, en la Tienda y en el inicio. Las que siguen, solo en el inicio.' }} />}
        </Bloque>

        <Bloque {...comun(SECCIONES_KEY)} titulo="Foto de cada sección" dice="Cardigans, Tops y las demás, con su foto, en el inicio y arriba de la Tienda."
          sinTocar="Todavía no las elegiste: en la Tienda va la primera prenda de cada sección."
          inicial={leerSecciones(hoy[SECCIONES_KEY])} escribir={escribirSecciones}>
          {(s, cambiar) => <Secciones d={d} s={s} cambiar={cambiar} />}
        </Bloque>

        <Bloque {...comun(PORTADA_KEY)} titulo="Fotos que pasan en la portada" dice="Van después de la foto grande, una atrás de la otra, con el nombre y el precio de la prenda. Elegí cuál de sus fotos sale."
          inicial={vivas(hoy[PORTADA_KEY], 4)} escribir={(l) => escribirLista(l, true)}>
          {(l, cambiar) => <><ElegirPrendas prendas={d.prendas} lista={l} cambiar={cambiar} max={4} conFoto /><p className="elegidas-tope">La foto grande y sus textos se cambian en <Link href="/admin/configuracion">Configuración</Link>.</p></>}
        </Bloque>

        {d.lanas.length > 0 && <Bloque {...comun(LANAS_ARRANQUE_KEY)} titulo="Lanas para arrancar" dice="Las cuatro que ve quien no sabe de lanas, en A medida, en Lanas y en las notas. Si una no le va a la prenda, ahí no aparece."
          sinTocar="Todavía no las elegiste: van las que más usás."
          inicial={leerLista(d.guardado[LANAS_ARRANQUE_KEY]).filter((x) => d.lanas.some((y) => y.id === x.slug)).slice(0, 4).map((x) => x.slug)}
          deFabrica={paraEmpezar(d.lanas).map((x) => x.yarn.id)} escribir={(l) => l.join(',')}>
          {(l, cambiar) => <Lanas lanas={d.lanas} l={l} cambiar={cambiar} />}
        </Bloque>}
      </div>
      <p className="vidriera-pie">Las prendas de cada nota se eligen en <Link href="/admin/blog">Blog</Link>, y el orden de las secciones en <Link href="/admin/categorias">Categorías</Link>.</p>
    </>
  )
}

function Bloque<T extends unknown[] | Record<string, unknown>>({ clave, titulo, dice, sinTocar, abierto = false, inicial, deFabrica, guardado, escribir, alGuardar, ensucia, children }: {
  clave: string; titulo: string; dice: string; sinTocar?: string; abierto?: boolean
  inicial: T; /** Lo que muestra la web si no eligió nada y no está en `inicial`. */ deFabrica?: T
  guardado: string | null; escribir: (x: T) => string; alGuardar: (valor: string | null) => void; ensucia: (si: boolean) => void
  children: (x: T, cambiar: (x: T) => void) => React.ReactNode
}) {
  const [parte] = useState(() => (guardado === null || Object.keys(inicial).length === 0) && deFabrica ? deFabrica : inicial)
  const [x, setX] = useState<T>(parte), [base, setBase] = useState(() => escribir(parte))
  const [estado, setEstado] = useState<'' | 'guardando' | 'listo'>(''), [error, setError] = useState('')
  const sucio = escribir(x) !== base
  const cambiar = (n: T) => { setX(n); setEstado(''); setError(''); ensucia(escribir(n) !== base) }

  async function guardar(valor: string | null) {
    setEstado('guardando'); setError('')
    const e = await guardarAjuste(createClient(), clave, valor, guardado)
    if (e) { setEstado(''); setError(e); return }
    notifySiteWideChange(); ensucia(false); alGuardar(valor)
    if (valor === null) { window.location.reload(); return }
    setBase(valor); setEstado('listo')
  }

  return (
    <details className="config-sec" open={abierto}>
      <summary><b>{titulo}</b>{sucio && <span>Sin guardar</span>}</summary>
      <p className="vidriera-dice">{dice}{guardado === null && sinTocar && <> {sinTocar}</>}</p>
      {children(x, cambiar)}
      <div className="vidriera-botones">
        <button type="button" className="admin-btn admin-btn-primary" disabled={estado === 'guardando' || (!sucio && guardado !== null)} onClick={() => guardar(escribir(x))}>{estado === 'guardando' ? 'Guardando…' : 'Guardar'}</button>
        {guardado !== null && <button type="button" className="admin-btn admin-btn-secondary" disabled={estado === 'guardando'} onClick={() => { if (confirm(`¿Volver a lo que traía la web en «${titulo}»?`)) guardar(null) }}>Volver a como venía</button>}
        {estado === 'listo' && <span role="status">Listo. En un minuto se ve en la web.</span>}
      </div>
      {error && <p role="alert" className="vidriera-error">{error}</p>}
    </details>
  )
}

function Secciones({ d, s, cambiar }: { d: Datos; s: Record<string, Elegida>; cambiar: (s: Record<string, Elegida>) => void }) {
  const [abre, setAbre] = useState<string | null>(null)
  const ya = d.prendas.filter(isReadyToShip)
  const filas = [...(ya.length ? [{ k: 'ya', nombre: 'Ya tejidas', de: ya }] : []), ...d.categorias.map((c) => ({ k: c.slug, nombre: c.name, de: d.prendas.filter((p) => p.category_id === c.id) }))].filter((f) => f.de.length > 0)
  return (
    <ul className="elegidas-lista">
      {filas.map(({ k, nombre, de }) => {
        const e = s[k], p = d.prendas.find((x) => x.slug === e?.slug) ?? de[0], n = e && p.slug === e.slug ? e.n : 1
        const poner = (slug: string, foto: number) => cambiar({ ...s, [k]: { slug, n: foto } })
        return (
          <li key={k}>
            <Mini src={(fotosDe(p)[n - 1] ?? fotosDe(p)[0])?.url} />
            <span className="elegida-nombre">{nombre}<small>{p.name}</small></span>
            <span className="elegida-botones"><button type="button" className="admin-btn admin-btn-secondary" aria-expanded={abre === k} aria-label={`Cambiar la foto de ${nombre}`} onClick={() => setAbre(abre === k ? null : k)}>{abre === k ? 'Listo' : 'Cambiar'}</button></span>
            {abre === k && <><QueFoto prenda={p} n={n} elegir={(x) => poner(p.slug, x)} /><Grilla prendas={de} cerrar={() => setAbre(null)} tocar={(x) => poner(x.slug, 1)} /></>}
          </li>
        )
      })}
    </ul>
  )
}

function Lanas({ lanas, l, cambiar }: { lanas: Yarn[]; l: string[]; cambiar: (l: string[]) => void }) {
  const mover = (i: number, x: -1 | 1) => { const n = [...l];[n[i], n[i + x]] = [n[i + x], n[i]]; cambiar(n) }
  return (
    <>
      <ol className="elegidas-lista">
        {l.map((id, i) => {
          const y = lanas.find((x) => x.id === id); if (!y) return null
          return (
            <li key={id}>
              <Mini src={y.image_url ?? undefined} />
              <span className="elegida-nombre">{i + 1}. {y.name}{y.colors.length === 0 && <small>No tiene colores cargados.</small>}</span>
              <span className="elegida-botones">
                <button type="button" className="admin-btn admin-btn-secondary" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir ${y.name}`}>↑</button>
                <button type="button" className="admin-btn admin-btn-secondary" disabled={i === l.length - 1} onClick={() => mover(i, 1)} aria-label={`Bajar ${y.name}`}>↓</button>
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => cambiar(l.filter((x) => x !== id))} aria-label={`Quitar ${y.name}`}>×</button>
              </span>
            </li>
          )
        })}
      </ol>
      {l.length < 4
        ? <label className="vidriera-lana">Sumar una lana
          <select value="" onChange={(e) => { if (e.target.value) cambiar([...l, e.target.value]) }}>
            <option value="">Elegí una</option>
            {lanas.filter((y) => !l.includes(y.id)).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
          </select>
        </label>
        : <p className="elegidas-tope">Son 4 como mucho. Para poner otra, quitá una.</p>}
    </>
  )
}
