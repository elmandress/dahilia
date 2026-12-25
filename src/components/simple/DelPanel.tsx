// Los dos bloques del inicio que Anush prende desde Configuración: el banner y
// "Esta semana en el taller". Apagados no ocupan lugar.
import { ImagenConRespaldo } from '@/components/ui/ImagenConRespaldo'
import { Button } from '@/components/ui/Primitives'

type Textos = Partial<Record<string, string>>

export function DelPanel({ s }: { s: Textos }) {
  const v = (k: string) => s[k]?.trim() ?? ''
  const banner = v('home_banner_enabled') === 'true' && v('home_banner_title'), nota = v('atelier_note_enabled') === 'true' && v('atelier_note_text')
  return <>
    {banner && (
      <section className="sim-ancho sim-aviso" aria-labelledby="sim-aviso-t">
        {v('home_banner_image_url') && <div className="sim-aviso-foto"><ImagenConRespaldo src={v('home_banner_image_url')} alt="" fill quality={82} sizes="(max-width: 720px) 100vw, 600px" style={{ objectFit: 'cover' }} /></div>}
        <div className="sim-aviso-texto">
          <h2 id="sim-aviso-t">{banner}</h2>
          {v('home_banner_body') && <p>{v('home_banner_body')}</p>}
          {v('home_banner_cta_label') && <Button variant="primary" href={v('home_banner_cta_link') || '/tienda'}>{v('home_banner_cta_label')}</Button>}
        </div>
      </section>
    )}
    {nota && (
      <section className="sim-ancho sim-aviso" aria-labelledby="sim-nota-t">
        <div className="sim-aviso-texto">
          <h2 id="sim-nota-t">Esta semana en el taller</h2>
          <p>{nota}</p>
          {v('atelier_note_cta_label') && v('atelier_note_cta_link') && <Button variant="secondary" href={v('atelier_note_cta_link')}>{v('atelier_note_cta_label')}</Button>}
        </div>
      </section>
    )}
  </>
}
