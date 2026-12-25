// Lo que usa la web nueva y no estaba en Configuración (25/12/2026). Así anda
// con la base tal como está: si la clave no existe, vale lo de acá; si Anush la
// carga en /admin/configuracion (aunque sea vacía), manda la de ella.
//
// Las prendas van por slug, y ":3" es su tercera foto. Una prenda que ya no está
// activa se saltea sola.
export const AJUSTES_BASE: Record<string, string> = {
  // Armada el 25/12/2026 con las tarifas que publican las agencias, dentro de los
  // 200 a 360 que dijo Anush. Se cambia en Configuración → Información.
  envio_departamentos: [
    'Montevideo 210',
    'Canelones, San José, Florida 240',
    'Maldonado, Lavalleja, Colonia, Flores, Durazno, Rocha 280',
    'Soriano, Treinta y Tres, Río Negro 320',
    'Paysandú, Tacuarembó, Cerro Largo, Salto, Rivera, Artigas 360',
  ].join('\n'),
  envio_nota: 'Por DAC, a todo el país.',
  // La prenda de la foto fija de la portada, y las que pasan después.
  portada_prenda: 'top-flower',
  portada_fotos: 'spring-cardigan:1,top-margarita:3,sweater-cherry:1,chaleco:1',
  destacadas: 'granny-s-cardigan,top-julieta,bolso-margot-cherry,set-lurex,sweater-net,cinturon-nudo-noche,cardigan-amour,pulseras-terra',
  secciones_fotos: 'ya=top-roma:1,cardigans=cardigan-3-4:2,tops=chaleco-grannys:3,accesorios=bolso-margot-butter:1,sets=beach-set:1,sweaters=sweater-senda:1',
  // Autoras de los testimonios que van en el inicio (tabla testimonials).
  opiniones: 'Natalia,Jimena,Cristiany',
}

export const conBase = (settings: Record<string, string>): Record<string, string> => ({ ...AJUSTES_BASE, ...settings })
