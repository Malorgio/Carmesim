// Movimento e som. Só transform e opacity são animados; os tempos e curvas vêm dos tokens em table.css.
const Motion = {
  tok(n) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v.endsWith('ms') ? parseFloat(v) : v; },
  get T() { return this._t ||= { fast: this.tok('--m-fast'), base: this.tok('--m-base'), slow: this.tok('--m-slow'), flow: this.tok('--m-flow'), stop: this.tok('--m-stop'), spring: CSS.supports('transition-timing-function', this.tok('--m-spring')) ? this.tok('--m-spring') : 'cubic-bezier(.2,.9,.3,1)' }; },
  calm() { return S.calm || matchMedia('(prefers-reduced-motion:reduce)').matches; },
  on() { return !this.calm() && !document.hidden && SPEED[S.speed][1] > 0; },
  run(el, frames, ms, easing = this.T.spring, o = {}) { el.style.willChange = 'transform,opacity'; const a = el.animate(frames, { duration: ms, easing, ...o }); a.finished.catch(() => { }).then(() => { el.style.willChange = ''; if (!el.getAttribute('style')) el.removeAttribute('style'); }); return a; },
  layer() { return document.getElementById('fx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fx', ariaHidden: 'true' })); },
  spawn(cls, x, y, html = '') { const e = document.createElement('div'); e.className = cls; e.style.left = x + 'px'; e.style.top = y + 'px'; e.innerHTML = html; this.layer().append(e); return e; },
  mid(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; },

  // Carta que muda de lugar: parte de onde estava (FLIP). "from" é o retângulo antigo.
  fly(el, from, to, spin = 0) {
    const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, s = Math.max(.2, Math.min(3, from.height / (to.height || 1)));
    if (!spin && Math.abs(dx) + Math.abs(dy) < 3 && Math.abs(s - 1) < .04) return;
    el._fly?.cancel(); el._fly = this.run(el, [{ transform: `translate(${dx}px,${dy}px) scale(${s}) rotateZ(${spin}deg)` }, { transform: 'none' }], this.T.slow);
  },
  // Carta nova pousando na mesa: gira, desce e levanta um pouco de cinza.
  land(el, from, to, back) {
    this.fly(el, from, to, -9); const sh = el.querySelector('.shade'); if (sh) this.run(sh, [{ opacity: 0, transform: 'translateY(26px) scale(1.25)' }, { opacity: 1, transform: 'none' }], this.T.slow);
    const card = back && el.querySelector('.card'); if (card) { const b = card.appendChild(Object.assign(document.createElement('span'), { className: 'turnb ' + back })); this.run(b, [{ transform: 'none' }, { transform: 'none', offset: .35 }, { transform: 'scaleX(0)' }], this.T.slow, 'ease-in').finished.then(() => b.remove(), () => b.remove()); }
    el._fly?.finished.then(() => { this.dust(to.left + to.width / 2, to.bottom - 4); Sound.emit('paper', { kind: 'land' }); }).catch(() => { });
  },
  dust(x, y, n = 5) { for (let i = 0; i < n; i++) { const e = this.spawn('ash', x + (Math.random() - .5) * 50, y), a = (Math.random() - .5) * 44; this.run(e, [{ opacity: .7, transform: 'scale(1)' }, { opacity: 0, transform: `translate(${a}px,${-10 - Math.random() * 18}px) scale(.3)` }], 420, 'ease-out').finished.then(() => e.remove(), () => e.remove()); } },
  // Travar: levanta, gira 90° e assenta. Destravar faz o caminho inverso.
  turn(card, lock) {
    const a = lock ? 0 : 90, b = 90 - a;
    this.run(card, [{ transform: `rotate(${a}deg)` }, { transform: `translateY(-9px) scale(1.07) rotate(${a}deg)`, offset: .28 }, { transform: `translateY(-7px) scale(1.06) rotate(${b}deg)`, offset: .76 }, { transform: `rotate(${b}deg)` }], this.T.slow, 'ease-in-out'); Sound.emit('paper', { kind: lock ? 'lock' : 'unlock' });
  },
  // Filete de vitae: gotas numa curva de Bézier; resolve no impacto.
  async flow(from, to, n = 1) {
    if (!from || !to) return; const [x0, y0] = from, [x1, y1] = to, cx = (x0 + x1) / 2 + (y1 - y0) * .18, cy = Math.min(y0, y1) + Math.abs(y1 - y0) * .35 - 60, pt = t => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1], ps = [];
    Sound.emit('vitae', { kind: 'flow', n });
    const k = Math.min(12, 6 + n * 2); for (let i = 0; i < k; i++) {
      const e = this.spawn('vitae', 0, 0), fr = []; for (let j = 0; j <= 14; j++) { const [x, y] = pt(j / 14); fr.push({ transform: `translate(${x}px,${y}px) scale(${(1 - i / k * .65) * (j === 14 ? .6 : 1)})`, opacity: j === 14 ? 0 : 1 - i / k * .6 }); }
      ps.push(this.run(e, fr, this.T.flow, 'cubic-bezier(.5,0,.7,1)', { delay: i * 13, fill: 'both' }).finished.then(() => e.remove(), () => e.remove()));
    }
    await ps[0];
  },
  // Pausa curtíssima de tudo que se move: dá peso ao golpe.
  stop() { const l = document.getAnimations().filter(a => a.playState === 'running'); l.forEach(a => a.pause()); setTimeout(() => l.forEach(a => { try { if (a.playState === 'paused') a.play(); } catch { } }), this.T.stop); },
  impact(el, txt, good) {
    if (!el) return; const [x, y] = this.mid(el);
    if (txt) { const e = this.spawn('pop' + (good ? ' up' : ''), x, y, txt); this.run(e, [{ opacity: 0, transform: 'translate(-50%,-40%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-90%) scale(1.12)', offset: .25 }, { opacity: 1, transform: 'translate(-50%,-110%)', offset: .7 }, { opacity: 0, transform: 'translate(-50%,-150%)' }], 900, 'ease-out').finished.then(() => e.remove(), () => e.remove()); }
    const r = this.spawn('ring' + (good ? ' up' : ''), x, y); this.run(r, [{ opacity: .9, transform: 'translate(-50%,-50%) scale(.5)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.9)' }], 420, 'ease-out').finished.then(() => r.remove(), () => r.remove());
    if (!good) this.run(el, [{ transform: 'none' }, { transform: 'translateX(-5px) scale(1.06)' }, { transform: 'translateX(4px) scale(1.03)' }, { transform: 'none' }], this.T.slow);
  },
  // Selo da Disciplina: monocromático no nível inferior; halo dourado-carmesim no superior.
  seal(el, d, sup) {
    const [x, y] = this.mid(el), e = this.spawn('seal' + (sup ? ' sup' : ''), x, y, `<i class="halo"></i><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="55"/><circle cx="60" cy="60" r="44"/><path d="M60 5 108 88H12ZM60 115 12 32h96Z"/></svg>${Table.disc(d, sup)}`);
    e.style.setProperty('--dc', DCOL[d] || '#c3b6a6'); this.run(e, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7) rotate(-14deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .25 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.02) rotate(4deg)', offset: .65 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.16) rotate(8deg)' }], sup ? 820 : 640, 'ease-out').finished.then(() => e.remove(), () => e.remove());
  }
};
const DCOL = { ani: '#b98a52', aus: '#8fb0d8', cel: '#d8c25a', dom: '#b48ad0', for: '#b9b3a6', obf: '#93a6ad', pot: '#e0713f', pre: '#e58aa8', pro: '#7fbf72', tha: '#e2545c', obl: '#9a8fd0', dem: '#c4d06a', qui: '#c9694f', ser: '#6fc0a0', vic: '#d58f8a', chi: '#d79be0', obt: '#8c86b8', nec: '#8fb7a6' };

