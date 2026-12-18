// The keep: the cathedral behind every menu, the loading screen's hand-off and the opening.
// One fragment shader over the key art (data/plate.js): depth parallax, drifting fog, embers, crimson grade. Without WebGL2 the same art is a CSS background.
GLX.key = `#version 300 es
precision highp float;uniform vec2 R,M;uniform float S,T,E,C,Z,B,G,F;uniform sampler2D P;out vec4 o;${GLX.noise}
float fog(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p,vec2(4096));p=p*2.03+17.3;a*=.5;}return s;}
float ember(vec2 p,float k){p.y+=T*(.045+.02*k);p.x+=sin(T*.35+p.y*5.+k)*.025;vec2 g=p*vec2(9.,5.)*(1.+k*.6),i=floor(g),f=fract(g);float h=h1(i+k*31.,vec2(997)),q=h1(i+k*57.+3.,vec2(997));if(h<.84)return 0.;vec2 c=vec2(.2+.6*q,.2+.6*fract(h*37.));float d=length((f-c)/vec2(1.,1.7));return exp(-d*d*(900.-380.*k))*(.45+.55*sin(T*(1.+q*2.)+h*40.));}
void main(){vec2 s=vec2(gl_FragCoord.x,S*R.y-gl_FragCoord.y)/S/R,a=s-.5;float ar=R.x/R.y;a*=ar>1.7778?vec2(1.,1.7778/ar):vec2(ar/1.7778,1.);a.x+=F;
vec2 b=a+.5;float near=max(smoothstep(.50,.02,b.x),smoothstep(.80,1.02,b.x)*.75);near=max(near,smoothstep(.62,1.,b.y)*.45);
vec2 u=a/(Z*(1.+(Z-1.)*near*1.6))+M*(.004+.018*near);u=clamp(u+.5,.002,.998);
float l=textureLod(P,u,B).r;l=max(l-.015,0.);float k=l*l*(3.-2.*l)*1.5+l*.75;
vec3 cool=vec3(.62,.66,.74)*k*.42,hot=vec3(.36,.013,.022)*k+vec3(.62,.24,.17)*pow(k,3.2)*.30;vec3 c=mix(cool,hot,C);
vec2 q=vec2(a.x*1.7778,a.y);float f1=fog(q*2.1+vec2(T*.021,T*.004)+fog(q*1.4-T*.013)*1.1),f2=fog(q*4.3+vec2(-T*.034,T*.010)+8.);float low=smoothstep(-.12,.5,a.y),d=f1*.65+f2*.35;d=smoothstep(.34,.78,d)*(.16+.84*low)*(1.-.35*near);
vec2 gp=(a-vec2(.035+F*.5,-.07))*vec2(1.5,2.1);float gl=exp(-dot(gp,gp)*5.);vec3 fc=mix(vec3(.17,.18,.21),vec3(.125,.007,.013),C)*(.55+1.3*gl+G*1.5*gl);c=mix(c,fc,d*.62);
c+=mix(vec3(.10,.11,.13),vec3(.17,.008,.015),C)*gl*(.16+G*1.9);
float e=(ember(q,0.)+ember(q+3.7,1.)*.7)*C*smoothstep(1.6,0.,B);c+=vec3(1.,.36,.13)*e*.9;
vec2 v=s-.5;c*=1.-.72*smoothstep(.20,.86,length(v*vec2(1.05,1.15)));c*=E;
c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14)*1.12;c=pow(clamp(c,0.,1.),vec3(1./1.75));c+=(h1(gl_FragCoord.xy+fract(T)*61.,vec2(4093))-.5)*.026;o=vec4(c,1);}`;

