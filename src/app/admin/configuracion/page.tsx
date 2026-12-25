'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { mediaPath, prepareImageForUpload, STORAGE_CACHE_SECONDS } from '@/lib/media'
import { notifySiteWideChange } from '@/lib/seo-notify'
import { useUnsavedWarning } from '@/lib/use-unsaved-warning'
import { parseDropDateUY, dropDateInputs, dropWhenText } from '@/lib/drop-date'
import { parseMoneyUYU, parseCount } from '@/lib/parse-money'
import { waBase, WHATSAPP_DEFAULT } from '@/lib/whatsapp'
import { cambiosPendientes, conflictos } from '@/lib/settings-diff'
import { formatPrice } from '@/lib/types'
import { SITE_URL } from '@/lib/env'
import { MONTO_ILEGIBLE } from '@/components/admin/MoneyInput'
import EnsenarAsistente from '@/components/admin/EnsenarAsistente'
import { guardarPares, leerPares } from '@/lib/asistente/ensenar.mjs'

// All keys the CMS surfaces. The DB may contain extras (e.g. legacy)
// — we preserve them on save by passing through whatever loaded.
const SECTIONS = [
  {
    title: 'Portada',
    description: 'Lo primero que ve quien entra al sitio. Para el banner conviene una foto horizontal (apaisada) y bien iluminada. Si no entra justa, podés arrastrarla para reencuadrarla.',
    fields: [
      { key: 'hero_subtitle', label: 'Texto chico de arriba', type: 'text' },
      { key: 'hero_title',    label: 'Título principal',     type: 'text' },
      { key: 'hero_image_url', label: 'Foto de portada',     type: 'hero' },
      { key: 'portada_prenda', label: 'Qué prenda se ve en la foto: el final de su link (por ejemplo top-flower). Si no la tenés en la tienda, poné un guion', type: 'text', placeholder: 'top-flower' },
    ],
  },
  {
    title: 'Barra de promoción',
    description: 'La franja superior del sitio. Usala para anuncios cortos: "Envío gratis esta semana", "Nueva colección", etc. Podés ponerle un link y cambiarle los colores.',
    fields: [
      { key: 'promo_bar_enabled', label: '¿Mostrar la barra?', type: 'toggle' },
      { key: 'promo_bar_text',    label: 'Texto', type: 'text', placeholder: 'Hecho a mano en Uruguay · Envío a todo el país · A medida' },
      { key: 'promo_bar_link',    label: 'Link (opcional)', type: 'text', placeholder: '/ofertas' },
      { key: 'promo_bar_bg',      label: 'Color de fondo', type: 'color' },
      { key: 'promo_bar_fg',      label: 'Color del texto', type: 'color' },
    ],
  },
  {
    title: 'Banner del inicio',
    description: 'Una sección con foto, texto y botón que aparece en la página principal. Prendela cuando quieras destacar algo (una colección, una promo, un anuncio). Si la apagás, no se muestra.',
    fields: [
      { key: 'home_banner_enabled',   label: '¿Mostrar el banner?', type: 'toggle' },
      { key: 'home_banner_eyebrow',   label: 'Texto chico de arriba (opcional)', type: 'text', placeholder: 'Nueva colección' },
      { key: 'home_banner_title',     label: 'Título', type: 'text', placeholder: 'Invierno 2026' },
      { key: 'home_banner_body',      label: 'Texto', type: 'textarea' },
      { key: 'home_banner_cta_label', label: 'Texto del botón', type: 'text', placeholder: 'Ver la colección' },
      { key: 'home_banner_cta_link',  label: 'Link del botón', type: 'ruta', placeholder: '/tienda' },
      { key: 'home_banner_image_url', label: 'Foto', type: 'image' },
    ],
  },
  {
    title: 'Próximo drop',
    description: 'El bloque del inicio que anuncia el drop: nombre del drop, cuenta regresiva y captura para la lista VIP ("lo ves 24 horas antes"). Prendelo unas 3 semanas antes de cada lanzamiento (el paso a paso vive en Estrategia → Drops). Cuando la fecha pasa, el bloque cambia solo a "Ya está online" con un botón a la colección.',
    fields: [
      { key: 'drop_enabled', label: '¿Mostrar el bloque del próximo drop?', type: 'toggle' },
      { key: 'drop_name', label: 'Nombre del drop', type: 'text', placeholder: "Verano '26" },
      { key: 'drop_date', label: 'Fecha y hora del lanzamiento (hora de Montevideo)', type: 'datetime' },
      { key: 'drop_teaser', label: 'Texto de expectativa', type: 'textarea', placeholder: 'Bikinis, salidas de playa y tops nuevos — pocas unidades de cada uno, tejidas una por una.' },
      { key: 'drop_image_url', label: 'Foto del adelanto (opcional)', type: 'image' },
      { key: 'drop_collection_slug', label: 'Colección del drop: el final de su link (opcional)', type: 'text', placeholder: 'verano-26' },
    ],
  },
  {
    title: 'Navidad',
    description: 'Fechas límite para que un pedido llegue antes de Navidad: se muestran en el inicio y en cada ficha, y desaparecen solas pasada la fecha. Sin fechas no se muestra nada. Una prenda a medida cuyo plazo ya no entra antes del 24/12 no muestra el aviso aunque la fecha siga vigente.',
    fields: [
      { key: 'navidad_enabled', label: '¿Mostrar las fechas de Navidad?', type: 'toggle' },
      { key: 'navidad_encargo_hasta', label: 'Último día para encargar a medida (año-mes-día)', type: 'text', placeholder: '2026-12-01' },
      { key: 'navidad_stock_hasta', label: 'Último día para pedir piezas ya tejidas (año-mes-día)', type: 'text', placeholder: '2026-12-18' },
    ],
  },
  {
    title: 'Asistente de la tienda',
    description: 'El ovillo que contesta en la tienda. Es una inteligencia artificial: recomienda prendas y lanas, busca parecidos con una foto y arma encargos. No cobra ni confirma nada, y lo que no sabe te lo pasa por WhatsApp. Si lo apagás, desaparece de la tienda.',
    fields: [
      { key: 'asistente_enabled', label: '¿Mostrar el asistente en la tienda?', type: 'toggle' },
      { key: 'asistente_saber', label: 'Enseñale a contestar', type: 'ensenar' },
    ],
  },
  {
    title: 'Tarjeta de regalo',
    description: 'La página dahila.uy/regalo: quien regala elige monto y mensaje y te escribe por WhatsApp. Cuando cobrás, creá en Cupones un cupón de monto fijo con ese valor y mandale el código. Los montos sugeridos salen de los precios reales de la tienda.',
    fields: [
      { key: 'regalo_enabled', label: '¿Ofrecer tarjetas de regalo? (página, link del pie y franja de Navidad)', type: 'toggle' },
    ],
  },
  {
    title: 'Sobre nosotros',
    description: 'La sección del inicio (foto y texto) y la página "Sobre nosotros". Todo es editable.',
    fields: [
      { key: 'about_eyebrow', label: 'Texto chico de arriba',           type: 'text' },
      { key: 'about_title',   label: 'Título',               type: 'text' },
      { key: 'about_title_em', label: 'Título, 2ª línea en cursiva (solo en el inicio)', type: 'text' },
      { key: 'about_body',    label: 'Texto principal',      type: 'textarea' },
      { key: 'about_body_2',  label: 'Texto adicional (opcional, solo página)', type: 'textarea' },
      { key: 'about_quote',   label: 'Frase destacada (opcional, solo página)', type: 'textarea' },
      { key: 'about_image_url', label: 'Foto',               type: 'image' },
      { key: 'about_cta',     label: 'Texto del botón (en el inicio)', type: 'text' },
    ],
  },
  {
    title: 'Sobre nosotros: valores',
    description: 'Los 3 bloques de valores en la página "Sobre nosotros".',
    fields: [
      { key: 'about_value_1_title', label: 'Valor 1: título', type: 'text' },
      { key: 'about_value_1_body',  label: 'Valor 1: texto',  type: 'textarea' },
      { key: 'about_value_2_title', label: 'Valor 2: título', type: 'text' },
      { key: 'about_value_2_body',  label: 'Valor 2: texto',  type: 'textarea' },
      { key: 'about_value_3_title', label: 'Valor 3: título', type: 'text' },
      { key: 'about_value_3_body',  label: 'Valor 3: texto',  type: 'textarea' },
    ],
  },
  {
    title: 'La artesana',
    description: 'Aparece en cada ficha de producto: foto pequeña, nombre y una descripción breve de quién hace las prendas. Si el texto está vacío, la sección no se muestra.',
    fields: [
      { key: 'maker_name',      label: 'Nombre',      type: 'text',     placeholder: 'Anush' },
      { key: 'maker_bio',       label: 'Descripción', type: 'textarea', placeholder: 'Tejo a crochet desde 2015, siempre a mano y con materiales naturales.' },
      { key: 'maker_photo_url', label: 'Foto (redonda, 40×40)',  type: 'image' },
    ],
  },
  {
    title: 'Sobre nosotros: fotos',
    description: 'Las 3 fotos en formato retrato (3:4) que aparecen al pie de la página "Sobre nosotros".',
    fields: [
      { key: 'atelier_photo_1', label: 'Foto 1', type: 'image' },
      { key: 'atelier_photo_2', label: 'Foto 2', type: 'image' },
      { key: 'atelier_photo_3', label: 'Foto 3', type: 'image' },
    ],
  },
  {
    title: 'Esta semana en el taller',
    description: 'Un bloque en el inicio donde Anush puede contar qué está tejiendo. Humaniza la marca sin necesitar Instagram. Si está apagado o el texto vacío, no se muestra.',
    fields: [
      { key: 'atelier_note_enabled',   label: '¿Mostrar esta sección?', type: 'toggle' },
      { key: 'atelier_note_text',      label: 'Texto (en voz de Anush, estilo conversacional)', type: 'textarea', placeholder: 'Esta semana estoy terminando dos cardigans de lana merino para pedidos de julio. Si querés uno igual, escribime.' },
      { key: 'atelier_note_cta_label', label: 'Texto del botón (opcional)', type: 'text', placeholder: 'Pedir a medida' },
      { key: 'atelier_note_cta_link',  label: 'Link del botón (opcional)', type: 'text', placeholder: '/encargo' },
    ],
  },
  {
    title: 'Pasos para encargar, en la ficha',
    description: 'Tres pasos que aparecen en prendas "solo a medida" para explicar cómo funciona encargar. Si está apagado, no se muestra.',
    fields: [
      { key: 'pdp_process_enabled', label: '¿Mostrar el proceso en fichas a medida?', type: 'toggle' },
      { key: 'pdp_process_step_1_label', label: 'Paso 1: título', type: 'text', placeholder: 'Armás tu idea' },
      { key: 'pdp_process_step_1_body',  label: 'Paso 1: texto',  type: 'textarea', placeholder: 'Prenda, lana, colores y talle, con tu foto si tenés.' },
      { key: 'pdp_process_step_2_label', label: 'Paso 2: título', type: 'text', placeholder: 'Te paso precio y plazo' },
      { key: 'pdp_process_step_2_body',  label: 'Paso 2: texto',  type: 'textarea', placeholder: 'Te confirmo todo por WhatsApp antes de empezar.' },
      { key: 'pdp_process_step_3_label', label: 'Paso 3: título', type: 'text', placeholder: 'Te lo tejo' },
      { key: 'pdp_process_step_3_body',  label: 'Paso 3: texto',  type: 'textarea', placeholder: 'Trabajo en tu prenda y te aviso cuando está lista para enviar.' },
    ],
  },
  {
    title: 'Preguntas frecuentes',
    description: 'Las 5 preguntas que aparecen al final del inicio.',
    fields: [
      { key: 'faq_1_q', label: 'Pregunta 1', type: 'text' },
      { key: 'faq_1_a', label: 'Respuesta 1', type: 'textarea' },
      { key: 'faq_2_q', label: 'Pregunta 2', type: 'text' },
      { key: 'faq_2_a', label: 'Respuesta 2', type: 'textarea' },
      { key: 'faq_3_q', label: 'Pregunta 3', type: 'text' },
      { key: 'faq_3_a', label: 'Respuesta 3', type: 'textarea' },
      { key: 'faq_4_q', label: 'Pregunta 4', type: 'text' },
      { key: 'faq_4_a', label: 'Respuesta 4', type: 'textarea' },
      { key: 'faq_5_q', label: 'Pregunta 5', type: 'text' },
      { key: 'faq_5_a', label: 'Respuesta 5', type: 'textarea' },
    ],
  },
  {
    title: 'Contacto',
    description: 'Cómo te encuentran los clientes. WhatsApp, Instagram y ubicación se ven al pie de la web y en Contacto. Los perfiles de abajo no se muestran: le dicen a Google y a las IAs cuáles son tus cuentas oficiales, y el link de reseñas activa dahila.uy/resena.',
    fields: [
      { key: 'contact_whatsapp',     label: 'WhatsApp (visible)',         type: 'text', placeholder: '+598 99 850 073' },
      { key: 'contact_whatsapp_url', label: 'Link de WhatsApp (https://wa.me/598…)', type: 'whatsapp', placeholder: 'https://wa.me/59899850073' },
      { key: 'contact_instagram',    label: 'Instagram (visible)',        type: 'text', placeholder: '@dahila.crochet' },
      { key: 'contact_instagram_url', label: 'Instagram link',            type: 'text', placeholder: 'https://www.instagram.com/dahila.crochet/' },
      { key: 'contact_location',     label: 'Ubicación',                  type: 'text' },
      { key: 'google_business_url',  label: 'Perfil de Google (link de Maps)', type: 'text', placeholder: 'https://maps.app.goo.gl/...' },
      { key: 'google_review_url',    label: 'Link para dejar reseña en Google (lo usa dahila.uy/resena)', type: 'text', placeholder: 'https://g.page/r/.../review' },
      { key: 'youtube_url',          label: 'YouTube (link del canal)',   type: 'text', placeholder: 'https://www.youtube.com/@...' },
      { key: 'tiktok_url',           label: 'TikTok (link)',              type: 'text', placeholder: 'https://www.tiktok.com/@...' },
      { key: 'facebook_url',         label: 'Facebook (link)',            type: 'text', placeholder: 'https://www.facebook.com/...' },
      { key: 'pinterest_url',        label: 'Pinterest (link)',           type: 'text', placeholder: 'https://www.pinterest.com/...' },
      { key: 'brand_short_intro',    label: 'Frase corta de marca (al pie de la web)', type: 'textarea' },
    ],
  },
  {
    title: 'Botón de WhatsApp flotante',
    description: 'Un círculo verde fijo en la esquina de todas las páginas. Al tocarlo, abre WhatsApp con un mensaje genérico. Ideal para capturar consultas espontáneas. Usá el número que configuraste en Contacto.',
    fields: [
      { key: 'whatsapp_float_enabled', label: '¿Mostrar el botón flotante?', type: 'toggle' },
    ],
  },
  {
    title: 'Lista de espera',
    description: 'Cuando tenés pedidos en cola, contalo acá: se muestra en cada producto (en lugar de la fecha estimada) y en el carrito, antes de que la clienta abra WhatsApp. Saber la espera ANTES de pedir genera confianza; descubrirla en el chat la rompe. Actualizalo cuando cambie la cola; si lo apagás o borrás el texto, vuelve la fecha estimada normal de cada producto.',
    fields: [
      { key: 'queue_note_enabled', label: '¿Mostrar el aviso de lista de espera?', type: 'toggle' },
      { key: 'queue_note_text', label: 'Texto del aviso', type: 'text', placeholder: 'Por demanda, los pedidos nuevos entran a producción en agosto' },
    ],
  },
  {
    title: 'Cupos de encargos semanales',
    description: 'Mostrá en la página de encargo cuántos lugares quedan. Actualización manual: subí "Tomados" cada vez que confirmás un pedido. Al empezar la semana, reseteá ambos desde acá. Si está apagado o el total es 0, no se muestra nada.',
    fields: [
      { key: 'encargos_cupos_enabled', label: '¿Mostrar cupos disponibles?', type: 'toggle' },
      { key: 'encargos_cupos_total',   label: 'Total de lugares por semana', type: 'count', placeholder: '4' },
      { key: 'encargos_cupos_taken',   label: 'Lugares ya tomados esta semana', type: 'count', placeholder: '0' },
      { key: 'encargos_cupos_label',   label: 'Texto personalizado (opcional)', type: 'text', placeholder: 'Quedan 2 lugares para esta semana' },
    ],
  },
  {
    title: 'Envíos, pagos y cuidados',
    description: 'Se muestra en la página "Información" (link al pie de la web) y donde corresponda.',
    fields: [
      { key: 'size_guide_note',  label: 'Nota de la tabla de talles', type: 'textarea' },
      { key: 'envio_departamentos', label: 'Envío por departamento (uno por renglón, por ejemplo: Canelones 240). Si no lo tocás, valen los precios que se ven en la página Información. Con esto cargado, los dos montos de abajo no se usan.', type: 'textarea', placeholder: 'Montevideo 210\nCanelones, San José, Florida 240\nMaldonado, Lavalleja, Colonia, Flores, Durazno, Rocha 280\nSoriano, Treinta y Tres, Río Negro 320\nPaysandú, Tacuarembó, Cerro Largo, Salto, Rivera, Artigas 360' },
      { key: 'envio_montevideo', label: 'Envío a Montevideo (monto en $, vacío = a coordinar)', type: 'money', placeholder: '200' },
      { key: 'envio_interior', label: 'Envío al interior (monto en $, vacío = a coordinar)', type: 'money', placeholder: '300' },
      { key: 'envio_retiro', label: 'Retiro (dónde se puede retirar, vacío = no hay)', type: 'text', placeholder: 'Pocitos, coordinando por WhatsApp' },
      { key: 'shipping_estimate', label: 'Envío, línea corta (se usa solo si no cargaste ningún monto arriba)', type: 'text', placeholder: 'Envío a todo Uruguay, el costo lo coordinamos por WhatsApp' },
      { key: 'free_shipping_threshold', label: 'Envío gratis desde (monto en $, vacío = apagado)', type: 'money', placeholder: '1600' },
      { key: 'pdp_trust_1', label: 'Garantía 1 (en cada producto)', type: 'text', placeholder: 'Envío a todo Uruguay' },
      { key: 'pdp_trust_2', label: 'Garantía 2 (en cada producto)', type: 'text', placeholder: 'Hecho a mano' },
      { key: 'pdp_trust_3', label: 'Garantía 3 (en cada producto)', type: 'text', placeholder: 'Coordinás por WhatsApp' },
      { key: 'info_shipping',    label: 'Envíos',          type: 'textarea' },
      { key: 'info_care',        label: 'Cuidados de las prendas', type: 'textarea' },
      { key: 'info_custom',      label: 'Cómo encargar a medida', type: 'textarea' },
      { key: 'info_payment',     label: 'Formas de pago', type: 'textarea' },
    ],
  },
  {
    title: 'Tarjeta QR de gracias',
    description: 'La página que se abre al escanear el QR de la tarjetita que va en cada paquete (dahila.uy/gracias; no hay otro link que lleve ahí). Muestra una nota tuya firmada, el regalo para la próxima compra (se aplica solo en el carrito), cómo cuidar la prenda, cómo dejar una reseña o mandar una foto, y la lista privada. El código tiene que existir como cupón real en /admin/cupones con el mismo texto exacto.',
    fields: [
      { key: 'qr_thanks_enabled', label: '¿Mostrar el descuento? (apagalo si se te acabaron las tarjetas o el cupón)', type: 'toggle' },
      { key: 'qr_thanks_eyebrow', label: 'Texto chico de arriba', type: 'text', placeholder: 'Solo para vos' },
      { key: 'qr_thanks_title',   label: 'Título', type: 'text', placeholder: 'Gracias por elegir algo hecho a mano' },
      { key: 'qr_thanks_body',    label: 'Nota firmada (va con tu nombre y tu foto de "La artesana")', type: 'textarea', placeholder: 'Tu prenda se tejió a mano, punto por punto, en Montevideo. Ojalá la uses mucho y te acompañe años.' },
      { key: 'qr_discount_code',    label: 'Código del cupón (tiene que existir igual en /admin/cupones)', type: 'text', placeholder: 'GRACIAS15' },
      { key: 'qr_discount_percent', label: 'Porcentaje a mostrar', type: 'text', placeholder: '15' },
    ],
  },
] as const

