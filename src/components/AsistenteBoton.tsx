'use client'

import { useEffect, useRef } from 'react'
import { dahila } from './ui/tokens'

/** Qué está haciendo el asistente. El personaje solo mira esto. */
export type EstadoAsistente = 'reposo' | 'escucha' | 'piensa' | 'encontro' | 'nosabe'
/** La última respuesta y lo que la clienta había escrito: con eso elige el gesto (en un reclamo o hablando de su cuerpo, no hace chistes). */
export type UltimaRespuesta = { tipo: 'contesta' | 'no_lo_se'; productos: string[]; dijo: string }
/** Algo corto y útil para mostrar arriba del personaje, según la página (lib/personaje/globos.js). */
export type Globo = { id: string; texto: string; cosas: { t: string; pie?: string; foto?: string; href?: string; al?: () => unknown }[] }
type Personaje = { abrir(si: boolean): void; estado(e: string): void; globo(g: Globo | null): void; responde(r: { tipo: string; productos: string[] }, dijo: string): void; destruir(): void }

/**
 * La pieza que abre el chat de la tienda: el ovillo de lib/personaje. Está
 * aparte a propósito: para cambiar el personaje se cambia SOLO este archivo, y
 * su nombre y sus frases están en lib/personaje/marana.js.
 * Se baja después de la página, no abre el chat solo y se corre de los botones
 * de compra. Si el teléfono no puede con el dibujo, queda una imagen quieta.
 */
export function AsistenteBoton({ abierto, estado, ultima, globo, ir, onClick }: { abierto: boolean; globo: Globo | null; ir: (href: string) => void; estado: EstadoAsistente; ultima: UltimaRespuesta | null; onClick: () => void }) {
  const pj = useRef<Personaje | null>(null), tocar = useRef(onClick), ahora = useRef(abierto), va = useRef(ir), dice = useRef(globo)
  useEffect(() => { tocar.current = onClick; ahora.current = abierto; va.current = ir; dice.current = globo })
  useEffect(() => {
    let vivo = true
    Promise.all([import('@/lib/personaje/esquina'), import('@/lib/personaje/marana')]).then(([e, m]) => {
      if (!vivo) return
      pj.current = e.esquina({ modelo: m.marana, foto: '/pj/marana-foto.webp', tira: '/pj/marana-tira.webp', color: dahila.wine600, texto: '¿Te ayudo a elegir?', cartel: '¿Te ayudo?', cede: window.innerWidth < 720 ? '.vip-callout' : undefined, izquierda: true, lado: window.innerWidth < 720 ? 124 : 148, noTapar: '[data-comprar], .pdp-sticky-bar, .vip-callout', ir: (h: string) => va.current(h), alTocar: () => tocar.current() } as never) as unknown as Personaje
      if (ahora.current) pj.current.abrir(true)
      else if (dice.current) pj.current.globo(dice.current)
    }).catch(() => {})
    return () => { vivo = false; pj.current?.destruir(); pj.current = null }
  }, [])
  useEffect(() => { pj.current?.abrir(abierto) }, [abierto])
  useEffect(() => { pj.current?.globo(globo) }, [globo])
  useEffect(() => { if (estado === 'piensa' || estado === 'escucha') pj.current?.estado(estado) }, [estado])
  useEffect(() => { if (ultima) pj.current?.responde(ultima, ultima.dijo) }, [ultima])
  return null
}

// El orden de las poses en marana-tira.webp.
const POSE: Record<EstadoAsistente, number> = { reposo: 0, escucha: 2, piensa: 3, encontro: 4, nosabe: 5 }
/** La misma cara, chica, al lado del nombre: en el celular el chat ocupa toda la pantalla y el de la esquina no se ve. */
export function AsistenteCara({ estado }: { estado: EstadoAsistente }) {
  return <span aria-hidden="true" data-estado={estado} className="asistente-cara" style={{ width: 52, height: 52, flex: 'none', backgroundImage: 'url("/pj/marana-tira.webp")', backgroundSize: '800% 100%', backgroundPosition: `${(POSE[estado] / 7) * 100}% 0` }} />
}
