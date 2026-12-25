'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { confirmLeaveWithUnsaved } from '@/lib/use-unsaved-warning'
import { uploadAdminImage } from '@/lib/upload-image'
import { achicarFoto } from '@/lib/achicar-foto'
import { usePantallaVisible } from '@/lib/use-pantalla-visible'
import { notifySiteWideChange } from '@/lib/seo-notify'
import { parseMoneyUYU, parseDecimal } from '@/lib/parse-money'
import { calcPrice, planStages, formatUyu as formatPrice, HOURLY_FLOOR_UYU } from '@/lib/pricing'
import Decidir from '@/components/admin/Decidir'
import type { Mensaje, Ficha, Guia, Revision } from '@/lib/asistente/cerebro'
import { dejarLista } from '@/lib/prenda-lista'
import { useAyudante } from './contexto'
import { aceptar, anotarParaSiar, guardarBorrador, hablar, historial, notas, volverAtras, type Hecho, type Nota, type Propuesta, type Vuelta } from './actions'

type Item = { id: number; de: 'ella' | 'ia'; t: string; foto?: string; vuelta?: Vuelta; archivo?: File }
const AVISO = 'La conexión se cortó. No sé si quedó guardado: fijate en Cambios antes de repetirlo.'
const IDEAS: Record<string, string[]> = {
  '/admin/pedidos': ['¿Qué está atrasado?', '¿Qué me falta tejer?'],
  '/admin/encargos': ['¿Qué encargos no contesté?', '¿Cuál me conviene tomar primero?'],
  '/admin/produccion': ['¿Qué está atrasado?', '¿Qué me falta tejer?'],
  '/admin/productos': ['¿Me conviene subir el Poncho?', '¿Cómo subo una prenda?'],
  '/admin/lanas': ['¿Cómo destaco una lana?', '¿Cómo cargo una lana?'],
  '/admin/configuracion': ['Escribime un título de portada para el verano', '¿Cómo cambio el envío gratis?'],
}
const DE_SIEMPRE = ['¿Cuánto vendí este mes?', '¿Qué tengo ya tejido?', 'Terminé un bolso negro de trapillo con flecos. Me llevó 5 horas y usé 2 rollos de $ 180. Ya está hecho', 'Escribime una descripción mejor para el Poncho']
const ideasPara = (r: string) => [...(IDEAS[Object.keys(IDEAS).find((k) => r.startsWith(k)) ?? ''] ?? ['¿Qué tengo para hoy?']), ...DE_SIEMPRE].slice(0, 4)
const caja: React.CSSProperties = { background: '#fff', border: '1px solid rgba(143,59,83,.25)', borderRadius: 12, padding: 14, marginTop: 12 }
const ojo: React.CSSProperties = { color: '#8F3B53', margin: '8px 0 0' }

const contexto = (m: Item): Mensaje => ({ de: m.de, t: (m.t + (m.vuelta?.ficha ? ` [ficha armada: ${JSON.stringify({ nombre: m.vuelta.ficha.nombre, categoria: m.vuelta.ficha.categoria, material: m.vuelta.ficha.material, horas: m.vuelta.ficha.partesHoras, materiales: m.vuelta.ficha.materiales, talles: m.vuelta.ficha.talles, plazo: m.vuelta.ficha.plazo, descripcion: m.vuelta.ficha.descripcion })}]` : m.vuelta?.propuesta ? ` [propuesto: ${m.vuelta.propuesta.titulo}]` : m.vuelta?.aMano ? ` [le dejaste para copiar: ${m.vuelta.aMano.cosas.map((c) => `${c.que}: ${c.despues}`).join(' | ').slice(0, 700)}]` : '')).slice(0, 1500) })

/** Lleva a la parte justa de una pantalla larga: el formulario tarda en aparecer, así que espera. */
function irA(ancla: string) {
  let n = 0
  const t = setInterval(() => {
    const el = document.getElementById(ancla)
    if (el) { const caja = el.closest('details'); if (caja) caja.open = true; el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.classList.add('ayudante-marca'); setTimeout(() => el.classList.remove('ayudante-marca'), 3500) }
    if (el || ++n > 24) clearInterval(t)
  }, 250)
}

/**
 * El ayudante, a mano en todo el panel. Lo monta AdminChrome una sola vez, así la
 * charla sigue aunque cambie de pantalla. En /admin/asistente ocupa la página; en
 * las demás es un botón abajo a la derecha que abre un costado. Nunca se abre solo.
 */
