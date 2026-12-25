'use client'
// "Ayudame a elegir la lana" (24/12/2026). Tocar una necesidad contesta al
// instante y sin IA, con la guía de 224 lanas (lib/asistente/lanas.mjs): hasta
// tres, de fibras distintas y con el porqué. Si escribe con sus palabras,
// sigue en el chat del asistente, que es uno solo en toda la web.
import { useEffect, useState } from 'react'
import Image from './ui/Foto'
import { Icon } from './ui/Primitives'
import type { Yarn } from '@/lib/lanas'
import { DIBUJOS, FOTO_TEJIDO, type Dibujo } from './MuestraTejida'

type Lana = { i: string; n: string; p: string; si: string[]; anush?: string[] }
type Fibra = { sirve?: Record<string, string>; abriga: string; cae: string; pica: string; lavar: string }
type Guia = { USOS: Record<string, { n: string }>; FIBRAS: Record<string, Fibra>; entender: (t: string, antes?: string) => Record<string, unknown> & { uso: string }; elegir: (q: object, o?: { cuantas?: number; filtro?: (o: Lana) => boolean }) => Lana[]; deQueEs: (o: Lana) => string }

const QUIERO: [string, string, string][] = [['pica', 'Que no pique', 'que no pique'], ['frio', 'Que abrigue', 'para el invierno'], ['fresco', 'Que sea fresca', 'para el verano'], ['lava', 'Fácil de lavar', 'fácil de lavar'], ['brillo', 'Con brillo', 'con brillo']]
const PARA: [string, string][] = [['top', 'Un top'], ['abrigo', 'Un buzo'], ['entretiempo', 'Un cardigan'], ['bolso', 'Un bolso'], ['bufanda', 'Una bufanda'], ['set', 'Un set']]
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export function AyudaLana({ prenda, yarns, elegida, onElegir, tejido, onTejido }: { /** El que eligió ella; null si todavía no. */ tejido: Dibujo | null; onTejido: (d: Dibujo) => void; /** Nombre y tipo de la prenda, o la idea que escribió. */ prenda: string; yarns: Yarn[]; elegida: string; onElegir: (id: string) => void }) {
  const [g, setG] = useState<Guia | null>(null)
  const [quiere, setQuiere] = useState<string[]>([]), [para, setPara] = useState(''), [texto, setTexto] = useState('')
  // La guía pesa 70 KB: se baja recién acá, cuando piden ayuda.
  useEffect(() => { void import('@/lib/asistente/lanas.mjs').then((m) => setG(m as unknown as Guia)) }, [])
  const usoPrenda = g ? g.entender(prenda).uso : '', uso = para || usoPrenda
  const q = g && uso ? { ...g.entender(QUIERO.filter(([k]) => quiere.includes(k)).map((x) => x[2]).join(', ')), uso, frio: quiere.includes('frio'), fresco: quiere.includes('fresco'), pica: quiere.includes('pica'), lava: quiere.includes('lava'), brillo: quiere.includes('brillo') } : null
  const tiene = new Map(yarns.map((y) => [y.id, y]))
  const lanas = g && q ? g.elegir(q, { cuantas: 3, filtro: (o) => tiene.has(o.i) }) : []
  // El tejido va con lo que pidió: calado deja pasar el aire, cerrado abriga más
  // y sostiene mejor un bolso. Es una sugerencia: Anush la confirma.
  const [conviene, porque]: [Dibujo, string] = quiere.includes('fresco') || (!quiere.includes('frio') && /^(top|set)$/.test(uso)) ? ['calado', 'Tiene aire entre los puntos, así que es más fresco.']
    : uso === 'entretiempo' && !quiere.includes('frio') ? ['cuadraditos', 'Es el de los cardigans granny, y se puede combinar en tres colores.']
    : ['liso', uso === 'bolso' ? 'Aguanta el peso sin estirarse tanto.' : 'Los puntos van juntos, así que abriga más.']
  const mandar = () => { const t = texto.trim(); if (!t) return; setTexto(''); window.dispatchEvent(new CustomEvent('dahila:preguntar', { detail: `¿Qué lana me conviene${prenda ? ` para ${prenda}` : ''}? ${t}` })) }

  return (
    <div className="ayuda-lana">
      {g && !usoPrenda && (
        <div>
          <p className="ayuda-lana-p">¿Qué te vas a hacer?</p>
          <div className="fichas">{PARA.map(([k, t]) => <button key={k} type="button" aria-pressed={para === k} onClick={() => setPara(para === k ? '' : k)}>{t}</button>)}</div>
        </div>
      )}
      <div>
        <p className="ayuda-lana-p">¿Cómo la querés? <span>Podés tocar más de una.</span></p>
        <div className="fichas">{QUIERO.map(([k, t]) => <button key={k} type="button" aria-pressed={quiere.includes(k)} onClick={() => setQuiere((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))}>{t}</button>)}</div>
      </div>
      {g && q && (lanas.length > 0 ? (
        <ul className="lanas-tres" aria-live="polite">
          {lanas.map((o, i) => {
            const y = tiene.get(o.i)!, F = g.FIBRAS[o.p], on = elegida === o.i
            return (
              <li key={o.i}>
                <button type="button" aria-pressed={on} onClick={() => onElegir(o.i)}>
                  <span className="lanas-tres-foto">{y.image_url && <Image src={y.image_url} alt="" fill sizes="96px" quality={82} unoptimized={y.image_url.startsWith('/lanas/')} style={{ objectFit: 'cover' }} />}</span>
                  <span className="lanas-tres-dice">
                    <strong>{o.n}</strong>{i === 0 && <small>La que mejor le va</small>}
                    <span>{mayus(g.deQueEs(o))}. {F.sirve?.[uso] ? `${mayus(F.sirve[uso])}.` : `Abriga ${F.abriga}.`}</span>
                    <span>¿Pica? {mayus(F.pica)}.{o.anush ? ' Un dato lo confirma Anush.' : ''}</span>
                    <span className="lanas-tres-va">{on ? <><Icon name="check" size={16} /> Elegida</> : 'Elegir esta'}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : <p className="ayuda-lana-p" role="status">Con todo eso junto no hay una segura. Sacá una condición o dejá que la elija Anush.</p>)}
      {g && q && (
        <button type="button" className="ayuda-tejido" aria-pressed={tejido === conviene} onClick={() => onTejido(conviene)}>
          <Image src={FOTO_TEJIDO[conviene]} alt="" width={76} height={76} unoptimized />
          <span><strong>Tejido {DIBUJOS.find(([d]) => d === conviene)![1].toLowerCase()}</strong><span>{porque}</span><span className="lanas-tres-va">{tejido === conviene ? <><Icon name="check" size={16} /> Elegido</> : 'Elegir este'}</span></span>
        </button>
      )}
      <div className="ayuda-lana-ia">
        <p className="ayuda-lana-p">O contalo con tus palabras. <span>Contesta un asistente con IA.</span></p>
        <form onSubmit={(e) => { e.preventDefault(); mandar() }}>
          <span aria-hidden className="ayuda-lana-ovillo" />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Contá cómo querés la lana" placeholder="Algo finito, para la noche" maxLength={300} autoComplete="off" enterKeyHint="send" />
          <button type="submit" disabled={!texto.trim()} aria-label="Preguntar"><Icon name="caret-right" size={18} /></button>
        </form>
      </div>
    </div>
  )
}
