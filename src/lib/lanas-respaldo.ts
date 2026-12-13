// Respaldo de lanas: el JSON que genera scripts/lanas-json.mjs a partir del
// import de las tiendas pilares. Se carga solo si la base no tiene la tabla
// (SQL sin correr) o no responde; separado para que lib/lanas.ts no arrastre
// el JSON en cada import (y las pruebas unitarias, que no cargan JSON).
import datos from '@/content/lanas-pilares.json'

export const LANAS_RESPALDO = datos as unknown as Record<string, unknown>[]
