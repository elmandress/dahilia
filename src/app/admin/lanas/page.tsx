'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { uploadAdminImage } from '@/lib/upload-image'
import { FIBERS, FIBER_INFO, normalizeYarn, yarnExtraCost, type Yarn, type YarnColor, type Fiber } from '@/lib/lanas'
import { leerLana, guardarLana, borrarLana, actualizarPrecios, guardarLanaDePrenda, type LanaInput, type CambioPrecio } from './actions'

// Lanas para encargos (database/lanas-2026-12.sql). Se cargan pegando el link
// de la tienda: se lee nombre, precio, foto y colores, se revisa y se guarda.
// Abajo, cuánta lana lleva cada prenda: con eso el sitio calcula cuánto suma
// elegir otra lana (nunca un número inventado).

const VACIA: LanaInput = {
  name: '', brand: null, store_name: null, source_url: null, fiber: 'otra', unit_label: null,
  price_uyu: null, image_url: null, colors: [], about: null, active: true, sort_order: 100,
}

interface PrendaLana { id: string; name: string; yarn_units: number | null; yarn_base_id: string | null }

const precio = (n: number | null) => (n == null ? '—' : `UYU ${n.toLocaleString('es-UY')}`)

export default function LanasAdminPage() {
  const [lanas, setLanas] = useState<Yarn[]>([])
  const [prendas, setPrendas] = useState<PrendaLana[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [sinTabla, setSinTabla] = useState(false)

  const [url, setUrl] = useState('')
  const [leyendo, setLeyendo] = useState(false)
  const [form, setForm] = useState<LanaInput | null>(null)
  const [avisosLectura, setAvisosLectura] = useState<string[]>([])
  const [guardando, setGuardando] = useState(false)
  const [nuevoColor, setNuevoColor] = useState('')
  const [actualizando, setActualizando] = useState(false)
  const [cambios, setCambios] = useState<CambioPrecio[] | null>(null)
  const [subiendo, setSubiendo] = useState<string | null>(null)

  // Fotos a mano: para tiendas que no dejan leer su página (varias responden
  // 403 a cualquier lector) o para usar las fotos que saca Anush.
  const subirFoto = async (file: File | undefined, cual: number | 'principal') => {
    if (!file || !form) return
    setSubiendo(String(cual)); setError(null)
    try {
      const nombre = cual === 'principal' ? form.name : `${form.name} ${form.colors[cual]?.name ?? ''}`
      const url = await uploadAdminImage(file, 'lanas', `lana ${nombre}`)
      setForm((f) => {
        if (!f) return f
        if (cual === 'principal') return { ...f, image_url: url }
        const colors = [...f.colors]
        colors[cual] = { ...colors[cual], image_url: url }
        return { ...f, colors }
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo subir la foto.')
    } finally {
      setSubiendo(null)
    }
  }

  const cargar = useCallback(async () => {
    const supabase = createClient()
    const [y, p] = await Promise.all([
      supabase.from('yarns').select('*').order('sort_order').order('name'),
      supabase.from('products').select('id, name, yarn_units, yarn_base_id, status').neq('status', 'draft').order('name'),
    ])
    if (y.error) {
      if (/yarns/.test(y.error.message)) setSinTabla(true)
      else setError(y.error.message)
    } else {
      setLanas((y.data ?? []).map((r) => normalizeYarn(r as Record<string, unknown>)))
    }
    if (!p.error) {
      setPrendas((p.data ?? []).map((r) => ({
        id: r.id as string, name: r.name as string,
        yarn_units: r.yarn_units == null ? null : Number(r.yarn_units),
        yarn_base_id: (r.yarn_base_id as string) ?? null,
      })))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // Carga única del admin (mismo patrón que /admin/colores).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const leer = async () => {
    setError(null); setAviso(null); setLeyendo(true)
    const r = await leerLana(url)
    setLeyendo(false)
    if (!r.ok) { setError(r.error); return }
    const d = r.data!
    setAvisosLectura(d.avisos)
    setForm({ ...VACIA, ...d, about: null, active: true, sort_order: (lanas.at(-1)?.sort_order ?? 90) + 10 })
  }

  const editar = (y: Yarn) => {
    setAvisosLectura([])
    setForm({ ...y })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const guardar = async () => {
    if (!form) return
    setError(null); setAviso(null); setGuardando(true)
    const r = await guardarLana(form)
    setGuardando(false)
    if (!r.ok) { setError(r.error); return }
    setAviso(r.data!.sinCopiar > 0
      ? `Guardada. ${r.data!.sinCopiar} foto(s) no se pudieron copiar de la tienda: podés probar de nuevo más tarde.`
      : 'Guardada. Ya se ve en /lanas y en el armador de /encargo.')
    setForm(null); setUrl('')
    await cargar()
  }

  const borrar = async (y: Yarn) => {
    if (!confirm(`¿Borrar "${y.name}"? Las prendas que la usan como base quedan sin base.`)) return
    const r = await borrarLana(y.id)
    if (!r.ok) setError(r.error)
    await cargar()
  }

  const actualizar = async () => {
    setActualizando(true); setError(null)
    const r = await actualizarPrecios()
    setActualizando(false)
    if (!r.ok) { setError(r.error); return }
    setCambios(r.data ?? [])
    await cargar()
  }

  const setColor = (i: number, c: YarnColor | null) => {
    if (!form) return
    const colors = [...form.colors]
    if (c) colors[i] = c
    else colors.splice(i, 1)
    setForm({ ...form, colors })
  }

  if (loading) return <div className="admin-loading"><div className="admin-spinner"></div></div>

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Lanas</h2>
          <p>Las lanas con las que se puede encargar. Pegá el link de la página de la lana en la tienda donde la comprás: se leen el nombre, el precio, la foto y los colores. Se muestran en /lanas y en el armador de /encargo.</p>
        </div>
      </div>

      {sinTabla && (
        <div role="alert" className="admin-card" style={{ marginBottom: 18, borderColor: 'rgba(182,49,74,0.3)' }}>
          Falta correr <code>database/lanas-2026-12.sql</code> en el SQL Editor de Supabase. Hasta entonces esta sección no guarda nada (el resto del sitio anda igual).
        </div>
      )}
      {error && <div role="alert" className="admin-card" style={{ marginBottom: 18, color: '#7a1e2f', borderColor: 'rgba(182,49,74,0.3)' }}>{error}</div>}
      {aviso && <div role="status" className="admin-card" style={{ marginBottom: 18 }}>{aviso}</div>}

      <div className="admin-card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 1rem', fontWeight: 400, fontFamily: 'var(--font-display)' }}>{form?.id ? `Editar: ${form.name}` : 'Agregar una lana'}</h3>
        {!form && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div className="admin-field" style={{ flex: '1 1 320px', margin: 0 }}>
              <label htmlFor="lana-url">Link de la lana en la tienda</label>
              <input id="lana-url" type="url" inputMode="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <button className="admin-btn admin-btn-primary" disabled={!url.trim() || leyendo} onClick={leer}>{leyendo ? 'Leyendo…' : 'Leer la página'}</button>
              <button className="admin-btn admin-btn-secondary" onClick={() => { setAvisosLectura([]); setForm({ ...VACIA }) }}>Cargar a mano</button>
            </div>
          </div>
        )}

        {form && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {avisosLectura.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#7a5a1e' }}>
                {avisosLectura.map((a) => <li key={a}>{a}</li>)}
              </ul>
            )}
            <div className="admin-form-split" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div className="admin-field"><label>Nombre</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="admin-field"><label>Marca</label><input value={form.brand ?? ''} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
              <div className="admin-field"><label>Tienda</label><input value={form.store_name ?? ''} onChange={(e) => setForm({ ...form, store_name: e.target.value })} /></div>
              <div className="admin-field">
                <label>Fibra</label>
                <select value={form.fiber} onChange={(e) => setForm({ ...form, fiber: e.target.value as Fiber })}>
                  {FIBERS.map((f) => <option key={f} value={f}>{FIBER_INFO[f].label}</option>)}
                </select>
              </div>
              <div className="admin-field"><label>Unidad</label><input placeholder="ovillo de 100 g" value={form.unit_label ?? ''} onChange={(e) => setForm({ ...form, unit_label: e.target.value })} /></div>
              <div className="admin-field">
                <label>Precio de la tienda por unidad (UYU)</label>
                <input type="number" min={0} step="1" value={form.price_uyu ?? ''} onChange={(e) => setForm({ ...form, price_uyu: e.target.value === '' ? null : Number(e.target.value) })} />
              </div>
              <div className="admin-field"><label>Orden</label><input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></div>
              <div className="admin-field">
                <label>¿Se muestra en el sitio?</label>
                <select value={form.active ? 'si' : 'no'} onChange={(e) => setForm({ ...form, active: e.target.value === 'si' })}>
                  <option value="si">Sí</option><option value="no">No (oculta)</option>
                </select>
              </div>
            </div>
            <div className="admin-field">
              <label>Cómo es, contado simple (opcional)</label>
              <textarea rows={3} placeholder={FIBER_INFO[form.fiber].corto} value={form.about ?? ''} onChange={(e) => setForm({ ...form, about: e.target.value })} />
              <small style={{ color: '#7a7072' }}>Si lo dejás vacío se muestra la explicación general de la fibra (la que aparece de ejemplo).</small>
            </div>
            <div style={{ fontSize: 13, color: '#4a4244' }}>
              Foto principal: {form.image_url ? (/supabase\.co/.test(form.image_url) ? 'guardada' : 'se copia de la tienda al guardar') : 'sin foto'}
              {' · '}
              <label style={{ cursor: 'pointer', textDecoration: 'underline' }}>
                {subiendo === 'principal' ? 'subiendo…' : 'subir una foto'}
                <input type="file" accept="image/*" hidden onChange={(e) => subirFoto(e.target.files?.[0], 'principal')} />
              </label>
              {form.source_url && <> · <a href={form.source_url} target="_blank" rel="noopener noreferrer">ver en la tienda</a></>}
            </div>
            <div>
              <label style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#7a7072' }}>Colores ({form.colors.length})</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {form.colors.map((c, i) => (
                  <span key={`${c.name}-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid #e4dcd6', borderRadius: 999, padding: '4px 4px 4px 10px', fontSize: 13 }}>
                    <input aria-label="Nombre del color" value={c.name} onChange={(e) => setColor(i, { ...c, name: e.target.value })} style={{ border: 0, width: Math.max(60, c.name.length * 8), background: 'transparent' }} />
                    <label title={c.image_url ? 'Tiene foto: tocá para cambiarla' : 'Subir foto de este color'} style={{ cursor: 'pointer', opacity: c.image_url ? 1 : 0.45 }}>
                      {subiendo === String(i) ? '…' : '📷'}
                      <input type="file" accept="image/*" hidden onChange={(e) => subirFoto(e.target.files?.[0], i)} />
                    </label>
                    <button type="button" className="admin-btn-icon" aria-label={`Quitar ${c.name}`} onClick={() => setColor(i, null)}>×</button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <input placeholder="Agregar color" value={nuevoColor} onChange={(e) => setNuevoColor(e.target.value)} onKeyDown={(e) => {
                  if (e.key === 'Enter' && nuevoColor.trim()) { e.preventDefault(); setForm({ ...form, colors: [...form.colors, { name: nuevoColor.trim() }] }); setNuevoColor('') }
                }} />
                <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" disabled={!nuevoColor.trim()} onClick={() => { setForm({ ...form, colors: [...form.colors, { name: nuevoColor.trim() }] }); setNuevoColor('') }}>Agregar</button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="admin-btn admin-btn-primary" disabled={guardando || sinTabla} onClick={guardar}>{guardando ? 'Guardando (copiando fotos)…' : 'Guardar'}</button>
              <button className="admin-btn admin-btn-secondary" onClick={() => { setForm(null); setAvisosLectura([]) }}>Cancelar</button>
            </div>
          </div>
        )}
      </div>

      <div className="admin-card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontWeight: 400, fontFamily: 'var(--font-display)' }}>Cargadas ({lanas.length})</h3>
          <button className="admin-btn admin-btn-secondary admin-btn-sm" disabled={actualizando || lanas.length === 0} onClick={actualizar}>
            {actualizando ? 'Leyendo las tiendas…' : 'Actualizar precios de las tiendas'}
          </button>
        </div>
        {cambios && (
          <p style={{ fontSize: 13, margin: '0 0 12px' }}>
            {cambios.length === 0 ? 'Ningún precio cambió.' : cambios.map((c) => `${c.name}: ${c.ahora == null ? 'no se pudo leer' : `${precio(c.antes)} → ${precio(c.ahora)}`}`).join(' · ')}
          </p>
        )}
        {lanas.length === 0 ? <p className="admin-empty">Todavía no hay lanas cargadas.</p> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th></th><th>Lana</th><th>Fibra</th><th>Precio</th><th>Colores</th><th></th></tr></thead>
              <tbody>
                {lanas.map((y) => (
                  <tr key={y.id} style={{ opacity: y.active ? 1 : 0.5 }}>
                    <td>{y.image_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={y.image_url} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8 }} />
                      : null}</td>
                    <td><strong>{y.name}</strong><br /><small>{[y.brand, y.store_name].filter(Boolean).join(' · ')}</small></td>
                    <td>{FIBER_INFO[y.fiber].label}</td>
                    <td>{precio(y.price_uyu)}{y.unit_label ? <><br /><small>{y.unit_label}</small></> : null}
                      {y.price_checked_at ? <><br /><small>visto {new Date(y.price_checked_at).toLocaleDateString('es-UY')}</small></> : null}</td>
                    <td>{y.colors.length}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => editar(y)}>Editar</button>{' '}
                      <button className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => borrar(y)}>Borrar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card">
        <h3 style={{ margin: '0 0 0.5rem', fontWeight: 400, fontFamily: 'var(--font-display)' }}>Cuánta lana lleva cada prenda</h3>
        <p style={{ fontSize: 13, color: '#4a4244', margin: '0 0 12px' }}>
          Ovillos en el talle más chico y la lana con la que está calculado su precio. Con los dos cargados, al armar un encargo se ve cuánto suma otra lana:
          (precio de la elegida − precio de la base) × ovillos. Sin datos, no se muestra ningún monto.
        </p>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Prenda</th><th>Ovillos</th><th>Lana base</th><th>Ejemplo</th><th></th></tr></thead>
            <tbody>
              {prendas.map((p) => <FilaPrenda key={p.id} prenda={p} lanas={lanas} onError={setError} />)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function FilaPrenda({ prenda, lanas, onError }: { prenda: PrendaLana; lanas: Yarn[]; onError: (e: string) => void }) {
  const [units, setUnits] = useState(prenda.yarn_units == null ? '' : String(prenda.yarn_units))
  const [base, setBase] = useState(prenda.yarn_base_id ?? '')
  const [estado, setEstado] = useState<'' | 'guardando' | 'ok'>('')
  const baseYarn = lanas.find((l) => l.id === base) ?? null
  const otra = lanas.find((l) => l.id !== base && l.price_uyu != null)
  const ej = otra ? yarnExtraCost(otra, Number(units) || null, baseYarn) : null
  const cambio = units !== (prenda.yarn_units == null ? '' : String(prenda.yarn_units)) || base !== (prenda.yarn_base_id ?? '')

  return (
    <tr>
      <td>{prenda.name}</td>
      <td><input type="number" min={0} step="0.5" value={units} onChange={(e) => { setUnits(e.target.value); setEstado('') }} style={{ width: 80 }} aria-label={`Ovillos de ${prenda.name}`} /></td>
      <td>
        <select value={base} onChange={(e) => { setBase(e.target.value); setEstado('') }} aria-label={`Lana base de ${prenda.name}`}>
          <option value="">—</option>
          {lanas.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </td>
      <td><small>{otra && ej != null ? `con ${otra.name}: ${ej === 0 ? 'sin costo extra' : `+UYU ${ej.toLocaleString('es-UY')}`}` : '—'}</small></td>
      <td>
        <button className="admin-btn admin-btn-secondary admin-btn-sm" disabled={!cambio || estado === 'guardando'} onClick={async () => {
          setEstado('guardando')
          const r = await guardarLanaDePrenda(prenda.id, units === '' ? null : Number(units), base || null)
          if (!r.ok) { onError(r.error); setEstado(''); return }
          setEstado('ok')
        }}>{estado === 'ok' ? 'Guardado' : estado === 'guardando' ? '…' : 'Guardar'}</button>
      </td>
    </tr>
  )
}
