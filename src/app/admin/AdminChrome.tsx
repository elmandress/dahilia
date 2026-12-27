'use client'

import { Fragment, useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { confirmLeaveWithUnsaved } from '@/lib/use-unsaved-warning'
import Ayudante from './asistente/Ayudante'
import { AyudanteContexto, type EstadoAyudante } from './asistente/contexto'
import './admin.css'

// Ordenado por frecuencia de uso real de la dueña: lo diario arriba
// (encargos, productos, postulaciones), lo de configuración una vez, abajo.
const NAV_ITEMS = [
  {
    href: '/admin',
    label: 'Inicio',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    href: '/admin/encargos',
    label: 'Encargos',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
      </svg>
    ),
  },
  {
    href: '/admin/pedidos',
    label: 'Pedidos',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
    ),
  },
  {
    // 12/10/2026: tablero de producción con la red de tejedoras.
    href: '/admin/produccion',
    label: 'Producción',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125z" />
      </svg>
    ),
  },
  {
    href: '/admin/productos',
    label: 'Productos',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
      </svg>
    ),
  },
  {
    href: '/admin/tejedoras',
    label: 'Tejedoras',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
  },
  {
    href: '/admin/estrategia',
    label: 'Estrategia',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
  },
  {
    href: '/admin/colecciones',
    label: 'Colecciones',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
    ),
  },
  {
    href: '/admin/asistente',
    label: 'Tu ayudante',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 5.25h15v10.5h-8.25L6.75 19.5v-3.75H4.5V5.25zM8.25 9h7.5M8.25 12h4.5" />
      </svg>
    ),
  },
  {
    href: '/admin/descuentos',
    label: 'Descuentos',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
      </svg>
    ),
  },
  {
    href: '/admin/cupones',
    label: 'Cupones',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-12-.75h.008v.008H4.5v-.008zm0-3h.008v.008H4.5v-.008zm0-3h.008v.008H4.5V11.25zm0-3h.008v.008H4.5V8.25zm0-3h.008v.008H4.5V5.25zm16.5 0v13.5A2.25 2.25 0 0118.75 21H5.25A2.25 2.25 0 013 18.75V5.25A2.25 2.25 0 015.25 3h13.5A2.25 2.25 0 0121 5.25z" />
      </svg>
    ),
  },
  {
    href: '/admin/suscriptores',
    label: 'Lista VIP',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
      </svg>
    ),
  },
  {
    href: '/admin/testimonios',
    label: 'Testimonios',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
      </svg>
    ),
  },
  {
    href: '/admin/blog',
    label: 'Blog',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
      </svg>
    ),
  },
  {
    href: '/admin/vidriera',
    label: 'Vidriera',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5v9h15v-9M3 7.5L5.25 3.75h13.5L21 7.5a2.6 2.6 0 01-4.5 1.75A3 3 0 0112 9.25a3 3 0 01-4.5 0A2.6 2.6 0 013 7.5zM8.25 13.5h7.5v6" />
      </svg>
    ),
  },
  {
    href: '/admin/reels',
    label: 'Videos',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.91 11.672a.375.375 0 010 .656l-5.603 3.113a.375.375 0 01-.557-.328V8.887c0-.286.307-.466.557-.327l5.603 3.112z" />
      </svg>
    ),
  },
  {
    href: '/admin/carritos',
    label: 'Carritos',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
      </svg>
    ),
  },
  {
    href: '/admin/categorias',
    label: 'Categorías',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
      </svg>
    ),
  },
  {
    href: '/admin/colores',
    label: 'Colores',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.098 19.902a3.75 3.75 0 005.304 0l6.401-6.402M6.75 21A3.75 3.75 0 013 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 003.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008z" />
      </svg>
    ),
  },
  {
    href: '/admin/lanas',
    label: 'Lanas',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <circle cx="12" cy="12" r="8.25" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M5.5 8.5c3 0 7 1.5 9.5 6M4.5 12.5c3 0 6 1.5 7.5 5M9 4.5c2.5 1.5 5 5 6 10M15 4.5c1.5 2 3 4.5 3.75 8" />
      </svg>
    ),
  },
  {
    href: '/admin/configuracion',
    label: 'Configuración',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
]