type FieldType = 'text' | 'textarea' | 'image' | 'hero' | 'toggle' | 'color' | 'datetime' | 'money' | 'count' | 'whatsapp' | 'ruta' | 'ensenar'

// Tipo y etiqueta de cada clave, para validar al guardar y para nombrar la
// clave si otra pantalla la cambió mientras tanto.
/** Las secciones, por lo que Anush viene a hacer. El número es su lugar en SECTIONS (y su link: #config-sec-N). */
const GRUPOS: [string, number[]][] = [
  ['El inicio de la web', [0, 1, 2, 3, 4, 11, 13]],
  ['Vos y la marca', [7, 8, 9, 10]],
  ['Encargos y envíos', [16, 17, 18, 12]],
  ['Cómo te escriben', [14, 15, 5]],
  ['Regalos y gracias', [6, 19]],
]

const FIELD_TYPE: Record<string, FieldType> = Object.fromEntries(
  SECTIONS.flatMap((s) => s.fields.map((f) => [f.key, f.type as FieldType])),
)
const FIELD_LABEL: Record<string, string> = {
  ...Object.fromEntries(SECTIONS.flatMap((s) => s.fields.map((f) => [f.key, f.label]))),
  hero_image_position: 'Encuadre de la foto del hero',
}

/**
 * "https://dahila.uy/colecciones/sunset-26" → "/colecciones/sunset-26". El
 * botón del hero solo sigue rutas del sitio: un link completo copiado de la
 * barra del navegador lo mandaba a /tienda sin avisar (QA-15).
 */
