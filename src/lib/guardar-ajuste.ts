// Guardar una clave de site_settings desde el panel sin pisar lo que cambió otra
// pantalla: se relee justo antes y, si no es lo que se cargó, no se escribe (QA-09).
import type { createClient } from '@/lib/supabase/client'

/** `valor` null borra la clave: vuelve lo que trae la web. Devuelve el error para mostrar, o ''. */
export async function guardarAjuste(supabase: ReturnType<typeof createClient>, clave: string, valor: string | null, cargado: string | null): Promise<string> {
  const { data, error } = await supabase.from('site_settings').select('value').eq('key', clave).maybeSingle()
  if (error) return 'No se guardó: no se pudo leer la base. Probá de nuevo.'
  if (((data as { value: string } | null)?.value ?? null) !== cargado) return 'Otra pantalla cambió esto recién: recargá la página antes de guardar.'
  const { error: err } = valor === null
    ? await supabase.from('site_settings').delete().eq('key', clave)
    : await supabase.from('site_settings').upsert({ key: clave, value: valor, updated_at: new Date().toISOString() }, { onConflict: 'key' })
  return err ? 'No se guardó. Fijate la conexión y probá de nuevo.' : ''
}
