// Bots: cada opção recebe uma nota; o nível decide quanto ruído entra na escolha.
const LEVELS = [{ n: 'Neonate', noise: 5 }, { n: 'Ancilla', noise: 1.6 }, { n: 'Elder', noise: .25 }];
const Bot = {
  pick(g, p, q) {
    const z = LEVELS[p.lvl].noise; let best = null, bs = -1e9;
    for (const o of q.opts) { const s = (o.pass ? this.pass(g, p, q) : this.score(g, p, q, o)) + rnd() * z * .6 + rnd() * .05; if (s > bs) { bs = s; best = o; } }
    return best;
  },
  pass(g, p, q) { return q.q === 'strike' ? -9 : 0; },
  // Arquétipo do próprio deck pelas assinaturas do playgroup (contagem de módulos)
  archOf(deck) {
    if (deck._arch) return deck._arch;
    const { li } = Decks.split(deck); let pa = 0, vote = 0, bleedA = 0, bleedM = 0, stealth = 0, combat = 0, react = 0, intc = 0, allies = 0;
    for (const [c, n] of li) { parseCard(c);
      if (c.ty.includes('Political Action')) pa += n;
      if (c.ty.includes('Ally') || c.ty.includes('Retainer')) allies += n;
      for (const r of c.modes) { const e = r.e;
        if (r.k === 'AM' && e.votes) vote += n;
        if (r.k === 'A' && e.act?.t === 'bleed') bleedA += n;
        if (r.k === 'AM' && e.bl) bleedM += n;
        if ((r.k === 'AM' || r.k === 'A') && (e.st || e.bst)) stealth += n;
        if (r.k === 'C') combat += n;
        if (r.k === 'R') { react += n; if (e.int) intc += n; }
      }
    }
    const bleed = bleedA + bleedM;
    deck._arch = pa >= 8 || pa + vote >= 14 ? 'vote' : bleed >= 8 && stealth >= 14 && combat < 20 ? 'stealth-bleed' : bleedM >= 8 && bleedA >= 8 && stealth <= 8 ? 'powerbleed' : react >= 16 && intc >= 8 && bleed <= 2 ? 'wall' : combat >= 28 && bleed >= 9 ? 'grinder' : combat >= 28 && bleed <= 8 ? 'combat' : allies >= 8 ? 'swarm' : 'toolbox';
    return deck._arch;
  },
  arch(g, p) { return p.legacyBot ? 'legacy' : this.archOf(p.deck); },
  // dano esperado do predador no próximo turno (bleeds prontos + votos)
  predDmg(g, p) { const pred = g.prev(p); return g.ready(pred).filter(m => !m.locked).reduce((s, m) => s + Math.max(0, g.bleed(m)), 0) + Math.min(3, this.tv(g, pred) > this.tv(g, p) ? 2 : 0); },
  // Nota de um roteiro de carta: número fixo ou função
  sv(g, p, q, o, S) { const v = typeof S.v === 'function' ? S.v(g, q.a || q.C, o.m, q.s || q.b) : S.v ?? 1; return v - this.cost(g, o); },
  // Quanto dói deixar esta carta adversária resolver
  diVal(g, p, c) {
    const a = g.a, C = g.cb, r = c.r, e = r.e, foe = c.p, prey = g.next(p);
    if (!p.legacyBot) { // critério do Marcelino: reforça a presa > prejudica direto > resposta barata > custo de oportunidade
      let v = 0; const reinforcesPrey = foe === prey && (r.k === 'M' || r.k === 'A' || r.k === 'E' || r.k === 'L');
      if (reinforcesPrey) v += 2.6;
      if (r.k === 'P') v += e.pol?.t === 'alloc' ? 2.6 : 3;
      if (r.k === 'AM' && a?.k === 'bleed' && a.tp === p) v += (e.bl ? a.bleed() + e.bl >= p.pool ? 30 : e.bl * 1.1 : 0) + (e.st ? (a.bleed() >= p.pool - 2 ? 25 : a.bleed() * .6) : 0);
      if (r.k === 'R' && a?.p === p) v += e.bounce ? a.bleed() * 1.1 : e.int ? this.worth(g, a) * .5 : 0;
      if (r.k === 'C' && C) { const s = C.S.find(s => s.p === p); v += s && (e.strike?.agg || e.strike?.ko) ? this.val(s.m) * .5 : e.grap ? 2.2 : .3; }
      if (r.k === 'A') v += 1.4; if (r.k === 'L') v += 2; if (r.k === 'E') v += .4;
      if (/villein|dreams of the sphinx/i.test(c.h.c.n)) v -= 3; // não gastar cancelamento nisso
      if (this.predDmg(g, p) >= 4 && foe !== g.prev(p)) v -= 1.2; // guardar espaço p/ Archon/DI do predador
      return v;
    }
    if (foe === prey && r.k !== 'R' && r.k !== 'C') return -1;
    if (r.k === 'P') return e.pol?.t === 'alloc' ? 2.2 : 2.5; if (r.k === 'AM' && a?.k === 'bleed' && a.tp === p) return (e.bl ? a.bleed() + e.bl >= p.pool ? 30 : e.bl * .9 : 0) + (e.st ? (a.bleed() >= p.pool - 2 ? 25 : a.bleed() * .5) : 0);
    if (r.k === 'R' && a?.p === p) return e.bounce ? a.bleed() * .9 : e.int ? this.worth(g, a) * .4 : 0; if (r.k === 'C' && C) { const s = C.S.find(s => s.p === p); return s && (e.strike?.agg || e.strike?.ko) ? this.val(s.m) * .4 : .2; }
    return { A: 1.2, E: .8, L: 1.8 }[r.k] ?? .3;
  },
  cost(g, o) { if (!o.h) return .3; const [b, q] = g.cost(o.h.c); return .35 + b * .8 + q * .9; },
  val(m) { return m.ally ? 2 + m.blood : m.c.cap * .7 + (VOTES[m.title] || 0) + m.att.length; },
  // ameaça de bloqueio contra uma ação
  risk(g, p, m, st, dir, tp) { const qs = dir ? [tp] : [g.next(p), g.prev(p)]; let r = 0; for (const b of qs.flatMap(q => g.ready(q))) if (!b.locked) { const i = g.st(b, 'int'); r = Math.max(r, i >= st ? .55 : i === st - 1 ? .25 : .1); } const help = p.hand.filter(h => h.c.modes.some(x => x.k === 'AM' && x.e.st && g.can(m, h.c, x))).length; if (p.legacyBot) return r * Math.max(.2, 1 - help * .3);
    // conta em sequência: blockers desvirados em fila + margem de surpresa vs stealth total jogável
    const blockers = qs.flatMap(q => g.ready(q)).filter(b => !b.locked).map(b => g.st(b, 'int')).sort((a, b) => b - a);
    if (!blockers.length) return .02;
    const stHand = p.hand.reduce((s, h) => s + Math.max(0, ...h.c.modes.filter(x => x.k === 'AM' && x.e.st && g.can(m, h.c, x)).map(x => x.e.st)), 0);
    const cover = st + stHand, need = blockers[0] + 1; // +1 surpresa (wake/location)
    let seq = cover > need ? .08 : cover === need ? .3 : cover === need - 1 ? .55 : .72;
    if (blockers.length > 1 && blockers[1] >= cover - 1) seq = Math.min(.92, seq + .12); // segundo blocker também alcança
    return Math.max(r * .5, seq); },
  // valor de um resultado político para p
  polVal(g, p, d) { const prey = g.next(p), pred = g.prev(p); let v = 0; for (const [q, n] of d) if (!q.out && n) { const kill = q.pool + n <= 0; if (q === p) v += n * 1.3 - (kill ? 100 : 0); else if (q === prey) v += -n * 1.1 + (kill ? 40 : 0); else v += (q === pred ? -.45 : -.15) * n - (kill ? (g.prev(q) === p ? -40 : 14) : 0); } return v; },
  power(g, s, long) { const m = s.m; let b = long ? 0 : g.str(m) + s.str; for (const x of g.srcs(m)) { const S = x.e.strike; if (S && (S.r || !long)) b = Math.max(b, S.dmg || (S.hand !== undefined ? g.str(m) + S.hand : 0)); } if (s.p && !s.hid) for (const h of s.p.hand) for (const r of h.c.modes) if (r.k === 'C' && r.e.strike && g.can(m, h.c, r) && (r.e.strike.r || !long)) b = Math.max(b, r.e.strike.dmg || (r.e.strike.hand !== undefined ? g.str(m) + r.e.strike.hand : 0)); return b; },
  fight(g, m, t) { const a = this.power(g, { m, p: m.ctrl, str: 0 }), b = this.power(g, { m: t, p: t.ctrl, str: 0, hid: 1 }); const ce = m.ctrl.hand.some(h => h.c.modes.some(r => r.k === 'C' && r.e.strike?.ce && g.can(m, h.c, r))); return (a > t.blood ? this.val(t) : a * .7) - (ce ? .3 : b > m.blood ? this.val(m) : b * .7); },
  score(g, p, q, o) {
    const prey = g.next(p), pred = g.prev(p), e = o.e || {}, a = q.a;
    if (q.q === 'sc' || (o.k === 'sc' && !(q.q === 'action' && o.m))) return o.v ?? 1; const SX = o.k === 'play' && (e.amS || e.cS); if (SX && q.q !== 'cx') return this.sv(g, p, q, o, SX);
    switch (q.q) {
      case 'di': return this.diVal(g, p, q.ctx) - 2.2 - (p.pool < 6 ? 1 : 0); case 'cx': return (q.ctx.r.e.strike ? 1.6 : q.ctx.r.k === 'R' ? 2.4 : 1.2) - this.cost(g, o);
      case 'aim': return 1.6 - this.cost(g, o); case 'obey': return 1.2 + this.threat(g, p, a) * .5 - this.fight(g, q.b, a.m) * .5 - this.cost(g, o);
      case 'discard': case 'discardPhase': case 'peek': { if (o.k === 'event') return typeof e.evV === 'function' ? e.evV(g, p) : e.evV ?? 1.5; if (o.x) return this.useVal(p, o); const c = o.h.c, dup = p.hand.filter(h => h.c.id === c.id).length; if (q.q === 'peek') return c.cost ? 2 : 1; const use = this.usable(g, p, c); let prot = 0;
        if (!p.legacyBot) { const wake = c.modes.some(r => r.e.wake || r.e.okLocked), bounce = c.modes.some(r => r.e.bounce), red = c.modes.some(r => r.e.reduce);
          if (wake || bounce) prot -= 4; else if (red) prot -= 1.5;
          const stN = p.hand.filter(h => h.c.modes.some(r => r.k === 'AM' && r.e.st)).length, cbN = p.hand.filter(h => h.c.ty.includes('Combat')).length;
          if (c.modes.some(r => r.k === 'AM' && r.e.st) && stN > 3) prot += 1.2;
          if (c.ty.includes('Combat') && cbN > 3) prot += 1;
          if (c.ty.includes('Master') && g.cost(c)[1] > p.pool - 4) prot += 2; }
        return prot + (q.q === 'discardPhase' ? -1.2 : 0) + (use ? 0 : 2.5) + (c.modes.some(r => r.ok) ? 0 : 4) + (dup - 1) * .7 + (c.modes.some(r => r.e.uniq) && g.holds(p, c) ? 3 : 0) + (c.modes.some(r => r.e.g1) && g.onceG.has(c.n) ? 5 : 0); }
      case 'withdraw': return p.pool < 8 ? 3 : -3; case 'contest': return o.k === 'yes' ? (p.pool > 8 ? 2 : -2) : 0; case 'contestT': return o.k === 'yes' ? (q.m.blood > 2 ? 2 : -1) : 0;
      case 'feed': return 2 + (g.cap(o.m) - o.m.blood) * .3 - o.m.blood * .2; case 'dreams': return 1.5; case 'trouble': return q.v.length; case 'jack': return o.k === 'pool' ? (p.pool > 12 ? 1 : 0) : o.m.blood > 3 ? 1.2 : -1;
      case 'doll': return o.k === 'in' ? (q.m.blood > 2 ? 2 : p.pool < 5 ? 3 : -1) : -2;
      case 'tap': return q.m.blood - o.n >= 1 ? o.n : p.pool < 6 ? o.n - 2 : -3;
      case 'master': if (o.x) return this.useVal(p, o); return this.masterVal(g, p, o);
      case 'mtarget': { const m = o.m, mine = m.ctrl === p, i = e.minst || q.e.minst; if (i?.t === 'sc') return i.tv ? i.tv(g, p, m) : 1; if (q.e.tv) return q.e.tv(g, p, m); if (q.e.noBlk || q.e.fame || q.e.haven) return (mine ? -20 : 0) + (m.ctrl === prey ? 5 : 0) + g.st(m, 'int') * 2 + m.c.cap * .3; if (i?.t === 'lock') return (mine ? -20 : 0) + (m.ctrl === prey ? 5 : 0) + g.st(m, 'int') * 3 + m.c.cap * .2; if (i?.t === 'tap') return m.blood; if (q.e.disc) return m.c.cap * .3 + (g.lv(m, q.e.disc) === 1 ? 3 : 0); return (mine ? 5 : -20) + (g.cap(m) - m.blood) * .5 + m.c.cap * .2; }
      case 'sudden': { const v = this.masterVal(g, q.o.h ? g.cur : p, q.o); return v > 4 && g.cur !== prey ? v - 3.5 : g.cur === prey ? v - 4 : -1; }
      case 'action': return o.x && !o.m ? this.useVal(p, o) : this.actVal(g, p, o, prey, pred);
      case 'target': { const t = o.x, k = q.o.k; if (k === 'sc') return q.o.act.tv ? q.o.act.tv(g, p, t) : t.ctrl === prey || t.p === prey || t === prey ? 3 : 1; if (t === prey) return 6; if (k === 'fight') return this.fight(g, q.o.m, t) + (t.ctrl === prey ? 2 : t.ctrl === pred ? 1 : 0); if (k === 'unc') return t.blood + 3 - (t.c.cap - t.blood) * .3; if (k === 'search') return g.cost(t.c)[1] + (t.c.modes[0].e.strike ? 2 : 1); return (t.p || t.ctrl) === prey ? 3 : 1; }
      case 'ann': return 1 - this.cost(g, o) - (e.selfAgg ? 2 : 0) + (a.k === 'bleed' ? .6 : 0);
      case 'bleedMod': { const b = a.bleed(), n = o.n || e.bl || 0, kill = b + n >= a.tp.pool; if (b >= a.tp.pool) return -5; let v = (kill ? 30 : n * (a.tp === prey ? 1.3 : .1)) - this.cost(g, o) - (a.m.blood - (o.h ? g.cost(o.h.c)[0] : 0) < 1 ? 1.5 : 0);
        if (!p.legacyBot && !kill) { const cap = a.m.ally ? 0 : g.cap(a.m);
          if (cap > 5 && b + n >= 4) v -= 2 + (b + n - 3) * .8; // teto 3 c/ vampiro caro: Archon Investigation
          if (cap <= 5 && b + n >= 4) v += .8; // isca de Archon com barato
          if (a.tp.pool > 12 && n >= 3) v -= .8; } // guardar modificador grande p/ turno do oust
        return v; }
      case 'after': return e.unl ? 2 : 2 - this.cost(g, o); case 'unlockAfter': return 2;
      case 'block': if (o.k === 'hell') return this.threat(g, p, a) - (a.stealth() > 2 ? 9 : 0); return this.blockVal(g, p, q, o.tg ? { ...o, m: o.tg } : o, prey);
      case 'raiseSt': { const need = g.icept(q.b, a) - a.stealth() + 1, n = (o.n || e.st || 0) + (e.bint || 0) + (e.fail ? 9 : 0), v = this.worth(g, a); if (e.endAct) return .2; const tot = p.hand.reduce((s, h) => s + Math.max(0, ...h.c.modes.filter(r => r.k === 'AM' && r.e.st && !r.e.after && g.can(a.m, h.c, r)).map(r => r.e.st)), 0); return (n >= need ? v : tot >= need ? v * .7 : -2) - this.cost(g, o) - Math.max(0, n - need) * .3; }
      case 'raiseInt': { const need = a.stealth() - g.icept(q.b, a), n = o.n || e.forO?.n || e.int || 0; const tot = p.hand.reduce((s, h) => s + Math.max(0, ...h.c.modes.filter(r => r.k === 'R' && r.e.int && g.can(q.b, h.c, r)).map(r => r.e.int)), 0); return (n >= need ? this.threat(g, p, a) : tot >= need ? this.threat(g, p, a) * .6 : -2) - this.cost(g, o); }
      case 'bleedReact': { const b = a.bleed(), die = b >= p.pool; if (e.archon) return b + this.val(a.m) * .5; if (o.e.bounce) return b * 1.2 + (die ? 50 : 0) - this.cost(g, o) - (b < 2 ? 1.5 : 0); if (o.e.reduce) return Math.min(b, o.e.reduce) * 1.1 + (die ? 40 : 0) - this.cost(g, o); const can = p.hand.some(h => h.c.modes.some(r => (r.e.bounce || r.e.reduce) && g.can(o.m, h.c, r))); return can ? b + (die ? 45 : 0) - 1 : -3; }
      case 'bounceTo': return o.p === prey ? 5 : o.p === pred ? 0 : 1;
      case 'delay': { const t = q.V.t; return (t.fx ? (t.fx.bad === p ? 6 : t.fx.own !== p ? 1.5 : -1) : -this.polVal(g, p, t.d)) - 1.5; } case 'victim': return (o.m.ctrl === prey ? 5 : 0) + this.val(o.m);
      case 'diabBlock': return q.opts.length ? 1.5 : 0; case 'disc': return 3;
      case 'point': { const d = new Map(q.d); d.set(o.p, d.get(o.p) - 1); return this.polVal(g, p, d); } case 'gainTo': return o.p === p ? 5 : o.p === prey ? -4 : 0; case 'rich': return o.p === prey ? 6 : 0; case 'boon': return o.v; case 'titleTo': return o.m.ctrl === p ? 5 + o.m.c.cap * .1 - (o.m.title ? 4 : 0) : -5;
      case 'vote': return this.voteVal(g, p, q, o);
      case 'pre': return (e.env || 0) * 1.5 + ((e.str || 0) + (e.setStr ? e.setStr - 1 : 0)) * 1.1 - this.cost(g, o) - .2;
      case 'bstr': return (e.grap ? this.power(g, q.s) > 1 ? 2.4 : -1 : 1.2) - this.cost(g, o);
      case 'man': { const s = q.s, oh = { ...s.opp, hid: 1 }, net = l => this.power(g, s, l) - this.power(g, oh, l); const L = q.C.range === 'long'; return net(!L) - net(L) - this.cost(g, o) - .3; }
      case 'strike': return this.strikeVal(g, p, q, o);
      case 'addl': return this.power(g, q.s, q.C.range === 'long') * 1.1 - this.cost(g, o) - .4; case 'eor': if (!q.s.opp.lost) return 0; return q.s.opp.lost * 1.1 - .5;
      case 'prevent': { const k = e.prev > 50 ? q.n : e.prev ?? q.n; const ko = q.agg || q.n > q.m.blood; return (q.agg ? (k >= q.n ? 9 : .5) : Math.min(k, q.n) * .9 + (ko && q.n - k <= q.m.blood ? 5 : 0)) - this.cost(g, o); } case 'x': return -Math.abs(q.n - 1 - o.n);
      case 'press': { const s = q.s, w = this.power(g, s) - this.power(g, { ...s.opp, hid: 1 }) + (s.m.blood - s.opp.m.blood) * .4, going = /about to continue/.test(q.t); return (going ? -w : w) - .9 - this.cost(g, o); }
      case 'influence': return this.infVal(g, p, o, prey);
    }
    return 0;
  },
  usable(g, p, c) { const ms = [...p.ready, ...p.unc.map(u => ({ c: u.c, att: [], e: {}, title: (u.c.title || '').toLowerCase(), sect: u.c.sect }))]; if (c.ty.includes('Master')) return !c.cr.length || ms.some(m => c.cr.some(x => norm(x) === norm(m.c.clan) || x.toLowerCase() === m.sect)); return c.modes.some(r => ms.some(m => g.can(m, c, r))); },
  useVal(p, o) { if (o.k === 'sc') return o.v ?? 1; return { coven: 1.5 + (o.m ? (o.m.c.cap - o.m.blood) * .3 : 0), dhand: -1, dunc: 2 + (o.un ? (o.un.blood + 1 >= o.un.c.cap ? 2 : o.un.blood * .1) : 0), unc: 4 + (o.un?.blood || 0) * .1, ltrans: 3, ldisc: p.hand.some(h => !h.c.auto) ? 2 : -.5, chantry: 5, wider: p.pool < 6 ? 2 : -2 }[o.k] ?? 0; },
  masterVal(g, p, o) { const e = o.e, [, c] = g.cost(o.h.c), i = e.minst; let v = 1.5; if (e.mv !== undefined) v = typeof e.mv === 'function' ? e.mv(g, p) : e.mv; else if (i?.t === 'sc') v = typeof i.v === 'function' ? i.v(g, p) : i.v ?? 2; else if (i) v = { tap: Math.max(0, ...g.ready(p).map(m => m.blood - 1)) >= (i.min || 1) ? 5 : -2, pool: i.n * 1.6, blood: i.n * 1.4, fill: 3, lock: g.ready(g.next(p)).some(m => !m.locked) && g.ready(p).length ? 3 : -1, family: 2 }[i.t] ?? 1; else if (e.hg) v = 4.5; else if (e.unc) v = p.unc.length ? 4 : 1; else if (e.b?.trans) v = g.round < 7 ? 6 : 1; else if (e.jack || e.drain) v = 5; else if (e.revolt) v = g.ready(p).some(m => m.sect === 'anarch') ? 5 : -2; else if (e.tension) v = 2; else if (e.disc) v = 2.2; else if (e.doll) v = 3.5; else if (e.noBlk) v = 4.5; else if (e.loc) v = 3.8; else if (e.dreams || e.coven || e.capuchin) v = 4; if (e.on && !g.ready(p).length && !e.noBlk) v = -1; return v - c * .8 - (p.pool < 9 ? c * 1.2 : 0) - (p.pool - c < 4 ? 6 : 0); },
  actVal(g, p, o, prey, pred) {
    const m = o.m, e = o.e || {}, r = this.risk(g, p, m, o.st + g.st(m, 'st'), o.dir, o.tm ? o.tm.ctrl : o.x?.p || prey), low = m.ally ? 0 : Math.max(0, 3 - m.blood), c = o.h ? g.cost(o.h.c) : [0, 0]; let v = 0; const bloodAfter = m.ally ? 9 : m.blood - c[0];
    switch (o.k) {
      case 'sc': v = typeof o.act.v === 'function' ? o.act.v(g, p, m, o) : o.act.v ?? 2.5; break; case 'stealPool': v = o.n * 3.2; break;
      case 'hunt': v = low * 1.7 + (g.cap(m) - m.blood) * .25; break;
      case 'bleed': { const n = g.bleed(m) + o.n, mod = p.hand.some(h => h.c.modes.some(x => x.k === 'AM' && x.e.bl && g.can(m, h.c, x))) ? 1.5 : 0; v = (n + mod) * 1.5 + (g.edge !== p ? 1 : 0) + (n + mod >= prey.pool ? 25 : 0) + (prey.pool < 8 ? 2 : 0); break; }
      case 'unc': v = p.unc.length ? 3.5 + (g.ready(p).length < 3 ? 2.5 : 0) : -3; break;
      case 'polit': { const s = e.pol, al = g.alive(); let own = this.tv(g, p) + 1, opp = al.filter(q => q !== p).reduce((s, q) => s + this.tv(g, q), 0); own += p.hand.filter(h => h.c.modes.some(x => x.e.votes && g.can(m, h.c, x))).length * 2.5; const w = own > opp ? 1 : own > opp * .5 ? .5 : .12; const est = s.t === 'sc' ? (typeof s.v === 'function' ? s.v(g, p, m) : s.v ?? 2.5) : s.t === 'burnX' ? (s.x.p === p ? -5 : s.x.e.drain || s.x.e.revolt ? 2.5 : .8) : s.t === 'alloc' ? s.n * 1.1 + (prey.pool <= s.n ? 20 : 0) : s.t === 'parity' ? 6 : s.t === 'boon' ? p.ready.length : s.t === 'perm' ? 5 : s.t === 'banish' ? 5 : s.t === 'title' ? (g.ready(p).some(x => g.isClan(x, s.clan)) ? 5 : -5) : 2.5; v = est * 1.5 * w; break; }
      case 'equip': v = (e.eqV ?? 2.2) + (e.strike && !m.att.some(a => a.e.strike) ? 1.5 : 0) + (e.b ? 1.2 : 0); break; case 'employ': v = 2.8; break; case 'recruit': v = 4.2 + (e.b0 || 0) + (e.loc || e.sc ? 1.2 : 0); break;
      case 'self': case 'play': v = 3 + (e.drain ? 3 : 0); break; case 'search': v = 2.5; break; case 'drain': v = o.n * 1.9; break; case 'peek': v = 2; break; case 'gain': v = low * 1.5 + 1; break; case 'pool': v = o.n * 1.5; break; case 'burn': case 'steal': v = 2.5; break;
      case 'fight': v = Math.max(...o.ts.map(t => this.fight(g, m, t) + (t.ctrl === prey ? 1 : 0))) - .5; break;
      case 'leave': v = 8; break; case 'rescue': v = o.tm.ctrl === p ? 6 : -5; break;
      case 'diab': v = o.tm.ctrl === p ? -9 : 1.5 + o.tm.blood * .4 + (o.tm.ctrl === prey ? 1.5 : 0) - (this.tv(g, p) < 2 ? this.val(m) * .6 : 0); break;
      case 'anarch': v = -2 + (p.hand.some(h => h.c.cr.includes('Anarch') || h.c.modes.some(x => x.e.rs === 'anarch')) ? 3.5 : 0); break;
      case 'burnPerm': v = o.x.e.jack ? 5 + o.x.n : o.x.e.noBlk && o.x.m?.ctrl === p ? 5 : o.x.e.drain && g.next(o.x.p) === p ? 6 : 1; if (o.x.p === p && !o.x.m) v = -9; break; case 'stealPerm': v = 3; break;
    }
    let def = g.ready(p).filter(x => !x.locked).length <= 1 && g.ready(pred).length > 1 && p.pool < 12 && o.k !== 'leave' ? 1.6 : 0;
    if (!p.legacyBot) { const A = this.arch(g, p);
      if (o.k === 'bleed') v += A === 'stealth-bleed' || A === 'powerbleed' ? .3 : A === 'wall' ? -.4 : A === 'vote' ? -.5 : 0;
      if (o.k === 'polit') v += A === 'vote' ? .5 : A === 'stealth-bleed' ? -.8 : 0;
      if (o.k === 'fight') v += A === 'combat' || A === 'grinder' ? .4 : A === 'wall' ? .3 : -.5;
      if (o.k === 'recruit' || o.k === 'employ') v += A === 'swarm' ? 1.5 : 0;
      // isca: ação barata de coadjuvante antes do bleed principal contra intercept desvirado
      if (o.k !== 'bleed' && o.dir && g.ready(prey).some(b => !b.locked && g.st(b, 'int') >= 0) && p.hand.some(h => h.c.modes.some(x => x.k === 'AM' && x.e.bl)) && g.ready(p).some(x => x !== m && !x.locked && g.bleed(x) > 0)) v += .9;
      // último defensor (Dominate/wake) não vira à toa no turno do predador
      const defenders = g.ready(p).filter(x => !x.locked && (g.lv(x, 'dom') || p.hand.some(h => h.c.modes.some(r => r.e.wake && g.can(x, h.c, r)))));
      if (defenders.length <= 1 && defenders.includes(m) && o.k !== 'leave' && this.predDmg(g, p) >= 3) def += 1.2;
    }
    return v * (1 - r * .7) - r * 1.2 - c[0] * .5 - c[1] * .9 - (p.pool - c[1] < 4 && c[1] ? 6 : 0) - (bloodAfter < 1 && o.k !== 'hunt' ? 1.5 : 0) - low * .4 * (o.k !== 'hunt' && o.k !== 'leave') - def;
  },
  tv(g, p) { return g.ready(p).reduce((s, m) => s + g.votes(m), 0) + (g.edge === p ? 1 : 0); },
  worth(g, a) { return a.k === 'bleed' ? 2 + a.bleed() * 1.5 + (a.bleed() >= a.tp.pool ? 20 : 0) : { hunt: a.m.blood ? 1 : 3, polit: 6, leave: 6, recruit: 4, unc: 4.5, diab: 5, equip: 2.5 }[a.k] ?? 3; },
  threat(g, p, a) { if (a.k === 'bleed') return a.tp === p ? a.bleed() * 1.3 + (a.bleed() >= p.pool - 2 ? 25 : 0) + (p.pool < 10 ? 2 : 0) : 0; if (a.k === 'polit') return 4; if (a.k === 'fight') return a.tm?.ctrl === p ? 1.5 : 0; const mine = a.tp === p; return (mine ? 3 : 0) + ({ hunt: .4, recruit: 2.2, unc: 1.8, equip: 1.3, leave: 1.8, rescue: 1.2, diab: 3, employ: 1.2, play: 2 }[a.k] ?? 1); },
  blockVal(g, p, q, o, prey) {
    const a = q.a, t = this.threat(g, p, a), b = o.m, gap = a.stealth() - g.icept(b, a), help = p.hand.reduce((s, h) => s + Math.max(0, ...h.c.modes.filter(r => r.k === 'R' && r.e.int && !r.e.onlyLocked && g.can(b, h.c, r)).map(r => r.e.int)), 0);
    if (gap > help) return o.k === 'play' && a.k === 'bleed' && a.tp === p && p.hand.some(h => h.c.modes.some(r => r.e.bounce && g.can(b, h.c, r))) ? t - 2 : -4;
    const f = this.fight(g, b, a.m); let v = t + f * .6 - (gap > 0 ? .8 : 0) - (g.cur !== g.prev(p) && a.k !== 'polit' ? .5 : 0); if (a.k === 'bleed' && a.tp === p && a.bleed() >= p.pool) v += 20; if (a.k === 'leave') v += 1.5;
    if (!p.legacyBot) {
      if (f < 0) v -= this.val(b) * .35; // vampiro chave em torpor custa turnos, não só sangue
      if (a.k === 'bleed' && a.tp === p && p.pool <= 8) v += 3; // pool baixo bloqueia até bleed de 1
      if (a.k === 'polit' && a.tp !== p && g.cur !== g.prev(p)) v -= 1; // não gastar defensor em votação que não mira seu pool
      if (a.k === 'polit' && g.cur === g.prev(p)) v += 1.5; // bloquear política do predador
    }
    return v - 1 - (o.k === 'play' ? .9 + this.cost(g, o) * .5 : 0);
  },
  // How much p wants the referendum to pass (negative: to fail)
  refVal(g, p, V) { let v; if (V.t.fx) v = V.t.fx.bad ? (V.t.fx.bad === p ? -20 : V.t.fx.bad === g.next(p) ? 6 : 3) : V.t.fx.own === p ? 6 : -4; else v = this.polVal(g, p, V.t.d); return V.p === p && !V.hunt ? Math.max(v, 3) : v; },
  voteVal(g, p, q, o) {
    const V = q.V, v = this.refVal(g, p, V);
    const good = v > 0 ? 1 : -1; if (o.s !== good) return -9; const diff = V.f - V.c, win = good > 0 ? diff > 0 : diff <= 0; if (o.k === 'for') return 3; const c = o.k === 'edge' ? 1.6 : o.k === 'burn' ? 1.2 : this.cost(g, o); if (win && Math.abs(diff) > 3) return -1; if (Math.abs(v) < 1.5) return -1; return (win ? .7 : Math.abs(v)) - c;
  },
  strikeVal(g, p, q, o) {
    const s = q.s, S = o.S, t = s.opp, foe = t.strike, inc = foe ? (foe.dodge || foe.ce || foe.none ? 0 : foe.steal || (foe.ko ? 99 : g.dmgOf(t, foe))) : this.power(g, { ...t, hid: 1 }, q.C.range === 'long'), hurt = foe?.agg || inc > s.m.blood ? this.val(s.m) + 2 : inc * .8; const dg = S.none ? 0 : g.dmgOf(s, S), c = this.cost(g, o) * (o.k === 'play' ? 1 : 0);
    if (foe?.ce) return -c + (S.ce ? -1 : 0); if (S.ce) return -c + (hurt > 1.5 ? hurt * .2 : -1); let v = S.dodge ? 0 : -hurt; if (S.dodge) return v - c + (S.addl ? this.power(g, s) : 0) - .2; if (foe?.dodge) return v - c;
    if (S.ko) v += this.val(t.m) + 2; else if (S.steal) v += Math.min(S.steal, t.m.blood) * 1.6; else v += S.agg || (s.agg && S.hand !== undefined) ? this.val(t.m) * .9 : dg > t.m.blood ? this.val(t.m) : dg * .85; return v - c + (S.addl || 0) * .8;
  },
  infVal(g, p, o, prey) {
    if (o.x) return this.useVal(p, o); const rd = g.ready(p).length, tot = p.ready.reduce((s, m) => s + (m.ally ? 1 : m.c.cap), 0), act = p.unc.filter(u => !g.holds(p, u.c));
    if (o.k === 'inf') { const u = o.un, need = u.c.cap - u.blood, f = act.reduce((b, x) => (this.want(g, p, x) > this.want(g, p, b) ? x : b), act[0] || u); if (u !== f) return -3; const reserve = (rd === 0 ? 3 : rd < 2 ? 8 : 11 + (tot > 20 ? 5 : 0)) + (p.legacyBot ? 0 : Math.min(3, this.predDmg(g, p))); if (p.pool - need < reserve - 2 && p.pool <= reserve) return -2; return p.pool - 1 < reserve ? -1 : 3; }
    if (o.k === 'crypt') return !act.some(u => u.blood < u.c.cap) && p.pool > 10 && tot < 24 ? 3.5 : -3; if (o.k === 'merge') return 4; if (o.k === 'back') return g.holds(p, o.un.c) ? 3 : p.pool < 4 && rd ? 2 : -5; return 0;
  },
  want(g, p, u) { const need = u.c.cap - u.blood; let v = u.blood * 1.6 - Math.abs(u.c.cap - (p.ready.length ? 6 : 5)) * .5 - need * .4 + (u.c.title ? 1 : 0);
    if (!p.legacyBot) { const A = this.arch(g, p), first = !p.ready.length;
      if ((A === 'combat' || A === 'grinder') && first) v += u.c.cap * .35; // rusher chave primeiro
      if ((A === 'stealth-bleed' || A === 'wall' || A === 'swarm')) v += Math.max(0, 7 - u.c.cap) * .5; // baratos primeiro
      if (A === 'powerbleed') v += first ? u.c.cap * .3 : Math.max(0, 7 - u.c.cap) * .6; // motor, depois barato p/ bloquear
      if (A === 'vote') v += (VOTES[(u.c.title || '').toLowerCase()] || 0) * 1.2;
    }
    return v; }
};

