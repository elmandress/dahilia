'use client'

// Los videos de las prendas (21/10/2026; archivo propio desde el 25/12/2026):
// Anush elige el video en su celular, la portada y la prenda. Sale en el inicio
// ("Mirala puesta") y en la ficha de esa prenda ("Mirala en movimiento"). La
// lista se guarda en site_settings (clave `reels`): no hace falta SQL.

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { notifySiteWideChange } from '@/lib/seo-notify'
import { fotoLocal, videoLocal } from '@/lib/media'
import { uploadAdminImage, uploadAdminVideo } from '@/lib/upload-image'
import { esHevc, parseReels, REEL_MAX_MB, REELS_MAX, REELS_SETTING_KEY, type Reel } from '@/lib/reels'
import { Portada } from './Portada'

type ProductOption = { slug: string; name: string; status: string }

const inputStyle: React.CSSProperties = { padding: '10px 12px', minHeight: 44, borderRadius: 8, border: '1px solid rgba(31,26,27,0.18)', fontSize: 16, background: '#fff' }
const labelStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, color: '#4A4143' }
const POR_WHATSAPP = 'Mandátelo a vos misma por WhatsApp, guardalo desde ahí y subí ese: queda liviano y lo abren todos los celulares.'

export default function ReelsPage() {
  const [reels, setReels] = useState<Reel[]>([])
  const [saved, setSaved] = useState('[]')
  const [products, setProducts] = useState<ProductOption[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Si no se pudo leer la lista, la pantalla arranca vacía: guardar ahí
  // borraba todos los videos de la tienda (QA-09). Sin lectura, no se guarda.
  const [loadFailed, setLoadFailed] = useState(false)
  const [ok, setOk] = useState(false)
  const [video, setVideo] = useState<{ file: File; url: string } | null>(null)
  const [portada, setPortada] = useState<File | null>(null)
  const [product, setProduct] = useState('')
  const [caption, setCaption] = useState('')
  // Cambiar la portada de uno que ya está.
  const [editando, setEditando] = useState<string | null>(null)
  const [otraPortada, setOtraPortada] = useState<File | null>(null)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [settingRes, prodRes] = await Promise.all([
      supabase.from('site_settings').select('value').eq('key', REELS_SETTING_KEY).maybeSingle(),
      supabase.from('products').select('slug, name, status').order('name'),
    ])
    setLoadFailed(!!settingRes.error)
    if (settingRes.error) setError('No se pudo leer: recargá antes de guardar.')
    else if (prodRes.error) setError('No se pudo leer la lista de prendas. Probá recargar la página.')
    const list = parseReels((settingRes.data as { value: string } | null)?.value)
    setReels(list)
    setSaved(JSON.stringify(list))
    setProducts((prodRes.data ?? []) as ProductOption[])
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])
  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url) }, [video])

  const dirty = JSON.stringify(reels) !== saved
  const nameOf = (slug: string) => products.find((p) => p.slug === slug)?.name ?? slug
  const isActive = (slug: string) => products.find((p) => p.slug === slug)?.status === 'active'

  const elegir = async (file: File | undefined) => {
    if (!file) return
    setError(null); setPortada(null)
    if (!/\.(mp4|mov|m4v)$/i.test(file.name) && !/^video\/(mp4|quicktime)$/.test(file.type)) { setVideo(null); setError(`Ese archivo no es un video que se pueda usar en la web. ${POR_WHATSAPP}`); return }
    if (file.size > REEL_MAX_MB * 1024 * 1024) { setVideo(null); setError(`Ese video pesa ${Math.round(file.size / 1024 / 1024)} MB y el tope es ${REEL_MAX_MB}. ${POR_WHATSAPP}`); return }
    if (await esHevc(file)) { setVideo(null); setError(`Ese video está en un formato que muchos celulares no abren. ${POR_WHATSAPP}`); return }
    setVideo({ file, url: URL.createObjectURL(file) })
  }

  /** Guarda la lista entera. Si otra pestaña la cambió desde que se abrió esta,
   *  escribir encima borraba sus videos sin aviso (QA-09): se relee justo antes
   *  y, si no es la que se cargó, no se escribe. */
  const guardar = async (lista: Reel[]): Promise<boolean> => {
    if (loadFailed) return false
    const supabase = createClient()
    const { data: current, error: readErr } = await supabase
      .from('site_settings').select('value').eq('key', REELS_SETTING_KEY).maybeSingle()
    if (readErr) { setError(`No se guardó: no se pudo comprobar la lista (${readErr.message}). Probá de nuevo.`); return false }
    if (JSON.stringify(parseReels((current as { value: string } | null)?.value)) !== saved) {
      setError('Otra pantalla cambió los videos: recargá antes de guardar.')
      return false
    }
    const { error: err } = await supabase
      .from('site_settings')
      .upsert({ key: REELS_SETTING_KEY, value: JSON.stringify(lista), updated_at: new Date().toISOString() }, { onConflict: 'key' })
    if (err) { setError(`No se guardó: ${err.message}`); return false }
    // La home y las fichas leen esto del catálogo cacheado: sin el aviso,
    // tardaría hasta una hora en verse.
    notifySiteWideChange()
    setReels(lista)
    setSaved(JSON.stringify(lista))
    setOk(true)
    setTimeout(() => setOk(false), 4000)
    return true
  }

  const conAviso = async (texto: string, fn: () => Promise<void>) => {
    setBusy(texto); setError(null); setOk(false)
    try { await fn() } catch (e) { setError(`No se pudo subir (${e instanceof Error ? e.message : 'error'}). Fijate la conexión y probá de nuevo.`) }
    setBusy(null)
  }

  const publicar = () => conAviso('Subiendo el video…', async () => {
    if (!video || !portada || !product) return
    // El nuevo va primero: casi siempre es la pieza más nueva.
    const nuevo: Reel = {
      video: await uploadAdminVideo(video.file, 'reels', product),
      poster: await uploadAdminImage(portada, 'reels', product),
      product,
      ...(caption.trim() ? { caption: caption.trim() } : {}),
    }
    if (await guardar([nuevo, ...reels])) { setVideo(null); setPortada(null); setProduct(''); setCaption('') }
  })

  const cambiarPortada = (r: Reel) => conAviso('Subiendo la portada…', async () => {
    if (!otraPortada) return
    const poster = await uploadAdminImage(otraPortada, 'reels', r.product)
    if (await guardar(reels.map((x) => (x === r ? { ...x, poster } : x)))) { setEditando(null); setOtraPortada(null) }
  })

  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= reels.length) return
    const next = [...reels];
    [next[i], next[j]] = [next[j], next[i]]
    setReels(next)
  }

  if (loading) return <div className="admin-loading"><div className="admin-spinner" /></div>

  const lleno = reels.length >= REELS_MAX
  const falta = !video ? 'Elegí el video.' : !portada ? 'Preparando la portada…' : !product ? 'Elegí la prenda que aparece.' : null

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Videos</h2>
          <p>Se ven en el inicio y en la ficha de su prenda.</p>
        </div>
        {dirty && (
          <button className="admin-btn admin-btn-primary" onClick={() => conAviso('Guardando…', async () => { await guardar(reels) })} disabled={!!busy || loadFailed}>
            {busy ?? 'Guardar cambios'}
          </button>
        )}
      </div>

      {error && (
        <div role="alert" style={{ background: 'rgba(182,49,74,0.08)', border: '1px solid rgba(182,49,74,0.24)', color: '#7a1e2f', padding: '12px 16px', borderRadius: 8, marginBottom: 16, fontSize: 15 }}>
          {error}
        </div>
      )}
      {ok && (
        <div role="status" style={{ background: '#e8f5e9', color: '#2e7d32', padding: '12px 16px', borderRadius: 8, marginBottom: 16, fontSize: 15 }}>
          Listo. En un minuto se ve en la tienda.
        </div>
      )}

      <div className="admin-card" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 16px', fontSize: '1.1rem', fontWeight: 500 }}>Sumar un video</h3>
        {lleno ? <p style={{ margin: 0, fontSize: 15 }}>Ya hay {REELS_MAX}, que es el tope. Quitá uno para sumar otro.</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', fontSize: 15, color: '#4A4143' }}>
              <label className={`admin-btn ${video ? 'admin-btn-secondary' : 'admin-btn-primary'}`} style={{ cursor: 'pointer' }}>
                {video ? 'Elegir otro video' : 'Elegir el video'}
                <input type="file" accept="video/mp4,video/quicktime,.mp4,.mov" className="sr-only" disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; elegir(f) }} />
              </label>
              Vertical, hasta {REEL_MAX_MB} MB.
            </div>
            {video && (
              <>
                <Portada key={video.url} src={video.url} onChange={setPortada} onError={() => { setVideo(null); setPortada(null); setError(`Ese video no se pudo abrir. ${POR_WHATSAPP}`) }} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 14 }}>
                  <label style={labelStyle}>
                    Prenda que aparece
                    <select value={product} onChange={(e) => setProduct(e.target.value)} style={inputStyle}>
                      <option value="">Elegir</option>
                      {products.filter((p) => p.status === 'active').map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                    </select>
                  </label>
                  <label style={labelStyle}>
                    Frase (opcional)
                    <input type="text" maxLength={90} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Ej: Así cae puesto" style={inputStyle} />
                  </label>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', fontSize: 15, color: '#4A4143' }}>
                  <button className="admin-btn admin-btn-primary" onClick={publicar} disabled={!!falta || !!busy || dirty || loadFailed}>{busy ?? 'Publicar en la tienda'}</button>
                  {dirty ? 'Primero guardá los cambios de abajo.' : falta}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {reels.length === 0 ? (
        <div className="admin-card admin-empty">
          <p>Todavía no hay videos. La sección aparece en el inicio cuando subas el primero.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reels.map((r, i) => (
            <div key={r.video} className="admin-card" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fotoLocal(r.poster)} alt="" style={{ flex: 'none', width: 54, height: 96, borderRadius: 8, objectFit: 'cover', background: '#F5EFE9' }} />
              <div style={{ flex: '1 1 180px', minWidth: 0, fontSize: 15, color: '#4A4143' }}>
                <strong style={{ display: 'block', fontSize: 16, color: '#1F1A1B', fontWeight: 500 }}>{nameOf(r.product)}</strong>
                {r.caption}
                {!isActive(r.product) && <span style={{ display: 'block', color: '#7a1e2f' }}>La prenda no está activa: este video no se muestra.</span>}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => move(i, -1)} disabled={i === 0 || !!busy} aria-label={`Subir ${nameOf(r.product)}`}>↑</button>
                <button className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => move(i, 1)} disabled={i === reels.length - 1 || !!busy} aria-label={`Bajar ${nameOf(r.product)}`}>↓</button>
                <button className="admin-btn admin-btn-secondary admin-btn-sm" disabled={dirty || !!busy} onClick={() => { setOtraPortada(null); setEditando(editando === r.video ? null : r.video) }}>{editando === r.video ? 'Cerrar' : 'Cambiar portada'}</button>
                <button className="admin-btn admin-btn-secondary admin-btn-sm" style={{ color: '#c0392b' }} disabled={!!busy} onClick={() => setReels(reels.filter((x) => x !== r))}>Quitar</button>
              </div>
              {editando === r.video && (
                <div style={{ flex: '1 0 100%', display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 14, borderTop: '1px solid rgba(31,26,27,0.12)' }}>
                  {/* Desde /media, que es el mismo sitio: de otro dominio el navegador no deja sacar el cuadro. */}
                  <Portada src={videoLocal(r.video) ?? r.video} onChange={setOtraPortada} onError={() => setError('No se pudo abrir ese video. Probá recargar la página.')} />
                  <button className="admin-btn admin-btn-primary" style={{ alignSelf: 'flex-start' }} disabled={!otraPortada || !!busy} onClick={() => cambiarPortada(r)}>{busy ?? 'Usar esta portada'}</button>
                </div>
              )}
            </div>
          ))}
          {dirty && <p style={{ fontSize: 15, color: '#8F3B53', margin: '4px 0 0' }}>Hay cambios sin guardar: tocá &quot;Guardar cambios&quot; arriba.</p>}
        </div>
      )}
    </>
  )
}