const Key = {
  on: null, m: [0, 0], mt: [0, 0], z: 1.04, b: 0, e: 1, g: 0, c: 1, f: 0,
  tex(gl) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.img); gl.generateMipmap(gl.TEXTURE_2D); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.activeTexture(gl.TEXTURE0); return t; },
  load() { return this.lp ||= new Promise(r => { if (typeof Image === 'undefined' || !window.PLATE) return r(); const i = new Image(); i.onload = () => { this.img = i; r(); }; i.onerror = () => r(); i.src = PLATE; }); },
  // How the picture is framed on each screen: sharp for the opening and the menu, present but
  // softened behind lists so the high-resolution art still reads in every menu.
  frame() { const menu = !!$('.mesa.gate,.intro'), hub = !!$('.g-hub'); return { b: menu ? 0 : 1.1, e: menu ? (hub ? 1.12 : .86) : .58, f: innerWidth < 821 ? -.10 : hub ? .02 : 0 }; },
  step(dt, live) {
    const k = live ? 1 - Math.exp(-dt * 2.6) : 1, w = this.frame(), T = Stage.t; let z = live ? 1.045 + .018 * Math.sin(T * .06) : 1.045, e = w.e, c = 1, g = 0;
    if (this.on) { const t = (performance.now() - this.on.t0) / 1000, r = (a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); }; z = 1.20 - .15 * r(0, 8.6); e = 1.25 * r(.5, 3.2); c = r(2.1, 4.8); g = r(3.9, 4.5) * (1 - .72 * r(4.6, 7)); Object.assign(this, { z, e, c, g, b: 2.2 * (1 - r(.3, 2.6)) }); }
    else { this.z += (z - this.z) * k; this.e += (e - this.e) * k; this.c += (c - this.c) * k; this.g += (g - this.g) * k; this.b += (w.b - this.b) * k; }
    this.f += (w.f - this.f) * k; for (const i of [0, 1]) this.m[i] += (this.mt[i] - this.m[i]) * k; return Math.abs(this.b - w.b) > .02 || Math.abs(this.e - e) > .01;
  },
  draw(gl, W, H, s) {
    const { p, u } = Stage.K; gl.useProgram(p); gl.uniform2f(u.R, W, H); gl.uniform2f(u.M, this.m[0], this.m[1]); for (const [n, v] of [['S', s], ['T', Stage.t % 4000], ['E', this.e], ['C', this.c], ['Z', this.z], ['B', this.b], ['G', this.g], ['F', this.f]]) gl.uniform1f(u[n], v); gl.uniform1i(u.P, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
  },
  // ---- the opening. Once on this device (or at every start, in Settings), never with reduced motion, and any key or click ends it.
  wants() { let seen = 0; try { seen = sessionStorage.getItem('cr-seen') || (!S.again && localStorage.getItem('cr-open')); sessionStorage.setItem('cr-seen', 1); } catch { } return !seen && !Motion.calm() && !document.hidden; },
  open(done) {
    try { localStorage.setItem('cr-open', 1); } catch { } const app = $('#app'), me = this.on = { t0: performance.now(), done }; this.mt = [0, 0]; app.innerHTML = `<section class="intro" role="dialog" aria-label="Opening"><i class="iv"></i><i class="ibar"></i><i class="ibar b"></i><p class="il">Before the first stone was laid, someone was already thirsty.</p><h1 class="ilogo" aria-label="Carmesim"><img src="${LOGO}" alt=""><i class="isweep"></i></h1><div class="ictl"><button class="lnk isnd" hidden data-key="sound">Turn sound on</button><button class="lnk" data-key="skip">Skip</button></div></section>`;
    Stage.sync(); const q = s => $('.intro ' + s), A = (e, fr, o) => e.animate(fr, { fill: 'both', ...o }), gl = Stage.ok;
    if (gl) q('.iv').remove(); else A(q('.iv'), [{ opacity: 1 }, { opacity: 0 }], { duration: 2800, delay: 300 });
    A(q('.il'), [{ opacity: 0, letterSpacing: '.02em' }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .75 }, { opacity: 0, letterSpacing: '.06em' }], { duration: 3000, delay: 700, easing: 'ease-out' });
    A(q('.ilogo'), [{ opacity: 0, transform: 'scale(1.09)', filter: 'brightness(3) blur(9px)' }, { opacity: 1, transform: 'scale(1.02)', filter: 'brightness(1.25) blur(0)', offset: .4 }, { opacity: 1, transform: 'scale(1)', filter: 'brightness(1) blur(0)' }], { duration: 2600, delay: 3900, easing: 'cubic-bezier(.15,.7,.2,1)' });
    A(q('.isweep'), [{ backgroundPosition: '130% 0' }, { backgroundPosition: '-40% 0' }], { duration: 2000, delay: 4800, easing: 'ease-in-out' });
    AudioManager.boot(); AudioManager.music('intro'); AudioManager.opening(); me.st = setTimeout(() => { const b = q('.isnd'); if (b && AudioManager.ctx && AudioManager.ctx.state !== 'running' && !S.mute) b.hidden = false; }, 500);
    me.end = setTimeout(() => this.close(), 8300); q('[data-key=skip]').focus({ preventScroll: true });
  },
  close() {
    const me = this.on; if (!me) return; clearTimeout(me.end); clearTimeout(me.st); const r = $('.ilogo')?.getBoundingClientRect(), vis = performance.now() - me.t0 > 4600; this.on = null; this.c = Math.max(this.c, .6); this.late = vis; AudioManager.opened(); me.done();
    const l = $('.gate .logo'); if (!l || Motion.calm()) return; const t = l.getBoundingClientRect();
    if (vis && r?.width && t.width) { $('.gatec').getAnimations().forEach(a => a.cancel()); l.animate([{ transformOrigin: '0 0', transform: `translate(${r.left - t.left}px,${r.top - t.top}px) scale(${r.width / t.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.45,0,.15,1)' }); for (const e of document.querySelectorAll('.gatec .rise')) e.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: 500, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  }
};
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || G || Motion.calm()) return; Key.mt = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; Stage.wake(); }, { passive: true });
document.addEventListener('click', e => { if (!Key.on) return; e.stopPropagation(); const k = e.target.closest('[data-key]')?.dataset.key; if (k === 'sound') { AudioManager.unlock(); e.target.closest('button').hidden = true; AudioManager.opening(); return; } Key.close(); }, true);
document.addEventListener('keydown', e => { if (!Key.on || /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (document.activeElement?.dataset?.key === 'sound' && /^(Enter| )$/.test(e.key)) document.activeElement.click(); else Key.close(); }, true);
Object.assign(A, { intro: () => { S.again = !S.again; saveCfg(); G ? renderTable() : render(); }, replay: () => { modal = null; const s = Gate.step; Key.open(() => Gate.go(s || 'hub')); }, prologue2: () => { modal = null; G ? 0 : render(); Rite.open(); } });