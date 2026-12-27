'use client'

// "Tejé con Dahila" en un solo paso (27/12/2026, pedido de SIAR). Antes eran diez
// campos abajo de tres pasos y una caja: el formulario arrancaba en la segunda
// pantalla. Ahora son cuatro cosas, arriba de todo; lo demás es opcional y va plegado.
import { useState, useTransition, useEffect, useRef } from 'react'
import Image from '@/components/ui/Foto'
import { Icon } from '@/components/ui/Primitives'
import { DIBUJOS, FOTO_TEJIDO } from '@/components/MuestraTejida'
import { whatsappOMail } from '@/lib/contacto'
import { submitTejedora } from './actions'
import { safeAction } from '@/lib/safe-action'

const EXPERIENCIAS: [string, string][] = [['<1', 'Menos de 1 año'], ['1-3', '1 a 3 años'], ['3-5', '3 a 5 años'], ['5+', 'Más de 5 años']]
const DISPONIBILIDADES: [string, string][] = [['<5 h', 'Menos de 5'], ['5-10 h', '5 a 10'], ['10-20 h', '10 a 20'], ['20+ h', 'Más de 20']]
const SKILLS = ['Tops', 'Cardigans y abrigo', 'Bolsos y accesorios', 'Bikinis y playa', 'Amigurumi']
// No es solo crochet: también se teje a dos agujas y en telar (Anush, 05/10/2026).
// En la base van en la misma columna que SKILLS.
const TECNICAS = ['Crochet', 'Dos agujas', 'Telar']

const PASOS: [string, string][] = [
  ['Miramos tus tejidos', 'Las fotos son lo primero. Nos fijamos en la tensión, las medidas y las terminaciones.'],
  ['Charlamos', 'Si tu estilo encaja, te escribimos para conocerte y contarte cómo trabajamos.'],
  ['Arrancás con piezas simples', 'Con la ficha del modelo y el precio pactado antes de empezar. Vas subiendo a tu ritmo.'],
]