// Ganchos de som. Sem arquivos carregados, nada acontece: registre com Sound.on('vitae', fn) ou ouça 'at:sound' na janela.
// Nomes: paper (papel), vitae (cristal/sangue), wax (lacre de voto), duck (abaixa o ambiente; detail.on).
const Sound = {
  h: {}, ducked: false,
  on(n, f) { (this.h[n] ||= new Set()).add(f); return () => this.h[n].delete(f); },
  emit(n, d = {}) { try { for (const f of this.h[n] || []) f(d); window.dispatchEvent(new CustomEvent('at:sound', { detail: { name: n, ...d } })); } catch (e) { console.warn('som:', e); } },
  duck(on) { if (on !== this.ducked) { this.ducked = on; this.emit('duck', { on }); } }
};

// Atualiza a tela sem recriar nós: elementos com data-k mantêm identidade mesmo mudando de região.
function morph(root, html) {
  const t = document.createElement('template'); t.innerHTML = html; const keyed = new Map(); for (const e of root.querySelectorAll('[data-k]')) keyed.set(e.dataset.k, e); sync(root, t.content);
  function sync(o, n) {
    const free = [...o.childNodes].filter(c => !c.dataset?.k), res = []; let i = 0;
    for (const c of [...n.childNodes]) {
      let m = null; const k = c.dataset?.k; if (k) { m = keyed.get(k); if (m && m.nodeName !== c.nodeName) m = null; keyed.delete(k); } else { let j = i; while (j < free.length && free[j].nodeName !== c.nodeName) j++; if (j < free.length) { m = free[j]; i = j + 1; } }
      res.push([m || c, m ? c : null]);
    }
    res.forEach(([m], x) => { if (o.childNodes[x] !== m) o.insertBefore(m, o.childNodes[x] || null); }); while (o.childNodes.length > res.length) o.lastChild.remove();
    for (const [m, c] of res) if (c && !m.isEqualNode(c)) { if (m.nodeType !== 1) { if (m.nodeValue !== c.nodeValue) m.nodeValue = c.nodeValue; continue; } if (m.nodeName === 'IMG' && m.src !== c.src) m.hidden = false; for (const a of [...m.attributes]) if (!c.hasAttribute(a.name) && a.name !== 'style' && a.name !== 'hidden') m.removeAttribute(a.name); for (const a of c.attributes) if (m.getAttribute(a.name) !== a.value) m.setAttribute(a.name, a.value); sync(m, c); }
  }
}
