import { NextResponse } from 'next/server'
import { getCatalog } from '@/lib/catalog'
import { tiendaPara } from '@/lib/asistente/tienda'
import { presentar } from '@/lib/asistente/presentar.mjs'

// GET /api/asistente/prenda/<prenda>: lo que el chat cuenta de esa prenda al abrirse.
// Queda guardado igual que las páginas y se rehace cuando Anush guarda algo en el panel
// (etiqueta `catalog`). No llama a la IA.
export const dynamic = 'force-static'
export const revalidate = 3600
export const generateStaticParams = () => []

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const catalogo = await getCatalog()
  // Con la base caída los plazos pueden ser viejos: mejor el saludo de siempre.
  const r = catalogo.source === 'snapshot' ? null : presentar(tiendaPara(catalogo), (await params).slug)
  return NextResponse.json(r ?? {}, { status: 200 })
}
