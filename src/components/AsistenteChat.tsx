'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { waLink } from '@/lib/whatsapp'
import { buscarSinIA } from '@/lib/buscar-sin-ia'
import { achicarFoto, fotoDelChat } from '@/lib/achicar-foto'
import Foto from './ui/Foto'
import { Icon } from './ui/Primitives'
import { usePantallaVisible } from '@/lib/use-pantalla-visible'
import { Ovillo } from './ovillos/Ovillo'
import { Canasto, EnLaFoto, Rueda, useALaVista, type Chat } from './ovillos/lanzadores'
import { useLugar } from './ovillos/lugares'
import './ovillos/ovillos.css'
import { NOMBRE } from '@/lib/asistente/nombre.mjs'
import type { FotoElegida, LanaElegida, Respuesta } from '@/lib/asistente/cerebro'

type Msj = { de: 'ella' | 'ia'; t: string; fotos?: FotoElegida[]; lanas?: LanaElegida[]; opciones?: string[]; encargo?: Respuesta['encargo']; derivar?: boolean; resumen?: string; foto?: string; visto?: string; /** Se contestó acá, sin mandar nada: no va con la charla. */ aca?: boolean }
/** Lo que el chat cuenta de la prenda que está mirando (lib/asistente/presentar.mjs). */
type Presenta = { slug: string; nombre: string; dice: string; titulo: string; opciones: string[] }
const HOLA: Msj = { de: 'ia', t: '' }
const CATEGORIA = /^\/tienda\/(cardigans|tops|accesorios|sets|sweaters)$/
/** La prenda que está mirando, por la dirección. */
const fichaDe = (ruta: string) => (CATEGORIA.test(ruta) ? '' : ruta.match(/^\/tienda\/([a-z0-9-]+)$/)?.[1] ?? '')
const SOY = `Soy ${NOMBRE}, el asistente con IA de Dahila.`
/** El primer mensaje: qué es y para qué sirve, según dónde está, con respuestas para tocar. En una prenda, arranca hablando de esa. */
const arranque = (ruta: string, P: Presenta | null): { t: string; opciones: string[] } => {
  if (P) return { t: `${SOY}\n\n${P.dice}`, opciones: P.opciones }
  if (ruta.startsWith('/encargo') || ruta.startsWith('/lanas')) return { t: `${SOY} Te ayudo a elegir la lana y a armar tu encargo. ¿Cómo la querés?`, opciones: ['Que abrigue', 'Que no pique', 'Para el calor', 'Tengo una idea'] }
  if (fichaDe(ruta)) return { t: `${SOY} ¿Qué querés saber de esta prenda?`, opciones: ['¿Qué talle soy?', '¿Pica?', '¿La hacen en otro color?'] }
  return { t: `${SOY} Te ayudo a elegir una prenda, un talle o una lana.`, opciones: ['Es para mí', 'Es para regalar', 'Algo ya tejido', 'Algo a medida'] }
}
/** Lo que dice la entrada al chat, según la página: título y tres opciones para tocar. */
const entrada = (ruta: string, P: Presenta | null): Pick<Chat, 'titulo' | 'opciones' | 'dice' | 'corto'> => (fichaDe(ruta)
  ? { titulo: '¿Dudas con esta prenda?', dice: P?.dice ?? '', corto: P?.titulo ?? '', opciones: (P?.opciones ?? ['¿Qué talle soy?', '¿Pica?', '¿La hacen en otro color?']).map((t) => ({ t: CORTAS[t] ?? t, decir: t })) }
  : { titulo: '¿No sabés cuál elegir?', dice: '', corto: '', opciones: [{ t: 'Un regalo', decir: 'Busco un regalo' }, { t: 'Algo fresco', decir: 'Busco algo fresco para el calor' }, { t: 'A medida', decir: 'Quiero algo a medida' }] })
const CORTAS: Record<string, string> = { 'La quiero en otro color': 'En otro color', '¿La hacen en otro color?': '¿Otro color?', 'Es para regalar': 'Un regalo' }

