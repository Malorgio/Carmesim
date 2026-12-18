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
    if (this.on) { Object.assign(this, { z: 1.045, e: 0, c: 1, g: 0, b: 0 }); }
    else { this.z += (z - this.z) * k; this.e += (e - this.e) * k; this.c += (c - this.c) * k; this.g += (g - this.g) * k; this.b += (w.b - this.b) * k; }
    this.f += (w.f - this.f) * k; for (const i of [0, 1]) this.m[i] += (this.mt[i] - this.m[i]) * k; return Math.abs(this.b - w.b) > .02 || Math.abs(this.e - e) > .01;
  },
  draw(gl, W, H, s) {
    const { p, u } = Stage.K; gl.useProgram(p); gl.uniform2f(u.R, W, H); gl.uniform2f(u.M, this.m[0], this.m[1]); for (const [n, v] of [['S', s], ['T', Stage.t % 4000], ['E', this.e], ['C', this.c], ['Z', this.z], ['B', this.b], ['G', this.g], ['F', this.f]]) gl.uniform1f(u[n], v); gl.uniform1i(u.P, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
  },
  // ---- the opening. Once on this device (or at every start, in Settings), never with reduced motion, and any key or click ends it.
  wants() { let seen = 0; try { seen = sessionStorage.getItem('cr-seen') || (!S.again && localStorage.getItem('cr-open')); sessionStorage.setItem('cr-seen', 1); } catch { } return !seen && !Motion.calm() && !document.hidden; },
  // Layers cut from the hires art itself: sky plate (architecture painted out, no ghost),
  // mid towers and foreground arches masked by darkness, exactly as the approved preview.
  layers(el) {
    const W = innerWidth < 821 ? 1024 : 1600, H = W * 9 / 16, mk = (src, fn) => new Promise(r => { const i = new Image(); i.onload = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.drawImage(i, 0, 0, W, H); if (fn) { const d = x.getImageData(0, 0, W, H), px = d.data; for (let j = 0; j < px.length; j += 4) fn(px, j, (j / 4) % W / W); x.putImageData(d, 0, 0); } r(cv); }; i.onerror = () => r(null); i.src = src; });
    const arch = r => Math.max(0, Math.min(1, (78 - r) / 48)), edge = x => Math.min(1, Math.max(0, (0.40 - x) / 0.16) + Math.max(0, (x - 0.80) / 0.10));
    return Promise.all([
      mk(window.SKY || PLATE),
      mk(PLATE, (px, j, x) => { px[j + 3] = arch(px[j]) * (1 - edge(x) * .92) * 255; }),
      mk(PLATE, (px, j, x) => { px[j] *= .70; px[j + 1] *= .70; px[j + 2] *= .70; px[j + 3] = arch(px[j] / .70) * edge(x) * 255; })
    ]).then(([bg, mid, fg]) => { if (!this.on || !el.isConnected) return; const fog = el.querySelector('.ifog'), me = this.on; [[bg, 'ibg'], [mid, 'imid'], [fg, 'ifg']].forEach(([cv, c]) => { if (cv) { cv.className = 'ilay ' + c; el.insertBefore(cv, fog); } }); me && (me.layers = { bg, mid, fg }); });
  },
  open(done) {
    if (Motion.calm()) return done();
    try { localStorage.setItem('cr-open', 1); } catch { } const app = $('#app'), me = this.on = { t0: performance.now(), done }; this.mt = [0, 0]; this.e = 0; Stage.on = false; // the DOM layers cover the screen; the shader rests until the menu returns
    app.innerHTML = `<section class="intro" role="dialog" aria-label="Opening"><i class="ifog"></i><i class="iveil"></i><i class="ihalo"></i><p class="iphrase">The Jyhad Begins…</p><h1 class="ilogo" aria-label="Carmesim"><span class="ilogo-metal"></span></h1><div class="ictl"><button class="lnk isnd" hidden data-key="sound">Turn sound on</button><button class="lnk" data-key="skip">Skip</button></div></section>`;
    const el = $('.intro'), q = s => el.querySelector(s);
    me.el = el; me.veil = q('.iveil'); me.phrase = q('.iphrase'); me.logo = q('.ilogo'); me.halo = q('.ihalo'); me.fog = q('.ifog');
    this.layers(el); this.tick();
    AudioManager.boot(); AudioManager.music('intro'); AudioManager.opening();
    me.st = setTimeout(() => { const b = q('.isnd'); if (b && AudioManager.ctx && AudioManager.ctx.state !== 'running' && !S.mute) b.hidden = false; }, 500);
    me.end = setTimeout(() => this.settle(), 11600); q('[data-key=skip]').focus({ preventScroll: true });
  },
  // One clock for every beat, read from elapsed time: the choreography keeps the preview's
  // exact timings whatever the frame rate, on a phone or a desktop.
  seg(t, a, b, out) { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return out ? 1 - (1 - x) ** 3 : x * x * x * (x * (x * 6 - 15) + 10); },
  tick() {
    const me = this.on; if (!me) return; const t = (performance.now() - me.t0) / 1000, S = (a, b, o) => this.seg(t, a, b, o);
    me.veil.style.opacity = Math.max(1 - S(0, 1.4, 1), S(5.8, 7.6));
    const pa = S(6.9, 8.1, 1) * (1 - S(8.7, 9.7));
    me.phrase.style.opacity = pa; me.phrase.style.letterSpacing = (.14 + .08 * S(6.9, 9.7)) + 'em';
    me.logo.style.opacity = S(9.3, 10.9, 1);
    me.logo.style.transform = `scale(${.982 + .018 * S(9.3, 11.4, 1)})`;
    me.halo.style.opacity = S(9.9, 11.2, 1);
    const p = S(0, 6.6), L = me.layers;
    if (L) {
      if (L.bg) L.bg.style.transform = `translate(0,${1.5 - 3 * p}vh) scale(1.09)`;
      if (L.mid) L.mid.style.transform = `translate(${-.3 + .6 * p}vw,${3.5 - 7 * p}vh) scale(1.11)`;
      if (L.fg) L.fg.style.transform = `translate(${-.7 + 1.4 * p}vw,${5.9 - 11.8 * p}vh) scale(1.15)`;
    }
    me.fog.style.transform = `translate(${-2 + 3.6 * p}vw,${6.5 - 11.1 * p}vh)`;
    me.raf = requestAnimationFrame(() => this.tick());
  },
  // The logo that emerged is the same element that settles into the menu: the hub renders
  // underneath, the black veil lifts, the logo travels to its menu place, items cascade.
  settle() {
    const me = this.on; if (!me || me.settling) return; me.settling = 1; clearTimeout(me.end); clearTimeout(me.st); cancelAnimationFrame(me.raf);
    const el = me.el, logo = me.logo, r = logo?.getBoundingClientRect(); this.on = null; this.c = Math.max(this.c, .6); AudioManager.opened(); me.done();
    const l = $('.gate .logo'); if (!el || !l || Motion.calm()) { el?.remove(); return; }
    document.body.appendChild(el); el.classList.add('settling'); el.querySelector('.ictl')?.remove();
    const t = l.getBoundingClientRect(), rises = [...document.querySelectorAll('.gatec .rise')], foot = $('.gfoot'), t0 = performance.now();
    l.style.opacity = '0'; rises.forEach(e => { e.style.opacity = '0'; });
    if (foot) foot.style.opacity = '0';
    const step = () => {
      const s = (performance.now() - t0) / 1000, k = this.seg(s, 0, 2), cx = r.left + r.width / 2 + (t.left + t.width / 2 - r.left - r.width / 2) * k, cy = r.top + r.height / 2 + (t.top + t.height / 2 - r.top - r.height / 2) * k;
      me.veil.style.opacity = 1 - this.seg(s, 0, 2.2);
      me.halo.style.opacity = 1 - this.seg(s, 0, 1.2, 1);
      logo.style.left = cx + 'px'; logo.style.top = cy + 'px'; logo.style.width = (r.width + (t.width - r.width) * k) + 'px'; logo.style.opacity = 1;
      rises.forEach((e, i) => { const a = this.seg(s, 1.1 + i * .13, 2.1 + i * .13, 1); e.style.opacity = a; e.style.translate = `0 ${14 * (1 - a)}px`; });
      if (foot) foot.style.opacity = this.seg(s, 2.3, 3.3, 1);
      if (s < 3.4 && el.isConnected) me.raf = requestAnimationFrame(step);
      else { l.style.opacity = ''; rises.forEach(e => { e.style.opacity = ''; e.style.translate = ''; }); if (foot) foot.style.opacity = ''; el.remove(); }
    };
    step();
    el.addEventListener('click', () => { cancelAnimationFrame(me.raf); l.style.opacity = ''; rises.forEach(e => { e.style.opacity = ''; e.style.translate = ''; }); if (foot) foot.style.opacity = ''; el.remove(); }, { once: true });
  },
  close() { // skip: a short fade into the menu, never a hard cut, never trapped
    const me = this.on; if (!me) return; const t = performance.now() - me.t0;
    if (t > 9300) return this.settle();
    clearTimeout(me.end); clearTimeout(me.st); cancelAnimationFrame(me.raf); const el = me.el; this.on = null; this.c = Math.max(this.c, .6); AudioManager.opened(); me.done();
    if (!el) return; document.body.appendChild(el); el.classList.add('settling'); el.querySelector('.ictl')?.remove();
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'both', easing: 'ease-out' }).finished.then(() => el.remove()).catch(() => el.remove());
  }
};
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || G || Motion.calm()) return; Key.mt = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; Stage.wake(); }, { passive: true });
document.addEventListener('click', e => { if (!Key.on) return; e.stopPropagation(); const k = e.target.closest('[data-key]')?.dataset.key; if (k === 'sound') { AudioManager.unlock(); e.target.closest('button').hidden = true; AudioManager.opening(); return; } Key.close(); }, true);
document.addEventListener('keydown', e => { if (!Key.on || /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (document.activeElement?.dataset?.key === 'sound' && /^(Enter| )$/.test(e.key)) document.activeElement.click(); else Key.close(); }, true);
Object.assign(A, { intro: () => { S.again = !S.again; saveCfg(); G ? renderTable() : render(); }, replay: () => { modal = null; const s = Gate.step; Key.open(() => Gate.go(s || 'hub')); }, prologue2: () => { modal = null; G ? 0 : render(); Rite.open(); } });