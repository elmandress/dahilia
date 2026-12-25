import { notFound } from 'next/navigation'
import { ayudantePrendido } from '@/lib/asistente/modelos'

export const dynamic = 'force-dynamic'

// El ayudante lo dibuja AdminChrome, para que la charla siga de una pantalla a
// otra. Acá solo está la dirección. El interruptor está en lib/asistente/modelos.ts.
export default function Page() {
  if (!ayudantePrendido()) notFound()
  return null
}
