'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { dahila, Icon } from '@/components/ui/Primitives'
import { BLUR_DATA_URL, formatPrice } from '@/lib/types'
import { fotoDelChat } from '@/lib/achicar-foto'
import { FIBERS, FIBER_INFO, esFavorita, grosorDe, ordenarLanas, temporadaDe, usoDePrenda, yarnExtraCost, type Fiber, type Yarn } from '@/lib/lanas'
import { prepareImageForUpload } from '@/lib/media'
import { waLink } from '@/lib/whatsapp'
import { track, etiquetar } from '@/lib/analytics'
import { PreguntaFreno } from '@/components/PreguntaFreno'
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
  fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 21, color: dahila.ink900, margin: '0 0 12px',
  display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap',
}
const num: React.CSSProperties = {
  fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 500, color: dahila.wine600, letterSpacing: '0.08em',
}
const nota: React.CSSProperties = { fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 400, color: dahila.ink500 }
const chip = (on: boolean): React.CSSProperties => ({
  minHeight: 44, minWidth: 48, padding: '0 16px', borderRadius: 999, cursor: 'pointer',
  border: `1px solid ${on ? dahila.ink900 : dahila.borderStrong}`,
  background: on ? dahila.ink900 : '#fff', color: on ? '#fff' : dahila.ink900,
  fontFamily: dahila.fontSans, fontSize: 14,
})
const input: React.CSSProperties = {
  width: '100%', minHeight: 44, padding: '10px 12px', borderRadius: 10, border: `1px solid ${dahila.borderStrong}`,
  fontFamily: dahila.fontSans, fontSize: 16, color: dahila.ink900, background: '#fff', boxSizing: 'border-box',
}

/** El tipo que guarda custom_orders (Cardigan/Top/Set/Otro), a partir de la prenda. */
function tipoDe(texto: string): string {
  if (/cardigan|chaleco|saco|campera/i.test(texto)) return 'Cardigan'
  if (/\btop|remera|musculosa|blusa/i.test(texto)) return 'Top'
  if (/\bset\b|conjunto/i.test(texto)) return 'Set'
  return 'Otro'
}