function rutaDelSitio(raw: string): string {
  const v = raw.trim()
  if (!/^https?:\/\//i.test(v)) return v
  try {
    const url = new URL(v)
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    const propio = new URL(SITE_URL).hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'dahila.uy' || host === propio) return `${url.pathname}${url.search}${url.hash}`
  } catch {
    // No es una URL: queda como está y el aviso de abajo lo explica.
  }
  return v
}

/**
 * Lo que se guarda de cada campo: los números y links se leen con las mismas
 * reglas que el sitio y se guardan ya limpios ("$ 1.600" → "1600",
 * "wa.me/598…" → "https://wa.me/598…"). Si no se entienden, no se guarda nada
 * (QA-14 y QA-15): antes "$ 1.600" apagaba el envío gratis y "2 de 4" cerraba
 * los encargos, sin aviso.
 */
function valorParaGuardar(key: string, raw: string): { value: string } | { error: string } {
  const label = FIELD_LABEL[key] ?? key
  const v = raw.trim()
  switch (FIELD_TYPE[key]) {
    case 'money': {
      if (!v) return { value: '' }
      const n = parseMoneyUYU(v)
      return n == null ? { error: `En «${label}» no se entiende el monto: escribilo en pesos, sin centavos (ej. 1600 o 1.600).` } : { value: String(n) }
    }
    case 'count': {
      if (!v) return { value: '' }
      const n = parseCount(v)
      return n == null ? { error: `En «${label}» va solo el número, sin texto (ej. 4).` } : { value: String(n) }
    }
    case 'whatsapp': {
      if (!v) return { value: '' }
      // Siempre como wa.me (COR-03): un api.whatsapp.com/send?phone=… se
      // guardaba tal cual y las páginas que le pegan "?text=" lo rompían.
      const link = waBase(v)
      return link ? { value: link } : { error: `«${label}» no es un link de WhatsApp. Escribilo así: ${WHATSAPP_DEFAULT}` }
    }
    case 'ruta':
      return { value: rutaDelSitio(raw) }
    case 'ensenar':
      // Sin renglones vacíos; sin ninguno, queda vacío y el asistente contesta como siempre.
      return { value: guardarPares(raw) }
    default:
      return { value: raw }
  }
}

