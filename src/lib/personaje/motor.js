/* eslint-disable */
// Motor de personajes de SIAR. Sin librerías. El modelo (ovillo, carretel) se carga aparte.
// Un cuadrito de WebGL dibuja una figura hecha con fórmulas: no se baja ningún modelo ni textura.

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
// Lo que comparten todos los personajes: cámara, luz, ojos, cejas y boca.
const COMUN = `precision highp float;
uniform vec2 res;uniform mat3 cab;uniform mat3 gir;uniform vec4 pos;uniform vec4 ojo;uniform vec4 cara;uniform vec4 ex;uniform vec2 col;
float mat;vec3 loc;
void op(inout float d,float e,float m,vec3 q){if(e<d){d=e;mat=m;loc=q;}}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 k=p-a,v=b-a;return length(k-v*clamp(dot(k,v)/dot(v,v),0.,1.))-r;}
float az(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
// q: punto en el sistema de la cabeza. z0: qué tan adelante está la cara. sep: entre ojos. alto: a qué altura.
void rostro(vec3 q,inout float d,float sep,float alto,float z0,float ro){
 float s=q.x<0.?-1.:1.;vec3 e=vec3(abs(q.x)-sep,q.y-alto,q.z-z0);
 float lo=length(e);
 if(lo<ro*2.6){
  op(d,lo-ro,2.,vec3(e.x*s,e.y,e.z)/ro);
  float a=s<0.?ojo.x:ojo.y,an=mix(-.75,1.42,a);
  float cs=cos(an),sn=sin(an);
  float co=e.y*cs+e.z*sn-ro*(.12-1.5*max(a-.5,0.));
  op(d,max(lo-ro*1.13,-co),3.,vec3(e.x/ro,e.y/ro,a>.86?9.+a:co/ro));
 }
 vec3 b=e-vec3(0.,ro*1.62+cara.x,-ro*.05);b.y+=b.x*cara.y*1.6+b.x*b.x*2.2;b.x-=clamp(b.x,-ro*.72,ro*.72);b.z-=ro*.12;
 op(d,length(b)-ro*.17,4.,b);
}
void boca(vec3 q,inout float d,float y,float z,float an){
 vec3 m=q-vec3(cara.z*.02,y,z);m.y-=cara.z*m.x*m.x*5.;m.z+=m.x*m.x*.8;m.x-=clamp(m.x,-an,an);
 float ab=cara.w*(1.-smoothstep(0.,1.,0.));m.y+=ab*.5;float y0=m.y;m.y-=clamp(m.y,-ab,ab);
 op(d,length(m*vec3(1.,1.,.55))-.022,abs(y0)<ab*.98&&ab>.01?5.:4.,m);
}
`;
const FINAL = `
void main(){
 float px=3.04/res.y;vec2 u=(gl_FragCoord.xy-res*.5)*px;u.y+=.38;
 vec3 o=vec3(0.,.35,7.),r=normalize(vec3(u.x,u.y-.35,-7.));
 float t=5.1,d=1.,min_=9.,tm=t;mat=0.;
 for(int i=0;i<46;i++){d=mapa(o+r*t,0.);if(d<min_){min_=d;tm=t;}if(d<.0035||t>9.)break;t+=d*.82;}
 vec4 c=vec4(0.);
 // sombra en el piso
 vec2 sp=(u-vec2(pos.x*.9,-PISO-.07))/vec2(SOMBRA,.13);float hs=clamp(1.-(pos.y)*1.3,.25,1.);
 c.a=.34*hs*exp(-dot(sp,sp)*2.2/hs);c.rgb=vec3(.19,.06,.09)*c.a;
 float bo=1.;if(!(d<.0035&&t<9.)){bo=clamp(1.15-min_/px,0.,1.);t=tm;}
 if(bo>.02){
  vec3 p=o+r*t;mapa(p,1.);float m=mat;vec3 q=loc;vec2 e=vec2(.0045,-.0045);
  vec3 n=normalize(e.xyy*mapa(p+e.xyy,1.)+e.yyx*mapa(p+e.yyx,1.)+e.yxy*mapa(p+e.yxy,1.)+e.xxx*mapa(p+e.xxx,1.));
  vec3 L=normalize(vec3(-.55,.85,.75)),h=normalize(L-r);
  float nl=dot(n,L),ne=max(dot(n,-r),0.),es=max(dot(n,h),0.);
  vec3 alb=vec3(1.);float lana=0.,bri=0.,pul=30.,oc=1.;
  if(m<2.5&&m>1.5){ // ojo
   vec3 g=normalize(vec3(ojo.z*.62,ojo.w*.62,1.));float a=acos(clamp(dot(normalize(q),g),-1.,1.));
   alb=mix(vec3(.10,.045,.06),vec3(.97,.94,.89),smoothstep(.60,.67,a));alb=mix(alb,vec3(.42,.16,.2),smoothstep(.47,.51,a)*(1.-smoothstep(.6,.64,a)));
   bri=1.;pul=120.;oc=mix(.78,1.06,smoothstep(-.1,.9,q.z));
   vec3 b=normalize(q)-normalize(vec3(-.30+ojo.z*.35,.40+ojo.w*.35,1.));alb=mix(vec3(1.4),alb,smoothstep(.17,.22,length(b)));
  }else if(m>4.5&&m<5.5){alb=vec3(.24,.05,.09);oc=.8;}
  else materia(m,q,alb,lana,bri,pul,oc);
  float dif=mix(max(nl,0.),max(nl*.62+.38,0.),max(lana,.35));
  float pi=smoothstep(-.1,.7,(p.y+PISO)/1.1);
  vec3 luz=vec3(1.08,1.02,.96)*dif*.92+mix(vec3(.42,.30,.32),vec3(.50,.52,.58),n.y*.5+.5)*(.55+.45*pi);
  vec3 k=alb*luz*oc;
  k+=lana*alb*pow(1.-ne,2.6)*.55*(.4+.6*pi);
  k+=bri*vec3(1.,.97,.94)*pow(es,pul)*.8+bri*.07*pow(1.-ne,3.);
  k=pow(clamp(k,0.,1.),vec3(.94));
  c=mix(c,vec4(k,1.),bo);
 }
 if(PELO>0.&&bo<.98&&min_<.055){ // pelusa
  float a=atan(u.y-pos.y,u.x-pos.x),f=0.;
  for(int i=0;i<3;i++){float w=38.+float(i)*23.;float id=floor(a*w+min_*(float(i)-1.)*60.);float z=az(vec2(id,float(i)));f=max(f,smoothstep(.5,.0,abs(fract(a*w+min_*(float(i)-1.)*60.)-.5))*step(.45,z)*step(min_,.055*z));}
  float al=f*.5*(1.-min_/.055)*PELO*(1.-bo);c=mix(c,vec4(PELUSA,1.),al);
 }
 gl_FragColor=c;
}`;

