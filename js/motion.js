// Movimento e som. Só transform e opacity são animados; os tempos e curvas vêm dos tokens em table.css.
const Motion = {
  tok(n) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v.endsWith('ms') ? parseFloat(v) : v; },
  get T() { return this._t ||= { fast: this.tok('--m-fast'), base: this.tok('--m-base'), slow: this.tok('--m-slow'), flow: this.tok('--m-flow'), stop: this.tok('--m-stop'), draw: this.tok('--m-draw'), play: this.tok('--m-play'), spring: CSS.supports('transition-timing-function', this.tok('--m-spring')) ? this.tok('--m-spring') : 'cubic-bezier(.2,.9,.3,1)' }; },
  calm() { return S.calm || matchMedia('(prefers-reduced-motion:reduce)').matches; },
  on() { return !this.calm() && !document.hidden && SPEED[S.speed][1] > 0; },
  run(el, frames, ms, easing = this.T.spring, o = {}) { el.style.willChange = 'transform,opacity'; const a = el.animate(frames, { duration: ms, easing, ...o }); a.finished.catch(() => { }).then(() => { el.style.willChange = ''; if (!el.getAttribute('style')) el.removeAttribute('style'); }); return a; },
  layer() { return document.getElementById('fx') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fx', ariaHidden: 'true' })); },
  spawn(cls, x, y, html = '') { const e = document.createElement('div'); e.className = cls; e.style.left = x + 'px'; e.style.top = y + 'px'; e.innerHTML = html; this.layer().append(e); return e; },
  mid(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; },

  // Carta que muda de lugar: parte de onde estava (FLIP). "from" é o retângulo antigo.
  fly(el, from, to, spin = 0, ms = this.T.slow, ease) {
    const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, s = Math.max(.2, Math.min(3, from.height / (to.height || 1)));
    if (!spin && Math.abs(dx) + Math.abs(dy) < 3 && Math.abs(s - 1) < .04) return;
    el._fly?.cancel(); el._fly = this.run(el, [{ transform: `translate(${dx}px,${dy}px) scale(${s}) rotateZ(${spin}deg)` }, { transform: 'none' }], ms, ease);
  },
  // Carta nova pousando na mesa: gira, desce e levanta um pouco de cinza.
  land(el, from, to, back) {
    const pile = back === 'lib' || back === 'cry', ms = pile ? this.T.draw : this.T.play; this.fly(el, from, to, -9, ms, pile ? 'cubic-bezier(.2,.8,.2,1)' : undefined); const sh = el.querySelector('.shade'); if (sh) this.run(sh, [{ opacity: 0, transform: 'translateY(26px) scale(1.25)' }, { opacity: 1, transform: 'none' }], this.T.slow);
    const card = back && el.querySelector('.card'); if (card) { const b = card.appendChild(Object.assign(document.createElement('span'), { className: 'turnb ' + back })); this.run(b, [{ transform: 'none' }, { transform: 'none', offset: .35 }, { transform: 'scaleX(0)' }], ms, 'ease-in').finished.then(() => b.remove(), () => b.remove()); }
    el._fly?.finished.then(() => { if (!pile) this.dust(to.left + to.width / 2, to.bottom - 4); Sound.emit('paper', { kind: back === 'lib' || back === 'cry' ? 'draw' : 'land' }); }).catch(() => { });
  },
  dust(x, y, n = 5) { if (Px.can()) return Px.burst('dust', x, y, 12, { w: 60 }); for (let i = 0; i < n; i++) { const e = this.spawn('ash', x + (Math.random() - .5) * 50, y), a = (Math.random() - .5) * 44; this.run(e, [{ opacity: .7, transform: 'scale(1)' }, { opacity: 0, transform: `translate(${a}px,${-10 - Math.random() * 18}px) scale(.3)` }], 420, 'ease-out').finished.then(() => e.remove(), () => e.remove()); } },
  // Travar: levanta, gira 90° e assenta. Destravar faz o caminho inverso.
  turn(card, lock) {
    const a = lock ? 0 : 90, b = 90 - a;
    this.run(card, [{ transform: `rotate(${a}deg)` }, { transform: `translateY(-9px) scale(1.07) rotate(${a}deg)`, offset: .28 }, { transform: `translateY(-7px) scale(1.06) rotate(${b}deg)`, offset: .76 }, { transform: `rotate(${b}deg)` }], this.T.slow, 'ease-in-out'); Sound.emit('paper', { kind: lock ? 'lock' : 'unlock' });
  },
  // Filete de vitae: gotas numa curva de Bézier; resolve no impacto.
  async flow(from, to, n = 1) {
    if (!from || !to) return; const [x0, y0] = from, [x1, y1] = to, cx = (x0 + x1) / 2 + (y1 - y0) * .18, cy = Math.min(y0, y1) + Math.abs(y1 - y0) * .35 - 60, pt = t => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1], ps = [];
    Sound.emit('vitae', { kind: 'flow', n }); if (Px.can()) return Px.flow(from, to, 40, 900);
    const k = Math.min(12, 6 + n * 2); for (let i = 0; i < k; i++) {
      const e = this.spawn('vitae', 0, 0), fr = []; for (let j = 0; j <= 14; j++) { const [x, y] = pt(j / 14); fr.push({ transform: `translate(${x}px,${y}px) scale(${(1 - i / k * .65) * (j === 14 ? .6 : 1)})`, opacity: j === 14 ? 0 : 1 - i / k * .6 }); }
      ps.push(this.run(e, fr, this.T.flow, 'cubic-bezier(.5,0,.7,1)', { delay: i * 13, fill: 'both' }).finished.then(() => e.remove(), () => e.remove()));
    }
    await ps[0];
  },
  // Pausa curtíssima de tudo que se move: dá peso ao golpe.
  stop(ms = this.T.stop) { const l = document.getAnimations().filter(a => a.playState === 'running'); l.forEach(a => a.pause()); setTimeout(() => l.forEach(a => { try { if (a.playState === 'paused') a.play(); } catch { } }), ms); },
  impact(el, txt, good) {
    if (!el) return; const [x, y] = this.mid(el);
    if (txt) { const e = this.spawn('pop' + (good ? ' up' : ''), x, y, txt); this.run(e, [{ opacity: 0, transform: 'translate(-50%,-40%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-90%) scale(1.12)', offset: .25 }, { opacity: 1, transform: 'translate(-50%,-110%)', offset: .7 }, { opacity: 0, transform: 'translate(-50%,-150%)' }], 900, 'ease-out').finished.then(() => e.remove(), () => e.remove()); }
    const r = this.spawn('ring' + (good ? ' up' : ''), x, y); this.run(r, [{ opacity: .9, transform: 'translate(-50%,-50%) scale(.5)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.9)' }], 420, 'ease-out').finished.then(() => r.remove(), () => r.remove());
    if (el.dataset.med) Stage.kick(el.dataset.med, good ? 1 : -parseInt(String(txt).replace(/\D/g, '') || 1)); if (good) return; if (Px.can()) Px.burst('blood', x, y, 10);
    this.run(el, [{ translate: '0' }, { translate: '-4px 1px' }, { translate: '4px -1px' }, { translate: '-3px 0' }, { translate: '2px 0' }, { translate: '0' }], 180, 'linear');
  },
  // Wound: a red crack across the card for 600 ms.
  crack(el) { if (!el) return; const r = el.getBoundingClientRect(), e = this.spawn('crack', r.left + r.width / 2, r.top + r.height / 2, '<svg viewBox="0 0 100 140" preserveAspectRatio="none"><path d="M58 4 47 33l13 15-19 24 12 13-17 22 7 29M60 48l22-9M41 72 17 64M53 85l26 12"/></svg>'); e.style.setProperty('--k', r.width); this.run(e, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.15)' }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .12 }, { opacity: .9, transform: 'translate(-50%,-50%)', offset: .55 }, { opacity: 0, transform: 'translate(-50%,-50%)' }], 600, 'linear').finished.then(() => e.remove(), () => e.remove()); },
  // Block: both cards lunge 12px, freeze for 80 ms, sparks fly from where they meet.
  clash(a, b) {
    if (!a || !b || !this.on()) return; const [x0, y0] = this.mid(a), [x1, y1] = this.mid(b), d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d * 12, uy = (y1 - y0) / d * 12;
    for (const [e, s] of [[a, 1], [b, -1]]) this.run(e, [{ translate: '0 0' }, { translate: `${-ux * s * .4}px ${-uy * s * .4}px`, offset: .35 }, { translate: `${ux * s}px ${uy * s}px`, offset: .62 }, { translate: '0 0' }], 260, 'ease-in');
    setTimeout(() => { this.stop(80); if (Px.can()) Px.burst('spark', (x0 + x1) / 2, (y0 + y1) / 2, 16); }, 160);
  },
  // Torpor: the vampire cools down and ash rises.
  torpor(el) { if (!el || !this.on()) return; const r = el.getBoundingClientRect(); this.run(el.querySelector('.face') || el, [{ filter: 'none' }, { filter: 'grayscale(1) brightness(1.5)', offset: .25 }, { filter: 'grayscale(1) brightness(.55)' }], 1100, 'ease-in-out'); if (Px.can()) Px.burst('ash', r.left + r.width / 2, r.top + r.height * .6, 20, { w: r.width, h: r.height * .7 }); },
  // Sect ankh over the minion that uses a Discipline, with the Discipline symbol under it. Superior level: larger, with a halo.
  seal(el, d, sup, sect) {
    const [x, y] = this.mid(el), e = this.spawn('seal' + (sup ? ' sup' : ''), x, y, `<i class="halo"></i>${ankh(sect)}${Table.disc(d, sup)}`);
    e.style.setProperty('--dc', DCOL[d] || '#c3b6a6'); const t = 'translate(-50%,-50%) '; this.run(e, [{ opacity: 0, transform: t + 'scale(.8)' }, { opacity: 1, transform: t + 'scale(1)', offset: .2 }, { opacity: 1, transform: t + 'scale(1.02)', offset: .75 }, { opacity: 0, transform: t + 'scale(1.1)' }], sup ? 1150 : 950, 'ease-out').finished.then(() => e.remove(), () => e.remove());
  }
};
// Official Vampire 5th Edition symbols (Paradox, World of Darkness community assets), in assets/sect.
// Independent, Laibon and minions with no sect take the Vampire ankh.
const ankh = s => `<i class="ankh"><i class="${/^(camarilla|sabbat|anarch)$/.test(s) ? s : 'vampire'}"></i></i>`;
const DCOL = { ani: '#b98a52', aus: '#8fb0d8', cel: '#d8c25a', dom: '#b48ad0', for: '#b9b3a6', obf: '#93a6ad', pot: '#e0713f', pre: '#e58aa8', pro: '#7fbf72', tha: '#e2545c', obl: '#9a8fd0', dem: '#c4d06a', qui: '#c9694f', ser: '#6fc0a0', vic: '#d58f8a', chi: '#d79be0', obt: '#8c86b8', nec: '#8fb7a6' };

// Ganchos de som. Sem arquivos carregados, nada acontece: registre com Sound.on('vitae', fn) ou ouça 'at:sound' na janela.
// Nomes: paper (papel), vitae (cristal/sangue), wax (lacre de voto), duck (abaixa o ambiente; detail.on).
const Sound = {
  h: {}, ducked: false,
  on(n, f) { (this.h[n] ||= new Set()).add(f); return () => this.h[n].delete(f); },
  emit(n, d = {}) { try { for (const f of this.h[n] || []) f(d); window.dispatchEvent(new CustomEvent('at:sound', { detail: { name: n, ...d } })); } catch (e) { console.warn('sound:', e); } },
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