/** "Se lee: UYU 1.600" / "Se lee: 4 lugares" debajo de un campo numérico. */
function NumberField({ id, kind, value, placeholder, onChange }: {
  id: string
  kind: 'money' | 'count'
  value: string
  placeholder?: string
  onChange: (v: string) => void
}) {
  const typed = value.trim() !== ''
  const n = !typed ? null : kind === 'money' ? parseMoneyUYU(value) : parseCount(value)
  const bad = typed && n == null
  const reading = !typed || n == null
    ? null
    : kind === 'money' ? `Se lee: ${formatPrice(n)}` : `Se lee: ${n} ${n === 1 ? 'lugar' : 'lugares'}`
  return (
    <>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={bad || undefined}
        aria-describedby={typed ? `${id}-lectura` : undefined}
        style={bad ? { borderColor: '#c62828' } : undefined}
      />
      {typed && (
        <span id={`${id}-lectura`} className={bad ? 'field-error' : 'field-hint'}>
          {bad
            ? kind === 'money' ? `${MONTO_ILEGIBLE}. Así no se guarda.` : 'Escribí solo el número, sin texto (ej. 4). Así no se guarda.'
            : reading}
        </span>
      )}
    </>
  )
}

/** Link de WhatsApp con vista previa y "Probar link" (QA-15). */
function WhatsAppField({ id, value, placeholder, onChange }: {
  id: string
  value: string
  placeholder?: string
  onChange: (v: string) => void
}) {
  const typed = value.trim() !== ''
  const link = typed ? waBase(value) : null
  const bad = typed && !link
  return (
    <>
      <input
        id={id}
        type="text"
        inputMode="url"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={bad || undefined}
        aria-describedby={`${id}-lectura`}
        style={bad ? { borderColor: '#c62828' } : undefined}
      />
      <span id={`${id}-lectura`} className={bad ? 'field-error' : 'field-hint'}>
        {bad
          ? `Ese link no es de WhatsApp y el checkout dejaría de andar, así que no se guarda. Escribilo como ${WHATSAPP_DEFAULT}`
          : link
            ? `Se guarda: ${link}`
            : `Vacío: los botones usan ${WHATSAPP_DEFAULT}.`}
      </span>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="admin-btn admin-btn-secondary admin-btn-sm"
          style={{ alignSelf: 'flex-start' }}
        >
          Probar link ↗
        </a>
      )}
    </>
  )
}