export default function Ayudante({ ruta, alActualizar }: { ruta: string; alActualizar: () => void }) {
  const pagina = ruta === '/admin/asistente', router = useRouter(), guarda = useAyudante() === 'guarda'
  const [abierto, setAbierto] = useState(false)
  const [items, setItems] = useState<Item[]>([{ id: 0, de: 'ia', t: 'Hola, Anush. ¿Qué hacemos?' }])
  const [texto, setTexto] = useState('')
  const [foto, setFoto] = useState<{ url: string; datos: string; archivo: File } | null>(null)
  const [espera, setEspera] = useState(false)
  const [hechos, setHechos] = useState<Hecho[] | null>(null), [pendientes, setPendientes] = useState<Nota[]>([])
  const [aviso, setAviso] = useState('')
  const [categorias, setCategorias] = useState<{ slug: string; name: string }[]>([])
  const n = useRef(1), fin = useRef<HTMLDivElement>(null)
  const seVe = pagina || abierto
  usePantallaVisible(abierto)
  useEffect(() => {
    if (!abierto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [abierto])
  useEffect(() => { if (seVe && items.length > 1) fin.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [items.length, espera, seVe])
  useEffect(() => { if (seVe && !categorias.length) createClient().from('categories').select('slug, name').order('sort_order').then(({ data }) => { if (data?.length) setCategorias(data as { slug: string; name: string }[]) }) }, [seVe, categorias.length])

  const verHistorial = async () => { const [r, m] = await Promise.all([historial(), notas()]).catch(() => [null, null] as const); if (r?.ok) { setHechos(r.data); setPendientes(m?.ok ? m.data : []) } else setAviso(r ? r.error : 'La conexión se cortó. Probá de nuevo.') }

  async function mandar(t: string) {
    t = t.trim() || (foto ? 'Te mando la foto de una prenda que terminé.' : '')
    if (!t || espera) return
    const F = foto, mio: Item = { id: n.current++, de: 'ella', t, foto: F?.url, archivo: F?.archivo }, todos = [...items, mio]
    setItems(todos); setTexto(''); setFoto(null); setEspera(true); setAviso('')
    const r = await hablar(todos.slice(1).map(contexto), { foto: F?.datos, ruta }).catch(() => null)
    setEspera(false)
    if (!r?.ok) { setItems(items); setTexto(t); setFoto(F); setAviso(r ? r.error : 'La conexión se cortó. Probá de nuevo.'); return }
    // Si sigue hablando de la misma prenda, la foto que ya mandó sigue valiendo.
    const archivo = F?.archivo ?? (r.data.ficha ? [...items].reverse().find((x) => x.vuelta?.ficha)?.archivo : undefined)
    setItems([...todos, { id: n.current++, de: 'ia', t: r.data.respuesta, vuelta: r.data, archivo }])
  }
  // Los botones «Preguntale a tu ayudante» de cada pantalla lo abren con la pregunta ya hecha.
  const oir = useRef<(t: string) => void>(() => {})
  useEffect(() => { oir.current = (t) => { if (!pagina) setAbierto(true); if (t && !espera) mandar(t); else setTexto(t) } })
  useEffect(() => {
    const f = (e: Event) => oir.current(String((e as CustomEvent<string>).detail ?? ''))
    window.addEventListener('admin:ayudante', f)
    return () => window.removeEventListener('admin:ayudante', f)
  }, [])
  const abrir = (link: string) => {
    if (!confirmLeaveWithUnsaved()) return
    const [, ancla] = link.split('#')
    router.push(link); setAbierto(window.innerWidth > 1100)
    if (ancla) irA(ancla)
  }
  const ultimaFicha = [...items].reverse().find((x) => x.vuelta?.ficha)?.id
  if (!seVe) return <button type="button" className="ayudante-boton" onClick={() => setAbierto(true)}>Tu ayudante</button>

  return (
    <section aria-label="Tu ayudante" className={pagina ? 'ayudante-pagina' : 'ayudante-costado'}>
      <div className="ayudante-cabeza">
        <div style={{ flex: 1, minWidth: 0 }}><h2>Tu ayudante</h2><p>{guarda ? 'Contesta una IA. Te lo deja armado y vos decidís.' : 'Contesta una IA. Te aconseja y te deja todo escrito; los cambios los hacés vos.'}</p></div>
        {guarda && <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" aria-expanded={!!hechos} onClick={() => (hechos ? setHechos(null) : verHistorial())}>Cambios</button>}
        {!pagina && <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" aria-label="Cerrar tu ayudante" onClick={() => setAbierto(false)}>Cerrar</button>}
      </div>
      <div className="ayudante-charla" aria-live="polite">
        {hechos && <Historial hechos={hechos} notas={pendientes} recargar={verHistorial} />}
        {items.map((m) => (
          <div key={m.id}>
            <div style={{ width: 'fit-content', maxWidth: '86%', marginLeft: m.de === 'ella' ? 'auto' : 0, padding: '10px 15px', borderRadius: 16, background: m.de === 'ella' ? '#8F3B53' : '#fff', boxShadow: m.de === 'ella' ? 'none' : '0 2px 10px -4px rgba(31,26,27,.18)', color: m.de === 'ella' ? '#fff' : '#1F1A1B', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local, todavía no está subida */}
              {m.foto && <img src={m.foto} alt="Foto que mandaste" style={{ display: 'block', maxHeight: 200, borderRadius: 10, marginBottom: 8 }} />}{m.t}
            </div>
            {m.vuelta?.negados.map((x) => <p key={x} style={ojo}>{x}</p>)}
            {m.vuelta?.ficha && (m.id === ultimaFicha ? <FichaNueva ficha={m.vuelta.ficha} archivo={m.archivo} categorias={categorias} abrir={abrir} /> : <p style={{ margin: '8px 0 0', color: '#6b6265' }}>La versión nueva de esta prenda está más abajo.</p>)}
            {m.vuelta?.revisar && <Precio r={m.vuelta.revisar} abrir={abrir} />}
            {m.vuelta?.propuesta && <Cambios p={m.vuelta.propuesta} archivo={m.archivo} alActualizar={pagina ? undefined : alActualizar} alGuardar={() => { window.dispatchEvent(new Event('admin:pendientes')); if (hechos) verHistorial() }} />}
            {m.vuelta?.aMano && <AMano p={m.vuelta.aMano} abrir={abrir} />}
            {m.vuelta?.resumen && <Numeros r={m.vuelta.resumen} abrir={abrir} />}
            {!!m.vuelta?.consejo?.length && m.vuelta.consejo.map((c) => <div key={c.de} style={caja}><b>{c.de}</b><Decidir de={[c.d]} /></div>)}
            {m.vuelta?.pedidos && <Pedidos p={m.vuelta.pedidos} pedir={mandar} abrir={abrir} />}
            {m.vuelta?.mensaje && <MensajeClienta m={m.vuelta.mensaje} />}
            {m.vuelta?.guia && <Pasos g={m.vuelta.guia} abrir={abrir} />}
            {m.vuelta?.siar && <ParaSiar p={m.vuelta.siar} ruta={ruta} />}
          </div>
        ))}
        {espera && <div role="status">Pensando…</div>}
        {items.length === 1 && <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>{ideasPara(ruta).map((x) => <button key={x} type="button" className="admin-btn admin-btn-secondary" style={{ textAlign: 'left', whiteSpace: 'normal', height: 'auto' }} onClick={() => mandar(x)}>{x}</button>)}</div>}
        <div ref={fin} />
      </div>
      <div className="ayudante-pie">
        {aviso && <p role="alert" style={{ ...ojo, margin: '0 0 8px' }}>{aviso}</p>}
        {foto && <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local */}
          <img src={foto.url} alt="Foto que vas a mandar" style={{ height: 72, borderRadius: 8 }} /><button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => setFoto(null)}>Sacar la foto</button></div>}
        <form onSubmit={(e) => { e.preventDefault(); mandar(texto) }} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer', position: 'relative' }}>Foto<input type="file" accept="image/*" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) try { setFoto({ ...(await achicarFoto(f, 900, 0.8)), archivo: f }) } catch { setAviso('Esa foto no se pudo abrir. Probá con otra, en JPG o PNG.') } }} /></label>
          <div className="admin-field" style={{ flex: 1, minWidth: 0, margin: 0 }}><textarea value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 768) { e.preventDefault(); mandar(texto) } }} rows={2} maxLength={1500} aria-label="Contale a tu ayudante" placeholder="Contame qué necesitás" /></div>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={espera}>Enviar</button>
        </form>
      </div>
    </section>
  )
}

/** Lo que habría que cambiar, para copiar y poner en su pantalla. */
function AMano({ p, abrir }: { p: NonNullable<Vuelta['aMano']>; abrir: (l: string) => void }) {
  return (
    <div style={caja}>
      {p.cosas.map((c, i) => (
        <div key={i} style={{ marginBottom: 14 }}>
          <b>{c.que}</b>
          {c.antes && <div style={{ color: '#6b6265', whiteSpace: 'pre-wrap' }}>Ahora: <Muestra v={c.antes} /></div>}
          <div style={{ whiteSpace: 'pre-wrap' }}>{c.antes ? 'Poné: ' : ''}<Muestra v={c.despues} /></div>
          {c.copiar && <div style={{ marginTop: 8 }}><Copiar t={c.despues} /></div>}
        </div>
      ))}
      {p.avisos.map((a) => <p key={a} style={ojo}>{a}</p>)}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{p.pantallas.map((x) => <button key={x.link} type="button" className="admin-btn admin-btn-primary" onClick={() => abrir(x.link)}>{x.t}</button>)}</div>
    </div>
  )
}

function Numeros({ r, abrir }: { r: NonNullable<Vuelta['resumen']>; abrir: (l: string) => void }) {
  return (
    <div style={caja}>
      <b>{r.titulo}</b>
      {r.filas.length > 0 && <dl className="ayudante-numeros">{r.filas.map((f) => <div key={f.t}><dt>{f.t}</dt><dd>{f.v}</dd></div>)}</dl>}
      {r.nota && <p style={{ margin: '8px 0 0', color: '#6b6265' }}>{r.nota}</p>}
      <button type="button" className="admin-btn admin-btn-secondary" style={{ marginTop: 12 }} onClick={() => abrir(r.link)}>{r.boton}</button>
    </div>
  )
}

function Pedidos({ p, pedir, abrir }: { p: NonNullable<Vuelta['pedidos']>; pedir: (t: string) => void; abrir: (l: string) => void }) {
  const [todos, setTodos] = useState(false), l = todos ? p.casos : p.casos.slice(0, 6)
  return (
    <div style={caja}>
      <b>{p.titulo}: {p.casos.length}</b>
      {l.map((c) => (
        <div key={c.codigo} style={{ padding: '10px 0', borderBottom: '1px solid rgba(31,26,27,.12)' }}>
          <div><b>{c.nombre || (c.donde === 'pedido' ? 'Pedido' : 'Encargo')}</b> <span style={{ color: '#6b6265' }}>{c.codigo}</span></div>
          <div>{c.que}</div>
          <div style={{ color: '#6b6265' }}>{c.estado}, entró {c.dias === 0 ? 'hoy' : c.dias === 1 ? 'ayer' : `hace ${c.dias} días`}{c.debe != null && c.debe > 0 ? `. Falta cobrar ${formatPrice(c.debe)} de ${formatPrice(c.total ?? 0)}` : ''}</div>
          {c.alertas.map((a) => <div key={a} style={{ color: '#8F3B53' }}>{a[0].toUpperCase() + a.slice(1)}</div>)}
          <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}><button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => pedir(`Preparame un mensaje para ${c.nombre ? `${c.nombre}, ` : ''}${c.codigo}`)}>Preparar mensaje</button><button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => abrir(c.donde === 'pedido' ? '/admin/pedidos' : '/admin/encargos')}>Abrir {c.donde === 'pedido' ? 'Pedidos' : 'Encargos'}</button></div>
        </div>
      ))}
      {!todos && p.casos.length > 6 && <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ marginTop: 10 }} onClick={() => setTodos(true)}>Ver los {p.casos.length}</button>}
    </div>
  )
}

