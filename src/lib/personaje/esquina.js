/* eslint-disable */
// La esquina: pone el personaje en la página, chico y sin molestar. Usa motor.js y un modelo.
import { Cuerpo, dibujante } from "./motor.js";

// Con estos temas no hay chistes ni saltos: problemas, reclamos, plata que se debe, el cuerpo de la clienta, salud.
const SERIO = /\b(rot[oa]s?\b|se (me )?rompi|rompieron|rasg|fallad|falla\b|manch|desti[nñ]|reclam|queja|devoluc|devolver|devuelv|reembols|estaf|enga[nñ]|denunci|no (me )?lleg|sigue sin|todavia no|hace (dias|semanas|un mes)|equivoc|mal hech|cortaron mal|me cobraron|cobraron de mas|debit|deuda|alerg|embaraz|enferm|cancer|fallec|murio|muerte|duelo|velorio|gord|flac|kilos\b|\d+ ?kg\b|mi peso\b|panza|busto|cadera|mi cuerpo|no se que talle|que talle soy|me queda(ra|ria)?\b)/i;
export const esSerio = (t) => SERIO.test(String(t).normalize("NFD").replace(/[\u0300-\u0302\u0304-\u036f]/g, "").normalize("NFC"));
// De la respuesta del asistente al gesto. r: { tipo, productos } ; dijo: lo último que escribió la persona.
export const gesto = (r, dijo = "") => ["no_lo_se", "pasar", "persona"].includes(r?.tipo) ? (esSerio(dijo) ? "serio" : "nosabe") : esSerio(dijo) ? "serio" : r?.productos?.length ? "contento" : "escucha";

