'use client'

import { useEffect } from 'react'

/**
 * Con el teclado del celular abierto, lo fijo abajo queda tapado. Mientras
 * `prendido`, deja en <html> cuánto se ve de verdad (--vv-alto, --vv-arriba) y
 * marca data-teclado para que los chats se achiquen a ese espacio.
 */
export function usePantallaVisible(prendido: boolean) {
  useEffect(() => {
    const v = window.visualViewport, r = document.documentElement
    if (!prendido || !v) return
    const medir = () => {
      if (v.scale > 1.05) return // está agrandando la página con los dedos, no hay teclado
      r.style.setProperty('--vv-alto', `${Math.round(v.height)}px`)
      r.style.setProperty('--vv-arriba', `${Math.round(v.offsetTop)}px`)
      const campo = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement
      r.toggleAttribute('data-teclado', window.innerWidth < 900 && campo && (window.innerHeight - v.height > 120 || v.height < 440))
    }
    medir()
    v.addEventListener('resize', medir); v.addEventListener('scroll', medir)
    document.addEventListener('focusin', medir); document.addEventListener('focusout', medir)
    return () => {
      v.removeEventListener('resize', medir); v.removeEventListener('scroll', medir)
      document.removeEventListener('focusin', medir); document.removeEventListener('focusout', medir)
      r.style.removeProperty('--vv-alto'); r.style.removeProperty('--vv-arriba'); r.removeAttribute('data-teclado')
    }
  }, [prendido])
}
