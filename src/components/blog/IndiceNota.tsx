'use client'
// El índice al costado, en la compu: acompaña la lectura y marca en qué parte va.
import { useEffect, useState } from 'react'

export function IndiceNota({ partes }: { partes: { id: string; text: string }[] }) {
  const [aca, setAca] = useState('')
  useEffect(() => {
    const titulos = partes.map((p) => document.getElementById(p.id)).filter((e): e is HTMLElement => !!e)
    // La parte en la que va es la última cuyo título ya pasó el tercio de arriba.
    const mirar = () => setAca(titulos.filter((e) => e.getBoundingClientRect().top < window.innerHeight * 0.33).at(-1)?.id ?? '')
    const o = new IntersectionObserver(mirar, { rootMargin: '0px 0px -67% 0px', threshold: [0, 1] })
    titulos.forEach((e) => o.observe(e))
    return () => o.disconnect()
  }, [partes])
  return (
    <nav className="nota-lado" aria-label="En esta nota">
      <p>En esta nota</p>
      <ol>{partes.map((h) => <li key={h.id}><a href={`#${h.id}`} aria-current={h.id === aca ? 'true' : undefined}>{h.text}</a></li>)}</ol>
    </nav>
  )
}
