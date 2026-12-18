// Micro-cenas: cada uma é uma partida isolada no mesmo motor, com as escolhas reduzidas ao gesto que ensina.
// A partida em andamento fica suspensa (Hold) e volta exatamente de onde parou.
const Cena = {
  on: null, keep: null,
  list: [
    {
      g: 'Mechanics', t: 'Predator and prey', async set(g, c) { c.m = await c.put(0, 'Concordia', 5); c.h = c.deal('Govern the Unaligned'); },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'action' || c.acted) return null; c.acted = 1; return { ...q, t: 'Your action', opts: q.opts.filter(o => o.hand === c.h.u && o.k === 'bleed') }; },
      tip(c) { if (G.a || !Q) return null; if (Drag.on?.g || sel) return [Table.med(1), 'Drop it on your prey’s orb.']; return performance.now() - c.t0 < 2600 ? [Table.med(1), 'This orb is your prey. Empty it to win.'] : [Table.slot(c.h.u), 'Drag this bleed card to your prey.']; },
      end: c => `Your prey’s pool dropped to ${G.ps[1].pool}.`
    },
    {
      g: 'Mechanics', t: 'Stealth and intercept', async set(g, c) { c.m = await c.put(0, 'Belinde', 6); await c.put(1, 'Rinaldo Albizzi', 7); c.h = c.deal('Lost in Crowds'); },
      async run(g, c) { const p = g.ps[0]; await g.beat(900); await g.act(p, g.actions(p).find(o => o.k === 'bleed')); },
      ask(p, q, c) { if (q.q !== 'raiseSt') return null; const l = q.opts.filter(o => o.h === c.h), s = l.filter(o => o.r.req.some(r => r[1] > 1)); return { ...q, t: 'Beat the block', opts: s.length ? s : l }; },
      bot: q => q.q === 'block' && q.opts.find(o => o.k === 'block'),
      tip(c) { if (!Q) return G.a?.cand ? [document.querySelector('.duo'), 'Equal or higher intercept blocks.'] : null; return Drag.on?.g || sel ? [Table.slot('c' + c.m.u), 'Drop it on the acting vampire.'] : [Table.slot(c.h.u), 'Play the Discipline to beat the intercept.']; },
      end: () => 'Stealth 2 beat intercept 1.'
    },
    {
      g: 'Mechanics', t: 'Blood and torpor', async set(g, c) { c.m = await c.put(0, 'Chelsea Blake', 1); c.foe = await c.put(2, 'Theo Bell', 8); c.h = c.deal('Govern the Unaligned'); },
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
    ,
    {
      g: 'Mechanics', t: 'The turn, phase by phase',
      async set(g, c) { c.m = await c.put(0, 'Concordia', 4); c.m.locked = true; c.h = c.deal('Blood Doll'); const ch = DB.list.find(x => x.n === 'Chelsea Blake'); parseCard(ch); g.ps[0].unc = [{ u: g.uid++, c: ch, blood: 4 }]; },
      async run(g, c) { await g.turn(g.ps[0]); },
      ask(p, q, c) {
        if (q.q === 'master') return { ...q, t: 'Master phase: one master card', opts: q.opts.filter(o => o.hand === c.h.u) };
        if (q.q === 'mtarget') return { ...q, opts: q.opts.filter(o => o.m === c.m) };
        if (q.q === 'action') return { ...q, t: 'Minion phase: your vampires act', opts: q.opts.filter(o => o.k === 'bleed' && o.m === c.m) };
        if (q.q === 'influence') { const entered = p.ready.some(m => m.c.n === 'Chelsea Blake'); return { ...q, t: 'Influence: pool becomes a vampire', opts: q.opts.filter(o => entered ? o.pass : o.k === 'inf') }; }
        if (q.q === 'discardPhase') return { ...q, t: 'Discard phase: swap a card, or end', opts: q.opts.filter(o => o.pass) };
        return null;
      },
      tip(c) { const ph = { destravar: 'Unlock: locked cards turn upright.', mestre: 'Master: one master phase action.', servos: 'Minion: each ready minion may act.', 'influência': 'Influence: move pool onto uncontrolled vampires.', descarte: 'Discard: swap one card, then refill.' }[G.phase]; return ph && Q ? [Table.med(0), ph] : null; },
      end: () => 'Unlock, master, minion, influence, discard. That is a turn.'
    },
    {
      g: 'Mechanics', t: 'Influence',
      async set(g, c) { const ch = DB.list.find(x => x.n === 'Chelsea Blake'); parseCard(ch); g.ps[0].unc = [{ u: g.uid++, c: ch, blood: 2 }]; g.ps[0].pool = 20; g.turnNo = 5; },
      async run(g, c) { await g.influence(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'influence') return null; const entered = p.ready.some(m => m.c.n === 'Chelsea Blake'); return { ...q, opts: q.opts.filter(o => entered ? o.pass : o.k === 'inf') }; },
      tip(c) { return Q ? [Table.med(0), 'Transfers move your pool onto her. Full blood: she enters play.'] : null; },
      end: c => `Chelsea Blake is ready, and your pool is ${G.ps[0].pool}.`
    },
    {
      g: 'Mechanics', t: 'Hunt',
      async set(g, c) { c.m = await c.put(0, 'Chelsea Blake', 0); c.n = await c.put(0, 'Concordia', 5); },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'action') return null; return { ...q, opts: q.opts.filter(o => o.k === 'hunt' ? o.m === c.m : o.pass && c.m.blood > 0) }; },
      tip(c) { return Q ? [Table.slot(c.m.u), c.m.blood ? 'Fed. The others may act now.' : 'Empty: hunting comes before everything.'] : null; },
      end: () => 'A hunt is undirected, +1 stealth, and refills 1 blood.'
    },
    {
      g: 'Mechanics', t: 'Combat',
      async set(g, c) { c.m = await c.put(0, 'Theo Bell', 7); c.foe = await c.put(1, 'Chelsea Blake', 5); c.h = c.deal('Torn Signpost'); },
      async run(g, c) { await g.combat(c.m, c.foe, null); },
      ask(p, q, c) { if (q.q === 'pre') return { ...q, opts: q.opts.filter(o => o.h === c.h || o.pass).sort((a, b) => (b.label || '').localeCompare(a.label || '')) }; if (['man', 'press', 'prevent'].includes(q.q)) return { ...q, opts: q.opts.filter(o => o.pass) }; if (q.q === 'strike') return { ...q, opts: q.opts.filter(o => o.S?.hand !== undefined) }; return null; },
      tip(c) { return Q ? [Table.slot(c.m.u), 'Range, then strikes. Torn Signpost makes the hand strike heavier.'] : null; },
      end: c => `Chelsea Blake has ${Math.max(0, c.foe.blood)} blood left${c.foe.torpor ? ' and is in torpor' : ''}.`
    },
    {
      g: 'Mechanics', t: 'Rescue from torpor',
      async set(g, c) { c.m = await c.put(0, 'Concordia', 5); c.t = await c.put(0, 'Chelsea Blake', 0); c.t.torpor = true; },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'action') return null; return { ...q, opts: q.opts.filter(o => o.k === 'rescue' || (o.pass && !c.t.torpor)) }; },
      tip(c) { return Q ? [Table.slot(c.t.u), 'Another vampire pays 2 blood to pull her out of torpor.'] : null; },
      end: () => 'Rescued vampires return locked, with the blood they were given.'
    },
    {
      g: 'Mechanics', t: 'Vote and referendum',
      async set(g, c) { c.m = await c.put(0, 'Belinde', 6); c.h = c.deal('Kine Resources Contested'); g.ps[1].pool = 20; },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) {
        if (q.q === 'action') return { ...q, opts: q.opts.filter(o => o.hand === c.h.u || (o.pass && c.done)) };
        if (q.q === 'vote') { c.done = 1; return { ...q, opts: q.opts.filter(o => o.s > 0 || o.pass) }; }
        if (q.q === 'point') { c.alloc = (c.alloc || 0) + 1; const t = c.alloc <= 3 ? G.ps[1] : G.ps[2]; return { ...q, t: 'Allocate the damage', opts: q.opts.filter(o => o.p === t || o.label.startsWith(t.name)) }; }
        return null;
      },
      tip(c) { return Q ? [Table.slot(c.m.u), 'A Prince casts 2 votes. Referendums need more for than against.'] : null; },
      end: c => `The referendum passed. Your prey is at ${G.ps[1].pool} pool.`
    },
    {
      g: 'Mechanics', t: 'Bleed and bounce',
      async set(g, c) { c.m = await c.put(0, 'Chelsea Blake', 5); c.foe = await c.put(2, 'Theo Bell', 7); c.h = c.deal('Deflection'); },
      async run(g, c) { const p = g.ps[2]; g.cur = p; await g.act(p, g.actions(p).find(o => o.k === 'bleed')); },
      ask(p, q, c) {
        if (q.q === 'bleedReact') return { ...q, t: 'Your predator bleeds you. Bounce it', opts: q.opts.filter(o => o.h === c.h) };
        if (q.q === 'bounceTo') return { ...q, opts: q.opts.filter(o => o.p === G.ps[1]) };
        return null;
      },
      tip(c) { return Q ? [Table.slot(c.h.u), 'Deflection sends the bleed to your prey instead.'] : null; },
      end: c => `The bleed landed on your prey: ${G.ps[1].pool} pool. Yours is untouched.`
    },
    {
      g: 'Mechanics', t: 'Equip and recruit',
      async set(g, c) { c.m = await c.put(0, 'Theo Bell', 7); c.n = await c.put(0, 'Belinde', 6); c.h = c.deal('.44 Magnum'); c.r = c.deal('Raven Spy'); },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'action') return null; return { ...q, opts: q.opts.filter(o => o.k === 'equip' || o.k === 'employ' || (o.pass && c.m.att.length && c.n.att.length)) }; },
      tip(c) { return Q ? [Table.slot(c.h.u), 'Equipment and retainers attach to the acting vampire.'] : null; },
      end: () => 'The Magnum strikes for 2 at long range. The Raven Spy watches (+1 intercept).'
    },
    {
      g: 'Mechanics', t: 'Oust and victory points',
      async set(g, c) { c.m = await c.put(0, 'Concordia', 6); c.h = c.deal('Govern the Unaligned'); g.ps[1].pool = 2; },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'action') return null; return { ...q, opts: q.opts.filter(o => (o.hand === c.h.u && o.k === 'bleed') || (o.pass && G.ps[1].out)) }; },
      tip(c) { return Q ? [Table.med(1), 'Your prey has 2 pool. Govern bleeds for 3. Finish them.'] : null; },
      end: c => `Ousted. You gain 1 victory point and 6 pool: ${G.ps[0].pool} pool, ${G.ps[0].vp} VP.`
    },
    {
      g: 'Archetypes', t: 'Bleed',
      async set(g, c) { c.m = await c.put(0, 'Chelsea Blake', 5); c.h = c.deal('Govern the Unaligned'); c.x = c.deal('Conditioning'); g.ps[1].pool = 12; },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) {
        if (q.q === 'action') return { ...q, opts: q.opts.filter(o => (o.hand === c.h.u && o.k === 'bleed') || (o.pass && c.done)) };
        if (q.q === 'bleedMod' || q.q === 'ann') { c.done = 1; return { ...q, opts: q.opts.filter(o => o.h === c.x || o.pass) }; }
        return null;
      },
      tip(c) { return Q ? [Table.med(1), 'Bleed decks stack modifiers until the pool breaks.'] : null; },
      end: c => `One action, ${12 - G.ps[1].pool} pool gone. That is the Bleed plan.`
    },
    {
      g: 'Archetypes', t: 'Wall',
      async set(g, c) { c.m = await c.put(0, 'Belinde', 6); c.m.locked = true; c.foe = await c.put(2, 'Theo Bell', 7); c.h = c.deal('Second Tradition: Domain'); },
      async run(g, c) { const p = g.ps[2]; g.cur = p; await g.act(p, g.actions(p).find(o => o.k === 'bleed')); },
      ask(p, q, c) {
        if (q.q === 'block') return { ...q, opts: q.opts.filter(o => o.h === c.h || o.k === 'block') };
        if (['pre', 'man', 'press', 'prevent'].includes(q.q)) return { ...q, opts: q.opts.filter(o => o.pass) };
        if (q.q === 'strike') return { ...q, opts: q.opts.filter(o => o.S?.hand !== undefined) };
        return null;
      },
      tip(c) { return Q ? [Table.slot(c.m.u), 'Wall decks wake, block, and make every action cost combat.'] : null; },
      end: c => `Blocked. Your pool is still ${G.ps[0].pool}. That is the Wall plan.`
    },
    {
      g: 'Archetypes', t: 'Combat',
      async set(g, c) { c.m = await c.put(0, 'Theo Bell', 7); c.foe = await c.put(1, 'Chelsea Blake', 5); c.h = c.deal('Immortal Grapple'); c.x = c.deal('Torn Signpost'); },
      async run(g, c) { await g.combat(c.m, c.foe, null); },
      ask(p, q, c) {
        if (q.q === 'pre') return { ...q, opts: q.opts.filter(o => o.h === c.h || o.h === c.x || o.pass).sort((a, b) => (b.h === c.h) - (a.h === c.h) || (b.label || '').localeCompare(a.label || '')) };
        if (q.q === 'bstr') return { ...q, opts: q.opts.filter(o => o.h === c.h || o.pass).sort((a, b) => (b.label || '').length - (a.label || '').length) };
        if (['man', 'press', 'prevent'].includes(q.q)) return { ...q, opts: q.opts.filter(o => o.pass) };
        if (q.q === 'strike') return { ...q, opts: q.opts.filter(o => o.S?.hand !== undefined) };
        return null;
      },
      tip(c) { return Q ? [Table.slot(c.m.u), 'Grapple holds them close. Then the hands do the work.'] : null; },
      end: c => `${c.foe.torpor ? 'Torpor' : 'Bloodied'}: combat decks remove blockers from the table.`
    },
    {
      g: 'Archetypes', t: 'Vote',
      async set(g, c) { c.m = await c.put(0, 'Belinde', 6); c.h = c.deal('Parity Shift'); g.ps[0].pool = 12; g.ps[1].pool = 24; },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) {
        if (q.q === 'action') return { ...q, opts: q.opts.filter(o => o.hand === c.h.u || (o.pass && c.done)) };
        if (q.q === 'vote') { c.done = 1; return { ...q, opts: q.opts.filter(o => o.s > 0 || o.pass) }; }
        if (q.q === 'rich') return { ...q, opts: q.opts.filter(o => o.p === G.ps[1] || o.label.startsWith(G.ps[1].name)) };
        if (q.q === 'gainTo') return { ...q, opts: q.opts.filter(o => o.p === p || o.label === p.name) };
        return null;
      },
      tip(c) { return Q ? [Table.med(1), 'Parity Shift steals pool from whoever is ahead. Titles are votes.'] : null; },
      end: c => `Pool moved: you ${G.ps[0].pool}, your prey ${G.ps[1].pool}. That is the Vote plan.`
    },
    {
      g: 'Archetypes', t: 'Allies',
      async set(g, c) { c.m = await c.put(0, 'Concordia', 6); c.h = c.deal('Carlton Van Wyk'); },
      async run(g, c) { await g.minions(g.ps[0]); },
      ask(p, q, c) { if (q.q !== 'action') return null; return { ...q, opts: q.opts.filter(o => o.k === 'recruit' || (o.pass && G.ps[0].ready.some(m => m.ally))) }; },
      tip(c) { return Q ? [Table.slot(c.h.u), 'Allies are minions too: they bleed, block and fight.'] : null; },
      end: () => 'Carlton Van Wyk is ready next turn: he bleeds, blocks and fights like any minion.'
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
    await sc.set(g, c); if (this.on !== c) return; me.handX = Math.min(0, me.hand.length - 7); g.ui = UI; G = g; g.logs = []; UI.say = null; render(); this.loop(c);
    try { await sc.run(g, c); } catch (e) { if (!(e instanceof GameOver)) console.error(e); if (this.on !== c) return; }
    if (this.on !== c) return; c.done = true; Q = null; g.a = g.cb = null; UI.say = null; renderTable(); setTimeout(() => $('.ask .opt')?.focus({ preventScroll: true }), 60);
  },
  drop() { const c = this.on; if (!c) return; this.on = null; c.g.stop = true; const q = Q; if (G === c.g) { Q = null; q?.ok(q.opts[0]); } document.getElementById('coach')?.remove(); },
  close(next) {
    const c = this.on, k = this.keep; this.drop(); if (this.sp !== undefined) { S.speed = this.sp; this.sp = undefined; } modal = null; this.keep = null;
    if (k) { UI.reset(); G = k.G; rnd = k.rnd; Q = k.Q; sel = k.sel; Object.assign(UI, k.ui); for (const p of G.ps) UI.shown[p.i] = p.pool; G.ui = UI; renderTable(); k.go(); return; }
    G = null; Q = null; rnd = Math.random; if (next === 'play') return startGame(); Gate.go('hub');
  },
  bar() { const c = this.on; return c ? `<div class="scbar"><b>${c.i + 1}/${this.list.length} ${c.sc.t}</b>${c.done ? '' : `<button class="opt pass" data-a="scskip">${c.mode === 'tour' ? 'Skip' : 'Leave scene'}</button>`}</div>` : ''; },
  panel() {
    const c = this.on; if (!c?.done) return ''; const more = c.mode !== 'tour' && c.i < this.list.length - 1, B = (a, l, m) => `<button class="opt ${m ? 'main' : ''}" data-a="${a}">${l}</button>`;
    return `<section class="ask" aria-live="polite"><h2>${esc(c.sc.end(c))}</h2><div class="opts">${more ? B('scnext', 'Next scene', 1) : ''}${c.mode === 'game' ? B('scback', 'Back to the match', !more) : B('scplay', 'Play now', !more)}${c.mode === 'hub' ? B('scback', 'Main menu') : ''}</div></section>`;
  },
  // Inclinação do alvo em graus: as cartas da mão ficam em leque, e o contorno precisa acompanhar.
  tilt(el) { let a = 0; for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e), m = s.transform; if (m.startsWith('matrix(')) { const v = m.slice(7).split(','); a += Math.atan2(+v[1], +v[0]) * 180 / Math.PI; } if (s.rotate.endsWith('deg')) a += parseFloat(s.rotate) || 0; } return Math.abs(a) < .05 ? 0 : a; },
  // Destaque ancorado no alvo; some assim que o gesto é feito. Só lê posições e move por transform.
  loop(c) {
    if (this.on !== c) return; const t = c.done || modal ? null : c.sc.tip(c), at = t?.[0], el = (at?.matches('.slot') && at.querySelector('.card')) || (at?.matches('.gem') && at.querySelector('.glass2')) || at, r = el?.getBoundingClientRect(); let k = document.getElementById('coach');
    if (!r?.width) { if (k) k.hidden = true; } else {
      if (!k) { k = document.body.appendChild(document.createElement('div')); k.id = 'coach'; k.innerHTML = '<i></i><p role="status"></p>'; } k.hidden = false; const [ring, p] = k.children, a = this.tilt(el), w = a ? el.offsetWidth : r.width, h = a ? el.offsetHeight : r.height, key = [r.left, r.top, w, h, a * 10].map(Math.round).join();
      if (p.textContent !== t[1]) p.textContent = t[1]; if (k._k !== key) { k._k = key; ring.style.cssText = `width:${w}px;height:${h}px;border-radius:${getComputedStyle(el).borderRadius};transform:translate(${r.left + (r.width - w) / 2}px,${r.top + (r.height - h) / 2}px) rotate(${a}deg)`; }
      const pw = p.offsetWidth, ph = p.offsetHeight, side = r.top > innerHeight * .7 && r.right + 20 + pw < innerWidth - (innerWidth < 821 ? 4 : 270), x = side ? r.right + 20 : Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)), below = r.top < innerHeight * .45, y = side ? r.top + 8 : below ? Math.min(innerHeight - ph - 8, r.bottom + 20) : Math.max(8, r.top - ph - 22); p.style.transform = `translate(${x}px,${y}px)`;
    }
    setTimeout(() => requestAnimationFrame(() => this.loop(c)), 50);
  }
};
const mScenes = () => sheet(`<h2>Quick tutorial</h2><p class="sub">${G && !Cena.on ? 'Your match waits exactly as it is.' : 'One rule per scene, about a minute each.'}</p>${[...new Set(Cena.list.map(s => s.g))].map(g => `<h3 class="scg">${g}</h3><div class="list">${Cena.list.map((s, i) => s.g === g ? `<button data-a="scene" data-v="${i}"><i class="sn" aria-hidden="true">${i + 1}</i><span class="sp">${s.t}</span></button>` : '').join('')}</div>`).join('')}<div class="row"><button class="btn pri" data-a="close">Close</button></div>`);
Object.assign(A, {
  scenes: () => { modal = mScenes; G ? renderTable() : render(); }, scene: v => Cena.open(+v, Cena.on?.mode), scnext: () => Cena.open(Cena.on.i + 1, Cena.on.mode), scback: () => Cena.close(), scplay: () => Cena.close('play'),
  scskip: () => { const c = Cena.on; if (c.mode === 'tour' && c.i < 2) Cena.open(c.i + 1, 'tour'); else Cena.close(c.mode === 'tour' ? 'play' : ''); }
});
