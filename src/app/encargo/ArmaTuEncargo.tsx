'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from '@/components/ui/Foto'
import { dahila, Icon } from '@/components/ui/Primitives'
import { BLUR_DATA_URL, formatPrice } from '@/lib/types'
import { FIBER_INFO, yarnExtraCost, type Yarn } from '@/lib/lanas'
import { waLink } from '@/lib/whatsapp'
import { track } from '@/lib/analytics'
import { SITE_URL } from '@/lib/env'

// Armador de encargos (08/12/2026). Por Instagram y WhatsApp es lo que más se
// pide, y por la web casi nadie encargaba: el formulario pedía escribir todo
// y esperar respuesta. Acá se elige prenda, lana, colores y talle tocando, se
// ve cuánto suma la lana (si hay datos), y el pedido sale armado por WhatsApp,
// donde la clienta agrega sus fotos de referencia. El anuncio que mejor anduvo
// (05/12, "te tejemos un conjunto a medida") llevaba directo al chat.

export interface PrendaArmador {
  slug: string
  name: string
  grupo: string
  /** Precio de lista aprobado (el mismo de la tarjeta de la tienda). */
  precio: number | null
  desde: boolean
  units: number | null
  baseId: string | null
}

const TALLES = ['XS', 'S', 'M', 'L', 'XL']
const MAX_COLORES = 3
const noSubscribe = () => () => {}
const readSearch = () => window.location.search

const paso: React.CSSProperties = {
  fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 21, color: dahila.ink900, margin: '0 0 12px',
  display: 'flex', alignItems: 'baseline', gap: 10,
}
const num: React.CSSProperties = {
  fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 500, color: dahila.wine600, letterSpacing: '0.08em',
}
const chip = (on: boolean): React.CSSProperties => ({
  minHeight: 44, padding: '0 16px', borderRadius: 999, cursor: 'pointer',
  border: `1px solid ${on ? dahila.ink900 : dahila.borderStrong}`,
  background: on ? dahila.ink900 : '#fff', color: on ? '#fff' : dahila.ink900,
  fontFamily: dahila.fontSans, fontSize: 14,
})
const input: React.CSSProperties = {
  width: '100%', minHeight: 44, padding: '10px 12px', borderRadius: 10, border: `1px solid ${dahila.borderStrong}`,
  fontFamily: dahila.fontSans, fontSize: 16, color: dahila.ink900, background: '#fff', boxSizing: 'border-box',
}

