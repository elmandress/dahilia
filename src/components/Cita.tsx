import Link from 'next/link'
import type { Opinion } from '@/lib/testimonios'

/** Una frase de una clienta, sin adornos. `propia`: compró la prenda que se está mirando. */
export function Cita({ t, total = 0, propia = false }: { t: Opinion; total?: number; propia?: boolean }) {
  return (
    <blockquote className="ficha-cita">
      “{t.text.trim()}”
      <footer>
        {t.author.trim()}{t.location?.trim() ? `, ${t.location.trim()}` : ''}{propia ? ', compró esta prenda' : ', compró en Dahila'}.
        {total > 1 && <> <Link href="/#testimonios" style={{ whiteSpace: 'nowrap' }}>Leer las {total}</Link></>}
      </footer>
    </blockquote>
  )
}
