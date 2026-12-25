'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { uploadAdminImage } from '@/lib/upload-image'
import { FIBERS, FIBER_INFO, normalizeYarn, yarnExtraCost, type Yarn, type YarnColor, type Fiber } from '@/lib/lanas'
import { LANA_DESTACADA_KEY, leerDestacada, type LanaDestacada } from '@/lib/lana-destacada'
import Destacar from './Destacar'
import { leerLana, guardarLana, borrarLana, actualizarPrecios, guardarLanaDePrenda, guardarLanasDePrenda, type LanaInput, type CambioPrecio, type LanaDePrenda } from './actions'

// 25/12/2026: en tres partes (Mis lanas, Agregar una, En cada prenda) y arriba la que
// Anush quiere mostrar estos días.
//
// Lanas para encargos (database/lanas-2026-12.sql). Se cargan pegando el link
// de la tienda: se lee nombre, precio, foto y colores, se revisa y se guarda.
// Abajo, cuánta lana lleva cada prenda: con eso el sitio calcula cuánto suma
// elegir otra lana (nunca un número inventado).

const VACIA: LanaInput = {
  name: '', brand: null, store_name: null, source_url: null, fiber: 'otra', unit_label: null,
  price_uyu: null, image_url: null, colors: [], about: null, active: true, sort_order: 100,
}