export default function TejedorasClient({ whatsappUrl, porWhatsApp = false }: {
  whatsappUrl: string
  /** La base no responde: la postulación no se podría guardar. */
  porWhatsApp?: boolean
}) {
  const [name, setName] = useState(''), [contacto, setContacto] = useState(''), [tecnicas, setTecnicas] = useState<string[]>([]), [portfolio, setPortfolio] = useState('')
  const [location, setLocation] = useState(''), [experience, setExperience] = useState(''), [skills, setSkills] = useState<string[]>([]), [availability, setAvailability] = useState(''), [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const alternar = (l: string[], s: string) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s])
  const wa = (texto: string) => `${whatsappUrl.replace(/\/+$/, '')}?text=${encodeURIComponent(texto)}`

  // El formulario se reemplaza entero por la confirmación (sin navegar): sin mover
  // el foco, quien usa lector de pantalla o teclado no se entera de que salió.
  const successHeadingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (submitted) successHeadingRef.current?.focus() }, [submitted])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const { whatsapp, email } = whatsappOMail(contacto)
    if (name.trim().length < 2) { setError('Contanos cómo te llamás.'); return }
    if (!whatsapp && !email) { setError(contacto.includes('@') ? 'El mail no parece válido.' : 'Dejanos tu WhatsApp o tu mail para poder responderte.'); return }
    if (tecnicas.length === 0) { setError('Marcá con qué tejés.'); return }
    const fd = new FormData()
    for (const [k, v] of Object.entries({ name, location, whatsapp, email, experience, skills: [...tecnicas, ...skills].join(', '), availability, portfolio, message })) fd.set(k, v)
    startTransition(async () => {
      const res = await safeAction(() => submitTejedora(fd))
      if (!res) { setError('No se pudo enviar: parece que se cortó la conexión. Tus datos siguen acá; probá de nuevo.'); return }
      if (res.ok) setSubmitted(true)
      else setError(res.error || 'No se pudo enviar.')
    })
  }

  if (submitted) return (
    <div className="tejedoras tejedoras--listo">
      <h1 ref={successHeadingRef} tabIndex={-1}>Listo{name ? `, ${name.trim().split(' ')[0]}` : ''}. Ya nos llegó</h1>
      <p>{portfolio.trim() ? 'Vamos a mirar tus tejidos con calma.' : 'Lo que más nos ayuda es ver algo tuyo: mandanos dos o tres fotos por WhatsApp.'} Si tu estilo encaja con lo que buscamos, te escribimos.</p>
      <a className="tejedoras-wa" href={wa(`Hola! Acabo de anotarme para tejer con Dahila${name ? ` (soy ${name.trim()})` : ''}. Les paso fotos de mis tejidos:`)} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp-logo" weight="fill" size={18} color="#fff" /> Mandar fotos por WhatsApp</a>
    </div>
  )

  return (
    <div className="tejedoras">
      <div className="tejedoras-dice">
        <h1>¿Tejés a crochet o a dos agujas? Trabajemos juntas</h1>
        <p>Desde tu casa y a tu ritmo. La lana la ponemos nosotras y te pagamos por cada pieza aprobada.</p>
        <ul className="tejedoras-puntos" aria-label="Puntos de prendas ya tejidas">
          {DIBUJOS.map(([d, n]) => <li key={d}><Image src={FOTO_TEJIDO[d]} alt={`Punto ${n.toLowerCase()}`} fill sizes="130px" unoptimized style={{ objectFit: 'cover' }} /></li>)}
        </ul>
      </div>

      {porWhatsApp ? (
        <div className="tejedoras-form">
          <p>El formulario está pausado unos días por un mantenimiento. Escribinos por WhatsApp y te contamos cómo seguimos.</p>
          <a className="tejedoras-wa" href={wa('Hola! Me gustaría tejer con Dahila 🧶')} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp-logo" weight="fill" size={18} color="#fff" /> Escribir por WhatsApp</a>
        </div>
      ) : (
        <form className="tejedoras-form" onSubmit={handleSubmit} noValidate aria-label="Anotarte para tejer con Dahila">
          <label><span>Tu nombre</span><input name="name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label><span>Tu WhatsApp o tu mail</span><input name="contacto" autoComplete="tel" maxLength={120} value={contacto} onChange={(e) => setContacto(e.target.value)} /></label>
          <fieldset><legend>¿Con qué tejés?</legend>
            <div className="fichas fichas--parejas">{TECNICAS.map((t) => <button key={t} type="button" aria-pressed={tecnicas.includes(t)} onClick={() => setTecnicas(alternar(tecnicas, t))}>{t}</button>)}</div>
          </fieldset>
          <label><span>Instagram o link con tus tejidos <small>si tenés</small></span><input name="portfolio" maxLength={400} autoCapitalize="none" value={portfolio} onChange={(e) => setPortfolio(e.target.value)} /></label>

          {/* A la vista y con lugar para escribir (27/12/2026, pedido de SIAR): estaba plegado y no se veía. */}
          <label><span>Contanos algo más</span><textarea name="message" rows={5} maxLength={1500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Por ejemplo: tejo hace cinco años, sobre todo buzos y mantas, y tengo las tardes libres." /></label>

          <details className="desplegable">
            <summary>De dónde sos y tus horarios <small>opcional</small></summary>
            <div>
              <label><span>¿De dónde sos?</span><input name="location" autoComplete="address-level1" maxLength={60} value={location} onChange={(e) => setLocation(e.target.value)} /></label>
              <Grupo t="¿Hace cuánto tejés?" ops={EXPERIENCIAS} on={(v) => experience === v} tocar={(v) => setExperience(experience === v ? '' : v)} />
              <Grupo t="¿Qué te gusta tejer?" ops={SKILLS.map((s) => [s, s])} on={(v) => skills.includes(v)} tocar={(v) => setSkills(alternar(skills, v))} />
              <Grupo t="¿Cuántas horas por semana tenés?" ops={DISPONIBILIDADES} on={(v) => availability === v} tocar={(v) => setAvailability(availability === v ? '' : v)} />
            </div>
          </details>

          {error && <p role="alert" className="tejedoras-error">{error}</p>}
          <button type="submit" className="tejedoras-mandar" disabled={isPending}>{isPending ? 'Enviando…' : 'Quiero tejer con Dahila'}</button>
        </form>
      )}

      <section className="tejedoras-pasos" aria-labelledby="tejedoras-pasos">
        <h2 id="tejedoras-pasos">Cómo sigue</h2>
        <ol>{PASOS.map(([t, b]) => <li key={t}><strong>{t}</strong><span>{b}</span></li>)}</ol>
        {!porWhatsApp && <p>¿Tenés una duda antes? <a href={wa('Hola! Tengo una consulta sobre tejer con Dahila:')} target="_blank" rel="noopener noreferrer">Escribinos por WhatsApp</a></p>}
      </section>
    </div>
  )
}

function Grupo({ t, ops, on, tocar }: { t: string; ops: [string, string][]; on: (v: string) => boolean; tocar: (v: string) => void }) {
  return (
    <fieldset><legend>{t}</legend>
      <div className="fichas">{ops.map(([v, n]) => <button key={v} type="button" aria-pressed={on(v)} onClick={() => tocar(v)}>{n}</button>)}</div>
    </fieldset>
  )
}
