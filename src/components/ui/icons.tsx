import React from 'react'

/**
 * Inline SVG icon set (Phosphor "regular", 256×256 viewBox).
 *
 * Why inline instead of the Phosphor web font from a CDN: the font approach
 * loaded FOUR full icon fonts (~400KB) from jsdelivr as render-blocking
 * stylesheets on every page — a major cause of slow first paint. Inlining only
 * the ~20 icons we actually use ships a few KB inside our own JS, with no extra
 * network request, no external domain, and no render-blocking.
 *
 * Each entry is the inner markup of a 0 0 256 256 SVG using `currentColor`.
 */
export type IconName =
  | 'magnifying-glass' | 'magnifying-glass-plus' | 'shopping-bag' | 'x' | 'list'
  | 'minus' | 'plus' | 'caret-left' | 'caret-right' | 'sliders-horizontal'
  | 'ruler' | 'flower' | 'package' | 'arrow-clockwise' | 'truck' | 'leaf'
  | 'hand-heart' | 'heart' | 'chat-circle' | 'check' | 'share-network' | 'caret-up'
  | 'instagram-logo' | 'whatsapp-logo' | 'pinterest-logo' | 'envelope-simple' | 'gift' | 'star' | 'quotes'
  | 'needle' | 'sparkle' | 'chat-text' | 'scissors' | 'tag' | 'clock' | 'camera' | 'play' | 'play-circle'

// Un solo ícono de WhatsApp para toda la web (27/12/2026). Había tres distintos:
// el de contorno tenía la cola cortada y sin teléfono, el del botón flotante
// traía el teléfono corrido, y en este quedaba bajo. El teléfono va en el centro
// del globo. La copia de lib/maintenance-page.ts tiene que ser igual (hay prueba).
export const WHATSAPP_D = 'M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L42,215l11.34-34a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Zm49.06-66.77c-2.76-1.38-16.3-8-18.83-8.93s-4.36-1.38-6.2,1.38-7.11,8.92-8.72,10.76-3.22,2.07-6,.69a72.08,72.08,0,0,1-21.18-13.07,79.3,79.3,0,0,1-14.65-18.24c-1.53-2.64-.16-4.06,1.21-5.44s2.76-3.22,4.14-4.83a18.53,18.53,0,0,0,2.76-4.6,5.08,5.08,0,0,0-.23-4.83c-.69-1.38-6.2-14.95-8.5-20.46-2.24-5.37-4.51-4.64-6.2-4.73s-3.44-.11-5.28-.11a10.14,10.14,0,0,0-7.36,3.45c-2.53,2.76-9.66,9.43-9.66,23s9.89,26.72,11.27,28.56,19.47,29.73,47.17,41.71a160,160,0,0,0,15.74,5.82c6.61,2.11,12.63,1.81,17.39,1.1,5.31-.79,16.3-6.67,18.6-13.11s2.3-12,1.61-13.11S179.82,150.61,177.06,149.23Z'
const WHATSAPP = <path d={WHATSAPP_D} fill="currentColor" />

