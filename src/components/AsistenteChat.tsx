'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { waLink } from '@/lib/whatsapp'
import { achicarFoto, fotoDelChat } from '@/lib/achicar-foto'
import Foto from './ui/Foto'
import { Icon } from './ui/Primitives'
import { globoDe } from '@/lib/personaje/globos'
import { usePantallaVisible } from '@/lib/use-pantalla-visible'
import { AsistenteBoton, AsistenteCara, type EstadoAsistente, type Globo, type UltimaRespuesta } from './AsistenteBoton'
import type { FotoElegida, LanaElegida, Respuesta } from '@/lib/asistente/cerebro'

type Msj = { de: 'ella' | 'ia'; t: string; fotos?: FotoElegida[]; lanas?: LanaElegida[]; opciones?: string[]; encargo?: Respuesta['encargo']; derivar?: boolean; resumen?: string; foto?: string; visto?: string }
const HOLA: Msj = { de: 'ia', t: '' }
/** El primer mensaje: qué es y para qué sirve, según dónde está, con respuestas para tocar. */
const arranque = (ruta: string): { t: string; opciones: string[] } => (ruta.startsWith('/encargo') || ruta.startsWith('/lanas')
  ? { t: 'Soy el asistente con IA de Dahila. Te ayudo a elegir la lana y a armar tu encargo. ¿Cómo la querés?', opciones: ['Que abrigue', 'Que no pique', 'Para el calor', 'Tengo una idea'] }
  : /^\/tienda\/[a-z0-9-]+$/.test(ruta)
    ? { t: 'Soy el asistente con IA de Dahila. ¿Qué querés saber de esta prenda?', opciones: ['¿Qué talle soy?', '¿Pica?', '¿La hacen en otro color?'] }
    : { t: 'Soy el asistente con IA de Dahila. Te ayudo a elegir una prenda, un talle o una lana.', opciones: ['Es para mí', 'Es para regalar', 'Algo ya tejido', 'Algo a medida'] })

