import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/public'
import { WHATSAPP_DEFAULT } from '@/lib/whatsapp'
import ArrepentimientoClient from './ArrepentimientoClient'
import { OG_BASE } from '@/lib/og'

export const revalidate = 3600

// 27/12/2026. El link del pie y el título llevan estas palabras exactas: son las
// que nombra la Ley 20.531 (art. 108), que rige desde el 1/1/2027. No cambiarlas
// por "Devoluciones".
export const metadata: Metadata = {
  title: 'Botón de arrepentimiento',
  description: 'Tenés 10 días corridos para arrepentirte de una compra en Dahila. Avisale a Anush desde acá.',
  alternates: { canonical: '/arrepentimiento' },
  openGraph: {
    ...OG_BASE,
    title: 'Botón de arrepentimiento',
    description: 'Tenés 10 días corridos para arrepentirte de una compra en Dahila.',
    url: '/arrepentimiento',
  },
}

export default async function ArrepentimientoPage() {
  const supabase = await createClient()
  const { data } = await supabase.from('site_settings').select('value').eq('key', 'contact_whatsapp_url').maybeSingle()
  return <ArrepentimientoClient whatsappUrl={(data?.value as string | undefined) || WHATSAPP_DEFAULT} />
}