interface PrendaLana { id: string; name: string; yarn_units: number | null; yarn_base_id: string | null; lanas: LanaDePrenda[] }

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
  // Con ~230 lanas y decenas de prendas, sin buscador en el celular era scrollear sin fin.
  const [buscarLana, setBuscarLana] = useState('')
  const [buscarPrenda, setBuscarPrenda] = useState('')
  const [parte, setParte] = useState<'mias' | 'agregar' | 'prendas'>('mias')
  const [destacada, setDestacada] = useState<LanaDestacada | null>(null), [elegida, setElegida] = useState('')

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
    // Tabla nueva: si todavía no existe, cada prenda ofrece todas las lanas.
    const st = await supabase.from('site_settings').select('value').eq('key', LANA_DESTACADA_KEY).maybeSingle()
    setDestacada(leerDestacada((st.data as { value: string } | null)?.value))
    const py = await supabase.from('product_yarns').select('product_id, yarn_id, extra_uyu')
    const porPrenda = new Map<string, LanaDePrenda[]>()
    for (const r of py.error ? [] : py.data ?? []) {
      const l = porPrenda.get(r.product_id as string) ?? []
      l.push({ yarn_id: r.yarn_id as string, extra_uyu: r.extra_uyu == null ? null : Number(r.extra_uyu) })
      porPrenda.set(r.product_id as string, l)
    }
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
        lanas: porPrenda.get(r.id as string) ?? [],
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
    setForm({ ...y }); setParte('agregar')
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
      : 'Guardada. Ya la ven las clientas en Lanas y al armar un encargo.')
    setForm(null); setUrl(''); setParte('mias')
    await cargar()
  }

  const borrar = async (y: Yarn) => {
    if (!confirm(`¿Borrar "${y.name}"? Si alguna prenda la tiene como lana base, el extra de esa prenda va a decir «a confirmar» hasta que le elijas otra.`)) return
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

  const ql = buscarLana.trim().toLowerCase()
  const lanasVisibles = ql
    ? lanas.filter((y) => `${y.name} ${y.brand ?? ''} ${y.store_name ?? ''} ${FIBER_INFO[y.fiber].label}`.toLowerCase().includes(ql))
    : lanas
  const qp = buscarPrenda.trim().toLowerCase()
  const prendasVisibles = qp ? prendas.filter((p) => p.name.toLowerCase().includes(qp)) : prendas

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Lanas</h2>
          <p>Las que ofrecés para tejer. Las clientas las ven en la web y al armar un encargo.</p>
        </div>
      </div>

      {sinTabla && (
        <div role="alert" className="admin-card" style={{ marginBottom: 18, borderColor: 'rgba(182,49,74,0.3)' }}>
          Esta sección todavía no guarda. Avisale a SIAR; el resto de la tienda anda igual.
        </div>
      )}
      {error && <div role="alert" className="admin-card" style={{ marginBottom: 18, color: '#7a1e2f', borderColor: 'rgba(182,49,74,0.3)' }}>{error}</div>}
      {aviso && <div role="status" className="admin-card" style={{ marginBottom: 18 }}>{aviso}</div>}

      <div role="tablist" aria-label="Partes de Lanas" className="partes">
        {([['mias', `Mis lanas (${lanas.length})`], ['agregar', form?.id ? 'Editar' : 'Agregar una'], ['prendas', 'En cada prenda']] as const).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={parte === k} onClick={() => setParte(k)}>{t}</button>
        ))}
      </div>

      <div hidden={parte !== 'agregar'} className="admin-card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 1rem', fontWeight: 400, fontFamily: 'var(--font-display)' }}>{form?.id ? `Editar: ${form.name}` : 'Agregar una lana'}</h3>
        {!form && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div className="admin-field" style={{ flex: '1 1 320px', margin: 0 }}>
              <label htmlFor="lana-url">Pegá el link de la lana en la tienda donde la comprás</label>
              <input id="lana-url" type="url" inputMode="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <button className="admin-btn admin-btn-primary" disabled={!url.trim() || leyendo} onClick={leer}>{leyendo ? 'Leyendo…' : 'Leer la página'}</button>
              <button className="admin-btn admin-btn-secondary" onClick={() => { setAvisosLectura([]); setForm({ ...VACIA }) }}>Cargar a mano</button>
            </div>
            <p style={{ flexBasis: '100%', margin: '4px 0 0', fontSize: 14, color: '#4a4244' }}>Se leen solos el nombre, el precio, la foto y los colores. Vos revisás y guardás.</p>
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
                <label>Tipo de lana</label>
                <select value={form.fiber} onChange={(e) => setForm({ ...form, fiber: e.target.value as Fiber })}>
                  {FIBERS.map((f) => <option key={f} value={f}>{FIBER_INFO[f].label}</option>)}
                </select>
              </div>
              <div className="admin-field"><label>Cómo se vende</label><input placeholder="ej.: ovillo de 100 g" value={form.unit_label ?? ''} onChange={(e) => setForm({ ...form, unit_label: e.target.value })} /></div>
              <div className="admin-field">
                <label>Lo que cuesta en la tienda, en pesos (por unidad)</label>
                <input type="number" min={0} step="1" value={form.price_uyu ?? ''} onChange={(e) => setForm({ ...form, price_uyu: e.target.value === '' ? null : Number(e.target.value) })} />
              </div>
              <div className="admin-field"><label>Lugar en la lista (el número más chico va primero)</label><input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} /></div>
              <div className="admin-field">
                <label>¿Se muestra en el sitio?</label>
                <select value={form.active ? 'si' : 'no'} onChange={(e) => setForm({ ...form, active: e.target.value === 'si' })}>
                  <option value="si">Sí</option><option value="no">No, ocultarla por ahora</option>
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

      <div hidden={parte !== 'mias'}>
        <Destacar key={`${destacada?.id ?? ''}|${elegida}`} lanas={lanas} hoy={destacada} elegida={elegida} alGuardar={(d) => { setDestacada(d); setElegida('') }} />
      </div>

      <div hidden={parte !== 'mias'} className="admin-card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontWeight: 400, fontFamily: 'var(--font-display)' }}>Todas</h3>
          <button className="admin-btn admin-btn-secondary admin-btn-sm" disabled={actualizando || lanas.length === 0} onClick={actualizar}>
            {actualizando ? 'Mirando las tiendas (puede tardar)…' : 'Revisar si cambiaron los precios'}
          </button>
        </div>
        {cambios && (
          <p style={{ fontSize: 13, margin: '0 0 12px' }}>
            {cambios.length === 0 ? 'Ningún precio cambió.' : cambios.map((c) => `${c.name}: ${c.ahora == null ? 'no se pudo leer' : `${precio(c.antes)} → ${precio(c.ahora)}`}`).join(' · ')}
          </p>
        )}
        {lanas.length > 0 && (
          <input
            type="search"
            placeholder="Buscar por nombre, marca, tienda o tipo"
            aria-label="Buscar en tus lanas"
            value={buscarLana}
            onChange={(e) => setBuscarLana(e.target.value)}
            style={{ width: '100%', minHeight: 44, marginBottom: 12, padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(31,26,27,0.18)', fontSize: 16 }}
          />
        )}
        {lanas.length === 0 ? <p className="admin-empty">Todavía no hay lanas cargadas.</p> : lanasVisibles.length === 0 ? (
          <p style={{ fontSize: 13, color: '#7a7072' }}>Ninguna lana coincide con «{buscarLana}».</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table tabla-lanas">
              <thead><tr><th></th><th>Lana</th><th>Tipo</th><th>Precio</th><th>Colores</th><th></th></tr></thead>
              <tbody>
                {lanasVisibles.map((y) => (
                  <tr key={y.id} style={{ opacity: y.active ? 1 : 0.5 }}>
                    <td>{y.image_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={y.image_url} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8 }} />
                      : null}</td>
                    <td><strong>{y.name}</strong>{destacada?.id === y.id && <span className="destacada-marca">Destacada</span>}<br /><small>{[y.brand, y.store_name].filter(Boolean).join(' · ')}</small></td>
                    <td>{FIBER_INFO[y.fiber].label}</td>
                    <td title={y.price_checked_at ? `Precio visto el ${new Date(y.price_checked_at).toLocaleDateString('es-UY')}` : undefined}>{precio(y.price_uyu)}{y.unit_label ? <><br /><small>{y.unit_label}</small></> : null}
                      </td>
                    <td>{y.colors.length}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {y.active && destacada?.id !== y.id && <><button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => { setElegida(y.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Destacar</button>{' '}</>}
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

      <div hidden={parte !== 'prendas'} className="admin-card">
        <h3 style={{ margin: '0 0 0.5rem', fontWeight: 400, fontFamily: 'var(--font-display)' }}>Lanas de cada prenda</h3>
        <p style={{ fontSize: 14.5, color: '#4a4244', margin: '0 0 8px' }}>
          En qué lanas tejés cada una y cuánto más sale si eligen una más cara. Empezá por las que más te encargan.
        </p>
        <details className="ini-plegado" style={{ margin: '0 0 12px' }}>
        <summary>Cómo se completa</summary>
        <ol style={{ fontSize: 13, color: '#4a4244', margin: '0 0 12px', paddingLeft: 20, lineHeight: 1.6 }}>
          <li><strong>Ovillos:</strong> cuántos ovillos lleva la prenda.</li>
          <li><strong>Lana base:</strong> la lana con la que la tejés hoy, la del precio de la ficha.</li>
          <li><strong>Lanas que ofrecés:</strong> tocá el botón y marcá las que aceptás. Si no marcás ninguna, se ofrecen todas.</li>
          <li>Tocá <strong>Guardar</strong> en esa prenda.</li>
        </ol>
        <p style={{ fontSize: 12.5, color: '#7a7072', margin: '0 0 14px' }}>
          Cuánto suma cada lana se calcula solo con los ovillos y la lana base (la diferencia de precio por ovillo × los ovillos).
          Si preferís poner vos el monto, escribilo al lado de la lana. Si faltan datos, la clienta ve «a confirmar».
        </p>
        </details>
        <input
          type="search"
          placeholder="Buscar prenda"
          aria-label="Buscar prenda"
          value={buscarPrenda}
          onChange={(e) => setBuscarPrenda(e.target.value)}
          style={{ width: '100%', minHeight: 44, marginBottom: 12, padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(31,26,27,0.18)', fontSize: 16 }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Se ocultan en vez de sacarse: así buscar otra prenda no borra lo que no guardaste. */}
          {prendas.map((p) => <FilaPrenda key={p.id} prenda={p} lanas={lanas} onError={setError} oculta={!prendasVisibles.includes(p)} />)}
          {prendasVisibles.length === 0 && <p style={{ fontSize: 13, color: '#7a7072', margin: 0 }}>Ninguna prenda coincide con «{buscarPrenda}».</p>}
        </div>
      </div>
    </div>
  )
}

const campo: React.CSSProperties = {
  minHeight: 44, padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(31,26,27,0.18)', fontSize: 16, background: '#fff', width: '100%',
}
const etiqueta: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5, color: '#4a4244' }

// Una tarjeta por prenda (antes, una fila de tabla de 5 columnas que en el
// celular había que scrollear de costado para llegar a "Guardar").
function FilaPrenda({ prenda, lanas, onError, oculta }: { prenda: PrendaLana; lanas: Yarn[]; onError: (e: string) => void; oculta: boolean }) {
  const [units, setUnits] = useState(prenda.yarn_units == null ? '' : String(prenda.yarn_units))
  const [base, setBase] = useState(prenda.yarn_base_id ?? '')
  // 'limpio' = como está guardado; 'cambios' = hay algo sin guardar.
  const [estado, setEstado] = useState<'limpio' | 'cambios' | 'guardando' | 'ok'>('limpio')
  const [abierta, setAbierta] = useState(false)
  // yarn_id → monto a mano ('' = calcular con la fórmula)
  const [elegidas, setElegidas] = useState<Map<string, string>>(
    () => new Map(prenda.lanas.map((l) => [l.yarn_id, l.extra_uyu == null ? '' : String(l.extra_uyu)])),
  )
  const [buscar, setBuscar] = useState('')
  const [fibra, setFibra] = useState<Fiber | ''>('')
  const [soloElegidas, setSoloElegidas] = useState(false)
  const baseYarn = lanas.find((l) => l.id === base) ?? null
  const unidades = Number(units) || null
  const cambio = () => setEstado('cambios')

  const guardar = async () => {
    setEstado('guardando')
    const r1 = await guardarLanaDePrenda(prenda.id, units === '' ? null : Number(units), base || null)
    const r2 = await guardarLanasDePrenda(prenda.id, [...elegidas].map(([yarn_id, v]) => ({ yarn_id, extra_uyu: v === '' ? null : Number(v) })))
    if (!r1.ok || !r2.ok) { onError((!r1.ok ? r1.error : !r2.ok ? r2.error : '') || 'No se pudo guardar.'); setEstado('cambios'); return }
    setEstado('ok')
  }

  const toggle = (id: string) => {
    cambio()
    setElegidas((m) => { const n = new Map(m); if (n.has(id)) n.delete(id); else n.set(id, ''); return n })
  }
  const q = buscar.trim().toLowerCase()
  const visibles = lanas.filter((l) =>
    (!soloElegidas || elegidas.has(l.id))
    && (!fibra || l.fiber === fibra)
    && (!q || `${l.name} ${l.store_name ?? ''} ${l.brand ?? ''}`.toLowerCase().includes(q)))

  // Qué le falta, dicho simple: es lo que hace que la clienta vea «a confirmar».
  const falta = [!unidades && 'los ovillos', !base && 'la lana base'].filter(Boolean) as string[]

  return (
    <section
      hidden={oculta}
      aria-label={prenda.name}
      style={{ border: `1px solid ${estado === 'cambios' ? 'rgba(143,59,83,0.45)' : '#eee9e0'}`, borderRadius: 12, padding: 12, background: '#fff' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <strong style={{ fontSize: 15, color: '#1F1A1B' }}>{prenda.name}</strong>
        <small style={{ color: falta.length ? '#7a5a1e' : '#2e6b32' }}>
          {falta.length ? `Falta ${falta.join(' y ')}: el extra dice «a confirmar»` : 'Lista: el extra se calcula solo'}
        </small>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: 10, alignItems: 'end' }}>
        <label style={etiqueta}>
          Ovillos que lleva
          <input type="number" inputMode="decimal" min={0} step="0.5" value={units} onChange={(e) => { setUnits(e.target.value); cambio() }} style={campo} />
        </label>
        <label style={etiqueta}>
          Lana base (con la que la tejés hoy)
          <select value={base} onChange={(e) => { setBase(e.target.value); cambio() }} style={campo}>
            <option value="">Elegí una lana</option>
            {FIBERS.map((f) => {
              const de = lanas.filter((l) => l.fiber === f)
              return de.length ? (
                <optgroup key={f} label={FIBER_INFO[f].label}>
                  {de.map((l) => <option key={l.id} value={l.id}>{l.name}{l.store_name ? ` · ${l.store_name}` : ''}</option>)}
                </optgroup>
              ) : null
            })}
          </select>
        </label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="admin-btn admin-btn-secondary" aria-expanded={abierta} onClick={() => setAbierta((a) => !a)} style={{ flex: '1 1 auto', justifyContent: 'center' }}>
            {elegidas.size === 0 ? 'Lanas que ofrecés: todas' : `Lanas que ofrecés: ${elegidas.size}`} {abierta ? '▴' : '▾'}
          </button>
          <button type="button" className="admin-btn admin-btn-primary" disabled={estado === 'guardando' || estado === 'limpio'} onClick={guardar} style={{ flex: '1 1 auto', justifyContent: 'center' }}>
            {estado === 'ok' ? 'Guardado ✓' : estado === 'guardando' ? 'Guardando…' : estado === 'cambios' ? 'Guardar' : 'Sin cambios'}
          </button>
        </div>
      </div>
      {abierta && (
        <div style={{ marginTop: 12, padding: 10, borderRadius: 10, background: '#FBF7F2' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <input type="search" placeholder="Buscar lana o tienda" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label={`Buscar lana para ${prenda.name}`} style={{ ...campo, flex: '2 1 200px', width: 'auto' }} />
            <select value={fibra} onChange={(e) => setFibra(e.target.value as Fiber | '')} aria-label="Tipo de lana" style={{ ...campo, flex: '1 1 140px', width: 'auto' }}>
              <option value="">Todos los tipos</option>
              {FIBERS.map((f) => <option key={f} value={f}>{FIBER_INFO[f].label}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, fontSize: 13 }}>
              <input type="checkbox" checked={soloElegidas} onChange={(e) => setSoloElegidas(e.target.checked)} style={{ width: 20, height: 20 }} />
              Ver solo las que marqué
            </label>
            {elegidas.size > 0 && (
              <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => { setElegidas(new Map()); cambio() }}>
                Desmarcar todas (se ofrecen todas)
              </button>
            )}
            <small style={{ color: '#7a7072' }}>Mostrando {visibles.length} de {lanas.length}</small>
          </div>
          <div style={{ maxHeight: 420, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: 6 }}>
            {visibles.map((l) => {
              const on = elegidas.has(l.id)
              const calc = yarnExtraCost(l, unidades, baseYarn)
              return (
                <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', borderRadius: 8, background: on ? '#fff' : 'transparent', border: `1px solid ${on ? '#d8cdc4' : 'transparent'}`, fontSize: 13 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, minHeight: 44, cursor: 'pointer' }}>
                    <input type="checkbox" checked={on} onChange={() => toggle(l.id)} style={{ width: 20, height: 20, flexShrink: 0 }} />
                    <span style={{ minWidth: 0 }}>
                      {l.name}<br />
                      <small style={{ color: '#7a7072' }}>{FIBER_INFO[l.fiber].label}{l.store_name ? ` · ${l.store_name}` : ''}{l.price_uyu != null ? ` · ${precio(l.price_uyu)}` : ''}</small>
                    </span>
                  </label>
                  {on && (
                    <input
                      type="number" inputMode="numeric" min={0} step="10" style={{ ...campo, width: 96, flexShrink: 0 }}
                      aria-label={`Cuánto suma ${l.name}, en pesos`}
                      placeholder={calc == null ? 'a confirmar' : calc === 0 ? 'no suma' : `≈ ${calc}`}
                      value={elegidas.get(l.id) ?? ''}
                      onChange={(e) => { const v = e.target.value; cambio(); setElegidas((m) => new Map(m).set(l.id, v)) }}
                    />
                  )}
                </div>
              )
            })}
          </div>
          <small style={{ display: 'block', marginTop: 8, color: '#7a7072' }}>
            El número al lado de cada lana marcada es cuánto suma al precio de la prenda, en pesos. Si lo dejás vacío, se usa el que aparece en gris (calculado solo).
          </small>
        </div>
      )}
    </section>
  )
}