/** Chat de la tienda. Contesta /api/asistente; acá no hay reglas ni claves. */
export function AsistenteChat({ enabled, waUrl }: { enabled: boolean; waUrl: string }) {
  const ruta = usePathname() ?? '/', router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [msjs, setMsjs] = useState<Msj[]>([HOLA])
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<EstadoAsistente>('reposo')
  const [ultima, setUltima] = useState<UltimaRespuesta | null>(null)
  const [foto, setFoto] = useState<{ url: string; datos: string; archivo: File } | null>(null), [aviso, setAviso] = useState('')
  const charla = useRef<HTMLDivElement>(null), elegir = useRef<HTMLInputElement>(null)
  const espera = estado === 'piensa'
  const cerrar = useCallback(() => setAbierto(false), [])
  usePantallaVisible(abierto)
  // La charla queda parada en su última pregunta: así la respuesta se lee desde el principio y no desde el final.
  const cuantos = msjs.length
  useEffect(() => {
    const c = charla.current, suyas = c?.querySelectorAll<HTMLElement>('.ac-ella'), u = suyas?.[suyas.length - 1]
    if (c && u) c.scrollTo({ top: u.offsetTop - c.offsetTop - 12, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [cuantos, espera, abierto])
  useEffect(() => {
    if (!abierto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [abierto, cerrar])
  // Las páginas pueden abrirlo con una pregunta ya hecha (los botones de /encargo) o con una foto (la cámara del buscador).
  const pedir = useRef<(t: string, f?: NonNullable<typeof foto>) => void>(() => {})
  useEffect(() => { pedir.current = decir })
  useEffect(() => {
    if (!enabled) return
    const oir = (e: Event) => { setAbierto(true); pedir.current((e as CustomEvent<string>).detail) }
    const mirar = async (e: Event) => {
      const archivo = (e as CustomEvent<File>).detail
      setAbierto(true); setAviso('')
      try { pedir.current('', { ...(await achicarFoto(archivo)), archivo }) } catch { setAviso('Esa foto no la pude abrir. Probá con otra.') }
    }
    document.documentElement.toggleAttribute('data-asistente', true)
    window.addEventListener('dahila:preguntar', oir); window.addEventListener('dahila:foto', mirar)
    return () => { document.documentElement.removeAttribute('data-asistente'); window.removeEventListener('dahila:preguntar', oir); window.removeEventListener('dahila:foto', mirar) }
  }, [enabled])
  // Lo que muestra el personaje sin que le pregunten: una vez por tipo de página, sin IA.
  const [globo, setGlobo] = useState<Globo | null>(null)
  useEffect(() => {
    if (!enabled || !(ruta === '/' || ruta === '/encargo' || /^\/tienda\/[a-z0-9-]+$/.test(ruta))) return
    const corta = new AbortController()
    fetch(`/api/asistente?ruta=${encodeURIComponent(ruta)}`, { signal: corta.signal }).then((r) => r.json()).then((j) => {
      const d = j.globo
      if (!d) return
      // En /encargo, tocar una lana la deja elegida en el formulario.
      if (d.porUso) for (const k of Object.keys(d.porUso)) d.porUso[k] = d.porUso[k].map((l: { id: string }) => ({ ...l, al: () => { window.dispatchEvent(new CustomEvent('dahila:lana', { detail: l.id })) } }))
      setGlobo(globoDe(d) as Globo | null)
    }).catch(() => {})
    return () => { corta.abort(); setGlobo(null) }
  }, [ruta, enabled])
  if (!enabled || ruta.startsWith('/admin') || ruta === '/carrito') return null

  async function preguntar(charla: Msj[], t: string, datos?: string): Promise<Msj> {
    const r: Msj = { de: 'ia', t: 'No pude contestar. Escribile a Anush por WhatsApp.', derivar: true, resumen: t }
    try {
      const res = await fetch('/api/asistente', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ruta, foto: datos, charla: charla.slice(1).map(({ de, t, fotos, visto }) => ({ de, t: visto ? `${t} (en la foto: ${visto})` : t, p: fotos?.map((f) => f.s) })) }) })
      const j = await res.json()
      if (j.ok) return { de: 'ia', t: j.respuesta, fotos: j.fotos, lanas: j.lanas, opciones: j.opciones, encargo: j.encargo, derivar: j.derivar, resumen: j.resumen, visto: j.visto }
      if (j.error) r.t = j.error
    } catch { /* queda el aviso de arriba */ }
    return r
  }
  async function decir(que: string, suelta?: NonNullable<typeof foto>) {
    const F = suelta ?? foto, t = que.trim() || (F ? 'Busco algo como lo de esta foto.' : '')
    if (!t || espera) return
    const van: Msj[] = [...msjs, { de: 'ella', t, foto: F?.url }]
    setMsjs(van); setTexto(''); setFoto(null); setAviso(''); setEstado('piensa')
    if (F) fotoDelChat.archivo = F.archivo
    const r = await preguntar(van, t, F?.datos)
    // Lo que se vio queda anotado en el mensaje de ella: la foto no se vuelve a mandar.
    setMsjs((m) => [...m.slice(0, -1), { ...m[m.length - 1], visto: r.visto }, r]); setEstado(r.fotos?.length || r.lanas?.length ? 'encontro' : r.derivar ? 'nosabe' : 'reposo')
    setUltima({ tipo: r.derivar ? 'no_lo_se' : 'contesta', productos: [...(r.fotos?.map((f) => f.s) ?? []), ...(r.lanas?.map((l) => l.id) ?? [])], dijo: t })
  }
  /** Lleva al formulario de encargos con lo elegido ya puesto. */
  function alFormulario(e: NonNullable<Msj['encargo']>) {
    const q = new URLSearchParams()
    if (e.prenda) q.set('desde', e.prenda)
    if (e.idea) q.set('idea', e.idea)
    if (e.lana) q.set('lana', e.lana)
    for (const c of e.colores) q.append('color', c)
    if (e.talle) q.set('talle', e.talle)
    if (e.medidas) q.set('medidas', e.medidas)
    if (e.detalles) q.set('detalles', e.detalles)
    if (ruta === '/encargo') window.dispatchEvent(new CustomEvent('dahila:encargo', { detail: q.toString() }))
    else router.push(`/encargo?${q}#armar`)
    if (window.innerWidth < 1000) cerrar()
  }

  const opciones = espera ? [] : msjs.length === 1 ? arranque(ruta).opciones : msjs.at(-1)?.opciones ?? []
  return (<>
    <AsistenteBoton abierto={abierto} estado={estado} ultima={ultima} globo={globo} ir={(h) => router.push(h)} onClick={() => setAbierto((a) => !a)} />
    {abierto && <div className="asistente-fondo" onClick={cerrar} />}
    {abierto && <section aria-label="Asistente de la tienda" className="asistente-chat" data-clarity-mask="true">
      <header className="ac-cabeza">
        <AsistenteCara estado={estado} />
        <div className="ac-titulo"><b>Asistente de Dahila</b><span>Es una IA, no Anush</span></div>
        <button type="button" className="ac-cerrar" onClick={cerrar}>Cerrar</button>
      </header>
      <div aria-live="polite" className="ac-charla" ref={charla}>
        {msjs.map((m, i) => {
          // El encargo se muestra una vez, en su última versión.
          const encargo = m.encargo && !msjs.slice(i + 1).some((x) => x.encargo) ? m.encargo : null
          const wa = m.derivar ? waLink(waUrl, `Hola Anush! Vengo de la web. ${m.resumen ?? ''}`) : null
          const waEncargo = encargo ? waLink(waUrl, ['Hola Anush! Quiero encargar:', ...encargo.texto.map((x) => `• ${x}`), '', '¿Me pasás presupuesto?'].join('\n')) : null
          return (
            <div key={i} className={m.de === 'ella' ? 'ac-msj ac-ella' : 'ac-msj'}>
              {/* eslint-disable-next-line @next/next/no-img-element -- la foto que mandó, solo en su pantalla */}
              {m.foto && <img src={m.foto} alt="La foto que mandaste" className="ac-suya" />}
              <div className="ac-burbuja">{i === 0 ? arranque(ruta).t : m.t}</div>
              {!!m.fotos?.length && (
                <div className="ac-tarjetas">
                  {m.fotos.map((f) => (
                    <Link key={f.s} href={`/tienda/${f.s}`} className="ac-tarjeta" onClick={() => { if (window.innerWidth < 720) cerrar() }}>
                      <span className="ac-foto" style={{ aspectRatio: '3 / 4' }}><Foto src={f.foto} alt={`${f.nombre}${f.pie ? `: ${f.pie}` : ''}`} fill sizes="180px" quality={82} style={{ objectFit: 'cover' }} /></span>
                      <b>{f.nombre}</b>{f.precio}. {f.plazo === 'en stock' ? 'Ya está tejida' : f.plazo === 'agotada por ahora' ? 'Agotada por ahora' : `Se teje en ${f.plazo}`}
                    </Link>
                  ))}
                </div>
              )}
              {!!m.lanas?.length && (
                <div className="ac-tarjetas">
                  {m.lanas.map((l) => (
                    <button key={l.id} type="button" className="ac-tarjeta ac-lana" disabled={espera} onClick={() => decir(`Me gusta la ${l.nombre}${l.color ? ` en ${l.color.toLowerCase()}` : ''}`)}>
                      <span className="ac-foto" style={{ aspectRatio: '1' }}><Foto src={l.foto} alt={`Lana ${l.nombre}${l.color ? `, ${l.color}` : ''}`} fill sizes="140px" quality={82} style={{ objectFit: 'cover' }} /></span>
                      <b>{l.nombre}</b>{l.color ? `${l.color}. ` : ''}{l.pie}
                    </button>
                  ))}
                </div>
              )}
              {encargo && (
                <div className="ac-encargo">
                  <b>Tu encargo hasta ahora</b>
                  <ul>{encargo.texto.map((x) => <li key={x}>{x}</li>)}</ul>
                  <div className="ac-acciones">
                    <button type="button" className="ac-boton" onClick={() => alFormulario(encargo)}>Seguir en el formulario</button>
                    {waEncargo && <a href={waEncargo} target="_blank" rel="noopener noreferrer" className="ac-boton ac-wa">Mandárselo a Anush</a>}
                  </div>
                </div>
              )}
              {wa && !encargo && <a href={wa} target="_blank" rel="noopener noreferrer" className="ac-boton ac-wa" style={{ marginTop: 8 }}>Seguir con Anush por WhatsApp</a>}
            </div>
          )
        })}
        {!!opciones.length && <div className="ac-opciones">{opciones.map((o) => <button key={o} type="button" onClick={() => decir(o)}>{o}</button>)}{msjs.length === 1 && <button type="button" onClick={() => elegir.current?.click()}>Buscar con una foto</button>}</div>}
        {espera && <div className="ac-msj"><div className="ac-burbuja ac-escribe" role="status" aria-label="Escribiendo"><i /><i /><i /></div></div>}
      </div>
      {(foto || aviso) && (
        <div className="ac-adjunta">
          {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local */}
          {foto && <img src={foto.url} alt="La foto que vas a mandar" />}
          <span role="status">{aviso || 'La mira una IA para buscar algo parecido. No se guarda.'}</span>
          {foto && <button type="button" className="ac-cerrar" onClick={() => setFoto(null)}>Sacar</button>}
        </div>
      )}
      <form className="ac-pie" onSubmit={(e) => { e.preventDefault(); decir(texto) }}>
        <button type="button" className="ac-camara" aria-label="Mandar una foto" disabled={espera} onClick={() => elegir.current?.click()}><Icon name="camera" size={24} /></button>
        <input ref={elegir} type="file" accept="image/*" hidden aria-label="Elegir una foto" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setAviso(''); try { setFoto({ ...(await achicarFoto(f)), archivo: f }) } catch { setAviso('Esa foto no la pude abrir. Probá con otra.') } }} />
        <input value={texto} onChange={(e) => { setTexto(e.target.value); if (!espera) setEstado(e.target.value ? 'escucha' : 'reposo') }} maxLength={500} aria-label="Tu consulta" placeholder={foto ? '¿Qué te gusta de esta?' : 'Escribí tu consulta'} autoComplete="off" enterKeyHint="send" />
        <button type="submit" className="ac-boton" disabled={espera || (!texto.trim() && !foto)}>Enviar</button>
      </form>
      <p className="ac-nota">Puede equivocarse: vale la ficha y lo que confirme Anush. <Link href="/terminos">Tus datos</Link></p>
    </section>}
  </>)
}
