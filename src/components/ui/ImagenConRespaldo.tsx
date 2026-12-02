'use client'

import { useState } from 'react'
import Image, { type ImageProps } from '@/components/ui/Foto'
import { fotoRespaldo } from '@/lib/fotos-respaldo'


/**
 * `next/image` que no deja un hueco roto si la foto no carga.
 *
 * Por qué existe: las fotos viven en Supabase Storage y el 20/09/2026 el
 * proyecto quedó restringido por cuota (402). El inicio mostró 13 de 15 fotos
 * rotas, con el texto alternativo suelto sobre el fondo. Ahora, si la foto
 * remota falla, entra la copia local de esa prenda (public/fotos-respaldo) y,
 * si no hay copia, el marcador de la marca. Todo del lado del navegador: sin
 * consultar nada y sin cambiar nada cuando el servicio está sano.
 */
export function ImagenConRespaldo({ slug, src, alt, respaldo: respaldoFijo, ...rest }: ImageProps & {
  slug?: string | null
  /** Ruta local a usar si falla, cuando la foto no es de una prenda (el hero). */
  respaldo?: string
}) {
  // Se guarda QUÉ foto falló, no la foto a mostrar: si `src` cambia (otro
  // color de lana, otra prenda en la misma tarjeta) se muestra la nueva. Con
  // useState(src) el componente se quedaba con la primera para siempre.
  const [fallida, setFallida] = useState<ImageProps['src'] | null>(null)
  const respaldo = respaldoFijo ?? fotoRespaldo(slug) ?? '/placeholder-foto-temporal.svg'
  const actual = fallida !== null && fallida === src ? respaldo : src
  return (
    <Image
      {...rest}
      alt={alt}
      src={actual}
      onError={() => {
        // Sin copia local: el marcador neutro. No el de 'sin foto', que es para
        // las prendas que de verdad no tienen ninguna cargada. Si el respaldo
        // también falla, no se vuelve a intentar (evita el bucle).
        if (actual !== respaldo) setFallida(src)
      }}
    />
  )
}
