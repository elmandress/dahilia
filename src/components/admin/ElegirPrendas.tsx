'use client'

// Elegir prendas con foto, ordenarlas y, si hace falta, decir cuál de sus fotos va.
// Lo usan Vidriera y Blog. Pensado para el celu: botones de 44 y nada de arrastrar.
import { useState } from 'react'
import Image from '@/components/ui/Foto'
import type { Product } from '@/lib/types'
import { fotosDe, type Elegida } from '@/lib/vidriera'

const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function Mini({ src }: { src?: string }) {
  return <span className="mini">{src && <Image src={src} alt="" fill quality={82} sizes="96px" style={{ objectFit: 'cover' }} />}</span>
}

/** La grilla para tocar una prenda, con buscador. */
export function Grilla({ prendas, tocar, cerrar }: { prendas: Product[]; tocar: (p: Product) => void; cerrar: () => void }) {
  const [q, setQ] = useState('')
  const ver = prendas.filter((p) => llano(p.name).includes(llano(q.trim())))
  return (
    <div className="elegir-grilla">
      <div className="elegir-buscar">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar una prenda" aria-label="Buscar una prenda" />
        <button type="button" className="admin-btn admin-btn-secondary admin-junto-campo" onClick={cerrar}>Cerrar</button>
      </div>
      <ul>{ver.map((p) => <li key={p.slug}><button type="button" onClick={() => tocar(p)}><Mini src={fotosDe(p)[0]?.url} />{p.name}</button></li>)}</ul>
      {ver.length === 0 && <p>No hay ninguna con ese nombre.</p>}
    </div>
  )
}

/** Las fotos de una prenda: se toca la que va. */
export function QueFoto({ prenda, n, elegir }: { prenda: Product; n: number; elegir: (n: number) => void }) {
  const fotos = fotosDe(prenda)
  if (fotos.length < 2) return null
  return (
    <div className="que-foto" role="group" aria-label={`Qué foto de ${prenda.name} va`}>
      {fotos.slice(0, 8).map((f, i) => <button key={f.id ?? f.url} type="button" aria-pressed={Math.min(n, fotos.length) === i + 1} aria-label={`Foto ${i + 1}`} onClick={() => elegir(i + 1)}><Mini src={f.url} /></button>)}
    </div>
  )
}

export function ElegirPrendas({ prendas, lista, cambiar, max, conFoto = false, corte }: {
  /** Las que están a la venta. */
  prendas: Product[]; lista: Elegida[]; cambiar: (l: Elegida[]) => void; max: number; conFoto?: boolean
  /** Después de cuántas va la raya, y qué dice. */
  corte?: { en: number; dice: string }
}) {
  const [suma, setSuma] = useState(false)
  const mover = (i: number, d: -1 | 1) => { const l = [...lista];[l[i], l[i + d]] = [l[i + d], l[i]]; cambiar(l) }
  return (
    <>
      <ol className="elegidas-lista">
        {lista.map((x, i) => {
          const p = prendas.find((y) => y.slug === x.slug), nombre = p?.name ?? x.slug
          return (
            <li key={x.slug}>
              <Mini src={p && (fotosDe(p)[x.n - 1] ?? fotosDe(p)[0])?.url} />
              <span className="elegida-nombre">{i + 1}. {nombre}{!p && <small>Ya no está a la venta: no se muestra.</small>}</span>
              <span className="elegida-botones">
                <button type="button" className="admin-btn admin-btn-secondary" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir ${nombre}`}>↑</button>
                <button type="button" className="admin-btn admin-btn-secondary" disabled={i === lista.length - 1} onClick={() => mover(i, 1)} aria-label={`Bajar ${nombre}`}>↓</button>
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => cambiar(lista.filter((y) => y !== x))} aria-label={`Quitar ${nombre}`}>×</button>
              </span>
              {conFoto && p && <QueFoto prenda={p} n={x.n} elegir={(n) => cambiar(lista.map((y) => (y === x ? { ...x, n } : y)))} />}
              {corte && i + 1 === corte.en && lista.length > corte.en && <p className="elegidas-corte">{corte.dice}</p>}
            </li>
          )
        })}
      </ol>
      {suma
        ? <Grilla prendas={prendas.filter((p) => !lista.some((x) => x.slug === p.slug))} cerrar={() => setSuma(false)} tocar={(p) => { cambiar([...lista, { slug: p.slug, n: 1 }]); if (lista.length + 1 >= max) setSuma(false) }} />
        : lista.length < max
          ? <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setSuma(true)}>Sumar una prenda</button>
          : <p className="elegidas-tope">Son {max} como mucho. Para poner otra, quitá una.</p>}
    </>
  )
}
