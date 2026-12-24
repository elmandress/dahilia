// Maraña, el ovillo de Dahila. Lana merino rosa, aguja y flor del logo.
export const marana = {
  id: "marana", nombre: "Maraña", saludo: "Soy Maraña. Me enredo, pero encuentro.",
  frases: {
    contento: ["¡Acá está! Y sin un nudo.", "Mirá lo que saqué del canasto.", "Este lo tenía a mano. Bueno, a hilo."],
    nosabe: ["Uy, perdí el hilo. Le pregunto a Anush.", "Me desarmé buscando. Mejor Anush.", "Esa no la tengo tejida. Va con Anush."],
  },
  punta: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M50 30C38 38 34 20 24 25s-8 10-15 6" fill="none" stroke="#8f3b53" stroke-width="9" stroke-linecap="round"/><path d="M50 30C38 38 34 20 24 25s-8 10-15 6" fill="none" stroke="#f6a5b2" stroke-width="6" stroke-linecap="round"/><path d="M50 30C38 38 34 20 24 25s-8 10-15 6" fill="none" stroke="#d9778a" stroke-width="6" stroke-dasharray="1.5 4"/></svg>',
  glsl: `
const float PISO=.80;const float SOMBRA=.95;const float PELO=.55;const vec3 PELUSA=vec3(.98,.72,.76);
float hz;float hl;vec3 he;vec3 qc;
// Cada vuelta de lana es una banda alrededor de un eje. Gana la que quedó más arriba.
void banda(vec3 n,vec3 e,float w,float al,float k,inout float h){
 float la=asin(clamp(dot(n,e),-1.,1.));if(abs(la)>w)return;
 float s=la/.118,f=fract(s)-.5;float v=al+.052*sqrt(max(1.-f*f*3.7,0.))-.05*smoothstep(w-.05,w,abs(la));
 if(v>h){h=v;hz=f;hl=k+floor(s)*.13;he=e;}
}
float vueltas(vec3 n){float h=-.05;hz=0.;hl=0.;he=vec3(0.,1.,0.);
 banda(n,vec3(.35,.90,.26),1.6,-.045,1.,h);
 banda(n,vec3(.80,-.52,.30),.47,.0,2.,h);
 banda(n,vec3(-.62,-.32,.717),.40,.022,3.,h);
 banda(n,vec3(.12,.58,-.806),.44,.018,4.,h);
 banda(n,vec3(-.86,.50,.10),.33,.045,5.,h);
 return h;}
const mat3 FRENTE=mat3(-0.821,0.,-0.572,0.,1.,0.,0.572,0.,-0.821);
float trenza(vec3 n,vec3 e,float f){vec3 a=normalize(cross(e,abs(e.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(e,a);return sin(atan(dot(n,a),dot(n,b))*46.+f*5.5);}
float mapa(vec3 p,float fino){
 float d=9.;vec3 w=p-vec3(pos.x,pos.y,0.);w.y=(w.y+PISO)/pos.w-PISO;w.xz/=pos.z;
 float su=ex.z,R=.70-.13*su;vec3 c=w-vec3(0.,(R-.70)*1.02-.03,0.);vec3 q=cab*c;qc=q;
 float l=length(q);
 if(l<R+.5){
  float b=l-R-.03;
  if(b<.14){vec3 n=FRENTE*(gir*(q/max(l,.001)));float h=vueltas(n);h-=.075*smoothstep(.36,.16,length(vec3(abs(q.x)-.225,q.y-.13,q.z-R)));b=l-R-h;if(fino>.5)b-=.011*trenza(n,he,hz)*(1.-abs(hz)*1.1);b*=.72;}
  op(d,b,1.,vec3(hz,hl,l));
  rostro(q,d,.225,.13,R-.085,.185);boca(q,d,-.16,R+.09,.10+.03*cara.w*10.);
 }else op(d,l-R-.3,1.,vec3(0.));
 // aguja de crochet, como en el logo
 float a=.62+ex.x;vec2 g=vec2(sin(a),cos(a));vec3 k=c-vec3(0.,.0,-.12);
 vec3 tp=vec3(g*1.24,0.);float ag=cap(k,vec3(-g*.2,0.),tp,.058);
 vec2 pe=vec2(g.y,-g.x);ag=max(ag,-(length((k-vec3(g*1.13-pe*.068,0.)).xy)-.06));
 op(d,ag,6.,vec3(dot(k.xy,g),0.,0.));
 // flor del logo, se teje en la punta cuando encuentra
 if(ex.y>.03){float z=min(ex.y,1.25);vec3 f=(k-vec3(g*1.22,.10))/z;float lf=length(f);
  if(lf<.5){float an=atan(f.y,f.x)+ex.y*2.4,rr=length(f.xy);an=(fract(an/.7854+.5)-.5)*.7854;vec2 t=vec2(cos(an),sin(an))*rr;
   float zz=f.z-.05*sin(rr*7.);float pt=length(vec2(abs(length(vec2((t.x-.215)*.55,t.y))-.046),zz))-.027;
   op(d,pt*z*.8,7.,vec3(rr,an,0.));
   op(d,(length(vec2(rr-.085,f.z-.03))-.03)*z,8.,f);op(d,(length(f-vec3(0.,0.,.03))-.05)*z,9.,f);
  }else op(d,(lf-.42)*z,7.,vec3(.2,0.,0.));}
 // punta de lana suelta
 vec3 u=w-vec3(.30,-PISO+.05,.34);float x=clamp(u.x,0.,1.02);float cr=smoothstep(0.,.5,x);
 vec3 cu=vec3(x,.075*cr*(1.+sin(x*8.6-col.x))*min(.75+col.y*.5,1.5),.17*sin(x*5.2-col.x*.6)*cr);
 float co=(length(u-cu)-.052-(fino>.5?.006*sin(u.x*95.+atan(u.y-cu.y,u.z-cu.z)*2.):0.))*.6;op(d,co,10.,vec3(0.,u.x,0.));
 // cuando se desarma, vueltas flojas alrededor
 if(su>.12){for(int i=0;i<3;i++){float f=float(i);vec3 e=w-vec3(-.12+f*.17,-PISO+.06+f*.045,.24-f*.07);float ti=.16*(f-1.);e.y-=e.x*ti;float RR=(.62+.09*f)*(.55+.45*su);e.z*=1.55;
   vec2 z=vec2(length(e.xz)-RR-.03*sin(atan(e.z,e.x)*3.+f*2.+col.x*.4),e.y+.02*sin(atan(e.z,e.x)*2.+f));
   float s=(length(z)-.045*smoothstep(.02,.34,su)-(fino>.5?.006*sin(atan(e.z,e.x)*48.+atan(z.x,z.y)*2.):0.))*.6;op(d,s,10.,vec3(0.,f*.4,0.));}}
 return d;}
void materia(float m,vec3 q,inout vec3 a,inout float lana,inout float bri,inout float pul,inout float oc){
 vec3 rosa=vec3(.985,.645,.70),vino=vec3(.50,.13,.23);
 if(m<1.5){a=mix(rosa,vec3(.95,.53,.61),.5+.5*sin(q.y*7.));lana=1.;float s=abs(q.x)*2.;a=mix(a,vec3(.97,.30,.40),.42*smoothstep(.18,.02,length(vec2(abs(qc.x)-.41,(qc.y+.115)*1.3)))*step(0.,qc.z));oc=mix(1.,.55,smoothstep(.55,1.,s));a=mix(a,vino*1.6,smoothstep(.76,1.,s)*.4);}
 else if(m<3.5){a=vec3(.93,.50,.585);lana=1.;oc=.90+.10*sin(q.y*26.);
  float y=q.y-(cara.z>.45?.16-.62*q.x*q.x:-.22+.38*q.x*q.x);
  float l=q.z>8.?smoothstep(.10,.055,abs(y))*step(abs(q.x),.78):smoothstep(.085,.05,abs(q.z));a=mix(a,vino*.75,l);oc=mix(oc,1.,l);}
 else if(m<4.5){a=vino*1.05;lana=.7;}
 else if(m<6.5){a=vec3(.56,.13,.25);bri=.9;pul=46.;}
 else if(m<7.5){a=mix(vec3(.95,.33,.42),vec3(1.,.62,.66),smoothstep(.12,.30,q.x));lana=.9;}
 else if(m<8.5){a=vec3(1.,.95,.90);lana=.8;}
 else if(m<9.5){a=vino;lana=.8;}
 else {a=vec3(.955,.56,.63);lana=1.;}
}`,
};
