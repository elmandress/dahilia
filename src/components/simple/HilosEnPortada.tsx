'use client'
import { useState } from 'react'
import Link from 'next/link'
import { HEBRAS } from '@/lib/hebras'
import { Hebra } from '@/components/Hebra'
import { MuestraTejida, dibujoPara } from '@/components/MuestraTejida'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import { track } from '@/lib/analytics'

const MAX = 3, EJEMPLO = ['Rosa', 'Crudo']
const tono = (c: string) => HEBRAS.find((h) => h.nombre === c)?.hex ?? '#E6DCCF'
const enFrase = (l: string[]) => l.join(', ').replace(/, ([^,]*)$/, ' y $1').toLowerCase()

export interface PrendaFranja { slug: string; nombre: string; foto: string }

/** "¿Te gustó una prenda, pero en otro color?" (25/12/2026). Primero la prenda,
 *  con su foto, y después los colores: al revés no se entendía de qué se hablaba.
 *  Al lado, la prenda como está en la tienda y un dibujo del tejido con lo que va
 *  tocando. Todo viaja al encargo, donde solo falta el talle. */
export function HilosEnPortada({ prendas }: { prendas: PrendaFranja[] }) {
  const [cual, setCual] = useState(prendas[0]?.slug ?? '')
  const [suyos, setSuyos] = useState<string[]>([])
  const prenda = prendas.find((p) => p.slug === cual) ?? prendas[0]
  if (!prenda) return null
  const tocar = (c: string) => { if (!suyos.length) track('franja_color', { color: c }); setSuyos((x) => (x.includes(c) ? x.filter((y) => y !== c) : x.length >= MAX ? [...x.slice(1), c] : [...x, c])) }
  const ve = suyos.length ? suyos : EJEMPLO
  const q = new URLSearchParams([['desde', prenda.slug], ...suyos.map((c) => ['color', c])])
  return (
    <section className="sim-ancho">
      <div className="sim-medida" aria-labelledby="sim-medida-t">
        <div className="sim-medida-col">
          <div className="sim-medida-texto">
            <h2 id="sim-medida-t">¿Te gustó una prenda, pero en otro color?</h2>
            <p>Elegí cuál y tocá los colores. Te la tejo en tu talle, y antes te paso precio y plazo por WhatsApp.</p>
          </div>
          <div className="sim-medida-queda">
            <figure>
              <span className="sim-medida-foto"><ImagenConRespaldo slug={prenda.slug} src={prenda.foto} alt={prenda.nombre} fill quality={82} sizes="(max-width: 720px) 45vw, 260px" style={{ objectFit: 'cover' }} /></span>
              <figcaption><strong>{prenda.nombre}</strong>como está en la tienda</figcaption>
            </figure>
            <figure>
              <MuestraTejida colores={ve.map(tono)} dibujo={dibujoPara(prenda.nombre, ve.length)} />
              <figcaption aria-live="polite"><strong>{suyos.length ? `En ${enFrase(suyos)}` : `Por ejemplo, en ${enFrase(EJEMPLO)}`}</strong>dibujo del tejido, para darte una idea</figcaption>
            </figure>
          </div>
          <div className="sim-medida-va">
            <Link href={`/encargo?${q}#armar`} className="sim-boton" onClick={() => track('encargo_click', { source: 'home_hilos', prenda: prenda.slug, colores: suyos.length })}>{suyos.length > 1 ? 'Pedirla en estos colores' : suyos.length ? 'Pedirla en este color' : 'Pedirla a mi medida'}</Link>
            <p>Después ponés tu talle. No pagás nada ahora.</p>
            <Link href={`/encargo${suyos.length ? `?${new URLSearchParams(suyos.map((c) => ['color', c]))}` : ''}#armar`} className="sim-link">Es otra prenda, o una idea mía</Link>
          </div>
        </div>
        <div className="sim-medida-col">
          <div className="sim-medida-pasos">
            <h3><span className="paso-num">1</span>Elegí la prenda</h3>
            <div className="sim-prendas" role="radiogroup" aria-label="Prenda">
              {prendas.map((p) => (
                <button key={p.slug} type="button" role="radio" aria-checked={p.slug === prenda.slug} onClick={() => { setCual(p.slug); track('franja_prenda', { prenda: p.slug }) }}>
                  <span><ImagenConRespaldo slug={p.slug} src={p.foto} alt="" fill quality={82} sizes="110px" style={{ objectFit: 'cover' }} /></span>
                  {p.nombre}
                </button>
              ))}
            </div>
            <h3><span className="paso-num">2</span>Tocá los colores <small>hasta tres</small></h3>
            <ul className="sim-hilos" aria-label="Colores">
              {HEBRAS.map((h) => <li key={h.nombre}><Hebra nombre={h.nombre} hex={h.hex} foto={h.foto} on={suyos.includes(h.nombre)} onClick={() => tocar(h.nombre)} /></li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