function Copiar({ t }: { t: string }) {
  const [ya, setYa] = useState('')
  return <button type="button" className="admin-btn admin-btn-secondary" onClick={() => navigator.clipboard.writeText(t).then(() => setYa('Copiado'), () => setYa('No pude copiar: seleccioná el texto'))}>{ya || 'Copiar'}</button>
}
/** Se lo deja escrito. Lo manda ella, desde su WhatsApp. */
function MensajeClienta({ m }: { m: NonNullable<Vuelta['mensaje']> }) {
  const [t, setT] = useState(m.texto)
  const link = !m.link ? null : m.via === 'WhatsApp' ? `${m.link}?text=${encodeURIComponent(t)}` : `${m.link}?subject=${encodeURIComponent('Tu pedido en Dahila Crochet')}&body=${encodeURIComponent(t)}`
  return (
    <div style={caja}>
      <div className="admin-field" style={{ margin: 0 }}><label>Mensaje para {m.nombre || m.codigo}<textarea rows={6} value={t} onChange={(e) => setT(e.target.value)} /></label></div>
      {m.avisos.map((a) => <p key={a} style={ojo}>{a}</p>)}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        {link && <a className="admin-btn admin-btn-primary" href={link} target="_blank" rel="noopener noreferrer">{m.via === 'WhatsApp' ? 'Abrir su WhatsApp' : 'Abrir un mail'}</a>}<Copiar t={t} />
      </div>
      <p style={{ margin: '8px 0 0', color: '#6b6265' }}>{link ? 'No se manda solo: lo mandás vos.' : `El pedido no guarda su teléfono. Buscá ${m.codigo} en tu WhatsApp y pegalo ahí.`}</p>
    </div>
  )
}

