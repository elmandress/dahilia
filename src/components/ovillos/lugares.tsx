'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

/** El hueco que cada página le deja al canasto de ovillos. Vacío no ocupa lugar. */
export type Lugar = 'canasto'
const huecos = new Map<Lugar, HTMLElement>(), oyen = new Set<() => void>()
const avisar = () => oyen.forEach((f) => f())
const escuchar = (f: () => void) => { oyen.add(f); return () => { oyen.delete(f) } }

export function LugarAsistente({ lugar = 'canasto', style }: { lugar?: Lugar; style?: React.CSSProperties }) {
  const r = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = r.current
    if (!el) return
    huecos.set(lugar, el); avisar()
    return () => { if (huecos.get(lugar) === el) { huecos.delete(lugar); avisar() } }
  }, [lugar])
  return <div ref={r} className="ac-lugar" data-lugar={lugar} style={style} />
}
export const useLugar = (lugar: Lugar) => useSyncExternalStore(escuchar, () => huecos.get(lugar) ?? null, () => null)
