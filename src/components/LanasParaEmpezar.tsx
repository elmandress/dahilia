// Las pocas lanas para quien no sabe de lanas, con para qué sirve cada una. Va en
// /lanas y en las notas que hablan de fibras.
import Link from 'next/link'
import { fotoLocal } from '@/lib/media'
import { cartelDe, paraEmpezar, type Yarn } from '@/lib/lanas'
import { leerLista } from '@/lib/vidriera'

export function LanasParaEmpezar({ yarns, primero, colores = 'enlace' }: { yarns: Yarn[]; /** Las que eligió Anush en Vidriera, como están guardadas. */ primero?: string; /** Desde una nota, el link va a la página de lanas. */ colores?: 'enlace' | 'ancla' }) {
  return (
    <ul className="lanas-arranque">
      {paraEmpezar(yarns, null, null, leerLista(primero).map((x) => x.slug)).map(({ yarn: y, dice }) => (
        <li key={y.id}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ya achicada en public/lanas */}
          <span className="lanas-arranque-foto">{y.image_url && <img src={fotoLocal(y.image_url)} alt={`Ovillo de ${y.name}`} width={340} height={340} loading="lazy" decoding="async" />}</span>
          <div>
            <h3>{y.name}</h3>
            {cartelDe(y) && <small>{cartelDe(y)}</small>}
            <p>{dice}</p>
            <a href={`${colores === 'ancla' ? '' : '/lanas'}#lana-${y.id}`}>Ver sus colores</a>
            <Link href={`/encargo?lana=${encodeURIComponent(y.id)}#armar`}>Elegirla</Link>
          </div>
        </li>
      ))}
    </ul>
  )
}
