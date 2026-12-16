// Render layers behind and above the HTML table. Cards and text stay in HTML, so they remain sharp and accessible.
//   #gl  (behind): a table of basalt and dull steel, lit softly from above, plus the blood inside each medallion.
//   #px  (above): blood, sparks, ash and dust, instanced, at most Px.MAX at once; hidden when nothing is alive.
// No WebGL2, "Simple" graphics or a lost context: <html> loses the "gl" class and the CSS table takes over.
const GLX = {
  noise: `float h1(vec2 p,vec2 r){p=mod(p,r);p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
float vn(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i,r),h1(i+vec2(1,0),r),f.x),mix(h1(i+vec2(0,1),r),h1(i+vec2(1),r),f.x),f.y);}
float fbm(vec2 u,vec2 f,int n){float s=0.,a=.5,t=0.;for(int i=0;i<n;i++){s+=a*vn(u*f,f);t+=a;a*=.5;f*=2.;}return s/t;}`,
  pbr: `const float PI=3.14159;
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float a=r*r,a2=a*a,nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(dot(N,V),.04),d=nh*nh*(a2-1.)+1.,k=(r+1.)*(r+1.)/8.;return a2/(PI*d*d)*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 fres(vec3 f0,vec3 V,vec3 L){float c=1.-max(dot(V,normalize(V+L)),0.);return f0+(1.-f0)*c*c*c*c*c;}
vec3 tone(vec3 x){x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}`,
  full: `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0,1);}`,
  quad: `#version 300 es
uniform vec2 R;uniform vec4 B;out vec2 u;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=c*1.55;vec2 p=B.xy+u*B.zw;gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);}`
};
// Materials are computed once into tiling textures: normal.xy, tone, height.
GLX.bake = `#version 300 es
precision highp float;uniform int K;uniform float Z;out vec4 o;${GLX.noise}
float H(vec2 u,out float t){if(K==0){float crush=fbm(u,vec2(5,4),5),nap=vn(u*vec2(150,60),vec2(150,60))*.6+vn(u*vec2(340,340),vec2(340))*.4;
vec2 q=u*vec2(7,4);float g=cos(6.2832*q.x)+cos(6.2832*q.y)+.35*cos(12.566*(q.x+q.y))+.35*cos(12.566*(q.x-q.y)),mo=smoothstep(.75,.9,g)-smoothstep(1.5,1.65,g)*.7+.6*(1.-smoothstep(.04,.14,abs(g+.35)));t=clamp(.18+crush*.8+(nap-.5)*.34+mo*.022,0.,1.);return crush*.42+nap*.035;}
float w=fbm(u,vec2(2,9),5),ring=.5+.5*sin((u.y*14.+w*5.)*6.2832),pore=smoothstep(.62,.9,vn(u*vec2(14,300),vec2(14,300)));t=clamp(ring*.35+w*.65-pore*.35,0.,1.);return w*.12+ring*.012-pore*.03;}
void main(){vec2 u=gl_FragCoord.xy/Z;float e=1./Z,t,x;float h=H(u,t),hx=H(u+vec2(e,0),x),hy=H(u+vec2(0,e),x);vec2 n=clamp(vec2(h-hx,h-hy)*Z*(K==0?.085:.11),-1.,1.);o=vec4(n*.5+.5,t,h);}`;
GLX.table = `#version 300 es
precision highp float;uniform vec2 R;uniform float S,P,T,F,M,U;uniform vec4 C,A;uniform vec3 O;uniform sampler2D V0,W0;out vec4 o;${GLX.pbr}
vec2 pl(vec2 p){float t=1.-p.y/R.y;return vec2((p.x-.5*R.x)*(1.+P*t)+.5*R.x,R.y-(R.y-p.y)*(1.+P*.8*t));}
float box(vec2 p,vec2 c,vec2 b,float r){vec2 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float ln(float d,float w){return smoothstep(w,w*.35,abs(d));}
float rose(vec2 q){float r=length(q),a=atan(q.y,q.x),v=0.;if(r>1.08)return 0.;v=max(ln(r-1.02,.012),ln(r-.94,.007));v=max(v,ln(r-.30,.008));v=max(v,ln(r-.12,.008));float n=12.,h=6.28318/n,b=mod(a+h*.5,h)-h*.5;vec2 c=r*vec2(cos(b),sin(b));v=max(v,ln(length(c-vec2(.74,0.))-.168,.008)*step(.3,r));v=max(v,ln(length(c-vec2(.74,0.))-.085,.006));float b2=mod(a,h)-h*.5;vec2 e=r*vec2(cos(b2),sin(b2));v=max(v,ln(e.y,.006)*step(.30,r)*step(r,.60));v=max(v,ln(length(e-vec2(.45,0.))-.085,.005));float b3=mod(a,6.28318/6.)-6.28318/12.;vec2 g=r*vec2(cos(b3),sin(b3));v=max(v,ln(length(g-vec2(.205,0.))-.07,.006));return v;}
void main(){vec2 s=vec2(gl_FragCoord.x,S*R.y-gl_FragCoord.y)/S,p=pl(s);float top=-R.y*P*.8;
vec2 a=vec2(M,top+M*1.5),b=vec2(R.x-M,R.y+90.);float d=box(p,(a+b)*.5,(b-a)*.5,M>12.?64.:34.);
float far=length((s-O.xy)/vec2(R.x*.36,R.y*.34)),blur=F*smoothstep(.7,1.9,far)*3.2;
vec3 N,al,f0;float r,sh=0.;float bw=2.;
if(d<-bw){vec4 m=texture(V0,p/620.,blur);float rs=min(R.x*.40,R.y*.43);vec2 rq=(p-vec2(R.x*.5,R.y*.44))/rs;float ro=rose(rq)*(.55+.45*m.z),re=rose(rq+vec2(0.,1.6/rs));N=vec3((m.xy*2.-1.)*1.15+vec2(0.,(ro-re)*.9),1);float worn=smoothstep(.55,.85,texture(V0,p/1900.).w);al=lin(mix(vec3(.262,.026,.044),vec3(.235,.060,.056),worn*.6))*(.20+1.5*m.z*m.z)*(1.-.42*ro);r=.9;f0=vec3(.02);sh=.30+.85*m.z+ro*.55;float lip=smoothstep(-bw-26.,-bw,d);al*=1.-.72*lip;sh*=1.-.8*lip;}
else if(d<bw){float q=d/bw;vec2 g=vec2(dFdx(d),-dFdy(d));g=normalize(g+1e-5);vec4 m=texture(W0,p/300.);N=vec3(g*q*1.1+(m.xy*2.-1.)*.35,1);al=vec3(0);f0=lin(vec3(.74,.60,.36))*(.5+.5*m.z);r=.36+.30*(1.-m.z);}
else{vec4 m=texture(W0,p.yx/vec2(540.),blur);if(abs(p.x-.5*R.x)<.5*R.x-M-20.)m=texture(W0,p/540.,blur);N=vec3((m.yx*2.-1.)*.8,1);al=lin(vec3(.215,.098,.072))*(.16+1.4*m.z);r=.36+.28*(1.-m.z);f0=vec3(.04);al*=smoothstep(bw-1.,bw+12.,d)*.75+.25;}
N=normalize(N);vec3 Vw=normalize(vec3((.5*R.x-p.x)/R.x*.7,(R.y*1.05-p.y)/R.y*.75,1.1));
vec3 c=al*vec3(.20,.15,.15);vec2 cp=pl(C.xy);
vec3 Lp[3]=vec3[3](vec3(cp-p,C.z),vec3(R.x*.5-p.x,top-160.-p.y,620.),vec3(pl(A.xy)-p,130.));
vec3 Lc[3]=vec3[3](vec3(1.,.80,.60)*C.w*5.4,vec3(.78,.46,.44)*2.5,vec3(1.,.05,.07)*A.z*9.);float Lr[3]=float[3](R.y*.36,R.y*.9,150.);
for(int i=0;i<3;i++){float q=length(Lp[i]);vec3 L=Lp[i]/q;float at=1./(1.+pow(q/Lr[i],2.6)),nl=max(dot(N,L),0.);vec3 E=Lc[i]*at;vec3 Fz=fres(f0,Vw,L);
c+=E*nl*(al/PI*(1.-Fz)+Fz*ggx(N,Vw,L,r));if(sh>0.){float nh=max(dot(N,normalize(Vw+L)),0.),sn=sqrt(max(1.-nh*nh,0.));c+=E*nl*lin(vec3(.46,.12,.15))*sh*pow(sn,1.7)*.11;}}
if(d>-bw&&d<bw){float g=exp(-pow((s.x/R.x-U*1.3+.15)*9.,2.))*step(.001,U)*step(U,.999);c+=f0*(.05+g*1.6);}
c*=mix(1.,mix(1.12,.42,smoothstep(.55,1.7,far)),F);vec2 v=s/R-.5;c*=1.-.54*smoothstep(.22,.74,length(v*vec2(1.,1.05)));
o=vec4(tone(c*1.25)+(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/190.,1);}`;
// Medallion: knurled brass ring, glass cabochon, blood with a moving surface.
GLX.gem = `#version 300 es
precision highp float;in vec2 u;uniform float T,S;uniform vec4 C,G,B;uniform vec3 E;out vec4 o;${GLX.noise}${GLX.pbr}
void main(){float r=length(u),px=1.6/(B.z*S);vec3 Lp=vec3((C.xy-B.xy)/B.zw,C.z/B.z);vec3 L=normalize(Lp),Mo=normalize(vec3(.35,-1.,.9)),V=vec3(0,0,1);float ci=C.w*(1.15/(1.+dot(Lp.xy,Lp.xy)/420.));
vec3 c=vec3(0);float al=0.;vec2 so=u-normalize(-Lp.xy+vec2(0,.001))*.10-vec2(0,.05);al=.75*smoothstep(1.5,.98,length(so));
if(r<1.17+px){float ring=smoothstep(1.17+px,1.17-px,r);vec3 m;
if(r>1.){float t=clamp((r-1.085)/.085,-1.,1.),an=atan(u.y,u.x),k=sin(an*64.)*.05*smoothstep(.9,.2,abs(t));vec2 ra=u/r,ta=vec2(-ra.y,ra.x);vec3 N=normalize(vec3(ra*t*1.1+ta*k,sqrt(max(1.-t*t,.05))));vec3 f0=lin(vec3(.76,.62,.38))*(.75+.35*vn(u*9.+G.w*7.,vec2(99)));float ro=.33;
m=f0*(.06+.10*smoothstep(.2,-.9,N.y))+fres(f0,V,L)*ggx(N,V,L,ro)*max(dot(N,L),0.)*vec3(1.,.84,.64)*ci*2.6+f0*ggx(N,V,Mo,ro)*max(dot(N,Mo),0.)*vec3(.75,.50,.45)*1.1;m*=.35+.65*smoothstep(1.,1.03,r);}
else{float z=sqrt(max(1.-r*r,0.));vec3 N=vec3(u,z);vec2 q=u*(1.-.16*z);float x=q.x,w=(1.-x*x),sl=1.-2.*G.x+G.y*x+w*(.030*sin(x*4.+T*1.25+G.w*9.)+.018*sin(x*9.-T*1.9+G.w*4.))*(1.+abs(G.z)*5.),hh=.17*sqrt(max(w,0.))*smoothstep(0.,.12,G.x),de=q.y-sl;
float film=fbm(vec2(u.x*.55+.5,u.y*.10-T*.004+G.w*.3),vec2(9),3);m=vec3(.020,.008,.010)+lin(vec3(.36,.04,.07))*smoothstep(.45,.75,film)*.35*z;
if(G.x>.01){if(de>-hh&&de<=0.){float f=-de/hh;m=lin(vec3(.42,.06,.09))*(.35+.4*ci)+vec3(1.,.6,.5)*pow(max(1.-abs(x-L.x*.55)*1.8,0.),5.)*.20*ci*smoothstep(1.,.3,f)*smoothstep(0.,.3,f);}
else if(de>0.){float sw=fbm(q*.22+vec2(T*.006,-T*.004)+G.w,vec2(9),3),th=z*1.3+.15;vec3 ab=exp(-vec3(1.55,6.5,5.4)*(th*.62+de*.75));vec3 gl=vec3(.74,.22,.20)*(.12+1.15*sw*sw);m=gl*ab*(.75+.75*ci*max(.35+.65*dot(normalize(vec3(u.xy,.5)),-vec3(L.xy,-.2)),0.));m+=lin(vec3(.72,.14,.16))*exp(-de*30.)*(.3+.35*ci);
for(int i=0;i<4;i++){float s=float(i)*1.7+G.w*5.,c2=fract(T*(.055+.013*float(i))+s*.37),y=mix(.92,sl+.03,c2);vec2 bp=vec2(sin(s*4.1)*.5+sin(T*.9+s)*.03,y);float bd=length(q-bp)/(.022+.018*fract(s*3.3));m+=lin(vec3(.75,.25,.25))*smoothstep(1.,.75,bd)*smoothstep(.35,1.,bd)*.55*step(abs(bp.x),sqrt(max(1.-y*y,0.))-.1);}}}
m+=vec3(1.,.12,.10)*E.x*(.5*z+.1);float fr=pow(1.-z,3.);m=m*(1.-fr*.75)+vec3(.30,.40,.58)*fr*smoothstep(.3,-1.,u.y)*.26+vec3(.7,.62,.6)*fr*max(dot(u,normalize(L.xy+1e-4)),0.)*.35*ci;
vec3 Ng=normalize(vec3(u*.92,z+.12));m+=vec3(1.,.83,.66)*ggx(Ng,V,normalize(vec3(L.xy*.3+vec2(-.45,-.85),.34)),.16)*.026*ci+vec3(.7,.83,1.)*ggx(Ng,V,normalize(vec3(.8,-.8,.3)),.16)*.014;m*=smoothstep(1.,.93,r)*.75+.25;}
m*=E.y;c=mix(c,tone(m*1.3),ring);al=mix(al,1.,ring);c*=ring;}
o=vec4(c*1.,al);}`;
GLX.pv = `#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec2 R;out vec2 u;flat out vec4 k;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=c;k=b;vec2 e=c*a.z*vec2(b.x,1.);float s=sin(a.w),q=cos(a.w);vec2 p=a.xy+vec2(e.x*q-e.y*s,e.x*s+e.y*q);gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);}`;
GLX.pf = `#version 300 es
precision highp float;in vec2 u;flat in vec4 k;out vec4 o;void main(){float r=length(u);if(r>1.)discard;float e=smoothstep(1.,.72,r);vec3 c;float a=k.z*e;
if(k.y<.5){float z=sqrt(1.-r*r);c=mix(vec3(.16,.005,.02),vec3(.62,.05,.09),z)*(.6+.4*z);c+=vec3(1.,.75,.68)*pow(max(dot(vec3(u,z),normalize(vec3(-.45,-.6,.75))),0.),26.)*.85;}
else if(k.y<1.5){float g=exp(-r*r*5.);c=mix(vec3(.86,.46,.22),vec3(1.,.93,.80),g);a=k.z*g;o=vec4(c*a,a*.25);return;}
else if(k.y<2.5){c=vec3(.52,.50,.50)*(.7+.3*k.w);a*=.8;}else{c=vec3(.70,.70,.71);a=k.z*exp(-r*r*3.)*.55;}o=vec4(c*a,a);}`;

