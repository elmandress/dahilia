'use client'

import { Children, isValidElement, useState, type ReactElement, type ReactNode } from 'react'

/** Dónde cortar: al final de la primera oración, si lo que sigue es largo. */
function cortar(t: string): [string, string] {
  if (t.length <= 150) return [t, '']
  const fines = [...t.matchAll(/[.!?](?=\s+[A-ZÁÉÍÓÚÑ¿¡"«(])/g)].map((m) => m.index + 1)
  const i = fines.find((n) => n >= 45 && n <= 190) ?? fines.find((n) => n > 190 && n <= 260)
  // Sin una oración corta para mostrar, se corta en una palabra.
  const n = i ?? t.lastIndexOf(' ', 150)
  return t.length - n < 40 ? [t, ''] : [i ? t.slice(0, n) : `${t.slice(0, n)}…`, t]
}

/** El texto de la guía, de a una oración. Lo demás está a un toque: no se sacó nada. */
export function Corto({ t }: { t: string }) {
  const [abierto, setAbierto] = useState(false), [principio, todo] = cortar(t)
  if (!todo) return <>{t}</>
  return <>{abierto ? todo : principio}{' '}<button type="button" className="est-mas" aria-expanded={abierto} onClick={(e) => { e.preventDefault(); setAbierto(!abierto) }}>{abierto ? 'Menos' : 'Seguir leyendo'}</button></>
}

type Titulo = ReactElement<{ title: string; desc?: string }>
/**
 * Cada pestaña, en partes que se abren: la primera viene abierta. Agrupa lo que
 * hay entre un título (`esTitulo`) y el siguiente, sin tocar el contenido.
 */
export function Partes({ children, nombre, esTitulo }: { children: ReactNode; nombre: string; esTitulo: (t: unknown) => boolean }) {
  const antes: ReactNode[] = [], partes: { t: Titulo; dentro: ReactNode[] }[] = []
  for (const c of Children.toArray(children)) {
    if (isValidElement(c) && esTitulo(c.type)) partes.push({ t: c as Titulo, dentro: [] })
    else (partes.at(-1)?.dentro ?? antes).push(c)
  }
  return (
    <section aria-label={nombre}>
      {antes}
      {partes.map(({ t, dentro }, i) => (
        <details key={t.key ?? i} className="est-parte" open={i === 0 || undefined}>
          <summary>{t.props.title}</summary>
          {t.props.desc && <p className="est-parte-desc"><Corto t={t.props.desc} /></p>}
          {dentro}
        </details>
      ))}
    </section>
  )
}
