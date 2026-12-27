'use client'

// La lana que Anush quiere promocionar estos días. Se guarda en site_settings: no hace falta
// SQL. La usa el asistente de la web (la ofrece primero cuando sirve) y la tienda.

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { notifySiteWideChange } from '@/lib/seo-notify'
import { FIBERS, FIBER_INFO, type Yarn } from '@/lib/lanas'
import { FRASE_MAX, LANA_DESTACADA_KEY, sigueVigente, type LanaDestacada } from '@/lib/lana-destacada'

const dia = (d: string) => new Date(`${d}T12:00:00-03:00`).toLocaleDateString('es-UY', { day: 'numeric', month: 'long' })

/** `elegida`: la que tocó en la lista, todavía sin guardar. */
export default function Destacar({ lanas, hoy, elegida, alGuardar }: { lanas: Yarn[]; hoy: LanaDestacada | null; elegida: string; alGuardar: (d: LanaDestacada | null) => void }) {
  const [cambia, setCambia] = useState(!!elegida), [id, setId] = useState(elegida || hoy?.id || ''), [frase, setFrase] = useState(elegida && elegida !== hoy?.id ? '' : hoy?.frase ?? ''), [hasta, setHasta] = useState(elegida && elegida !== hoy?.id ? '' : hoy?.hasta ?? '')
  const [estado, setEstado] = useState<'' | 'guardando'>(''), [error, setError] = useState('')
  const lana = lanas.find((y) => y.id === id), actual = hoy && lanas.find((y) => y.id === hoy.id), sirve = lanas.filter((y) => y.active)
  const vencida = !!hoy && !sigueVigente(hoy), edita = cambia || !actual

  async function guardar(d: LanaDestacada | null) {
    setEstado('guardando'); setError('')
    const { error: e } = await createClient().from('site_settings').upsert({ key: LANA_DESTACADA_KEY, value: d ? JSON.stringify(d) : '', updated_at: new Date().toISOString() }, { onConflict: 'key' })
    setEstado('')
    if (e) { setError('No se guardó. Probá de nuevo.'); return }
    notifySiteWideChange(); setCambia(false); alGuardar(d)
  }
  const foto = (y: Yarn | null | undefined) => (y?.image_url
    // eslint-disable-next-line @next/next/no-img-element -- miniatura del panel
    ? <img src={y.image_url} alt="" /> : <span className="sin-foto" aria-hidden="true" />)

  if (!lanas.length) return null
  return (
    <section className="destacar" aria-labelledby="destacar">
      {foto(edita ? lana : actual)}
      <div>
        <h3 id="destacar">Tu lana destacada</h3>
        {!edita && actual && hoy ? <>
          <p><b>{actual.name}</b>{hoy.frase && <>: «{hoy.frase}»</>}</p>
          <p className="chico">{!actual.active ? 'Está oculta en la web, así que no se muestra.' : vencida ? `Se mostró hasta el ${dia(hoy.hasta)}.` : hoy.hasta ? `Se muestra hasta el ${dia(hoy.hasta)}.` : 'Se muestra hasta que la saques.'}</p>
          <div className="destacar-botones">
            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setCambia(true)}>Cambiar</button>
            <button type="button" className="admin-btn admin-btn-secondary" disabled={!!estado} onClick={() => guardar(null)}>Sacar</button>
          </div>
        </> : <>
          <p>Elegí una para promocionar. El asistente de la web la ofrece primero cuando le sirve a la clienta.</p>
          <div className="destacar-campos">
            <label>Lana
              <select value={id} onChange={(e) => setId(e.target.value)}>
                <option value="">Elegí una</option>
                {FIBERS.map((f) => { const de = sirve.filter((y) => y.fiber === f); return de.length ? <optgroup key={f} label={FIBER_INFO[f].label}>{de.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</optgroup> : null })}
              </select>
            </label>
            <label>Tu frase, si querés
              <input className="admin-campo" value={frase} maxLength={FRASE_MAX} onChange={(e) => setFrase(e.target.value)} placeholder="Ej.: la más suave que probé este verano" />
            </label>
            <label>Hasta qué día, si querés
              <input className="admin-campo" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
            </label>
          </div>
          <div className="destacar-botones">
            <button type="button" className="admin-btn admin-btn-primary" disabled={!lana || !!estado} onClick={() => guardar({ id, frase: frase.trim(), hasta })}>{estado ? 'Guardando…' : 'Destacar esta lana'}</button>
            {actual && <button type="button" className="admin-btn admin-btn-secondary" onClick={() => { setCambia(false); setId(hoy!.id); setFrase(hoy!.frase); setHasta(hoy!.hasta); alGuardar(hoy) }}>Dejar la de antes</button>}
          </div>
        </>}
        {error && <p role="alert" className="chico" style={{ color: '#7a1e2f' }}>{error}</p>}
      </div>
    </section>
  )
}
