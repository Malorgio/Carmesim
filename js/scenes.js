// Micro-cenas: cada uma é uma partida isolada no mesmo motor, com as escolhas reduzidas ao gesto que ensina.
// A partida em andamento fica suspensa (Hold) e volta exatamente de onde parou.
const Cena = {
  on: null, keep: null,
  list: [
    {
      t: 'Predator and prey', async set(g, c) { c.m = await c.put(0, 'Concordia', 5); c.h = c.deal('Govern the Unaligned'); },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'action' || c.acted) return null; c.acted = 1; return { ...q, t: 'Your action', opts: q.opts.filter(o => o.hand === c.h.u && o.k === 'bleed') }; },
      tip(c) { if (G.a || !Q) return null; if (Drag.on?.g || sel) return [Table.med(1), 'Drop it on your prey’s orb.']; return performance.now() - c.t0 < 2600 ? [Table.med(1), 'This orb is your prey. Empty it to win.'] : [Table.slot(c.h.u), 'Drag this bleed card to your prey.']; },
      end: c => `Your prey’s pool dropped to ${G.ps[1].pool}.`
    },
    {
      t: 'Stealth and intercept', async set(g, c) { c.m = await c.put(0, 'Belinde', 6); await c.put(1, 'Rinaldo Albizzi', 7); c.h = c.deal('Lost in Crowds'); },
      async run(g, c) { const p = g.ps[0]; await g.beat(900); await g.act(p, g.actions(p).find(o => o.k === 'bleed')); },
      ask(p, q, c) { if (q.q !== 'raiseSt') return null; const l = q.opts.filter(o => o.h === c.h), s = l.filter(o => o.r.req.some(r => r[1] > 1)); return { ...q, t: 'Beat the block', opts: s.length ? s : l }; },
      bot: q => q.q === 'block' && q.opts.find(o => o.k === 'block'),
      tip(c) { if (!Q) return G.a?.cand ? [document.querySelector('.duo'), 'Equal or higher intercept blocks.'] : null; return Drag.on?.g || sel ? [Table.slot('c' + c.m.u), 'Drop it on the acting vampire.'] : [Table.slot(c.h.u), 'Play the Discipline to beat the intercept.']; },
      end: () => 'Stealth 2 beat intercept 1.'
    },
    {
      t: 'Blood and torpor', async set(g, c) { c.m = await c.put(0, 'Chelsea Blake', 1); c.foe = await c.put(2, 'Theo Bell', 8); c.h = c.deal('Govern the Unaligned'); },
      async run(g, c) {
        await g.minions(g.ps[0]); c.st = 'spent'; draw(); await g.beat(2600); g.cur = g.ps[2]; c.st = 'hit'; await g.combat(c.foe, c.m, null); c.st = 'torpor'; await g.beat(300);
        await g.ask(g.ps[0], { q: 'scene', t: 'Torpor', opts: [{ k: 'm', m: c.m, ref: c.m.u, label: 'Continue' }] });
      },
      ask(p, q, c) { if (q.q === 'scene') return q; if (q.q !== 'action' || c.acted) return null; c.acted = 1; return { ...q, t: 'Your action', opts: q.opts.filter(o => o.hand === c.h.u && o.k === 'bleed') }; },
      tip(c) {
        if (c.st === 'spent') return [Table.slot(c.m.u), 'Acting locked the card and spent its blood.']; if (c.st === 'torpor') return Q && [Table.slot(c.m.u), 'Wounded with no blood: torpor. Pick the vampire.'];
        if (G.a || G.cb || !Q) return null; return Drag.on?.g || sel ? [Table.med(1), 'Drop it on your prey’s orb.'] : [Table.slot(c.h.u), 'This action costs 1 blood. Drag it.'];
      },
      end: () => 'Without blood, only another vampire can rescue it.'
    }
  ],
  // mode: 'tour' (apresentação), 'game' (aberta durante a partida) ou 'hub'
  async open(i, mode = G ? 'game' : 'hub') {
    const again = !!this.on; if (again) this.drop(); modal = null; hidePeek(); Gate.step = Gate.was = null; const R = again ? null : G, sp = S.speed;
    if (R && !this.keep) { let go; const p = new Promise(r => { go = r; }); this.keep = { G: R, rnd, Q, sel, go, ui: { stack: UI.stack, sk: UI.sk, last: UI.last, say: UI.say, log: UI.log, auto: UI.auto } }; R.ui = { onLog() { }, onCard() { }, onHit() { }, beat: async ms => { await p; return UI.beat(ms); }, ask: async (a, q) => { await p; return UI.ask(a, q); } }; }
    if (this.sp === undefined) this.sp = sp; S.speed = 1; Q = null; sel = null; rnd = Math.random; UI.reset();
    const d = LINE.map(l => Decks.get(l.id)), g = new Game([{ name: Gate.me?.name || 'You', deck: Decks.get(S.deck) || d[0], bot: false }, { name: 'Otto', deck: d[1], bot: true, lvl: 1 }, { name: 'Lydia', deck: d[2], bot: true, lvl: 1 }], { ui: null }), sc = this.list[i];
    const card = n => { const c = DB.list.find(c => c.n === n && !c.adv); parseCard(c); return c; }, me = g.ps[0], c = this.on = { i, mode, g, sc, t0: performance.now(), st: '', put: async (k, n, b) => { await g.enter(g.ps[k], { u: g.uid++, c: card(n), blood: b }); const m = g.ps[k].ready.at(-1); m.blood = b; m.fresh = false; m.locked = false; return m; }, deal: n => { const h = { u: g.uid++, c: card(n) }; me.hand.push(h); return h; } };
    Object.assign(g, { turnNo: 1, round: 1, cur: me, phase: 'servos', acted: 0 }); me.hand = []; me.unc = []; me.handX = -7; me.lib.length = Math.min(me.lib.length, 60); for (const p of g.ps) p.unc = p === me ? [] : p.unc.slice(0, 2);
    g.ask = async (p, q) => { if (g.stop) throw new GameOver(); if (p === me) { const r = sc.ask(p, q, c); if (r?.opts.length) return UI.ask(p, { ...r, quiet: true }); } return (p !== me && sc.bot?.(q)) || q.opts.find(o => o.pass) || (q.q === 'strike' && q.opts.find(o => o.S?.hand !== undefined)) || q.opts[0] || null; };
    await sc.set(g, c); if (this.on !== c) return; g.ui = UI; G = g; g.logs = []; UI.say = null; render(); this.loop(c);
    try { await sc.run(g, c); } catch (e) { if (!(e instanceof GameOver)) console.error(e); if (this.on !== c) return; }
    if (this.on !== c) return; c.done = true; Q = null; g.a = g.cb = null; UI.say = null; renderTable(); setTimeout(() => $('.ask .opt')?.focus({ preventScroll: true }), 60);
  },
  drop() { const c = this.on; if (!c) return; this.on = null; c.g.stop = true; const q = Q; if (G === c.g) { Q = null; q?.ok(q.opts[0]); } document.getElementById('coach')?.remove(); },
  close(next) {
    const c = this.on, k = this.keep; this.drop(); if (this.sp !== undefined) { S.speed = this.sp; this.sp = undefined; } modal = null; this.keep = null;
    if (k) { UI.reset(); G = k.G; rnd = k.rnd; Q = k.Q; sel = k.sel; Object.assign(UI, k.ui); for (const p of G.ps) UI.shown[p.i] = p.pool; G.ui = UI; renderTable(); k.go(); return; }
    G = null; Q = null; rnd = Math.random; if (next === 'play') return startGame(); Gate.go('hub');
  },
  bar() { const c = this.on; return c ? `<div class="scbar"><b>${c.i + 1}/3 ${c.sc.t}</b>${c.done ? '' : `<button class="opt pass" data-a="scskip">${c.mode === 'tour' ? 'Skip' : 'Leave scene'}</button>`}</div>` : ''; },
  panel() {
    const c = this.on; if (!c?.done) return ''; const more = c.i < 2, B = (a, l, m) => `<button class="opt ${m ? 'main' : ''}" data-a="${a}">${l}</button>`;
    return `<section class="ask" aria-live="polite"><h2>${esc(c.sc.end(c))}</h2><div class="opts">${more ? B('scnext', 'Next scene', 1) : ''}${c.mode === 'game' ? B('scback', 'Back to the match', !more) : B('scplay', 'Play now', !more)}${c.mode === 'hub' ? B('scback', 'Main menu') : ''}</div></section>`;
  },
  // Destaque ancorado no alvo; some assim que o gesto é feito. Só lê posições e move por transform.
  loop(c) {
    if (this.on !== c) return; const t = c.done || modal ? null : c.sc.tip(c), el = t?.[0], r = el?.getBoundingClientRect(); let k = document.getElementById('coach');
    if (!r?.width) { if (k) k.hidden = true; } else {
      if (!k) { k = document.body.appendChild(document.createElement('div')); k.id = 'coach'; k.innerHTML = '<i></i><p role="status"></p>'; } k.hidden = false; const [ring, p] = k.children, w = r.width + 18, h = Math.min(r.height, innerHeight - r.top) + 18, key = [r.left, r.top, w, h].map(Math.round).join();
      if (p.textContent !== t[1]) p.textContent = t[1]; if (k._k !== key) { k._k = key; ring.style.cssText = `width:${w}px;height:${h}px;transform:translate(${r.left - 9}px,${r.top - 9}px)`; }
      const pw = p.offsetWidth, ph = p.offsetHeight, side = r.top > innerHeight * .7 && r.right + 20 + pw < innerWidth - (innerWidth < 821 ? 4 : 270), x = side ? r.right + 20 : Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)), below = r.top < innerHeight * .45, y = side ? r.top + 8 : below ? Math.min(innerHeight - ph - 8, r.bottom + 20) : Math.max(8, r.top - ph - 22); p.style.transform = `translate(${x}px,${y}px)`;
    }
    setTimeout(() => requestAnimationFrame(() => this.loop(c)), 50);
  }
};
const mScenes = () => sheet(`<h2>Quick tutorial</h2><p class="sub">${G && !Cena.on ? 'Your match waits exactly as it is.' : 'One rule per scene, about a minute each.'}</p><div class="list">${Cena.list.map((s, i) => `<button data-a="scene" data-v="${i}"><span class="sp">${i + 1}. ${s.t}</span><span class="small">Open</span></button>`).join('')}</div><div class="row"><button class="btn pri" data-a="close">Close</button></div>`);
Object.assign(A, {
  scenes: () => { modal = mScenes; G ? renderTable() : render(); }, scene: v => Cena.open(+v, Cena.on?.mode), scnext: () => Cena.open(Cena.on.i + 1, Cena.on.mode), scback: () => Cena.close(), scplay: () => Cena.close('play'),
  scskip: () => { const c = Cena.on; if (c.mode === 'tour' && c.i < 2) Cena.open(c.i + 1, 'tour'); else Cena.close(c.mode === 'tour' ? 'play' : ''); }
});
