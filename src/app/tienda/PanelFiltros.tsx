'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/Primitives'
import { useScrollLock } from '@/lib/scroll-lock'
import { useFocusTrap } from '@/lib/focus-trap'

export type Parte = 'orden' | 'talle' | 'precio' | 'mas'
export interface Opcion { valor: string; texto: string; cuantas?: number; on: boolean; hex?: string }
const pesos = (n: number) => `$${n.toLocaleString('es-UY')}`
export const hasta = (n: number) => `Hasta ${pesos(n)}`

function Opciones({ lista, unica, onTocar, rotulo }: { lista: Opcion[]; unica?: boolean; onTocar: (v: string) => void; rotulo: string }) {
  return (
    <div className="filtro-opciones" role={unica ? 'radiogroup' : 'group'} aria-label={rotulo}>
      {lista.map((o) => (
        <button key={o.valor} type="button" {...(unica ? { role: 'radio', 'aria-checked': o.on } : { 'aria-pressed': o.on })} onClick={() => onTocar(o.valor)}>
          {o.hex && <i aria-hidden style={{ background: o.hex }} />}
          {o.texto}{o.cuantas !== undefined && <small>{o.cuantas}</small>}
        </button>
      ))}
    </div>
  )
}

/** Filtros y orden en un solo panel (27/12/2026): en el celular sube desde abajo
 *  y en la compu entra por la derecha. Cada opción dice cuántas prendas deja y el
 *  botón de abajo queda siempre a mano con el total. */
export function PanelFiltros({ parte, total, orden, talles, precios, colores, mas, hayAlgo, onOrden, onTalle, onPrecio, onColor, onMas, onLimpiar, onVer, onCerrar }: {
  parte: Parte; total: number; orden: Opcion[]; talles: Opcion[]; precios: Opcion[]; colores: Opcion[]; mas: Opcion[]; hayAlgo: boolean
  onOrden: (v: string) => void; onTalle: (v: string) => void; onPrecio: (v: string) => void; onColor: (v: string) => void; onMas: (v: string) => void
  onLimpiar: () => void; onVer: () => void; onCerrar: () => void
}) {
  const caja = useRef<HTMLDivElement>(null)
  useScrollLock(true)
  useFocusTrap(caja, true)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])
  // Quien tocó "Precio" cae en Precio, sin buscarlo.
  useEffect(() => { caja.current?.querySelector(`[data-parte="${parte}"]`)?.scrollIntoView({ block: 'nearest' }) }, [parte])

  return (
    <div className="filtro-fondo" onClick={onCerrar}>
      <div ref={caja} className="filtro-panel" role="dialog" aria-modal="true" aria-label="Filtros y orden" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <div className="filtro-cab">
          <h2>Filtros y orden</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar"><Icon name="x" size={20} /></button>
        </div>
        <div className="filtro-cuerpo">
          {talles.length > 0 && (
            <section data-parte="talle">
              <h3>Talle</h3>
              <Opciones lista={talles} onTocar={onTalle} rotulo="Talle" />
              <p>¿No está el tuyo? <Link href="/encargo#armar">Te la tejo a tu medida</Link>.</p>
            </section>
          )}
          {precios.length > 1 && <section data-parte="precio"><h3>Precio</h3><Opciones unica lista={precios} onTocar={onPrecio} rotulo="Precio" /></section>}
          {colores.length > 0 && <section><h3>Color</h3><Opciones lista={colores} onTocar={onColor} rotulo="Color" /></section>}
          {mas.length > 0 && <section data-parte="mas"><h3>Disponibles</h3><Opciones lista={mas} onTocar={onMas} rotulo="Disponibles" /></section>}
          <section data-parte="orden"><h3>Ordenar</h3><Opciones unica lista={orden} onTocar={onOrden} rotulo="Ordenar" /></section>
        </div>
        <div className="filtro-pie">
          <button type="button" className="filtro-limpiar" onClick={onLimpiar} disabled={!hayAlgo}>Limpiar</button>
          <button type="button" className="filtro-ver" onClick={onVer} aria-live="polite">{total === 0 ? 'Ninguna con eso' : `Ver ${total} ${total === 1 ? 'prenda' : 'prendas'}`}</button>
        </div>
      </div>
    </div>
  )
}
