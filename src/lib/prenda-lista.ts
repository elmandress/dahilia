// La ficha que armó el ayudante, camino a Productos > Nuevo producto. Vive en memoria: se usa una vez.
export type PrendaLista = { nombre: string; categoria: string; descripcion: string; material: string; talles: string[]; horas: string; gasto: string; plazo: [number, number] | null; precio: string; foto?: File }
let lista: PrendaLista | null = null
export const EVENTO_PRENDA = 'admin:prenda-lista'
export function dejarLista(p: PrendaLista) { lista = p; window.dispatchEvent(new Event(EVENTO_PRENDA)) }
export function tomarLista() { const p = lista; lista = null; return p }
