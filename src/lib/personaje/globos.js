// Qué dice el ovillo en cada página de Dahila. No inventa nada: las prendas, las fotos y las lanas se las pasa la tienda.
// Sin precios: esos los pone la página. elegir y fibraDe vienen de lanas/lanas.mjs (en el servidor) o ya resueltos.
const DE = { algodon: "Es algodón: fresco y no pica", mercerizado: "Es algodón con brillo suave: fresco y no pica", reciclado: "Es algodón reciclado: firme y no pica", viscosa: "Es viscosa: fresca, con mucha caída", algodon_viscosa: "Es algodón con viscosa: fresco y con caída", algodon_acrilico: "Es algodón con acrílico: liviano y no pica", acrilico: "Es acrílico: liviano, no pica y se lava fácil", mitad_lana: "Es lana con acrílico: abriga, y a algunas pieles les puede picar", lana: "Es lana: es lo que más abriga, y a algunas pieles les puede picar", merino: "Es merino: abriga y en general no pica", felpa: "Es chenille: suavecito y abrigado", trapillo: "Es trapillo: firme, aguanta peso" };
const foto = (l) => l.filter((y) => y.foto).slice(0, 3).map((y) => ({ t: y.nombre, pie: y.pie, foto: y.foto, href: y.href, al: y.al }));

/** pagina: "inicio" | "prenda" | "medida". Devuelve lo que recibe pj.globo(), o null si no hay nada útil para mostrar. */
export function globoDe({ pagina, enStock = [], prenda, lanas = [], porUso }) {
  if (pagina === "inicio") return enStock.length ? { id: "inicio", texto: enStock.length > 1 ? "Estas ya están tejidas, no hay que esperar:" : "Esta ya está tejida, no hay que esperar:", cosas: foto(enStock) } : null;
  if (pagina === "prenda") { const de = DE[prenda?.fibra]; return de && lanas.length ? { id: "prenda", texto: `${de}. A medida también puede ir en:`, cosas: foto(lanas) } : null }
  if (pagina === "medida") {
    if (lanas.length && prenda) return { id: "medida", texto: `Para ${prenda.nombre} yo miraría estas lanas:`, cosas: foto(lanas) };
    return porUso ? { id: "medida", texto: "¿No sabés qué lana elegir? Decime cómo la querés:", cosas: [["Que abrigue", "abrigo"], ["Que no pique", "nopica"], ["Para el calor", "calor"]].map(([t, k]) => ({ t, al: () => ({ id: "medida", texto: { abrigo: "Para el frío, estas:", nopica: "Abrigan y no pican:", calor: "Frescas, para el verano:" }[k], cosas: foto(porUso[k] || []) }) })) } : null;
  }
  return null;
}
/** Las tres listas de "a medida": elegir(uso, { filtro: segura }), con el mismo elegir() del asistente. segura deja afuera las que tienen algo sin confirmar. */
export const segura = (o) => !o.anush;
export const USOS_GLOBO = { abrigo: { uso: "abrigo", frio: true }, nopica: { uso: "abrigo", frio: true, pica: true }, calor: { uso: "top", fresco: true } };
