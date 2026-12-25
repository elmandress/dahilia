import Image from './ui/Foto'
import { Icon } from './ui/Primitives'

/** Un color para tocar, con la foto de la hebra y no un círculo pintado. */
export function Hebra({ nombre, hex, foto, acercar, on, onClick }: { nombre: string; hex?: string | null; foto?: string | null; /** La foto es del ovillo entero: se acerca hasta ver el hilo. */ acercar?: boolean; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="hebra" aria-pressed={on} onClick={onClick}>
      <span className="hebra-foto">
        <span data-acercar={acercar || undefined} style={{ background: hex || undefined }}>{foto && <Image src={foto} alt="" fill sizes="72px" unoptimized={foto.startsWith('/lanas/') || foto.startsWith('/pj/')} quality={82} style={{ objectFit: 'cover' }} />}</span>
        {on && <i aria-hidden="true"><Icon name="check" size={14} color="#fff" /></i>}
      </span>
      <span className="hebra-nombre">{nombre.replace(/\//g, '/\u200b')}</span>
    </button>
  )
}