// ---------- movimiento: resortes ----------
export const REPOSO = { x: 0, y: 0, q: 0, yaw: 0, pit: 0, rol: 0, pi: .04, pd: .04, mx: 0, my: 0, ce: .03, ci: 0, bo: .5, ab: 0, ag: 0, flor: 0, suelto: 0, giro: 0, cola: .25 };
const DURO = { x: [90, 15], y: [230, 17], q: [260, 13], yaw: [70, 12], pit: [80, 13], rol: [60, 9], pi: [420, 34], pd: [420, 34], mx: [260, 30], my: [260, 30], ce: [150, 15], ci: [120, 15], bo: [130, 16], ab: [170, 18], ag: [60, 7.5], flor: [95, 9.5], suelto: [38, 8.5], giro: [30, 10], cola: [30, 10] };
const S = Math.sin, tramo = (t, a, b) => t >= a && t < b, pulso = (t, a, d) => tramo(t, a, a + d) ? S((t - a) / d * Math.PI) : 0;
export const GESTOS = 9;

// Qué quiere hacer el cuerpo en cada estado. t: segundos en el estado. v: mirada {x,y}. g: gesto de reposo.
export const ESTADOS = {
  reposo(t, v, g) {
    const p = { ...REPOSO, q: S(t * 1.7) * .018, rol: S(t * .8) * .03 }, k = t % 6.5, a = pulso(k, .6, 2.2);
    if (g === 0) { p.mx = -.8 * a; p.yaw = -.35 * a }                                  // espía al costado
    if (g === 1) { p.mx = .8 * a; p.yaw = .3 * a; p.ce = .05 * a }
    if (g === 2) { p.rol += -.22 * a; p.ag = .35 * a; p.pd = .04 + .3 * a }                // se rasca con la aguja
    if (g === 3) { p.pi = p.pd = .04 + .94 * a; p.pit = .12 * a; p.q += -.05 * a; p.bo = .5 - .4 * a }  // cabecea de sueño
    if (g === 4) { const h = pulso(k, .8, .16) + pulso(k, 1.7, .16); p.y = h * .1; p.q = h * .1; p.pi = p.pd = .04 - .12 * h; p.ce = .08 * h } // hipo
    if (g === 5) { p.my = .7 * a; p.pit = -.18 * a; p.ci = .18 * a }                       // mira el techo
    if (g === 6) { p.cola = .25 + 1.4 * a; p.mx = .7 * a; p.my = -.7 * a; p.ce = .06 * a }     // se mira la punta de la lana
    if (g === 7) { p.pi = .04 + .94 * a; p.bo = .5 + .4 * a; p.rol += .1 * a }                    // guiño
    return p;
  },
  mira(t, v) { return { ...REPOSO, pi: -.02, pd: -.02, mx: v.x, my: v.y, yaw: v.x * .42, pit: -v.y * .26, ce: .06, bo: .6, rol: -v.x * .07, q: S(t * 2.4) * .014 + pulso(t, 0, .28) * .06, cola: .6 } },
  escucha(t, v) { const n = pulso(t % 2.6, 1.4, .5); return { ...REPOSO, pi: 0, pd: 0, mx: v.x * .5 - .25, my: v.y * .4 + .15, rol: .17, yaw: -.18, pit: .1 * n, ce: .06, bo: .4, ag: -.5 + S(t * 5) * .03, cola: .1, q: .02 } },
  piensa(t) { const k = t % 3.2; return { ...REPOSO, pi: .16, pd: .04, mx: S(t * 1.6) * .75, my: .75, ce: .05, ci: .2, bo: -.22, rol: S(t * 2.2) * .09, y: Math.abs(S(t * 2.2)) * .02, giro: 2.6, ag: t * 1.5 % 6.283, q: S(t * 4.4) * .025 - pulso(k, 2.7, .3) * .05, cola: .9 } },
  contento(t) {
    const s = pulso(t, .16, .42) * .27 + pulso(t, .72, .34) * .15, a = tramo(t, 0, .16) || tramo(t, .58, .72) || tramo(t, 1.06, 1.18), f = t < 3.4;
    return { ...REPOSO, y: s, q: a ? -.17 : s * .22, pi: f ? .97 : .3, pd: f ? .97 : .3, bo: f ? .95 : .5, ab: f ? .05 : 0, ce: .09, rol: f ? S(t * 7) * .1 : 0, ag: -.12, flor: t > .3 ? 1 : 0, cola: 2 };
  },
  nosabe(t, v) {
    if (t < 2.1) return { ...REPOSO, q: t < .2 ? .1 : -.06, y: 0, pi: -.05, pd: -.05, mx: S(t * 9) * .5, my: -.35, ce: .10, ci: .42, bo: -.7, ab: t > .25 ? .012 : 0, suelto: t > .18 ? 1 : 0, rol: S(t * 11) * .07, ag: .5, cola: 1.6 };
    if (t < 3.3) return { ...REPOSO, pi: .3, pd: .3, mx: .8, my: -.6, suelto: .25, giro: 7, rol: S(t * 14) * .05, ci: -.2, bo: -.2, ag: .2 };   // se junta de nuevo
    return { ...REPOSO, pi: .2, pd: .2, mx: -.7, my: .5, yaw: -.4, rol: .06, ag: -.75 + S(t * 4) * .1, bo: .35, ce: .05, cola: .5 };     // señala a la persona
  },
  serio(t, v) { return { ...REPOSO, pi: .1, pd: .1, mx: v.x * .4, my: v.y * .4, pit: pulso(t, .3, .7) * .14, ci: .1, bo: .04, cola: 0 } },
  hola(t) { return { ...REPOSO, x: t < .05 ? 1.9 : 0, pi: t < .7 ? 0 : .3, pd: t < .7 ? 0 : .3, bo: .5, ce: .06, rol: t > .9 ? S(t * 8) * .1 * Math.exp(1.2 - t) : 0, q: pulso(t, .55, .25) * -.12, cola: 1.5 } },
  chau(t) { return { ...REPOSO, x: t > .35 ? 2.6 : 0, pi: t < .35 ? .1 : .6, pd: t < .35 ? .1 : .6, bo: .4, q: tramo(t, 0, .3) ? -.12 : 0, mx: .8, cola: 1 } },
  siesta(t) { return { ...REPOSO, pi: .98, pd: .98, bo: .02, pit: .1, q: S(t * 1.3) * .035, rol: .05, cola: 0 } },
};
export const DURA = { contento: 4.6, nosabe: 6, hola: 2.4, serio: 6 };   // después vuelve solo a escuchar o al reposo

