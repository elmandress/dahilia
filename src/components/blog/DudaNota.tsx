// Al final de la nota: preguntar ahí mismo, con el mismo renglón de las prendas. Con el
// asistente apagado, PreguntaIA no se ve y queda solo WhatsApp.
import { LinkMedido } from '@/components/LinkMedido'
import { PreguntaIA } from '@/components/PreguntaIA'

export function DudaNota({ whatsapp, nota }: { whatsapp: string; nota: string }) {
  return (
    <div className="nota-duda">
      <PreguntaIA duda="¿Te quedó una duda?" desde={`nota:${nota}`} />
      {whatsapp && <p className="nota-duda-wa"><LinkMedido href={whatsapp} target="_blank" rel="noopener noreferrer" evento="whatsapp_click" props={{ source: 'nota', nota }}>Escribime por WhatsApp</LinkMedido></p>}
    </div>
  )
}
