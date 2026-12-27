import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/public'
import { getCatalog } from '@/lib/catalog'
import TejedorasClient from './TejedorasClient'
import { OG_BASE } from '@/lib/og'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Tejedoras en Uruguay: tejé con Dahila desde tu casa',
  description:
    'Buscamos tejedoras a crochet, dos agujas o telar en Uruguay. Tejés en tu casa y a tu ritmo, con la lana incluida y pago por pieza aprobada. Anotate en un minuto.',
  alternates: { canonical: '/tejedoras' },
  openGraph: {
    ...OG_BASE,
    title: 'Tejé con Dahila desde tu casa',
    description:
      'Buscamos tejedoras en Uruguay: a tu ritmo, con la lana incluida y pago por pieza aprobada.',
    url: '/tejedoras',
  },
}

export default async function TejedorasPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'contact_whatsapp_url')
    .maybeSingle()

  const waUrl = (data?.value as string | undefined) || 'https://wa.me/59899850073'
  // Si la base no responde, la postulación no se puede guardar: se pide por
  // WhatsApp en vez de perder lo que la persona escriba.
  const { source } = await getCatalog()
  return <TejedorasClient whatsappUrl={waUrl} porWhatsApp={source === 'snapshot'} />
}