/** Ruta del botón del hero: muestra la ruta que se guarda y avisa si lleva a /tienda. */
function RutaField({ id, value, placeholder, onChange }: {
  id: string
  value: string
  placeholder?: string
  onChange: (v: string) => void
}) {
  const ruta = rutaDelSitio(value)
  const typed = ruta !== ''
  // La misma regla que la home (HomeClient, heroHref): una ruta del sitio.
  const ok = ruta.startsWith('/') && !ruta.startsWith('//')
  return (
    <>
      <input
        id={id}
        type="text"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={typed ? `${id}-lectura` : undefined}
      />
      {typed && (!ok || ruta !== value.trim()) && (
        <span id={`${id}-lectura`} className={ok ? 'field-hint' : 'field-error'}>
          {ok
            ? `Se guarda: ${ruta}`
            : 'Así el botón lleva a /tienda: tiene que ser una página de dahila.uy, como /colecciones/sunset-26.'}
        </span>
      )}
    </>
  )
}

/**
 * Fecha + hora del drop, siempre en hora de Montevideo (27/10/2026). Antes era
 * texto libre: "2026/10/28 " no lo entendía el servidor y, al agregarle la
 * hora, la cuenta regresiva del inicio marcaba cualquier cosa. Guarda
 * "2026-10-28 18:00", el formato que leen el inicio, /vip y el aviso a la lista.
 *
 * Se guarda recién con día Y hora (QA-13): antes, borrar la hora guardaba
 * "00:00", que adelantaba el lanzamiento y podía disparar el aviso a la lista
 * en el acto. Mientras falte uno de los dos queda lo anterior.
 */
function DropDateField({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  // Derivado del valor guardado (los ajustes llegan después del primer
  // render). Lo que se eligió a medias (día sin hora o al revés) vive aparte.
  const parsed = dropDateInputs(value)
  const [draft, setDraft] = useState<{ date: string; time: string } | null>(null)
  const date = draft ? draft.date : (parsed?.date ?? '')
  const time = draft ? draft.time : (parsed?.time ?? '')
  const set = (d: string, t: string) => {
    if (d && t) {
      setDraft(null)
      onChange(`${d} ${t}`)
    } else if (!d && !t) {
      setDraft(null)
      onChange('')
    } else {
      setDraft({ date: d, time: t })
    }
  }
  const launch = parseDropDateUY(value)
  const unreadable = value.trim() !== '' && !launch
  const missing = draft ? (draft.date ? 'la hora' : 'el día') : null
  return (
    <div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input id={id} type="date" value={date} onChange={(e) => set(e.target.value, time)}
          aria-label="Día del lanzamiento" style={{ flex: '1 1 160px', minWidth: 0 }} />
        <input type="time" value={time} step={300} onChange={(e) => set(date, e.target.value)}
          aria-label="Hora del lanzamiento, en hora de Montevideo" style={{ flex: '0 1 130px', minWidth: 0 }} />
        {(value || draft) && (
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => set('', '')}>
            Borrar fecha
          </button>
        )}
      </div>
      <p role={missing ? 'alert' : undefined} style={{ margin: '6px 0 0', fontSize: '0.8rem', lineHeight: 1.5, color: unreadable || missing ? '#7a1e2f' : '#8C8285' }}>
        {missing
          ? `Elegí también ${missing}.${launch ? ` Mientras tanto sigue guardado ${dropWhenText(launch)}.` : ''}`
          : unreadable
            ? `La fecha guardada ("${value}") no se entiende: elegila de nuevo arriba.`
            : launch
              ? `Sale ${dropWhenText(launch)}, hora de Montevideo. El aviso a la lista VIP sale 24 h antes: ${dropWhenText(new Date(launch.getTime() - 86_400_000))}.`
              : 'Elegí el día y la hora. Es siempre hora de Montevideo, aunque abras el admin desde otro país.'}
      </p>
    </div>
  )
}

// Shared upload helper used by both the simple image field and the hero banner.
// Nombre de archivo descriptivo (ver lib/media.ts) — solo subidas nuevas.
async function uploadToMedia(file: File, hint: string): Promise<string> {
  const supabase = createClient()
  // Comprimida antes de subir + caché de 1 año (ver lib/media.ts, control de egress).
  const prepared = await prepareImageForUpload(file)
  const path = mediaPath('site', hint || 'sitio', `f.${prepared.ext}`)
  const { error: upErr } = await supabase.storage
    .from('media')
    .upload(path, prepared.blob, { cacheControl: STORAGE_CACHE_SECONDS, contentType: prepared.contentType, upsert: false })
  if (upErr) throw upErr
  const { data: pub } = supabase.storage.from('media').getPublicUrl(path)
  return pub.publicUrl
}

/**
 * Hero banner editor — upload a (horizontal) photo, then drag it inside a
 * preview that matches the live hero's aspect ratio to set the focal point,
 * exactly like the LinkedIn / YouTube banner croppers. The position is stored
 * as "x% y%" in `hero_image_position`.
 */
