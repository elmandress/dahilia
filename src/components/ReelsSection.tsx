'use client'

// Los videos de las prendas (25/12/2026) — ver lib/reels.ts.
//
// Reproductor propio: nada de Instagram alrededor, sin iniciar sesión y el
// video entero. En la tarjeta corre una muestra muda; al tocar se abre grande
// y con sonido, con el camino a la prenda siempre a la vista.

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Icon } from './ui/Primitives'
import Foto from './ui/Foto'
import { useFocusTrap } from '@/lib/focus-trap'
import { useScrollLock } from '@/lib/scroll-lock'
import { formatPrice, BLUR_DATA_URL } from '@/lib/types'
import { track } from '@/lib/analytics'
import type { ReelCard } from '@/lib/reels'

/** El video grande, con sonido. */
export function ReelPlayer({ reel, onClose, source }: { reel: ReelCard | null; onClose: () => void; source: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [fallo, setFallo] = useState(false)
  const open = reel != null
  useFocusTrap(boxRef, open)
  useScrollLock(open)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    // Viene de un toque, así que arranca con sonido. Si el navegador igual no
    // deja, arranca mudo y el sonido queda en los controles.
    const v = videoRef.current
    v?.play()?.catch((e: unknown) => {
      if (!(e instanceof DOMException) || e.name !== 'NotAllowedError') return
      v.muted = true
      v.play()?.catch(() => {})
    })
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!reel) return null
  // En <body>: la sección del inicio entra con una animación de `transform`, y
  // ahí adentro un `position: fixed` queda encerrado en la franja en vez de
  // cubrir la pantalla.
  return createPortal(
    <div role="presentation" className="reel-fondo" onClick={onClose}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-label={`Video de ${reel.product.name}`} tabIndex={-1} className="reel-ventana" onClick={(e) => e.stopPropagation()}>
        <div className="reel-barra">
          <strong>{reel.product.name}</strong>
          {reel.product.price > 0 && <span>{formatPrice(reel.product.price)}</span>}
          <button type="button" onClick={onClose} aria-label="Cerrar el video"><Icon name="x" size={22} color="#fff" /></button>
        </div>
        {fallo ? (
          <p className="reel-fallo">No se pudo cargar el video. Fijate la conexión y probá de nuevo.</p>
        ) : (
          <video ref={videoRef} src={reel.video} poster={reel.poster} controls playsInline loop preload="auto" onError={() => setFallo(true)} />
        )}
        <div className="reel-pie">
          {source === 'ficha' ? (
            // Ya está en la ficha: el botón la devuelve a elegir el talle.
            <button type="button" className="reel-boton" onClick={onClose}>Volver a la prenda</button>
          ) : (
            <Link href={`/tienda/${reel.product.slug}`} className="reel-boton" onClick={() => { track('reel_to_product', { product: reel.product.slug, source }); onClose() }}>Ver la prenda</Link>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Quien pidió menos movimiento o ahorra datos ve solo la portada. */
const sinMuestra = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  || Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)

/** La fila del inicio. Corre una sola muestra a la vez: la que está al medio en
 *  el celular, la que se apunta en la computadora. Todas juntas serían varios
 *  videos bajando a la vez en el plan de datos de la clienta. */
export function ReelsSection({ reels }: { reels: ReelCard[] }) {
  const [open, setOpen] = useState<ReelCard | null>(null)
  const [activa, setActiva] = useState(-1)
  const fila = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const ul = fila.current
    if (!ul || sinMuestra()) return
    let aLaVista = false
    const elegir = () => {
      if (!aLaVista) return setActiva(-1)
      const r = ul.getBoundingClientRect(), alFinal = ul.scrollLeft + ul.clientWidth >= ul.scrollWidth - 4
      const items = [...ul.children].map((li) => li.getBoundingClientRect())
      // La primera al arrancar, la última al llegar al final, y si no la más
      // cercana al medio: con dos y media a la vista, las puntas nunca lo son.
      if (ul.scrollLeft < 8) return setActiva(0)
      if (alFinal) return setActiva(items.length - 1)
      const medio = r.left + r.width / 2
      let mejor = 0
      items.forEach((it, i) => { if (Math.abs(it.left + it.width / 2 - medio) < Math.abs(items[mejor].left + items[mejor].width / 2 - medio)) mejor = i })
      setActiva(mejor)
    }
    let espera = 0
    const alCorrer = () => { window.clearTimeout(espera); espera = window.setTimeout(elegir, 140) }
    const ob = new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; elegir() }, { threshold: 0.35 })
    ob.observe(ul)
    ul.addEventListener('scroll', alCorrer, { passive: true })
    return () => { ob.disconnect(); ul.removeEventListener('scroll', alCorrer); window.clearTimeout(espera) }
  }, [])

  if (reels.length === 0) return null
  return (
    <section aria-labelledby="reels-titulo" className="reels sim-ancho">
      <h2 id="reels-titulo">Mirala puesta</h2>
      <ul ref={fila} className="reels-fila">
        {reels.map((r, i) => (
          <li key={r.video} onMouseEnter={() => { if (!sinMuestra()) setActiva(i) }}>
            <button
              type="button"
              className="reels-tarjeta"
              onClick={() => { track('reel_open', { product: r.product.slug, source: 'home' }); setOpen(r) }}
              aria-label={`Ver el video de ${r.product.name}, con sonido`}
            >
              <Foto src={r.poster} alt="" fill quality={82} sizes="(max-width: 720px) 62vw, 280px" placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />
              {activa === i && !open && <Muestra src={r.video} />}
              <span className="reels-play" aria-hidden><Icon name="play" weight="fill" size={18} color="#1F1A1B" /></span>
              {r.caption && <span className="reels-frase">{r.caption}</span>}
            </button>
            <p><strong>{r.product.name}</strong>{r.product.price > 0 && formatPrice(r.product.price)}</p>
            <Link href={`/tienda/${r.product.slug}`} className="reels-ir" aria-label={`Ver la prenda: ${r.product.name}`} onClick={() => track('reel_to_product', { product: r.product.slug, source: 'home_tarjeta' })}>Ver la prenda</Link>
          </li>
        ))}
      </ul>
      <ReelPlayer reel={open} onClose={() => setOpen(null)} source="home" />
    </section>
  )
}

/** La muestra muda. Recién se ve cuando ya está andando: hasta ahí, la portada. */
function Muestra({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [anda, setAnda] = useState(false)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    // React no escribe el atributo `muted`, y sin él el iPhone no la arranca.
    v.muted = true
    v.src = src
    v.play()?.catch(() => {})
    // Al sacarla, se corta la descarga.
    return () => { v.removeAttribute('src'); v.load() }
  }, [src])
  return <video ref={ref} muted loop playsInline preload="auto" aria-hidden tabIndex={-1} data-anda={anda || undefined} onPlaying={() => setAnda(true)} />
}

/** En la ficha: "Mirala en movimiento" abre el video de esa prenda. */
export function ReelLink({ reel }: { reel: ReelCard }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="reel-link" onClick={() => { track('reel_open', { product: reel.product.slug, source: 'ficha' }); setOpen(true) }}>
        <span><Foto src={reel.poster} alt="" fill quality={82} sizes="44px" style={{ objectFit: 'cover' }} /></span>
        <Icon name="play" weight="fill" size={14} color="#1F1A1B" />Mirala en movimiento
      </button>
      <ReelPlayer reel={open ? reel : null} onClose={() => setOpen(false)} source="ficha" />
    </>
  )
}
