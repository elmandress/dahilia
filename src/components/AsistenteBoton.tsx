'use client'

import { useEffect, useState } from 'react'

const VISTO = 'dahila_ayuda_vista'

/**
 * El botón que abre el chat de la tienda. Está aparte a propósito: para
 * cambiar cómo se ve se toca SOLO este archivo y las reglas .ac-lanza de
 * globals.css. Chico y quieto: no salta, no habla y no abre nada solo. El
 * cartelito dice qué es la primera vez y después se va.
 */
export function AsistenteBoton({ abierto, ruta, onClick }: { abierto: boolean; ruta: string; onClick: () => void }) {
  const [cartel, setCartel] = useState(false)
  useEffect(() => {
    try { if (localStorage.getItem(VISTO)) return } catch { return }
    const sale = setTimeout(() => { setCartel(true); try { localStorage.setItem(VISTO, '1') } catch { /* sin memoria: igual se va solo */ } }, 2500)
    const seVa = setTimeout(() => setCartel(false), 11_000)
    return () => { clearTimeout(sale); clearTimeout(seVa) }
  }, [])
  return (
    <button type="button" className="ac-lanza" data-ruta={ruta} aria-expanded={abierto} aria-label="Ayuda de Dahila, con inteligencia artificial" onClick={() => { setCartel(false); onClick() }}>
      <AsistenteCara lado={56} />
      <span className="ac-ia" aria-hidden="true">IA</span>
      {cartel && !abierto && <span className="ac-cartel" aria-hidden="true">¿Te ayudo?</span>}
    </button>
  )
}

/** El ovillo, quieto. También va en la cabecera del chat. */
export function AsistenteCara({ lado }: { lado: number }) {
  return <span aria-hidden="true" className="ac-ovillo" style={{ width: lado, height: lado }} />
}
