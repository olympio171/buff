/* Buff : les tableaux prennent vie. Aucune dépendance.
   window.VIE = { base: "assets/img/", vent: 1, densite: 1, v: { fichier: version }, scenes: { ciel: {...}, ... } }, écrit par tools/build.mjs. */
(() => {
  "use strict";
  const CFG = window.VIE;
  if (!CFG) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, hz = (a, b) => a + Math.random() * (b - a);
  const lisse = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const racine = document.documentElement;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let fige = calme.matches;
  try { const s = localStorage.getItem("buff.fige"); if (s !== null) fige = s === "1"; } catch (e) { /* navigation privée */ }

  // ---------- horloge commune : ne tourne que si quelque chose est visible ----------
  const acteurs = new Set();
  // Si l'appareil peine, on peint plus petit. Si ça n'aide pas, c'est l'écran qui est lent (économie d'énergie) : on remet la netteté.
  let qualite = 1, somme = 0, nb = -90, essai = 0, regle = false;
  function ajuste(s) {
    if (regle || s > .25 || ++nb <= 0) return;
    somme += s;
    if (nb < 60) return;
    const m = somme / nb; somme = nb = 0;
    if (essai && m > essai * .86) { qualite = Math.min(1, qualite / .8); regle = true; }
    else if (m > .027 && qualite > .55) { essai = m; qualite *= .8; }
    else essai = 0;
  }
  // Le vent : VIE.vent va de 0 (air calme) à 1. « rafale » monte et retombe doucement, « TV » est le temps de ce que le vent pousse.
  let vent = CFG.vent || 0, rafale = 0, TV = 0;
  function souffle(dt) {
    vent += ((CFG.vent || 0) - vent) * (1 - Math.exp(-dt * 2));
    const g = Math.pow(.5 + .5 * Math.sin(T * .56 + .9 * Math.sin(T * .21)), 3);
    rafale = vent * Math.min(1, .82 * g + .18 * (.5 + .5 * Math.sin(T * 1.7 + 2 * Math.sin(T * .43))));
    TV += dt * (1 + .28 * vent + .85 * rafale);
  }
  let T = 0, avant = 0, raf = 0, defile = scrollY, vitesse = 0;
  const souris = { x: innerWidth / 2, y: innerHeight * .45, quand: -1e9 };
  function tour(now) {
    raf = 0;
    const brut = (now - avant) / 1000 || .016, dt = Math.min(.05, brut);
    ajuste(brut);
    avant = now; T += dt; souffle(dt);
    const y = scrollY; vitesse = lerp(vitesse, clamp((y - defile) / Math.max(dt, .008), -4000, 4000), .18); defile = y;
    let vu = false;
    acteurs.forEach(a => { if (a.visible) { vu = true; a.joue(T, dt); } });
    if (vu && !fige && !document.hidden) raf = requestAnimationFrame(tour);
  }
  const reveille = () => { if (!raf && !fige && !document.hidden) { avant = performance.now(); raf = requestAnimationFrame(tour); } };
  document.addEventListener("visibilitychange", reveille);
  const veille = new IntersectionObserver(es => { es.forEach(e => { const a = e.target._acteur; if (a) a.visible = e.isIntersecting; }); reveille(); }, { rootMargin: "12% 0px" });
  const entre = (el, a) => { el._acteur = a; acteurs.add(a); veille.observe(el); };
  addEventListener("pointermove", e => { souris.x = e.clientX; souris.y = e.clientY; souris.quand = T; souris.doigt = e.pointerType === "touch"; }, { passive: true });
  addEventListener("pointerdown", e => { souris.x = e.clientX; souris.y = e.clientY; souris.quand = T; }, { passive: true });

  // ---------- le peintre ----------
  const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}`;
  const FS = `#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform sampler2D B,F,C;
uniform float t,tv,A,S,R,e;uniform int Q,N;
uniform vec2 V,M,K,H,P1,P2,Y;uniform vec3 Z;uniform vec4 W,L;uniform vec4 E[10],G[10];
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.6+ns(p*2.1+7.)*.28+ns(p*4.3+19.)*.12;}
vec2 tq(vec2 a){return vec2(-a.y,a.x);}
float silh(vec2 u,float l){return textureLod(C,vec2(u.x,clamp(u.y,.002,.995)*.66667),l).r;}
float ailes(vec2 u){return textureLod(C,vec2(clamp(u.x,.006,.994)*.5,.66667+clamp(u.y,.008,.992)*.33333),0.).r;}
float tissus(vec2 u){return textureLod(C,vec2(.5+clamp(u.x,.006,.994)*.5,.66667+clamp(u.y,.008,.992)*.33333),0.).r;}
// le personnage : ailes qui respirent, tissus qui ondulent
vec2 bouge(vec2 p){
  vec2 u=vec2(p.x/A,p.y),q=p-K;float m=ailes(u),c=tissus(u),s=q.x<0.?-1.:1.;m*=smoothstep(.0,.10,abs(q.x)+m*.1);
  vec2 d=s*tq(q)*m*W.x*(1.+.22*V.x+.22*V.y)*sin(mix(t,tv,.35)*W.y-m*W.z)+tq(q)*m*V.y*.016;      // la rafale couche un peu les ailes
  d+=m*W.w*(1.+.4*V.x+1.1*V.y)*vec2(sin(dot(q,vec2(38.,21.))+tv*2.3),cos(dot(q,vec2(-17.,44.))+tv*1.9));
  d+=c*L.x*(1.+.25*V.x+.45*V.y)*vec2(sin(p.y*L.y-tv*L.z+p.x*3.),.35*cos(p.x*L.y*.8+tv*L.z*.8));
  d+=c*V.y*min(1.,L.x*100.)*vec2(.013,-.003);
  return d+Z.xy+Z.z*tq(q);
}
// le ciel : les nuages derivent, sans jamais deformer l'astre
vec3 fond(vec2 u){
  vec2 p=vec2(u.x*A,u.y),r=p-H;float l=length(r),n=ns(p*3.+4.);vec2 d;
  if(Q==0)d=r/(l+.15)*.055*smoothstep(.12,.55,l)+vec2(.02*(n-.5),-.012);
  else if(Q==1)d=vec2(.02*(n-.5),-.15)*smoothstep(.10,.45,l);
  else d=(tq(r)/(l+.2)*.030+vec2(.030,-.006))*smoothstep(R*1.25,R*2.6,l);
  d.x+=(.010*V.x+.026*V.y)*(Q==2?smoothstep(R*1.25,R*2.6,l):smoothstep(.12,.5,l));
  d.x/=A;float h=tv*(Q==1?.16:.085)+n*.7,a=fract(h),b=fract(h+.5),w=abs(1.-2.*a);
  return mix(textureLod(F,u-d*(a-.5),0.).rgb,textureLod(F,u-d*(b-.5),0.).rgb,w);
}
void main(){
  vec2 p=vec2(v.x*A,v.y),q=p-bouge(p);float ombre=1.;
  for(int i=0;i<N;i++){                                  // les yeux : regard et paupieres
    vec2 c=E[i].xy,x=E[i].zw,y=G[i].xy,w=q-c;float D=x.x*y.y-x.y*y.x;
    vec2 k=vec2(w.x*y.y-w.y*y.x,x.x*w.y-x.y*w.x)/D;if(abs(k.x)>=1.||abs(k.y)>1.6)continue;
    float f=pow(1.-k.x*k.x,.625),zu=2.*G[i].z*f,zl=-.72*zu,cl=G[i].w,zc=mix(zu,zl*.82,cl),zt=zu+.62*f;vec2 k0=k;
    if(k.y>zc&&k.y<zt){k.y=zt-(zt-k.y)*(zt-zu)/max(zt-zc,.001);ombre=1.-.22*cl*smoothstep(zt,zc,k0.y);}
    else if(k.y<=zc&&k.y>zl){
      vec2 g=Y-c;g/=length(g)+.16;vec2 rg=vec2(dot(g,normalize(x))*.37,dot(g,normalize(y))*.18);
      float z0=k.y/(k.y>0.?max(zu,.01):max(-zl,.01));k-=rg*(1.-smoothstep(.45,1.,max(abs(k.x),abs(z0))));
      ombre=1.-.35*smoothstep(.30,0.,zc-k0.y)*(.4+.6*cl);
    }
    q=c+k.x*x+k.y*y;
  }
  vec2 u=vec2(q.x/A,q.y);
  vec3 f=fond(v+M*.006),b=textureLod(B,u,0.).rgb,f0=textureLod(F,u,0.).rgb;float a=silh(u,0.);
  float k=max(a,smoothstep(0.,.10,silh(u,4.5)));
  vec3 col=f*(1.-a)+mix(textureLod(B,u,4.5).rgb-textureLod(F,u,4.5).rgb,b-f0*(1.-a),k);
  col*=ombre;float ciel=1.-a;
  vec2 h=p-H-(Q==0?Z.xy:vec2(0));float r=length(h),th=atan(h.y,h.x);vec2 dr=h/max(r,1e-4);
  if(Q==0){
    float lum=dot(col,vec3(.3,.6,.1)),an=smoothstep(R*.86,R*1.02,r)*smoothstep(R*1.75,R*1.45,r);      // la lumiere tourne dans l'aureole
    float sc=pow(.5+.5*sin(th*3.-t*.75),3.)+.7*pow(.5+.5*sin(th*5.+t*.5),4.);
    col+=col*an*smoothstep(.55,.9,lum)*sc*.42*vec3(1.,.86,.6);
    float ry=ns(dr*4.5+vec2(t*.07,-t*.05))*ns(dr*9.+vec2(-t*.11,t*.06)+20.);                            // rayons
    float s1=.5+.5*sin(t*.62);
    col+=vec3(1.,.78,.46)*ry*exp(-r*1.9)*smoothstep(R*.9,R*2.2,r)*(.17+.13*s1)*(.30+.70*ciel);
    col+=vec3(1.,.74,.40)*exp(-r*r*16.)*(.010+.035*s1);
    float bt=pow(max(0.,sin(t*1.25)),6.)+.55*pow(max(0.,sin(t*1.25-.75)),6.);vec2 hc=p-P1-Z.xy;        // le coeur
    col+=vec3(1.,.82,.5)*exp(-dot(hc,hc)/(.0007+.0009*bt))*(.04+.34*bt);
    col*=1.-.30*smoothstep(.0,1.,S);
  }else if(Q==1){
    float s1=.5+.5*sin(t*.5);float ry=ns(dr*2.6+vec2(t*.05,0.))*ns(dr*5.5-vec2(0.,t*.07)+9.);
    col+=vec3(1.,.90,.74)*ry*exp(-r*2.0)*smoothstep(.03,.42,r)*(.26+.12*s1)*(.4+.6*ciel)*(1.-.5*smoothstep(.1,.9,S));
    float fr=smoothstep(.28,.6,b.r-b.b*1.5)*a;col+=b*fr*(.5+.5*sin(t*2.1+q.x*40.+q.y*25.))*.35;         // l'or du masque accroche la lumiere
    col*=1.-.35*smoothstep(.1,1.,S);
  }else{
    vec2 rl=h/R,dm=normalize(vec2(.86,-.50));float l=length(rl),lit=sqrt(e),soleil=smoothstep(1.015,.975,l),lune=smoothstep(1.03,.99,length(rl-dm*e*2.15));
    vec3 cs=col;cs=mix(cs,vec3(.90,.66,.40)+vec3(.08,.12,.12)*(1.-l),soleil*(1.-lune)*min(1.,e*30.));
    cs*=1.-.80*lune*(1.-soleil)*min(1.,e*5.);
    cs+=vec3(1.,.66,.36)*exp(-max(l-1.,0.)*1.8)*.17*lit*(1.-lune*.8);
    float fl=fb(dr*3.2+vec2(t*.09,-t*.07)),fi=ns(dr*13.+vec2(-t*.05,t*.04));                            // la couronne
    float co=smoothstep(.985,1.03,l)*exp(-max(l-1.,0.)*(2.4+2.2*fi))*pow(fl,1.6);cs+=vec3(1.,.72,.44)*co*1.05*(1.-lit*.8);
    float dia=smoothstep(0.,.05,e)*smoothstep(.22,.06,e);vec2 pd=rl+dm*.985;float ld=length(pd);          // l'anneau de diamant
    cs+=vec3(1.,.93,.80)*dia*(exp(-ld*ld*60.)*.85+exp(-ld*5.)*.28);
    col=mix(col,cs,ciel);col*=1.+.10*lit*a;
    float br=smoothstep(.13,.42,b.r-max(b.g*1.25,b.b*1.7))*smoothstep(.30,.16,length((q-K)*vec2(1.7,.95)))*a;   // les fissures de braise
    float pu=fb(q*13.+vec2(t*.12,t*.35));col+=(b*1.3+vec3(.22,.05,.01))*br*(pu*2.6-.75);
    vec2 oe=q-P2;col+=vec3(1.,.36,.08)*exp(-dot(oe,oe)/.00009)*(.35+.45*sin(t*1.7)*sin(t*.63));
    vec2 fr=q-P1;col+=vec3(1.,.70,.32)*exp(-dot(fr,fr)/.0011)*(.16+.14*sin(t*.9));
    col*=1.-.30*smoothstep(.2,1.,S);
  }
  o=vec4(clamp(col,0.,1.),1.);
}`;

  const REGLAGES = {       // W : ailes (ampleur, rythme, retard, frisson) ; L : tissus (ampleur, plis, vitesse) ; v : prise au vent
    ciel: { q: 0, W: [.050, .80, 1.7, .0011], L: [.010, 13, 1.1, 0], h: "halo" },
    chute: { q: 1, W: [.052, 1.55, 2.6, .0024], L: [.020, 15, 2.9, 0], h: "astre", v: .55 },
    eclipse: { q: 2, W: [.036, .62, 1.9, .0010], L: [.009, 12, 1.0, 0], h: "astre" },
    aile: { q: 0, W: [.026, .70, 1.6, .0012], L: [0, 1, 1, 0], h: "halo" }
  };
  const charge = async url => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url);
    const b = await r.blob();
    return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => createImageBitmap(b));
  };

  class Tableau {
    constructor(pic) {
      this.pic = pic; this.img = $("img", pic); this.sec = pic.parentElement; this.visible = false; this.nom = "";
      this.yeux = []; this.m = [0, 0]; this.reg = [0, 0]; this.e = 1;
      this.c = document.createElement("canvas"); this.c.className = "vie"; this.c.setAttribute("aria-hidden", "true"); pic.append(this.c);
      this.img.addEventListener("load", () => this.prepare());
      entre(this.sec, this);
      if (this.img.complete) this.prepare();
    }
    async prepare() {
      const nom = (/img\/([a-z-]+)\.webp/.exec(this.img.currentSrc) || [])[1];
      if (fige || !nom || nom === this.nom || !CFG.scenes[nom]) return;
      this.nom = nom; this.pret = false; this.c.classList.remove("la");
      const D = CFG.scenes[nom], g = REGLAGES[nom.replace(/-p$/, "")], u = f => CFG.base + f + (CFG.v && CFG.v[f] ? "?v=" + CFG.v[f] : "");
      try {
        const [b, f, c] = await Promise.all([charge(this.img.currentSrc), charge(u(`vie/${nom}-fond.webp`)), charge(u(`vie/${nom}-carte.webp`))]);
        if (nom !== this.nom) return;
        this.D = D; this.g = g; this.A = b.width / b.height; this.iw = b.width; this.ih = b.height;
        this.gl || this.ouvre();
        [b, f, c].forEach((im, i) => this.texture(i, im));
        this.reglage(); this.pret = true;
        if (!fige) { this.joue(T, .016); this.c.classList.add("la"); }
        reveille();
      } catch (e) { this.nom = nom; console.warn("Tableau fixe :", e.message); }
    }
    ouvre() {
      const gl = this.gl = this.c.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
      if (!gl) throw new Error("WebGL indisponible");
      const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const l = {}; this.u = n => (n in l ? l[n] : (l[n] = gl.getUniformLocation(p, n)));
      ["B", "F", "C"].forEach((n, i) => gl.uniform1i(this.u(n), i));
      this.c.addEventListener("webglcontextlost", e => { e.preventDefault(); this.pret = false; this.c.classList.remove("la"); });
    }
    texture(i, im) {
      const gl = this.gl; this.tx = this.tx || [];
      if (this.tx[i]) gl.deleteTexture(this.tx[i]);
      const x = this.tx[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, w] of [["MIN_FILTER", gl.LINEAR_MIPMAP_LINEAR], ["MAG_FILTER", gl.LINEAR], ["WRAP_S", gl.CLAMP_TO_EDGE], ["WRAP_T", gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], w);
      im.close && im.close();
    }
    reglage() {
      const { gl, u, D, g, A } = this, P = n => { const q = D.points[n]; return q ? [q[0] * A, q[1]] : [-9, -9]; };
      gl.uniform1f(u("A"), A); gl.uniform1i(u("Q"), g.q); gl.uniform4fv(u("W"), g.W); gl.uniform4fv(u("L"), g.L);
      gl.uniform2fv(u("K"), P("corps")); gl.uniform2fv(u("H"), P(g.h)); gl.uniform1f(u("R"), (D.rayons[g.h] || .1) * A);
      gl.uniform2fv(u("P1"), P(g.q ? "fruit" : "coeur")); gl.uniform2fv(u("P2"), P("oeil"));
      const Y = D.yeux.slice(0, 10), E = new Float32Array(40);
      this.yeux = Y.map((y, i) => { E.set([y[0] * A, y[1], y[2] * A, y[3]], i * 4); return { up: [y[4] * A, y[5]], o: y[6], k: 0, t: hz(1.2, 6), x: y[0] }; });
      gl.uniform1i(u("N"), Y.length); if (Y.length) gl.uniform4fv(u("E"), E);
      this.G = new Float32Array(40); this.vague = 5; this.taille = "";
    }
    // position (en fractions de l'image) d'un point de l'écran, en tenant compte du recadrage
    vers(x, y) {
      const r = this.c.getBoundingClientRect(), s = Math.max(r.width / this.iw, r.height / this.ih), op = (this.pos = this.pos || getComputedStyle(this.c).objectPosition.split(" ").map(v => parseFloat(v) / 100));
      return [(x - r.left - (r.width - this.iw * s) * op[0]) / (this.iw * s), (y - r.top - (r.height - this.ih * s) * op[1]) / (this.ih * s)];
    }
    mesure() {
      const r = this.c.getBoundingClientRect(), k = r.width + "x" + r.height + "x" + qualite;
      if (k === this.taille || !r.width) return;
      this.taille = k; this.pos = null;
      const s = Math.max(r.width / this.iw, r.height / this.ih) * Math.min(devicePixelRatio || 1, 1.5), w = Math.round(Math.min(this.iw, this.iw * s, innerWidth < 861 ? 900 : 1920) * qualite);
      this.c.width = w; this.c.height = Math.round(w / this.A); this.gl.viewport(0, 0, this.c.width, this.c.height);
    }
    joue(t, dt) {
      if (!this.pret) return;
      const { gl, u, g } = this; this.mesure();
      const r = this.sec.getBoundingClientRect(), S = clamp((innerHeight / 2 - (r.top + r.height / 2)) / innerHeight, -1, 1);
      const actif = t - souris.quand < 4 && !souris.doigt, k = 1 - Math.exp(-dt * 3.2);
      // la souris fait glisser le personnage devant son ciel ; sans souris, il flotte
      const mx = actif ? souris.x / innerWidth * 2 - 1 : Math.sin(t * .23) * .5, my = actif ? souris.y / innerHeight * 2 - 1 : Math.sin(t * .31) * .4;
      this.m[0] += (mx - this.m[0]) * k; this.m[1] += (my - this.m[1]) * k;
      gl.uniform1f(u("t"), t); gl.uniform1f(u("tv"), t + (TV - t) * (g.v || 1)); gl.uniform2f(u("V"), vent * (g.v || 1), rafale * (g.v || 1)); gl.uniform1f(u("S"), g.q === 0 ? clamp(-r.top / Math.max(1, r.height)) : S); gl.uniform2f(u("M"), this.m[0], this.m[1]);
      let z;
      if (g.q === 1) z = [Math.sin(t * .42) * .007 * (1 + .3 * vent) - this.m[0] * .006 + rafale * .007, Math.sin(t * .6) * .006 * (1 + .3 * vent) + S * .075, Math.sin(t * .37) * .022 * (1 + .25 * vent) + S * .13 + rafale * .010];      // il tombe avec le défilement
      else if (g.q === 2) z = [-this.m[0] * .006 + rafale * .003, Math.sin(t * .5) * .0035 * (1 + .4 * vent) - this.m[1] * .003, 0];
      else z = [-this.m[0] * .007 + rafale * .004, Math.sin(t * .55) * .006 * (1 + .3 * vent) - this.m[1] * .004, 0];
      gl.uniform3fv(u("Z"), z);
      if (g.q === 2) { const v = S < 0 ? lisse(-.10, -.62, S) : lisse(.42, .95, S); this.e += (v - this.e) * (1 - Math.exp(-dt * 2.2)); gl.uniform1f(u("e"), this.e < .002 ? 0 : this.e); }
      if (this.yeux.length) this.regarde(t, dt, actif);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    regarde(t, dt, actif) {
      const { gl, u, A } = this;
      if (actif || t - souris.quand < 2.5) { const p = this.vers(souris.x, souris.y); this.cible = [p[0] * A, p[1]]; }
      else if (!this.cible || t > this.change) { this.cible = [hz(.1, .9) * A, hz(.1, 1.1)]; this.change = t + hz(1.6, 4.2); }
      const k = 1 - Math.exp(-dt * 9);
      this.reg[0] += (this.cible[0] - this.reg[0]) * k; this.reg[1] += (this.cible[1] - this.reg[1]) * k;
      gl.uniform2fv(u("Y"), this.reg);
      if (t > this.vague) { this.vague = t + hz(9, 15); this.yeux.forEach(y => (y.t = t + Math.abs(y.x - .5) * 1.6)); }      // de temps en temps, une vague de paupières
      this.yeux.forEach((y, i) => {
        if (t > y.t + .46) y.t = t + hz(2.4, 8);
        const b = clamp((t - y.t) / .46), c = b <= 0 || b >= 1 ? 0 : b < .38 ? lisse(0, .38, b) : 1 - lisse(.45, 1, b);
        this.G.set([y.up[0], y.up[1], y.o, c], i * 4);
      });
      gl.uniform4fv(u("G"), this.G);
    }
  }

  // ---------- les plumes : blanches au ciel, noires chez les déchus, braises chez Lucifer ----------
  class Plumes {
    constructor(src) {
      this.c = document.createElement("canvas"); this.c.className = "plumes-vie"; this.c.setAttribute("aria-hidden", "true"); document.body.append(this.c);
      this.x = this.c.getContext("2d"); this.im = new Image(); this.src = src; this.visible = true; this.l = []; this.b = [];
      this.taille(); addEventListener("resize", () => this.taille()); acteurs.add(this);
    }
    taille() {
      const d = Math.min(devicePixelRatio || 1, 1.5); this.w = innerWidth; this.h = innerHeight; this.c.width = this.w * d; this.c.height = this.h * d; this.x.setTransform(d, 0, 0, d, 0, 0);
      if (this.large === this.w) return;
      this.large = this.w;
      this.n = Math.round((this.w < 861 ? 7 : 15) * (CFG.densite || 1)); this.l = Array.from({ length: this.n }, (_, i) => this.une(i, true));
    }
    une(i, partout) {
      const bord = this.w < 861 || Math.random() < .22 ? Math.random() : (i % 2 ? hz(0, .17) : hz(.83, 1)), z = hz(.45, 1);      // surtout dans les marges, pour ne pas gêner la lecture
      return { i, dx: 0, x: bord * this.w, y: partout ? hz(-.1, 1) * this.h : -70, z, s: lerp(20, 62, z * z) * (this.w < 861 ? .72 : 1), v: lerp(16, 38, z), p: hz(0, 6.28), r: hz(0, 6.28), vr: hz(-.35, .35), a: hz(18, 46), f: hz(.35, .8), im: (Math.random() * 4) | 0 };
    }
    joue(t, dt) {
      const { x, w, h } = this; x.clearRect(0, 0, w, h);
      if (!this.im.src) this.im.src = this.src;      // chargée au premier mouvement : rien à télécharger si tout est figé
      if (!this.im.naturalWidth) return;
      if (!this.rects || t > this.quand) { this.quand = t + .12; this.rects = $$(".titre, .tete, .txt, .lvs, .echelle, .poly, .build-in, .phead h1, .phead p, .ret, .note, .crumb, .rel h2, .fnav, .filters-in, .grid, .defs, .two, .three, .biblio, .blist, .recos, .foot-in").map(e => e.getBoundingClientRect()).filter(r => r.bottom > -40 && r.top < h + 40); }
      const N = this.noir || 0, c = this.im.naturalWidth / 4, hh = this.im.naturalHeight / 2, elan = clamp(vitesse * .22, -420, 420), pousse = (10 * vent + 88 * rafale) * (w < 861 ? .6 : 1);
      for (const p of this.l) {
        p.y += (p.v * (1 + N * .5) - elan * p.z - 20 * rafale * p.z) * dt; p.r += (p.vr * (1 + rafale * 1.4) + vitesse * .0005) * dt;
        p.dx += pousse * p.z * dt; if (p.x + p.dx > w + 110) { p.dx = -p.x - 90; p.y = hz(-.1, .8) * h; }      // sortie à droite, elle revient par la gauche
        const px = p.x + p.dx + Math.sin(TV * p.f + p.p) * p.a, tour = Math.cos(TV * p.f * 1.3 + p.p * 2);
        if (p.y > h + 80) Object.assign(p, this.une(p.i)); else if (p.y < -120) { Object.assign(p, this.une(p.i)); p.y = h + 60; }
        x.save(); x.translate(px, p.y); x.rotate(p.r + Math.sin(TV * p.f + p.p) * .5); x.scale(.28 + .72 * Math.abs(tour), 1);
        const gene = this.rects.some(r => px > r.left - 24 && px < r.right + 24 && p.y > r.top - 24 && p.y < r.bottom + 24);
        p.o = lerp(p.o ?? (gene ? .07 : 1), gene ? .07 : 1,1 - Math.exp(-dt * 6));
        const s = p.s, d = s * hh / c, al = lerp(.5, .95, p.z) * p.o;
        if (N < 1) { x.globalAlpha = al * (1 - N); x.drawImage(this.im, p.im * c, 0, c, hh, -s / 2, -d / 2, s, d); }
        if (N > 0) { x.globalAlpha = al * N; x.drawImage(this.im, p.im * c, hh, c, hh, -s / 2, -d / 2, s, d); }
        x.restore();
      }
      x.globalAlpha = 1; x.globalCompositeOperation = "lighter";
      if (this.braise > .05 && Math.random() < dt * 16 * this.braise) this.etincelle(hz(0, w * .62), h + 6, 0, hz(-70, -28), hz(3, 7), hz(.8, 2));
      this.b = this.b.filter(e => (e.q += dt) < e.d);
      for (const e of this.b) {
        e.x += (e.vx + Math.sin(t * 2 + e.y * .02) * 14 + 6 * vent + 46 * rafale) * dt; e.y += (e.vy - vitesse * .5) * dt; e.vy += e.g * dt;
        const k = e.q / e.d, al = Math.min(1, k * 8) * (1 - k) ** 1.2, g = x.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.s * 3.2);
        g.addColorStop(0, `rgba(255,${(214 - 90 * k) | 0},${(150 - 110 * k) | 0},${al})`); g.addColorStop(.28, `rgba(255,${(160 - 70 * k) | 0},70,${al * .34})`); g.addColorStop(1, "rgba(255,90,20,0)");
        x.fillStyle = g; x.fillRect(e.x - e.s * 3.2, e.y - e.s * 3.2, e.s * 6.4, e.s * 6.4);
      }
      x.globalCompositeOperation = "source-over";
    }
    etincelle(x, y, vx, vy, d, s, g = 0) { if (this.b.length < 160) this.b.push({ x, y, vx, vy, d, s, g, q: 0 }); }
    gerbe(r) { for (let i = 0; i < 26; i++) this.etincelle(hz(r.left + 10, r.right - 10), hz(r.top + 6, r.bottom - 6), hz(-60, 60), hz(-120, -20), hz(.7, 1.7), hz(.8, 2.1), 60); }
  }

  // ---------- la lumière derrière les vitraux ----------
  function vitraux(plumes) {
    const vus = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      vus.unobserve(e.target); e.target.classList.add("vu");
    }), { threshold: 0, rootMargin: "0px 0px -22% 0px" });
    $$(".lvs").forEach(l => {
      $$("li", l).forEach((li, i) => li.style.setProperty("--i", i));
      vus.observe(l);
      const dechus = !!l.closest(".chute"), lum = document.createElement("span");
      if (!dechus) { lum.className = "lanterne"; lum.setAttribute("aria-hidden", "true"); l.append(lum); }
      entre(l, { visible: false, x: 50, y: 50, joue(t, dt) {
        const r = l.getBoundingClientRect(), actif = t - souris.quand < 3 && !souris.doigt;
        // la lanterne suit la souris ; sur téléphone, elle suit le défilement
        const X = actif ? souris.x - r.left : r.width * (.5 + .42 * Math.sin(t * .33 + r.width)), Y = actif ? souris.y - r.top : innerHeight * .5 - r.top, k = 1 - Math.exp(-dt * 5);
        this.x += (X - this.x) * k; this.y += (Y - this.y) * k;
        if (!dechus) lum.style.transform = `translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px)`;
        else if (vent > .02) l.style.setProperty("--balance", (Math.sin(TV * 1.5) * (.35 * vent + .65 * rafale)).toFixed(3));
        if (dechus) l.style.setProperty("--fuite", lisse(.42, -.05, r.bottom / innerHeight).toFixed(3));
      } });
    });
    new MutationObserver(ms => ms.forEach(m => {
      const b = m.target, av = /(^| )on( |$)/.test(m.oldValue || ""), on = b.classList.contains("on");
      if (!b.matches(".lv") || av === on || !b._pret) return;
      b.classList.remove("embrase");
      if (on && !fige) { void b.offsetWidth; b.classList.add("embrase"); const r = b.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { plumes.gerbe(r); reveille(); } }
    })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    requestAnimationFrame(() => requestAnimationFrame(() => $$(".lv").forEach(b => (b._pret = true))));
  }

  // ---------- la descente, l'échelle, la rosace ----------
  function descente(plumes) {
    const ciel = $(".ciel"), desc = $(".desc"), chute = $(".chute"), fruit = $(".fruit"), remonte = $(".remonter"), perdu = $(".autel.t-D, .autel.t-X"),      // sur la fiche d'un déchu ou d'un fruit défendu, les plumes sont noires
       ech = $(".echelle"), li = ech ? $$(":scope > li", ech) : [];
    const haut = el => el.getBoundingClientRect().top;
    const vu = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add("vu"), vu.unobserve(e.target))), { threshold: .35 });
    $$(".volet, .rosace").forEach(e => vu.observe(e));
    $$(".volet").forEach((e, i) => e.style.setProperty("--v", i));
    acteurs.add({ visible: true, joue() {
      const H = innerHeight, f = chute ? lisse(H * 1.6, H * .25, haut(chute)) : 0, r = remonte ? lisse(H * .9, H * .1, haut(remonte)) : 0, b = fruit ? lisse(H * .8, H * .2, haut(fruit)) * (1 - r) : 0;
      plumes.noir = perdu ? 1 : f * (1 - r); plumes.braise = perdu && perdu.matches(".t-X") ? .45 : b;
      if (ciel && desc) { const j = (1 - .85 * lisse(-H * .5, -H * 2.4, haut(ciel))).toFixed(2); if (j !== this.j) desc.style.setProperty("--jour", this.j = j); }
      if (ech) {
        const R = ech.getBoundingClientRect(), k = clamp((H * .66 - R.top) / R.height);
        ech.style.setProperty("--monte", k.toFixed(4)); li.forEach(x => x.classList.toggle("allume", x.offsetTop + 34 < k * R.height));
      }
    } });
  }

  // ---------- marche / arrêt ----------
  const boutons = [];
  function etat() {
    racine.classList.toggle("anime", !fige); racine.classList.toggle("fige", fige);
    boutons.forEach(b => { b.textContent = fige ? "Relancer les animations" : "Figer les animations"; b.setAttribute("aria-pressed", fige); });
    tableaux.forEach(x => { x.c.classList.toggle("la", !fige && !!x.pret); x.prepare(); });
    reveille();
  }
  const tableaux = [];
  window.BUFFVIE = { bouton(b) { boutons.push(b); b.addEventListener("click", () => { fige = !fige; try { localStorage.setItem("buff.fige", fige ? "1" : "0"); } catch (e) { /* rien */ } etat(); }); etat(); } };

  const plumes = new Plumes(CFG.base + "vie/plumes.webp" + (CFG.v && CFG.v["vie/plumes.webp"] ? "?v=" + CFG.v["vie/plumes.webp"] : ""));
  $$("picture").forEach(p => { if (/\/(ciel|chute|eclipse|aile)(-p)?\.webp/.test($("img", p).getAttribute("src"))) tableaux.push(new Tableau(p)); });
  vitraux(plumes); descente(plumes); etat();
  $$("[data-fige]").forEach(b => { b.hidden = false; window.BUFFVIE.bouton(b); });
})();