export function ArmaTuEncargo({ whatsappUrl, prendas, yarns }: {
  whatsappUrl: string
  prendas: PrendaArmador[]
  yarns: Yarn[]
}) {
  const search = useSyncExternalStore(noSubscribe, readSearch, () => '')
  const params = new URLSearchParams(search)

  const [prendaSel, setPrenda] = useState<string | null>(null)
  const prendaSlug = prendaSel ?? (prendas.some((p) => p.slug === params.get('desde')) ? params.get('desde')! : '')
  const [idea, setIdea] = useState('')
  const [lanaSel, setLana] = useState<string | null>(null)
  const yarnId = lanaSel ?? (yarns.some((y) => y.id === params.get('lana')) ? params.get('lana')! : '')
  const [colores, setColores] = useState<string[]>([])
  const [otroColor, setOtroColor] = useState('')
  const [talle, setTalle] = useState('')
  const [medidas, setMedidas] = useState('')
  const [notas, setNotas] = useState('')

  const prenda = prendas.find((p) => p.slug === prendaSlug) ?? null
  const yarn = yarns.find((y) => y.id === yarnId) ?? null
  const base = prenda?.baseId ? yarns.find((y) => y.id === prenda.baseId) ?? null : null

  const grupos = useMemo(() => {
    const m = new Map<string, PrendaArmador[]>()
    for (const p of prendas) m.set(p.grupo, [...(m.get(p.grupo) ?? []), p])
    return [...m.entries()]
  }, [prendas])

  const extra = (y: Yarn) => (prenda ? yarnExtraCost(y, prenda.units, base) : null)
  const extraElegida = yarn ? extra(yarn) : null
  // Precio de la prenda más lo que suma la lana, si se sabe. Con una lana
  // elegida cuyo costo no se puede calcular, se dice que se confirma.
  const total = prenda?.precio != null ? prenda.precio + (extraElegida ?? 0) : null
  const lanaAConfirmar = Boolean(yarn) && extraElegida == null

  const toggleColor = (c: string) => setColores((prev) => prev.includes(c)
    ? prev.filter((x) => x !== c)
    : prev.length >= MAX_COLORES ? prev : [...prev, c])

  const elegirLana = (id: string) => { setLana(id); setColores([]) }

  const listo = Boolean((prenda || idea.trim()) && (talle || medidas.trim()))

  const mensaje = () => {
    const l: string[] = ['Hola Anush! Quiero encargar:']
    if (prenda) l.push(`• Prenda: ${prenda.name} (${SITE_URL}/tienda/${prenda.slug})`)
    else if (idea.trim()) l.push(`• Idea: ${idea.trim()}`)
    if (yarn) l.push(`• Lana: ${yarn.name}${yarn.brand ? ` (${yarn.brand})` : ''}`)
    else if (yarnId === 'consejo') l.push('• Lana: quiero que me aconsejes')
    const cols = [...colores, otroColor.trim()].filter(Boolean)
    if (cols.length) l.push(`• Colores: ${cols.join(', ')}`)
    if (talle === 'medida') l.push(`• A medida${medidas.trim() ? `: ${medidas.trim()}` : ' (te paso mis medidas)'}`)
    else if (talle) l.push(`• Talle: ${talle}${medidas.trim() ? ` (${medidas.trim()})` : ''}`)
    if (notas.trim()) l.push(`• Detalles: ${notas.trim()}`)
    if (total != null) l.push(`• Precio que vi: ${prenda?.desde ? 'desde ' : ''}${formatPrice(total)}${lanaAConfirmar ? ' + la lana, a confirmar' : ''}`)
    l.push('', 'Te mando fotos de referencia acá abajo 👇')
    return l.join('\n')
  }
  const href = waLink(whatsappUrl, mensaje()) ?? '#'

  return (
    <section id="armar" aria-labelledby="armar-titulo" style={{
      scrollMarginTop: 96, background: dahila.cream50, border: `1px solid ${dahila.border}`, borderRadius: 18,
      padding: 'clamp(18px, 4vw, 28px)', marginBottom: 40, display: 'flex', flexDirection: 'column', gap: 28,
    }}>
      <div>
        <h2 id="armar-titulo" style={{ fontFamily: dahila.fontDisplay, fontWeight: 300, fontSize: 28, color: dahila.ink900, margin: '0 0 6px' }}>
          Armá tu encargo en un minuto
        </h2>
        <p style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 300, lineHeight: 1.6, color: dahila.ink700, margin: 0 }}>
          Elegí la prenda{yarns.length > 0 ? ', la lana' : ''}, los colores y tu talle. Se arma el mensaje y me lo mandás por WhatsApp, donde podés sumar tus fotos de referencia.
        </p>
      </div>

      {/* 1. Prenda */}
      <div>
        <h3 style={paso}><span style={num}>1</span>¿Qué querés que te teja?</h3>
        <label htmlFor="armar-prenda" style={{ position: 'absolute', left: -9999 }}>Prenda</label>
        <select id="armar-prenda" value={prendaSlug} onChange={(e) => setPrenda(e.target.value)} style={input}>
          <option value="">Elegí una prenda de la tienda…</option>
          {grupos.map(([g, ps]) => (
            <optgroup key={g} label={g}>
              {ps.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </optgroup>
          ))}
          <option value="otra">Otra idea (te la cuento)</option>
        </select>
        {prendaSlug === 'otra' && (
          <input aria-label="Tu idea" placeholder="Ej.: un chaleco corto como el de la foto que te mando" value={idea} onChange={(e) => setIdea(e.target.value)} style={{ ...input, marginTop: 10 }} maxLength={160} />
        )}
        {prenda?.precio != null && (
          <p style={{ fontFamily: dahila.fontSans, fontSize: 13, color: dahila.ink700, margin: '8px 0 0' }}>
            Precio de la prenda: {prenda.desde ? 'desde ' : ''}{formatPrice(prenda.precio)}
          </p>
        )}
      </div>

      {/* 2. Lana */}
      {yarns.length > 0 && (
        <div>
          <h3 style={paso}><span style={num}>2</span>Elegí la lana</h3>
          <div role="radiogroup" aria-label="Lana" style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 6, scrollSnapType: 'x proximity' }}>
            {yarns.map((y) => {
              const on = y.id === yarnId
              const e = extra(y)
              return (
                <button key={y.id} type="button" role="radio" aria-checked={on} onClick={() => elegirLana(y.id)} style={{
                  flex: '0 0 200px', scrollSnapAlign: 'start', textAlign: 'left', cursor: 'pointer', padding: 0, overflow: 'hidden',
                  borderRadius: 14, background: '#fff', border: `${on ? 2 : 1}px solid ${on ? dahila.ink900 : dahila.border}`,
                }}>
                  <span style={{ display: 'block', position: 'relative', aspectRatio: '4 / 3', background: dahila.cream100 }}>
                    {y.image_url && <Image src={y.image_url} alt="" fill sizes="200px" quality={82} placeholder="blur" blurDataURL={BLUR_DATA_URL} style={{ objectFit: 'cover' }} />}
                  </span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px 12px' }}>
                    <span style={{ fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500, color: dahila.ink900 }}>{y.name}</span>
                    <span style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500 }}>{FIBER_INFO[y.fiber].label} · {y.colors.length} colores</span>
                    <span style={{ fontFamily: dahila.fontSans, fontSize: 12, lineHeight: 1.45, color: dahila.ink700 }}>{y.about || FIBER_INFO[y.fiber].corto}</span>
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
              flex: '0 0 160px', cursor: 'pointer', borderRadius: 14, background: '#fff', padding: 14,
              border: `${yarnId === 'consejo' ? 2 : 1}px solid ${yarnId === 'consejo' ? dahila.ink900 : dahila.border}`,
              fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900, textAlign: 'left',
            }}>No sé cuál, aconsejame</button>
          </div>
          <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500, margin: '8px 0 0' }}>
            Qué abriga, qué pica y para qué sirve cada una: <Link href="/lanas" style={{ color: dahila.ink700 }}>ver todas las lanas</Link>
          </p>
        </div>
      )}

      {/* 3. Colores */}
      <div>
        <h3 style={paso}><span style={num}>{yarns.length > 0 ? 3 : 2}</span>Colores <span style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500 }}>hasta {MAX_COLORES}</span></h3>
        {yarn && yarn.colors.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {yarn.colors.map((c) => {
              const on = colores.includes(c.name)
              return (
                <li key={c.name}>
                  <button type="button" aria-pressed={on} onClick={() => toggleColor(c.name)} style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 68, padding: 4,
                    background: 'transparent', border: 0, cursor: 'pointer',
                  }}>
                    <span style={{
                      position: 'relative', width: 48, height: 48, borderRadius: '50%', overflow: 'hidden',
                      background: c.hex || dahila.cream100, boxShadow: on ? `0 0 0 2px #fff, 0 0 0 4px ${dahila.ink900}` : `0 0 0 1px ${dahila.border}`,
                    }}>
                      {c.image_url && <Image src={c.image_url} alt="" fill sizes="48px" quality={82} style={{ objectFit: 'cover' }} />}
                    </span>
                    <span style={{ fontFamily: dahila.fontSans, fontSize: 11, lineHeight: 1.25, color: on ? dahila.ink900 : dahila.ink700, fontWeight: on ? 500 : 400, textAlign: 'center' }}>{c.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <input aria-label="Colores" placeholder={yarn && yarn.colors.length ? 'Otro color o combinación (opcional)' : 'Ej.: crudo con detalles en bordó'} value={otroColor} onChange={(e) => setOtroColor(e.target.value)} style={input} maxLength={120} />
      </div>

      {/* 4. Talle */}
      <div>
        <h3 style={paso}><span style={num}>{yarns.length > 0 ? 4 : 3}</span>Tu talle</h3>
        <div role="radiogroup" aria-label="Talle" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {TALLES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={talle === t} onClick={() => setTalle(t)} style={chip(talle === t)}>{t}</button>
          ))}
          <button type="button" role="radio" aria-checked={talle === 'medida'} onClick={() => setTalle('medida')} style={chip(talle === 'medida')}>A medida</button>
        </div>
        <input aria-label="Medidas" placeholder={talle === 'medida' ? 'Busto, cintura y cadera en cm (o te las paso después)' : 'Medidas o aclaraciones (opcional)'} value={medidas} onChange={(e) => setMedidas(e.target.value)} style={{ ...input, marginTop: 10 }} maxLength={160} />
      </div>

      {/* 5. Detalles */}
      <div>
        <h3 style={paso}><span style={num}>{yarns.length > 0 ? 5 : 4}</span>¿Algo más? <span style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500 }}>opcional</span></h3>
        <textarea aria-label="Detalles" rows={2} placeholder="Largo, mangas, para cuándo lo necesitás…" value={notas} onChange={(e) => setNotas(e.target.value)} style={{ ...input, resize: 'vertical' }} maxLength={400} />
      </div>

      {/* Resumen */}
      <div style={{ borderTop: `1px solid ${dahila.border}`, paddingTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {total != null && (
          <p style={{ fontFamily: dahila.fontSans, fontSize: 14, color: dahila.ink900, margin: 0 }}>
            Aprox. <strong style={{ fontWeight: 500 }}>{prenda!.desde ? 'desde ' : ''}{formatPrice(total)}</strong>
            {extraElegida ? <span style={{ color: dahila.ink500 }}> (prenda {formatPrice(prenda!.precio!)} + lana {formatPrice(extraElegida)})</span> : null}
            {lanaAConfirmar ? <span style={{ color: dahila.ink500 }}> + lo que sume la lana</span> : null}
            <span style={{ display: 'block', fontSize: 12, color: dahila.ink500, marginTop: 2 }}>El precio final te lo confirmo por WhatsApp.</span>
          </p>
        )}
        <a
          href={listo ? href : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!listo}
          onClick={(e) => {
            if (!listo) { e.preventDefault(); return }
            track('encargo_whatsapp', { desde: prenda?.slug ?? 'idea', lana: yarn?.name ?? (yarnId || 'sin elegir'), talle: talle || 'sin' }, {
              name: 'generate_lead', params: { lead_source: 'armador_encargo', value: total ?? undefined, currency: total != null ? 'UYU' : undefined },
            })
          }}
          style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 54, borderRadius: 12,
            padding: '0 22px', textDecoration: 'none', fontFamily: dahila.fontSans, fontSize: 14, fontWeight: 500,
            letterSpacing: '0.06em', textTransform: 'uppercase', color: '#fff',
            background: listo ? dahila.whatsapp : dahila.ink500, cursor: listo ? 'pointer' : 'not-allowed',
          }}
        >
          <Icon name="whatsapp-logo" weight="fill" size={18} /> Mandar mi encargo por WhatsApp
        </a>
        {!listo && (
          <p style={{ fontFamily: dahila.fontSans, fontSize: 12, color: dahila.ink500, margin: 0 }}>
            Falta {!(prenda || idea.trim()) ? 'elegir la prenda (o contar tu idea)' : 'elegir tu talle o poner tus medidas'}.
          </p>
        )}
      </div>
    </section>
  )
}
