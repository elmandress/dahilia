// La portada nueva (25/12/2026), partiendo de la web de hoy: portada corta,
// secciones, ocho prendas, la ayuda, a medida, Anush y preguntas. Orden de
// tienda de ropa de siempre (With Jéan es la que se miró entera). Lo que ya
// existía y repetía (dos franjas de confianza, dos avisos de lista, tres
// grillas, notas) sale de acá: sigue en Tienda, en el pie y en Notas.
import type { ReactNode } from 'react'
import Link from 'next/link'
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import { Icon } from '@/components/ui/Primitives'
import type { Testimonial } from '@/components/TestimonialsStrip'
import type { Discount, Product } from '@/lib/types'
import { PaseFotos, type FotoPase } from './PaseFotos'
import { Elegidas } from './Elegidas'
import type { PrendaBuscable } from '@/lib/buscar-prenda'
import { HilosEnPortada, type PrendaFranja } from './HilosEnPortada'

export interface SeccionSimple { nombre: string; href: string; foto: string; slug?: string }
type Textos = Partial<Record<string, string>>
const val = (s: Textos, k: string, d: string) => s[k]?.trim() || d

export function PortadaSimple({ textos, fotos, secciones, destacadas, yaTejidas, totalYa, discounts, opiniones, masOpiniones = [], faq, aviso = null, reels = null, resenas = null, notas = [], paraOtroColor = [], buscables = [] }: {
  /** Todas las que se pueden buscar en esa franja. */
  buscables?: PrendaBuscable[]
  /** Cuatro prendas que se tejen a pedido, para la franja de otro color. */
  paraOtroColor?: PrendaFranja[]
  notas?: { slug: string; title: string }[]
  masOpiniones?: Testimonial[]; aviso?: ReactNode; reels?: ReactNode; resenas?: ReactNode
  textos: Textos; fotos: FotoPase[]; secciones: SeccionSimple[]
  destacadas: Product[]; yaTejidas: Product[]; totalYa: number
  discounts: Discount[]; opiniones: Testimonial[]; faq: { q: string; a: string }[]
}) {
  const aboutImage = val(textos, 'about_image_url', '/photos/atelier-escritorio.png')
  return (
    <div className="sim">
      <section className="sim-portada" aria-label="Dahila">
        <PaseFotos fotos={fotos} />
        <div className="sim-portada-pie sim-ancho">
          <div>
            <h1>{val(textos, 'hero_title', 'Tejido a mano en Uruguay')}</h1>
            <p>{val(textos, 'hero_subtitle', 'Lo tejo yo, en Montevideo.')}</p>
          </div>
          <div className="sim-portada-va">
            <Link href="/tienda" className="sim-boton">Ver la tienda</Link>
            <Link href="/encargo#armar" className="sim-link">o encargala a tu medida</Link>
          </div>
        </div>
      </section>

      {aviso}

      <nav className="sim-ancho sim-secciones" aria-label="Secciones">
        <ul>
          {secciones.map((c) => (
            <li key={c.href}>
              <Link href={c.href}>
                <span className="sim-seccion-foto"><ImagenConRespaldo slug={c.slug} src={c.foto} alt="" fill quality={82} sizes="(max-width: 720px) 31vw, 200px" style={{ objectFit: 'cover', objectPosition: '50% 40%' }} /></span>
                <span>{c.nombre}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Elegidas destacadas={destacadas} yaTejidas={yaTejidas} totalYa={totalYa} discounts={discounts} />

      <HilosEnPortada prendas={paraOtroColor} todas={buscables} />

      {reels}

      <section className="sim-ancho sim-anush" aria-labelledby="sim-anush-t">
        <div className="sim-anush-foto">
          <ImagenConRespaldo src={aboutImage} respaldo="/fotos-respaldo/sobre-anush.jpg" alt="Anush, la tejedora detrás de Dahila" fill quality={82} sizes="(max-width: 720px) 100vw, 420px" style={{ objectFit: 'cover', objectPosition: '50% 30%' }} />
        </div>
        <div className="sim-anush-texto">
          <h2 id="sim-anush-t">{`${val(textos, 'about_title', 'Detrás de cada prenda')} ${textos.about_title_em?.trim() ?? ''}`.trim()}</h2>
          <p>{val(textos, 'about_body', '').replace(/ +([,\n])/g, '$1')}</p>
          {textos.about_value_1_body?.trim() && <p>{textos.about_value_1_body.trim().replace(/([^.])$/, '$1.')}</p>}
          <Link href="/atelier" className="sim-boton sim-boton--2">{val(textos, 'about_cta', 'Conocé más')}</Link>
        </div>
      </section>

      {resenas}

      {opiniones.length > 0 && (
        <section id="testimonios" className="sim-ancho sim-opiniones" aria-labelledby="sim-op-t">
          <h2 id="sim-op-t">Lo que dicen de Dahila</h2>
          <ul>
            {opiniones.map((o) => <Opinion key={o.id ?? o.text} o={o} />)}
          </ul>
          {masOpiniones.length > 0 && (
            <details className="sim-mas-opiniones">
              <summary>Leer las otras {masOpiniones.length}</summary>
              <ul>{masOpiniones.map((o) => <Opinion key={o.id ?? o.text} o={o} />)}</ul>
            </details>
          )}
        </section>
      )}

      {faq.length > 0 && (
        <section className="sim-ancho sim-faq" aria-labelledby="sim-faq-t">
          <h2 id="sim-faq-t">Antes de comprar</h2>
          <div>
            {faq.map((f) => <details key={f.q}><summary>{f.q}<Icon name="plus" size={18} /></summary><p>{f.a}</p></details>)}
          </div>
        </section>
      )}

      {notas.length > 0 && (
        <section className="sim-ancho sim-notas" aria-labelledby="sim-notas-t">
          <h2 id="sim-notas-t">Para leer</h2>
          <ul>{notas.map((n) => <li key={n.slug}><Link href={`/blog/${n.slug}`}>{n.title}</Link></li>)}</ul>
          <Link href="/blog" className="sim-link">Todas las notas</Link>
        </section>
      )}
    </div>
  )
}

function Opinion({ o }: { o: Testimonial }) {
  return <li><p>“{o.text.trim()}”</p><span>{o.author.trim()}{o.location?.trim() ? `, ${o.location.trim()}` : ''}</span></li>
}