function Pasos({ g, abrir }: { g: Guia; abrir: (l: string) => void }) {
  return (
    <div style={caja}>
      <b>{g.q}</b>
      <ol style={{ margin: '8px 0 0', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>{g.pasos.map((p) => <li key={p}>{p}</li>)}</ol>
      {g.ojo && <p style={ojo}>{g.ojo}</p>}
      {g.link !== '/admin/login' && <button type="button" className="admin-btn admin-btn-primary" style={{ marginTop: 12 }} onClick={() => abrir(g.link)}>{g.boton}</button>}
    </div>
  )
}

function ParaSiar({ p, ruta }: { p: { titulo: string; detalle: string }; ruta: string }) {
  const [t, setT] = useState(p.detalle), [estado, setEstado] = useState(''), [error, setError] = useState(''), guarda = useAyudante() === 'guarda'
  return (
    <div style={caja}>
      <b>Pedido para SIAR: {p.titulo}</b>
      <div className="admin-field" style={{ margin: '8px 0 0' }}><textarea aria-label="Detalle del pedido" rows={5} maxLength={1500} value={t} disabled={estado === 'listo'} onChange={(e) => setT(e.target.value)} /></div>
      {error && <p role="alert" style={ojo}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
        {!guarda ? null : estado === 'listo' ? <span role="status">Anotado. Lo ves en Cambios.</span> : <button type="button" className="admin-btn admin-btn-primary" disabled={!!estado || !t.trim()} onClick={async () => { setEstado('va'); setError(''); const r = await anotarParaSiar(p.titulo, t, ruta).catch(() => null); if (r?.ok) setEstado('listo'); else { setEstado(''); setError(r ? r.error : AVISO) } }}>{estado ? 'Anotando…' : 'Anotarlo'}</button>}
        <Copiar t={`${p.titulo}\n${t}`} />
      </div>
      {!guarda && <p style={{ margin: '8px 0 0', color: '#6b6265' }}>Copialo y mandáselo por WhatsApp.</p>}
    </div>
  )
}

function Historial({ hechos, notas, recargar }: { hechos: Hecho[]; notas: Nota[]; recargar: () => void }) {
  const [error, setError] = useState(''), [yendo, setYendo] = useState(0)
  return (
    <div className="admin-card" style={{ margin: 0 }}>
      {notas.length > 0 && <div style={{ marginBottom: 14 }}><b>Anotado para SIAR</b>{notas.map((x) => <details key={x.id} style={{ padding: '6px 0' }}><summary>{x.titulo}{x.resuelto_en ? ' (hecho)' : ''}</summary><p style={{ margin: '6px 0', whiteSpace: 'pre-wrap' }}>{x.detalle}</p><Copiar t={`${x.titulo}\n${x.detalle}`} /></details>)}</div>}
      {notas.length > 0 && <b>Lo que cambiaste</b>}
      {hechos.length === 0 && <p style={{ margin: 0 }}>Todavía no cambiaste nada desde acá.</p>}
      {hechos.map((h) => (
        <div key={h.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #eee' }}>
          <div style={{ flex: 1 }}>{h.titulo}<div style={{ fontSize: 13, color: '#6b6265' }}>{new Date(h.hecho_en).toLocaleString('es-UY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div></div>
          {h.vuelto_en ? <span style={{ color: '#6b6265' }}>Deshecho</span> : <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" disabled={!!yendo} onClick={async () => { setYendo(h.id); setError(''); const r = await volverAtras(h.id).catch(() => null); setYendo(0); if (r?.ok) notifySiteWideChange(); else setError(r ? r.error : AVISO); recargar() }}>{yendo === h.id ? 'Volviendo…' : 'Volver atrás'}</button>}
        </div>
      ))}
      {error && <p role="alert" style={ojo}>{error}</p>}
    </div>
  )
}

function Cambios({ p, archivo, alGuardar, alActualizar }: { p: Propuesta; archivo?: File; alGuardar: () => void; alActualizar?: () => void }) {
  const subida = useRef('')
  const [estado, setEstado] = useState<'' | 'guardando' | 'listo' | 'no' | 'vuelto'>(''), [id, setId] = useState(0), [error, setError] = useState('')
  const solo = p.filas.every((f) => ['orders', 'custom_orders', 'weaver_applications', 'product_costs'].includes(f.tabla)) // nada de esto se ve en la tienda
  const hacer = async (f: () => Promise<{ ok: boolean; error?: string } | null>, bien: 'listo' | 'vuelto') => { const antes = estado; setEstado('guardando'); setError(''); const r = await f().catch(() => null); if (r?.ok) { setEstado(bien); notifySiteWideChange(); alGuardar() } else { setEstado(antes); setError(r?.error ?? AVISO) } }
  return (
    <div style={caja}>
      {p.vista.map((v, i) => <div key={i} style={{ marginBottom: 12 }}><b>{v.que}</b><div style={{ color: '#6b6265', whiteSpace: 'pre-wrap' }}>Ahora: <Muestra v={v.antes} /></div><div style={{ whiteSpace: 'pre-wrap' }}>Quedaría: <Muestra v={v.despues} /></div></div>)}
      {p.avisos.map((a) => <p key={a} style={ojo}>{a}</p>)}
      {error && <p role="alert" style={ojo}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
        {(estado === '' || (estado === 'guardando' && !id)) && <><button type="button" className="admin-btn admin-btn-primary" disabled={estado === 'guardando'} onClick={() => hacer(async () => { if (archivo && !subida.current && p.filas.some((f) => f.despues?.includes('@foto'))) subida.current = await uploadAdminImage(archivo, 'products', p.titulo); const r = await aceptar(p.titulo, p.filas, subida.current || undefined); if (r.ok) setId(r.data); return r }, 'listo')}>{estado === 'guardando' ? 'Guardando…' : solo ? 'Aceptar' : 'Aceptar y publicar'}</button><button type="button" className="admin-btn admin-btn-secondary" disabled={estado === 'guardando'} onClick={() => setEstado('no')}>No, dejalo así</button></>}
        {(estado === 'listo' || (estado === 'guardando' && !!id)) && <><span role="status">{solo ? 'Listo, quedó guardado.' : 'Listo, ya está en la web.'}</span><button type="button" className="admin-btn admin-btn-secondary" disabled={estado === 'guardando'} onClick={() => hacer(() => volverAtras(id), 'vuelto')}>Volver atrás</button></>}
        {estado === 'no' && <span>No se cambió nada.</span>}{estado === 'vuelto' && <span role="status">Volvió como estaba.</span>}
        {(estado === 'listo' || estado === 'vuelto') && alActualizar && <button type="button" className="admin-btn admin-btn-secondary" onClick={alActualizar}>Actualizar esta pantalla</button>}
      </div>
    </div>
  )
}

const Muestra = ({ v }: { v: string }) => <>{/^#[0-9A-F]{6}$/i.test(v) && <span aria-hidden="true" style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 4, background: v, border: '1px solid rgba(31,26,27,.3)', marginRight: 6, verticalAlign: -2 }} />}{v}</>

function Cuenta({ horas, gasto, tarifa, setTarifa, margen }: { horas: number; gasto: number; tarifa: string; setTarifa: (v: string) => void; margen: number }) {
  const hora = parseMoneyUYU(tarifa) ?? 0, r = calcPrice({ hours: horas, materials: gasto, packaging: 40, others: 0, rate: hora, margin: margen, commission: 0 })
  return <>
    <div className="admin-field"><label>Tu hora, $<input value={tarifa} inputMode="numeric" onChange={(e) => setTarifa(e.target.value)} /></label></div>
    <p style={{ margin: '10px 0 0' }}>Material {formatPrice(gasto)}, empaque {formatPrice(40)}, {String(horas).replace('.', ',')} horas a {formatPrice(hora)} y {margen}% de margen.</p>
    <p style={{ margin: '4px 0 0' }}>Con tus números vale <b style={{ fontSize: 22 }}>{formatPrice(r.recommended)}</b></p>
  </>
}
const porHora = (precio: number, gasto: number, horas: number) => Math.max(0, Math.round((precio - gasto - 40) / horas))

function Precio({ r, abrir }: { r: Revision; abrir: (l: string) => void }) {
  const guarda = useAyudante() === 'guarda'
  const [h, setH] = useState(r.horas == null ? '' : String(r.horas).replace('.', ',')), [g, setG] = useState(r.material == null ? '' : String(r.material)), [tarifa, setTarifa] = useState('150')
  const horas = parseDecimal(h), gasto = parseMoneyUYU(g), listo = !!horas && horas > 0 && gasto != null
  const vale = listo ? calcPrice({ hours: horas, materials: gasto, packaging: 40, others: 0, rate: parseMoneyUYU(tarifa) ?? 0, margin: r.margen, commission: 0 }).recommended : 0, q = listo ? porHora(r.hoy, gasto, horas) : 0, pasos = listo && r.hoy < vale ? planStages(r.hoy, vale) : []
  return (
    <div style={caja}>
      <b>{r.nombre}</b>
      <div className="admin-form-grid" style={{ marginTop: 8 }}><div className="admin-field"><label>Horas de tejido<input value={h} inputMode="decimal" onChange={(e) => setH(e.target.value)} /></label></div><div className="admin-field"><label>Gasto en material, $<input value={g} inputMode="numeric" onChange={(e) => setG(e.target.value)} /></label></div></div>
      {r.dePanel && <p style={{ margin: '8px 0 0', color: '#6b6265' }}>Son las horas y el material cargados en Productos. Si no son los de verdad, corregilos acá.</p>}
      {listo ? <><Cuenta horas={horas} gasto={gasto} tarifa={tarifa} setTarifa={setTarifa} margen={r.margen} />
        <p style={{ margin: '4px 0 0' }}>Hoy sale {formatPrice(r.hoy)} y te quedan {formatPrice(q)} por hora de tejido.</p>
        {q < HOURLY_FLOOR_UYU && <p style={ojo}>Es menos que el salario mínimo por hora, que son {formatPrice(HOURLY_FLOOR_UYU)}.</p>}
        {pasos.length > 1 && <p style={{ margin: '4px 0 0' }}>Para no subir de golpe, el primer paso sería {formatPrice(pasos[0])}. {guarda ? <>Si lo querés, escribime: poné {r.nombre} a {pasos[0]}.</> : 'Se cambia en Productos, con el lápiz de esa prenda.'}</p>}{!guarda && <button type="button" className="admin-btn admin-btn-secondary" style={{ marginTop: 10 }} onClick={() => abrir('/admin/productos')}>Abrir Productos</button>}</> : <p style={{ margin: '8px 0 0' }}>Decime cuántas horas lleva y cuánto gastás, y hago la cuenta.</p>}
    </div>
  )
}

const PLAZOS: [string, string][] = [['0-0', 'Ya está hecha, en stock'], ['1-2', '1 a 2 semanas'], ['2-3', '2 a 3 semanas'], ['3-4', '3 a 4 semanas'], ['4-6', '4 a 6 semanas']]
function FichaNueva({ ficha, archivo, categorias, abrir }: { ficha: Ficha; archivo?: File; categorias: { slug: string; name: string }[]; abrir: (l: string) => void }) {
  const guarda = useAyudante() === 'guarda'
  const [f, setF] = useState({ nombre: ficha.nombre, categoria: ficha.categoria, descripcion: ficha.descripcion, material: ficha.material, talles: ficha.talles.join(', '), horas: ficha.horas == null ? '' : String(ficha.horas).replace('.', ','), gasto: ficha.costoMaterial == null ? '' : String(ficha.costoMaterial), plazo: ficha.plazo ? ficha.plazo.join('-') : '', precio: '' })
  const [tarifa, setTarifa] = useState('150'), [foto, setFoto] = useState<File | undefined>(archivo), [estado, setEstado] = useState<'' | 'guardando' | 'no'>(''), [id, setId] = useState(''), [error, setError] = useState('')
  const subida = useRef<{ de: File; url: string } | null>(null)
  const horas = parseDecimal(f.horas), gasto = parseMoneyUYU(f.gasto), listo = !!horas && horas > 0 && gasto != null
  const vale = listo ? calcPrice({ hours: horas, materials: gasto, packaging: 40, others: 0, rate: parseMoneyUYU(tarifa) ?? 0, margin: 15, commission: 0 }).recommended : null
  const precio = f.precio.trim() ? parseMoneyUYU(f.precio) : vale, q = listo && precio ? porHora(precio, gasto, horas) : null
  const c = (k: keyof typeof f, nombre: string, x: React.InputHTMLAttributes<HTMLInputElement> = {}) => <div className="admin-field"><label>{nombre}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...x} /></label></div>
  const plazos = !f.plazo || PLAZOS.some((x) => x[0] === f.plazo) ? PLAZOS : [...PLAZOS, [f.plazo, `${f.plazo.replace('-', ' a ')} semanas`] as [string, string]]

  async function guardar() {
    if (!f.nombre.trim()) return setError('Falta el nombre.')
    if (!listo) return setError('Faltan las horas y el gasto en material.')
    if (!f.plazo) return setError('Falta elegir cuándo se la llevan.')
    if (!precio || precio < 50) return setError('Ese precio no lo entiendo.')
    setEstado('guardando'); setError('')
    try {
      // La foto se sube una sola vez, aunque el guardado falle y se repita.
      if (foto && subida.current?.de !== foto) subida.current = { de: foto, url: await uploadAdminImage(foto, 'products', f.nombre) }
      const r = await guardarBorrador({ nombre: f.nombre.trim(), categoria: f.categoria, descripcion: f.descripcion, material: f.material, talles: f.talles.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8), horas: horas!, gasto: gasto!, plazo: f.plazo.split('-').map(Number) as [number, number], precio, foto: foto ? subida.current!.url : '', visto: ficha.visto })
      if (r.ok) setId(r.data); else setError(r.error)
    } catch { setError('No se pudo guardar. Fijate en Productos si quedó el borrador antes de repetirlo.') }
    setEstado('')
  }
  /** Sin permiso para guardar, la ficha pasa entera al formulario de Nuevo producto y la guarda ella. */
  const pasar = () => {
    dejarLista({ nombre: f.nombre.trim(), categoria: f.categoria, descripcion: f.descripcion, material: f.material, talles: f.talles.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8), horas: f.horas, gasto: f.gasto, plazo: f.plazo ? f.plazo.split('-').map(Number) as [number, number] : null, precio: precio ? String(Math.round(precio)) : '', foto })
    abrir('/admin/productos/nuevo')
  }
  if (id) return <div style={caja}><b>{f.nombre}</b> quedó como borrador. No se ve en la tienda hasta que la actives. <Link href={`/admin/productos/${id}`}>Abrirla en Productos</Link></div>
  if (estado === 'no') return <p style={{ margin: '8px 0 0', color: '#6b6265' }}>Descartada.</p>
  return (
    <div style={caja}>
      <b>Prenda nueva</b>
      <div className="admin-form-grid" style={{ marginTop: 8 }}>
        {c('nombre', 'Nombre', { maxLength: 60 })}
        <div className="admin-field"><label>Categoría<select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{categorias.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label></div>
        {c('material', 'Material', { maxLength: 60 })}{c('talles', 'Talles, separados por coma', { placeholder: 'sin talles' })}
        {c('horas', 'Horas de tejido', { inputMode: 'decimal' })}{c('gasto', 'Gasto en material, $', { inputMode: 'numeric' })}
        <div className="admin-field"><label>Cuándo se la llevan<select value={f.plazo} onChange={(e) => setF({ ...f, plazo: e.target.value })}><option value="">Elegí</option>{plazos.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label></div>
        <div className="admin-field"><label>Foto<input type="file" accept="image/*" onChange={(e) => setFoto(e.target.files?.[0] ?? foto)} /></label>{foto && <span style={{ fontSize: 13 }}>Va con foto.</span>}</div>
      </div>
      <div className="admin-field" style={{ marginTop: 8 }}><label>Descripción<textarea rows={4} maxLength={700} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></label></div>
      {listo ? <><Cuenta horas={horas} gasto={gasto} tarifa={tarifa} setTarifa={setTarifa} margen={15} />{c('precio', 'Precio que le ponés, $', { inputMode: 'numeric', placeholder: String(vale) })}
        {q != null && <p style={q < HOURLY_FLOOR_UYU ? ojo : { margin: '8px 0 0' }}>Te quedan {formatPrice(q)} por hora de tejido.{q < HOURLY_FLOOR_UYU ? ` Es menos que el salario mínimo, que son ${formatPrice(HOURLY_FLOOR_UYU)}.` : ''}</p>}</> : <p style={{ margin: '8px 0 0' }}>Para el precio me falta cuántas horas te llevó y cuánto gastaste en material.</p>}
      {ficha.avisos.map((a) => <p key={a} style={ojo}>{a}</p>)}
      {error && <p role="alert" style={ojo}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>{guarda ? <button type="button" className="admin-btn admin-btn-primary" disabled={estado === 'guardando'} onClick={guardar}>{estado === 'guardando' ? 'Guardando…' : 'Guardar como borrador'}</button> : <button type="button" className="admin-btn admin-btn-primary" onClick={pasar}>Pasarla a Nuevo producto</button>}<button type="button" className="admin-btn admin-btn-secondary" disabled={estado === 'guardando'} onClick={() => setEstado('no')}>Descartar</button></div>
    </div>
  )
}