const Stage = {
  ok: false, q: 1, gems: [], st: new Map(), cand: { x: 0, y: 0, tx: 0, ty: 0, i: 1 }, foc: 0, atk: [0, 0, 0], pu: 1, t: 0, last: 0, slow: 0, fast: 0, n: 0, ms: 0,
  want() { return S.gfx !== 'simple'; },
  prog(gl, v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); gl.deleteShader(h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; },
  canvas(id, before) { const c = Object.assign(document.createElement('canvas'), { id, ariaHidden: 'true' }); before ? document.body.insertBefore(c, $('#app')) : document.body.appendChild(c); return c; },
  init() {
    if (this.ok || this.bad || !this.want()) return this.ok;
    try {
      const c = this.c ||= this.canvas('gl', 1), gl = this.gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) throw Error('WebGL2 not available');
      if (!c._h) { c._h = 1; c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.off(); }); c.addEventListener('webglcontextrestored', () => this.sync()); }
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); this.T = this.prog(gl, GLX.full, GLX.table); this.G = this.prog(gl, GLX.quad, GLX.gem); this.K = GLX.key && Key.img ? this.prog(gl, GLX.full, GLX.key) : null; if (this.K) Key.tex(gl);
      const b = this.prog(gl, GLX.full, GLX.bake), Z = 1024, fb = gl.createFramebuffer(); gl.useProgram(b.p); gl.uniform1f(b.u.Z, Z); const an = gl.getExtension('EXT_texture_filter_anisotropic');
      this.tx = [0, 1].map(k => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, Z, Z); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, Z, Z); gl.uniform1i(b.u.K, k); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.generateMipmap(gl.TEXTURE_2D); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, p, v); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteProgram(b.p); this.ok = true; this.size = ''; document.documentElement.classList.add('gl');
    } catch (e) { console.warn('stage:', e.message || e); this.off(); this.bad = !this.gl?.isContextLost?.(); } return this.ok;
  },
  off() { this.ok = false; document.documentElement.classList.remove('gl'); if (this.c) this.c.style.display = 'none'; },
  // Called after every HTML render: reads what the table shows and wakes the loop.
  sync() {
    const m = $('.mesa') || $('.intro') || $('#app>main'); if (!m || !this.want()) { if (this.ok && !this.want()) this.off(); else if (this.c) this.c.style.display = 'none'; this.on = false; return; } if (!this.init()) return; this.c.style.display = 'block'; this.on = true;
    const W = innerWidth, H = innerHeight, gate = !m.classList.contains('mesa') || m.classList.contains('gate'); this.gate = gate; this.gems = gate ? [] : [...m.querySelectorAll('.gem')];
    const cur = (!gate && G && Table.med(G.cur?.i)) || null, r = cur?.getBoundingClientRect(), c = this.cand, bx = W * .5, by = H * (gate ? .30 : .42); c.tx = r ? bx + (r.left + r.width / 2 - bx) * .62 : bx; c.ty = r ? by + (r.top + r.height / 2 - by) * .62 : by; if (!c.x) { c.x = c.tx; c.y = c.ty; }
    const sx = Math.round((W / 2 - c.tx) / W * 14), sy = Math.round(5 + (H / 2 - c.ty) / H * 8), k = sx + ',' + sy; if (k !== this.sh) { this.sh = k; document.documentElement.style.setProperty('--shx', sx + 'px'); document.documentElement.style.setProperty('--shy', sy + 'px'); }
    this.focT = !gate && m.classList.contains('focus') && W > 820 ? 1 : 0; const f = $('.arc')?.getBoundingClientRect(); this.fo = f ? [f.left + f.width / 2, f.top + f.height / 2] : this.fo || [W / 2, H / 2];
    const at = gate ? null : Table.atk, t = at ? (at.m && Table.slot(at.m.u) || Table.med(at.p.i))?.getBoundingClientRect() : null; if (t) { this.atk[0] = t.left + t.width / 2; this.atk[1] = t.top + t.height / 2; } this.atkT = t ? 1 : 0;
    if (!gate && G && this.ph !== G.phase) { this.ph = G.phase; if (Motion.on()) this.pu = 0; } this.dirty = 2; this.wake();
  },
  kick(i, n) { const s = this.st.get(+i); if (s) { s.v += (n > 0 ? 1 : -1) * Math.min(5, 1.4 + Math.abs(n) * .7); s.h = n > 0 ? s.h : 1; } this.wake(); },
  wake() { if (!this.raf && !document.hidden) { this.last = 0; this.raf = requestAnimationFrame(t => this.tick(t)); } },
  tick(now) {
    this.raf = 0; const dt = Math.min(.05, this.last ? (now - this.last) / 1000 : .016), raw = this.last ? now - this.last : 16; this.last = now; const live = !Motion.calm(), px = Px.step(dt); let go = px;
    if (this.on && this.ok && !document.hidden) {
      const busy = this.move(dt, live); this.n++; if (this.dirty > 0 || busy || (live && this.n % 2 === 0)) { const t = performance.now(); this.draw(); this.ms += (performance.now() - t - this.ms) * .05; if (this.dirty > 0) this.dirty--; }
      go ||= live || busy || this.dirty > 0;
      // Steps the resolution down on slow machines; if that is not enough, the table stops animating by itself.
      if (live && raw < 400 && SPEED[S.speed][1] > 0) { if (raw < 19) { if (++this.fast > 900 && this.q < 1) { this.q += .25; this.fast = 0; this.dirty = 2; } } else this.fast = 0; this.slow = raw > 27 ? this.slow + 1 : Math.max(0, this.slow - .5); if (this.slow > 50) { this.slow = 0; if (this.q > .5) { this.q -= .25; this.dirty = 2; } } }
    } if (go) this.raf = requestAnimationFrame(t => this.tick(t));
  },
  move(dt, live) {
    const c = this.cand, e = live ? 1 - Math.exp(-dt * 3.2) : 1, dx = c.tx - c.x, dy = c.ty - c.y; c.x += dx * e; c.y += dy * e; if (live) this.t += dt; const t = this.t; c.i = live ? .93 + .045 * Math.sin(t * 7.3 + Math.sin(t * 2.1) * 2) + .03 * Math.sin(t * 13.7) * Math.sin(t * .9) : .95;
    const f = live ? 1 - Math.exp(-dt * 5) : 1; this.foc += ((this.focT || 0) - this.foc) * f; this.atk[2] += ((this.atkT || 0) - this.atk[2]) * f; if (this.pu < 1) this.pu = live ? Math.min(1, this.pu + dt / .9) : 1; let busy = Math.abs(dx) + Math.abs(dy) > 2 || this.pu < 1 || Math.abs(this.foc - (this.focT || 0)) > .02 || Math.abs(this.atk[2] - (this.atkT || 0)) > .02;
    if (this.gate && this.K && Key.step(dt, live)) busy = true;
    for (const g of this.gems) {
      const i = +g.dataset.med, p = G?.ps[i]; if (!p) continue; const pool = UI.held[i] ?? p.pool, l = p.out ? 0 : Math.min(.94, .10 + pool / 34 * .84); let s = this.st.get(i); if (!s) this.st.set(i, s = { l, w: 0, a: 0, v: 0, h: 0 });
      if (!live) { Object.assign(s, { l, w: 0, a: 0, v: 0, h: 0 }); continue; } const d = l - s.l; if (Math.abs(d) > .012 && Math.abs(s.v) < .6) s.v += Math.sign(d) * .12; s.w += (d * 46 - s.w * 8.5) * dt; s.l += s.w * dt; s.v += (-s.a * 70 - s.v * 2.6) * dt; s.a += s.v * dt; s.a = Math.max(-.5, Math.min(.5, s.a)); s.h *= Math.exp(-dt * 4.5); if (Math.abs(d) > .004 || Math.abs(s.v) > .06 || s.h > .03) busy = true;
    } return busy;
  },
  draw() {
    const gl = this.gl, W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, W > 820 ? 1.5 : 1.75) * this.q, w = Math.round(W * k), h = Math.round(H * k), z = w + 'x' + h; if (z !== this.size) { this.size = z; this.c.width = w; this.c.height = h; } const s = w / W, c = this.cand, wide = W > 820;
    gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); if (this.gate && this.K) return Key.draw(gl, W, H, s); let { p, u } = this.T; gl.useProgram(p); gl.uniform2f(u.R, W, H); gl.uniform1f(u.S, s); gl.uniform1f(u.P, wide ? .085 : 0); gl.uniform1f(u.F, this.foc); gl.uniform1f(u.M, wide ? 15 : 5); gl.uniform1f(u.U, this.pu); gl.uniform4f(u.C, c.x, c.y, wide ? Math.min(W, H) * .30 + 40 : 230, c.i * (wide ? 1 : .62)); gl.uniform4f(u.A, ...this.atk, 0); gl.uniform3f(u.O, ...this.fo, 0); gl.uniform1i(u.V0, 0); gl.uniform1i(u.W0, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!this.gems.length) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ({ p, u } = this.G); gl.useProgram(p); gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, this.t); gl.uniform1f(u.S, s); gl.uniform4f(u.C, c.x, c.y, wide ? Math.min(W, H) * .30 + 40 : 230, c.i * (wide ? 1 : .62));
    for (const g of this.gems) { const r = g.getBoundingClientRect(), m = this.st.get(+g.dataset.med), dry = g.classList.contains('dry'); if (!m || !r.width || r.right < -40 || r.left > W + 40) continue; gl.uniform4f(u.B, r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2); gl.uniform4f(u.G, dry ? 0 : m.l, m.a, m.v, +g.dataset.med * .37 + .11); gl.uniform3f(u.E, m.h, dry ? .4 : 1, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
};

const Px = {
  MAX: 150, l: [], ok: false,
  init() {
    if (this.ok || this.bad) return this.ok; try {
      const c = this.c ||= Stage.canvas('px'), gl = this.gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) throw Error('WebGL2 not available'); if (!c._h) { c._h = 1; c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; this.l = []; }); }
      this.P = Stage.prog(gl, GLX.pv, GLX.pf); gl.bindVertexArray(gl.createVertexArray()); this.d = new Float32Array(this.MAX * 8); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.ok = true;
    } catch (e) { console.warn('particles:', e.message || e); this.bad = true; } return this.ok;
  },
  can() { return Stage.ok && Motion.on() && this.init(); },
  add(p) { if (this.l.length < this.MAX) this.l.push({ t: 0, vx: 0, vy: 0, g: 0, drag: 0, k: 0, s: 4, life: .6, sd: Math.random(), dl: 0, ...p }); Stage.wake(); },
  burst(kind, x, y, n, o = {}) { const K = { blood: { k: 0, v: 230, g: 900, s: 5, life: .55, up: 120 }, spark: { k: 1, v: 420, g: 520, s: 4.5, life: .38, up: 60, drag: 2.5 }, ash: { k: 2, v: 46, g: -46, s: 3.4, life: 1.1, up: 8, drag: 1.2, w: 1 }, dust: { k: 3, v: 85, g: -8, s: 7, life: .5, up: 12, drag: 4 } }[kind]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = K.v * (.35 + Math.random() * .75); this.add({ k: K.k, x: x + (Math.random() - .5) * (o.w || 0), y: y + (Math.random() - .5) * (o.h || 0), vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v - K.up, g: K.g, drag: K.drag || 0, s: K.s * (.55 + Math.random() * .8), life: K.life * (.7 + Math.random() * .5), w: K.w }); } },
  // Blood stream on a curve. The promise settles when the first drop lands, by clock, so a hidden tab never stalls the match.
  flow([x0, y0], [x1, y1], n = 40, ms = 900) {
    const cx = (x0 + x1) / 2 + (y1 - y0) * .22, cy = Math.min(y0, y1) + Math.abs(y1 - y0) * .35 - 70, d = ms * .68; for (let i = 0; i < n; i++) { const b = (Math.random() - .5) * 26 * (i ? 1 : 0); this.add({ k: 0, c: [x0, y0, cx + b * 2, cy + b, x1 + b * .35, y1 + (Math.random() - .5) * 12], x: x0, y: y0, s: i ? 2.6 + Math.random() * 4.6 : 8.5, life: d / 1000, dl: i / n * ms * .32 / 1000 }); } return new Promise(r => setTimeout(r, d));
  },
  ease(x) { let t = x; for (let i = 0; i < 5; i++) { const u = 1 - t, f = 3 * u * u * t * .5 + 3 * u * t * t * .2 + t * t * t - x, g = 3 * u * u * .5 + 6 * u * t * (.2 - .5) + 3 * t * t * .8; t -= f / (g || 1); } return 3 * (1 - t) * t * t + t * t * t; },
  step(dt) {
    if (!this.ok || !this.l.length) { if (this.vis) { this.vis = false; this.c.style.display = 'none'; } return false; } const gl = this.gl, W = innerWidth, H = innerHeight, s = Math.min(devicePixelRatio || 1, 2) * Stage.q, d = this.d; let n = 0; if (!this.vis) { this.vis = true; this.c.style.display = 'block'; }
    this.l = this.l.filter(p => { if (p.dl > 0) { p.dl -= dt; return true; } p.t += dt; const a = p.t / p.life; if (a >= 1) return false; let st = 1, an = 0, al = Math.min(1, (1 - a) * 3), z = p.s;
      if (p.c) { const c = p.c, e = this.ease(a), u = 1 - e, ox = p.x, oy = p.y; p.x = u * u * c[0] + 2 * u * e * c[2] + e * e * c[4]; p.y = u * u * c[1] + 2 * u * e * c[3] + e * e * c[5]; const v = Math.hypot(p.x - ox, p.y - oy) / Math.max(dt, .004); an = Math.atan2(p.y - oy, p.x - ox); st = 1 + Math.min(1.5, v / 1300); al = Math.min(1, a * 9) * Math.min(1, (1 - a) * 12); }
      else { p.vy += p.g * dt; const q = Math.exp(-p.drag * dt); p.vx *= q; p.vy *= q; p.x += p.vx * dt + (p.w ? Math.sin(p.t * 5 + p.sd * 9) * .5 : 0); p.y += p.vy * dt; if (p.k < 2) { an = Math.atan2(p.vy, p.vx); st = 1 + Math.min(p.k ? 5 : 1.2, Math.hypot(p.vx, p.vy) / (p.k ? 80 : 420)); } if (p.k === 1) z *= 1 - a * .6; }
      d.set([p.x, p.y, z, an, st, p.k, al, p.sd], n++ * 8); return true; });
    const w = Math.round(W * s), h = Math.round(H * s); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (n) { gl.useProgram(this.P.p); gl.uniform2f(this.P.u.R, W, H); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } return true;
  }
};
addEventListener('resize', () => Stage.sync()); document.addEventListener('visibilitychange', () => { if (!document.hidden) Stage.wake(); }); document.addEventListener('scroll', () => { Stage.dirty = 2; Stage.wake(); }, true);