const CSS = `.pj[hidden]{display:none}.pj{position:fixed;right:max(6px,env(safe-area-inset-right));bottom:calc(env(safe-area-inset-bottom,0px) - 4px);width:var(--l,148px);height:var(--l,148px);z-index:60;pointer-events:none;transition:transform .5s cubic-bezier(.3,1.3,.5,1);font:500 14px/1.35 inherit}
.pj canvas,.pj .pj-i{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.pj .pj-i{background-repeat:no-repeat;background-size:100% 100%;transition:opacity .25s}
.pj button{position:absolute;pointer-events:auto;border:0;background:none;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.pj-b{left:22%;top:34%;width:56%;height:56%;border-radius:50%}.pj-b:focus-visible,.pj-x:focus-visible,.pj-h:focus-visible{outline:3px solid var(--pj,#8f3b53);outline-offset:2px}
.pj-x{right:-2px;top:16%;width:44px;height:44px;opacity:0;transition:opacity .2s}.pj-x span{display:block;width:24px;height:24px;margin:10px;border-radius:50%;background:#fff;color:#3a2a2e;box-shadow:0 1px 5px rgba(40,10,20,.28);font:400 17px/23px system-ui;text-align:center}.pj:hover .pj-x,.pj.cerca .pj-x,.pj-x:focus-visible{opacity:1}
.pj-f{position:absolute;right:77%;bottom:44%;width:max-content;max-width:min(210px,calc(100vw - 130px));padding:10px 13px;border-radius:16px 16px 4px 16px;background:#fff;color:#2a1a1f;box-shadow:0 4px 18px rgba(60,15,30,.18);opacity:0;transform:translateY(6px) scale(.96);transform-origin:100% 100%;transition:opacity .2s,transform .25s;visibility:hidden}.pj-f.si{opacity:1;transform:none;visibility:visible}
.pj-h{right:-8px;bottom:18px;width:48px;height:48px;display:none}.pj-h svg{display:block;width:100%;height:100%}
.pj.ido{width:44px;height:80px}.pj.ido .pj-b,.pj.ido .pj-x,.pj.ido canvas,.pj.ido .pj-i,.pj.ido .pj-f{display:none}.pj.ido .pj-h{display:block}
.pj.comun .pj-b{left:auto;right:10px;top:auto;bottom:10px;width:auto;height:auto;min-height:48px;padding:0 18px;border-radius:24px;background:var(--pj,#8f3b53);color:#fff;font:600 15px/1 inherit}
.pj.izq{right:auto;left:max(6px,env(safe-area-inset-left))}.pj.izq canvas,.pj.izq .pj-i,.pj.izq .pj-h svg{transform:scaleX(-1)}.pj.izq .pj-b{left:auto;right:22%}.pj.izq .pj-x{right:auto;left:-2px}.pj.izq .pj-f{right:auto;left:77%;border-radius:16px 16px 16px 4px;transform-origin:0 100%}.pj.izq .pj-h{right:auto;left:-8px}
.pj button.pj-e{left:auto;top:auto;right:calc(var(--l,148px)*.74);bottom:calc(var(--l,148px)*.2);display:flex;align-items:center;gap:6px;height:44px;padding:0;white-space:nowrap;transition:opacity .2s,transform .25s cubic-bezier(.3,1.3,.5,1);font:600 15px/1 inherit;font-family:inherit}.pj-e span{display:flex;align-items:center;gap:6px;height:34px;padding:0 13px 0 11px;border-radius:17px 17px 5px 17px;background:var(--pj,#8f3b53);color:#fff;box-shadow:0 2px 10px rgba(60,15,30,.28)}.pj-e svg{width:17px;height:17px;flex:none}
.pj button.pj-e[hidden]{display:none}.pj.globito .pj-e{right:calc(var(--l,148px)*.66);bottom:calc(var(--l,148px)*.42)}.pj.globito .pj-e span{background:#fff;color:#2a1a1f;position:relative}.pj.globito .pj-e svg{color:var(--pj,#8f3b53)}
.pj.izq .pj-e{right:auto;left:calc(var(--l,148px)*.74)}.pj.izq .pj-e span{border-radius:17px 17px 17px 5px}.pj.izq.globito .pj-e{left:calc(var(--l,148px)*.66)}
.pj.baja .pj-e,.pj.calla .pj-e{opacity:0;transform:scale(.8);visibility:hidden}.pj.ido .pj-e,.pj.comun .pj-e{display:none}.pj.cede{opacity:0;visibility:hidden}
.pj .pj-g{position:absolute;right:8px;bottom:calc(84% + 4px);box-sizing:border-box;width:min(276px,calc(100vw - 28px));padding:13px 14px 14px;border-radius:18px;background:#fff;color:#2a1a1f;box-shadow:0 6px 26px rgba(60,15,30,.2);pointer-events:auto;font-size:15px;line-height:1.38;opacity:0;transform:translateY(8px) scale(.96);transform-origin:80% 100%;transition:opacity .22s,transform .28s cubic-bezier(.3,1.3,.5,1)}
.pj .pj-g::after{content:"";position:absolute;right:calc(var(--l,148px)*.5 - 16px);bottom:-7px;width:16px;height:16px;background:#fff;transform:rotate(45deg);border-radius:0 0 4px 0}
.pj .pj-g.si{opacity:1;transform:none}.pj .pj-g.lado{right:88%;bottom:14px;width:min(250px,calc(100vw - var(--l,148px) - 14px))}.pj .pj-g.lado::after{right:-6px;bottom:22px}
.pj .pj-g p{margin:0 34px 0 0}.pj .pj-g .gx{right:0;top:0;width:48px;height:48px;font:400 22px/1 system-ui;color:#5b454c}.pj .pj-g ul{display:flex;gap:8px;margin:11px 0 0;padding:0;list-style:none}.pj .pj-g li{flex:1 1 0;min-width:0;margin:0}
.pj .pj-g .gc{position:static;display:block;box-sizing:border-box;width:100%;min-height:44px;color:inherit;text-decoration:none;text-align:left;font:500 13px/1.3 inherit;font-family:inherit}.pj .pj-g .gc i{display:block;aspect-ratio:1;margin-bottom:5px;border-radius:12px;background:#f3e9e2 center/cover}.pj .pj-g .gc b,.pj .pj-g .gc small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.pj .pj-g .gc small{font-weight:400;font-size:12px;color:#6d565d}
.pj .pj-g .ch{flex-wrap:wrap}.pj .pj-g .ch li{flex:0 1 auto}.pj .pj-g .ch .gc{width:auto;padding:0 11px;border:1px solid var(--pj,#8f3b53);border-radius:22px;color:var(--pj,#8f3b53);font-size:13px;line-height:42px}.pj .pj-g :focus-visible{outline:3px solid var(--pj,#8f3b53);outline-offset:2px}
.pj.izq .pj-g{right:auto;left:8px;transform-origin:20% 100%}.pj.izq .pj-g::after{right:auto;left:calc(var(--l,148px)*.5 - 16px)}.pj.izq .pj-g.lado{left:88%}.pj.izq .pj-g.lado::after{left:-6px}.pj.ido .pj-g{display:none}
.pj.corrido{transform:translateY(var(--sube,0))}@media(prefers-reduced-motion:reduce){.pj,.pj *{transition:none!important}}`;
const ORDEN = ["reposo", "mira", "escucha", "piensa", "contento", "nosabe", "serio", "siesta"];   // orden de la tira de imágenes

