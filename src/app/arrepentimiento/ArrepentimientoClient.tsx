'use client'

// Cuatro datos y se abre WhatsApp con el aviso escrito para Anush. No pasa por la
// base: anda igual si está caída. Usa las clases del formulario de /tejedoras.
import { useState } from 'react'
import Link from 'next/link'
import { mensajeDeArrepentimiento } from '@/lib/arrepentimiento'
import { whatsappOMail } from '@/lib/contacto'
import { waLink, WHATSAPP_DEFAULT } from '@/lib/whatsapp'

const VACIO = { nombre: '', pedido: '', fecha: '', contacto: '' }

export default function ArrepentimientoClient({ whatsappUrl }: { whatsappUrl: string }) {
  const [d, setD] = useState(VACIO)
  const [error, setError] = useState<string | null>(null)
  const [link, setLink] = useState<string | null>(null)
  // Al corregir un dato, el aviso ya armado queda viejo.
  const poner = (k: keyof typeof VACIO) => (e: React.ChangeEvent<HTMLInputElement>) => { setD({ ...d, [k]: e.target.value }); setLink(null) }

  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    const { whatsapp, email } = whatsappOMail(d.contacto)
    const falta = d.nombre.trim().length < 2 ? 'Poné tu nombre.'
      : !d.pedido.trim() ? 'Poné el código de tu pedido o qué prenda es.'
        : !d.fecha ? 'Poné el día en que te llegó o en que compraste.'
          : !whatsapp && !email ? 'Poné tu WhatsApp o tu mail para que Anush te conteste.' : null
    setError(falta)
    if (falta) return
    const cuando = new Date().toLocaleString('es-UY', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Montevideo' })
    const texto = mensajeDeArrepentimiento(d, cuando)
    const url = waLink(whatsappUrl, texto) ?? waLink(WHATSAPP_DEFAULT, texto)!
    setLink(url)
    window.open(url, '_blank', 'noopener')
  }

  return (
    <div className="tejedoras arrepentimiento">
      <div className="tejedoras-dice">
        <h1>Botón de arrepentimiento</h1>
        <p>Tenés 10 días corridos para arrepentirte de una compra, sin explicar por qué. Se cuentan desde que compraste o desde que te llegó, como prefieras.</p>
        <ul>
          <li><strong>Lo que ya estaba tejido:</strong> entra. Tiene que volver sin uso y como te llegó.</li>
          <li><strong>Lo tejido a tu medida o personalizado para vos:</strong> queda afuera.</li>
          <li><strong>El envío de vuelta:</strong> va por tu cuenta.</li>
          <li><strong>La plata:</strong> te devolvemos lo que pagaste cuando se cancela la compra.</li>
        </ul>
      </div>
      <form className="tejedoras-form" onSubmit={enviar} noValidate aria-label="Avisar que te arrepentiste de una compra">
        <label><span>Tu nombre</span><input name="nombre" autoComplete="name" maxLength={80} value={d.nombre} onChange={poner('nombre')} /></label>
        <label><span>Código de pedido, o qué prenda es</span><input name="pedido" autoComplete="off" maxLength={120} value={d.pedido} onChange={poner('pedido')} /></label>
        <label><span>Día en que te llegó o en que compraste</span><input name="fecha" type="date" value={d.fecha} onChange={poner('fecha')} /></label>
        <label><span>Tu WhatsApp o tu mail</span><input name="contacto" autoComplete="tel" maxLength={120} value={d.contacto} onChange={poner('contacto')} /></label>
        {error && <p role="alert" className="tejedoras-error">{error}</p>}
        <button type="submit" className="tejedoras-mandar">Avisar por WhatsApp</button>
        {link && <p role="status">Tu aviso quedó escrito en WhatsApp. Tocá enviar y guardá el mensaje: es tu comprobante. <a href={link} target="_blank" rel="noopener noreferrer">¿No se abrió? Tocá acá.</a></p>}
        <p><Link href="/terminos#arrepentimiento">Cómo funciona, en los términos</Link></p>
      </form>
    </div>
  )
}
