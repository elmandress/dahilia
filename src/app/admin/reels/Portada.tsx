'use client'

// Elegir la portada de un video: se mueve la barra hasta el cuadro que gusta, o
// se sube una foto aparte. La portada es lo primero que se ve en la tienda.

import { useEffect, useRef, useState } from 'react'

/** El cuadro que está en pantalla, como JPEG. El lado mayor queda en 1280 px. */
async function cuadro(v: HTMLVideoElement): Promise<File | null> {
  if (!v.videoWidth) return null
  const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas')
  c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k)
  c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height)
  const b = await new Promise<Blob | null>((si) => c.toBlob(si, 'image/jpeg', 0.85))
  return b && new File([b], 'portada.jpg', { type: 'image/jpeg' })
}

export function Portada({ src, onChange, onError }: { src: string; onChange: (f: File) => void; onError: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [largo, setLargo] = useState(0)
  const [seg, setSeg] = useState(0)
  const [foto, setFoto] = useState<string | null>(null)
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto) }, [foto])

  const ir = (s: number) => { setFoto(null); setSeg(s); if (video.current) video.current.currentTime = s }

  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', flex: '0 0 126px', height: 224, borderRadius: 10, overflow: 'hidden', background: '#1F1A1B' }}>
        <video
          ref={video} src={src} muted playsInline preload="auto"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d)) { setLargo(d); ir(Math.min(1, d / 3)) } }}
          onSeeked={async (e) => { const f = await cuadro(e.currentTarget); if (f) onChange(f) }}
          onError={onError}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {foto && <img src={foto} alt="Portada elegida" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
      </div>
      <div style={{ flex: '1 1 170px', display: 'flex', flexDirection: 'column', gap: 12, fontSize: 15, color: '#4A4143' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontWeight: 500, color: '#1F1A1B' }}>Portada</span>
          Mové la barra hasta el momento que más te guste. Es lo primero que se ve.
          <input type="range" min={0} max={Math.max(0.1, largo - 0.1)} step={0.1} value={seg} disabled={!largo} onChange={(e) => ir(Number(e.target.value))} style={{ width: '100%', height: 44 }} />
        </label>
        <label className="admin-btn admin-btn-secondary" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
          O usar una foto
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setFoto(URL.createObjectURL(f)); onChange(f) } }} />
        </label>
      </div>
    </div>
  )
}
