'use client'
import { useState } from 'react'
import Link from 'next/link'
import { HEBRAS } from '@/lib/hebras'
import { Hebra } from '@/components/Hebra'
import { MuestraTejida } from '@/components/MuestraTejida'
import { track } from '@/lib/analytics'

const MAX = 3, EJEMPLO = ['Rosa', 'Crudo', 'Mostaza']
const tono = (c: string) => HEBRAS.find((h) => h.nombre === c)?.hex ?? '#E6DCCF'

/** "A tu medida": tres pasos cortos, las hebras de verdad y una muestra dibujada
 *  que cambia al tocarlas. La muestra se dice que es una idea: no hay foto de una
 *  prenda que no existe. Lo que se toca viaja al encargo. */
export function HilosEnPortada() {
  const [suyos, setSuyos] = useState<string[]>([])
  const tocar = (c: string) => { if (!suyos.length) track('franja_color', { color: c }); setSuyos((x) => (x.includes(c) ? x.filter((y) => y !== c) : x.length >= MAX ? [...x.slice(1), c] : [...x, c])) }
  const dichos = suyos.join(', ').replace(/, ([^,]*)$/, ' y $1').toLowerCase()
  return (
    <section className="sim-ancho">
      <div className="sim-medida" aria-labelledby="sim-medida-t">
        <div className="sim-medida-texto">
          <h2 id="sim-medida-t">¿La querés en otro color? Te la tejo a tu medida.</h2>
          <ol className="sim-pasos">
            <li><span><b>Tocá hasta tres colores.</b></span></li>
            <li><span><b>Elegí la prenda y tu talle.</b></span></li>
            <li><span><b>Te paso precio y plazo por WhatsApp.</b> Si te gusta, la empiezo.</span></li>
          </ol>
        </div>
        <div className="sim-medida-elegir">
        <figure className="sim-medida-muestra">
          <MuestraTejida colores={(suyos.length ? suyos : EJEMPLO).map(tono)} dibujo="cuadraditos" />
          <figcaption aria-live="polite"><strong>{suyos.length ? `En ${dichos}` : 'Por ejemplo, estos tres'}</strong>Es un dibujo para darte una idea, no una prenda.</figcaption>
        </figure>
        <ul className="sim-hilos" aria-label="Colores">
          {HEBRAS.map((h) => <li key={h.nombre}><Hebra nombre={h.nombre} hex={h.hex} foto={h.foto} on={suyos.includes(h.nombre)} onClick={() => tocar(h.nombre)} /></li>)}
        </ul>
        <Link href={`/encargo${suyos.length ? `?${suyos.map((c) => `color=${encodeURIComponent(c)}`).join('&')}` : ''}#armar`} className="sim-boton" onClick={() => track('encargo_click', { source: 'home_hilos' })}>{suyos.length > 1 ? "Elegir la prenda en estos colores" : suyos.length ? "Elegir la prenda en este color" : "Elegir la prenda"}</Link>
        </div>
      </div>
    </section>
  )
}