/* La charla queda en su navegador hasta que cierre la pestaña, o hasta que la borre. */
const CHARLA = 'dahila_charla'
const leer = (d: () => Storage, k: string) => { try { return d().getItem(k) ?? '' } catch { return '' } }
const guardar = (d: () => Storage, k: string, v: string) => { try { if (v) d().setItem(k, v); else d().removeItem(k) } catch { /* sin memoria: dura lo que dure la página */ } }
const pasa = () => sessionStorage
const leerCharla = (): Msj[] => { try { const l = JSON.parse(leer(pasa, CHARLA) || '[]'); return Array.isArray(l) ? l.filter((m) => m && typeof m.t === 'string' && (m.de === 'ella' || m.de === 'ia')) : [] } catch { return [] } }

/** Chat de la tienda. Contesta /api/asistente; acá no hay reglas ni claves. */
export function AsistenteChat({ enabled, waUrl }: { enabled: boolean; waUrl: string }) {
  const ruta = usePathname() ?? '/', router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [presentadas, setPresentadas] = useState<Record<string, Presenta | null>>({}), ficha = fichaDe(ruta), presenta = presentadas[ficha] ?? null
  /** Cambia al borrar todo: una respuesta que venía en camino ya no se muestra. */
  const tanda = useRef(0)
  const [msjs, setMsjs] = useState<Msj[]>([HOLA])
  const [texto, setTexto] = useState('')
  const [espera, setEspera] = useState(false)
  const [foto, setFoto] = useState<{ url: string; datos: string; archivo: File } | null>(null), [aviso, setAviso] = useState('')
  const charla = useRef<HTMLDivElement>(null), elegir = useRef<HTMLInputElement>(null)
  const cerrar = useCallback(() => setAbierto(false), [])
  const canasto = useLugar('canasto'), enCanasto = useALaVista(canasto)
  /** Una foto elegida desde la página se manda de una; desde el panel espera a que la acompañe con palabras. */
  const directa = useRef(false), [montado, setMontado] = useState(false)
  useEffect(() => { const t = setTimeout(() => setMontado(true)); return () => clearTimeout(t) }, [])
  usePantallaVisible(abierto)
  useEffect(() => {
    // Se lee después de dibujar: en el servidor no hay navegador de nadie.
    const t = setTimeout(() => {
      const vieja = leerCharla()
      if (vieja.length) setMsjs((m) => (m.length > 1 ? m : [HOLA, ...vieja]))
    })
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (msjs.length < 2) return
    // Una pregunta sin contestar no se guarda. La foto que mandó tampoco.
    const l = msjs.slice(1).slice(-30).map((m) => ({ ...m, foto: undefined }))
    if (l.at(-1)?.de === 'ella') l.pop()
    if (l.length) guardar(pasa, CHARLA, JSON.stringify(l))
  }, [msjs])
  // Qué es la prenda que está mirando: viene armado de la tienda, sin IA.
  useEffect(() => {
    if (!enabled || !ficha || ficha in presentadas) return
    let va = true
    const t = setTimeout(() => fetch(`/api/asistente/prenda/${ficha}`).then((r) => r.json()).then((j) => { if (va) setPresentadas((p) => ({ ...p, [ficha]: j?.dice ? { ...j, slug: ficha } : null })) }).catch(() => {}), 600)
    return () => { va = false; clearTimeout(t) }
  }, [enabled, ficha, presentadas])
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
  const hablada = useRef('')
  /** Si ya venían charlando y abre el chat en otra prenda, le cuenta de esa. Una vez por prenda. */
  useEffect(() => {
    if (!abierto || espera || !presenta || hablada.current === presenta.slug) return
    hablada.current = presenta.slug
    if (msjs.length > 1 && !msjs.some((m) => m.t.includes(presenta.nombre))) queueMicrotask(() => setMsjs((m) => [...m, { de: 'ia', t: presenta.dice, opciones: presenta.opciones, aca: true }]))
  }, [abierto, espera, presenta, msjs])
  const pedir = useRef<(t: string, f?: NonNullable<typeof foto>) => void>(() => {})
  /** Si preguntan desde otro lado mientras todavía contesta, espera su turno. */
  const cola = useRef('')
  useEffect(() => {
    pedir.current = (t, f) => { if (espera && t) cola.current = t; else decir(t, f) }
    if (!espera && cola.current) { const t = cola.current; cola.current = ''; decir(t) }
  })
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
  if (!enabled || ruta.startsWith('/admin') || ruta === '/carrito') return null

  function borrarTodo() {
    tanda.current++; cola.current = ''; hablada.current = ''
    guardar(pasa, CHARLA, ''); setMsjs([HOLA]); setTexto(''); setFoto(null); setEspera(false)
    setAviso('Listo, se borró la charla.')
    setTimeout(() => setAviso((x) => (x === 'Listo, se borró la charla.' ? '' : x)), 4000)
  }
  async function preguntar(charla: Msj[], t: string, datos?: string): Promise<Msj> {
    const r: Msj = { de: 'ia', t: 'No pude contestar. Escribile a Anush por WhatsApp.', derivar: true, resumen: t }
    try {
      const body = JSON.stringify({ ruta, foto: datos, charla: charla.slice(1).filter((m) => !m.aca).map(({ de, t, fotos, visto }) => ({ de, t: visto ? `${t} (en la foto: ${visto})` : t, p: fotos?.map((f) => f.s) })) })
      const mandar = async () => {
        const res = await fetch('/api/asistente', { method: 'POST', headers: { 'content-type': 'application/json' }, body })
        if (res.status >= 500) throw new Error(`asistente ${res.status}`)
        return res.json()
      }
      // Un tropiezo del servidor o de la señal se arregla casi siempre probando de nuevo (25/12/2026: 2 de 19 en la vista previa).
      const j = await mandar().catch(() => new Promise((listo) => setTimeout(listo, 700)).then(mandar))
      if (j.ok && !j.sinIA) return { de: 'ia', t: j.respuesta, fotos: j.fotos, lanas: j.lanas, opciones: j.opciones, encargo: j.encargo, derivar: j.derivar, resumen: j.resumen, visto: j.visto }
      if (j.error) r.t = j.error
    } catch { /* queda el aviso de arriba */ }
    // Sin IA, una duda sobre la prenda que está mirando no se contesta con otras prendas.
    if (!datos && /^\/tienda\/[a-z0-9-]+$/.test(ruta) && !CATEGORIA.test(ruta)) {
      if (/talle|medida/i.test(t)) return { ...r, t: 'Los centímetros de cada talle están en esta misma ficha. Si estás entre dos, o no hay el tuyo, te la teje con tus medidas.' }
      if (/color/i.test(t)) return { ...r, t: 'Sí, se puede pedir en otros colores: los elegís en A medida, con fotos de cada lana.' }
      if (/pica/i.test(t)) return { ...r, t: 'Eso mejor te lo contesta Anush, que la tejió.' }
    }
    const halladas = datos ? [] : await buscarSinIA(t)
    return halladas.length ? { ...r, t: 'Ahora no puedo contestarte, pero esto encontré en la tienda. Si no es, escribile a Anush.', fotos: halladas } : r
  }
  async function decir(que: string, suelta?: NonNullable<typeof foto>) {
    const F = suelta ?? foto, t = que.trim() || (F ? 'Busco algo como lo de esta foto.' : '')
    if (!t || espera) return
    const mia = tanda.current
    const van: Msj[] = [...msjs, { de: 'ella', t, foto: F?.url }]
    setMsjs(van); setTexto(''); setFoto(null); setAviso(''); setEspera(true)
    if (F) fotoDelChat.archivo = F.archivo
    const r = await preguntar(van, t, F?.datos)
    if (mia !== tanda.current) return
    // Lo que se vio queda anotado en el mensaje de ella: la foto no se vuelve a mandar.
    setMsjs((m) => [...m.slice(0, -1), { ...m[m.length - 1], visto: r.visto }, r]); setEspera(false)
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

  /** Un mensaje, igual en el panel y en la franja. */
  function mensaje(m: Msj, i: number) {
  // El encargo se muestra una vez, en su última versión.
  const encargo = m.encargo && !msjs.slice(i + 1).some((x) => x.encargo) ? m.encargo : null
  const wa = m.derivar ? waLink(waUrl, `Hola Anush! Vengo de la web. ${m.resumen ?? ''}`) : null
  const waEncargo = encargo ? waLink(waUrl, [`Hola Anush! Quiero encargar:`, ...encargo.texto.map((x) => `• ${x}`), '', '¿Me pasás presupuesto?'].join('\n')) : null
  return (
    <div key={i} className={m.de === 'ella' ? 'ac-msj ac-ella' : 'ac-msj'}>
      {/* eslint-disable-next-line @next/next/no-img-element -- la foto que mandó, solo en su pantalla */}
      {m.foto && <img src={m.foto} alt="La foto que mandaste" className="ac-suya" />}
      <div className="ac-burbuja">{i === 0 ? arranque(ruta, presenta).t : m.t.replace(/\$ (?=\d)/g, '$\u00a0')}</div>
      {!!m.fotos?.length && (
        <div className="ac-tarjetas">
          {m.fotos.map((f) => (
            <Link key={f.s} href={`/tienda/${f.s}`} className="ac-tarjeta" onClick={() => { if (window.innerWidth < 720) cerrar() }}>
              <span className="ac-foto" style={{ aspectRatio: '3 / 4' }}><Foto src={f.foto} alt={`${f.nombre}${f.pie ? `: ${f.pie}` : ''}`} fill sizes="180px" quality={82} style={{ objectFit: 'cover' }} /></span>
              <b>{f.nombre}</b>{f.precio}{f.plazo && '. '}{!f.plazo ? '' : f.plazo === 'en stock' ? 'Ya está tejida' : f.plazo === 'agotada por ahora' ? 'Agotada por ahora' : `Se teje en ${f.plazo}`}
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
  }

  const opciones = espera ? [] : msjs.length === 1 ? arranque(ruta, presenta).opciones : msjs.at(-1)?.opciones ?? []
  // En el canasto se ve solo lo último: si nombra una prenda que ya mostró antes, la foto va igual.
  const yaVistas = (t: string) => [...new Map(msjs.flatMap((m) => m.fotos ?? []).filter((f) => t.includes(f.nombre)).map((f) => [f.s, f])).values()].slice(0, 2)
  const hayCharla = msjs.length > 1, desde = msjs.map((m) => m.de).lastIndexOf('ella')
  const chat: Chat = {
    ruta, espera, abierto, hayCharla, cuantos: msjs.length, ...entrada(ruta, presenta), abrir: () => setAbierto(true), cerrar, decir: (t) => { decir(t) }, aviso: abierto ? '' : aviso,
    pedirFoto: () => { directa.current = true; elegir.current?.click() },
    ultimo: hayCharla ? msjs.slice(desde).map((m, i) => mensaje(m.de === 'ella' || m.fotos?.length ? m : { ...m, fotos: yaVistas(m.t) }, desde + i)) : null,
    seguir: opciones.length && hayCharla ? <div className="ac-opciones">{opciones.map((o) => <button key={o} type="button" onClick={() => decir(o)}>{o}</button>)}</div> : null,
  }
  return (<>
    <input ref={elegir} type="file" accept="image/*" hidden aria-label="Elegir una foto" onChange={async (e) => {
      const f = e.target.files?.[0], ya = directa.current
      e.target.value = ''; directa.current = false; setAviso('')
      if (!f) return
      try { const x = { ...(await achicarFoto(f)), archivo: f }; if (ya) decir('', x); else setFoto(x) } catch { setAviso('Esa foto no la pude abrir. Probá con otra.') }
    }} />
    {montado && <><Rueda chat={chat} enCanasto={enCanasto} /><EnLaFoto chat={chat} /></>}
    {canasto && createPortal(<Canasto key={ruta} chat={chat} enTienda={ruta.startsWith('/tienda') || ruta.startsWith('/colecciones')} />, canasto)}
    {abierto && <div className="asistente-fondo" onClick={cerrar} />}
    {abierto && <section aria-label={`${NOMBRE}, asistente con IA de Dahila`} className="asistente-chat" data-clarity-mask="true">
      <header className="ac-cabeza">
        <Ovillo gesto={espera ? 'teje' : 'quieto'} lado={62} sigue />
        <div className="ac-titulo"><b>{NOMBRE}</b><span>Asistente con IA de Dahila. No es Anush</span></div>
        <button type="button" className="ac-cerrar" onClick={cerrar}>Cerrar</button>
      </header>
      <div aria-live="polite" className="ac-charla" ref={charla}>
        {msjs.map((m, i) => mensaje(m, i))}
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
        <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={500} aria-label="Tu consulta" placeholder={foto ? '¿Qué te gusta de esta?' : 'Escribí tu consulta'} autoComplete="off" enterKeyHint="send" />
        <button type="submit" className="ac-boton" disabled={espera || (!texto.trim() && !foto)}>Enviar</button>
      </form>
      {hayCharla && <p className="ac-mio">Esta charla queda en tu navegador. <button type="button" onClick={borrarTodo}>Borrarla</button></p>}
      <p className="ac-nota">Puede equivocarse: vale la ficha y lo que confirme Anush. <Link href="/terminos">Tus datos</Link></p>
    </section>}
  </>)
}