// ---------- laboratório: muitas partidas seguidas, sem tela
async function simulate(seats, games, rotate, onStep, stopped) {
  const R = seats.map(s => ({ name: s.name, deck: s.deck, gw: 0, vp: 0, oust: 0, out1: 0, pool: 0, bleed: 0, votes: 0, played: {}, disc: {}, left: {} })), T = { n: 0, rounds: 0, time: 0, hist: [], err: 0, errs: [] };
  for (let i = 0; i < games && !stopped(); i++) {
    const ord = seats.map((_, k) => rotate ? (k + i) % seats.length : k); if (rotate && i % 2) { const r = shuffle(ord.slice(1)); ord.splice(1, r.length, ...r); }
    const g = new Game(ord.map(k => ({ ...seats[k], bot: true })), { maxRounds: 40 });
    try { await g.run(); } catch (e) { T.err++; if (T.errs.length < 5) T.errs.push(e.stack || String(e)); continue; }
    T.n++; T.rounds += g.round; if (g.round > 40) T.time++; const fo = g.ps.filter(p => p.out).sort((a, b) => a.stats.outRound - b.stats.outRound)[0];
    g.ps.forEach((p, j) => { const r = R[ord[j]]; r.vp += p.vp; if (g.winner === p) r.gw++; if (p.out) r.oust++; if (p === fo) r.out1++; r.pool += Math.max(0, p.pool); r.bleed += p.stats.bleed; r.votes += p.stats.votes; for (const [k, d] of [['played', p.stats.played], ['disc', p.stats.disc]]) for (const c in d) r[k][c] = (r[k][c] || 0) + d[c]; for (const h of p.hand) r.left[h.c.id] = (r.left[h.c.id] || 0) + 1; });
    T.hist.push(g.winner ? ord[g.ps.indexOf(g.winner)] : -1);
    if (i % 2 === 0 || i === games - 1) { onStep(i + 1, R, T); await new Promise(r => setTimeout(r)); }
  }
  return { R, T };
}
