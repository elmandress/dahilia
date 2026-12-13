// Lo que comparten page.tsx (servidor) y CatalogoLanas (cliente). Va en un
// módulo aparte, sin 'use client': un valor importado desde un archivo
// 'use client' llega al servidor como referencia, no como función.

export const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** "Muy grueso" → "muy-grueso": el valor de ?grosor= en la URL. */
export const slugGrosor = (label: string) => normalizar(label).replace(/\s+/g, '-')

/** "Para invierno" → "invierno": el valor de ?temporada= en la URL. */
export const slugTemporada = (t: string) => normalizar(t).replace(/^para\s+/, '')
