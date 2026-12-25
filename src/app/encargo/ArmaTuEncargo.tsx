'use client'

import { Cita } from '@/components/Cita'
import type { Opinion } from '@/lib/testimonios'
import { useMiTalle } from '@/lib/mi-talle'
import { AyudaLana } from '@/components/AyudaLana'
import { Hebra } from '@/components/Hebra'
import { HEBRAS } from '@/lib/hebras'
import { MuestraTejida, DIBUJOS, FOTO_TEJIDO, dibujoPara, type Dibujo } from '@/components/MuestraTejida'
import { tonoDe } from '@/lib/colores'
import { fotoDelChat } from '@/lib/achicar-foto'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { dahila, Icon } from '@/components/ui/Primitives'
import { BLUR_DATA_URL, formatPrice } from '@/lib/types'
import { FIBERS, FIBER_INFO, esFavorita, grosorDe, ordenarLanas, temporadaDe, usoDePrenda, yarnExtraCost, type Fiber, type Yarn } from '@/lib/lanas'
import { primeroLaDestacada } from '@/lib/lana-destacada'
import { prepareImageForUpload } from '@/lib/media'
import { waLink } from '@/lib/whatsapp'
import { track, etiquetar } from '@/lib/analytics'
import { getAttribution } from '@/lib/attribution'
import { safeAction } from '@/lib/safe-action'
import { SITE_URL } from '@/lib/env'
import { submitEncargo } from './actions'

// El encargo de la web, en UN solo formulario (08/12/2026). Antes había dos
// (el armador y el formulario viejo, uno abajo del otro) y no se entendía
// cuál usar; tampoco se podían adjuntar fotos de referencia, que es lo
// primero que manda la gente por Instagram ("quiero algo así").
//
// Se elige prenda, lana, colores y talle tocando, se suman fotos si hay, y al
// final "¿Cómo seguimos?": por WhatsApp (abre el chat con todo escrito; es lo
// que mejor anda: el anuncio "te tejemos un conjunto a medida" trajo 12
// conversaciones a UYU 36) o "que me escriban" (queda guardado con las fotos
// y el código de seguimiento).

export interface PrendaArmador {
  slug: string
  name: string
  grupo: string
  /** Precio de lista aprobado (el mismo de la tarjeta de la tienda). */
  precio: number | null
  desde: boolean
  units: number | null
  baseId: string | null
  /** Lanas habilitadas para esta prenda (/admin/lanas). Vacío = todas. */
  lanas: string[]
  /** Monto que suma cada lana en esta prenda, cargado a mano en el admin. */
  extras: Record<string, number>
  /** Foto principal de la prenda (miniatura al elegirla). */
  foto: string | null
  /** Plazo de la prenda en semanas (el mismo de su ficha). */
  semanasMin: number | null
  semanasMax: number | null
}

export interface EncargoEnviado { code: string | null; name: string; email: string; fotosFallidas: number }

/** Abre el chat de la tienda con esta pregunta. El botón solo se ve si el asistente está prendido (globals.css, .ac-invita). */
const preguntar = (que: string) => window.dispatchEvent(new CustomEvent('dahila:preguntar', { detail: que }))

const TALLES = ['XS', 'S', 'M', 'L', 'XL']
const MAX_COLORES = 3
const MAX_FOTOS = 4
const GUARDADO = 'dahila-encargo'
const leerGuardado = () => { try { return localStorage.getItem(GUARDADO) ?? '' } catch { return '' } }
const noSubscribe = () => () => {}
const readSearch = () => window.location.search
// La fecha de hoy solo en el navegador (en el servidor, null): sin esto el
// render del servidor (UTC) y el del navegador (Uruguay) podían no coincidir.
const hoyClave = () => new Date().toDateString()
const sinFecha = () => null

/** "15 de enero": fecha concreta en vez de "X semanas" (Baymard: se entiende
 *  mejor una fecha que un plazo; ojo, se lee como promesa: va con "aprox."). */
function diaEn(semanas: number): Date {
  const d = new Date()
  d.setDate(d.getDate() + Math.round(semanas * 7))
  return d
}
function fechaEn(semanas: number): string {
  return diaEn(semanas).toLocaleDateString('es-UY', { day: 'numeric', month: 'long' })
}
/** "entre el 20 y el 27 de diciembre" (mismo mes) o "entre el 28 de diciembre y el 4 de enero". */
function rangoEn(min: number, max: number): string {
  const a = diaEn(min), b = diaEn(max)
  return a.getMonth() === b.getMonth() ? `entre el ${a.getDate()} y el ${fechaEn(max)}` : `entre el ${fechaEn(min)} y el ${fechaEn(max)}`
}

/** Trae el elemento elegido a la vista DENTRO de su riel horizontal, sin
 *  mover la página (scrollIntoView también scrollea en vertical). */
function alRiel(riel: HTMLElement | null, sel: string) {
  const el = riel?.querySelector<HTMLElement>(sel)
  if (!riel || !el) return
  const r = el.getBoundingClientRect(), c = riel.getBoundingClientRect()
  if (r.left < c.left || r.right > c.right) riel.scrollLeft += r.left - c.left
}

const paso: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 400, fontSize: 24, lineHeight: 1.2, color: dahila.ink900, margin: '0 0 16px',
  display: 'flex', alignItems: 'flex-start', gap: 10,
}
const nota: React.CSSProperties = { fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 400, color: dahila.ink700 }
const chip = (on: boolean): React.CSSProperties => ({
  minHeight: 44, minWidth: 48, padding: '0 16px', borderRadius: 999, cursor: 'pointer',
  border: `1px solid ${on ? dahila.ink900 : dahila.borderStrong}`,
  background: on ? dahila.ink900 : '#fff', color: on ? '#fff' : dahila.ink900,
  fontFamily: dahila.fontSans, fontSize: 16,
})
const input: React.CSSProperties = {
  width: '100%', minHeight: 44, padding: '10px 12px', borderRadius: 10, border: `1px solid ${dahila.borderStrong}`,
  fontFamily: dahila.fontSans, fontSize: 16, color: dahila.ink900, background: '#fff', boxSizing: 'border-box',
}

