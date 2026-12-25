'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ICON_PATHS, ICON_PATHS_FILL } from './icons'
import { dahila } from './tokens'

// Dahila — minimal primitives (v2)
// White-led. Cream only on cards. Pink only on micro-details.
// Los tokens (`dahila`) viven en ./tokens: ver ahí por qué.

// --- Button ---------------------------------------------------
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'cream' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  full?: boolean
  /** Con href el botón es un <Link> real (navegable con Ctrl+click, rastreable,
      correcto semánticamente). Para navegación usá esto, no onClick+router. */
  href?: string
}

export function Button({ variant = 'primary', size = 'md', children, onClick, full = false, style, disabled, href, className, ...rest }: ButtonProps) {
  const [hover, setHover] = useState(false)
  // Hover solo con mouse (12/10/2026): con onMouseEnter, en el celular el
  // toque disparaba el hover y el botón quedaba pegado en bordó después de
  // tocarlo. La respuesta al toque la da .dh-btn:active (globals.css).
  const hoverOn = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setHover(true) }
  const hoverOff = () => setHover(false)
  const cls = ['dh-btn', className].filter(Boolean).join(' ')
  const base: React.CSSProperties = {
    fontFamily: dahila.fontSans,
    fontWeight: 400,
    // Como se escribe y a 14–17 px (24/12/2026): en mayúsculas a 11–13 px eran
    // lo más chico de la pantalla siendo lo que hay que tocar.
    letterSpacing: '0.01em',
    border: '1px solid transparent',
    cursor: disabled ? 'not-allowed' : 'pointer',
    // Por propiedad y no 'all' (VIS-19): 'all' animaba sin querer ancho y
    // sombra, y como va en línea le ganaba a la compresión del toque de
    // globals.css, que ahora dura 90 ms (transform).
    transition: `background-color 160ms ${dahila.ease}, color 160ms ${dahila.ease}, border-color 160ms ${dahila.ease}, box-shadow 160ms ${dahila.ease}, transform 90ms ${dahila.ease}`,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    width: full ? '100%' : 'auto',
    opacity: disabled ? 0.7 : 1,
  }
  const sizes = {
    sm: { padding: '9px 16px', fontSize: 14, borderRadius: 8 },
    md: { padding: '12px 22px', fontSize: 16, borderRadius: 10 },
    lg: { padding: '15px 26px', fontSize: 17, borderRadius: 12 },
  }
  const variants = {
    primary: {
      background: dahila.ink900, color: '#fff',
      ...(hover && !disabled && { background: dahila.wine700 }),
    },
    secondary: {
      background: 'transparent', color: dahila.ink900,
      borderColor: dahila.ink900,
      ...(hover && !disabled && { background: dahila.ink900, color: '#fff' }),
    },
    cream: {
      background: dahila.cream100, color: dahila.ink900,
      ...(hover && !disabled && { background: dahila.cream200 }),
    },
    ghost: {
      background: 'transparent', color: dahila.ink900,
      textTransform: 'none' as const, letterSpacing: '0.02em',
      fontWeight: 300,
      ...(hover && !disabled && { color: dahila.wine600 }),
    },
  }
  const mergedStyle = { ...base, ...sizes[size], ...variants[variant], ...style }

  if (href && !disabled) {
    return (
      <Link
        href={href}
        // onClick también acá: la rama <Link> lo descartaba, así que un
        // `<Button href>` con tracking navegaba pero no registraba el evento.
        onClick={onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}
        onPointerEnter={hoverOn}
        onPointerLeave={hoverOff}
        className={cls}
        style={{ ...mergedStyle, textDecoration: 'none' }}
      >
        {children}
      </Link>
    )
  }

  return (
    <button
      onClick={onClick}
      onPointerEnter={hoverOn}
      onPointerLeave={hoverOff}
      className={cls}
      disabled={disabled}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </button>
  )
}

// --- Chip -----------------------------------------------------
export function Chip({ children, on, onClick }: { children: React.ReactNode, on: boolean, onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button onClick={onClick} className="dh-btn" onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHover(true) }} onPointerLeave={() => setHover(false)}
      aria-pressed={on}
      style={{
        fontFamily: dahila.fontSans, fontSize: 12.5, fontWeight: on ? 500 : 400, letterSpacing: '0.04em',
        padding: '9px 16px', borderRadius: 999,
        whiteSpace: 'nowrap',
        background: on ? dahila.ink900 : (hover ? dahila.cream50 : '#fff'),
        color: on ? '#fff' : dahila.ink700,
        border: `1px solid ${on ? dahila.ink900 : dahila.borderStrong}`,
        boxShadow: on ? dahila.shadowSm : 'none',
        cursor: 'pointer',
        transition: `background-color 140ms ${dahila.ease}, color 140ms ${dahila.ease}, border-color 140ms ${dahila.ease}, box-shadow 140ms ${dahila.ease}, transform 90ms ${dahila.ease}`,
      }}>{children}</button>
  )
}