export const ICON_PATHS: Record<string, React.ReactNode> = {
  'magnifying-glass': (
    <>
      <circle cx="112" cy="112" r="80" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="168.57" y1="168.57" x2="224" y2="224" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'magnifying-glass-plus': (
    <>
      <circle cx="112" cy="112" r="80" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="168.57" y1="168.57" x2="224" y2="224" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="80" y1="112" x2="144" y2="112" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="112" y1="80" x2="112" y2="144" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'shopping-bag': (
    <>
      <path d="M216,72H40A8,8,0,0,0,32,80V200a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V80A8,8,0,0,0,216,72Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M88,72a40,40,0,0,1,80,0" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  x: (
    <>
      <line x1="200" y1="56" x2="56" y2="200" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="200" y1="200" x2="56" y2="56" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  list: (
    <>
      <line x1="40" y1="128" x2="216" y2="128" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="40" y1="64" x2="216" y2="64" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="40" y1="192" x2="216" y2="192" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  minus: (
    <line x1="40" y1="128" x2="216" y2="128" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  tag: (
    <>
      <path d="M132,32H48A16,16,0,0,0,32,48v84a16,16,0,0,0,4.69,11.31l88,88a16,16,0,0,0,22.62,0l84-84a16,16,0,0,0,0-22.62l-88-88A16,16,0,0,0,132,32Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="84" cy="84" r="12" fill="currentColor" />
    </>
  ),
  plus: (
    <>
      <line x1="40" y1="128" x2="216" y2="128" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="128" y1="40" x2="128" y2="216" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'caret-left': (
    <polyline points="160 208 80 128 160 48" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'caret-right': (
    <polyline points="96 48 176 128 96 208" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'caret-up': (
    <polyline points="48 160 128 80 208 160" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'sliders-horizontal': (
    <>
      <line x1="40" y1="80" x2="120" y2="80" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="168" y1="80" x2="216" y2="80" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="136" y1="176" x2="216" y2="176" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="40" y1="176" x2="88" y2="176" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="144" cy="80" r="24" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="112" cy="176" r="24" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  ruler: (
    <>
      <rect x="-12.69" y="92.69" width="281.37" height="70.63" rx="8" transform="translate(-53.02 128) rotate(-45)" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="84.69" y1="98.34" x2="118.34" y2="64.69" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="118.34" y1="131.31" x2="140.69" y2="108.69" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="153.31" y1="164.69" x2="186.69" y2="131.31" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  flower: (
    <>
      <circle cx="128" cy="128" r="32" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M128,96A36,36,0,1,1,164,60,32,32,0,0,1,128,96Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M128,160a36,36,0,1,0,36,36A32,32,0,0,0,128,160Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M96,128A36,36,0,1,1,60,92,32,32,0,0,1,96,128Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M160,128a36,36,0,1,0,36-36A32,32,0,0,0,160,128Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  package: (
    <>
      <polyline points="32.7 76.92 128 129.08 223.3 76.92" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="128" y1="129.09" x2="128" y2="231.97" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M222.49,180.21l-88,48.16a13,13,0,0,1-13,0l-88-48.16a8,8,0,0,1-4.16-7V82.79a8,8,0,0,1,4.16-7l88-48.16a13,13,0,0,1,13,0l88,48.16a8,8,0,0,1,4.16,7v90.42A8,8,0,0,1,222.49,180.21Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'arrow-clockwise': (
    <>
      <polyline points="176.2 99.7 224.2 99.7 224.2 51.7" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M65.8,65.8a88,88,0,1,1,0,124.4" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  truck: (
    <>
      <line x1="16" y1="80" x2="160" y2="80" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M160,80h40l40,40v40a8,8,0,0,1-8,8H216" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16,80V184a8,8,0,0,0,8,8H56" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="160" y1="80" x2="160" y2="192" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="104" y1="192" x2="168" y2="192" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="80" cy="192" r="24" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="192" cy="192" r="24" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  leaf: (
    <>
      <path d="M44,196S28.69,142.31,80,104c40-29.87,80,8,120-32,0,0,16,80-56,128C97.74,228.84,44,196,44,196Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="44" y1="220" x2="92" y2="172" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'hand-heart': (
    <>
      <path d="M169.57,114.49l30.61-31.31a22,22,0,0,0-31.11-31.11L152,68.2l-17.07-16.13a22,22,0,0,0-31.11,31.11l30.61,31.31a16,16,0,0,0,22.6,0Z" transform="translate(-2 -2)" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M71.43,124.69,32,164a24,24,0,0,0,0,34h0a24,24,0,0,0,34,0l25.37-21.41A24,24,0,0,1,106.85,171H152a24,24,0,0,1,0,48H96" transform="translate(-2 -2)" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  heart: (
    <path d="M128,216S28,160,28,92A52,52,0,0,1,128,72h0A52,52,0,0,1,228,92C228,160,128,216,128,216Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'chat-circle': (
    <path d="M79.93,211.11a96,96,0,1,0-35-35h0L32.42,213.46a8,8,0,0,0,10.12,10.12l37.39-12.47Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  check: (
    <polyline points="216 72 104 184 48 128" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'share-network': (
    <>
      <circle cx="64" cy="128" r="32" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="176" cy="200" r="32" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="176" cy="56" r="32" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="149.09" y1="73.61" x2="90.91" y2="110.39" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="90.91" y1="145.61" x2="149.09" y2="182.39" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'instagram-logo': (
    <>
      <rect x="36" y="36" width="184" height="184" rx="48" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="128" cy="128" r="44" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="180" cy="75.5" r="10" fill="currentColor" />
    </>
  ),
  'whatsapp-logo': WHATSAPP,
  'envelope-simple': (
    <>
      <rect x="32" y="48" width="192" height="160" rx="8" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="224 56 128 144 32 56" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // clock y camera: horas de tejido en la ficha y "Clientas con su Dahila" (08/10/2026).
  'clock': (
    <>
      <circle cx="128" cy="128" r="96" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="128 72 128 128 184 128" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'camera': (
    <>
      <path d="M208,208H48a16,16,0,0,1-16-16V80A16,16,0,0,1,48,64H80L96,40h64l16,24h32a16,16,0,0,1,16,16V192A16,16,0,0,1,208,208Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="128" cy="132" r="36" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'gift': (
    <>
      <polyline points="32 128 32 224 224 224 224 128" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="16" y="72" width="224" height="56" rx="8" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="128" y1="72" x2="128" y2="224" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M128,72H88a32,32,0,0,1,0-64C112,8,128,72,128,72Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M128,72h40a32,32,0,0,0,0-64C144,8,128,72,128,72Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'star': (
    <polygon points="128 24 158.22 90.42 232 100.08 179.11 151.66 192.44 224 128 190.42 63.56 224 76.89 151.66 24 100.08 97.78 90.42 128 24" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'quotes': (
    <>
      <path d="M108,144H40a8,8,0,0,1-8-8V72a8,8,0,0,1,8-8h68a8,8,0,0,1,8,8v120a48,48,0,0,1-48,48" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M220,144H152a8,8,0,0,1-8-8V72a8,8,0,0,1,8-8h68a8,8,0,0,1,8,8v120a48,48,0,0,1-48,48" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'needle': (
    <path d="M216,32a8,8,0,0,0-8,8,8,8,0,0,1-8,8,40,40,0,0,0-27.31,10.56L43.31,188.69a16,16,0,0,0,22.63,22.63l57.37-57.38L144,184l22.06-22.06A96.32,96.32,0,0,0,192,96a8,8,0,0,1,8-8,24,24,0,0,0,24-24A8,8,0,0,0,216,32Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'sparkle': (
    <>
      <path d="M172,120l-24-8-8-24-8,24-24,8,24,8,8,24,8-24Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M96,56l-16-5.33L74.67,35,69.33,50.67,53.33,56l16,5.33L75,77l5.33-15.67Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M59,152l-10.67-3.56L44.78,138,41.33,148,30.67,152,41.33,155.56,44.78,166,48.33,156Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'chat-text': (
    <>
      <path d="M79.93,211.11a96,96,0,1,0-35-35h0L32.42,213.46a8,8,0,0,0,10.12,10.12l37.39-12.47Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="96" y1="112" x2="160" y2="112" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="96" y1="144" x2="144" y2="144" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'scissors': (
    <>
      <circle cx="68" cy="172" r="40" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="68" cy="84" r="40" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="100.65" y1="155.35" x2="236" y2="20" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="100.65" y1="100.65" x2="236" y2="236" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'play': (
    <path d="M72,39.88V216.12a8,8,0,0,0,12.15,6.69l144.08-88.12a7.82,7.82,0,0,0,0-13.38L84.15,33.19A8,8,0,0,0,72,39.88Z" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
  ),
  'play-circle': (
    <>
      <circle cx="128" cy="128" r="96" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="176 128 112 88 112 168 176 128" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
}

// Filled variants for the few places that need them (currently WhatsApp).
export const ICON_PATHS_FILL: Record<string, React.ReactNode> = {
  // El play de las tarjetas de reels (21/10/2026).
  'play': (
    <path d="M72,39.88V216.12a8,8,0,0,0,12.15,6.69l144.08-88.12a7.82,7.82,0,0,0,0-13.38L84.15,33.19A8,8,0,0,0,72,39.88Z" fill="currentColor" />
  ),
  heart: (
    <path d="M240,98c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,224.66,16,168,16,98A62.07,62.07,0,0,1,78,36c20.65,0,38.73,8.88,50,23.89C139.27,44.88,157.35,36,178,36A62.07,62.07,0,0,1,240,98Z" fill="currentColor" />
  ),
  'whatsapp-logo': WHATSAPP,
  'pinterest-logo': (
    <path d="M240,128.7c-.38,56.49-46.46,102.73-102.94,103.29a104.16,104.16,0,0,1-25.94-3,4,4,0,0,1-2.91-4.86l8.64-34.55A60.57,60.57,0,0,0,144,196c37,0,66.7-33.45,63.81-73.36A72,72,0,1,0,69.24,155,8,8,0,0,0,80,159.29a8.19,8.19,0,0,0,4-10.49,56,56,0,1,1,107.86-24.93C194,154.4,171.73,180,144,180a44.87,44.87,0,0,1-23.14-6.44l14.9-59.62a8,8,0,0,0-15.52-3.88L93.38,217.51a4,4,0,0,1-5.71,2.59A104,104,0,0,1,32,126.88C32.6,70.52,78.67,24.52,135,24A104,104,0,0,1,240,128.7Z" fill="currentColor" />
  ),
  // La estrella llena de las reseñas (19/09/2026): sin esta variante, un 5,0
  // se dibujaba con las cinco estrellas vacías, que a simple vista se lee
  // como "cero estrellas". Mismo polígono que la de contorno, relleno.
  'star': (
    <polygon points="128 24 158.22 90.42 232 100.08 179.11 151.66 192.44 224 128 190.42 63.56 224 76.89 151.66 24 100.08 97.78 90.42 128 24" fill="currentColor" stroke="currentColor" strokeWidth="16" strokeLinejoin="round" />
  ),
}