export class Cuerpo {
  constructor(azar = Math.random) { this.p = { ...REPOSO }; this.v = Object.fromEntries(Object.keys(REPOSO).map((k) => [k, 0])); this.e = "reposo"; this.t = 0; this.g = 8; this.vuelta = 0; this.mirar = { x: 0, y: 0 }; this.hilo = 0; this.fase = 0; this.azar = azar; this.pest = 2; this.base = "reposo" }
  ir(e) { if (!ESTADOS[e]) return; if (e === "hola") this.p.x = 1.9; this.e = e; this.t = 0; this.vuelta = 0 }
  paso(dt) {
    this.t += dt; const lim = DURA[this.e]; if (lim && this.t > lim) this.ir(this.e === "hola" ? "reposo" : this.base);
    if (this.e === "reposo" && Math.floor(this.t / 6.5) !== this.vuelta) { this.vuelta = Math.floor(this.t / 6.5); let n; do n = Math.floor(this.azar() * GESTOS); while (n === this.g); this.g = n }
    const m = ESTADOS[this.e](this.t, this.mirar, this.g);
    // Parpadeo suelto, en cualquier estado que tenga los ojos abiertos.
    this.pest -= dt; if (this.pest < 0) this.pest = 1.8 + this.azar() * 4; const cierra = this.pest < .11 && m.pi < .8;
    for (const k in m) {
      let w = m[k]; if (cierra && (k === "pi" || k === "pd")) w = 1;
      if (k === "ag") { let d = w - this.p.ag; d -= Math.round(d / 6.283) * 6.283; w = this.p.ag + d }
      const [r, a] = DURO[k]; let h = dt; while (h > 0) { const s = Math.min(h, 1 / 120); this.v[k] += ((w - this.p[k]) * r - this.v[k] * a) * s; this.p[k] += this.v[k] * s; h -= s }
    }
    this.hilo += this.p.giro * dt; if (!m.giro) this.hilo += (Math.round(this.hilo / 6.2832) * 6.2832 - this.hilo) * Math.min(1, dt * 3); this.fase += dt * (1 + this.p.cola * 5); return this.p;
  }
  // Lo que recibe el dibujo.
  datos() {
    const p = this.p, c = Math.cos, s = Math.sin, R = p.rol + p.x * 1.25, y = p.yaw, k = p.pit, l = (x) => Math.max(-.1, Math.min(1, x));
    const cy = c(y), sy = s(y), cp = c(k), sp = s(k), cr = c(R), sr = s(R);
    // mundo -> cabeza: giro de costado, cabeceo, rotación. Por columnas.
    const mul = (A, B) => { const o = []; for (let j = 0; j < 3; j++)for (let i = 0; i < 3; i++)o.push(A[i] * B[j * 3] + A[3 + i] * B[j * 3 + 1] + A[6 + i] * B[j * 3 + 2]); return o };
    const rz = [cr, sr, 0, -sr, cr, 0, 0, 0, 1], ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], rx = [1, 0, 0, 0, cp, -sp, 0, sp, cp], a = this.hilo, rg = [c(a), 0, s(a), 0, 1, 0, -s(a), 0, c(a)];
    return { cab: mul(rx, mul(ry, rz)), gir: rg, pos: [p.x, Math.max(0, p.y), 1 - p.q * .55, 1 + p.q], ojo: [l(p.pi), l(p.pd), p.mx, p.my], cara: [p.ce, p.ci, p.bo, Math.max(0, p.ab)], ex: [p.ag, Math.max(0, p.flor), Math.max(0, Math.min(1.1, p.suelto)), p.rol], col: [this.fase, p.cola] };
  }
}
export const pixeles = (modelo) => COMUN + modelo.glsl + FINAL;

export function dibujante(lienzo, modelo) {
  const gl = lienzo.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); if (!gl) return null;
  const hp = gl.getShaderPrecisionFormat?.(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (hp && !hp.precision) return null;
  const P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, pixeles(modelo)]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(P, h) }
  gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null;
  gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(P, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ["res", "cab", "gir", "pos", "ojo", "cara", "ex", "col"]) U[n] = gl.getUniformLocation(P, n);
  return { gl, pinta(d) { gl.viewport(0, 0, lienzo.width, lienzo.height); gl.uniform2f(U.res, lienzo.width, lienzo.height); gl.uniformMatrix3fv(U.cab, false, d.cab); gl.uniformMatrix3fv(U.gir, false, d.gir); gl.uniform4fv(U.pos, d.pos); gl.uniform4fv(U.ojo, d.ojo); gl.uniform4fv(U.cara, d.cara); gl.uniform4fv(U.ex, d.ex); gl.uniform2fv(U.col, d.col); gl.drawArrays(gl.TRIANGLES, 0, 3) } };
}