// --- Breadcrumb -------------------------------------------------
// Miga de pan visible (además del BreadcrumbList JSON-LD, que ya existía pero
// no se veía en pantalla). Último ítem sin link = "acá estás".
export function Breadcrumb({ items }: { items: { label: string, href?: string }[] }) {
  return (
    <nav aria-label="Miga de pan" style={{ marginBottom: 20 }}>
      <ol style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6,
        margin: 0, padding: 0, listStyle: 'none',
        fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase',
        color: dahila.ink500,
      }}>
        {items.map((it, i) => (
          <li key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? (
              <Link href={it.href} style={{ color: 'inherit', textDecoration: 'none' }}>{it.label}</Link>
            ) : (
              <span style={{ color: dahila.ink900 }} aria-current="page">{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

// --- Badge ----------------------------------------------------
export function Badge({ tone = 'white', children }: { tone?: 'white'|'cream'|'ink'|'sold'|'pink', children: React.ReactNode }) {
  const tones = {
    white: { background: 'rgba(255,255,255,0.92)', color: dahila.ink900, border: `1px solid ${dahila.border}` },
    cream: { background: dahila.cream100, color: dahila.ink900 },
    ink:   { background: dahila.ink900, color: '#fff' },
    sold:  { background: dahila.ink100, color: dahila.ink700 },
    pink:  { background: dahila.rose100, color: dahila.wine700 },
  }
  // 11 px de piso (VIS-09, 04/11/2026): a 10 px en mayúsculas espaciadas era
  // lo primero que dejaba de leerse en el celular. Menos espaciado para que
  // el rótulo no crezca de ancho.
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      fontFamily: dahila.fontSans, fontSize: 11, fontWeight: 400,
      padding: '5px 10px', borderRadius: 999,
      letterSpacing: '0.1em', textTransform: 'uppercase',
      ...tones[tone],
    }}>{children}</span>
  )
}

// --- Eyebrow --------------------------------------------------
export function Eyebrow({ children, style }: { children: React.ReactNode, style?: React.CSSProperties }) {
  return <span style={{
    fontFamily: dahila.fontSans, fontSize: 11,
    letterSpacing: '0.16em', textTransform: 'uppercase',
    color: dahila.ink500, fontWeight: 400, ...style,
  }}>{children}</span>
}

// --- Field / Input -------------------------------------------
export function Field({ label, helper, children }: { label: string, helper?: string, children: React.ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{
        fontFamily: dahila.fontSans, fontSize: 11, letterSpacing: '0.14em',
        textTransform: 'uppercase', color: dahila.ink500, fontWeight: 400,
      }}>{label}</span>
      {children}
      {helper && <span style={{ fontFamily: dahila.fontSans, fontSize: 12, fontWeight: 300, color: dahila.ink500 }}>{helper}</span>}
    </label>
  )
}

// autoComplete / inputMode / maxLength (19/09/2026): sin autoComplete, el
// celular no ofrecía completar nombre, mail ni teléfono (WCAG 1.3.5), el campo
// de WhatsApp abría el teclado de letras, y el servidor recortaba en silencio
// lo que pasara de su tope. Cada formulario los pasa según el dato.
// Con caja (VIS-14, 04/11/2026): borde, radio 12, 48 px de alto y 16 px de
// letra, el mismo campo que /regalo. Antes era solo una línea abajo, de 14 px
// y liviana. El estilo (y el foco) vive en .dh-campo, en globals.css: un
// :focus en línea no se puede escribir.
export function TextInput({ placeholder, value, onChange, type = 'text', autoComplete, inputMode, maxLength, name, spellCheck, autoCapitalize }: {
  placeholder?: string, value?: string, onChange?: (val: string) => void, type?: string,
  autoComplete?: string, inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'],
  maxLength?: number, name?: string, spellCheck?: boolean, autoCapitalize?: string,
}) {
  return (
    <input
      className="dh-campo"
      type={type}
      name={name}
      autoComplete={autoComplete}
      inputMode={inputMode}
      maxLength={maxLength}
      spellCheck={spellCheck}
      autoCapitalize={autoCapitalize}
      placeholder={placeholder}
      value={value || ''}
      onChange={(e) => onChange && onChange(e.target.value)}
    />
  )
}

/** Texto largo con la misma caja que TextInput (VIS-14). */
export function TextArea({ value, onChange, rows = 4, maxLength, placeholder, name }: {
  value?: string, onChange?: (val: string) => void, rows?: number,
  maxLength?: number, placeholder?: string, name?: string,
}) {
  return (
    <textarea
      className="dh-campo"
      name={name}
      rows={rows}
      maxLength={maxLength}
      placeholder={placeholder}
      value={value || ''}
      onChange={(e) => onChange && onChange(e.target.value)}
      style={{ resize: 'vertical' }}
    />
  )
}

// --- Icon (inline SVG) ----------------------------------------
// Inline SVGs (Phosphor paths) instead of the web font from a CDN. The font
// approach loaded 4 full icon fonts render-blocking; this ships only the icons
// we use, inside our own JS, with no network request and no layout shift.
export function Icon({ name, size = 18, color, weight = 'light' }: { name: string, size?: number, color?: string, weight?: string }) {
  const fillSet = weight === 'fill' ? ICON_PATHS_FILL[name] : undefined
  const inner = fillSet ?? ICON_PATHS[name]
  if (!inner) {
    // Unknown icon → reserve the square so layout doesn't shift; render nothing.
    return <span aria-hidden="true" style={{ display: 'inline-block', width: size, height: size, flex: '0 0 auto' }} />
  }
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      style={{ color: color || 'currentColor', display: 'inline-block', flex: '0 0 auto', verticalAlign: 'middle' }}
    >
      {inner}
    </svg>
  )
}

// Re-export para los componentes de cliente. Una página de SERVIDOR que lo
// importe desde acá recibe undefined en cada color: importar de ./tokens.
export { dahila }
