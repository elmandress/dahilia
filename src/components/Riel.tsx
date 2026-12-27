'use client'
// Una fila que pasa para el costado (27/12/2026). En el celular, con el dedo. En la
// compu no había de dónde agarrarla: ahora se arrastra con el mouse y tiene una flecha
// a cada lado, que solo aparece si hay algo más para ese lado.
import { useEffect, useRef, useState } from 'react'
import { Icon } from './ui/Primitives'

export function Riel({ className, rielRef, children, ...resto }: { className: string; /** Para traer a la vista lo elegido. */ rielRef?: React.RefObject<HTMLDivElement | null> } & React.HTMLAttributes<HTMLDivElement>) {
  const propio = useRef<HTMLDivElement>(null), ref = rielRef ?? propio
  const [hay, setHay] = useState({ atras: false, mas: false })
  const agarre = useRef<{ x: number; desde: number; movio: boolean } | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => {
      const atras = el.scrollLeft > 2, mas = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
      setHay((h) => (h.atras === atras && h.mas === mas ? h : { atras, mas }))
    }
    medir()
    el.addEventListener('scroll', medir, { passive: true })
    const o = new ResizeObserver(medir)
    o.observe(el)
    // Lo de adentro cambia (otro tipo de lana, otro rubro) sin que cambie el ancho de la fila.
    const m = new MutationObserver(medir)
    m.observe(el, { childList: true })
    return () => { el.removeEventListener('scroll', medir); o.disconnect(); m.disconnect() }
  }, [ref])
  const pasar = (para: 1 | -1) => ref.current?.scrollBy({ left: para * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className="riel" data-atras={hay.atras || undefined} data-mas={hay.mas || undefined}>
      <div {...resto} ref={ref} className={className}
        onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button === 0) agarre.current = { x: e.clientX, desde: e.currentTarget.scrollLeft, movio: false } }}
        onPointerMove={(e) => {
          const a = agarre.current
          if (!a) return
          if (!(e.buttons & 1)) { agarre.current = null; e.currentTarget.removeAttribute('data-arrastra'); return }
          if (!a.movio && Math.abs(e.clientX - a.x) > 6) { a.movio = true; e.currentTarget.setAttribute('data-arrastra', '') }
          if (a.movio) e.currentTarget.scrollLeft = a.desde - (e.clientX - a.x)
        }}
        onPointerLeave={(e) => { agarre.current = null; e.currentTarget.removeAttribute('data-arrastra') }}
        // Soltar después de arrastrar no elige la lana que quedó abajo del mouse.
        onClickCapture={(e) => { const movio = agarre.current?.movio; agarre.current = null; e.currentTarget.removeAttribute('data-arrastra'); if (movio) { e.preventDefault(); e.stopPropagation() } }}
        onDragStart={(e) => e.preventDefault()}
      >{children}</div>
      {hay.atras && <button type="button" className="riel-flecha riel-flecha--atras" aria-label="Ver las anteriores" tabIndex={-1} onClick={() => pasar(-1)}><Icon name="caret-left" size={20} /></button>}
      {hay.mas && <button type="button" className="riel-flecha riel-flecha--mas" aria-label="Ver más" tabIndex={-1} onClick={() => pasar(1)}><Icon name="caret-right" size={20} /></button>}
    </div>
  )
}
