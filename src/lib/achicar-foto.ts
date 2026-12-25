/** Una foto chica en JPEG para que la mire la IA. Al redibujarla se pierden la ubicación y los demás datos que guarda el teléfono. */
export async function achicarFoto(f: File, lado = 768, calidad = 0.78): Promise<{ url: string; datos: string }> {
  const im = await createImageBitmap(f), k = Math.min(1, lado / Math.max(im.width, im.height)), c = document.createElement('canvas')
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
  const url = c.toDataURL('image/jpeg', calidad)
  return { url, datos: url.slice(url.indexOf(',') + 1) }
}

/** La última foto que mandó en el chat, para que «Seguir en el formulario» la lleve al encargo. Vive en la memoria de la página. */
export const fotoDelChat: { archivo: File | null } = { archivo: null }