/**
 * Descripción de una sección de Configuración.
 *
 * Esta pantalla llegó a tener ~460 palabras de texto explicativo visibles a la
 * vez (17 secciones, varias con un párrafo entero): para encontrar un campo
 * había que leer explicaciones. Acá se muestra solo la primera frase — que
 * dice QUÉ es y dónde se ve — y el resto (el porqué, los detalles de cuándo
 * usarlo) queda plegado a un clic. No se borra nada: la información sigue ahí
 * para quien la necesite, pero deja de competir con lo que se vino a hacer.
 *
 * <details> nativo a propósito: accesible por teclado y sin estado propio.
 */
function SectionDescription({ text }: { text: string }) {
  const style = { margin: '4px 0 0', fontSize: 12, color: '#8C8285', lineHeight: 1.5 } as const
  // Primera frase = hasta el primer punto seguido de espacio. Si no hay corte
  // natural, o lo que sobra es muy poco, se muestra entero sin plegar.
  // [\s\S] en vez de `.` con la bandera /s: el proyecto compila a ES2017 y esa
  // bandera exige ES2018. Mismo resultado, sin tocar el target del build.
  const split = text.match(/^([\s\S]+?\.)\s+(\S[\s\S]*)$/)
  if (!split || split[1].length > 170 || split[2].length < 40) {
    return <p style={style}>{text}</p>
  }
  return (
    <details className="admin-config-desc">
      <summary style={style}>
        {split[1]} <span className="admin-config-desc-more">Ver detalle</span>
      </summary>
      <p style={{ ...style, marginTop: 6 }}>{split[2]}</p>
    </details>
  )
}