// Qué dice el contador al lado del número, si dice algo: en Pedidos son los
// que llevan más de 48 h sin marcar, y un número solo parecería "pedidos nuevos".
const BADGE_SUFFIX: Record<string, string> = { '/admin/pedidos': 'sin respuesta' }

// Un pedido "nuevo" pasa a contar como sin respuesta a las 48 h (CRO-02): el
// seguimiento recomendado en research/decision-anuncios-2026-11.md.
const SIN_RESPUESTA_MS = 48 * 3_600_000

// El menú tenía 15 ítems en una lista plana — más del doble de lo que se
// puede escanear de un vistazo, así que encontrar algo era leer los 15. Se
// agrupan por para-qué-entrás, no por tipo de dato: primero lo que se mira
// todos los días, después el catálogo, después lo de vender más, y al final
// lo que se toca una vez y no se vuelve a mirar. El orden de NAV_ITEMS de
// arriba no se toca — esto solo decide en qué bloque cae cada uno.
//
// 25/12/2026: "el admin está un poco sobrecargado". Lanas y Reels suben junto a
// Productos, y lo que se toca cada tanto (`mas`) queda plegado en su bloque: se
// abre solo si estás en una de esas pantallas o si tiene algo pendiente.
const NAV_GROUPS: Array<{ title: string | null; hrefs: string[]; mas?: string[] }> = [
  { title: null, hrefs: ['/admin', '/admin/asistente'] },
  { title: 'Día a día', hrefs: ['/admin/encargos', '/admin/pedidos', '/admin/produccion', '/admin/tejedoras', '/admin/carritos'] },
  { title: 'Tu tienda', hrefs: ['/admin/productos', '/admin/vidriera', '/admin/lanas', '/admin/reels', '/admin/colecciones'], mas: ['/admin/categorias', '/admin/colores'] },
  { title: 'Vender más', hrefs: ['/admin/estrategia', '/admin/descuentos'], mas: ['/admin/cupones', '/admin/testimonios', '/admin/suscriptores', '/admin/blog'] },
  { title: 'Ajustes', hrefs: ['/admin/configuracion'] },
]
export default function AdminChrome({ children, ayudante: prendido = false }: { children: React.ReactNode; ayudante?: boolean }) {
  // El ayudante contesta y prepara siempre que esté la clave. Guardar y volver atrás aparecen solo
  // si además se corrió database/ayudante-de-anush-2026-12.sql; si no, no se nombran (SIAR, 25/12/2026).
  const [guarda, setGuarda] = useState(false)
  const estado: EstadoAyudante = !prendido ? 'apagado' : guarda ? 'guarda' : 'lee'
  const pathname = usePathname()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  // Pendientes por sección (encargos nuevos, postulaciones nuevas) para los
  // badges del menú. Se carga una vez por sesión; el layout persiste entre rutas.
  // El ayudante cambió algo de esta pantalla: volver a montarla la hace leer de nuevo.
  const [vuelta, setVuelta] = useState(0)
  const [pending, setPending] = useState<Record<string, number>>({})

  // Don't render sidebar on login page
  const isLoginPage = pathname === '/admin/login'

  useEffect(() => {
    if (isLoginPage) return

    const supabase = createClient()
    if (prendido) supabase.from('asistente_cambios').select('id').limit(1).then(({ error }) => setGuarda(!error))
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserEmail(user.email ?? null)
      }
    })

    const loadPending = async () => {
      const [ordersRes, weaversRes, sinRespuestaRes] = await Promise.all([
        supabase.from('custom_orders').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        // La tabla de tejedoras puede no existir todavía — el error se ignora.
        supabase.from('weaver_applications').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        // Pedidos de WhatsApp sin marcar hace más de 48 h. Sin la columna
        // status (embudo-pedidos-2026-09.sql) da error y no se muestra.
        supabase.from('orders').select('id', { count: 'exact', head: true })
          .or('status.is.null,status.eq.nuevo')
          .lt('created_at', new Date(Date.now() - SIN_RESPUESTA_MS).toISOString()),
      ])
      setPending({
        '/admin/encargos': ordersRes.count ?? 0,
        '/admin/tejedoras': weaversRes.error ? 0 : (weaversRes.count ?? 0),
        '/admin/pedidos': sinRespuestaRes.error ? 0 : (sinRespuestaRes.count ?? 0),
      })
    }
    loadPending()
    // /admin/pedidos avisa cuando marca un pedido: sin esto, el contador seguía
    // diciendo "3 sin respuesta" hasta recargar, con los tres ya marcados.
    window.addEventListener('admin:pendientes', loadPending)
    return () => window.removeEventListener('admin:pendientes', loadPending)
  }, [isLoginPage, prendido])

  const handleLogout = async () => {
    if (!confirmLeaveWithUnsaved()) return
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/admin/login')
    router.refresh()
  }

  if (isLoginPage) {
    return <>{children}</>
  }

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin'
    return pathname.startsWith(href)
  }

  return (
    <AyudanteContexto.Provider value={estado}>
    <div className="admin-layout">
      {/* Mobile toggle */}
      <button
        className="admin-mobile-toggle"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={sidebarOpen}
      >
        <svg width="20" height="20" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
        </svg>
      </button>

      {/* Mobile logout — visible on small screens without opening the drawer */}
      <button
        className="admin-mobile-logout"
        onClick={handleLogout}
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
      >
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
        </svg>
      </button>

      {/* Overlay */}
      <div
        className={`admin-sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-brand">
          <h1>Dahila</h1>
          <span>Admin</span>
        </div>

        <nav className="admin-sidebar-nav">
          {(() => {
            const byHref = new Map(NAV_ITEMS.map((i) => [i.href, i]))
            const grouped = new Set(NAV_GROUPS.flatMap((g) => [...g.hrefs, ...(g.mas ?? [])]))
            // Cualquier ítem que se agregue a NAV_ITEMS sin asignarle grupo cae
            // acá en vez de desaparecer del menú en silencio.
            const ungrouped = NAV_ITEMS.filter((i) => !grouped.has(i.href))
            const groups = ungrouped.length > 0
              ? [...NAV_GROUPS, { title: 'Otros', hrefs: ungrouped.map((i) => i.href) }]
              : NAV_GROUPS

            const renderLink = (href: string) => {
              const item = byHref.get(href)
              if (!item || (!prendido && href === '/admin/asistente')) return null
              const badge = pending[item.href] ?? 0
              const suffix = BADGE_SUFFIX[item.href]
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={isActive(item.href) ? 'active' : ''}
                  onClick={(e) => {
                    // La navegación interna no dispara beforeunload: el aviso
                    // de cambios sin guardar lo hace el menú (use-unsaved-warning).
                    if (!confirmLeaveWithUnsaved()) {
                      e.preventDefault()
                      return
                    }
                    setSidebarOpen(false)
                  }}
                >
                  {item.icon}
                  {item.label}
                  {badge > 0 && <span className="admin-nav-badge">{suffix ? `${badge} ${suffix}` : badge}</span>}
                </Link>
              )
            }

            return groups.map((group, gi) => (
              <div key={group.title ?? `g${gi}`} className="admin-nav-group">
                {group.title && <span className="admin-nav-group-title">{group.title}</span>}
                {group.hrefs.map(renderLink)}
                {group.mas && (
                  <details className="admin-nav-mas" key={group.mas.some(isActive) || group.mas.some((h) => pending[h]) ? 'abierto' : 'cerrado'} open={group.mas.some(isActive) || group.mas.some((h) => (pending[h] ?? 0) > 0) || undefined}>
                    <summary>Más</summary>
                    {group.mas.map(renderLink)}
                  </details>
                )}
              </div>
            ))
          })()}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user-info">
            <div className="admin-user-avatar">
              {userEmail ? userEmail[0].toUpperCase() : 'A'}
            </div>
            <span className="admin-user-email">{userEmail || 'Cargando...'}</span>
          </div>
          <button onClick={handleLogout}>Cerrar sesión</button>
        </div>
      </aside>

      {/* Main content */}
      <div className={`admin-content${prendido ? ' con-ayudante' : ''}`}>
        <Fragment key={vuelta}>{children}</Fragment>
        {prendido && <Ayudante ruta={pathname} alActualizar={() => { if (confirmLeaveWithUnsaved()) setVuelta((n) => n + 1) }} />}
      </div>
    </div>
    </AyudanteContexto.Provider>
  )
}