export function esquina(op) {
  const m = op.modelo, d = document, clave = "pj-" + m.id, quieto = matchMedia("(prefers-reduced-motion:reduce)").matches, ahorro = navigator.connection?.saveData;
  const leer = (s, k) => { try { return s.getItem(k) } catch { return null } }, poner = (s, k, v) => { try { v === null ? s.removeItem(k) : s.setItem(k, v) } catch { } };
  if (!d.getElementById("pj-css")) { const s = d.createElement("style"); s.id = "pj-css"; s.textContent = CSS; d.head.append(s) }
  const nodo = d.createElement("div"); nodo.className = op.izquierda ? "pj izq" : "pj"; nodo.style.setProperty("--pj", op.color || "#8f3b53"); if (op.lado) nodo.style.setProperty("--l", op.lado + "px");
  nodo.innerHTML = `<div class="pj-i"></div><canvas hidden></canvas><button class="pj-b" type="button"></button><button class="pj-e" type="button" tabindex="-1" aria-hidden="true" hidden><span><svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 2.2c-4.6 0-8.2 3-8.2 6.9 0 2.2 1.2 4.1 3 5.4l-.5 3.1 3.4-1.8c.7.2 1.5.2 2.3.2 4.6 0 8.2-3 8.2-6.9S14.6 2.2 10 2.2z"/></svg><b></b></span></button><button class="pj-x" type="button"><span aria-hidden="true">×</span></button><div class="pj-f" role="status"></div><button class="pj-h" type="button">${m.punta || ""}</button>`;
  const q = (c) => nodo.querySelector(c), img = q(".pj-i"), cv = q("canvas"), b = q(".pj-b"), x = q(".pj-x"), f = q(".pj-f"), h = q(".pj-h"), ca = q(".pj-e");
  // El cartel: sin una palabra al lado, la gente toma al personaje por un dibujo. op.cartel: el texto, o false. op.globito: blanco, como si hablara.
  const cartel = op.cartel ?? "Preguntame"; ca.hidden = !cartel; ca.querySelector("b").textContent = cartel || ""; if (op.globito) nodo.classList.add("globito");
  const callado = () => nodo.classList.toggle("calla", abierto || !!glo?.classList.contains("lado") || f.classList.contains("si"));
  b.setAttribute("aria-label", `${m.nombre}, asistente con IA. Tocá para preguntar`); x.setAttribute("aria-label", `Esconder a ${m.nombre}`); h.setAttribute("aria-label", `Traer a ${m.nombre}`);
  const cuerpo = new Cuerpo(); let dib = null, id = 0, ult = 0, visto = 0, lado = op.lado || 148, lento = 0, medidos = 0, reloj, abierto = false, vivo = true;

  let conTira = false; const tira = (e) => { if (!conTira) return; img.style.backgroundPosition = `${Math.max(0, ORDEN.indexOf(e)) / (ORDEN.length - 1) * 100}% 0` };
  // Primero una foto de pocos KB. La tira con todas las poses se baja solo si no hay 3D.
  if (op.foto) img.style.backgroundImage = `url("${op.foto}")`;
  const usarTira = () => { if (!op.tira) return comun(); if (!conTira) { conTira = true; img.style.backgroundSize = "800% 100%"; img.style.backgroundImage = `url("${op.tira}")`; const p = new Image(); p.onerror = comun; p.src = op.tira } img.style.opacity = 1; tira(cuerpo.e) };
  const comun = () => { nodo.classList.add("comun"); b.textContent = op.texto || "Preguntar"; img.hidden = cv.hidden = true };
  const medir = (k) => { cv.width = cv.height = Math.round(lado * k) };
  function cuadro(ahora) {
    id = 0; if (!vivo || !dib || d.hidden || nodo.hidden || nodo.classList.contains("ido")) return;
    const e = cuerpo.e, ritmo = e === "reposo" || e === "siesta" ? 48 : 31, pasa = ahora - ult;
    if (pasa >= ritmo) {
      const dt = Math.min(.06, pasa / 1000); ult = ahora; cuerpo.paso(dt); dib.pinta(cuerpo.datos());
      // Si el teléfono no llega, primero baja la definición y, si ni así, queda la imagen quieta.
      if (e !== "reposo" && e !== "siesta" && medidos < 60 && pasa < 400) { medidos++; if (pasa > 62) lento++; if (medidos === 60 && lento > 24) { if (cv.width > lado * 1.3) { medir(1); medidos = lento = 0 } else return imagen() } }
    }
    if (e === "reposo" && ahora - visto > 45000) cuerpo.ir("siesta");
    if (e === "siesta" && ahora - visto > 53000) return;          // dormido no gasta batería
    id = requestAnimationFrame(cuadro);
  }
  const andar = () => { if (nodo.hidden) return; visto = performance.now(); if (!id && dib) { ult = performance.now() - 33; id = requestAnimationFrame(cuadro) } };
  const imagen = () => { dib?.gl.getExtension("WEBGL_lose_context")?.loseContext(); dib = null; cv.hidden = true; usarTira() };
  function prender() {
    if (dib || !vivo || quieto || ahorro) { if (!dib && vivo) usarTira(); return }
    try { medir(Math.min(2, Math.max(1.5, devicePixelRatio || 1))); dib = dibujante(cv, m) } catch { dib = null }
    if (!dib) return usarTira();
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (dib) { dib = null; cv.hidden = true; usarTira() } });
    cuerpo.paso(.016); dib.pinta(cuerpo.datos()); cv.hidden = false; img.style.opacity = 0; andar();
  }
  const api = {
    nodo, cuerpo, get dibuja() { return !!dib },
    estado(e, frase) { if (cuerpo.e !== e || e === "contento" || e === "nosabe") cuerpo.ir(e); tira(e); if (frase) api.decir(frase); else if (e === "serio") callar(); andar() },
    decir(t, ms = 4200) { f.textContent = t; f.classList.add("si"); callado(); clearTimeout(reloj); reloj = setTimeout(callar, ms) },
    responde(r, dijo) { const e = gesto(r, dijo); api.estado(e, e === "contento" || e === "nosabe" ? frase(e) : ""); return e },
    abrir(si) { abierto = si; callado(); if (si) { cerrarGlobo(); espera = null } cuerpo.base = si ? "escucha" : "reposo"; callar(); api.estado(si ? "escucha" : "reposo") },
    esconder() { poner(localStorage, clave, "no"); callar(); cerrarGlobo(true); if (dib) { cuerpo.ir("chau"); andar(); setTimeout(() => nodo.classList.add("ido"), 1100) } else nodo.classList.add("ido"); op.alEsconder?.() },
    mostrar() { poner(localStorage, clave, null); nodo.classList.remove("ido"); prender(); api.estado("hola") },
    // g: { id, texto, cosas: [{ t, pie, foto, color, href, al }] }. Se llama al entrar a cada página; null si no hay nada que decir.
    globo(g, ms = 3500) { cerrarGlobo(); espera = g || null; if (g) rearmar(ms) },
    get hablando() { return !!glo },
    destruir() { vivo = false; clearTimeout(rk); clearTimeout(rg); clearTimeout(rq); clearTimeout(rb); ob?.disconnect(); removeEventListener("scroll", baja); removeEventListener("scroll", mueve); removeEventListener("keydown", esc); cancelAnimationFrame(id); dib?.gl.getExtension("WEBGL_lose_context")?.loseContext(); dib = null; nodo.remove(); removeEventListener("pointermove", cerca); removeEventListener("scroll", corre) },
  };
  const callar = () => { f.classList.remove("si"); callado() };
  // ---------- el globo: algo corto y útil según la página. Una sola vez por tipo de página, y nunca arriba de algo que se toca. ----------
  let glo = null, espera = null, rg, rq, rk, yBase = 0; const kg = clave + "-g", vistos = () => (leer(localStorage, kg) || "").split(","), mueve = () => { espera && rearmar(900); if (glo && Math.abs(scrollY - yBase) > 120) cerrarGlobo() };
  const PISA = 'button,input,select,textarea,h1,[data-precio],[role="dialog"],[aria-modal="true"],.whatsapp-float';
  function libre2(n) { const r = n.getBoundingClientRect(); if (!r.width) return true; if (r.top < 8 || r.left < 0 || r.right > innerWidth) return false; for (const e of d.querySelectorAll(PISA + (op.noTapar ? "," + op.noTapar : ""))) { if (nodo.contains(e) || e.closest('[inert]')) continue; const k = e.getBoundingClientRect(); if (!k.width || !k.height || getComputedStyle(e).visibility === "hidden") continue; if (k.right > r.left && k.left < r.right && k.bottom > r.top && k.top < r.bottom) return false } return true }
  function cerrarGlobo(aMano) { clearTimeout(rg); clearTimeout(rq); if (!glo) return; const g = glo; glo = null; callado(); g.classList.remove("si"); setTimeout(() => g.remove(), quieto ? 0 : 260); if (aMano) { poner(sessionStorage, kg, "no"); espera = null; if (g.contains(d.activeElement)) b.focus() } if (cuerpo.e === "contento" || cuerpo.e === "mira") api.estado(abierto ? "escucha" : "reposo") }
  const rearmar = (ms) => { clearTimeout(rk); rk = setTimeout(intentar, ms) };
  function intentar() {
    const g = espera; if (!g || !vivo) return; if (abierto || glo || nodo.hidden || nodo.classList.contains("ido") || leer(sessionStorage, kg) === "no" || vistos().includes(g.id)) return void (espera = glo ? g : null);
    const a = d.activeElement; if (d.hidden || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || nodo.classList.contains("cede") || d.querySelector('[role="dialog"]:not([hidden]):not([inert]),[aria-modal="true"]:not([inert])')) return rearmar(4000);
    if (pinta(g)) { espera = null; rq = setTimeout(() => { if (glo) poner(localStorage, kg, [...vistos().filter(Boolean), g.id].join(",")) }, 1200) }   // si no entra sin tapar nada, prueba cuando paren de bajar
  }
  function pinta(g, ya) {
    const n = d.createElement("div"), chips = !g.cosas?.some((c) => c.foto || c.color); n.className = "pj-g"; n.setAttribute("role", "group"); n.setAttribute("aria-label", `${m.nombre} dice`);
    const t = d.createElement("p"); t.textContent = g.texto; const x2 = d.createElement("button"); x2.type = "button"; x2.className = "gx"; x2.textContent = "×"; x2.setAttribute("aria-label", "Cerrar"); x2.onclick = () => cerrarGlobo(true); n.append(t, x2);
    if (g.cosas?.length) { const u = d.createElement("ul"); if (chips) u.className = "ch"; for (const c of g.cosas.slice(0, 3)) { const l = d.createElement("li"), e = d.createElement(c.href ? "a" : "button"); e.className = "gc"; if (c.href) e.href = c.href; else e.type = "button"; if (!chips) { const i = d.createElement("i"); if (c.foto) i.style.backgroundImage = `url("${c.foto}")`; if (c.color) i.style.backgroundColor = c.color; e.append(i) } if (chips) e.textContent = c.t; else { const B = d.createElement("b"); B.textContent = c.t; e.append(B); if (c.pie) { const S = d.createElement("small"); S.textContent = c.pie; e.append(S) } }
      e.onclick = (ev) => { if (c.href && op.ir && !(ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); op.ir(c.href) } const sigue = c.al?.(); if (sigue) { glo?.remove(); glo = null; pinta(sigue, true) } else cerrarGlobo() }; l.append(e); u.append(l) } n.append(u) }
    for (const o of nodo.querySelectorAll(".pj-g")) o.remove(); nodo.append(n); if (!ya && !libre2(n)) { n.classList.add("lado"); if (!libre2(n)) { n.remove(); return false } }
    glo = n; callar(); yBase = scrollY; requestAnimationFrame(() => n.classList.add("si")); api.estado("contento"); clearTimeout(rg); const irse = () => { rg = setTimeout(() => cerrarGlobo(), 16000) }; irse(); n.onpointerenter = n.onfocusin = () => clearTimeout(rg); n.onpointerleave = irse; return true;
  }
  // Mientras bajan, el cartel se corre; vuelve cuando paran o suben.
  let ya = 0, rb; const baja = () => { const y = scrollY, d1 = y - ya; ya = y; if (d1 > 4) nodo.classList.add("baja"); else if (d1 < -4) nodo.classList.remove("baja"); clearTimeout(rb); rb = setTimeout(() => nodo.classList.remove("baja"), 700) }; addEventListener("scroll", baja, { passive: true });
  // op.cede: si la página abre un aviso suyo (por ejemplo ".vip-callout"), el personaje se corre entero hasta que lo cierran.
  let ob = null; if (op.cede && window.MutationObserver) { let t = 0; const mira = () => { t = 0; const hay = [...d.querySelectorAll(op.cede)].some((e) => !e.hidden && getComputedStyle(e).display !== "none"); nodo.classList.toggle("cede", hay); if (hay) cerrarGlobo() }; ob = new MutationObserver(() => { if (!t) t = setTimeout(mira, 60) }); ob.observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "style", "open"] }); setTimeout(mira, 0) }
  addEventListener("scroll", mueve, { passive: true }); const esc = (e) => { if (e.key === "Escape" && glo) cerrarGlobo(true) }; addEventListener("keydown", esc);
  // Una frase cada tanto: no repite la última y habla una de cada dos veces.
  let turno = 0, ultima = ""; const frase = (e) => { const l = m.frases?.[e]; if (!l || turno++ % 2) return ""; const o = l.filter((z) => z !== ultima); return ultima = o[Math.floor(Math.random() * o.length)] };
  function cerca(e) {
    if (nodo.classList.contains("ido")) return; const r = b.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, l = Math.hypot(dx, dy), si = l < 230;
    cuerpo.mirar = { x: Math.max(-1, Math.min(1, dx / 170)) * (op.izquierda ? -1 : 1), y: Math.max(-1, Math.min(1, -dy / 170)) };
    if (si !== nodo.classList.contains("cerca")) {
      nodo.classList.toggle("cerca", si);
      if (si) { if (cuerpo.e === "reposo" || cuerpo.e === "siesta") api.estado("mira"); if (l < 130 && e.pointerType !== "touch") saludar() } else if (cuerpo.e === "mira") api.estado(abierto ? "escucha" : "reposo");
    } else if (si && l < 90) saludar();
    if (si) andar();
  }
  const saludar = () => { if (abierto || glo || espera || leer(sessionStorage, clave + "-s")) return; poner(sessionStorage, clave + "-s", "1"); api.decir(m.saludo) };
  // Si queda arriba de un botón de compra, se sube para no taparlo.
  let sr = 0; function corre() { if (sr || !op.noTapar) return; sr = setTimeout(() => { sr = 0; nodo.style.removeProperty("--sube"); const y = nodo.getBoundingClientRect(), base = { l: y.left + y.width * .15, r: y.right, t: innerHeight - y.height * .9, b: innerHeight }; const kc = ca.hidden ? null : ca.getBoundingClientRect(); if (kc?.width) { base.l = Math.min(base.l, kc.left); base.r = Math.max(base.r, kc.right) } let s = 0; for (const e of d.querySelectorAll(op.noTapar)) { const k = e.getBoundingClientRect(); if (k.width && k.right > base.l && k.left < base.r && k.bottom > base.t && k.top < base.b) s = Math.max(s, innerHeight - k.top + 4) } nodo.classList.toggle("corrido", s > 0); nodo.style.setProperty("--sube", `${-Math.min(s, 260)}px`) }, 160) }
  ca.onclick = () => b.click(); b.onclick = () => { callar(); visto = performance.now(); op.alTocar?.(api) }; x.onclick = () => api.esconder(); h.onclick = () => api.mostrar();
  addEventListener("pointermove", cerca, { passive: true }); addEventListener("pointerdown", cerca, { passive: true }); addEventListener("scroll", corre, { passive: true });
  d.addEventListener("visibilitychange", () => { if (!d.hidden) andar() });
  if (leer(localStorage, clave) === "no") nodo.classList.add("ido");
  (op.en || d.body).append(nodo); corre();
  // Primero la página. El personaje se prende cuando el navegador está libre.
  const libre = () => (window.requestIdleCallback || ((g) => setTimeout(g, 600)))(() => { if (!nodo.classList.contains("ido")) prender() }, { timeout: 3000 });
  d.readyState === "complete" ? libre() : addEventListener("load", libre, { once: true });
  return api;
}
