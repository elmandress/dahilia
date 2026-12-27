'use client'

// Qué prendas muestra una nota (27/12/2026). Las que se eligen acá van primero, en el
// medio y al final; las que nombra el texto se quedan donde están.
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { notifySiteWideChange } from '@/lib/seo-notify'
import { guardarAjuste } from '@/lib/guardar-ajuste'
import type { Product } from '@/lib/types'
import { escribirLista, leerLista, prendasDeNotaKey } from '@/lib/vidriera'
import { ElegirPrendas } from '@/components/admin/ElegirPrendas'

export function PrendasDeNota({ slug, prendas, guardado, alGuardar }: { slug: string; prendas: Product[]; guardado: string | null; alGuardar: (v: string | null) => void }) {
  const [abre, setAbre] = useState(false), [l, setL] = useState(() => leerLista(guardado)), [guardando, setGuardando] = useState(false), [error, setError] = useState('')
  const nombres = leerLista(guardado).flatMap((x) => prendas.find((p) => p.slug === x.slug)?.name ?? [])
  const guardar = async () => {
    setGuardando(true); setError('')
    const valor = l.length ? escribirLista(l) : null, e = await guardarAjuste(createClient(), prendasDeNotaKey(slug), valor, guardado)
    setGuardando(false)
    if (e) { setError(e); return }
    notifySiteWideChange(); alGuardar(valor); setAbre(false)
  }
  return (
    <div className="nota-prendas-admin">
      <p>{nombres.length ? <>Prendas elegidas por vos: {nombres.join(', ')}.</> : 'Prendas: van solas, las que nombra la nota.'}</p>
      {!abre ? <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => setAbre(true)}>Elegir prendas</button> : <>
        <p>Hasta cuatro. Las dos primeras salen en el medio de la nota, y las cuatro al final.</p>
        <ElegirPrendas prendas={prendas} lista={l} cambiar={setL} max={4} />
        <div className="vidriera-botones">
          <button type="button" className="admin-btn admin-btn-primary" disabled={guardando || escribirLista(l) === escribirLista(leerLista(guardado))} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          <button type="button" className="admin-btn admin-btn-secondary" disabled={guardando} onClick={() => { setL(leerLista(guardado)); setAbre(false) }}>Cancelar</button>
        </div>
      </>}
      {error && <p role="alert" className="vidriera-error">{error}</p>}
    </div>
  )
}
