'use client'
// Las fotos de la portada. La primera es la de siempre, la del parque. En el
// celular van pasando de a una, dan una sola vuelta y se quedan quietas. En
// compu, después del parque pasan las prendas de a dos (de a una en tablet), a
// la derecha del título, que no se mueve. Se frenan al tocarlas, con el mouse
// encima, y no se mueven si el aparato pide menos movimiento.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'

export interface FotoPase { slug: string; nombre: string; precio: string; foto: string; respaldo?: string; posicion?: string }

const CELU = '(max-width: 720px)', ANCHA = '(min-width: 1100px)', VUELTAS = 2

export function PaseFotos({ fotos }: { fotos: FotoPase[] }) {
  const riel = useRef<HTMLUListElement>(null), toco = useRef(false), encima = useRef(false)
  // `va` es la foto en el celular y el paso en compu (el 0 es el parque solo).
  const [va, setVa] = useState(0), [deA, setDeA] = useState(2)
  const pasos = 1 + Math.ceil((fotos.length - 1) / deA), paso = (i: number) => (i === 0 ? 0 : 1 + Math.floor((i - 1) / deA))
  useEffect(() => {
    const ancha = window.matchMedia(ANCHA), mirar = () => { setDeA(ancha.matches ? 2 : 1); setVa(0) }
    mirar(); ancha.addEventListener?.('change', mirar)
    return () => ancha.removeEventListener?.('change', mirar)
  }, [])
  useEffect(() => {
    const el = riel.current
    if (!el || fotos.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const celu = window.matchMedia(CELU).matches, hasta = celu ? fotos.length : pasos * VUELTAS
    let n = 0
    const t = setInterval(() => {
      if (toco.current || n >= hasta) { clearInterval(t); return }
      if (encima.current) return
      n += 1
      if (celu) el.scrollTo({ left: (n % fotos.length) * el.clientWidth, behavior: 'smooth' })
      else setVa(n % pasos)
    }, celu ? 4200 : 5200)
    return () => clearInterval(t)
  }, [fotos.length, pasos])
  const frenar = () => { toco.current = true }
  return (
    <div className="sim-pase" onPointerEnter={(e) => { if (e.pointerType === 'mouse') encima.current = true }} onPointerLeave={() => { encima.current = false }} onFocus={frenar}>
      <ul ref={riel} onPointerDown={frenar} onWheel={() => { if (window.matchMedia(CELU).matches) frenar() }} onScroll={(e) => { const x = e.currentTarget; if (x.clientWidth && x.scrollWidth > x.clientWidth + 4) setVa(Math.round(x.scrollLeft / x.clientWidth)) }}>
        {fotos.map((f, i) => (
          <li key={f.slug} data-on={paso(i) === va || undefined} data-lado={i ? (i - 1) % 2 : undefined} data-sola={(i % 2 === 1 && i === fotos.length - 1) || undefined}>
            <Link href={f.slug ? `/tienda/${f.slug}` : '/tienda'}>
              <ImagenConRespaldo slug={f.slug} src={f.foto} {...(f.respaldo ? { respaldo: f.respaldo } : {})} alt={f.nombre || 'Prenda de Dahila'} fill quality={82} {...(i === 0 ? { fetchPriority: 'high' as const, loading: 'eager' as const } : {})} sizes={i === 0 ? '100vw' : '(max-width: 720px) 100vw, (max-width: 1099px) 56vw, 33vw'} style={{ objectFit: 'cover', ...(f.posicion ? { objectPosition: f.posicion } : {}) }} />
              {f.nombre && <span className="sim-pase-nombre">{f.nombre} <b>{f.precio}</b></span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="sim-pase-rayas" aria-hidden="true">{fotos.map((f, i) => <i key={f.slug} data-va={i === va || undefined} />)}</div>
      {fotos.length > 1 && (
        <div className="sim-pase-puntos" role="group" aria-label="Fotos de la portada">
          {Array.from({ length: pasos }, (_, i) => <button key={i} type="button" aria-label={`Ver fotos ${i + 1} de ${pasos}`} aria-current={i === va || undefined} onClick={() => { frenar(); setVa(i) }}><i aria-hidden="true" /></button>)}
        </div>
      )}
    </div>
  )
}