function HeroBannerEditor({
  url,
  position,
  onUrl,
  onPosition,
}: {
  url: string
  position: string
  onUrl: (v: string) => void
  onPosition: (v: string) => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  const [px, py] = (() => {
    const m = position.match(/(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/)
    return m ? [Number(m[1]), Number(m[2])] : [50, 30]
  })()

  const setFromPointer = (clientX: number, clientY: number) => {
    const el = frameRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100))
    const y = Math.max(0, Math.min(100, ((clientY - r.top) / r.height) * 100))
    onPosition(`${Math.round(x)}% ${Math.round(y)}%`)
  }

  const handleFile = async (file: File) => {
    setError(null)
    setUploading(true)
    try {
      onUrl(await uploadToMedia(file, 'portada-hero'))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al subir')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Live-ratio preview. 16/7 ≈ the desktop hero band. Drag to reposition. */}
      <div
        ref={frameRef}
        onPointerDown={(e) => { if (url) { setDragging(true); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setFromPointer(e.clientX, e.clientY) } }}
        onPointerMove={(e) => { if (dragging) setFromPointer(e.clientX, e.clientY) }}
        onPointerUp={() => setDragging(false)}
        style={{
          position: 'relative', width: '100%', maxWidth: 520, aspectRatio: '16 / 7',
          borderRadius: 10, overflow: 'hidden', background: '#FAF1DF',
          border: '1px solid rgba(31,26,27,0.12)',
          cursor: url ? (dragging ? 'grabbing' : 'grab') : 'default',
          touchAction: 'none', userSelect: 'none',
        }}
      >
        {url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt=""
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${px}% ${py}%`, pointerEvents: 'none' }}
            />
            {/* Focal-point marker + readability scrim like the real hero */}
            <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(255,255,255,0.5), rgba(255,255,255,0) 55%)', pointerEvents: 'none' }} />
            <div aria-hidden style={{
              position: 'absolute', left: `${px}%`, top: `${py}%`, transform: 'translate(-50%, -50%)',
              width: 26, height: 26, borderRadius: 999, border: '2px solid #fff',
              boxShadow: '0 0 0 2px rgba(31,26,27,0.4)', pointerEvents: 'none',
            }} />
          </>
        ) : (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8C8285', fontSize: 13 }}>
            Subí una foto horizontal para la portada
          </div>
        )}
      </div>

      {url && (
        <p style={{ margin: 0, fontSize: 12, color: '#8C8285' }}>
          Arrastrá sobre la imagen para elegir qué parte se ve. Posición actual: {px}% {py}%.
        </p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }}
        />
        <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className="admin-btn admin-btn-secondary admin-btn-sm">
          {uploading ? 'Subiendo...' : url ? 'Cambiar foto' : 'Subir foto'}
        </button>
        {url && (
          <>
            <button type="button" onClick={() => onPosition('50% 30%')} className="admin-btn admin-btn-secondary admin-btn-sm">
              Centrar
            </button>
            <button type="button" onClick={() => { onUrl(''); onPosition('50% 30%') }} className="admin-btn admin-btn-secondary admin-btn-sm">
              Quitar
            </button>
          </>
        )}
        <input
          type="text"
          value={url}
          onChange={(e) => onUrl(e.target.value)}
          placeholder="o pegá una URL"
          style={{ flex: '1 1 200px', minWidth: 0 }}
        />
      </div>
      {error && <div role="alert" style={{ color: '#7a1e2f', fontSize: 12 }}>{error}</div>}
    </div>
  )
}

function ImageUploader({ value, onChange, hint }: { value: string; onChange: (url: string) => void; hint?: string }) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File) => {
    setError(null)
    setUploading(true)
    try {
      onChange(await uploadToMedia(file, hint || 'sitio'))
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al subir'
      setError(msg)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {value && (
        <div style={{
          position: 'relative', width: '100%', maxWidth: 320, aspectRatio: '4/5',
          borderRadius: 8, overflow: 'hidden', background: '#FAF1DF',
        }}>
          {/* SVG/external URLs work via plain <img> here — admin preview only */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
            e.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className="admin-btn admin-btn-secondary admin-btn-sm"
        >
          {uploading ? 'Subiendo...' : value ? 'Cambiar foto' : 'Subir foto'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="admin-btn admin-btn-secondary admin-btn-sm"
          >
            Quitar
          </button>
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="o pegá una URL"
          style={{ flex: '1 1 200px', minWidth: 0 }}
        />
      </div>
      {error && (
        <div role="alert" style={{ color: '#7a1e2f', fontSize: 12 }}>{error}</div>
      )}
    </div>
  )
}

export default function ConfiguracionAdminPage() {
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Lo último guardado (o cargado), para saber qué cambió. Va en estado y no
  // en un ref porque se lee durante el render (`isDirty` decide si se muestra
  // el aviso y si "Guardar" está habilitado): leer un ref en render es justo
  // lo que las reglas de hooks prohíben, y además no re-renderizaría al
  // guardar. Se compara clave por clave, no el JSON entero: así el orden de
  // las claves no deja la pantalla "con cambios" para siempre.
  const [saved, setSaved] = useState<Record<string, string>>({})
  const isDirty = !loading && cambiosPendientes(saved, settings).length > 0
  useUnsavedWarning(isDirty)

  const loadSettings = useCallback(async () => {
    setError(null)
    try {
      const supabase = createClient()
      const { data, error: err } = await supabase.from('site_settings').select('*')
      if (err) throw err

      const loaded: Record<string, string> = {}
      ;(data ?? []).forEach((item) => {
        if (item?.key) loaded[item.key as string] = String(item.value ?? '')
      })
      setSettings(loaded)
      setSaved(loaded)
    } catch (e) {
      console.error('Error cargando configuración', e)
      setError('No se pudo cargar la configuración. Recargá la página; si sigue, avisale a SIAR.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSettings()
  }, [loadSettings])

  // Un link a una sección (#config-sec-3) o a un campo (#campo-hero_title) la abre y baja hasta ahí.
  useEffect(() => {
    if (loading) return
    const ir = () => {
      const e = document.getElementById(window.location.hash.slice(1)), caja = e?.closest('details.config-sec') as HTMLDetailsElement | null | undefined
      if (!e || !caja) return
      caja.open = true
      e.scrollIntoView?.({ block: 'start' })
    }
    ir()
    window.addEventListener('hashchange', ir)
    return () => window.removeEventListener('hashchange', ir)
  }, [loading])

  const update = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    // Solo las claves que cambiaron desde que se abrió la pantalla. Antes se
    // reescribían TODAS con el valor de ese momento: una pestaña abierta de
    // ayer pisaba lo guardado después desde otras pantallas o por el reloj
    // (lista_email_enviado volvía atrás → el aviso del drop podía salir de
    // nuevo a toda la lista; la prenda fijada en la bio, los reels y las
    // portadas del blog se revertían). Auditoría 04/11/2026.
    const before = saved
    const keys = cambiosPendientes(before, settings)
    // Sin cambios no se escribe nada ni se purga el caché de todo el sitio,
    // que obliga a volver a armar cada página contra Supabase (QA-09).
    if (keys.length === 0) return

    const values: Record<string, string> = {}
    for (const key of keys) {
      const r = valorParaGuardar(key, settings[key] ?? '')
      if ('error' in r) {
        setSuccess(false)
        setError(`No se guardó nada. ${r.error}`)
        return
      }
      values[key] = r.value
    }

    // Con el aviso automático prendido, una fecha nueva cerca del lanzamiento
    // arma otro envío a la lista entera (QA-13): que sea una decisión.
    if ('drop_date' in values && settings.lista_envio_auto === 'true') {
      const nueva = parseDropDateUY(values.drop_date)
      const falta = nueva ? nueva.getTime() - Date.now() : NaN
      if (falta >= 0 && falta <= 48 * 3_600_000
        && !confirm('Cambiar la fecha puede volver a mandar el aviso a toda la lista. ¿Seguís?')) return
    }

    setSaving(true)
    setSuccess(false)
    setError(null)

    try {
      const supabase = createClient()
      // Justo antes de escribir se releen esas claves y se comparan por VALOR
      // con lo que se cargó (QA-09, QA-ARQ-1): si otra pantalla (otra pestaña,
      // Estrategia, el reloj del drop) las cambió, se pregunta en vez de pisar.
      const { data: freshRows, error: readErr } = await supabase.from('site_settings').select('key,value').in('key', keys)
      if (readErr) throw readErr
      const fresh: Record<string, string> = {}
      for (const r of (freshRows ?? []) as Array<{ key: string; value: string | null }>) fresh[r.key] = String(r.value ?? '')
      // Si la otra pantalla dejó justo lo mismo que se va a guardar, no hay nada que preguntar.
      const stepped = conflictos(before, fresh, keys).filter((k) => fresh[k] !== values[k])
      if (stepped.length > 0) {
        const show = (v: string, k = '') => (FIELD_TYPE[k] === 'ensenar' ? `${leerPares(v).length} respuestas` : v.length > 80 ? `${v.slice(0, 80)}…` : v || '(vacío)')
        const lines = stepped.map((k) => fresh[k] === undefined
          ? `Otra pantalla borró «${FIELD_LABEL[k] ?? k}».`
          : `Otra pantalla cambió «${FIELD_LABEL[k] ?? k}» a «${show(fresh[k], k)}».`)
        if (!confirm(`${lines.join('\n')}\n\n¿Guardamos ${stepped.length === 1 ? 'el tuyo' : 'los tuyos'} igual?`)) {
          // Queda lo de la otra pantalla en esos campos; lo demás sigue sin
          // guardar, para que se pueda guardar sin recargar y sin perderlo.
          const theirs = Object.fromEntries(stepped.map((k) => [k, fresh[k] ?? '']))
          setSaved((prev) => ({ ...prev, ...theirs }))
          setSettings((prev) => ({ ...prev, ...theirs }))
          setError(`No se guardó nada. ${stepped.length === 1 ? 'Ese campo quedó' : 'Esos campos quedaron'} como ${stepped.length === 1 ? 'lo dejó' : 'los dejó'} la otra pantalla; lo demás sigue sin guardar.`)
          return
        }
      }

      const now = new Date().toISOString()
      const { error: err } = await supabase
        .from('site_settings')
        .upsert(keys.map((key) => ({ key, value: values[key], updated_at: now })), { onConflict: 'key' })

      if (err) throw err
      // Header, footer, banner de promo, contacto — se leen en el layout
      // raíz que ahora comparten TODAS las páginas cacheadas. Sin esto, lo
      // que acabás de guardar tarda hasta 1h en verse en el sitio.
      notifySiteWideChange()
      // Nuevo punto de referencia: lo que quedó en la base. En pantalla se ve
      // el valor ya limpio ("1600", el link con https), salvo que se haya
      // vuelto a tocar mientras se guardaba.
      setSaved((prev) => ({ ...prev, ...values }))
      setSettings((prev) => {
        const next = { ...prev }
        for (const key of keys) if (prev[key] === settings[key]) next[key] = values[key]
        return next
      })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (e) {
      console.error('Error guardando configuración', e)
      const msg = e instanceof Error ? e.message : 'No se pudieron guardar los cambios.'
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-spinner"></div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 880 }}>
      <div className="admin-page-header">
        <div>
          <h2>Configuración del sitio</h2>
          <p>Los textos, las fotos y los datos de la web. Tocá lo que quieras cambiar y guardá.</p>
        </div>
      </div>

      {success && (
        <div style={{
          background: '#e8f5e9', color: '#2e7d32', padding: '12px 14px',
          borderRadius: 8, marginBottom: 18, fontSize: 13,
          display: 'flex', alignItems: 'center', gap: 8, position: 'sticky', top: 14, zIndex: 5,
        }}>
          <span aria-hidden>✓</span> Guardado.
        </div>
      )}

      {error && (
        <div role="alert" style={{
          background: 'rgba(182,49,74,0.06)',
          border: '1px solid rgba(182,49,74,0.24)',
          color: '#7a1e2f',
          padding: '12px 14px',
          borderRadius: 8,
          marginBottom: 18,
          fontSize: 13,
        }}>
          {error}
        </div>
      )}

      <form id="config-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        {GRUPOS.map(([grupo, cuales]) => (
          <div key={grupo} className="config-grupo">
          <h3>{grupo}</h3>
          {cuales.map((sectionIndex) => { const section = SECTIONS[sectionIndex], prende = section.fields.find((f) => f.type === 'toggle'); return (
          <details key={section.title} id={`config-sec-${sectionIndex}`} className="config-sec">
            <summary><b>{section.title}</b>{prende && settings[prende.key] === 'false' && <span>Apagado</span>}</summary>
            <SectionDescription text={section.description} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {section.fields.map((field) => {
                const value = settings[field.key] ?? ''
                const fieldType: FieldType = field.type
                return (
                  <div key={field.key} id={`campo-${field.key}`} className="admin-field" style={{ scrollMarginTop: 16 }}>
                    <label htmlFor={field.key} style={{ display: 'block', marginBottom: 6 }}>
                      {field.label}
                    </label>
                    {fieldType === 'text' && (
                      <input
                        id={field.key}
                        type="text"
                        value={value}
                        placeholder={'placeholder' in field ? field.placeholder : ''}
                        onChange={(e) => update(field.key, e.target.value)}
                      />
                    )}
                    {fieldType === 'textarea' && (
                      <textarea
                        id={field.key}
                        value={value}
                        rows={3}
                        onChange={(e) => update(field.key, e.target.value)}
                      />
                    )}
                    {fieldType === 'toggle' && (
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14 }}>
                        <input
                          id={field.key}
                          type="checkbox"
                          checked={value !== 'false'}
                          onChange={(e) => update(field.key, e.target.checked ? 'true' : 'false')}
                          style={{ width: 18, height: 18 }}
                        />
                        {value !== 'false' ? 'Sí, mostrar' : 'No mostrar'}
                      </label>
                    )}
                    {fieldType === 'color' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input
                          type="color"
                          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#1F1A1B'}
                          onChange={(e) => update(field.key, e.target.value)}
                          style={{ width: 44, height: 36, padding: 0, border: '1px solid rgba(31,26,27,0.18)', borderRadius: 6, cursor: 'pointer' }}
                          aria-label={field.label}
                        />
                        <input
                          id={field.key}
                          type="text"
                          value={value}
                          placeholder="#1F1A1B"
                          onChange={(e) => update(field.key, e.target.value)}
                          style={{ flex: '1 1 140px', minWidth: 0 }}
                        />
                      </div>
                    )}
                    {fieldType === 'datetime' && (
                      <DropDateField id={field.key} value={value} onChange={(v) => update(field.key, v)} />
                    )}
                    {(fieldType === 'money' || fieldType === 'count') && (
                      <NumberField
                        id={field.key}
                        kind={fieldType}
                        value={value}
                        placeholder={'placeholder' in field ? field.placeholder : ''}
                        onChange={(v) => update(field.key, v)}
                      />
                    )}
                    {fieldType === 'whatsapp' && (
                      <WhatsAppField
                        id={field.key}
                        value={value}
                        placeholder={'placeholder' in field ? field.placeholder : ''}
                        onChange={(v) => update(field.key, v)}
                      />
                    )}
                    {fieldType === 'ruta' && (
                      <RutaField
                        id={field.key}
                        value={value}
                        placeholder={'placeholder' in field ? field.placeholder : ''}
                        onChange={(v) => update(field.key, v)}
                      />
                    )}
                    {fieldType === 'ensenar' && (
                      <EnsenarAsistente id={field.key} value={value} onChange={(v) => update(field.key, v)} />
                    )}
                    {fieldType === 'image' && (
                      <ImageUploader value={value} onChange={(v) => update(field.key, v)} hint={field.key.replace(/_(image_)?url$/, '')} />
                    )}
                    {fieldType === 'hero' && (
                      <HeroBannerEditor
                        url={value}
                        position={settings.hero_image_position ?? '50% 30%'}
                        onUrl={(v) => update(field.key, v)}
                        onPosition={(v) => update('hero_image_position', v)}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </details>
          ) })}
          </div>
        ))}

        <div
          className="config-desktop-save"
          style={{
            position: 'sticky',
            bottom: 0,
            background: '#fff',
            padding: '14px 0',
            borderTop: '1px solid rgba(31,26,27,0.10)',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {/* Señal visible de que falta guardar. El diálogo del navegador
              (useUnsavedWarning) es la red de último momento; esto es lo que
              evita llegar hasta ahí. */}
          {isDirty && !saving && (
            <span style={{ marginRight: 'auto', fontSize: '0.85rem', color: '#8F3B53' }}>
              Tenés cambios sin guardar
            </span>
          )}
          {/* Sin cambios no hay nada que guardar: el botón no escribe ni
              purga el caché del sitio entero (QA-09). */}
          <button
            type="submit"
            className="admin-btn admin-btn-primary"
            disabled={saving || !isDirty}
            style={{ minWidth: 200 }}
          >
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>

      {/* Formulario largo (15 secciones) — en el teléfono, guardar desde la
          punta de abajo del scroll normal quedaba lejos de mano. Mismo botón
          "Guardar", solo que fijo abajo también en mobile. */}
      <div className="admin-mobile-save-bar">
        <button
          type="submit"
          form="config-form"
          className="admin-btn admin-btn-primary"
          disabled={saving || !isDirty}
          style={{ flex: 1 }}
        >
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </div>
  )
}