/** El título de cada paso: el número pasa a ser un tilde cuando ya está. */
function Titulo({ n, hecho, children }: { n: number; hecho: boolean; children: React.ReactNode }) {
  return <h3 style={paso}><span className="paso-num" data-hecho={hecho || undefined}>{hecho ? <Icon name="check" size={15} color="#fff" /> : n}{hecho && <span className="sr-only">Listo</span>}</span><span className="paso-texto">{children}</span></h3>
}

/** El tipo que guarda custom_orders (Cardigan/Top/Set/Otro), a partir de la prenda. */
function tipoDe(texto: string): string {
  if (/cardigan|chaleco|saco|campera/i.test(texto)) return 'Cardigan'
  if (/\btop|remera|musculosa|blusa/i.test(texto)) return 'Top'
  if (/\bset\b|conjunto/i.test(texto)) return 'Set'
  return 'Otro'
}

export function ArmaTuEncargo({ whatsappUrl, prendas, yarns, destacada = null, soloWhatsApp = false, onEnviado, opinion = null }: {
  /** Una clienta que encargó, al lado del botón de mandar. */
  opinion?: Opinion | null
  whatsappUrl: string
  prendas: PrendaArmador[]
  yarns: Yarn[]
  /** La que Anush promociona estos días, con su frase. */
  destacada?: { id: string; frase: string } | null
  /** La base no responde: solo la salida por WhatsApp, que no depende de ella. */
  soloWhatsApp?: boolean
  onEnviado: (r: EncargoEnviado) => void
}) {
  const search = useSyncExternalStore(noSubscribe, readSearch, () => '')
  const hoy = useSyncExternalStore(noSubscribe, hoyClave, sinFecha)
  // El asistente puede dejar el formulario armado con lo que se eligió charlando.
  const [armado, setArmado] = useState<string | null>(null)
  const params = new URLSearchParams(armado ?? search)
  const ideaUrl = (params.get('idea') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)

  const [prendaSel, setPrenda] = useState<string | null>(null)
  const prendaSlug = prendaSel ?? (prendas.some((p) => p.slug === params.get('desde')) ? params.get('desde')! : ideaUrl ? 'otra' : '')
  const [caminoSel, setCamino] = useState<'foto' | 'tienda' | 'idea' | null>(null)
  const [grupoSel, setGrupo] = useState<string | null>(null)
  const [ideaSel, setIdea] = useState<string | null>(null)
  const idea = ideaSel ?? ideaUrl
  const [lanaSel, setLana] = useState<string | null>(null)
  const yarnId = lanaSel ?? (yarns.some((y) => y.id === params.get('lana')) ? params.get('lana')! : '')
  const [fibraSel, setFibra] = useState<Fiber | null>(null)
  const [coloresSel, setColores] = useState<string[] | null>(null)
  const [otroColor, setOtroColor] = useState('')
  const [escribeColor, setEscribe] = useState(false)
  const miTalle = useMiTalle()
  const [talleSel, setTalle] = useState<string | null>(null)
  // Desde la ficha llega ?talle=M: ya marcado.
  const talle = talleSel ?? ([...TALLES, 'medida'].includes(params.get('talle') ?? '') ? params.get('talle')! : miTalle ?? '')
  const [medidasSel, setMedidas] = useState<string | null>(null)
  const medidas = medidasSel ?? (params.get('medidas') ?? '').slice(0, 200)
  const [notasSel, setNotas] = useState<string | null>(null)
  const notas = notasSel ?? (params.get('detalles') ?? '').slice(0, 300)
  // La muestra de colores y la ayuda con la lana (24/12/2026).
  const [dibujoSel, setDibujo] = useState<Dibujo | null>(null)
  const [verTejido, setVerTejido] = useState(false)
  const [verLana, setVerLana] = useState<'ayuda' | 'todas' | 'nada' | null>(null)
  useEffect(() => {
    const llenar = (e: Event) => {
      setArmado((e as CustomEvent<string>).detail)
      setPrenda(null); setIdea(null); setLana(null); setFibra(null); setColores(null); setTalle(null); setMedidas(null); setNotas(null)
      document.getElementById('armar')?.scrollIntoView({ behavior: 'smooth' })
    }
    const unaLana = (e: Event) => { setLana((e as CustomEvent<string>).detail); setColores([]); setFibra(null); document.getElementById('armar')?.scrollIntoView({ behavior: 'smooth' }) }
    window.addEventListener('dahila:encargo', llenar); window.addEventListener('dahila:lana', unaLana)
    return () => { window.removeEventListener('dahila:encargo', llenar); window.removeEventListener('dahila:lana', unaLana) }
  }, [])
  const [fotos, setFotos] = useState<{ file: File; url: string }[]>([])
  const [fotoError, setFotoError] = useState<string | null>(null)
  const [canal, setCanal] = useState<'whatsapp' | 'web'>('whatsapp')
  const [name, setName] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, startTransition] = useTransition()

  const prenda = prendas.find((p) => p.slug === prendaSlug) ?? null
  const yarn = yarns.find((y) => y.id === yarnId) ?? null
  const lanaUrl = yarns.some((y) => y.id === params.get('lana')) ? params.get('lana') : null
  const base = prenda?.baseId ? yarns.find((y) => y.id === prenda.baseId) ?? null : null

  const grupos = useMemo(() => {
    const m = new Map<string, PrendaArmador[]>()
    for (const p of prendas) m.set(p.grupo, [...(m.get(p.grupo) ?? []), p])
    return [...m.entries()]
  }, [prendas])

  // Desde la ficha (?desde=slug) llega con la prenda puesta; con ?idea=, en idea.
  const camino = caminoSel ?? (prenda ? 'tienda' : ideaUrl ? 'idea' : params.get('camino') === 'foto' ? 'foto' : null)
  const elegirCamino = (v: 'foto' | 'tienda' | 'idea') => { setCamino(v); setPrenda(v === 'tienda' ? (prenda?.slug ?? '') : 'otra') }
  const grupoVisible = grupoSel ?? prenda?.grupo ?? grupos[0]?.[0] ?? null
  const rielPrendas = useRef<HTMLDivElement>(null)
  useEffect(() => { alRiel(rielPrendas.current, '[aria-checked="true"]') }, [grupoVisible, camino, prendaSlug])

  // Las lanas de esta prenda (si Anush eligió cuáles) y por tipo.
  // Orden (Mati 13/12/2026): primero las que Anush más usa (Sole, Merino,
  // Ecosoft) y, según la prenda, las fibras que mejor le van (un buzo arranca
  // en lana; un top, en algodón). Los tipos se ordenan igual: el de la mejor
  // lana para esta prenda queda primero y elegido.
  const uso = usoDePrenda(prenda ? `${prenda.grupo} ${prenda.name}` : idea)
  const lanasPrenda = primeroLaDestacada(ordenarLanas(prenda && prenda.lanas.length > 0 ? yarns.filter((y) => prenda.lanas.includes(y.id)) : yarns, uso), destacada?.id, uso)
  // Solo si le va a lo que está armando: si no, no se la nombra.
  const recomendada = destacada && lanasPrenda[0]?.id === destacada.id ? lanasPrenda[0] : null
  const fibras = [...new Set(lanasPrenda.map((y) => y.fiber))].filter((f) => FIBERS.includes(f))
  const fibraSugerida: Fiber | null = base && fibras.includes(base.fiber) ? base.fiber : lanasPrenda[0]?.fiber ?? null
  const fibra: Fiber | null = fibraSel && fibras.includes(fibraSel) ? fibraSel : yarn && fibras.includes(yarn.fiber) ? yarn.fiber : fibraSugerida ?? fibras[0] ?? null
  const lanasVisibles = lanasPrenda.filter((y) => y.fiber === fibra)

  // Desde /lanas (?lana=…) la elegida puede ser la 15.ª del riel y su tipo la
  // 4.ª pestaña: se traen las dos a la vista.
  const rielTipos = useRef<HTMLDivElement>(null)
  const rielLanas = useRef<HTMLDivElement>(null)
  useEffect(() => {
    alRiel(rielTipos.current, '[aria-selected="true"]')
    alRiel(rielLanas.current, '[aria-checked="true"]')
  }, [fibra, yarnId])

  const extra = (y: Yarn): number | null => {
    if (!prenda) return null
    if (prenda.extras[y.id] != null) return prenda.extras[y.id]
    return yarnExtraCost(y, prenda.units, base)
  }
  const extraElegida = yarn ? extra(yarn) : null
  // Precio de la prenda más lo que suma la lana, si se sabe. Con una lana
  // elegida cuyo costo no se puede calcular, se dice que se confirma.
  const total = prenda?.precio != null ? prenda.precio + (extraElegida ?? 0) : null
  const lanaAConfirmar = Boolean(yarn) && extraElegida == null

  // Desde el visor de /lanas llega ?lana=…&color=…: ese color ya marcado.
  const coloresUrl = params.getAll('color').filter((n) => yarn?.colors.some((c) => c.name === n) || yarn?.otrosColores?.includes(n) || (!yarn && HEBRAS.some((h) => h.nombre === n))).slice(0, MAX_COLORES)
  const colores = coloresSel ?? coloresUrl
  const toggleColor = (c: string) => setColores((p) => { const prev = p ?? colores; return prev.includes(c)
    ? prev.filter((x) => x !== c)
    : prev.length >= MAX_COLORES ? prev : [...prev, c] })
  const elegirLana = (id: string) => { setLana(id); setColores([]) }
  // Los colores se eligen viendo la hebra: la de la lana elegida o, sin lana,
  // la de Sole, el algodón que Anush más usa.
  const paraElegir: { nombre: string; hex: string | null; foto: string | null }[] = yarn?.colors.length
    ? yarn.colors.map((c) => ({ nombre: c.name, hex: c.hex ?? null, foto: c.image_url ?? null }))
    : HEBRAS
  const tonos = colores.map((c) => paraElegir.find((x) => x.nombre === c)?.hex ?? tonoDe(c) ?? '#D8CBB8')
  const dibujo: Dibujo = dibujoSel ?? dibujoPara(prenda?.name ?? '', colores.length)
  const tejidoDado = !verTejido && !dibujoSel && (Boolean(prenda) || camino === 'foto')

  const sumarFotos = async (lista: FileList | File[] | null) => {
    if (!lista) return
    setFotoError(null)
    const nuevas: { file: File; url: string }[] = []
    for (const f of Array.from(lista).slice(0, MAX_FOTOS - fotos.length)) {
      // Achicada en el navegador (JPEG ≤1600 px): sube rápido con datos
      // móviles y entra en el tope del servidor.
      const p = await prepareImageForUpload(f)
      if (!/^image\/(jpeg|png|webp)$/.test(p.contentType)) { setFotoError('Alguna foto no se pudo leer (las de iPhone en HEIC a veces fallan). Probá con otra o mandala por WhatsApp.'); continue }
      const file = new File([p.blob], `referencia.${p.ext}`, { type: p.contentType })
      nuevas.push({ file, url: URL.createObjectURL(file) })
    }
    setFotos((prev) => [...prev, ...nuevas].slice(0, MAX_FOTOS))
  }

  // La foto que mandó en la charla viene con ella al formulario.
  const traerFoto = useRef(async () => {})
  useEffect(() => { traerFoto.current = async () => { const f = fotoDelChat.archivo; if (f) { fotoDelChat.archivo = null; await sumarFotos([f]) } } })
  useEffect(() => {
    const traer = () => { void traerFoto.current() }
    if (window.location.search) traer()
    window.addEventListener('dahila:encargo', traer)
    return () => window.removeEventListener('dahila:encargo', traer)
  }, [])

  // Con una foto alcanza: es como más se pide por Instagram.
  const tieneQue = Boolean(prenda || idea.trim() || fotos.length > 0)
  const tieneTalle = Boolean(talle || medidas.trim())
  const listo = tieneQue && tieneTalle

  // ── Medición del recorrido (13/12/2026) ──────────────────────────────
  // Cada paso alcanzado una sola vez (encargo_paso) y, si se va sin mandar,
  // hasta dónde llegó (encargo_abandono). Con la etiqueta de Clarity se
  // filtran las grabaciones de quienes abandonaron en cada paso.
  const pasos = useRef<string[]>([])
  const enviado = useRef(false)
  const pasoActual = [
    prendaSlug && 'prenda', fotos.length > 0 && 'foto', yarnId && 'lana', colores.length > 0 && 'color',
    (talle || medidas.trim()) && 'talle', canal === 'web' && 'datos',
  ].filter(Boolean) as string[]
  useEffect(() => {
    for (const p of pasoActual) {
      if (pasos.current.includes(p)) continue
      pasos.current.push(p)
      track('encargo_paso', { paso: p, prenda: prenda?.slug ?? (idea ? 'idea' : ''), lana: yarn?.name ?? '' })
      etiquetar('encargo_paso', p)
    }
  })
  useEffect(() => {
    const alIrse = () => {
      if (enviado.current || pasos.current.length === 0) return
      track('encargo_abandono', { ultimo_paso: pasos.current.at(-1), pasos: pasos.current.join(','), prenda: prenda?.slug ?? '' })
      enviado.current = true // una sola vez
    }
    window.addEventListener('pagehide', alIrse)
    return () => window.removeEventListener('pagehide', alIrse)
  }, [prenda?.slug])

  const resumen = (): string[] => {
    const l: string[] = []
    if (prenda) l.push(`• Prenda: ${prenda.name} (${SITE_URL}/tienda/${prenda.slug})`)
    else if (idea.trim()) l.push(`• Idea: ${idea.trim()}`)
    else if (fotos.length) l.push('• Como en la foto que te mando')
    if (yarn) l.push(`• Lana: ${yarn.name}${yarn.brand ? ` (${yarn.brand})` : ''}`)
    else l.push('• Lana: quiero que me aconsejes')
    const cols = [...colores.map((c) => {
      const code = yarn?.colors.find((x) => x.name === c)?.code
      return code ? `${c} (${code})` : c
    }), otroColor === 'Que me aconseje Anush' ? 'aconsejame vos' : otroColor.trim()].filter(Boolean)
    if (cols.length) l.push(`• Colores: ${cols.join(', ')}`)
    if (dibujoSel) l.push(`• Tejido: ${DIBUJOS.find(([d]) => d === dibujoSel)![1].toLowerCase()}`)
    if (talle === 'medida') l.push(`• A medida${medidas.trim() ? `: ${medidas.trim()}` : ' (te paso mis medidas)'}`)
    else if (talle) l.push(`• Talle: ${talle}${medidas.trim() ? ` (${medidas.trim()})` : ''}`)
    if (notas.trim()) l.push(`• Detalles: ${notas.trim()}`)
    if (total != null) l.push(`• Precio que vi: ${prenda?.desde ? 'desde ' : ''}${formatPrice(total)}${lanaAConfirmar ? ' + la lana, a confirmar' : ''}`)
    return l
  }
  const href = waLink(whatsappUrl, ['Hola Anush! Quiero encargar:', ...resumen(), '', fotos.length ? 'Te mando las fotos de referencia acá 👇' : '¿Me pasás presupuesto?'].join('\n')) ?? '#'

  // "Todavía no estoy lista": lo armado queda en este celular, sin mails ni cuenta.
  // Las fotos no se guardan: pesan y son de ella.
  const guardado = useSyncExternalStore(noSubscribe, leerGuardado, () => '')
  const [seGuardo, setSeGuardo] = useState(false), [cerroGuardado, setCerroGuardado] = useState(false)
  const guardar = () => {
    const q = new URLSearchParams()
    if (prenda) q.set('desde', prenda.slug); else if (idea.trim()) q.set('idea', idea.trim())
    if (yarnId) q.set('lana', yarnId)
    colores.forEach((c) => q.append('color', c))
    if (talle) q.set('talle', talle)
    if (medidas.trim()) q.set('medidas', medidas.trim())
    if (notas.trim()) q.set('detalles', notas.trim())
    try { localStorage.setItem(GUARDADO, q.toString()); setSeGuardo(true); track('encargo_guardado', eventoProps()) } catch { setSeGuardo(false) }
  }

  const eventoProps = () => ({ desde: prenda?.slug ?? 'idea', lana: yarn?.name ?? (yarnId || 'sin elegir'), talle: talle || 'sin', fotos: fotos.length })

  const enviarWeb = () => {
    setError(null)
    if (!listo) { setError(!tieneQue ? 'Sumá una foto, elegí una prenda o contame tu idea.' : 'Elegí tu talle o poné tus medidas.'); return }
    if (name.trim().length < 2) { setError('Contame cómo te llamás.'); return }
    if (!whatsapp.trim() && !email.trim()) { setError('Dejá tu WhatsApp o tu mail para poder responderte.'); return }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('El mail no parece válido.'); return }
    const fd = new FormData()
    fd.set('name', name)
    fd.set('email', email)
    fd.set('whatsapp', whatsapp)
    fd.set('tipo', tipoDe(prenda ? `${prenda.grupo} ${prenda.name}` : idea))
    fd.set('talle', TALLES.includes(talle) ? talle : '')
    fd.set('message', resumen().join('\n').slice(0, 1500))
    for (const f of fotos) fd.append('fotos', f.file)
    const a = getAttribution()
    if (a?.utm_source) fd.set('utm_source', a.utm_source)
    if (a?.utm_medium) fd.set('utm_medium', a.utm_medium)
    if (a?.utm_campaign) fd.set('utm_campaign', a.utm_campaign)
    if (a?.referrer_host) fd.set('referrer_host', a.referrer_host)
    startTransition(async () => {
      const res = await safeAction(() => submitEncargo(fd))
      if (!res) { setError('No se pudo enviar: parece que se cortó la conexión. Lo que elegiste sigue acá; probá de nuevo o mandalo por WhatsApp.'); return }
      if (!res.ok) { setError(res.error || 'No se pudo enviar el encargo.'); return }
      enviado.current = true
      track('encargo_sent', eventoProps(), { name: 'generate_lead', params: { lead_source: 'encargo', value: total ?? undefined, currency: total != null ? 'UYU' : undefined } })
      onEnviado({ code: res.code ?? null, name: name.trim(), email: email.trim(), fotosFallidas: res.fotosFallidas ?? 0 })
    })
  }

  let n = 0
  const numero = () => ++n

  return (
    <section id="armar" aria-labelledby="armar-titulo" style={{
      scrollMarginTop: 96, background: dahila.cream50, border: `1px solid ${dahila.border}`, borderRadius: 18,
      padding: 'clamp(18px, 4vw, 28px)', display: 'flex', flexDirection: 'column', gap: 38,
    }}>
      <h2 id="armar-titulo" className="sr-only">Tu encargo</h2>
      {guardado && !seGuardo && !cerroGuardado && !search && (
        <div className="armar-guardar" style={{ padding: 0, border: 0 }}>
          <span>La última vez dejaste un encargo armado.</span>
          <button type="button" onClick={() => { setArmado(guardado); setCerroGuardado(true) }}>Seguir con ese</button>
        </div>
      )}

      {/* Qué: tres caminos a la vista (24/12/2026). */}
      <div>
        <Titulo n={numero()} hecho={tieneQue}>¿Qué querés que te teja?</Titulo>
        <button type="button" className="ac-invita" onClick={() => preguntar('Quiero encargar algo a medida, ¿me ayudás a armarlo?')}>Prefiero armarlo charlando con la IA</button>
        <div role="radiogroup" aria-label="¿Qué querés que te teja?" className="armar-caminos">
          {([
            ['tienda', 'shopping-bag', 'Algo de la tienda'],
            ['foto', 'camera', 'Algo como mi foto'],
            ['idea', 'chat-text', 'Una idea mía'],
          ] as const).map(([v, icono, t]) => (
            <button key={v} type="button" role="radio" aria-checked={camino === v} onClick={() => elegirCamino(v)}>
              <Icon name={icono} size={26} color={dahila.wine600} />
              <span>{t}</span>
            </button>
          ))}
        </div>

        {camino === 'tienda' && (
          <div style={{ marginTop: 18 }}>
            <div className="armar-grupos" role="group" aria-label="Tipo de prenda">
              {grupos.map(([g]) => (
                <button key={g} type="button" aria-pressed={g === grupoVisible} onClick={() => setGrupo(g)} style={{ ...chip(g === grupoVisible), flexShrink: 0 }}>{g}</button>
              ))}
            </div>
            <div ref={rielPrendas} role="radiogroup" aria-label="Prenda" className="armar-prendas">
              {(grupos.find(([g]) => g === grupoVisible)?.[1] ?? []).map((p) => (
                <button key={p.slug} type="button" role="radio" aria-checked={p.slug === prendaSlug} onClick={() => setPrenda(p.slug)}>
                  <span className="armar-prenda-foto">
                    {p.foto && <Image src={p.foto} alt="" fill sizes="150px" quality={82} placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />}
                    {p.slug === prendaSlug && <i aria-hidden="true">✓</i>}
                  </span>
                  <span className="armar-prenda-nombre">{p.name}</span>
                  {p.precio != null && <span className="armar-prenda-precio">{p.desde ? 'Desde ' : ''}{formatPrice(p.precio)}</span>}
                </button>
              ))}
            </div>
            {prenda && hoy && prenda.semanasMax ? (
              <p className="armar-fecha"><strong>{prenda.name}.</strong> Si la encargás hoy, sale aprox. {prenda.semanasMin && prenda.semanasMin !== prenda.semanasMax ? rangoEn(prenda.semanasMin, prenda.semanasMax) : `el ${fechaEn(prenda.semanasMax)}`}.</p>
            ) : null}
          </div>
        )}
        {(camino === 'idea' || camino === 'foto') && (
          <input aria-label="Tu idea" placeholder={camino === 'foto' ? '¿Qué es? Si querés aclarar' : 'Un chaleco corto con flores'} value={idea} onChange={(e) => setIdea(e.target.value)} style={{ ...input, minHeight: 52, marginTop: 14 }} maxLength={160} />
        )}
        {/* La foto de referencia es lo primero que manda la gente por
            Instagram: un renglón entero, y más grande si vino por eso. */}
        {camino && (
          <div className="armar-fotos">
            {fotos.map((f, i) => (
              <span key={f.url} className="armar-foto">
                {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:), no pasa por ningún servidor */}
                <img src={f.url} alt={`Foto de referencia ${i + 1}`} />
                <button type="button" aria-label={`Quitar la foto ${i + 1}`} onClick={() => { URL.revokeObjectURL(f.url); setFotos((p) => p.filter((x) => x !== f)) }}><span><Icon name="x" size={12} color="#fff" /></span></button>
              </span>
            ))}
            {fotos.length < MAX_FOTOS && (
              <label className={camino === 'foto' && fotos.length === 0 ? 'armar-sumar armar-sumar--grande' : 'armar-sumar'}>
                <Icon name="camera" size={22} color={dahila.wine600} />
                <span>{fotos.length ? 'Sumar otra' : camino === 'foto' ? 'Elegir la foto' : 'Sumar una foto, si tenés'}</span>
                <input type="file" accept="image/*" multiple hidden onChange={(e) => { void sumarFotos(e.target.files); e.target.value = '' }} />
              </label>
            )}
          </div>
        )}
        {fotoError && <p role="alert" style={{ ...nota, color: '#7a1e2f', margin: '8px 0 0' }}>{fotoError}</p>}
      </div>

      {/* La lana: dos puertas y ninguna obligatoria. Quien no teje pide ayuda;
          quien sabe, abre el catálogo de siempre. Desde /lanas viene abierto. */}
      {lanasPrenda.length > 0 && (
        <div>
          <Titulo n={numero()} hecho={Boolean(yarn)}>La lana <span style={nota}>si querés elegirla</span></Titulo>
          {yarn && <p className="armar-dice">Elegiste <strong>{yarn.name}</strong>. <button type="button" onClick={() => { setLana(''); setColores([]) }}>Sacarla</button></p>}
          <div className="armar-puertas">
            <button type="button" aria-expanded={(verLana ?? (lanaUrl ? 'todas' : null)) === 'todas'} onClick={() => setVerLana((x) => ((x ?? (lanaUrl ? 'todas' : null)) === 'todas' ? 'nada' : 'todas'))}>
              <strong>La elijo yo</strong>
              <span>Ves las {lanasPrenda.length} con foto, grosor y precio.</span>
            </button>
            <button type="button" aria-expanded={verLana === 'ayuda'} onClick={() => setVerLana((x) => (x === 'ayuda' ? 'nada' : 'ayuda'))}>
              <strong>Ayudame a elegir</strong>
              <span>Me decís cómo la querés y te muestro tres.</span>
            </button>
          </div>
          {!yarn && recomendada && (
            <div className="lana-destacada">
              {recomendada.image_url && <span className="lana-destacada-foto"><Image src={recomendada.image_url} alt="" fill sizes="56px" quality={82} unoptimized={recomendada.image_url.startsWith('/lanas/')} style={{ objectFit: 'cover' }} /></span>}
              <div>
                <p>Estos días recomiendo <strong>{recomendada.name}</strong>.{destacada!.frase && <span>{destacada!.frase}</span>}</p>
                <button type="button" onClick={() => { elegirLana(recomendada.id); setFibra(null); setVerLana('todas') }}>Elegir esta lana</button>
              </div>
            </div>
          )}
          {!yarn && <p className="armar-dice armar-puertas-pie">¿No tenés idea? Seguí de largo y la elegimos juntas por WhatsApp.</p>}
          {verLana === 'ayuda' && <AyudaLana prenda={prenda ? `${prenda.grupo} ${prenda.name}` : idea} yarns={lanasPrenda} elegida={yarnId} onElegir={elegirLana} tejido={dibujoSel} onTejido={setDibujo} />}
          {(verLana ?? (lanaUrl ? 'todas' : null)) === 'todas' && (
            <div className="armar-todas">
              {fibras.length > 1 && (
                <div ref={rielTipos} role="tablist" aria-label="Tipo de lana" className="armar-grupos">
                  {fibras.map((f) => (
                    <button key={f} type="button" role="tab" aria-selected={f === fibra} onClick={() => setFibra(f)} style={{ ...chip(f === fibra), flexShrink: 0 }}>{FIBER_INFO[f].label}</button>
                  ))}
                </div>
              )}
              {fibra && <p className="armar-dice" style={{ marginBottom: 12 }}>{FIBER_INFO[fibra].corto}</p>}
              <div ref={rielLanas} role="radiogroup" aria-label="Lana" className="armar-lanas">
                {lanasVisibles.map((y) => {
                  const on = y.id === yarnId, e = extra(y), g = grosorDe(y.specs), t = temporadaDe(y.specs)
                  return (
                    <button key={y.id} type="button" role="radio" aria-checked={on} onClick={() => elegirLana(y.id)}>
                      <span className="armar-lana-foto">
                        {y.image_url && <Image src={y.image_url} alt="" fill sizes="164px" quality={82} unoptimized={y.image_url.startsWith('/lanas/')} placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />}
                        {y.id === recomendada?.id ? <em>La que recomiendo</em> : esFavorita(y) && <em>La que más uso</em>}
                        {on && <i aria-hidden="true">✓</i>}
                      </span>
                      <strong>{y.name}</strong>
                      {/* Grosor y temporada en palabras: "aguja 6 - 7 mm" no le dice nada a quien no teje. */}
                      <span>{[g && `Grosor ${g.label.toLowerCase()}`, g ? t?.toLowerCase() : t].filter(Boolean).join(', ') || y.specs}</span>
                      <span>{y.colors.length + (y.otrosColores?.length ?? 0)} colores</span>
                      {e != null && <span className={e === 0 ? undefined : 'armar-lana-suma'}>{e === 0 ? 'Sin costo extra' : `Suma aprox. ${formatPrice(e)}`}</span>}
                    </button>
                  )
                })}
              </div>
              <p className="armar-dice" style={{ marginTop: 10 }}><Link href="/lanas">Ver el catálogo de lanas completo</Link></p>
            </div>
          )}
        </div>
      )}

      {/* Primero los colores, después el tejido (25/12/2026): juntos no se
          entendía qué se elegía. Con una prenda de la tienda o una foto, el
          tejido ya viene con ella y solo se cambia si lo pide. */}
      <div>
        <Titulo n={numero()} hecho={colores.length > 0 || Boolean(otroColor.trim())}>Los colores <span style={nota}>{colores.length ? `${colores.length} de ${MAX_COLORES}` : `hasta ${MAX_COLORES}`}</span></Titulo>
        <div className="armar-colores">
          <div className="armar-colores-lista">
            {!yarn && <p className="armar-dice armar-colores-de">Tocalos. Son hebras de Sole, un algodón: con otra lana cambian un poco.</p>}
            <ul aria-label="Colores" data-lana={yarn?.colors.length ? '' : undefined}>
              {paraElegir.map((c, i) => <li key={`${i}-${c.nombre}`}><Hebra nombre={c.nombre} hex={c.hex} foto={c.foto} acercar={Boolean(yarn)} on={colores.includes(c.nombre)} onClick={() => toggleColor(c.nombre)} /></li>)}
            </ul>
            {yarn && (yarn.otrosColores?.length ?? 0) > 0 && (
              <p className="armar-dice" style={{ marginBottom: 12 }}>{yarn.colors.length ? 'También viene en' : 'Colores'}: {yarn.otrosColores!.join(', ')}. Si querés uno de estos, tocá «Otro color» y escribilo.</p>
            )}
            <div className="fichas" role="group" aria-label="Atajos de color">
              {(prenda || camino === 'foto' ? ['Como en la foto', 'Que me aconseje Anush'] : ['Que me aconseje Anush']).map((c) => (
                <button key={c} type="button" aria-pressed={otroColor === c} onClick={() => { setOtroColor(otroColor === c ? '' : c); setEscribe(false) }}>{c}</button>
              ))}
              <button type="button" aria-pressed={escribeColor} onClick={() => { setOtroColor(''); setEscribe(!escribeColor) }}>Otro color</button>
            </div>
            {escribeColor && <input aria-label="Otro color o combinación" placeholder="Verde agua con blanco" value={otroColor} onChange={(e) => setOtroColor(e.target.value)} style={{ ...input, marginTop: 10 }} maxLength={120} />}
          </div>
          <figure className="muestra">
            <MuestraTejida colores={colores.length ? tonos : ['#E6DCCF']} dibujo={dibujo} />
            <figcaption aria-live="polite"><strong>{colores.length ? `En ${colores.join(', ').replace(/, ([^,]*)$/, ' y $1').toLowerCase()}` : 'Acá ves tus colores juntos'}</strong>Es un dibujo para darte una idea, no la prenda.</figcaption>
          </figure>
        </div>

        <div className="armar-tejido">
          {tejidoDado ? (
            <p className="armar-dice">El tejido es el mismo de {prenda ? <strong>{prenda.name}</strong> : 'tu foto'}. <button type="button" onClick={() => setVerTejido(true)}>Quiero otro</button></p>
          ) : (
            <>
              <h4 id="armar-tejido-t">¿Cómo te gusta el tejido? <span style={nota}>opcional</span></h4>
              <div className="tejidos" role="radiogroup" aria-labelledby="armar-tejido-t">
                {DIBUJOS.map(([d, t, q]) => <button key={d} type="button" role="radio" aria-checked={d === dibujoSel} onClick={() => setDibujo(d === dibujoSel ? null : d)}><span className="tejido-foto"><Image src={FOTO_TEJIDO[d]} alt="" fill sizes="(max-width: 720px) 40vw, 160px" unoptimized style={{ objectFit: 'cover' }} /></span><strong>{t}</strong><span>{q}</span></button>)}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Talle */}
      <div>
        <Titulo n={numero()} hecho={tieneTalle}>Tu talle</Titulo>
        <div role="radiogroup" aria-label="Talle" className="armar-talles">
          {TALLES.map((t) => <button key={t} type="button" role="radio" aria-checked={talle === t} onClick={() => setTalle(t)}>{t}</button>)}
          <button type="button" role="radio" aria-checked={talle === 'medida'} onClick={() => setTalle('medida')}>Con mis medidas</button>
        </div>
        {(talle === 'medida' || medidas.trim()) && <>
          <input aria-label="Medidas" placeholder="Busto, cintura y cadera en cm" value={medidas} onChange={(e) => setMedidas(e.target.value)} style={{ ...input, marginTop: 10 }} maxLength={160} />
          <p className="armar-dice" style={{ marginTop: 8 }}>Si no las tenés ahora, me las pasás después.</p>
        </>}
      </div>

      {/* Detalles */}
      <div>
        <Titulo n={numero()} hecho={Boolean(notas.trim())}>¿Algo más? <span style={nota}>opcional</span></Titulo>
        <textarea aria-label="Detalles" rows={2} placeholder="Largo, mangas, para cuándo" value={notas} onChange={(e) => setNotas(e.target.value)} style={{ ...input, resize: 'vertical', display: 'block' }} maxLength={400} />
      </div>

      {/* Cómo seguimos */}
      <div style={{ borderTop: `1px solid ${dahila.border}`, paddingTop: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ ...paso, margin: 0 }}><span className="paso-num">{numero()}</span><span className="paso-texto">Así va tu pedido</span></h3>
        <dl className="armar-va">
          {([
            ['Qué', prenda?.name ?? (idea.trim() || (fotos.length ? 'Como en tu foto' : null)), 'Falta elegirlo'],
            ['Lana', yarn?.name ?? null, 'La vemos juntas'],
            ['Colores', [...colores, otroColor === 'Que me aconseje Anush' ? 'Te aconsejo yo' : otroColor.trim()].filter(Boolean).join(', ') || null, 'Los vemos juntas'],
            ['Talle', talle === 'medida' ? 'Con tus medidas' : talle || medidas.trim() || null, 'Falta elegirlo'],
            ['Precio', total != null ? <>Aprox. {prenda!.desde ? 'desde ' : ''}{formatPrice(total)}{lanaAConfirmar ? ', más lo que sume la lana' : ''}</> : null, 'Te lo paso por WhatsApp'],
          ] as const).map(([k, v, si]) => <div key={k}><dt>{k}</dt><dd data-falta={v ? undefined : ''}>{v ?? si}</dd></div>)}
        </dl>
        {total != null && <p className="armar-dice">{extraElegida ? `La lana suma ${formatPrice(extraElegida)}. ` : ''}El precio final te lo confirmo antes de empezar.</p>}

        {!soloWhatsApp && (
          <div role="radiogroup" aria-label="Cómo seguimos" style={{ display: 'flex', gap: 10 }}>
            {([
              ['whatsapp', 'Por WhatsApp', 'Se abre el chat con todo escrito.'],
              ['web', 'Dejar mis datos', 'Te escribo yo con el precio y el plazo.'],
            ] as const).map(([v, t, d]) => (
              <button key={v} type="button" role="radio" aria-checked={canal === v} onClick={() => setCanal(v)} style={{
                flex: '1 1 0', minWidth: 0, textAlign: 'left', cursor: 'pointer', borderRadius: 12, padding: '12px 14px', background: '#fff',
                border: `${canal === v ? 2 : 1}px solid ${canal === v ? dahila.ink900 : dahila.borderStrong}`,
              }}>
                <span style={{ display: 'block', marginBottom: 3, fontFamily: dahila.fontSans, fontSize: 16, fontWeight: 500, color: dahila.ink900 }}>{t}</span>
                <span style={{ display: 'block', fontFamily: dahila.fontSans, fontSize: 15, fontWeight: 400, lineHeight: 1.4, color: dahila.ink700 }}>{d}</span>
              </button>
            ))}
          </div>
        )}

        {canal === 'web' && !soloWhatsApp && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 10 }}>
            <input aria-label="Tu nombre" placeholder="Tu nombre" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} style={input} maxLength={80} />
            <input aria-label="Tu WhatsApp" placeholder="Tu WhatsApp" type="tel" inputMode="tel" autoComplete="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} style={input} maxLength={40} />
            <input aria-label="Tu mail (opcional)" placeholder="Tu mail (opcional)" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={input} maxLength={120} />
          </div>
        )}

        {canal === 'whatsapp' && fotos.length > 0 && !soloWhatsApp && (
          <p style={{ ...nota, margin: 0 }}>Las fotos no viajan solas por WhatsApp: adjuntalas en el chat, o elegí «Dejar mis datos» y se mandan desde acá.</p>
        )}

        {error && <p role="alert" style={{ fontFamily: dahila.fontSans, fontSize: 13, color: '#7a1e2f', background: 'rgba(182,49,74,0.06)', border: '1px solid rgba(182,49,74,0.24)', borderRadius: 8, padding: '10px 12px', margin: 0 }}>{error}</p>}

        {canal === 'whatsapp' || soloWhatsApp ? (
          <a
            // Siempre con href: sin él el <a> no recibe foco con teclado ni es
            // "link" para lectores de pantalla, y el aviso de qué falta no se oye.
            href={listo ? href : '#armar'}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!listo}
            onClick={(e) => {
              if (!listo) { e.preventDefault(); setError(!tieneQue ? 'Sumá una foto, elegí una prenda o contame tu idea.' : 'Elegí tu talle o poné tus medidas.'); return }
              enviado.current = true
              track('encargo_whatsapp', eventoProps(), {
                name: 'generate_lead', params: { lead_source: 'armador_encargo', value: total ?? undefined, currency: total != null ? 'UYU' : undefined },
              })
            }}
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 52, borderRadius: 10,
              padding: '0 22px', textDecoration: 'none', fontFamily: dahila.fontSans, fontSize: 17, fontWeight: 500,
              color: '#fff', cursor: 'pointer',
              background: listo ? dahila.whatsapp : dahila.ink500,
            }}
          >
            <Icon name="whatsapp-logo" weight="fill" size={18} color="#fff" /> Mandarlo por WhatsApp
          </a>
        ) : (
          <button type="button" onClick={enviarWeb} disabled={enviando} style={{
            minHeight: 52, borderRadius: 10, border: 0, cursor: enviando ? 'wait' : 'pointer', background: dahila.ink900, color: '#fff',
            fontFamily: dahila.fontSans, fontSize: 17, fontWeight: 500,
          }}>{enviando ? (fotos.length ? 'Enviando las fotos…' : 'Enviando…') : 'Enviar mi encargo'}</button>
        )}
        {!listo && !error && (
          <p style={{ ...nota, margin: 0 }}>Falta {!tieneQue ? 'sumar una foto, elegir una prenda o contar tu idea' : 'elegir tu talle o poner tus medidas'}.</p>
        )}
        {opinion && <Cita t={opinion} />}
        {pasoActual.length > 0 && (
          <div className="armar-guardar" role="status">
            {seGuardo ? <span>Guardado en este celular. Cuando vuelvas a esta página, seguís donde quedaste{fotos.length ? '; la foto hay que sumarla de nuevo' : ''}.</span>
              : <><span>¿Todavía no estás lista?</span><button type="button" onClick={guardar}>Guardarlo para después</button></>}
          </div>
        )}
      </div>
    </section>
  )
}
