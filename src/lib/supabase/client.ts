import { createBrowserClient } from '@supabase/ssr'
import { fetchBase } from '@/lib/vista-previa'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/lib/env'

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { fetch: fetchBase } })
}