export function ArmaTuEncargo({ whatsappUrl, prendas, yarns, soloWhatsApp = false, onEnviado }: {
  whatsappUrl: string
  prendas: PrendaArmador[]
  yarns: Yarn[]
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
  const [ideaSel, setIdea] = useState<string | null>(null)
  const idea = ideaSel ?? ideaUrl
  const [lanaSel, setLana] = useState<string | null>(null)
  const yarnId = lanaSel ?? (yarns.some((y) => y.id === params.get('lana')) ? params.get('lana')! : '')
  const [fibraSel, setFibra] = useState<Fiber | null>(null)
  const [coloresSel, setColores] = useState<string[] | null>(null)
  const [otroColor, setOtroColor] = useState('')
  const [talleSel, setTalle] = useState<string | null>(null)
  // Desde la ficha llega ?talle=M: ya marcado.
  const talle = talleSel ?? ([...TALLES, 'medida'].includes(params.get('talle') ?? '') ? params.get('talle')! : '')
  const [medidasSel, setMedidas] = useState<string | null>(null)
  const medidas = medidasSel ?? (params.get('medidas') ?? '').slice(0, 200)
  const [notasSel, setNotas] = useState<string | null>(null)
  const notas = notasSel ?? (params.get('detalles') ?? '').slice(0, 300)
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
  const base = prenda?.baseId ? yarns.find((y) => y.id === prenda.baseId) ?? null : null

  const grupos = useMemo(() => {
    const m = new Map<string, PrendaArmador[]>()
    for (const p of prendas) m.set(p.grupo, [...(m.get(p.grupo) ?? []), p])
    return [...m.entries()]
  }, [prendas])

  // Las lanas de esta prenda (si Anush eligió cuáles) y por tipo.
  // Orden (Mati 13/12/2026): primero las que Anush más usa (Sole, Merino,
  // Ecosoft) y, según la prenda, las fibras que mejor le van (un buzo arranca
  // en lana; un top, en algodón). Los tipos se ordenan igual: el de la mejor
  // lana para esta prenda queda primero y elegido.
  const uso = usoDePrenda(prenda ? `${prenda.grupo} ${prenda.name}` : idea)
  const lanasPrenda = ordenarLanas(prenda && prenda.lanas.length > 0 ? yarns.filter((y) => prenda.lanas.includes(y.id)) : yarns, uso)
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
  const coloresUrl = params.getAll('color').filter((n) => yarn?.colors.some((c) => c.name === n) || yarn?.otrosColores?.includes(n)).slice(0, MAX_COLORES)
  const colores = coloresSel ?? coloresUrl
  const toggleColor = (c: string) => setColores((p) => { const prev = p ?? colores; return prev.includes(c)
    ? prev.filter((x) => x !== c)
    : prev.length >= MAX_COLORES ? prev : [...prev, c] })
  const elegirLana = (id: string) => { setLana(id); setColores([]) }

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

  // La foto que mandó en el chat viene con ella al formulario.
  const traerFoto = useRef(async () => {})
  useEffect(() => { traerFoto.current = async () => { const f = fotoDelChat.archivo; if (f) { fotoDelChat.archivo = null; await sumarFotos([f]) } } })
  useEffect(() => {
    const traer = () => { void traerFoto.current() }
    if (window.location.search) traer()
    window.addEventListener('dahila:encargo', traer)
    return () => window.removeEventListener('dahila:encargo', traer)
  }, [])

  const tieneQue = Boolean(prenda || idea.trim())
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
    if (yarn) l.push(`• Lana: ${yarn.name}${yarn.brand ? ` (${yarn.brand})` : ''}`)
    else if (yarnId === 'consejo') l.push('• Lana: quiero que me aconsejes')
    const cols = [...colores.map((c) => {
      const code = yarn?.colors.find((x) => x.name === c)?.code
      return code ? `${c} (${code})` : c
    }), otroColor.trim()].filter(Boolean)
    if (cols.length) l.push(`• Colores: ${cols.join(', ')}`)
    if (talle === 'medida') l.push(`• A medida${medidas.trim() ? `: ${medidas.trim()}` : ' (te paso mis medidas)'}`)
    else if (talle) l.push(`• Talle: ${talle}${medidas.trim() ? ` (${medidas.trim()})` : ''}`)
    if (notas.trim()) l.push(`• Detalles: ${notas.trim()}`)
    if (total != null) l.push(`• Precio que vi: ${prenda?.desde ? 'desde ' : ''}${formatPrice(total)}${lanaAConfirmar ? ' + la lana, a confirmar' : ''}`)
    return l
  }
  const href = waLink(whatsappUrl, ['Hola Anush! Quiero encargar:', ...resumen(), '', fotos.length ? 'Te mando las fotos de referencia acá 👇' : '¿Me pasás presupuesto?'].join('\n')) ?? '#'

  const eventoProps = () => ({ desde: prenda?.slug ?? 'idea', lana: yarn?.name ?? (yarnId || 'sin elegir'), talle: talle || 'sin', fotos: fotos.length })

  const enviarWeb = () => {
    setError(null)
    if (!listo) { setError(!tieneQue ? 'Elegí la prenda o contame tu idea.' : 'Elegí tu talle o poné tus medidas.'); return }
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
      padding: 'clamp(18px, 4vw, 28px)', display: 'flex', flexDirection: 'column', gap: 28,
    }}>
      <h2 id="armar-titulo" className="sr-only">Tu encargo</h2>

      {/* Prenda */}
      <div>
        <h3 style={paso}><span style={num}>{numero()}</span>¿Qué querés que te teja?</h3>
        <button type="button" className="ac-invita" onClick={() => preguntar('Quiero encargar algo a medida, ¿me ayudás a armarlo?')}>Prefiero armarlo charlando con el asistente</button>
        <label htmlFor="armar-prenda" className="sr-only">Prenda</label>
        <select id="armar-prenda" value={prendaSlug} onChange={(e) => setPrenda(e.target.value)} style={input}>
          <option value="">Elegí una prenda de la tienda…</option>
          {/* Arriba y no al final (auditoría 13/12): quien viene de un reel con una
              foto no sabe cómo se llama la prenda ni la encuentra en 47 nombres. */}
          <option value="otra">Otra idea, o tengo una foto de lo que quiero</option>
          {grupos.map(([g, ps]) => (
            <optgroup key={g} label={g}>
              {ps.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </optgroup>
          ))}
        </select>
        {prendaSlug === 'otra' && (
          <input aria-label="Tu idea" placeholder="Ej.: un chaleco corto como el de mi foto" value={idea} onChange={(e) => setIdea(e.target.value)} style={{ ...input, marginTop: 10 }} maxLength={160} />
        )}
        {prenda && (
          // Miniatura: confirma que eligió la que vio en el reel.
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
            {prenda.foto && (
              <span style={{ position: 'relative', flexShrink: 0, width: 56, height: 70, borderRadius: 8, overflow: 'hidden', background: dahila.cream100 }}>
                <Image src={prenda.foto} alt="" fill sizes="56px" quality={82} style={{ objectFit: 'cover' }} />
              </span>
            )}
            <p style={{ fontFamily: dahila.fontSans, fontSize: 13, lineHeight: 1.5, color: dahila.ink700, margin: 0 }}>
              <strong style={{ fontWeight: 500, color: dahila.ink900 }}>{prenda.name}</strong>
              {prenda.precio != null && <> · {prenda.desde ? 'desde ' : ''}{formatPrice(prenda.precio)}</>}
              {hoy && prenda.semanasMax ? <><br />Si la encargás hoy, sale aprox. {prenda.semanasMin && prenda.semanasMin !== prenda.semanasMax ? <>{rangoEn(prenda.semanasMin, prenda.semanasMax)}</> : <>el {fechaEn(prenda.semanasMax)}</>}.</> : null}
            </p>
          </div>
        )}

        {/* Fotos de referencia en el primer paso (auditoría 13/12): es lo
            primero que manda la gente por Instagram ("quiero algo así"). */}
        <p style={{ fontFamily: dahila.fontSans, fontSize: 13.5, color: dahila.ink900, margin: '16px 0 8px' }}>
          ¿Tenés una foto de lo que querés? <span style={{ ...nota, whiteSpace: 'nowrap' }}>Sumala acá (opcional)</span>
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {fotos.map((f, i) => (
            <span key={f.url} style={{ position: 'relative', width: 84, height: 84, borderRadius: 10, overflow: 'hidden', background: dahila.cream100 }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:), no pasa por ningún servidor */}
              <img src={f.url} alt={`Foto de referencia ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              {/* Área táctil de 44 px transparente y el círculo chico en la
                  esquina: con la regla táctil global (globals.css) el botón de
                  28 px crecía a 44 y tapaba media vista previa. */}
              <button type="button" aria-label={`Quitar la foto ${i + 1}`} onClick={() => { URL.revokeObjectURL(f.url); setFotos((p) => p.filter((x) => x !== f)) }} style={{
                position: 'absolute', top: 0, right: 0, width: 44, height: 44, padding: 0, border: 0, cursor: 'pointer', background: 'transparent',
                display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end',
              }}>
                <span style={{ margin: 5, width: 24, height: 24, borderRadius: '50%', background: 'rgba(31,26,27,0.72)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="x" size={12} color="#fff" />
                </span>
              </button>
            </span>
          ))}
          {fotos.length < MAX_FOTOS && (
            <label style={{
              width: 84, height: 84, borderRadius: 10, border: `1px dashed ${dahila.borderStrong}`, background: '#fff', cursor: 'pointer',
              display: 'inline-flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
              fontFamily: dahila.fontSans, fontSize: 11.5, color: dahila.ink700, textAlign: 'center',
            }}>
              <Icon name="camera" size={20} color={dahila.ink700} />
              Sumar foto
              <input type="file" accept="image/*" multiple hidden onChange={(e) => { void sumarFotos(e.target.files); e.target.value = '' }} />
            </label>
          )}
        </div>
        {fotoError && <p role="alert" style={{ ...nota, color: '#7a1e2f', margin: '8px 0 0' }}>{fotoError}</p>}
      </div>

      {/* Lana */}
      {lanasPrenda.length > 0 && (
        <div>
          <h3 style={paso}><span style={num}>{numero()}</span>Elegí la lana <span style={nota}>opcional</span></h3>
          <button type="button" className="ac-invita" onClick={() => preguntar(prenda ? `¿Qué lana me conviene para ${prenda.name}?` : idea.trim() ? `¿Qué lana me conviene para esto: ${idea.trim().slice(0, 200)}?` : '¿Qué lana me conviene?')}>No sé cuál, que me recomiende el asistente</button>
          {fibras.length > 1 && (
            <div ref={rielTipos} role="tablist" aria-label="Tipo de lana" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8, marginBottom: 4 }}>
              {fibras.map((f) => (
                <button key={f} type="button" role="tab" aria-selected={f === fibra} onClick={() => setFibra(f)} style={{ ...chip(f === fibra), flexShrink: 0 }}>
                  {FIBER_INFO[f].label}
                </button>
              ))}
            </div>
          )}
          {fibra && <p style={{ fontFamily: dahila.fontSans, fontSize: 13, fontWeight: 300, lineHeight: 1.5, color: dahila.ink700, margin: '0 0 12px' }}>{FIBER_INFO[fibra].corto}</p>}
          <div ref={rielLanas} role="radiogroup" aria-label="Lana" style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 6, scrollSnapType: 'x proximity' }}>
            {lanasVisibles.map((y) => {
              const on = y.id === yarnId
              const e = extra(y)
              return (
                <button key={y.id} type="button" role="radio" aria-checked={on} onClick={() => elegirLana(y.id)} style={{
                  flex: '0 0 184px', scrollSnapAlign: 'start', textAlign: 'left', cursor: 'pointer', padding: 0, overflow: 'hidden',
                  borderRadius: 14, background: '#fff', border: `${on ? 2 : 1}px solid ${on ? dahila.ink900 : dahila.border}`,
                }}>
                  <span style={{ display: 'block', position: 'relative', aspectRatio: '1 / 1', background: dahila.cream100 }}>
                    {y.image_url && <Image src={y.image_url} alt="" fill sizes="184px" quality={82} unoptimized={y.image_url.startsWith('/lanas/')} placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />}
                  </span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '10px 12px 12px' }}>
                    {esFavorita(y) && <span style={{ alignSelf: 'flex-start', padding: '2px 8px', borderRadius: 999, background: dahila.ink900, color: '#fff', fontFamily: dahila.fontSans, fontSize: 10.5, letterSpacing: '0.04em' }}>La que más uso</span>}
                    <span style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500, color: dahila.ink900 }}>{y.name}</span>
                    <span style={{ fontFamily: dahila.fontSans, fontSize: 11.5, color: dahila.ink500 }}>{`${y.colors.length + (y.otrosColores?.length ?? 0)} colores`}</span>
                    {(() => {
                      // Grosor y temporada en palabras, antes que la ficha técnica:
                      // "aguja 6 - 7 mm" no le dice nada a quien no teje.
                      const g = grosorDe(y.specs)
                      const t = temporadaDe(y.specs)
                      return (g || t) ? (
                        <span style={{ fontFamily: dahila.fontSans, fontSize: 12, lineHeight: 1.4, color: dahila.ink700 }}>
                          {[g && `Grosor ${g.label.toLowerCase()}`, t].filter(Boolean).join(' · ')}
                        </span>
                      ) : y.specs ? <span style={{ fontFamily: dahila.fontSans, fontSize: 11.5, lineHeight: 1.4, color: dahila.ink700 }}>{y.specs}</span> : null
                    })()}
                    {/* Qué es y para qué sirve esta lana en particular (scripts/
                        lanas-pilares.mjs → about), en 3 líneas como mucho. */}
                    {y.about && (
                      <span style={{
                        fontFamily: dahila.fontSans, fontSize: 11.5, fontWeight: 300, lineHeight: 1.45, color: dahila.ink700,
                        display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                      }}>{y.about}</span>
                    )}
                    {e != null && (
                      <span style={{ fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 500, color: e === 0 ? dahila.ink700 : dahila.wine600 }}>
                        {e === 0 ? 'Sin costo extra' : `Suma aprox. ${formatPrice(e)}`}
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
            <button type="button" role="radio" aria-checked={yarnId === 'consejo'} onClick={() => elegirLana('consejo')} style={{
              flex: '0 0 150px', cursor: 'pointer', borderRadius: 14, background: '#fff', padding: 14,
              border: `${yarnId === 'consejo' ? 2 : 1}px solid ${yarnId === 'consejo' ? dahila.ink900 : dahila.border}`,
              fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900, textAlign: 'left',
            }}>No sé cuál, aconsejame</button>
          </div>
          <p style={{ ...nota, margin: '8px 0 0' }}>
            Qué abriga, qué pica y para qué sirve cada una: <Link href="/lanas" style={{ color: dahila.ink900, textDecoration: 'underline', textUnderlineOffset: 3 }}>ver todas las lanas</Link>
          </p>
        </div>
      )}

      {/* Colores */}
      <div>
        <h3 style={paso}><span style={num}>{numero()}</span>Colores {yarn && yarn.colors.length > 0 && <span style={nota}>{colores.length ? `${colores.length} de ${MAX_COLORES} elegidos` : `elegí 1 o más, hasta ${MAX_COLORES}`}</span>}</h3>
        {yarn && yarn.colors.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', display: 'flex', flexWrap: 'wrap', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
            {yarn.colors.map((c) => {
              const on = colores.includes(c.name)
              return (
                <li key={`${c.code}-${c.name}`}>
                  <button type="button" aria-pressed={on} onClick={() => toggleColor(c.name)} style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 70, padding: 4,
                    background: 'transparent', border: 0, cursor: 'pointer',
                  }}>
                    <span style={{
                      position: 'relative', width: 52, height: 52, borderRadius: '50%', overflow: 'hidden',
                      background: c.hex || dahila.cream100, boxShadow: on ? `0 0 0 2px #fff, 0 0 0 4px ${dahila.ink900}` : `0 0 0 1px ${dahila.border}`,
                    }}>
                      {c.image_url && <Image src={c.image_url} alt="" fill sizes="52px" unoptimized={c.image_url.startsWith('/lanas/')} quality={82} style={{ objectFit: 'cover' }} />}
                      {on && <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(31,26,27,0.35)', color: '#fff', fontSize: 20, fontWeight: 600 }}>✓</span>}
                    </span>
                    <span style={{ fontFamily: dahila.fontSans, fontSize: 11, lineHeight: 1.25, color: on ? dahila.ink900 : dahila.ink700, fontWeight: on ? 500 : 400, textAlign: 'center', overflowWrap: 'anywhere', hyphens: 'manual' }}>{c.name.replace(/\//g, '/\u200b')}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {yarn && (yarn.otrosColores?.length ?? 0) > 0 && (
          <p style={{ ...nota, margin: '0 0 10px', lineHeight: 1.5 }}>
            {yarn.colors.length ? 'También en' : 'Colores'}: {yarn.otrosColores!.join(', ')}. Si querés uno de estos, escribilo abajo y te lo muestro por WhatsApp.
          </p>
        )}
        <input aria-label="Colores" placeholder={yarn && yarn.colors.length ? 'Otro color o combinación (opcional)' : 'Ej.: crudo con detalles en bordó'} value={otroColor} onChange={(e) => setOtroColor(e.target.value)} style={input} maxLength={120} />
      </div>

      {/* Talle */}
      <div>
        <h3 style={paso}><span style={num}>{numero()}</span>Tu talle</h3>
        <div role="radiogroup" aria-label="Talle" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {TALLES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={talle === t} onClick={() => setTalle(t)} style={chip(talle === t)}>{t}</button>
          ))}
          <button type="button" role="radio" aria-checked={talle === 'medida'} onClick={() => setTalle('medida')} style={chip(talle === 'medida')}>A medida</button>
        </div>
        <input aria-label="Medidas" placeholder={talle === 'medida' ? 'Busto, cintura y cadera en cm (o te las paso después)' : 'Medidas o aclaraciones (opcional)'} value={medidas} onChange={(e) => setMedidas(e.target.value)} style={{ ...input, marginTop: 10 }} maxLength={160} />
      </div>

      {/* Detalles */}
      <div>
        <h3 style={paso}><span style={num}>{numero()}</span>¿Algo más? <span style={nota}>opcional</span></h3>
        <textarea aria-label="Detalles" rows={2} placeholder="Largo, mangas, para cuándo lo necesitás…" value={notas} onChange={(e) => setNotas(e.target.value)} style={{ ...input, resize: 'vertical' }} maxLength={400} />
      </div>

      {/* Cómo seguimos */}
      <div style={{ borderTop: `1px solid ${dahila.border}`, paddingTop: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ ...paso, margin: 0 }}><span style={num}>{numero()}</span>¿Cómo seguimos?</h3>
        {total != null && (
          <p style={{ fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900, margin: 0 }}>
            Aprox. <strong style={{ fontWeight: 500 }}>{prenda!.desde ? 'desde ' : ''}{formatPrice(total)}</strong>
            {extraElegida ? <span style={{ color: dahila.ink500 }}> (prenda {formatPrice(prenda!.precio!)} + lana {formatPrice(extraElegida)})</span> : null}
            {lanaAConfirmar ? <span style={{ color: dahila.ink500 }}> + lo que sume la lana</span> : null}
            <span style={{ display: 'block', fontSize: 12, color: dahila.ink500, marginTop: 2 }}>El precio final te lo confirmo antes de empezar.</span>
          </p>
        )}

        {!soloWhatsApp && (
          <div role="radiogroup" aria-label="Cómo seguimos" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 10 }}>
            {([
              ['whatsapp', 'Por WhatsApp', 'Te abre el chat con todo escrito. Ahí me mandás las fotos.'],
              ['web', 'Dejar mis datos', 'Dejás tu contacto y las fotos acá, y te escribo con el precio y el plazo.'],
            ] as const).map(([v, t, d]) => (
              <button key={v} type="button" role="radio" aria-checked={canal === v} onClick={() => setCanal(v)} style={{
                textAlign: 'left', cursor: 'pointer', borderRadius: 12, padding: '12px 14px', background: '#fff',
                border: `${canal === v ? 2 : 1}px solid ${canal === v ? dahila.ink900 : dahila.borderStrong}`,
                display: 'flex', flexDirection: 'column', gap: 3,
              }}>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500, color: dahila.ink900 }}>{t}</span>
                <span style={{ fontFamily: dahila.fontSans, fontSize: 12.5, fontWeight: 300, lineHeight: 1.45, color: dahila.ink700 }}>{d}</span>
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
              if (!listo) { e.preventDefault(); setError(!tieneQue ? 'Elegí la prenda o contame tu idea.' : 'Elegí tu talle o poné tus medidas.'); return }
              enviado.current = true
              track('encargo_whatsapp', eventoProps(), {
                name: 'generate_lead', params: { lead_source: 'armador_encargo', value: total ?? undefined, currency: total != null ? 'UYU' : undefined },
              })
            }}
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 54, borderRadius: 12,
              padding: '0 22px', textDecoration: 'none', fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500,
              letterSpacing: '0.06em', textTransform: 'uppercase', color: '#fff', cursor: 'pointer',
              background: listo ? dahila.whatsapp : dahila.ink500,
            }}
          >
            <Icon name="whatsapp-logo" weight="fill" size={18} color="#fff" /> Mandar mi encargo por WhatsApp
          </a>
        ) : (
          <button type="button" onClick={enviarWeb} disabled={enviando} style={{
            minHeight: 54, borderRadius: 12, border: 0, cursor: enviando ? 'wait' : 'pointer', background: dahila.ink900, color: '#fff',
            fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase',
          }}>{enviando ? (fotos.length ? 'Enviando las fotos…' : 'Enviando…') : 'Enviar mi encargo'}</button>
        )}
        {!listo && !error && (
          <p style={{ ...nota, margin: 0 }}>Falta {!tieneQue ? 'elegir la prenda (o contar tu idea)' : 'elegir tu talle o poner tus medidas'}.</p>
        )}
        <PreguntaFreno
          contexto="encargo"
          activo={pasoActual.length > 0}
          opciones={[
            { valor: 'precio', label: 'No sé cuánto sale', respuesta: 'Te paso el precio exacto antes de empezar, sin compromiso: mandame lo que armaste y lo vemos.' },
            { valor: 'talle', label: 'No sé mi talle', respuesta: 'Elegí «A medida» y poné busto, cintura y cadera, o mandámelas después por WhatsApp.', link: { href: '/blog/que-talle-de-prenda-tejida-me-queda', texto: 'Cómo medirte' } },
            { valor: 'plazo', label: 'El plazo', respuesta: 'Al elegir la prenda ves la fecha aproximada. Si la necesitás para una fecha, contámela y te digo si llego.' },
            { valor: 'lana', label: 'No sé qué lana', respuesta: 'Elegí «No sé cuál, aconsejame» y te recomiendo según la prenda.', link: { href: '/lanas', texto: 'Ver las lanas' } },
            { valor: 'mirando', label: 'Solo estoy mirando', respuesta: '¡Dale! Lo que armaste queda acá mientras no cierres la página.' },
          ]}
        />
      </div>
    </section>
  )
}
