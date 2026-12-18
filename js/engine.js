// Motor de regras. Toda decisão passa por ask(): um bot pontua as opções, uma pessoa escolhe na tela.
class GameOver extends Error { } class TurnOver extends Error { }
const VOTES = { primogen: 1, prince: 2, baron: 2, justicar: 3, 'inner circle': 4, bishop: 1, archbishop: 2, cardinal: 3, regent: 4, magaji: 2, priscus: 1, '1 vote': 1, '2 votes': 2 };
const e0 = o => (o.k === 'play' && !o.cx && o.r?.e) || {};
const PASS = (label = 'Pass') => ({ k: 'pass', pass: true, label });
// Seeded randomness: the same seed and the same choices rebuild the same game (see save.js).
let rnd = Math.random;
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

class Game {
  constructor(seats, opt = {}) {
    this.uid = 1; this.opt = { maxRounds: 60, ...opt }; this.ui = opt.ui || null; this.logs = []; this.round = 0; this.edge = null; this.contested = []; this.over = false; this.a = null; this.cb = null; this.stop = false; this.fed = new Set(); this.onceG = new Set(); this.onceT = new Set(); this.turnNo = 0;
    this.ps = seats.map((s, i) => {
      const { cr, li } = Decks.split(s.deck), exp = l => shuffle(l.flatMap(([c, n]) => Array.from({ length: n }, () => ({ u: this.uid++, c }))));
      for (const [c] of [...cr, ...li]) parseCard(c);
      return { i, name: s.name, bot: s.bot, lvl: s.lvl ?? 1, deck: s.deck, legacyBot: s.legacyBot, pool: 30, lib: exp(li), crypt: exp(cr), hand: [], unc: [], ready: [], perms: [], ash: [], out: false, vp: 0, debt: [], first: true, ootUsed: false, mpa: 0, dpa: 0, xmpa: 0, veil: 0, handX: 0, polBan: new Set(), lastT: 0, stats: { played: {}, disc: {}, bleed: 0, votes: 0, ousts: 0, outRound: 0 } };
    });
    for (const p of this.ps) { for (let i = 0; i < 7; i++) this.draw1(p); for (let i = 0; i < 4; i++) this.crypt1(p); }
  }
  // ---------- utilidades
  log(t, cls = '') { const l = { t, cls, r: this.round }; this.logs.push(l); this.ui?.onLog?.(l); }
  async beat(ms = 600) { if (this.stop) throw new GameOver(); if (this.ui) await this.ui.beat(ms); }
  alive() { return this.ps.filter(p => !p.out); }
  next(p) { let i = p.i; do i = (i + 1) % this.ps.length; while (this.ps[i].out && i !== p.i); return this.ps[i]; }
  prev(p) { let i = p.i, n = this.ps.length; do i = (i + n - 1) % n; while (this.ps[i].out && i !== p.i); return this.ps[i]; }
  order(p) { const r = [p]; let q = this.next(p); while (q !== p && r.length < this.ps.length) { r.push(q); q = this.next(q); } return r; }
  draw1(p) { if (!p.lib.length) return; const h = p.lib.pop(); p.hand.push(h); this.openH = (this.openH || []).filter(z => typeof z.until === 'function' && z.until()); for (const z of this.openH) if (z.q === p && !z.viewer.bot && z.viewer !== p) this.log(`${p.name} draws ${h.c.n} (open hand).`); }
  reveal(q, viewer, src) { if (viewer && !viewer.bot && viewer !== q && q.hand.length) this.log(`${src}: ${viewer.name} sees the hand of ${q.name}: ${q.hand.map(h => h.c.n).join(', ')}.`); }
  openHand(q, viewer, until, src) { this.reveal(q, viewer, src); (this.openH = this.openH || []).push({ q, viewer, until }); }
  crypt1(p) { if (!p.crypt.length) return false; const h = p.crypt.pop(); p.unc.push({ u: h.u, c: h.c, blood: 0 }); return true; }
  hmax(p) { let n = 7; for (const x of [...p.perms, ...p.ready.filter(m => !m.torpor)]) n += (x.e.b?.hand || 0) + (x.e.sc?.hand?.(this, x, p) || 0); for (const x of p.perms) if (x.e.capuchin) n += x.n; for (const x of this.scs('handAll')) n += x.e.sc.handAll(this, x, p) || 0; return n + (p.handP || 0) + (p.tmpHand || 0) + p.handX; }
  async refill(p) { if (this.a?.m.e.skidmark && this.a.p === p && !this.a.done) return;
    if (p.out || (this.a?.p === p && this.a.m.e.noDraw && !this.a.m.gone)) return; const mx = Math.max(0, this.hmax(p) - p.debt.length - p.perms.filter(x => x.e.nrp).length);
    const before = p.hand.length; while (p.hand.length < mx && p.lib.length) this.draw1(p); if (this.a?.p === p && this.a.m.att?.some(x => x.e.learjet) && p.hand.length > before) { this.draw1(p); while (p.hand.length > this.hmax(p)) this.toAsh(p, await this.pickDisc(p, 'Learjet: discard a card'), true); } if (p.infernalP && this.cb && p.hand.length > before) { this.draw1(p); while (p.hand.length > this.hmax(p)) this.toAsh(p, await this.pickDisc(p, 'Infernal Pursuit: discard down to hand size'), true); }
    while (p.hand.length > this.hmax(p)) this.toAsh(p, await this.pickDisc(p, 'Over hand size: discard a card'), true);
  }
  async pickDisc(p, t, f = () => true) { const l = p.hand.filter(f); return l.length ? (await this.ask(p, { q: 'discard', t, opts: l.map(h => ({ k: 'disc', h, ref: h.u, label: h.c.n })) })).h : null; }
  // Escolha genérica dos roteiros de carta: v dá a nota do bot.
  async choose(p, t, list, { v = () => 1, label = x => this.lab(x), none } = {}) { if (!list.length) return null; const o = await this.ask(p, { q: 'sc', t, opts: [...list.map(x => ({ k: 'sc', it: x, ref: x?.u, label: label(x), v: v(x) })), ...(none ? [PASS(none)] : [])] }); return o.pass ? null : o.it; }
  lab(t) { return t.c ? t.c.n + (t.blood !== undefined && t.c.k ? ` (${t.blood}/${this.cap(t)})` : '') + (t.p && t.e?.isLoc ? ` (${t.p.name})` : '') : t.name ?? String(t); }
  *scs(k) { for (const q of this.ps) if (!q.out) { for (const x of [...q.perms]) if (x?.c && x.e.sc?.[k]) yield x; for (const m of [...q.ready]) { if (!m.torpor && m.e?.sc?.[k]) yield m; for (const a of [...(m.att || [])]) if (a?.c && a.e.sc?.[k]) yield a; } } }
  sum(p, k) { let n = 0; for (const x of [...p.perms, ...this.ready(p)]) n += x.e.b?.[k] || 0; return n; }
  toAsh(p, h, disc) { p.hand = p.hand.filter(x => x !== h); p.ash.push(h); if (disc) p.stats.disc[h.c.id] = (p.stats.disc[h.c.id] || 0) + 1; }
  async ask(p, q) {
    if (this.stop) throw new GameOver();
    if (!q.opts.length) return null;
    if (q.opts.length === 1 && q.opts[0].pass) return q.opts[0];
    if (p.bot) { await this.ui?.think?.(p, q); if (this.stop) throw new GameOver(); return Bot.pick(this, p, q); }
    return await this.ui.ask(p, q);
  }
  pool(p, n) { if (p.out || !n) return; p.pool += n; if (n < 0) { p.wd = null; if (this.a && p === this.next(this.a.p)) this.a.pb = 1; } }
  async check(active) {
    for (const p of this.alive().filter(p => p.pool <= 0)) for (const q of this.alive()) if (q !== p && !q.ootUsed && q.pool > 1) { const h = q.hand.find(x => x.c.modes.some(r => r.e.lifeBoon)); if (!h) continue; const o = await this.ask(q, { q: 'sc', t: `${p.name} has no pool. Play Life Boon to keep them in the game?`, opts: [{ k: 'play', h, r: h.c.modes[0], e: h.c.modes[0].e, m: null, ref: h.u, label: h.c.n, v: 3 }, PASS('Let them be ousted')] }); if (!o.pass) { q.ootUsed = true; const amt = await this.choose(q, 'Life Boon: give how much pool?', Array.from({ length: Math.min(5, q.pool - 1) }, (_, i) => i + 1), { v: i => -i, label: String }); q.hand = q.hand.filter(x => x !== h); this.pool(q, -amt); this.pool(p, amt); const x = this.addPerm(q, h, { lifeBoon: 1, sc: { eachUnlock: async (g, p2, x2) => { if (p2 === x2.boonTarget && p2.pool > 0 && await g.choose(x2.p, `Life Boon: steal 1 pool from ${p2.name}?`, ['Steal'], { v: () => 2, none: 'No' })) { g.pool(p2, -1); g.pool(x2.p, 1); } } } }); x.boonTarget = p; this.log(`${q.name} gives ${amt} pool to ${p.name} (Life Boon).`, 'big'); await this.refill(q); break; } }
    const outs = this.alive().filter(p => p.pool <= 0); if (!outs.length) return;
    const pred = outs.map(p => [p, this.prev(p)]);
    for (const [p, q] of pred) {
      p.out = true; p.stats.outRound = this.round; p.ready.forEach(m => m.gone = true); p.perms = []; p.unc = []; p.ready = []; p.hand = [];
      if (this.edge === p) this.edge = null; this.contested = this.contested.filter(x => x.p !== p);
      if (q !== p) { const boon = this.ps.flatMap(z => z.perms).find(x => x.e.lifeBoon && x.boonTarget === q && x.p !== q); const vpTo = boon ? boon.p : q; vpTo.vp++; q.stats.ousts++; if (boon) { this.log(`${vpTo.name} gains the victory point instead (Life Boon).`, 'big'); this.drop(boon); } if (q.pool > 0) q.pool += 6; for (const x of [...this.scs('oust')]) x.e.sc.oust(this, x, p, q); }
      this.log(`${p.name} is ousted from the Jyhad. ${q.name} gains 1 VP${q.pool > 0 ? ' and 6 pool' : ''}.`, 'big');
    }
    this.end1(); await this.beat(1400);
    if (this.cur?.out) throw new TurnOver();
  }
  end1() { const a = this.alive(); if (a.length <= 1) { if (a[0]) { a[0].vp++; this.log(`${a[0].name} is the last Methuselah standing: +1 VP.`, 'big'); } this.over = true; throw new GameOver(); } }
  // ---------- leitura de servos
  ok(m) { return m && !m.gone && !m.torpor; }
  lv(m, d) { let n = m.e.allB && DISC[d] ? 1 : 0; for (const x of m.c.d || []) if (x.toLowerCase() === d) n = Math.max(n, x === x.toUpperCase() ? 2 : 1); for (const a of m.att) { if (a.e.disc === d || a.d2 === d) n += m.e.discS && a.e.disc === d ? 2 : 1; if (a.e.sup === d) n = 2; } return Math.min(2, n); }
  st(m, k) {
    let n = (m.e.b?.[k] || 0) + (m.tmp?.[k] || 0) + (k === 'bleed' && m.ctrl?.dreamW === this.turnNo ? 1 : 0); const A = this.a;
    const foe = this.cb?.S?.find(s => s.m === m)?.opp?.m; for (const a of m.att) { if (this.mute(a, foe)) continue; n += a.e.b?.[k] || 0; if (a.e.sc?.self) n += a.e.sc.self(this, a, m, k, A) || 0; } if (m.e.sc?.self) n += m.e.sc.self(this, m, m, k, A) || 0;
    for (const q of this.ps) for (const x of q.ready) if (x.e.sc?.stat && !x.torpor) n += x.e.sc.stat(this, x, m, k, A) || 0;
    if (m.e.cnd) for (const c of m.e.cnd) if (c.k === k && c.f(this, m, A)) n += c.n;
    for (const q of this.ps) for (const x of q.perms) if (x.e.sc?.stat) n += x.e.sc.stat(this, x, m, k, A) || 0;
    return n;
  }
  // Lacaio sem habilidades: oponente que as anula (Stanislava) ou animais perto de Midget
  mute(a, foe) { if (!a.c.ty.includes('Retainer')) return false; if (foe?.e.noRet) return true; return /\banimal\b/i.test(a.c.x) && this.ps.some(q => q.ready.some(x => x.e.noAni && (this.a?.m === x || this.cb?.S?.some(s => s.m === x)))); }
  str(m) { return Math.max(0, (m.ally ? m.e.s0 ?? 1 : 1) + this.st(m, 'str')); }
  bleed(m) { return Math.max(0, (m.ally ? m.e.b0 ?? 0 : 1) + this.st(m, 'bleed') + this.st(m, 'bleedBleed')); }
  srcs(m) { if (!m) return []; return [m, ...(m.att || []).filter(x => x && x.c)]; }
  title(m) { return m.tc ? '' : m.title || ''; }
  votes(m) { return VOTES[this.title(m)] || 0; }
  isClan(m, c) { if (!c) return true; c = c.toLowerCase().replace(/^(ready|titled camarilla) /, s => /titled/.test(s) ? 'titled ' : '').trim(); if (/^(minion|acting vampire)$/.test(c)) return true; if (/^vampire/.test(c)) return !m.ally; if (/titled/.test(c)) return !!this.title(m); if (VOTES[c]) return this.title(m) === c; if (['camarilla', 'sabbat', 'anarch', 'independent'].includes(c.replace(' vampire', ''))) return m.sect === c.replace(' vampire', ''); const sc = c.match(/^(camarilla|sabbat|anarch|independent) (.+)$/); if (sc) return m.sect === sc[1] && norm(m.c.clan) === norm(sc[2]); return norm(m.c.clan) === norm(c); }
  sees(m, r) { if (m.e.mataHari) return true; // requisitos do modo para o servo
    const e = r.e;
    if (m.ally && r.req.length && !(m.e.playD && ['AM', 'R', 'C'].includes(r.k) && r.req.every(([d, l]) => m.e.playD.includes(d) && l === 1))) return false; if (m.ally && r.req.length) return !e.rt && !e.rs && !(e.rc && !(m.e.asCap >= e.rc)) && !e.rinf && !e.rbh && !e.rns;
    if (r.req.length && !(r.alt ? r.req.some(([d, l]) => this.lv(m, d) >= l) : r.req.every(([d, l]) => this.lv(m, d) >= l))) return false;
    if (e.rt && !(e.rt[0] === 'titled' ? this.title(m) : e.rt.includes(this.title(m)) || e.rt.includes(m.e.asT) || (m.e.asTX && r.k === 'A' && e.rt.some(t => m.e.asTX.includes(t))))) return false;
    if (e.rc && (m.ally || this.cap(m) < e.rc)) return false; if (e.rinf && !m.inf) return false; if (e.rns && (m.ally || /\bsterile\b/i.test(m.c.x))) return false; if (e.rbh && !m.bh && !/black hand/i.test(m.c.x)) return false;
    return !(e.rs && !m.e.asAny && !e.rs.split('|').includes(m.sect));
  }
  can(m, c, r) { if (this.cb && this.a?.noCombatDisc && m === this.a.m && r.req.some(([d]) => this.a.noCombatDisc.includes(d))) return false; if (c.n === 'Torn Signpost' && m.att?.some(x => x.c.n === 'Preternatural Strength')) return false; if (this.cb && r.k === 'C' && r.req.some(([d]) => ['dem', 'chi', 'dom', 'pre'].includes(d)) && this.cb.S.find(s => s.m !== m)?.m.att.some(x => x.e.blessing)) return false; return this.sees(m, r) && !(m.e.noDis && r.req.some(q => q[0] === m.e.noDis)) && (!c.cr.length || (m.e.asAny && !m.ally) || (m.e.as && c.cr.some(x => norm(x) === m.e.as || norm(x) === m.e.as2)) || c.cr.some(x => norm(x) === norm(m.c.clan)) || c.cr.some(x => x.toLowerCase() === m.sect)); }
  cost(c, m, e) {
    let b = 0, q = 0; if (c.cost && !isNaN(+c.cost[1]) && +c.cost[1] > 0) { if (c.cost[0] === 'B') b = +c.cost[1]; if (c.cost[0] === 'P') q = +c.cost[1]; }
    if (c.ty.includes('Combat') && m && !m.ally && this.cb?.S.find(s => s.m === m)?.opp.m.e.ccTax) b++;
    if (m?.att) { for (const d of [...this.srcs(m).flatMap(s => s.e.dc || []), ...(m.ctrl ? [...this.ready(m.ctrl), ...m.ctrl.perms].flatMap(x => x.e.dcA || []) : []), ...this.ps.flatMap(q => q.perms).flatMap(x => x.e.dcAll || [])]) if (d.f(c, this, m) && !(d.once && m.dcT === this.turnNo)) { if (d.plus) b += d.plus; else if (d.po) q = Math.max(0, q - d.n); else if (b) b = Math.max(0, b - d.n); else if (q && !d.bo) q = Math.max(0, q - d.n); } if (e?.bounce) for (const z of this.ps) for (const x of z.perms) if (x.e.narrow) b++; if (m.e.asTX && e?.rt && !e.rt.includes(this.title(m)) && e.rt.some(t => m.e.asTX.includes(t))) b++; }
    for (const z of this.ps) for (const x of z.perms.length || z.ready.length ? [...z.perms, ...z.ready.filter(y => !y.torpor).flatMap(y => [y, ...y.att])] : []) if (x.e.dcW) for (const d of x.e.dcW) if (d.f(c, this, m, x, e)) { b = Math.max(0, b + (d.b || 0)); q = Math.max(0, q + (d.q || 0)); if (d.any && c.cost?.[0] === 'B') b = Math.max(0, b - d.any); else if (d.any) q = Math.max(0, q - d.any); }
    return [b, q];
  }
  hackN(p, m, c) { return m?.sect === 'anarch' && c.ty.includes('Equipment') ? p.perms.filter(x => x.e.hack).reduce((n, x) => n + x.n, 0) : 0; }
  pays(p, m, c, extra = 0, e) { let [b, q] = this.cost(c, m, e); const hk = this.hackN(p, m, c); if (m && b > 0) for (const x of m.att || []) if (x.e.counterPay && c.dr.includes(x.e.counterPay)) b = Math.max(0, b - x.n); if (m && b > 0 && norm(m.c.clan || '') === 'ravnos' && c.ty.includes('Action')) { const x = p.perms.find(y => y.e.carnival && y.n > 0); if (x) b = Math.max(0, b - x.n); } if (hk) return Math.max(0, b + extra - Math.max(0, (m?.blood || 0) - (m?.ally ? 1 : 0))) + Math.max(0, q - Math.max(0, p.pool - 1)) <= hk; return (!(b + extra) || (m && m.blood >= b + extra + (m.ally ? 1 : 0) && (!m.ally || e?.bounce || m.e.playD || this.cb?.S.some(s => s.m === m && s.opp.m.e.lifeTax)))) && p.pool > q; }
  async hackPay(p, m, c, b, q) { let hk = Math.min(this.hackN(p, m, c), b + q); if (!hk) return [b, q]; const n = await this.choose(p, `Hackerspace: use how many counters to pay for ${c.n}?`, Array.from({ length: hk + 1 }, (_, i) => i), { v: i => -Math.abs(i - hk), label: String }); let use = n || 0; for (const x of p.perms.filter(x => x.e.hack)) { const k = Math.min(x.n, use); x.n -= k; use -= k; } const fromQ = Math.min(q, n || 0); q -= fromQ; b -= (n || 0) - fromQ; if (n) this.log(`Hackerspace pays ${n} of the cost of ${c.n}.`); return [b, q]; }
  anarchIn(m) { if (m.sect !== 'anarch' || m.gone) return; for (const x of m.ctrl.perms) if (x.e.hack) { x.n++; this.log(`Hackerspace gains a counter (${x.n}).`); } }
  paid(m, c) { if (m?.e?.dc?.some(d => d.once && d.f(c, this, m)) && c.cost?.[0] === 'B' && +c.cost[1] > 0) m.dcT = this.turnNo; }
  rescN(m, t) { return Math.max(0, 2 - (m.e.resc || 0) - (m.att?.some(a => a.e.catacombs) ? 1 : 0) + (t.e.resX || 0)); }
  payOK(p, x, y) { return (y.drop || (!x.ally && (!y.c || x.blood > y.c))) && (y.many || !x.payUsed?.has(y.grp || y)) && (!y.ok || y.ok(this, p, x)) && (!y.card || p.hand.some(h => y.card(h.c))) && (!y.gam || p.lib.length > 0); }
  payLb(x, y) { return y.drop ? `${x.c.n}: burn for +${y.n}` : y.card ? `${x.c.n}: discard ${y.cn || 'a card'} for +${y.n}` : y.gam ? `${x.c.n}: reveal the top of your library for +1` : y.how ? `${x.c.n}: ${y.how} for +${y.n}` : `${x.c.n}: burn ${y.c} for +${y.n}`; }
  moveAtt(x, m) { x.m.att = x.m.att.filter(y => y !== x); x.m = m; m.att.push(x); }
  // Control that lasts until the end of the turn ('end') or until the owner's next unlock phase ('unlock')
  borrow(p, m, when = 'end') { if (m.ctrl === p) return; m.back = m.back || { p: m.ctrl, when }; this.takeMin(p, m); }
  async giveBack(when, p) { for (const q of this.alive()) for (const m of [...q.ready]) if (m.back?.when === when && (!p || m.back.p === p)) { const b = m.back.p; m.back = null; if (!b.out) this.takeMin(b, m); } }
  // Moves the votes of a vampire to the side its controller wants (s = 1 for, -1 against)
  recast(V, x, s) { const o = V.cast.get(x) || 0, n = Math.abs(o) || Math.max(0, this.votes(x) + this.st(x, 'votes')); if (o > 0) V.f -= o; else V.c += o; if (s > 0) V.f += n; else V.c += n; V.cast.set(x, n * s); V.no = V.no.filter(y => y !== x); if (s < 0) V.no.push(x); this.log(`${this.name(x)} casts ${n} vote${n === 1 ? '' : 's'} ${s > 0 ? 'for' : 'against'}.`); }
  corrupt(p, m, n = 1) { m.cor.set(p, (m.cor.get(p) || 0) + n); this.log(`${this.name(m)} gets a corruption counter (${m.cor.get(p)}).`); }
  canceled(m, q) { if (m?.e.cancTax) { this.pool(q, -m.e.cancTax); this.log(`${this.name(m)}: ${q.name} burns ${m.e.cancTax} pool.`, 'bad'); } }
  blood(m, n) { if (n > 0 && m.ally && m.e.noGain) return 0; if (n < 0) { n = -Math.min(m.blood, -n); if (n && !m.ally) m.ctrl.wd = null; } m.blood += n; if (!m.ally) m.blood = Math.min(m.blood, this.cap(m)); return n; }
  cap(m) { return (m.c.cap ?? m.e?.asCap) + (m.att || []).reduce((n, a) => n + (a.e.disc ? 1 : 0) + (a.e.b?.cap || 0), 0) + (m.e?.b?.cap || 0) + (m.capX || 0); }
  name(m) { if (!m) return 'a minion'; return m.c.n.split(',')[0]; }
  ready(p) { if (!p) return []; return p.ready.filter(m => !m.torpor); }
  find(u) { for (const p of this.ps) for (const m of p.ready) if (m.u === u) return m; }
  // Cartas jogáveis da mão
  // Vários níveis numa carta só ("mais de uma Disciplina pode ser usada")
  multi(m, c, k) { const rs = c.modes.filter(r => r.k === k && r.ok && this.sees(m, r)), e = Object.assign({}, ...rs.map(r => r.e)); if (e.act) { const acts = rs.map(r => r.e.act).filter(Boolean); e.act = { ...acts[0], n: Math.max(...acts.map(a => a.n || 0)) }; e.bst = Math.max(0, ...rs.map(r => r.e.bst || 0)); } return { ...rs[0], e }; }
  second(m, c, r) { return r.e.multi && c.modes.find(z => z.k === r.k && z.ok && this.sees(m, z)) !== r; }
  xs(m, r) { const [k, mul, add, min, max] = r.e.X, o = []; for (let x = min; x <= Math.min(max, m.blood); x++) o.push({ ...r, e: { ...r.e, [k]: mul * x + add, extra: x } }); return o; }
  plays(p, kind, ms, test) { if (!p) return [];
    const o = [], seen = new Set(); if (kind === 'AM' && this.a?.noAM) return o; if (kind === 'R') ms = ms.filter(m => !m.e.noReac && !this.a?.noReact?.has(m) && !(m.blindBy === this.a?.m && m.blindTurn === this.turnNo));
    for (const h of p.hand) {
      if (seen.has(h.c.id)) continue; seen.add(h.c.id);
      for (const r0 of h.c.modes) if (r0.k === kind && r0.ok) for (const m of ms) {
        if (!this.can(m, h.c, r0) || !this.pays(p, m, h.c, r0.e.extra || 0, r0.e) || this.second(m, h.c, r0)) continue;
        const r1 = r0.e.multi ? this.multi(m, h.c, kind) : r0;
        for (const r of r1.e.X ? this.xs(m, r1) : [r1]) if (test(r.e, m, h)) o.push({ k: 'play', h, r, e: r.e, m, ref: h.u, label: `${h.c.n}: ${brief(r.e, kind) || 'play'}`, sub: ms.length > 1 ? this.name(m) : '' });
      }
    }
    return o;
  }
  // Cancelamentos: mestres fora de turno (Direct Intervention) e cartas do servo adversário.
  async countered(p, h, r, m) {
    if (!r || !h?.c) return false; const ctx = { p, h, r, m };
    if (r.e.bounce && this.a?.k === 'bleed') { const q = this.a.p, h2 = q.hand.find(x => x.c.modes.some(z => z.e.contingency)); if (h2 && await this.choose(q, `Cancel ${h.c.n} with Contingency Planning?`, ['Cancel it'], { v: () => 3, none: 'Allow' })) { q.hand = q.hand.filter(x => x !== h2); q.ash.push(h2); this.a.capBleed = 1; this.log(`${h.c.n} is canceled (Contingency Planning).`, 'bad'); await this.refill(q); return 'free'; } }
    if (m && r.k !== 'M') for (const z of this.alive()) if (z !== p && (z === this.prev(p) || z === this.next(p))) { const kh = this.ready(z).find(y => y.e.khalu && y.blood >= 5); if (kh && await this.choose(z, `${this.name(kh)}: burn 5 blood to cancel ${h.c.n}?`, ['Burn 5 blood: cancel'], { v: () => 1.5, none: 'Allow' })) { this.blood(kh, -5); this.log(`${h.c.n} is canceled by ${this.name(kh)}.`, 'bad'); return 'free'; } }
    for (const q of this.alive()) if (q !== p && q !== this.cur && !q.ootUsed) {
      const d = q.hand.find(x => x.c.modes.some(z => z.e.di) && this.pays(q, null, x.c)); if (!d) continue;
      const o = await this.ask(q, { q: 'di', ctx, t: `${this.name(m)} plays ${h.c.n}. Cancel it?`, opts: [{ k: 'play', h: d, r: d.c.modes[0], e: d.c.modes[0].e, ref: d.u, label: d.c.n }, PASS('Allow')] });
      if (o.pass) continue; q.ootUsed = true; await this.use(q, { h: d, m: null, r: d.c.modes[0] }); this.log(`${h.c.n} is canceled.`, 'bad'); if (r.k === 'P') this.canceled(m, q); return true;
    }
    const a = this.a, C = this.cb; let foe = r.k === 'R' && a && a.m !== m ? a.m : r.k === 'C' && C ? C.S.find(s => s.m !== m)?.m : null;
    if (!foe && a && ['A', 'AM'].includes(r.k) && a.tp && a.tp !== p && r.req.some(([d]) => d === 'chi' || d === 'obf')) { const q = a.tp, cand = this.ready(q).filter(x => !x.locked || a.woke.has(x)); const os2 = this.plays(q, 'R', cand, e => e.scryCx); if (os2.length) { const o2 = await this.ask(q, { q: 'cx', ctx, t: `${this.name(m)} plays ${h.c.n}. Cancel it?`, opts: [...os2, PASS('Allow')] }); if (!o2.pass) { await this.use(q, o2); if (!o2.cx) { this.log(`${h.c.n} is canceled.`, 'bad'); return true; } } } }
    if (r.k === 'AM' && a && r.req.some(([d]) => d === 'chi' || d === 'obf')) { const q = a.tp; if (q && q !== p) { const cand = this.ready(q).filter(x => !x.ally && (!x.locked || a.woke.has(x))); const os2 = this.plays(q, 'R', cand, e => e.pseudo); if (os2.length) { const o2 = await this.ask(q, { q: 'cx', ctx, t: `${this.name(m)} plays ${h.c.n}. Cancel it with Pseudo-Blindness?`, opts: [...os2, PASS('Allow')] }); if (!o2.pass) { const e2 = await this.use(q, o2); if (!o2.cx) { if (e2.pseudo === 2) a.noCombatDisc = ['chi', 'obf']; this.log(`${h.c.n} is canceled (Pseudo-Blindness).`, 'bad'); return true; } } } } }
    if (!foe || foe.gone) return false;
    const is = { d: x => r.req.some(([d]) => d === x), strike: () => r.e.strike, aim: () => /\baim\./i.test(h.c.x), frenzy: () => /\bfrenzy\b/i.test(h.c.x), grapple: () => /\bgrapple\b/i.test(h.c.x), combat: () => r.k === 'C', low: () => m.ally || this.cap(m) <= 6 };
    const ab = foe.e.sc?.counter?.(this, foe, ctx) || [], os = this.plays(foe.ctrl, r.k === 'R' ? 'AM' : 'C', [foe], e => e.cx && (e.cx.d ? is.d(e.cx.d) : e.cx.what.some(w => is[w]())) && !(e.cx.r1 && C?.cxr === C?.r) && (!e.cx.f || e.cx.f(this, foe, m))); os.push(...ab); if (!os.length) return false;
    const o = await this.ask(foe.ctrl, { q: 'cx', ctx, t: `${this.name(m)} plays ${h.c.n}. Cancel it?`, opts: [...os, PASS('Allow')] }); if (o.pass) return false; if (o.k === 'sc') { const r = await o.run(); if (r === 'no') return false; this.log(`${h.c.n} is canceled.`, 'bad'); return r === 'free' ? true : 'paid'; }
    if (o.e.cx.r1) C.cxr = C.r; const na = o.e.cx.noAM; await this.use(foe.ctrl, o); if (na && a && !o.cx) a.noAM = 1; if (o.cx) return false; this.log(`${h.c.n} is canceled.`, 'bad'); return true;
  }
  async use(p, o, keep) {
    const { h, m, r } = o; p.hand = p.hand.filter(x => x !== h); if (!keep) p.ash.push(h);
    p.stats.played[h.c.id] = (p.stats.played[h.c.id] || 0) + 1; m?.used?.add(h.c.n);
    this.log(`${m ? this.name(m) : p.name} plays ${h.c.n}${brief(r.e, r.k) ? ` (${brief(r.e, r.k)})` : ''}.`, 'card'); this.ui?.onCard?.(h.c, p, r, m);
    const cx = m && await this.countered(p, h, r, m); let [b, q] = cx && cx !== 'paid' ? [0, 0] : this.cost(h.c, m, r.e); if (b > 0 && m) for (const x of m.att || []) if (x.e.counterPay && h.c.dr.includes(x.e.counterPay)) { const use = Math.min(x.n, b); x.n -= use; b -= use; if (use) this.log(`${x.c.n}: ${use} counter(s) pay the blood cost.`); }
    if (!cx && r.k === 'R' && m && this.a) { if (this.a.rTax) b += this.a.rTax; if (this.a.rTaxOnce) { b += 1; this.a.rTaxOnce = 0; } if (this.a.rNoRep) p.debt.push('end'); }
    if (!cx && this.cb && r.k === 'C' && m) { const side = this.cb.S.find(x => x.m === m); if (side?.cTax && r.e.strike) b += side.cTax; if (side?.cTaxAll) b += side.cTaxAll; if (side?.ie && b > 0) { b--; side.ie = 0; } }
    if (m && !cx) this.paid(m, h.c); if (cx === 'paid') { this.blood(m, -b); this.pool(p, -q); }
    if (cx) { o.cx = 1; o.e = {}; if (keep) p.ash.push(h); } else { if (m) this.blood(m, -(b + (r.e.extra || 0))); this.pool(p, -q); if (m && this.a?.m === m) for (const [d] of r.req) this.a.ds.add(d); }
    if (this.cb?.trap !== undefined && m) this.cb.trap = 3; const cap = p.perms.find(x => x.e.capuchin && x.h !== h); if (cap) { if (--cap.n <= 0) { p.perms = p.perms.filter(x => x !== cap); p.ash.push(cap.h); } }
    else if (r.e.norep) p.debt.push(r.e.norep); if (q) await this.check(); await this.refill(p); if (!cx) { for (const x of m && !m.gone ? this.srcs(m) : []) await x.e.sc?.used?.(this, x, h, r); for (const x of [...this.scs('usedAny')]) await x.e.sc.usedAny(this, x, p, h, r, m); } await this.beat(650); return cx ? {} : r.e;
  }
  async spend(m, o) { // habilidades pagas: equipamento, vampiro, local
    if (o.loc) {
      const x = o.perm, l = o.loc, p = x.ctrl || x.p; if (l.free) this.a?.usedL.add(l); else x.locked = true; if (l.pc) this.pool(p, -l.pc); if (l.bc) this.blood(m, -l.bc); if (l.disc) { const h = await this.pickDisc(p, 'Discard to pay for the ability', h => h.c.ty.includes(l.disc)); if (h) { this.toAsh(p, h, true); await this.refill(p); } }
      if (l.cnt && --x.n <= 0) this.drop(x); if (l.miss && this.a) (this.a.miss = this.a.miss || []).push([m, p, l.miss]); this.log(`${p.name} uses ${x.c.n}: +${o.n} ${{ st: 'stealth', int: 'intercept', bleed: 'bleed', ann: 'bleed' }[l.k] || ''}.`);
    } else {
      const z = o.by || m, y = o.pay; if (y.run) await y.run(this, z, o.src); this.blood(z, -(y.c || 0)); z.payUsed = (z.payUsed || new Set()).add(y.grp || y); if (y.drop) this.drop(o.src);
      if (y.card) { const h = await this.pickDisc(z.ctrl, 'Discard to pay for the ability', h => y.card(h.c)); if (h) { this.toAsh(z.ctrl, h, true); await this.refill(z.ctrl); } }
      if (y.gam) { const t = z.ctrl.lib.at(-1), bad = t.c.ty.includes('Master'); o.n = bad ? 0 : 1; if (bad) this.blood(z, -1); this.log(`${this.name(z)} reveals ${t.c.n}${bad ? ' and burns 1 blood' : ''}.`); }
      if (y.after) await y.after(this, z); this.log(`${this.name(z)} ${y.drop ? 'uses ' + o.src.c.n : y.c ? `burns ${y.c} blood` : 'uses a special ability'}: +${o.n} ${{ st: 'stealth', int: 'intercept', bleed: 'bleed', votes: 'votes' }[y.k]}.`);
    }
  }
  boosts(p, m, k, und) {
    const o = [], A = this.a;
    for (const x of [...p.perms, ...this.ready(p)]) for (const l of x.e.loc || []) {
      if (l.k !== k || l.each || x === m || (l.free ? A?.usedL.has(l) : x.locked) || !this.isClan(m, l.clan) || (l.f && !l.f(this, m, x)) || (l.und && !und) || (l.pc && p.pool <= l.pc + 1) || (l.bc && (m.ally || m.blood <= l.bc)) || (l.cnt && !x.n) || (l.disc && !p.hand.some(h => h.c.ty.includes(l.disc)))) continue;
      o.push({ k: 'boost', loc: l, perm: x, n: l.n, ref: x.u, label: `${x.c.n}: +${l.n}` });
    }
    for (const s of this.srcs(m)) for (const y of s.e.pay || []) if (y.k === k && !y.othO && this.payOK(p, m, y) && !(y.f && !y.f(this, m, s))) o.push({ k: 'boost', pay: y, src: s, n: y.n, ref: m.u, label: this.payLb(s, y) });
    for (const x of this.ready(p)) if (x !== m) for (const y of x.e.pay || []) if (y.k === k && y.oth && y.oth(this, m, x) && this.payOK(p, x, y)) o.push({ k: 'boost', pay: y, by: x, src: x, n: y.n, ref: x.u, label: this.payLb(x, y) });
    if (k === 'st' && A?.ita && m === A.m && m.blood > 1) o.push({ k: 'boost', pay: { k: 'st', n: 1, c: 1, f: () => false }, ita: 1, n: 1, ref: m.u, label: 'Into Thin Air: burn 1, −1 intercept' });
    return o;
  }
  // ---------- entrada em jogo
  uniqueClash(c, e) { return c.k ? !e.nonU : e.uniq; }
  holds(p, c) { return p.ready.some(m => m.c.id === c.id || (c.k && m.c.n === c.n) || m.att.some(a => a.c.id === c.id)) || p.perms.some(x => x.c.id === c.id) || this.contested.some(x => x.p === p && x.c.n === c.n); }
  contest(p, obj, place) {
    const c = obj.c; if (!this.uniqueClash(c, obj.e)) return false;
    let hit = this.contested.some(x => x.c.n === c.n);
    for (const q of this.alive()) if (q !== p) {
      const i = q.ready.find(m => m.c.n === c.n); if (i) { q.ready = q.ready.filter(x => x !== i); this.contested.push({ p: q, c, obj: i, place: 'ready' }); hit = true; }
      const j = q.perms.find(m => m.c.n === c.n); if (j) { q.perms = q.perms.filter(x => x !== j); this.contested.push({ p: q, c, obj: j, place: 'perms' }); hit = true; }
    }
    if (hit) { this.contested.push({ p, c, obj, place }); this.log(`${c.n} is being contested.`, 'big'); } return hit;
  }
  mkMin(h, p, e, blood, ally) { const c = h.c; return { u: h.u, h, c, e, ctrl: p, own: p, ally, blood, locked: false, torpor: false, att: [], used: new Set(), sect: ally ? '' : c.sect, title: ally ? '' : (c.title || '').toLowerCase(), city: c.city, tmp: {}, inf: !ally && /\binfernal\b/i.test(c.x), cor: new Map() }; }
  takeMin(p, m) { m.ctrl.ready = m.ctrl.ready.filter(x => x !== m); m.ctrl = p; p.ready.push(m); this.log(`${p.name} takes control of ${this.name(m)}.`, 'big'); }
  stun(m) { m.locked = true; m.stay = true; }
  titleClash(m) {
    const t = m.title; if (!t || ['primogen', 'bishop', 'cardinal', 'priscus', 'magaji', '1 vote', '2 votes'].includes(t)) return; const key = x => ['justicar', 'inner circle'].includes(x.title) ? x.title + norm(x.c.clan) : x.title === 'regent' ? 'regent' : norm(x.city || ''); if (!key(m)) return;
    for (const p of this.alive()) for (const o of p.ready) if (o !== m && o.title && VOTES[o.title] && key(o) === key(m)) { if (o.torpor) { o.title = ''; continue; } o.tc = m.tc = key(m); this.log(`${this.name(m)} and ${this.name(o)} contest the same title.`, 'big'); }
  }
  async enter(p, u) {
    p.unc = p.unc.filter(x => x !== u); const m = this.mkMin(u, p, u.c.modes[0].e, u.blood, false); m.blood = Math.min(m.blood, u.c.cap);
    this.log(`${u.c.n} enters the ready region of ${p.name}.`, 'big'); this.ui?.onCard?.(u.c, p);
    if (m.e.scarce) this.pool(p, -3 * p.ready.filter(x => x.c.clan === m.c.clan).length);
    if (!this.contest(p, m, 'ready')) { m.inT = this.turnNo; p.ready.push(m); this.titleClash(m); if (u.att) { m.att = u.att; for (const a of m.att) a.m = m; } if (m.e.sc?.enters) await m.e.sc.enters(this, p, m); this.anarchIn(m); }
  }
  addPerm(p, h, e) { const x = { u: h.u, h, c: h.c, e, p, n: e.start || 0, locked: false }; if (!this.contest(p, x, 'perms')) p.perms.push(x); return x; }
  attach(m, h, e, p) { if (!h) return { e, p, m, n: 0 }; const x = { u: h.u, h, c: h.c, e, p, m, n: e.start || 0, life: e.life || 0, locked: false }; m.att.push(x); return x; }
  drop(x) { if (!x) return; if (x.m) x.m.att = x.m.att.filter(a => a !== x); else for (const p of this.ps) p.perms = p.perms.filter(a => a !== x); (x.p || x.ctrl).ash.push(x.h); }
  tense(m) { for (const q of this.alive()) for (const x of q.perms) if (x.e.tension) this.pool(m.ctrl, -x.e.tension); for (const a of [...m.att]) a.e.sc?.left?.(this, a, m); m.e.sc?.leave?.(this, m); for (const x of this.scs('downed')) x.e.sc.downed(this, x, m); }
  burnMin(m) { if (m.gone) return; (this.burnLog = this.burnLog || []).push({ m, ctrl: m.ctrl, cap: m.c.cap || 0, acted: this.acted, turn: this.turnNo }); if (m.ally && this.cb) { const opp = this.cb.S.find(s => s.m !== m)?.m; if (opp?.att.some(x => x.e.book)) { if (m.blood <= 0) m.blood = 1; m.locked = true; this.takeMin(opp.ctrl, m); this.log(`${this.name(m)} is stolen instead of burned (Book of Going Forth by Night).`, 'big'); return; } } if (m.e.sc?.save?.(this, m)) return; if (!m.torpor) this.tense(m); if (!m.ally) (m.ctrl.burnt = m.ctrl.burnt || []).push([m.h, this.turnNo]); m.gone = true; m.ctrl.ready = m.ctrl.ready.filter(x => x !== m); for (const a of m.att) a.p.ash.push(a.h); if (m.e.sc?.burnt) m.e.sc.burnt(this, m); else m.own.ash.push(m.h); this.log(`${this.name(m)} is burned.`, 'bad'); for (const x of this.scs('burned')) x.e.sc.burned(this, x, m); }
  torpor(m) { if (m.gone || m.torpor) return; this.tense(m); m.torpor = true; if (m.tc) { m.title = ''; m.tc = null; } this.log(`${this.name(m)} goes to torpor.`, 'bad'); const f = m.att.find(a => a.e.fame); if (f) { this.pool(m.ctrl, -3); this.log(`${f.c.n}: ${m.ctrl.name} burns 3 pool.`, 'bad'); } for (const a of [...m.att]) if (a.c.n === 'Guardian Angel' || a.e.tBurn) this.drop(a); if (m.e.tBurnMe) { this.burnMin(m); return; } m.e.sc?.torped?.(this, m); for (const x of [...this.scs('anyTorpor')]) x.e.sc.anyTorpor(this, x, m); }
  // ---------- laço principal
  async run(first = 0) {
    let p = this.ps[first], n = 0; const ord = this.order(p);
    this.log(`${p.name} goes first.`, 'big');
    try {
      for (; ;) {
        if (p === ord.find(x => !x.out) || !this.round) { this.round++; if (this.round > this.opt.maxRounds) { this.log('Time limit: each survivor gets 0.5 VP.', 'big'); this.alive().forEach(x => x.vp += .5); this.over = true; break; } }
        this.cur = p; this.turnNo = ++n;
        try { await this.turn(p); } catch (x) { if (!(x instanceof TurnOver)) throw x; }
        this.a = this.cb = null; p = this.next(p);
      }
    } catch (x) { if (!(x instanceof GameOver)) throw x; }
    const b = Math.max(...this.ps.map(q => q.vp)), w = this.ps.filter(q => q.vp === b); this.winner = w.length === 1 && b > 0 ? w[0] : null; this.phase = 'fim';
    if (this.over) this.log(this.winner ? `${this.winner.name} wins with ${b} VP.` : 'Tie: nobody wins.', 'big');
    return this;
  }
  async turn(p) {
    this.log(`${p.name}'s turn`, 'turn'); this.phase = 'destravar';
    this.fed.clear(); this.onceT.clear(); p.polBan.clear(); p.veil = 0; p.handX = 0;
    for (const q of this.ps) for (const m of q.ready) { m.tmp = {}; m.payUsed = null; m.used = new Set(); m.bled = m.pol = false; m.onceQ = false; m.onceA = null; if (q === p) m.fresh = false; }
    p.debt = p.debt.filter(x => x === 'discard');
    for (const x of p.perms) { x.startLocked = x.locked; x.locked = false; } for (const m of p.ready) for (const x of m.att) x.locked = false;
    for (const m of p.ready) { m.locked = !!m.stay || (m.locked && m.e.unlIf?.(this, m) === false); m.stay = false; for (const a of m.att) { a.locked = false; if (a.e.stay && (!a.e.stayTorpor || m.torpor)) m.locked = true; } }
    await this.beat(500); await this.giveBack('unlock', p); await this.unlock(p); await this.check(); await this.refill(p);
    this.phase = 'mestre'; await this.master(p);
    this.phase = 'servos'; this.acted = 0; await this.offTurn(p); await this.minions(p);
    this.phase = 'influência'; await this.influence(p);
    this.phase = 'descarte'; p.debt = p.debt.filter(x => x === 'unlock'); await this.refill(p); await this.discards(p); await this.check();
    for (const q of this.ps) for (const m of q.ready) if (m.eot) { m.eot = 0; m.locked = false; } await this.giveBack('end');
    for (const x of p.perms.filter(x => x.e.coven)) { p.perms = p.perms.filter(y => y !== x); const q = this.prev(p); x.p = q; q.perms.push(x); this.log(`${q.name} takes over ${x.c.n}.`); }
    if (p.tmpHand) { p.tmpHand = 0; await this.refill(p); } for (const q of this.alive()) if (q.hand.length > this.hmax(q)) await this.refill(q); p.lastT = this.turnNo;
  }
  async discards(p) { for (const x of [...this.scs('disc')]) if ((x.ctrl || x.m?.ctrl || x.p) === p) await x.e.sc.disc(this, p, x);
    p.dpa = 1 + this.sum(p, 'dpa'); let ev = false;
    for (let g = 0; g < 20; g++) {
      const o = await this.ask(p, { q: 'discardPhase', t: p.dpa > 0 ? 'Discard phase: swap a card if you like' : 'Discard phase', opts: [...(p.dpa > 0 ? p.hand.map(h => ({ k: 'disc', h, ref: h.u, label: h.c.n })) : []), ...(p.dpa > 0 && !ev ? p.hand.filter((h, i, l) => h.c.modes.some(r => r.k === 'V' && r.ok) && !this.onceG.has(h.c.n) && l.findIndex(y => y.c.id === h.c.id) === i).map(h => ({ k: 'event', h, e: h.c.modes[0].e, ref: h.u, label: `Play event: ${h.c.n}` })) : []), ...this.useOpts(p, 'disc'), PASS('End turn')] });
      if (o.pass) break; if (o.x) { await this.doUse(p, o); continue; }
      p.dpa--; const dtax = this.ps.flatMap(q => q.perms).filter(x => x.e.discTax).length; if (dtax && o.k === 'disc') this.pool(p, -dtax); if (o.k === 'event') { ev = true; this.onceG.add(o.h.c.n); await this.use(p, { h: o.h, m: null, r: o.h.c.modes[0] }, true); this.addPerm(p, o.h, o.e); for (const x of [...this.scs('evPlayed')]) await x.e.sc.evPlayed(this, x, p, o.h); await this.check(); await this.refill(p); continue; }
      this.toAsh(p, o.h, true); this.log(`${p.name} discards ${o.h.c.n}.`); this.draw1(p); for (const x of this.scs('discarded')) await x.e.sc.discarded(this, x, p, o.h);
    }
    for (const x of this.scs('discEnd')) await x.e.sc.discEnd(this, x, p);
  }
  // Cartas que deixam um vampiro agir na fase de servos de outro jogador (Enkil Cog)
  async offTurn(p) { for (const q of this.order(p)) for (const m of this.ready(q)) { const c = m.att.find(a => a.e.cog && !a.locked); if (!c || q === p) continue; const o = await this.ask(q, { q: 'action', t: `${c.c.n}: act with ${this.name(m)} now?`, opts: [...this.actions(q, m), PASS('Keep')] }); if (o.pass) continue; c.locked = true; await this.act(q, o); this.a = this.cb = null; await this.check(); await this.refill(q); } }
  async unlock(p) {
    if (p.wd) { p.out = true; p.vp++; p.ready.forEach(m => m.gone = true); p.ready = []; p.perms = []; if (this.edge === p) this.edge = null; this.log(`${p.name} withdraws from the game: 1 VP.`, 'big'); this.end1(); throw new TurnOver(); }
    if (!p.lib.length && p.hand.length < this.hmax(p) && this.alive().length > 2) { const o = await this.ask(p, { q: 'withdraw', t: 'Your library is empty. Try to withdraw from the game?', opts: [{ k: 'yes', label: 'Announce withdrawal' }, PASS('Continue')] }); if (!o.pass) { p.wd = 1; this.log(`${p.name} announces a withdrawal.`, 'big'); } }
    // contestações
    for (const x of this.contested.filter(x => x.p === p)) {
      if (!this.contested.some(y => y !== x && y.c.n === x.c.n)) { this.contested = this.contested.filter(y => y !== x); x.obj.locked = false; p[x.place].push(x.obj); this.log(`${x.c.n} returns to play with ${p.name}.`, 'big'); continue; }
      const o = await this.ask(p, { q: 'contest', t: `Keep contesting ${x.c.n}?`, opts: [{ k: 'yes', label: 'Pay 1 pool' }, { k: 'no', label: 'Yield the card' }] });
      if (o.k === 'yes') this.pool(p, -1); else { this.contested = this.contested.filter(y => y !== x); p.ash.push(x.obj.h); for (const a of x.obj.att || []) a.p.ash.push(a.h); this.log(`${p.name} yields ${x.c.n}.`); }
    }
    for (const m of p.ready.filter(m => m.tc)) {
      const t = m.tc; if (!this.ps.some(q => q.ready.some(o => o !== m && o.tc === t))) { m.tc = null; continue; }
      const tx = 1 + (m.e.conSelf?.(this, m) || 0) + this.ps.flatMap(q => q.ready).reduce((n, y) => n + (y !== m && y.tc === t ? y.e.conX || 0 : 0), 0), o = m.blood >= tx && !this.ps.some(q => q.ready.some(y => y !== m && y.tc === t && y.e.holdT)) ? await this.ask(p, { q: 'contestT', m, t: `${this.name(m)} keeps contesting the title?`, opts: [{ k: 'yes', label: `Pay ${tx} blood` }, { k: 'no', label: 'Yield the title' }] }) : { k: 'no' };
      if (o.k === 'yes') this.blood(m, -tx); else { m.title = ''; m.tc = null; this.log(`${this.name(m)} yields the title.`); }
    }
    if (this.edge === p) { p.pool++; this.log(`${p.name} gains 1 pool from the Edge.`); }
    const fed = this.fed, dr = new Set();
    for (const x of [...p.perms]) {
      if (x.e.hg && !(this.ready(this.prev(p)).some(m => m.e.klaus) && x.p === this.next(this.prev(p)))) { const c = this.ready(p).filter(m => !m.ally && this.isClan(m, x.e.hgc) && !fed.has(m) && m.blood < this.cap(m) && (!x.e.hg0 || !m.blood)); if (c.length) { const o = await this.ask(p, { q: 'feed', t: `${x.c.n}: who gains ${x.e.hg} blood?`, opts: [...c.map(m => ({ k: 'm', m, ref: m.u, label: this.name(m) })), PASS('Nobody')] }); if (!o.pass) { this.blood(o.m, x.e.hg); fed.add(o.m); this.log(`${this.name(o.m)} gains ${x.e.hg} blood from ${x.c.n}.`); } } }
      if (x.e.drain && !(x.e.dr1 && dr.has(x.c.n))) { dr.add(x.c.n); this.pool(this.next(p), -x.e.drain); this.log(`${x.c.n}: ${this.next(p).name} burns ${x.e.drain} pool.`, 'bad'); }
      if (x.e.income) this.pool(p, x.e.income);
      if (x.e.jack) { this.pool(p, -1); x.n++; }
      if (x.e.dreams && this.edge === p) { const o = await this.ask(p, { q: 'dreams', t: `${x.c.n}: lock to gain 1 pool?`, opts: [{ k: 'yes', label: 'Gain 1 pool' }, PASS('Keep')] }); if (!o.pass) { this.pool(p, 1); this.dream(x); } }
      if (x.e.trouble) {
        const q = this.next(p), v = this.ready(q).filter(m => !m.locked); const o = await this.ask(p, { q: 'trouble', v, t: `Give ${x.c.n} to your prey and lock up to 2 of their vampires?`, opts: [{ k: 'yes', label: 'Give and lock' }, PASS('Keep')] });
        if (!o.pass) { p.perms = p.perms.filter(y => y !== x); x.p = q; q.perms.push(x); for (const m of v.sort((a, b) => this.cap(b) - this.cap(a)).slice(0, 2)) m.locked = true; this.log(`${x.c.n} passes to ${q.name} and locks their minions.`, 'bad'); }
      }
    }
    for (const q of this.alive()) if (q !== p) for (const x of q.perms) if (x.e.jack) for (let i = 0; i < x.n; i++) {
      const v = this.ready(p).filter(m => !m.ally && m.blood); const o = v.length ? await this.ask(p, { q: 'jack', t: `${x.c.n}: pay 1 pool or 1 blood (${i + 1}/${x.n})`, opts: [{ k: 'pool', label: '1 pool' }, ...v.map(m => ({ k: 'm', m, ref: m.u, label: `1 blood from ${this.name(m)}` }))] }) : { k: 'pool' };
      if (o.k === 'pool') this.pool(p, -1); else this.blood(o.m, -1);
    }
    for (const q of this.alive()) for (const x of q.perms) if (x.e.revolt && !this.ready(p).some(m => m.sect === 'anarch')) { this.pool(p, -x.e.revolt); this.log(`${x.c.n}: ${p.name} burns ${x.e.revolt} pool.`, 'bad'); }
    for (const q of this.alive()) for (const m of q.ready) if (m.torpor && m.att.some(a => a.e.fame)) { this.pool(p, -1); this.log(`Fame: ${p.name} burns 1 pool.`, 'bad'); }
    for (const m of p.ready) for (const a of m.att) if (a.e.doll === 'unlock') await this.doll(p, m, a);
    for (const m of p.ready) if (m.ally && m.e.regen && m.blood <= m.e.regen) m.blood++; await this.legion(p); for (const x of [...this.scs('unlock')]) if ((x.ctrl || x.m?.ctrl || x.p) === p) { await x.e.sc.unlock(this, p, x); await this.check(); } for (const m of [...p.ready]) if (m.torpor && m.e.sc?.unlockT) await m.e.sc.unlockT(this, p, m);
    for (const x of [...this.scs('eachUnlock')]) { await x.e.sc.eachUnlock(this, p, x); await this.check(); }
  }
  dream(x) { x.locked = true; if (++x.n >= 3) this.drop(x); }
  async doll(p, m, a) { if (a.locked) return; const o = await this.ask(p, { q: 'doll', m, t: `${a.c.n} on ${this.name(m)}`, opts: [...(m.blood ? [{ k: 'in', label: 'Move 1 blood to your pool' }] : []), ...(m.blood < this.cap(m) && p.pool > 1 ? [{ k: 'out', label: 'Move 1 pool to blood' }] : []), PASS('Do not use')] }); if (o.pass) return; a.locked = true; const s = o.k === 'in' ? 1 : -1; this.blood(m, -s); this.pool(p, s); this.log(`${a.c.n}: ${p.name} ${s > 0 ? 'gains' : 'spends'} 1 pool.`); }
  // ---------- fase de mestre
  masterOpts(p) {
    const o = [], seen = new Set(), all = this.alive().flatMap(q => this.ready(q));
    for (const h of p.hand) {
      if (seen.has(h.c.id)) continue; seen.add(h.c.id); const r = h.c.modes.find(r => r.k === 'M'); if (!r || r.e.oot) continue; const e = r.e;
      if (!this.pays(p, null, h.c)) continue; if (e.uniq && this.holds(p, h.c)) continue;
      if (h.c.cr.length && !p.ready.some(m => !m.torpor && (h.c.cr.some(x => norm(x) === norm(m.c.clan) || x.toLowerCase() === m.sect)))) continue;
      if (e.rt && !this.ready(p).some(m => e.rt.includes(this.title(m)) || (e.rt[0] === 'titled' && this.title(m)))) continue;
      if ((e.g1 && this.onceG.has(h.c.n)) || (e.oneT && this.onceT.has(h.c.n)) || (e.rc && !this.ready(p).some(m => !m.ally && this.cap(m) >= e.rc)) || (e.rs && !this.ready(p).some(m => e.rs.split('|').includes(m.sect)))) continue;
      let ts = null;
      if (e.on) ts = (e.on === 'mine' ? this.ready(p) : all).filter(m => (!m.ally || e.noBlk || e.okAlly) && !(e.onF && !e.onF(this, m, p)) && !(e.disc && this.lv(m, e.disc) > 1) && !m.att.some(a => a.c.id === h.c.id) && !(m.e.noFrz && /\bfrenzy\b/i.test(h.c.x)) && !(m.e.noCtr && /\bcontract\b/i.test(h.c.x)) && !(e.rep && (m.title || this.cap(m) < 4 || m.sect !== 'camarilla')));
      const i = e.minst; if (i) { if (i.t === 'lock') ts = all.filter(m => !m.locked); if (i.t === 'blood' || i.t === 'fill') ts = all.filter(m => !m.ally && m.blood < this.cap(m)); if (i.t === 'tap') ts = this.ready(p).filter(m => !m.ally && m.blood >= i.min && !m.villein); if (i.t === 'sc') { if (i.ok && !i.ok(this, p)) continue; if (i.ts) ts = i.ts(this, p); } }
      if (ts) ts = ts.filter(m => p.pool > this.cost(h.c)[1] + (m.att?.some(a => a.e.secure) ? 1 : 0));
      if (ts && !ts.length) continue; if (!r.ok && p.bot) continue;
      o.push({ k: 'master', h, r, e, ts, ref: h.u, label: h.c.n });
    }
    return o;
  }
  useOpts(p, phase) {
    const o = [], add = (x, k, label, extra) => o.push({ k, x, ref: x.u, label: `${x.c.n}: ${label}`, ...extra });
    for (const x of p.perms) if (!x.locked) {
      const e = x.e;
      if (e.coven) for (const m of this.ready(p)) if (!m.ally && m.blood < this.cap(m)) add(x, 'coven', `+2 blood on ${this.name(m)}`, { m });
      if (e.dreams) { if (phase === 'master') add(x, 'dhand', '+2 hand size this turn'); if (p.unc.length) for (const u of p.unc) if (u.blood < u.c.cap) add(x, 'dunc', `+1 blood on ${u.c.n.split(',')[0]}`, { un: u }); }
      if (e.unc && phase === 'inf') for (const u of p.unc) if (this.isClan({ c: u.c, sect: u.c.sect }, e.unc.clan) && u.blood < u.c.cap) add(x, 'unc', `+${e.unc.n} blood on ${u.c.n.split(',')[0]}`, { un: u, n: e.unc.n });
      if (e.lockTrans && phase === 'inf') add(x, 'ltrans', `+${e.lockTrans} transfer`);
      if (e.lockDisc && p.hand.length) add(x, 'ldisc', 'discard and draw');
      if (e.chantry && phase === 'master') for (const m of p.ready) if (m.torpor && this.isClan(m, e.chantry)) add(x, 'chantry', `rescue ${this.name(m)}`, { m });
      if (e.wider && phase === 'inf' && p.tr >= 4) add(x, 'wider', '4 transfers for 2 pool');
    }
    const S = (x, z) => o.push({ k: 'sc', x, ref: x.u, label: `${x.c.n}: ${z.label}`, v: z.v ?? 1, run: z.run, lock: z.lock });
    for (const x of this.scs('opts')) if ((x.ctrl || x.m?.ctrl || x.p) === p) for (const z of x.e.sc.opts(this, p, x, phase) || []) S(x, z);
    for (const x of this.scs('anyOpts')) for (const z of x.e.sc.anyOpts(this, p, x, phase) || []) S(x, z);
    return o;
  }
  async doUse(p, o) {
    const x = o.x; this.log(`${p.name} uses ${x.c.n}.`); if (o.k === 'sc') { if (o.lock) x.locked = true; await o.run(); await this.check(); await this.refill(p); await this.beat(300); return; } if (o.k !== 'dhand' && o.k !== 'dunc') x.locked = true;
    if (o.k === 'coven') this.blood(o.m, 2);
    if (o.k === 'dhand') { p.tmpHand = 2; this.dream(x); await this.refill(p); }
    if (o.k === 'dunc') { o.un.blood++; this.dream(x); }
    if (o.k === 'unc') o.un.blood += o.n; if (o.k === 'ltrans') p.tr += x.e.lockTrans;
    if (o.k === 'ldisc') { const d = await this.ask(p, { q: 'discard', t: 'Discard a card', opts: p.hand.map(h => ({ k: 'disc', h, ref: h.u, label: h.c.n })) }); this.toAsh(p, d.h, true); await this.refill(p); }
    if (o.k === 'chantry') { this.pool(p, -1); o.m.torpor = false; } if (o.k === 'wider') { p.tr -= 4; this.pool(p, 2); this.drop(x); }
    await this.beat(300);
  }
  async master(p) {
    p.mpa = 1 - (p.ootUsed && p.ootUsed !== 't' ? 1 : 0) + p.xmpa + this.sum(p, 'mpa'); let trif = p.ootUsed === 't'; p.ootUsed = false; p.xmpa = 0;
    for (const m of p.ready) for (const a of m.att) if (a.e.doll === 'master') await this.doll(p, m, a);
    for (const x of [...this.scs('master')]) if ((x.ctrl || x.m?.ctrl || x.p) === p) await x.e.sc.master(this, p, x);
    for (let g = 0; g < 40; g++) {
      const o = await this.ask(p, { q: 'master', t: p.mpa > 0 ? `Master phase: play a master card${p.mpa > 1 ? ` (${p.mpa} actions)` : ''}` : 'Master phase: use your locations or move on', opts: [...(p.mpa > 0 ? this.masterOpts(p) : []), ...this.useOpts(p, 'master'), PASS('Go to minions')] });
      if (o.pass) return; if (o.k !== 'master') { await this.doUse(p, o); continue; }
      let tgt = null; if (o.ts) { const t = await this.ask(p, { q: 'mtarget', e: o.e, t: `${o.h.c.n}: choose the target`, opts: o.ts.map(m => ({ k: 'm', m, ref: m.u, label: m.c ? this.name(m) : this.lab(m) })) }); tgt = t.m; }
      p.mpa--; if (o.h.c.tr && !trif) { trif = true; p.mpa++; } if (o.e.g1) this.onceG.add(o.h.c.n); this.onceT.add(o.h.c.n);
      if (await this.sudden(p, o)) continue; if (tgt?.att?.some(a => a.e.secure)) this.pool(p, -1);
      await this.use(p, { h: o.h, m: null, r: o.r }, o.e.perm || o.e.minst?.keep); await this.doMaster(p, o.h, o.e, tgt); await this.check(); for (const x of this.scs('mastered')) await x.e.sc.mastered(this, x, p, o.h, tgt, o.e);
    }
  }
  async sudden(p, o) {
    for (const q of this.alive()) if (q !== p && !q.ootUsed) {
      const vine = q.perms.find(x => x.e.vine && !x.locked);
      if (vine && !o.h.c.modes.some(r => r.e.oot)) { const a = await this.ask(q, { q: 'sudden', o, t: `${p.name} plays ${o.h.c.n}. Lock Bleeding the Vine to cancel it?`, opts: [{ k: 'vine', ref: vine.u, label: 'Lock Bleeding the Vine: cancel', v: 3 }, PASS('Allow')] }); if (!a.pass) { vine.locked = true; this.toAsh(p, o.h); p.mpa++; this.log(`${o.h.c.n} was canceled (Bleeding the Vine).`, 'bad'); await this.refill(p); return true; } }
      const hs = q.hand.filter((h, i, a) => h.c.modes.some(r => r.e.sudden && !(r.e.adj && p !== this.next(q) && p !== this.prev(q))) && this.pays(q, null, h.c) && a.findIndex(y => y.c.id === h.c.id) === i); if (!hs.length) continue;
      const a = await this.ask(q, { q: 'sudden', o, t: `${p.name} plays ${o.h.c.n}. Cancel it?`, opts: [...hs.map(h => ({ k: 'play', h, r: h.c.modes.find(r => r.e.sudden), ref: h.u, label: h.c.n })), PASS('Allow')] });
      if (a.pass) continue; q.ootUsed = a.h.c.tr ? 't' : true; this.toAsh(p, o.h); await this.use(q, a); if (a.r.e.adj) p.mpa++; this.log(`${o.h.c.n} was canceled.`, 'bad'); await this.refill(p); return true;
    }
    return false;
  }
  async doMaster(p, h, e, t) {
    if (e.on) { if (t.gone) { p.ash.push(h); return; } const x = this.attach(t, h, e, p); if (e.rep) { t.title = 'primogen'; this.blood(t, 1); } if (e.doll === 'unlock') { const b = t.att.find(a => a.c.n === 'Blood Doll'); if (b) this.drop(b); } await e.sc?.enter?.(this, p, x); return; }
    const i = e.minst; if (i?.t === 'sc') { await i.run(this, p, t, h); return; }
    if (i) {
      if (i.t === 'lock') t.locked = true; if (i.t === 'blood') this.blood(t, i.n); if (i.t === 'fill') this.blood(t, 99); if (i.t === 'pool') this.pool(p, i.n);
      if (i.t === 'tap') { const mx = Math.min(i.max, t.blood), o = await this.ask(p, { q: 'tap', m: t, t: `How much blood from ${this.name(t)} goes to your pool?`, opts: Array.from({ length: mx - i.min + 1 }, (_, k) => ({ k: 'n', n: i.min + k, label: String(i.min + k) })) }); this.blood(t, -o.n); this.pool(p, o.n); t.villein = 1; this.log(`${p.name} gains ${o.n} pool.`); }
      if (i.t === 'family' && p.crypt.length) { const c = p.crypt.at(-1); if (c.c.clan === 'Hecata') { this.crypt1(p); p.unc.at(-1).blood = 1; } else p.crypt.unshift(p.crypt.pop()); }
      return;
    }
    if (e.perm) { const x = this.addPerm(p, h, e); await e.sc?.enter?.(this, p, x); } else this.log(`The effect of ${h.c.n} is not automatic. Use the manual controls on the table.`, 'warn');
  }
  // ---------- fase dos servos
  targets(p, who, scope, m) {
    const q = scope === 'your prey' ? [this.next(p)] : /predator/.test(scope) ? [...new Set([this.next(p), this.prev(p)])] : this.alive().filter(x => x !== p);
    return q.flatMap(x => this.ready(x)).filter(t => !this.hidden(t, p, m) && (typeof who === 'function' ? who(t, m, this) : who === 'weak' ? t.locked || (!t.ally && t.blood <= 3) : /^locked/.test(who) ? t.locked : /minion/.test(who) ? true : who === 'vampire' ? !t.ally : who === 'ally' ? t.ally : who === 'ally or younger vampire' ? t.ally || this.cap(t) < this.cap(m) : !t.ally && this.cap(t) < this.cap(m)));
  }
  hidden(t, p, m) { return t.ctrl !== p && t.att?.some(a => a.e.secure || (a.e.cloak && !this.lv(m, 'aus'))); }
  anyM(p) { return this.alive().filter(q => q !== p); }
  gear(p, m) { return this.alive().filter(q => q !== p).flatMap(q => this.ready(q).filter(t => !m || !this.hidden(t, p, m)).flatMap(t => t.att.filter(a => a.c.ty.includes('Equipment')))); }
  locs(p) { return this.alive().filter(q => q !== p).flatMap(q => q.perms.filter(x => x.e.isLoc)); }
  actTargets(p, m, a) { // null: não precisa; []: sem alvo
    if (a.t === 'sc') return a.ts ? a.ts(this, p, m) : null; if (a.t === 'bleed' && a.any) return a.any === 2 ? [...new Set([this.next(p), this.prev(p)])] : this.anyM(p); if (a.t === 'stealPool') return this.anyM(p);
    if (a.t === 'fight') return this.targets(p, a.who, a.scope, m); if (a.t === 'unc') return p.unc.filter(u => u.blood < u.c.cap && (!a.y || u.c.cap < this.cap(m)));
    if (a.t === 'burn' || a.t === 'steal') return a.what === 'location' ? this.locs(p) : this.gear(p, m);
    if (a.t === 'search') return p.lib.filter((h, i, l) => h.c.ty.includes('Equipment') && this.pays(p, m, h.c) && this.can(m, h.c, h.c.modes[0]) && l.findIndex(y => y.c.id === h.c.id) === i); return null;
  }
  actions(p, only) {
    const o = [], hungry = p.ready.some(m => !m.torpor && !m.ally && !m.locked && m.blood === 0 && !m.att.some(x => x.e.legacy));
    const tor = this.alive().flatMap(q => q.ready.filter(x => x.torpor));
    for (const m of p.ready) {
      if (!only && !m.e.noAct && !m.fresh && !hungry && (m.locked || m.torpor)) this.lockActs(p, m, o);
      if (m.e.noAct || (only ? m !== only : m.locked || m.fresh)) continue; const N = this.name(m), add = (x) => { if (!(x.dir && m.e.noDir?.(this, m)) && !(!x.dir && m.e.noUnd && !/^(hunt|leave)$/.test(x.k))) o.push({ m, ref: m.u, who: N, st: 0, ...x }); };
      m.noHuntWeek = norm(m.c.clan || '') === 'ravnos' && this.ps.some(q => q.perms.some(x => x.c.n === 'Week of Nightmares')) ? 1 : 0;
      if (m.torpor) { if (!hungry && m.blood >= 2) add({ k: 'leave', label: 'Leave torpor (2 blood)', st: 1 }); continue; }
      const strained = this.ps.some(q => q.perms.some(x => x.e.strained)) ? 0 : 1; if (!m.ally && m.blood === 0 && !m.noHuntWeek && !m.att.some(x => x.e.legacy)) { add({ k: 'hunt', label: 'Hunt (mandatory)', st: strained }); continue; }
      if (hungry) continue;
      if (!m.ally && !m.noHuntWeek && !m.att.some(x => x.e.pulled || x.e.legacy) && m.blood < this.cap(m)) add({ k: 'hunt', label: 'Hunt', st: strained });
      if (!m.bled && this.bleed(m) > 0) add({ k: 'bleed', label: `Bleed for ${this.bleed(m)} against ${this.next(p).name}`, n: 0, dir: 1 });
      if (!m.bled) for (const z of m.e.sc?.bleedA?.(this, p, m) || []) if (!(z.bc && m.blood < z.bc)) add({ k: 'bleed', n: z.n, st: z.st || 0, dir: 1, tp: z.tp, act: { bc: z.bc }, must: z.must, label: `Bleed for ${this.bleed(m) + z.n} against ${(z.tp || this.next(p)).name}${z.bc ? ` (${z.bc} blood)` : ''}` });
      const seen = new Set();
      for (const h of p.hand) {
        if (seen.has(h.c.id)) continue; seen.add(h.c.id);
        for (const r0 of h.c.modes) {
          if ((r0.k === 'A' && m.e.noActC) || (r0.k === 'T' && m.e.noRtn) || (/[TL]/.test(r0.k) && this.srcs(m).some(s => s.e.noHire)) || r0.e.act?.t === 'leave' || r0.e.lkA) continue; if (r0.k === 'E' && r0.e.veh && m.att.some(a => a.e.veh)) continue; if (!r0.ok && !(r0.k === 'E' || r0.k === 'T' || r0.k === 'L')) continue; if (!this.can(m, h.c, r0) || !this.pays(p, m, h.c, 0, r0.e) || this.second(m, h.c, r0)) continue; const r = r0.e.multi ? this.multi(m, h.c, r0.k) : r0, e = r.e, L = h.c.n, b = { h, r, e, hand: h.u }; if ((e.g1 && this.onceG.has(L)) || (e.oneT && this.onceT.has(L))) continue;
          if (r.k === 'A') {
            if (m.used.has(L) || (e.act.t === 'bleed' && m.bled) || (e.act.ok && !e.act.ok(this, p, m))) continue; let ts = this.actTargets(p, m, e.act); if (ts && !ts.length) continue; if (e.uniq && this.holds(p, h.c)) continue; if (e.one1 && (e.act.t === 'self' || e.act.self) && m.att.some(a => a.c.id === h.c.id)) continue;
            if (ts && e.dir && h.c.dr.some(d => d === 'dom' || d === 'pre')) ts = ts.filter(t => !t.e?.noDomPre); add({ ...b, k: e.act.t, ts, n: e.act.n || 0, act: e.act.t === 'sc' ? e.act : null, label: `${L}${brief(e, 'A') ? ': ' + brief(e, 'A') : ''}`, st: (e.bstF ? e.bstF(this, m) : e.bst) || 0, dir: e.dir && e.act.t !== 'unc' ? 1 : 0 });
          }
          if (r.k === 'P' && !m.ally && !m.e.noPol && !m.pol && e.pol && !p.polBan.has(L) && this.polOk(p, e, m)) add({ ...b, k: 'polit', label: `${L} (referendum)`, st: 1 });
          if (r.k === 'E' && !m.e.noEqp && !(e.uniq && this.holds(p, h.c)) && !(e.one1 && m.att.some(a => a.c.id === h.c.id))) add({ ...b, k: 'equip', label: `Equip ${L}`, st: 1 });
          if (r.k === 'T') add({ ...b, k: 'employ', label: `Employ ${L}`, st: 1 });
          if (r.k === 'L' && !(e.uniq && this.holds(p, h.c))) add({ ...b, k: 'recruit', label: `Recruit ${L}`, st: 1 });
        }
      }
      for (const s of this.srcs(m)) if (s.e.fightAct && !m.used.has('fight')) { const ts = this.targets(p, s.e.fightAct.who, s.e.fightAct.scope, m); if (ts.length) add({ k: 'fight', e: { act: {} }, act: s.e.fightAct.c ? { bc: s.e.fightAct.c } : null, ts, st: s.e.fightAct.st, dir: 1, label: `Enter combat (${s.c.n.split(',')[0]})` }); }
      const G = (x, z) => { if (m.used.has(z.key || z.label) || (z.ts && !z.ts.length) || (z.bc && (m.ally || m.blood < z.bc)) || (z.pc && p.pool <= z.pc)) return; add({ k: 'sc', act: z, ts: z.ts, tp: z.tp, st: z.st || 0, dir: z.dir ? 1 : 0, n: 0, label: `${x.c.n.split(',')[0]}: ${z.label}` }); };
      for (const s of this.srcs(m)) for (const z of s.e.sc?.acts?.(this, p, m, s) || []) G(s, z);
      for (const x of this.scs('gacts')) for (const z of x.e.sc.gacts(this, p, m, x) || []) G(x, z);
      if (!m.ally && !m.pol && !m.e.noPol) for (const z of m.e.sc?.pols?.(this, p, m) || []) add({ k: 'polit', e: { pol: z.pol }, label: `Referendum: ${z.label}`, st: z.st ?? 1 });
      if (!m.ally && !m.pol && !m.e.noPol) for (const q of this.alive()) for (const x of [...q.perms, ...q.ready.flatMap(y => y.att)]) if (x.e.polBurn) add({ k: 'polit', e: { pol: { t: 'burnX', x } }, label: `Referendum: burn ${x.c.n} (${q.name})`, st: 1 });
      const hv = this.alive().filter(q => q !== p).flatMap(q => this.ready(q)).filter(t => t.att.some(a => a.e.haven) && !this.hidden(t, p, m)); if (hv.length) add({ k: 'fight', e: { act: {} }, ts: hv, st: 1, dir: 1, label: 'Combat from Haven Uncovered' });
      if (!m.ally) for (const t of tor) if (t !== m) {
        const mine = t.ctrl === p; if (!m.e.noResc && !t.hostage && m.blood + t.blood >= this.rescN(m, t)) add({ k: 'rescue', tm: t, st: (mine ? 1 : 0) + (m.att.some(a => a.e.catacombs) ? 1 : 0), dir: !mine, label: `Rescue ${this.name(t)} from torpor` });
        if (!m.e.noDiab && !t.hostage) add({ k: 'diab', tm: t, must: m.e.mustD && this.cap(t) > this.cap(m), st: mine ? 1 : 0, dir: !mine, label: `Diablerize ${this.name(t)}` });
      }
      if (!m.ally && m.sect !== 'anarch' && !m.title) { const c = this.ready(p).some(x => x.e.freeAn) ? 0 : this.ready(p).some(x => x.sect === 'anarch') ? 1 : 2; if (m.blood >= c) add({ k: 'anarch', c, st: 1, label: `Become Anarch (${c} blood)` }); }
      for (const q of this.alive()) for (const x of [...q.perms, ...this.ready(q).flatMap(y => y.att)]) { const ba = x.e.burnAct, sa = x.e.stealAct, fits = w => !((w.whoF && !w.whoF(this, m)) || (m.ally && /vampire|anarch/.test(w.who)) || (/anarch/.test(w.who) && m.sect !== 'anarch') || (/titled/.test(w.who) && !this.title(m)) || (w.cap && this.cap(m) < w.cap) || (w.pc && p.pool <= w.pc) || (w.bc && (m.ally || m.blood < w.bc)) || (w.onMe && x.m !== m)); if (ba && (q !== p || x.e.noBlk || ba.onMe) && fits(ba)) add({ k: 'burnPerm', x, act: ba.pc || ba.bc ? ba : null, dir: q !== p, st: (ba.st || 0) + (ba.stF ? ba.stF(this, m) : 0), label: `Burn ${x.c.n} (${q.name})` }); if (q !== p && sa && fits(sa)) add({ k: 'stealPerm', x, dir: 1, st: sa.st, label: `Steal ${x.c.n} (${q.name})` }); }
      if (!p.bot && !m.e.noEqp) for (const y of this.ready(p)) if (y !== m) for (const a of y.att) if (a.c.ty.includes('Equipment')) add({ k: 'move', x: a, st: 1, label: `Take ${a.c.n} from ${this.name(y)}` });
    }
    return o.filter(x => { x.ec = this.acost(x.m, x); return !(x.ec && x.m.blood < x.ec); }).filter(x => !(x.m.e.must?.(this, x.m) && !x.must && x.k !== 'hunt' && o.some(y => y.m === x.m && y.must)));
  }
  // Cartas de ação de quem está em torpor ou travado
  lockActs(p, m, o) {
    const seen = new Set(); for (const h of p.hand) for (const r of h.c.modes) {
      const e = r.e, L = h.c.n; if (r.k !== 'A' || !r.ok || seen.has(h.c.id) && !r.req.length || m.used.has(L)) continue; const lv = e.act?.t === 'leave'; if (lv ? !m.torpor || (m.locked && !e.lkA) : !e.lkA || m.torpor || !m.locked || (e.act.t === 'bleed' && m.bled)) continue;
      if (!this.can(m, h.c, r) || !this.pays(p, m, h.c, 0, e)) continue; seen.add(h.c.id);
      o.push({ m, ref: m.u, who: this.name(m), h, r, e, hand: h.u, k: e.act.t, n: e.act.n || 0, st: e.bst || 0, dir: e.act.t === 'bleed' ? 1 : 0, label: `${L}${lv ? ': leave torpor' : `: bleed +${e.act.n}`}` });
    }
  }
  polOk(p, e, m) { const t = e.pol.t; if (t === 'sc') return !e.pol.ok || e.pol.ok(this, p, m); if (t === 'parity') return this.alive().some(q => q !== p && q.pool > p.pool); if (t === 'banish' || t === 'exp') return this.alive().some(q => q !== p && this.ready(q).some(x => t === 'exp' || (!x.ally && (!m || this.cap(x) < this.cap(m))))); if (t === 'title') return this.alive().some(q => this.ready(q).some(m => this.isClan(m, e.pol.clan))); return true; }
  async minions(p) {
    for (let g = 0; g < 80; g++) {
      await this.offAsk(p, 'minion');
      const o = await this.ask(p, { q: 'action', t: 'Minion phase: choose a minion to act', opts: [...this.actions(p), ...this.useOpts(p, 'minion'), PASS('Go to influence')].filter((x, i, a) => !(x.pass && a.some(y => y.k === 'hunt' && /mandatory/.test(y.label)))) });
      if (o.pass) return; if (o.x && !o.m) { await this.doUse(p, o); continue; } if (o.k === 'coven') { await this.doUse(p, o); continue; }
      await this.act(p, o); this.a = null; this.cb = null; await this.check(); await this.refill(p);
    }
  }
  // Abilities usable in another Methuselah's turn
  async offAsk(p, ph) {
    for (const x of [...this.scs('offT')]) { const q = x.ctrl || x.m?.ctrl || x.p, k = this.turnNo + '/' + this.acted; if (q === p || x.offK === k) continue; const l = x.e.sc.offT(this, q, x, ph, p) || []; if (!l.length) continue; const o = await this.ask(q, { q: 'sc', t: `${x.c.n} (${p.name}'s turn)`, opts: [...l.map(z => ({ k: 'sc', ref: x.u, v: 1, ...z, label: `${x.c.n}: ${z.label}` })), PASS('No')] }); if (o.pass) { x.offK = k; continue; } await o.run(); await this.check(); }
  }
  // Extra blood an action costs because of cards in play; null when it cannot be paid
  acost(m, o) { let seeds = 0; for (const x of m.att || []) if (x.e.seeds) seeds += x.e.seeds; if (seeds) return seeds + (this.acost0 ? this.acost0(m, o) : 0); if (m.ally) return 0; let n = 0; for (const x of this.scs('acost')) n += x.e.sc.acost(this, x, m, o) || 0; return n; }
  async act(p, o) {
    const m = o.m, e = o.e || {}, prey = this.next(p), was = m.locked; let tm = o.tm || null;
    if (o.ts?.length) { const t = await this.ask(p, { q: 'target', o, t: `${o.h ? o.h.c.n : 'Action'}: choose the target`, opts: o.ts.map(t => ({ k: 't', x: t, ref: t.u, label: this.lab(t) })) }); tm = t?.x || null; }
    if (o.k === 'fight') m.used.add('fight'); if (o.k === 'sc' && !o.h) m.used.add(o.act.key || o.act.label); if (e.g1) this.onceG.add(o.h.c.n); if (e.oneT && o.h) this.onceT.add(o.h.c.n);
    for (const q of this.ps) for (const x of q.ready) if (x.payUsed) for (const y of [...x.payUsed]) if (y.pa) x.payUsed.delete(y);
    const a = this.a = { p, m, k: o.k, o, e, h: o.h, tm, x: o.x, dir: !!o.dir, tp: o.tp || (o.dir ? (tm ? (tm.hand ? tm : tm.ctrl || tm.m?.ctrl || tm.p || prey) : o.x ? o.x.m?.ctrl || o.x.p : prey) : null), st: o.st, n: o.n || 0, adds: 0, int: new Map(), woke: new Set(), failed: new Set(), noBlk: new Set(), used: new Set(), usedL: new Set(), ds: new Set(), anyB: new Set(), bb: [], fa: [], relock: [], lim: false, lockF: false, after: [], rc: 0, title: o.h?.c ? o.h.c.n : { hunt: 'Hunt', bleed: 'Bleed', leave: 'Leave torpor', rescue: 'Rescue', diab: 'Diablerie', anarch: 'Become Anarch', fight: 'Enter combat' }[o.k] || o.label };
    if (e.act?.sa) a.selfAgg = e.act.sa; if (e.fiendish) a.fiendish = 1;
    a.bleed = () => { const n = Math.max(0, this.bleed(a.m) + this.st(a.m, 'vs') + a.n + a.adds); return a.capBleed ? Math.min(1, n) : n; };
    a.stealth = () => a.st - (a.dir && this.ps.some(q => q.perms.some(x => x.e.natGuard)) ? 1 : 0) + this.st(a.m, 'st') + (o.k === 'hunt' ? this.st(a.m, 'stHunt') : 0) + (o.k === 'polit' ? this.st(a.m, 'stPol') : 0) + (!a.dir ? this.st(a.m, 'stUnd') : 0);
    o.tgt = tm; o.ec = this.acost(m, o);
    if (o.k === 'bleed') { m.bled = true; if (!a.tp) a.tp = prey; } if (o.k === 'polit') m.pol = true; if (p.veil > 0) { p.veil--; a.st++; } if (p.psychicT === this.turnNo && (p.psychicAll || !m.ally)) a.st++;
    m.locked = true; this.acted++; if (o.h) { p.hand = p.hand.filter(x => x !== o.h); m.used.add(o.h.c.n); p.stats.played[o.h.c.id] = (p.stats.played[o.h.c.id] || 0) + 1; this.ui?.onCard?.(o.h.c, p, o.r, m); for (const [d] of o.r?.req || []) a.ds.add(d); }
    this.log(`${this.name(m)}: ${o.label}${tm ? ' → ' + (tm.c ? tm.c.n.split(',')[0] : tm.name) : ''}.`, 'act'); await this.beat(900);
    if (o.h?.c?.x && /\bfrenzy\b/i.test(o.h.c.x) && tm && tm.att && !tm.ally && tm.ctrl && tm.ctrl !== p) { const q = tm.ctrl, h2 = q.hand.find(x => x.c.modes.some(r => r.e.cxFrenzy && this.can(tm, x.c, r) && this.pays(q, tm, x.c, 0, r.e))); if (h2) { const r2 = h2.c.modes.find(r => r.e.cxFrenzy); const oo = await this.ask(q, { q: 'cx', t: `${o.h.c.n} is played on ${this.name(tm)}. Cancel it with ${h2.c.n}?`, opts: [{ k: 'play', h: h2, r: r2, e: r2.e, m: tm, ref: h2.u, label: h2.c.n, v: 2 }, PASS('Allow')] }); if (!oo.pass) { await this.use(q, oo); p.ash.push(o.h); m.locked = was; if (o.k === 'bleed') m.bled = false; if (o.k === 'polit') m.pol = false; this.log(`${o.h.c.n} is canceled.`); await this.refill(p); return; } } }
    if (o.h && await this.countered(p, o.h, o.r, m)) { p.ash.push(o.h); m.locked = was; if (o.k === 'bleed') m.bled = false; if (o.k === 'polit') m.pol = false; await this.refill(p); return; }
    if (o.h) { if (e.norep) p.debt.push(e.norep); await this.refill(p); }
    const toss = () => { if (o.h && !a.kept) { p.ash.push(o.h); a.kept = true; } };
    await this.mods(a, 'ann'); if (tm?.e?.coin && a.dir && rnd() < .5) { a.end = true; this.log(`${this.name(tm)}: the coin flip fails, so does the action.`, 'big'); } for (const x of [...this.scs('ann')]) if (!m.gone) await x.e.sc.ann(this, x, a);
    if (!a.end) for (const x of [...this.scs('deny')]) for (const q of this.alive()) { const z = a.end ? null : x.e.sc.deny(this, q, x, a); if (!z) continue; const r = await this.choose(q, `${x.c.n}: ${z.label}?`, ['Yes'], { v: () => z.v ?? 1, none: 'No' }); if (r && await z.run() !== false) { a.end = true; this.log(`${x.c.n} makes the action fail.`, 'big'); await this.refill(q); } }
    for (let turn = 0; turn < 4; turn++) {
      let res = a.end ? 'end' : await this.blocks(a), again = 0;
      while (res === 'ok' && a.k === 'bleed' && again++ < 8) {
        await this.mods(a, 'bleed');
        for (const q of this.alive()) if (q !== a.p && q !== a.tp && a.bleed() > 0) { const os = this.plays(q, 'R', this.ready(q).filter(m => !m.locked || a.woke.has(m)), e => e.reduce && e.redAny); if (!os.length) continue; const o = await this.ask(q, { q: 'bleedReact', a, t: `${a.tp.name} is being bled for ${a.bleed()}. Reduce it?`, opts: [...os, PASS('Let it land')] }); if (!o.pass && !o.cx) { await this.use(q, o); a.adds -= o.e.reduce; } }
        await this.majorBoon(a); const t = a.tp, r = await this.bleedReact(a);
        if (r === 'bounce') { if (a.tp !== t) res = await this.blocks(a); } else if (r !== 'reduce') break;
      }
      if (a.end) { if (a.k === 'bleed') p.failBl = this.turnNo; toss(); a.res = 'no'; this.log('The action ends with no effect.'); break; }
      if (res === 'blocked') {
        if (a.k === 'bleed') p.dreamW = 0; const b = a.blocker; a.res = 'blk'; this.log(`${this.name(b)} blocks.`, 'act');
        if (b.fake) { toss(); this.drop(b.x); await this.damage(a.m, 1, true, null, true); break; }
        if (!b.fake && (a.m.ally || this.cap(a.m) < this.cap(b))) for (const c of this.plays(b.ctrl, 'R', [b], e2 => e2.minor).slice(0, 1)) { const d = await this.ask(b.ctrl, { q: 'sc', t: `${this.name(b)} blocks ${this.name(a.m)}. Play ${c.h.c.n} to stay unlocked?`, opts: [{ ...c, v: 3 }, PASS('Lock as normal')] }); if (!d.pass) { await this.use(b.ctrl, d); if (!d.cx) b.nl = 1; } }
        if (!b.fake) { const os = this.plays(b.ctrl, 'R', [b], e2 => e2.despair); if (os.length) { const o2 = await this.ask(b.ctrl, { q: 'sc', t: `${this.name(b)} blocks ${this.name(a.m)}. Play ${os[0].h.c.n}?`, opts: [...os.map(x => ({ ...x, v: 2.8 })), PASS('No')] }); if (!o2.pass) { const e2 = await this.use(b.ctrl, o2); if (!o2.cx) { if (e2.despair === 2) { this.corrupt(b.ctrl, a.m); const need = a.m.ally ? Math.max(...this.cost(a.m.c)) : this.cap(a.m); if ((a.m.cor.get(b.ctrl) || 0) >= need && await this.choose(b.ctrl, `Burn ${need} corruption counters to steal ${this.name(a.m)}?`, ['Steal'], { v: () => 6, none: 'Leave the counters' })) { a.m.cor.delete(b.ctrl); this.takeMin(b.ctrl, a.m); } } else if (a.m.ally) { if (--a.m.blood <= 0) this.burnMin(a.m); } else this.blood(a.m, -1); } } } }
        if (!b.fake && norm(b.c.clan || '') === 'baali' && (a.m.ally || this.cap(a.m) < this.cap(b))) { const os = this.plays(b.ctrl, 'R', [b], e2 => e2.bloodstorm); if (os.length) { const o2 = await this.ask(b.ctrl, { q: 'sc', t: `${this.name(b)} blocks ${this.name(a.m)}. Play Bloodstorm of Chorazin to end the action?`, opts: [...os.map(x => ({ ...x, v: 3.5 })), PASS('Fight')] }); if (!o2.pass) { await this.use(b.ctrl, o2); if (!o2.cx) { b.locked = true; await this.damage(a.m, 1, false, null, true); for (const x of [...a.m.att.filter(y => y.c.ty.includes('Retainer'))]) { if (--x.life <= 0) this.drop(x); } a.res = 'no'; this.log('The action ends (Bloodstorm of Chorazin).', 'big'); toss(); break; } } } }
        if (!b.fake && a.k === 'bleed' && a.tp === b.ctrl && (a.m.ally || this.cap(a.m) < this.cap(b)) && !a.m.att.some(x => x.c.n === 'Shattered Mirror')) { const os = this.plays(b.ctrl, 'R', [b], e2 => e2.shatter); if (os.length) { const o2 = await this.ask(b.ctrl, { q: 'sc', t: `${this.name(b)} blocks ${this.name(a.m)}. Play Shattered Mirror to end the action?`, opts: [...os.map(x => ({ ...x, v: 3.5 })), PASS('Fight')] }); if (!o2.pass) { const e2 = await this.use(b.ctrl, o2); if (!o2.cx) { if (e2.shatter === 1) b.locked = true; b.ctrl.ash = b.ctrl.ash.filter(h => h !== o2.h); this.attach(a.m, o2.h, { one1: 1, b: { bleed: -1 }, burnAct: { who: 'vampire', st: 0, bc: 1, onMe: 1 } }, b.ctrl); a.res = 'no'; this.log('The action ends (Shattered Mirror).', 'big'); toss(); break; } } } }
        if (!b.fake && (a.m.ally || this.cap(a.m) < this.cap(b))) { const os = this.plays(b.ctrl, 'R', [b], e2 => e2.maze); if (os.length) { const o2 = await this.ask(b.ctrl, { q: 'sc', t: `${this.name(b)} blocks ${this.name(a.m)}. Play Mental Maze to end the action?`, opts: [...os.map(x => ({ ...x, v: 3.5 })), PASS('Fight')] }); if (!o2.pass) { const e2 = await this.use(b.ctrl, o2); if (!o2.cx) { if (e2.maze === 1) b.locked = true; a.res = 'no'; this.log('The action ends (Mental Maze).', 'big'); toss(); break; } } } }
        if (!b.fake && (a.m.ally || this.cap(a.m) < this.cap(b))) { const os = this.plays(b.ctrl, 'R', [b], e2 => e2.voice); if (os.length) { const o2 = await this.ask(b.ctrl, { q: 'sc', t: `${this.name(b)} blocks ${this.name(a.m)}. Play ${os[0].h.c.n} to end the action?`, opts: [...os.map(x => ({ ...x, v: 3.5 })), PASS('Fight')] }); if (!o2.pass) { const e2 = await this.use(b.ctrl, o2); if (!o2.cx) { b.locked = true; if (e2.voice === 2) { if (a.m.ally) { if (--a.m.blood <= 0) this.burnMin(a.m); } else this.blood(a.m, -1); } a.res = 'no'; this.log('The action ends (Voice of Madness).', 'big'); toss(); break; } } } }
        if (b.melange && b.melangeH && !a.m.att.some(x => x.c.n === 'Melange')) { b.ctrl.ash = b.ctrl.ash.filter(h => h !== b.melangeH); const ctrl = a.m.ctrl, reactor = b; this.attach(a.m, b.melangeH, { pay: [{ k: 'bleed', n: 1, c: 0, drop: 1, f: (g, y) => y === reactor && g.a?.tp === ctrl }] }, b.ctrl); b.melange = 0; }
        if (b.darksight && b.darksightH) { b.ctrl.ash = b.ctrl.ash.filter(h => h !== b.darksightH); const ctrl = b.ctrl; this.attach(a.m, b.darksightH, { burnAct: { who: 'minion', st: 1 }, sc: { self: (g, x, m, k, A) => (k === 'st' && A?.k === 'bleed' && A.tp === ctrl ? -1 : 0) } }, b.ctrl); b.darksight = 0; }
        if (b.eyes) { b.oM = (b.oM || 0) + 1; b.oPr = (b.oPr || 0) + 1; b.eyes = 0; }
        b.locked = !(b.nl || b.e.nlk?.(this, b, a)); b.nl = 0; if (b.reUnlE && b.blood) { this.blood(b, -1); b.locked = false; } b.reUnlE = 0; if (b.e.bkG) this.blood(b, b.e.bkG); if (b.e.bkP) b.oPr = 1; for (const x of this.srcs(a.m)) await x.e.sc?.blocked?.(this, x, a); for (const x of this.srcs(b)) await x.e.sc?.bks?.(this, x, a);
        await this.beat(600); if (this.ok(a.m) && await this.obey(a, b, true)) { toss(); break; }
        if (o.k === 'leave') { if (!b.ally && !b.e.noDiab) { const d = await this.ask(b.ctrl, { q: 'diabBlock', t: `Diablerize ${this.name(m)}?`, opts: [{ k: 'yes', label: 'Diablerize' }, PASS('No')] }); if (!d.pass) await this.diablerie(b, a.m); } }
        else await this.combat(a.m, b, a);
        if (b.ctrl && !b.gone && b.locked) for (const c of this.plays(b.ctrl, 'R', [b], e2 => e2.afterBlk).slice(0, 1)) { const d = await this.ask(b.ctrl, { q: 'unlockAfter', t: 'Unlock the blocker?', opts: [c, PASS()] }); if (!d.pass) { await this.use(b.ctrl, d); if (!d.cx) b.locked = false; } }
        if (this.ok(a.m) && b.ctrl && !b.gone) { const os = this.plays(b.ctrl, 'R', this.ready(b.ctrl).filter(x => x !== b && !x.locked && !x.ally), e2 => e2.fastR); if (os.length) { const o2 = await this.ask(b.ctrl, { q: 'sc', t: `After the combat, play a card to enter combat with ${this.name(a.m)}?`, opts: [...os.map(x => ({ ...x, v: 2.5 })), PASS('No')] }); if (!o2.pass) { const e2 = await this.use(b.ctrl, o2); if (!o2.cx && this.ok(a.m)) { o2.m.locked = true; a.m.noS = 1; if (e2.oPress) o2.m.oPr = 1; await this.combat(o2.m, a.m, null); } } } }
        if (this.ok(b)) { const os = this.plays(p, 'AM', this.ready(p).filter(x => x !== a.m && !x.locked && !x.ally), e2 => e2.lurk); if (os.length) { const o2 = await this.ask(p, { q: 'sc', t: `After the combat, play a card to enter combat with ${this.name(b)}?`, opts: [...os.map(x => ({ ...x, v: 2.5 })), PASS('No')] }); if (!o2.pass) { const e2 = await this.use(p, o2); if (!o2.cx && this.ok(b)) { o2.m.locked = true; b.noS = 1; if (e2.oPress) o2.m.oPr = 1; await this.combat(o2.m, b, null); } } } }
        if (this.ok(a.m) && (b.gone || b.torpor) && a.m.blood > 0) { const os = this.plays(p, 'AM', [a.m], e2 => e2.shadowBox); if (os.length) { const o2 = await this.ask(p, { q: 'sc', t: `Play ${os[0].h.c.n} to continue the action?`, opts: [...os.map(x => ({ ...x, v: 3 })), PASS('No')] }); if (!o2.pass) { await this.use(p, o2); if (!o2.cx) { this.blood(a.m, -1); a.cont = 1; a.contNoSt = 1; } } } }
        if (a.cont && this.ok(a.m)) { a.cont = 0; if (!a.contNoSt) a.st++; a.contNoSt = 0; a.failed.add(b); this.log(`${this.name(a.m)} continues the action.`, 'big'); continue; } toss(); break;
      }
      for (const x of a.fa) if (this.ok(x)) this.blood(x, -1);
      if (a.k === 'hunt' && norm(a.m.c.clan || '') === 'ventrue antitribu') { let mist = false; for (const q of this.alive()) if (q !== p && !mist) { const os = this.plays(q, 'R', this.ready(q).filter(x => !x.locked || a.woke.has(x)), e2 => e2.mistaken); if (!os.length) continue; const o2 = await this.ask(q, { q: 'sc', t: `${this.name(a.m)} is hunting. Play Mistaken Identity?`, opts: [...os.map(x => ({ ...x, v: 3.5 })), PASS('Allow')] }); if (!o2.pass) { await this.use(q, o2); if (!o2.cx) mist = true; } } if (mist) { this.torpor(a.m); a.res = 'no'; this.log('The hunt fails (Mistaken Identity).', 'big'); toss(); break; } }
      if (a.k === 'hunt') for (const q of this.alive()) if (q !== p) { const os = this.plays(q, 'R', this.ready(q).filter(x => !x.locked || a.woke.has(x)), e2 => e2.foul); if (!os.length) continue; const o2 = await this.ask(q, { q: 'sc', t: `${this.name(a.m)} would successfully hunt. Play ${os[0].h.c.n}?`, opts: [...os.map(x => ({ ...x, v: 2.5 })), PASS('Allow')] }); if (!o2.pass) { const e2 = await this.use(q, o2); if (!o2.cx) { a.foul = 1; if (!e2.foulLock) o2.m.locked = true; a.after.push(async () => { if (!a.m.gone) await this.damage(a.m, 1, false, null, true); }); } } }
      a.res = 'ok'; if (a.k === 'hunt') await this.mods(a, 'hunt'); await this.resolve(a); if (a.res === 'ok' && a.k !== 'polit') this.log('The action is successful.', 'good'); toss(); break;
    }
    for (const x of a.relock) if (x !== a.blocker && this.ok(x)) x.locked = true; for (const [x, q, n] of a.miss || []) if (x !== a.blocker) this.pool(q, -n);
    if (a.selfAgg && this.ok(a.m)) await this.damage(a.m, a.selfAgg, true, null, true);
    if (a.k === 'bleed' && a.res !== 'ok') p.failBl = this.turnNo; await this.check();
    if (a.res === 'ok' && a.gp) this.pool(p, a.gp);
    if (a.res === 'ok' && !a.rc) for (const x of a.m.att) if (x.e.perfect && !a.m.onceQ) { a.m.onceQ = true; this.blood(a.m, 1); }
    if (!a.m.gone && a.fm && a.res === 'ok' && a.m.locked && a.m.blood > 0) { const q = await this.choose(p, `Forced March: burn 1 blood to unlock ${this.name(a.m)}?`, ['Unlock'], { v: () => (a.m.blood > 2 ? 2 : -1), none: 'No' }); if (q) { this.blood(a.m, -1); a.m.locked = false; } }
    for (const f of a.after) await f(); if (!a.m.gone) await this.mods(a, 'after'); for (const x of [...this.scs('acted')]) await x.e.sc.acted(this, x, a); await this.check();
    a.m.oM = a.m.oPr = a.m.noEq = a.m.ceR = a.m.noCE = a.m.allA = a.m.strC = a.m.aggAct = 0; for (const x of a.int.keys()) x.noS = x.oM = x.noEq = 0; for (const q of this.alive()) if (q.debt.includes('end')) { q.debt = q.debt.filter(x => x !== 'end'); await this.refill(q); }
  }
  // Reações de quem está prestes a entrar em combate com um vampiro agente (Obedience)
  async obey(a, t, blk) {
    const q = t.ctrl, os = t.ally || a.m.ally || this.cap(a.m) >= this.cap(t) ? [] : this.plays(q, 'R', [t], e => e.obey).filter(() => blk || !t.locked || a.woke.has(t)); if (!os.length) return false;
    const o = await this.ask(q, { q: 'obey', a, b: t, t: `${this.name(a.m)} is about to enter combat with ${this.name(t)}. End the action?`, opts: [...os, PASS('Fight')] }); if (o.pass) return false;
    const e = await this.use(q, o); a.rc++; if (o.cx) return false; if (e.obey === 1) a.m.locked = false; if (blk) t.locked = false; a.res = 'no'; this.log('The action ends before combat.', 'big'); return true;
  }
  maskCap(a, m) { if (m === a.m || m.ally || m.locked || m.torpor || m.gone) return false; if ((a.modsUsed || []).some(z => !this.can(m, z.h.c, z.r))) return false; if (a.h) return this.can(m, a.h.c, a.o.r) && this.pays(a.p, m, a.h.c, 0, a.e); if (a.k === 'bleed') return !m.bled && this.bleed(m) + a.n > 0; if (a.k === 'hunt') return m.blood < this.cap(m); if (a.k === 'polit') return !m.pol && !m.e.noPol; if (a.k === 'anarch') return m.sect !== 'anarch' && !this.title(m); return true; }
  maskSwap(a, m, sup) { const old = a.m; old.locked = false; if (a.k === 'bleed') { old.bled = false; m.bled = true; } if (a.k === 'polit') { old.pol = false; m.pol = true; } m.locked = true; a.m = m; if (a.h) m.used.add(a.h.c.n); if (sup) a.st++; this.log(`${this.name(m)} takes over the action (Mask of a Thousand Faces); ${this.name(old)} unlocks.`, 'big'); }
  // Janela de modificadores de ação
  async mods(a, when) {
    const p = a.p; let m = a.m; if (m.gone) return;
    for (let g = 0; g < 8; g++) { m = a.m;
      const need = e => e.guruhi ? (when === 'bleed' ? a.k === 'bleed' && !(e.lim && a.lim) : when === 'ann' && ['hunt', 'equip'].includes(a.k)) : e.amS ? e.amS.w === when && (!e.amS.f || e.amS.f(this, a, m)) : when === 'ann' ? e.ann === 1 || (e.ann === 2 && !a.noV) : when === 'hunt' ? e.succulent : when === 'bleed' ? (e.bl && !(e.lim && a.lim) && !(e.maxPool && a.tp.pool > e.maxPool)) : when === 'after' ? e.after && (e.after === 'any' || e.after === a.res || (e.after === 'pass' && a.passed)) && (e.unl ? m.locked && !m.torpor : e.capt || e.amici || e.st === undefined) : false;
      let os = this.plays(p, 'AM', [m], (e, x, h) => !(a.noDisc && h.c.modes.some(r => r.req.length)) && !(a.noAMDisc && h.c.modes.some(r => r.req.some(([d]) => a.noAMDisc.includes(d)))) && !a.used.has(h.c.n) && !e.other && !e.poll && !e.cx && (when === 'after' || !e.after) && !(e.onlyBleed && a.k !== 'bleed') && !(e.noBleed && a.k === 'bleed') && !(e.oneT && m.onceA?.has(h.c.n)) && need(e));
      if (when === 'bleed') os = os.concat(this.boosts(p, m, 'bleed', !a.dir)); if (when === 'ann' && a.k === 'bleed') os = os.concat(this.boosts(p, m, 'ann', !a.dir)); if (when === 'ann') os = os.concat(this.plays(p, 'AM', this.ready(p).filter(x => x !== m), (e, x, h) => (e.mask && this.maskCap(a, x)) || (e.inspire && !x.locked && (a.m.ally || this.cap(a.m) < this.cap(x)))));
      if (!os.length) return;
      const o = await this.ask(p, { q: when === 'bleed' ? 'bleedMod' : when === 'after' ? 'after' : 'ann', a, t: { ann: 'Action announced: play a modifier?', bleed: `Bleed for ${a.k === 'bleed' ? a.bleed() : 0} against ${a.tp?.name}: increase it?`, after: 'After the action: play a modifier?' }[when], opts: [...os, PASS()] });
      if (o.pass) return; if (o.k === 'boost') { await this.spend(m, o); a.adds += o.n; continue; }
      a.used.add(o.h.c.n); (o.m.onceA = o.m.onceA || new Set()).add(o.h.c.n); const e = await this.use(p, o); if (o.cx) continue; (a.modsUsed = a.modsUsed || []).push(o); if (e.mask) { this.maskSwap(a, o.m, e.mask === 2); continue; } if (e.amS) { await e.amS.run(this, a, a.m, o.h); if (e.amS.mod) await this.applyMod(a, { ...e, after: 0 }, a.m); } else await this.applyMod(a, e, a.m); if (a.m.gone) return;
    }
  }
  async applyMod(a, e, m) {
    if (e.bl) { a.adds += e.bl + (e.blClan && this.isClan(a.m, e.blClan[0]) ? e.blClan[1] : 0); if (e.lim) a.lim = true; }
    if (e.st) a.st += e.st; if (e.inspire) a.m.strC = (a.m.strC || 0) + e.inspire; if (e.noV) a.noV = true; if (e.selfAgg) a.selfAgg = e.selfAgg; if (e.lockFail) a.lockF = true;
    if (e.after && e.unl) { m.locked = false; this.log(`${this.name(m)} unlocks.`); }
    if (e.serRev) a.serRev = 1; if (e.guruhi && a.k !== 'bleed') a.guruhi = 1; if (e.oMan) a.m.oM = 1; if (e.oPress) a.m.oPr = 1; if (e.noEq) a.m.noEq = 1; if (e.ceF) a.m.ceR = 1; if (e.nbAl) a.nbAl = e.nbAl; if (e.predMaster) a.predMaster = 1; if (e.obed) a.obed = 1; if (e.noUnl) a.noUnl = 1; if (e.sense) a.sense = 1; if (e.bb) a.bb.push(e.bb); if (e.fm) a.fm = 1; if (e.ita) a.ita = 1; if (e.gp) a.gp = (a.gp || 0) + e.gp;
    if (e.capt && a.margin > 0) { const q = Math.min(e.captPool || 0, a.margin); this.pool(a.p, q); this.blood(m, a.margin - q); }
    if (e.amici && a.margin > 0) { let n = a.margin; if (n) { this.pool(a.p, 1); n--; } for (const x of this.ready(a.p)) if (n > 0 && norm(x.c.clan) === 'lasombra') { this.blood(x, 1); n--; } }
    if (e.noOne) { const l = this.anyM(a.p).flatMap(q => this.ready(q)).filter(x => !x.ally && (e.noOne === 'any' || this.cap(x) < this.cap(a.m) || (e.noOne === 'ty' && this.title(x)))); const v = await this.choose(a.p, 'Who cannot block?', l, { v: x => (x.locked ? -3 : 0) + (a.dir ? (x.ctrl === a.tp ? 5 : 0) : 2) + this.icept(x, a) * 2 + this.cap(x) * .1 }); if (v) a.noBlk.add(v); }
  }
  icept(b, a) { if (a?.fiendish && b.sect === 'anarch') return this.icept0(b, a) - 1; return this.icept0(b, a); } icept0(b, a) { if (!a) return this.st(b, 'int'); return this.st(b, 'int') - (a.obed && b.ally ? 1 : 0) - (a.sense && b.cor?.size ? 1 : 0) + (a.k === 'polit' ? this.st(b, 'intPol') : 0) + (a.k === 'bleed' && a.tp === b.ctrl ? this.st(b, 'intMe') : 0) + (a.k === 'bleed' ? this.st(b, 'intBleed') : 0) + (a.dir && a.tp === b.ctrl ? this.st(b, 'intDir') : 0) + (a.int.get(b) || 0); }
  far(b, a) { const f = b.e.anyBlk; return typeof f === 'function' ? f(this, b, a) : f; }
  bcost(b, a) { let n = (b.e.bkC || 0) + (!b.ally && a.m.att?.some(x => x.e.exemplary) ? 1 : 0); for (const x of a.bb) if (typeof x === 'number' ? !b.ally : !this.lv(b, x.no)) n += x.n || x; for (const s of this.srcs(a.m)) n += s.e.sc?.bcost?.(this, b, a) || 0; return n; }
  mayBlock(b, a) { if (!b.ally && a.p.clanLoyalty?.some(z => z.turn === this.turnNo && z.actor === a.m && norm(b.c.clan || '') === z.clan)) return false; if (a.m.blindT === b && a.m.blindTurn === this.turnNo) return false; if (b.e.noBlkClan && a.m && b.e.noBlkClan.includes(norm(a.m.c.clan || ''))) return false; if (a.k !== 'bleed' && this.ps.some(q => q.perms.some(x => x.ballFree === a.m))) return false; const c = this.bcost(b, a); return this.ok(b) && (!b.locked || a.woke.has(b)) && !a.failed.has(b) && !a.noBlk.has(b) && !this.srcs(b).some(s => s.e.noBlk || (s.e.nbV && !a.m.ally)) && !(a.noV && !b.ally) && !(a.e?.noTi && this.title(b)) && !(a.nbAl && b.ally) && !(a.predMaster && ((b.ally && !/mortal/i.test(b.c.x)) || (!b.ally && this.cap(b) < 5))) && !b.e.nbk?.(this, b, a) && !this.srcs(a.m).some(s => s.e.nb?.(this, b, a)) && !(c && b.blood < c + (b.ally ? 1 : 0)) && !this.btax(b, a).no && b !== a.m && b.expT !== this.turnNo; }
  // Other prices of a block attempt: blood or life, top card of the library
  btax(b, a) { const r = { life: 0, lib: 0 }; for (const x of [...this.scs('btax')]) { const z = x.e.sc.btax(this, x, b, a) || {}; r.life += z.life || 0; r.lib += z.lib || 0; } if (a.btax) { const z = a.btax(b) || {}; r.life += z.life || 0; } if (r.life && b.blood < r.life + (b.ally ? 1 : 0) + (b.ally ? 0 : this.bcost(b, a))) r.no = 1; if (r.lib && b.ctrl.lib.length < r.lib) r.no = 1; return r; }
  awake(p, a) { return this.ready(p).filter(m => !m.locked || a.woke.has(m)); }
  reactOK(e, m, a, p) {
    const lock = m.locked && !a.woke.has(m); if (e.poll || e.afterBlk || e.decl || e.after || e.obey || e.forO || e.anyBlk || (e.noBleed && a.k === 'bleed')) return false; if (lock ? !(e.onlyLocked || e.okLocked || e.wake) : e.onlyLocked || (e.wake && !e.int)) return false;
    if (e.roof && this.lv(a.m, 'cel') >= e.roof) return false; if (e.yngInt && (a.m.ally || this.cap(a.m) >= this.cap(m))) return false; if (e.mole && a.m.sect === 'anarch') return false; if (e.moleCel && this.lv(a.m, 'cel')) return false; if (e.bleedMe && !(a.k === 'bleed' && a.tp === p)) return false; if (e.onlyBleed && a.k !== 'bleed') return false; if (e.dirMe && a.tp !== p) return false; if (e.predAct && this.prev(p) !== a.p) return false; return true;
  }
  // Tentativas de bloqueio
  async blocks(a) {
    const who = a.dir ? [a.tp] : [...new Set([this.next(a.p), this.prev(a.p)])], far = this.anyM(a.p).filter(q => !who.includes(q) && (q.hand.some(h => h.c.modes.some(r => r.e.anyBlk)) || q.ready.some(m => this.far(m, a))));
    for (const p of [...who, ...far]) {
      if (p === a.p || p.out) continue; const out = far.includes(p);
      for (let g = 0; g < 12; g++) {
        const bs = p.ready.filter(b => this.mayBlock(b, a) && (!out || a.anyB.has(b) || this.far(b, a))), opts = bs.map(b => ({ k: 'block', m: b, ref: b.u, label: `Block with ${this.name(b)}`, sub: `intercept ${this.icept(b, a)} vs stealth ${a.stealth()}` }));
        const lk = this.ready(p).filter(m => m.locked && !a.woke.has(m) && !a.failed.has(m)), wk = [];
        if (out) wk.push(...this.plays(p, 'R', this.ready(p).filter(m => this.mayBlock(m, a) && !a.anyB.has(m)), e => e.anyBlk));
        else {
          if (!p.ootUsed && p !== this.cur) { const h = p.hand.find(x => x.c.modes.some(r => r.e.specialReport)); if (h) for (const m of lk.filter(x => !x.ally)) wk.push({ k: 'sc', ref: h.u, label: `Special Report: ${this.name(m)} unlocks and attempts to block`, v: 3, run: async () => { p.ootUsed = true; p.hand = p.hand.filter(y => y !== h); p.ash.push(h); m.locked = false; a.woke.add(m); if (p.pool > 1 && await this.choose(p, 'Special Report: burn 1 pool for +1 intercept?', ['Burn 1 pool'], { v: () => 1.5, none: 'No' })) { this.pool(p, -1); a.int.set(m, (a.int.get(m) || 0) + 1); } await this.refill(p); } }); }
          if (!a.noUnl) wk.push(...this.plays(p, 'R', lk, (e, m, h) => (e.wake || e.fillip || (e.unl && e.onlyLocked)) && !e.afterBlk && this.reactOK(e, m, a, p) && !m.used.has(h.c.n + '*')));
          wk.push(...this.plays(p, 'R', this.ready(p).filter(m => !m.locked || a.woke.has(m)), (e, m, h) => (e.stZero || e.stMinus) && a.stealth() > 0 && !m.used.has(h.c.n + a.m.u + this.acted)));
          wk.push(...this.plays(p, 'R', this.ready(p).filter(m => !m.locked), (e, m, h) => e.babble && this.ready(p).some(x => x !== m && x.locked) && !m.used.has(h.c.n + a.m.u + this.acted)));
          for (const c of this.plays(p, 'R', this.ready(p), e => e.forO)) for (const t of lk) if (t !== c.m && c.e.forO.f(this, t)) wk.push({ ...c, tg: t, label: `${c.h.c.n}: ${this.name(t)} attempts to block` });
          for (const x of [...p.perms, ...this.ready(p).flatMap(m => [m, ...m.att])]) for (const z of x.e.sc?.wake?.(this, p, x, a, lk) || []) wk.push({ k: 'sc', ref: x.u, v: 1, ...z });
          if (a.dir && !a.hell) { const x = p.perms.find(x => x.e.hell); if (x) wk.push({ k: 'hell', x, ref: x.u, label: `${x.c.n} attempts to block (intercept 2)` }); }
        }
        if (!opts.length && !wk.length) break;
        const o = await this.ask(p, { q: 'block', a, t: `${this.name(a.m)} (${a.p.name}): ${a.title}${a.k === 'bleed' ? `, bleed ${a.bleed()}` : ''}. Block?`, opts: [...opts, ...wk, PASS('Do not block')] });
        if (o.pass) break; let b = o.m;
        if (o.k === 'sc') { await o.run(); continue; }
        if (o.k === 'hell') { a.hell = 1; b = { fake: 1, x: o.x, u: o.x.u, ctrl: p, c: { ...o.x.c, cap: 9, d: [], clan: '' }, e: { b: { int: 2 } }, att: [], used: new Set(), blood: 0, sect: '', title: '', tmp: {}, cor: new Map() }; }
        if (o.k === 'play') {
          if (o.e.one) o.m.used.add(o.h.c.n + '*'); const e = await this.use(p, o); a.rc++; if (o.cx) continue; const t = o.tg || o.m; if (e.anyBlk) { a.anyB.add(t); continue; }
          if (o.tg) { if (e.forO.unl) t.locked = false; a.woke.add(t); a.int.set(t, (a.int.get(t) || 0) + (e.forO.n || 0)); continue; }
          if (e.babble) { o.m.locked = true; const t = await this.choose(p, 'Babble: unlock which minion?', this.ready(p).filter(x => x !== o.m && x.locked), { v: x => this.icept(x, a) }); if (t) { t.locked = false; a.woke.add(t); } continue; } a.woke.add(o.m); if (e.unl) { o.m.locked = false; } if (e.dogged) { const dm = o.m, dh = o.h, sup2 = e.dogged === 2; a.after.push(async () => { if (a.blocker !== dm && this.ok(dm)) { if (sup2 && !dm.att.some(x => x.c.n === 'Dogged Pursuit')) { a.kept = true; this.attach(dm, dh, { pay: [{ k: 'int', n: 1, c: 0, drop: 1 }] }, dm.ctrl); } else dm.locked = true; } }); } if (e.relock) a.relock.push(o.m); if (e.faB) a.fa.push(o.m); if (e.payI) o.m.payI = a; if (e.noS1) o.m.noS = 1; if (e.int) a.int.set(o.m, (a.int.get(o.m) || 0) + e.int);
          if (e.stZero) { a.st -= a.stealth(); this.log(`${o.h.c.n}: stealth reduced to 0.`); if (e.ntCe) o.m.ntCe = this.acted; }
          if (e.stMinus) { a.st -= e.stMinus; this.log(`${o.h.c.n}: -${e.stMinus} stealth.`); }
          continue;
        }
        const vauld = a.m.att?.find(x => x.e.vaulderie); if (vauld && b.sect === 'sabbat' && await this.choose(a.p, `Burn Vaulderie to make ${this.name(b)}'s block fail?`, ['Burn Vaulderie'], { v: () => 3, none: 'Let them block' })) { this.drop(vauld); a.failed.add(b); this.log(`${this.name(b)}'s block fails (Vaulderie).`, 'big'); continue; }
        const ven = this.plays(a.p, 'AM', [a.m], e2 => e2.venenation); if (ven.length) { const o2 = await this.ask(a.p, { q: 'sc', t: `${this.name(a.m)} is blocked by ${this.name(b)}. Play Venenation?`, opts: [...ven.map(x => ({ ...x, v: 3 })), PASS('No')] }); if (!o2.pass) { await this.use(a.p, o2); if (!o2.cx) { this.corrupt(a.p, b); const need = b.ally ? Math.max(...this.cost(b.c)) : this.cap(b); if ((b.cor.get(a.p) || 0) >= need && await this.choose(a.p, `Burn ${need} corruption counters to steal ${this.name(b)}?`, ['Steal'], { v: () => 6, none: 'Leave the counters' })) { b.cor.delete(a.p); this.takeMin(a.p, b); a.res = 'no'; break; } } } }
        const c = this.bcost(b, a); if (c) { this.blood(b, -c); this.log(`${this.name(b)} burns ${c} blood to attempt to block.`); } if (!b.fake) { const z = this.btax(b, a); if (z.life) { if (b.ally) b.blood -= z.life; else this.blood(b, -z.life); this.log(`${this.name(b)} burns ${z.life} to attempt to block.`); } for (let i = 0; i < z.lib; i++) p.ash.push(p.lib.pop()); }
        for (const x of this.srcs(a.m)) x.e.sc?.blkTry?.(this, x, a, b); for (const x of this.srcs(b)) x.e.sc?.blkSelf?.(this, x, a, b); const r = await this.duel(a, b); if (a.end) return 'end'; if (r) { if (a.stCancel && await this.choose(a.p, 'Stone Travel: cancel the resulting combat?', ['Cancel combat'], { v: () => (Bot.fight(this, a.m, b) < 0 ? 3 : -1), none: 'Fight' })) { a.end = true; this.log('Stone Travel cancels the combat.'); return 'end'; } a.blocker = b; a.fa = a.fa.filter(x => x !== b); return 'blocked'; }
        a.failed.add(b); this.log(`${this.name(b)} fails to block.`); for (const x of [...this.srcs(a.m), ...(b.fake ? [] : this.srcs(b))]) await x.e.sc?.failB?.(this, x, b, a); if (a.lockF) b.locked = true;
      }
    }
    return 'ok';
  }
  async duel(a, b) {
    const used = new Set(), q = b.ctrl; a.cand = b; if (b.att?.some(x => x.e.blessing)) a.noAMDisc = ['dem', 'chi', 'dom', 'pre']; this.log(`${this.name(b)} attempts to block.`); await this.beat(500);
    for (let g = 0; g < 20; g++) {
      const s = a.stealth(), i = this.icept(b, a);
      if (i >= s) { // quem age precisa de stealth
        const oth = this.ready(a.p).filter(x => x !== a.m), os = [...this.plays(a.p, 'AM', [a.m], (e, m, h) => !a.used.has(h.c.n) && !e.other && !e.after && !e.poll && !e.cx && e.ann !== 1 && !(e.onlyBleed && a.k !== 'bleed') && !(e.noBleed && a.k === 'bleed') && !(e.lim && a.lim) && !(e.oneT && m.onceA?.has(h.c.n)) && !(e.amF && !e.amF(this, a)) && (e.amS ? e.amS.w === 'blk' && (!e.amS.f || e.amS.f(this, a, m, b)) : e.st || (e.bint && (!e.bintY || b.ally || this.cap(b) < this.cap(a.m))) || (e.fail && !(e.failSect && b.sect !== e.failSect)) || (e.ifBlk && e.unl) || (e.noV && !b.ally))),
        ...this.plays(a.p, 'AM', oth, (e, m, h) => !a.used.has(h.c.n) && !m.locked && e.other && (e.st || e.hedon || e.blanket || (e.mask && this.maskCap(a, m)))), ...this.boosts(a.p, a.m, 'st', !a.dir)];
        for (const x of a.m.att) if (x.e.feverBurn) os.push({ k: 'sc', ref: x.u, label: `Burn ${x.c.n}: block attempt fails`, v: 9, run: () => { this.drop(x); a.failed.add(b); } });
        const o = os.length ? await this.ask(a.p, { q: 'raiseSt', a, b, t: `${this.name(b)} blocks with intercept ${i} against stealth ${s}. Respond?`, opts: [...os, PASS('Accept the block')] }) : PASS();
        if (o.pass) { a.cand = null; return true; } if (o.k === 'sc') { await o.run(); a.cand = null; return false; }
        if (o.k === 'boost') { await this.spend(a.m, o); if (o.ita) a.ita = 0; a.st += o.n; continue; }
        a.used.add(o.h.c.n); (o.m.onceA = o.m.onceA || new Set()).add(o.h.c.n); const e = await this.use(a.p, o); if (o.cx) continue; (a.modsUsed = a.modsUsed || []).push(o); if (e.mask) { this.maskSwap(a, o.m, e.mask === 2); continue; }
        if (e.mindTricks) { a.m.oM = 1; a.m.oPr = 1; } if (e.endAct) { a.m.locked = !e.unl; a.end = true; a.cand = null; return false; }
        if (e.amS) { if (await e.amS.run(this, a, a.m, o.h, b) === 'fail') { a.cand = null; return false; } continue; }
        if (e.veil && !this.onceT.has('veil')) { const mx = Math.min(4, o.m.blood - 1), n = mx > 0 ? await this.choose(a.p, 'Veil the Legions: pay for how many upcoming actions?', Array.from({ length: mx + 1 }, (_, i) => i), { v: i => (i <= this.ready(a.p).filter(x => !x.locked).length - 1 ? i * .6 - i * i * .15 : -i), label: String }) : 0; if (n) { this.blood(o.m, -n); a.p.veil += n; this.onceT.add('veil'); } }
        await this.applyMod(a, { ...e, unl: 0 }, o.m); if (e.mirror) a.mirror = true; if (e.bint) a.int.set(b, (a.int.get(b) || 0) - e.bint); if (e.hedon) { const hm = o.m; hm.locked = true; b.locked = true; a.failed.add(b); if (e.hedon === 1) a.after.push(async () => { if (this.ok(hm) && this.ok(b)) await this.combat(hm, b, null); }); a.cand = null; return false; }
        if (e.blanket) { o.m.locked = true; a.failed.add(b); a.cand = null; return false; } if (e.fail || (e.noV && !b.ally)) { a.cand = null; return false; }
      } else {
        const os = [...(b.fake ? [] : this.plays(q, 'R', [b], (e, m, h) => e.int && !used.has(h.c.n) && !(e.excl && [...used].some(u => u.toLowerCase() === e.excl)) && !e.onlyLocked && (this.reactOK(e, m, a, q) || (e.wake && a.woke.has(m))))), ...this.plays(q, 'R', this.ready(q).filter(x => x !== b || !x.locked), (e, m, h) => e.forO?.n && !used.has(h.c.n) && !(e.forO.other && m === b) && e.forO.f(this, b)), ...this.boosts(q, b, 'int')];
        if (b.payI === a && b.blood > 0) os.push({ k: 'boost', pay: { k: 'int', n: 1, c: 1 }, payI: 1, n: 1, label: 'Burn 1 blood: +1 intercept' });
        const o = os.length ? await this.ask(q, { q: 'raiseInt', a, b, t: `${this.name(b)} has intercept ${i} against stealth ${s}. Increase it?`, opts: [...os, PASS('Give up the block')] }) : PASS();
        if (o.pass) { if (await this.help(a, b, s - i)) continue; a.cand = null; return false; }
        if (o.k === 'boost') { await this.spend(b, o); if (o.payI) b.payI = null; a.int.set(b, (a.int.get(b) || 0) + o.n); continue; }
        used.add(o.h.c.n); const e = await this.use(q, o); a.rc++; if (o.cx) continue; a.int.set(b, (a.int.get(b) || 0) + (e.forO ? e.forO.n : e.int) + (this.title(b) ? e.intT || 0 : 0) + (this.title(a.m) ? e.intAT || 0 : 0) + (e.intCor && a.m.cor.size ? e.intCor : 0)); if (e.oMan) b.oM = 1; if (e.melange) { b.melange = 1; b.melangeH = o.h; } if (e.darksight) { b.darksight = 1; b.darksightH = o.h; } if (e.eyes) b.eyes = 1; if (e.ensnare) b.ensnare = 1; if (e.noEq) b.noEq = 1; if (e.noLk) b.nl = 1; if (e.pcomb) b.oPrev = e.pcomb; if (e.reUnl) b.reUnlE = 1;
      }
    }
    return false;
  }
  // Locais que dão intercept ao servo de outro Matusalém
  async help(a, b, gap) {
    if (b.fake) return false;
    for (const z of this.alive()) if (z !== a.p) for (const x of z.perms) {
      const l = x.e.outI; if (!l || x.locked || (z === b.ctrl && l.away) || (l.pc && z.pool <= l.pc + 1) || (l.bc && (b.ally || b.blood <= l.bc))) continue;
      const near = a.p === this.prev(z) ? 1.5 : a.p === this.next(z) ? .9 : .2;
      if (!await this.choose(z, `${this.name(b)} (${b.ctrl.name}) has intercept ${this.icept(b, a)} against stealth ${a.stealth()}. Lock ${x.c.n} to give +1?`, ['Give +1 intercept'], { v: () => (gap === 1 ? near - (l.pc ? .9 : .3) : -1), none: 'No' })) continue;
      if (l.bc && !await this.choose(b.ctrl, `Burn ${l.bc} blood from ${this.name(b)} for +1 intercept?`, ['Burn'], { v: () => 1.5, none: 'No' })) continue;
      x.locked = true; if (l.pc) this.pool(z, -l.pc); if (l.bc) this.blood(b, -l.bc); a.int.set(b, (a.int.get(b) || 0) + 1); this.log(`${z.name} uses ${x.c.n}: +1 intercept for ${this.name(b)}.`); return true;
    }
    return false;
  }
  async majorBoon(a) {
    if (a.boon || a.bleed() < 1) return;
    for (const q of this.alive()) { if (q === a.p || q === a.tp || q.ootUsed || a.boon) continue; const h = q.hand.find(x => x.c.n === 'Major Boon'); if (!h) continue;
      const o = await this.ask(q, { q: 'sc', a, t: `${a.tp.name} is being bled for ${a.bleed()}. Play Major Boon?`, opts: [{ k: 'play', h, r: h.c.modes[0], e: h.c.modes[0].e, m: null, ref: h.u, label: 'Major Boon', v: a.tp === this.next(q) ? -3 : a.tp.pool <= a.bleed() ? 3 : .5 }, PASS('No')] });
      if (o.pass) continue; q.ootUsed = true; await this.use(q, o, true); const x = this.addPerm(q, h, { boon: 1 }); x.boonTarget = a.tp; a.boon = { q, x }; this.log(`${q.name} plays Major Boon for ${a.tp.name}.`, 'big'); }
  }
  async bleedReact(a) {
    const p = a.tp; if (!p) return 'no'; let wide = 0;
    for (let g = 0; g < 6; g++) {
      const os = this.plays(p, 'R', this.ready(p), (e, m, h) => { const up = !m.locked || a.woke.has(m); if (e.poll || e.afterBlk || e.obey || e.forO || e.anyBlk) return false; if (e.bounce) return up && !(e.yng && ((a.m.ally && e.yng !== 'ally') || (!a.m.ally && this.cap(a.m) >= this.cap(m)))) && !(e.bto && (this.prev(p) !== a.p || this.alive().length < 3)) && this.alive().some(q => q !== p && q !== a.p) && !m.used.has(h.c.n + a.m.u + this.acted); if (e.reduce) return up && a.bleed() > 0 && !(e.yng && !a.m.ally && this.cap(a.m) >= this.cap(m)) && !m.used.has(h.c.n + a.m.u + this.acted); if (e.moleFail) return up && !a.m.ally && this.cap(a.m) < this.cap(m) && a.m.sect !== 'anarch'; if (e.hideHeart) return up && !a.hideHeartUsed; return e.wake && !up && !e.int && !wide && this.reactOK(e, m, a, p) && this.ready(p).length && !m.used.has(h.c.n + '*'); });
      for (const x of [...this.ready(p), ...p.perms]) for (const z of x.e.sc?.redir?.(this, p, x, a) || []) os.push({ k: 'sc', ref: x.u, v: 1, ...z, label: `${x.c.n}: ${z.label}` });
      if (!p.ootUsed && p !== this.cur) for (const h of p.hand) { const r = h.c.modes.find(r => r.e.archon); if (r && a.bleed() >= r.e.archon && this.pays(p, null, h.c) && !os.some(o => o.h === h)) os.push({ k: 'play', h, r, e: r.e, m: null, ref: h.u, label: `${h.c.n}: burn ${this.name(a.m)}` }); }
      if (!os.length) return 'no';
      const o = await this.ask(p, { q: 'bleedReact', a, t: `A bleed for ${a.bleed()} is about to resolve. React?`, opts: [...os, PASS('Accept the bleed')] }); if (o.pass) return 'no';
      if (o.k === 'sc') { const r = await o.run(); await this.refill(p); if (r === 'bounce') { const t = await this.choose(p, 'Redirect the bleed to whom?', this.alive().filter(q => q !== p && q !== a.p), { v: q => (q === this.next(p) ? 5 : q === this.prev(p) ? 0 : 1) }); if (t) { a.tp = t; this.log(`The bleed is now directed at ${t.name}.`, 'big'); return 'bounce'; } } if (r === 'reduce') return 'reduce'; continue; }
      const e = await this.use(p, o); a.rc++; if (o.cx) { o.m.used.add(o.h.c.n + a.m.u + this.acted); continue; } if (e.archon) { p.ootUsed = true; this.burnMin(a.m); a.end = true; return 'no'; }
      o.m.used.add(o.h.c.n + a.m.u + this.acted);
      if (e.hideHeart) { a.hideHeartUsed = 1; if (a.m.blood > 0 && await this.choose(a.p, `${this.name(a.m)}: burn 1 blood or the action fails (Hide the Heart)?`, ['Burn 1 blood'], { v: () => a.bleed() * 2, none: 'Let it fail' })) { if (a.m.ally) a.m.blood--; else this.blood(a.m, -1); } else { a.end = true; this.log('The action fails (Hide the Heart).', 'big'); } return 'no'; }
      if (e.moleFail) { o.m.locked = true; a.end = true; this.log(`${o.h.c.n}: the action fails.`, 'big'); return 'no'; }
      if (e.reduce) { if (e.redBc) this.blood(o.m, -1); if (e.ecs) a.ecs = 1; if (e.redLock) o.m.locked = true; a.adds -= e.nest ? ((a.m.ally || this.cap(a.m) <= 5) ? 3 : 1) : e.reduce > 50 ? a.bleed() : e.reduce; return 'reduce'; }
      if (e.bounce) { const ts = e.bto ? [this.prev(a.p)] : this.alive().filter(q => q !== p && q !== a.p), t = ts.length === 1 ? { p: ts[0] } : await this.ask(p, { q: 'bounceTo', a, t: 'Redirect the bleed to whom?', opts: ts.map(q => ({ k: 'p', p: q, label: q.name })) }); if (e.bounceLock) o.m.locked = true; a.tp = t.p; this.log(`The bleed is now directed at ${t.p.name}.`, 'big'); await this.beat(700); return 'bounce'; }
      a.woke.add(o.m); if (e.fillip) { const l = this.ready(p).filter(x => x !== o.m && !x.ally && x.locked && this.cap(x) < this.cap(o.m)); const t = l.length ? await this.choose(p, 'Fillip: which younger locked vampire acts as unlocked?', l, { v: x => this.icept(x, a) }) : null; if (t) a.woke.add(t); } if (e.faB) a.fa.push(o.m); if (e.relock) a.relock.push(o.m); if (e.one) o.m.used.add(o.h.c.n + '*'); if (e.unl && !e.wake) o.m.locked = false;
    }
    return 'no';
  }
  // ---------- resolução das ações
  async resolve(a) {
    const { p, m, o, h, e, tm } = a, N = this.name(m), k = a.k, Z = o.act; if (h) { let [b, q] = this.cost(h.c, m, e); if (b > 0 && norm(m.c.clan || '') === 'ravnos' && h.c.ty.includes('Action')) { const x = p.perms.find(y => y.e.carnival && y.n > 0); if (x) { const use = Math.min(x.n, b); x.n -= use; b -= use; this.log(`${x.c.n}: ${use} counter(s) pay the blood cost.`); if (!x.n) this.drop(x); } } if (k !== 'polit' && !this.pays(p, m, h.c, 0, e)) { a.res = 'no'; return; } if (k === 'equip') [b, q] = await this.hackPay(p, m, h.c, b, q); this.paid(m, h.c); this.blood(m, -b); this.pool(p, -q); } if (tm?.e?.tax && tm.ctrl !== p) this.pool(p, -tm.e.tax); if (Z?.bc) this.blood(m, -Z.bc); if (Z?.pc) this.pool(p, -Z.pc); if (o.ec) { if (m.blood < o.ec) { a.res = 'no'; return; } this.blood(m, -o.ec); }
    if (k === 'sc') { await Z.run(this, a, tm); await this.check(); }
    if (k === 'stealPool') { const n = Math.min(a.n, tm.pool); this.pool(tm, -n); this.pool(p, n); this.log(`${p.name} steals ${n} pool from ${tm.name}.`, 'bad'); }
    if (k === 'hunt' && m.att.some(x => x.e.pulled)) { this.torpor(m); this.log(`${this.name(m)} must hunt but cannot (Pulled Fangs) and goes to torpor.`, 'bad'); } else if (k === 'hunt') { const fest = m.sect === 'sabbat' && this.ps.some(q => q.perms.some(x => x.e.festivo)); const n = fest ? this.cap(m) - m.blood : Math.max(0, 1 + this.st(m, 'hunt') + (a.guruhi ? 1 : 0) - (a.foul ? 1 : 0)); this.blood(m, n); }
    if (k === 'bleed') {
      let n = a.bleed(); const sp = m.att.find(x => x.e.spy && x.tp === a.tp); if (sp && n > 0 && !a.spy) { n += 2; this.drop(sp); } if (a.spy) n = 0; if (e.maxBl) n = Math.min(n, e.maxBl); if (n > 2 && a.tp.perms.some(x => x.e.maxBleed)) { n = 2; this.log('Protected Resources limits the bleed to 2.'); }
      if (n > 0) {
        { let rest = n; const bx = a.tp.perms.find(x => x.e.boon && x.boonTarget && !x.boonTarget.out && x.boonTarget !== a.tp);
          if (bx && await this.choose(a.tp, `Burn Major Boon to have ${bx.boonTarget.name} burn ${n} pool instead?`, ['Burn Major Boon'], { v: () => (bx.boonTarget === this.next(a.tp) ? 5 : 2), none: 'Pay it myself' })) { this.drop(bx); this.pool(bx.boonTarget, -n); rest = 0; }
          else if (a.boon && !a.boon.q.out) { const mx = Math.min(n, Math.max(0, a.boon.q.pool - 1)); const amt = mx ? await this.choose(a.boon.q, `Major Boon: burn how much pool for ${a.tp.name} (bleed ${n})?`, Array.from({ length: mx + 1 }, (_, i) => i), { v: i => -Math.abs(i - Math.min(n, Math.max(0, a.boon.q.pool - 5))), label: String }) : 0; if (amt) { this.pool(a.boon.q, -amt); rest -= amt; } else this.drop(a.boon.x); }
          if (rest) this.pool(a.tp, -rest); }
        p.stats.bleed += n; a.bledN = n;
        if (e.enthrall && m.blood > 0 && p.crypt.length && await this.choose(p, 'Enthrall: burn 1 blood to draw from your crypt?', ['Draw'], { v: () => (p.unc.length < 2 ? 2.5 : .5), none: 'No' })) { this.blood(m, -1); this.crypt1(p); } const edgeWas = this.edge; this.edge = a.noEdge ? null : p; if (!a.noEdge && edgeWas !== p) for (const x of [...this.scs('edgeGain')]) await x.e.sc.edgeGain(this, x, p); this.log(`${a.tp.name} burns ${n} pool.${a.noEdge ? '' : ` ${p.name} has the Edge.`}`, 'bad'); this.ui?.onHit?.(a.tp, n, 'bleed');
        if (e.bleedDisc) for (let i = 0; i < e.bleedDisc && a.tp.hand.length; i++) this.toAsh(a.tp, await this.pickDisc(a.tp, 'Discard a card'), true);
        if (e.onBlood) this.blood(m, e.onBlood); if (e.onLockT) { const x = await this.choose(a.tp, 'Propaganda: lock which of your minions?', this.ready(a.tp).filter(x => !x.locked), { v: x => -this.cap(x) || -1 }); if (x) x.locked = true; }
        if (e.onPool) this.pool(p, e.onPool); await this.check(); await this.refill(a.tp); if (e.onUnl) m.locked = false; if (e.onDraw) { for (let i = 0; i < e.onDraw; i++) this.draw1(p); await this.refill(p); }
        if (e.onLock) { const x = await this.choose(p, 'Lock which minion?', this.ready(a.tp).filter(x => !x.locked), { v: x => this.st(x, 'int') + this.cap(x) * .1 || 1, none: 'None' }); if (x) x.locked = true; } if (e.onUnc) { const u = await this.choose(p, 'Who gets 1 blood?', p.unc.filter(u => u.blood < u.c.cap), { v: u => u.blood }); if (u) u.blood++; }
        if (e.onCor) { const x = await this.choose(p, 'Put a corruption counter on whom?', this.ready(a.tp), { v: x => -this.cap(x) * .1 + 1 }); if (x) x.cor.set(p, (x.cor.get(p) || 0) + 1); }
        if (a.serRev && m.locked && this.ok(m)) { const l = this.ready(a.tp).filter(x => (x.cor.get(p) || 0) >= 2); const x = l.length ? await this.choose(p, 'Revelation of the Serpent: burn 2 corruption counters to unlock?', l, { v: x => 2.5, none: 'No' }) : null; if (x) { const n = x.cor.get(p) - 2; if (n) x.cor.set(p, n); else x.cor.delete(p); m.locked = false; this.log(`${N} unlocks (Revelation of the Serpent).`); } }
        if (e.feast) { const l = [...this.ready(p).filter(x => !x.ally && x !== m && this.cap(x) < this.cap(m) && x.blood < this.cap(x)), ...p.unc.filter(u => u.c.cap < this.cap(m) && u.blood < u.c.cap)]; const t = l.length ? await this.choose(p, "Feast of the Soul's Secrets: add 2 blood to whom?", l, { v: x => (x.c.k && x.blood === undefined ? 2 : 1) + (x.blood || 0), none: 'Nobody' }) : null; if (t) { if (t.att) this.blood(t, 2); else t.blood = Math.min(t.c.cap, t.blood + 2); } }
        for (const x of [...this.scs('bled')]) await x.e.sc.bled(this, x, a, n);
      } else { a.res = 'no'; if (a.ecs && this.ok(m)) { if (m.ally) { if (--m.blood <= 0) this.burnMin(m); } else this.blood(m, -1); this.log(`Ecstasy: ${N} burns 1.`); } }
    }
    if (k === 'leave') { if (!h) this.blood(m, -2); m.torpor = false; if (e.act?.gain) this.blood(m, e.act.gain); }
    if (k === 'anarch') { this.blood(m, -o.c); m.sect = 'anarch'; this.anarchIn(m); }
    if (k === 'rescue') { if (!tm.torpor || tm.gone) { a.res = 'no'; return; } const R = this.rescN(m, tm), f = Math.max(0, Math.min(R, Math.max(R - tm.blood, Math.min(R, m.blood - 1)))); this.blood(m, -f); this.blood(tm, -(R - f)); tm.torpor = false; }
    if (k === 'diab' && tm.torpor && !tm.gone) await this.diablerie(m, tm);
    if (k === 'unc') tm.blood += a.n; if (k === 'gain') this.blood(m, a.n); if (k === 'pool') this.pool(p, a.n); if (k === 'drain') { this.pool(a.tp, -a.n); await this.check(); }
    if (k === 'self') { const x = this.attach(m, h, e, p); a.kept = true; await e.sc?.enter?.(this, p, x); } if (k === 'play') { const x = this.addPerm(p, h, e); a.kept = true; await e.sc?.enter?.(this, p, x); } if (e.unlA) m.locked = false;
    if (k === 'equip') { this.gearUp(m, h, e, p); a.kept = true; if (a.guruhi) m.locked = false; } if (k === 'employ') { const x = this.attach(m, h, e, p); if (x.life) x.life += this.startL(p, h.c, m); a.kept = true; await e.sc?.enter?.(this, p, x); }
    if (k === 'search') { p.lib = shuffle(p.lib.filter(x => x !== tm)); let [b, q] = this.cost(tm.c); if (this.pays(p, m, tm.c)) { [b, q] = await this.hackPay(p, m, tm.c, b, q); this.blood(m, -b); this.pool(p, -q); this.gearUp(m, tm, tm.c.modes[0].e, p); } else p.lib.push(tm); }
    if (k === 'recruit') { const x = this.mkMin(h, p, e, (e.life || 1) + this.startL(p, h.c, m), true); x.fresh = !e.haste; m.recN = m.recT === this.turnNo ? (m.recN || 0) + 1 : 1; m.recT = this.turnNo; if (!this.contest(p, x, 'ready')) { p.ready.push(x); if (x.sect === 'anarch') this.anarchIn(x); } a.kept = true; await e.sc?.recruited?.(this, p, x, m); }
    if (k === 'move' && o.x.m) { o.x.m.att = o.x.m.att.filter(y => y !== o.x); o.x.m = m; m.att.push(o.x); }
    if (k === 'burn' || k === 'burnPerm') { const x = tm || o.x, c = x.p, dmg = x.e.burnAct?.dmgAct; this.log(`${x.c.n} is burned.`, 'bad'); this.drop(x); if (e.act?.pool) this.pool(c, -e.act.pool); if (dmg && !m.ally) await this.damage(m, dmg, false, null, true); }
    if (k === 'steal' || k === 'stealPerm') { const x = tm || o.x; if (x.m) { x.m.att = x.m.att.filter(y => y !== x); x.m = m; m.att.push(x); } else { x.p.perms = x.p.perms.filter(y => y !== x); x.p = p; p.perms.push(x); await x.e.sc?.enter?.(this, p, x); } }
    if (k === 'peek') for (let i = 0; i < a.n && a.tp.hand.length; i++) { const d = await this.ask(p, { q: 'peek', t: `Hand of ${a.tp.name}: choose the discard`, opts: a.tp.hand.map(h => ({ k: 'disc', h, label: h.c.n, card: h.c })) }); this.toAsh(a.tp, d.h, true); await this.refill(a.tp); }
    if (k === 'fight') { if (!this.ok(tm)) { a.res = 'no'; return; } if (e.act?.lock) tm.locked = true; if (await this.obey(a, tm, false)) return; if (e.oMan) m.oM = 1; if (e.oPress) m.oPr = 1; if (e.strC) m.strC = e.strC; if (e.noCE) m.noCE = 1; await (e.act?.rev ? this.combat(tm, m, a) : this.combat(m, tm, a)); }
    if (k === 'polit') await this.referendum(p, m, e, h, a);
  }
  startL(p, c, m) { let n = 0; for (const x of [...p.perms, ...this.ready(p)]) for (const z of x.e.startL || []) if (z.f(c, this, m, x)) n += z.n; return n; }
  gearUp(m, h, e, p) { const x = { u: h.u, h, c: h.c, e, p, m, n: e.start || 0, locked: false }; m.att.push(x); e.sc?.enter?.(this, p, x); if (e.uniq) for (const q of this.alive()) for (const y of q.ready) for (const z of y.att) if (z !== x && z.c.id === h.c.id) { this.log(`${h.c.n} is contested; the older copy is yielded.`, 'warn'); this.drop(z); } }
  async diablerie(m, v) {
    this.log(`${this.name(m)} diablerizes ${this.name(v)}!`, 'big'); this.blood(m, v.blood); m.diabT = this.turnNo; const older = this.cap(v) > this.cap(m), p = m.ctrl;
    for (const x of v.att.filter(x => x.c.ty.includes('Equipment'))) { v.att = v.att.filter(y => y !== x); x.m = m; m.att.push(x); } for (const x of v.att.filter(x => x.e.regent && m.sect === 'sabbat')) { v.att = v.att.filter(y => y !== x); x.m = m; m.att.push(x); m.title = 'regent'; m.city = ''; this.titleClash(m); this.log(`${this.name(m)} becomes regent.`, 'big'); }
    v.blood = 0; this.burnMin(v);
    if (older) { const l = [...p.lib, ...p.hand, ...p.ash].filter((h, i, a) => h.c.modes?.[0]?.e.disc && this.lv(m, h.c.modes[0].e.disc) < 2 && a.findIndex(y => y.c.id === h.c.id) === i); if (l.length) { const o = await this.ask(p, { q: 'disc', t: 'The victim was older: take a Discipline?', opts: [...l.map(h => ({ k: 'h', h, label: h.c.n })), PASS('No')] }); if (!o.pass) { for (const z of ['lib', 'hand', 'ash']) p[z] = p[z].filter(x => x !== o.h); shuffle(p.lib); this.attach(m, o.h, o.h.c.modes[0].e, p); } } }
    await this.beat(900); if (m.gone) return; for (const x of [...this.scs('diabd')]) await x.e.sc.diabd(this, x, m, v, older); if (m.gone) return; if ((typeof m.e.noBH === 'function' ? m.e.noBH(this, m) : m.e.noBH) || v.e.noBHv || m.att.some(x => x.e.archon)) { this.log('No blood hunt can be called.'); return; } await this.referendum(p, m, { pol: { t: 'hunt', m } }, null, null);
  }
  // ---------- política
  async terms(p, m, e) {
    const d = new Map(this.ps.map(q => [q, 0])), s = e.pol, al = this.alive(); let note = '', fx = null, run = null;
    if (s.t === 'sc') { let r = null; try { r = await s.terms(this, p, m, d, al, e); } catch (err) { if (!(err instanceof GameOver) && !(err instanceof TurnOver)) r = null; else throw err; } note = r?.note || ''; fx = r?.fx || null; run = r?.run || null; return { d, note, fx, run, tally: r?.tally }; }
    if (s.t === 'burnX') return { d, note: s.x.c.n, fx: { own: p, bad: s.x.p === p ? p : s.x.p, run: () => { if (s.x.p.perms.includes(s.x) || s.x.m) this.drop(s.x); } } };
    if (s.t === 'alloc') {
      let ex = null; if (s.fist) { const o = await this.ask(p, { q: 'gainTo', t: 'Who gains 1 pool?', opts: al.map(q => ({ k: 'p', p: q, label: q.name })) }); ex = o.p; d.set(ex, 1); }
      const used = new Set(), pool = al.filter(q => q !== ex && !(s.oth && q === p)); let min = Math.min(s.min, pool.length);
      for (let i = 0; i < s.n; i++) { const left = s.n - i, cand = left <= min - used.size ? pool.filter(q => !used.has(q)) : pool; const o = cand.length === 1 ? { p: cand[0] } : await this.ask(p, { q: 'point', d, t: `Allocate the points (${i + 1} of ${s.n})`, opts: cand.map(q => ({ k: 'p', p: q, label: `${q.name} (${-Math.min(0, d.get(q))})` })) }); used.add(o.p); d.set(o.p, d.get(o.p) - 1); }
    }
    if (s.t === 'all') al.forEach(q => d.set(q, s.n));
    if (s.t === 'per') al.forEach(q => d.set(q, s.s * s.n * (s.of === 'ally' ? this.ready(q).filter(x => x.ally) : s.of === 'location' ? q.perms.filter(x => x.e.isLoc) : /titled/.test(s.of) ? this.ready(q).filter(x => this.title(x)) : /ready/.test(s.of) ? this.ready(q).filter(x => !x.ally) : /vampire/.test(s.of) ? q.ready.filter(x => !x.ally) : q.ready).length));
    if (s.t === 'boon') { const cl = [...new Set(al.flatMap(q => q.ready.filter(x => !x.ally).map(x => x.c.clan)))], cnt = (q, c) => q.ready.filter(x => x.c.clan === c).length; const o = await this.ask(p, { q: 'boon', t: 'Choose a clan', opts: cl.map(c => ({ k: 'c', c, v: cnt(p, c) - .5 * al.filter(q => q !== p).reduce((s, q) => s + cnt(q, c), 0), label: `${c} (you: ${cnt(p, c)})` })) }); al.forEach(q => d.set(q, cnt(q, o.c))); note = o.c; }
    if (s.t === 'parity') { const r = al.filter(q => q !== p && q.pool > p.pool), o = await this.ask(p, { q: 'rich', t: 'Who burns 3 pool?', opts: r.map(q => ({ k: 'p', p: q, label: `${q.name} (${q.pool})` })) }); const f = o.p; d.set(f, -3); for (let i = 0; i < 3; i++) { const t = await this.ask(p, { q: 'gainTo', t: `Who gets point ${i + 1} of 3?`, opts: al.filter(q => q !== f).map(q => ({ k: 'p', p: q, label: q.name })) }); d.set(t.p, d.get(t.p) + 1); } }
    if (s.t === 'title') { const c0 = al.flatMap(q => this.ready(q)).filter(x => this.isClan(x, s.clan)), o = await this.ask(p, { q: 'titleTo', t: 'Who gets the title?', opts: c0.map(x => ({ k: 'm', m: x, ref: x.u, label: x.c.n })) }); note = this.name(o.m); fx = { own: o.m.ctrl, run: h => { o.m.title = s.title; o.m.city = s.key.replace(/^prince of /, ''); if (h) { this.attach(o.m, h, {}, p); } this.titleClash(o.m); return true; } }; }
    if (s.t === 'perm') fx = { own: p, run: h => { this.addPerm(p, h, e); return true; } };
    if (s.t === 'exp' || s.t === 'banish') {
      const c = al.filter(q => q !== p).flatMap(q => this.ready(q)).filter(x => s.t === 'exp' || (!x.ally && this.cap(x) < this.cap(m))), pick = [];
      for (let i = 0; i < (s.t === 'exp' ? 2 : 1); i++) { const l = c.filter(x => !pick.includes(x)); if (!l.length) break; const o = await this.ask(p, { q: 'victim', t: 'Choose the target of the referendum', opts: l.map(x => ({ k: 'm', m: x, ref: x.u, label: x.c.n })) }); pick.push(o.m); }
      note = pick.map(x => this.name(x)).join(' and '); fx = { bad: pick[0]?.ctrl, run: () => { for (const x of pick) if (s.t === 'exp') x.expT = this.turnNo; else if (!x.gone) { x.e.sc?.leave?.(this, x); x.gone = true; x.ctrl.ready = x.ctrl.ready.filter(y => y !== x); x.own.unc.push({ u: x.u, c: x.c, blood: x.blood, att: x.att }); this.log(`${this.name(x)} returns to the uncontrolled region.`, 'bad'); } } };
    }
    if (s.t === 'hunt') { note = this.name(s.m); fx = { bad: s.m.ctrl, run: () => this.burnMin(s.m) }; }
    return { d, note, fx };
  }
  // Cartas jogadas antes dos votos ('pre') ou com os votos na mesa ('post')
  async refWin(V, w, a) {
    for (const q of this.order(V.p)) for (let i = 0; i < 4 && !V.cancel; i++) {
      const os = this.plays(q, q === V.p ? 'AM' : 'R', q === V.p ? [V.m] : this.ready(q).filter(x => !x.locked || a?.woke.has(x)), (e, x, h) => e.rf?.w === w && !(e.rf.f && !e.rf.f(this, V, q, x)) && !x.used.has(h.c.n + 'v' + this.acted)).map(o => ({ ...o, v: (typeof o.e.rf.v === 'function' ? o.e.rf.v(this, V, q, o.m) : o.e.rf.v) - Bot.cost(this, o) }));
      if (w === 'post') for (const x of [...this.ready(q), ...q.perms]) for (const z of x.e.sc?.vpost?.(this, V, q, x, a) || []) os.push({ k: 'sc', ref: x.u, v: 1, ...z, label: `${x.c.n}: ${z.label}` });
      if (!os.length) break; const o = await this.ask(q, { q: 'sc', V, t: w === 'pre' ? `${V.title}: play something before the votes?` : `${V.title}: ${V.f} for, ${V.c} against. Play something?`, opts: [...os, PASS()] }); if (o.pass) break; if (o.k === 'sc') { await o.run(); await this.refill(q); continue; }
      o.m.used.add(o.h.c.n + 'v' + this.acted); const r = o.e.rf; await this.use(q, o); if (!o.cx) await r.run(this, V, q, o.m, o.h);
    }
  }
  abstain(V, x) { const n = V.cast.get(x) || 0; if (n > 0) V.f -= n; else V.c += n; V.cast.delete(x); V.abst.add(x); this.log(`${this.name(x)} abstains.`); }
  async referendum(p, m, e, h, a) {
    if (!e.pol) { this.log('The referendum cannot be called.', 'bad'); if (a) a.res = 'no'; return; }
    const hunt = e.pol.t === 'hunt'; if (!hunt && a) for (const q of this.alive()) { const x = q.perms.find(y => y.e.yawp && !y.locked); if (!x) continue; const cand = this.ready(q).filter(z => !z.ally && !z.locked && z.sect === 'sabbat'); if (!cand.length) continue; const o = await this.ask(q, { q: 'sc', t: `${m ? this.name(m) : p.name} calls a referendum. Lock Yawp Court and a Sabbat vampire to enter combat with them?`, opts: [...cand.map(z => ({ k: 'sc', it: z, ref: z.u, label: `Yawp Court: ${this.name(z)} enters combat`, v: 2 })), PASS('No')] }); if (!o.pass) { x.locked = true; o.it.locked = true; await this.combat(o.it, m, null); if (this.ok(m)) await this.damage(o.it, 2, false, null, true); if (m.torpor || m.gone) { a.res = 'no'; return; } } } const t = await this.terms(p, m, e), autoRef = !hunt && (this.autoRef ? (this.autoRef = 0, 1) : p.diaTurn === this.turnNo && m.sect === 'sabbat' && !p.diaUsed ? (p.diaUsed = 1, 1) : 0), V = this.ref = { p, m, t, f: 0, c: 0, hunt, abst: new Set(), ban: null, no: [], noP: new Set(), title: hunt ? `Blood hunt on ${t.note}` : h ? h.c.n : (a?.title || t.note || '').replace(/^Referendum: /, '') }; if (e.g1 && h) this.onceG.add(h.c.n);
    this.log(hunt ? `Referendum: blood hunt against ${t.note}?` : `Referendum: ${V.title}${t.note && h ? ` (${t.note})` : ''}. ${[...t.d].filter(([q, n]) => n && !q.out).map(([q, n]) => `${q.name} ${n > 0 ? '+' : ''}${n}`).join(', ')}`, 'act');
    if (!hunt) for (const q of this.alive()) if (q !== p) {
      const ds = this.plays(q, 'R', this.ready(q).filter(x => !x.locked || a?.woke.has(x)), e2 => e2.delay); if (!ds.length) continue;
      const o = await this.ask(q, { q: 'delay', V, t: `Cancel the referendum of ${V.title}?`, opts: [...ds, PASS('Let them vote')] }); if (o.pass) continue;
      await this.use(q, o); if (o.cx) continue; m.locked = false; if (h) { p.hand.push(h); p.polBan.add(h.c.n); } if (a) { a.kept = true; a.res = 'no'; } this.ref = null; this.log('The referendum is canceled.', 'bad'); this.canceled(m, q); await this.refill(p); return;
    }
    const pills = []; if (!hunt) for (const q of this.alive()) if (q !== p) { const os = this.plays(q, 'R', this.ready(q).filter(x => !x.locked || a?.woke.has(x)), e2 => e2.pill); if (!os.length) continue; const o = await this.ask(q, { q: 'delay', V, t: `Make ${p.name} lose the same as you in this referendum?`, opts: [...os, PASS('No')] }); if (o.pass) continue; await this.use(q, o); if (!o.cx) pills.push([q, q.pool]); }
    if (!hunt && h) V.f += 1; if (autoRef) { V.f += 99; this.log('The referendum passes automatically (Charming Lobby).', 'big'); } if (e.charmVotes) V.f += e.charmVotes; if (hunt && m.e.bhV) V.c += m.e.bhV; const cardUsed = new Set(hunt || !h ? [] : [p]); if (e.banSect) V.ban = x => x.sect !== e.banSect; Object.assign(V, { cast: new Map(), yes: new Set(), tally: t.tally ? [...t.tally] : [], rt: e.rt, trumped: t.fx?.votes || null }); await this.beat(800); if (!hunt) await this.refWin(V, 'pre', a); for (const x of [...this.scs('poll')]) await x.e.sc.poll(this, x, V); const vtax = !hunt && m.e.vtax || 0, vt = x => Math.max(0, this.votes(x) + this.st(x, 'votes') + (x.tv || 0) - (e.freeRant && this.title(x) ? 1 : 0) - (V.conclave && x.sect !== 'camarilla' ? 1 : 0) - (V.tyranny && !/path of power/i.test(x.c.x) && !x.att.some(y => /path of power/i.test(y.c.n)) ? 1 : 0));
    for (const q of this.order(p)) {
      const vs = s => this.ready(q).filter(x => x.expT !== this.turnNo && !V.abst.has(x) && !V.ban?.(x) && !(s < 0 && (x.e.noAgn?.(this, V, x) || (vtax && x.blood < vtax)))), vmul = () => (this.ready(q).some(x => x.e.vmul) ? 2 : 1);
      const mine = s => { this.vside = s; const r = vs(s).reduce((s, x) => s + vt(x), 0) * vmul(); this.vside = 0; return r; }, mineC = s => mine(s) + (e.clanVote ? this.ready(q).filter(x => this.isClan(x, e.clanVote[0])).length * e.clanVote[1] : 0);
      let cast = false, side = 0; const add = (n, s) => { if (s > 0) { V.f += n; V.yes.add(q); } else V.c += n; if (s > 0 || s < 0) q.stats.votes += n; };
      for (let g = 0; g < 12; g++) {
        const os = []; if (!cast) for (const s of [1, -1]) { const n = mineC(s); if (n) os.push({ k: 'for', s, n, label: `${n} ${s > 0 ? 'for' : 'against'}` }); }
        for (const x of vs(1)) for (const y of x.e.pay || []) if (y.k === 'votes' && this.payOK(q, x, y)) for (const s of side ? [side] : [1, -1]) if (!(s < 0 && x.e.noAgn?.(this, V, x))) os.push({ k: 'vpay', pay: y, by: x, s, n: y.n * vmul(), ref: x.u, label: `${this.payLb(x, y)} ${s > 0 ? 'for' : 'against'}` });
        const xv = k => this.ready(q).reduce((s, x) => s + (x.e[k] || 0), 1); if (this.edge === q) { const n = xv('edgeV') + (e.freeRant ? 1 : 0); os.push({ k: 'edge', s: 1, n, label: `Burn the Edge: ${n} for` }, { k: 'edge', s: -1, n, label: `Burn the Edge: ${n} against` }); }
        if (!cardUsed.has(q)) { const pc = q.hand.find(x => x.c.ty.includes('Political Action')); if (pc) for (const s of [1, -1]) os.push({ k: 'burn', s, n: xv('cardV'), h: pc, ref: pc.u, label: `Burn ${pc.c.n}: ${xv('cardV')} ${s > 0 ? 'for' : 'against'}` }); }
        if (!hunt) { const k = q === p ? 'AM' : 'R'; for (const c of this.plays(q, k, q === p ? [m] : this.ready(q).filter(x => !x.locked || a?.woke.has(x)), (e2, x, h2) => e2.votes && (e2.poll || !e2.onlyBleed) && !e2.after && !x.used.has(h2.c.n + 'v' + this.acted))) for (const s of side ? [side] : [1, -1]) os.push({ ...c, s, n: c.e.votes, label: `${c.label} ${s > 0 ? 'for' : 'against'}` }); }
        if (V.trumped && q === V.trumped.q && !V.trumpedUsed) for (const s of side ? [side] : [1, -1]) os.push({ k: 'trumped', s, n: V.trumped.n, label: `Trumped-Up Charges: ${V.trumped.n} ${s > 0 ? 'for' : 'against'}` });
        if (V.mob) for (const x of vs(1)) if (!x.ally && this.cap(x) > 4 && x.blood > 0) for (const s of side ? [side] : [1, -1]) os.push({ k: 'mob', s, n: this.cap(x) > 7 ? 2 : 1, by: x, ref: x.u, label: `${this.name(x)} burns 1 blood: ${this.cap(x) > 7 ? 2 : 1} ${s > 0 ? 'for' : 'against'} (Mob Rule)` });
        if (V.rant) for (const x of vs(1)) if (!x.ally && x.sect === 'anarch' && x.blood > 0 && !V.rantUsed?.has(x)) for (const s of side ? [side] : [1, -1]) os.push({ k: 'rant', s, n: 1, by: x, ref: x.u, label: `${this.name(x)} burns 1 blood: 1 ${s > 0 ? 'for' : 'against'} (Rant!)` });
        if (this.ps.some(z => z.perms.some(x => x.e.vox)) && !(V.voxUsed = V.voxUsed || new Set()).has(q)) for (const s of side ? [side] : [1, -1]) os.push({ k: 'vox1', s, n: 1, label: `Vox Senis: 1 ${s > 0 ? 'for' : 'against'}` });
        if (!q.ootUsed && q !== this.cur) { const vh = q.hand.find(x => x.c.modes.some(r => r.e.vox)); if (vh) for (const s of side ? [side] : [1, -1]) os.push({ k: 'vox', s, n: 3, h: vh, ref: vh.u, label: `${vh.c.n} (out-of-turn master): 3 ${s > 0 ? 'for' : 'against'}` }); }
        for (const x of [...q.perms, ...vs(1)]) if (!x.locked || x.e.loc?.some(l => l.free)) for (const l of x.e.loc || []) if (l.k === 'votes') { if ((l.pc && q.pool <= l.pc + 1) || (l.f && !l.f(this, q, x))) continue; const n = l.all ? x.n : l.each ? this.ready(q).filter(y => this.isClan(y, l.each)).length * l.n : l.n; if (n) for (const s of side ? [side] : [1, -1]) os.push({ k: 'loc', x, s, n, ref: x.u, label: `${x.c.n}: ${n} ${s > 0 ? 'for' : 'against'}` }); }
        if (!os.length) break;
        const o = await this.ask(q, { q: 'vote', V, side, t: `${V.title}: ${V.f} for, ${V.c} against`, opts: [...os, PASS('End voting')] }); if (o.pass) break; side = side || o.s; if (o.s < 0) V.noP.add(q);
        if (o.k === 'for') { cast = true; this.vside = o.s; for (const x of vs(o.s)) { const n = vt(x) * vmul() + (e.clanVote && this.isClan(x, e.clanVote[0]) ? e.clanVote[1] : 0); if (n) V.cast.set(x, n * o.s); } this.vside = 0; if (o.s < 0) for (const x of vs(-1)) if (vt(x)) { V.no.push(x); if (vtax) this.blood(x, -vtax); } } if (o.k === 'vpay') { const k = o.n; await this.spend(o.by, o); o.n = k; } if (o.k === 'edge') { this.edge = null; V.edge = 1; for (const x of [...this.scs('edgeVote')]) x.e.sc.edgeVote(this, x, q); } if (o.k === 'burn') { this.toAsh(q, o.h); cardUsed.add(q); await this.refill(q); } if (o.k === 'trumped') V.trumpedUsed = 1; if (o.k === 'mob') this.blood(o.by, -1); if (o.k === 'rant') { this.blood(o.by, -1); (V.rantUsed = V.rantUsed || new Set()).add(o.by); } if (o.k === 'vox1') V.voxUsed.add(q); if (o.k === 'vox') { q.ootUsed = true; this.toAsh(q, o.h, true); await this.refill(q); } if (o.k === 'loc') { const l = o.x.e.loc.find(l => l.k === 'votes'); if (!l.free) o.x.locked = true; if (l.pc) this.pool(q, -l.pc); if (l.all && !l.keep) o.x.n = 0; if (l.burn) this.drop(o.x); } if (o.k === 'play') { o.m.used.add(o.h.c.n + 'v' + this.acted); await this.use(q, o); if (o.cx) continue; }
        add(o.n, o.s); this.log(`${q.name}: ${o.n} ${o.s > 0 ? 'for' : 'against'}.`); await this.beat(350);
      }
      if (V.disarm) for (const x of vs(1).concat(vs(-1))) if (V.cast.get(x) && !(V.disarm === 2 && q === V.disarmQ)) x.locked = true;
    }
    if (!hunt) await this.refWin(V, 'post', a);
    if (V.cancel) { this.ref = null; if (h) { p.hand.push(h); if (a) a.kept = true; } if (a) a.res = 'no'; this.log('The referendum is canceled.', 'bad'); await this.refill(p); return; }
    const pass = V.f > V.c && !V.fail; this.log(`${pass ? 'The referendum passes' : 'The referendum fails'}: ${V.f} a ${V.c}.`, pass ? 'good' : 'bad');
    if (!pass && !hunt && m) for (const q of this.alive()) if (q !== p) { const os = this.plays(q, 'R', this.ready(q).filter(x => !x.locked), e2 => e2.backlash); if (!os.length) continue; const o2 = await this.ask(q, { q: 'sc', t: `The referendum failed. Play Political Backlash (${p.name} burns 2 pool)?`, opts: [...os.map(x => ({ ...x, v: p === this.next(q) ? 3 : 1 })), PASS('No')] }); if (!o2.pass) { await this.use(q, o2); if (!o2.cx) { this.pool(p, -2); this.log(`${p.name} burns 2 pool (Political Backlash).`, 'bad'); break; } } } this.ref = null;
    if (a) { a.passed = pass; a.margin = V.f - V.c; }
    for (const x of pills) x[1] = x[0].pool; if (pass) { if (t.run) await t.run(h); else for (const [q, n] of t.d) if (!q.out) this.pool(q, n); if (t.fx && (await t.fx.run(h)) === true && a) a.kept = true; } for (const f of V.tally) await f(pass); if (pass) for (const [q, n] of pills) if (q.pool < n) { this.pool(p, q.pool - n); this.log(`Poison Pill: ${p.name} burns ${n - q.pool} pool.`, 'bad'); } if (!hunt) for (const x of [...this.scs('refd')]) await x.e.sc.refd(this, x, { p, m, pass, no: V.no, noP: V.noP, V }); if (!hunt) for (const q of this.alive()) for (const x of q.ready) if (x.torpor && x.e.sc?.refdT) await x.e.sc.refdT(this, x, { p, m, pass, V }); await this.beat(900); await this.check();
  }
  // ---------- combate
  async combat(A, B, a) { for (const m of [A, B]) for (const x of [...m.att]) if (x.e.blithe) { if (x.e.blithe === 2 && m.blood > 0 && await this.choose(m.ctrl, `${this.name(m)} enters combat. Burn 1 blood to keep Blithe Acceptance?`, ['Burn 1 blood'], { v: () => 1.5, none: 'Burn Blithe Acceptance' })) this.blood(m, -1); else this.drop(x); }
    if (!this.ok(A) || !this.ok(B)) return; if (A.ctrl.wd || B.ctrl.wd) return;
    const mk = (m, o) => ({ m, p: m.ctrl, opp: null, once: new Set(), env: 0, oM: m.oM ? 1 : 0, oP: m.oPr ? 1 : 0, pv: m.oPrev || 0, cu: new Set(), noEq: m.noEq, noSC: m.noS ? 1 : 0, ce1: m.ceR || (m.ntCe === this.acted ? 1 : 0), pvc: m.e.pround || 0, str: m.strC || 0, agg: m.aggAct ? 1 : 0, xs: [], dealt: 0 }), S = [mk(A), mk(B)]; S[0].opp = S[1]; S[1].opp = S[0]; if (A.noCE) S[1].noCE = 1; for (const s of S) { s.noPr = s.m.e.noPrs || s.opp.m.e.foeNoPr || 0; s.noMan = s.m.e.noManTo || 0; if (s.opp.m.e.foeNoMan?.(this, s.m)) s.noMan = s.opp.m.e.foeNoMan.to; s.pvN = 0; for (const x of this.srcs(s.m)) if (x.e.pcombN) s.pvN += x.e.pcombN; } for (const s of S) if (s.opp.m.e.foeOp && !s.m.ally && this.cap(s.m) > this.cap(s.opp.m)) s[s.opp.m.e.foeOp === 'press' ? 'oP' : 'oM']++; for (const s of S) for (const x of s.opp.m.att) if (x.e.markStr) { s.str += x.e.markStr; s.oPc = (s.oPc || 0) + 1; } for (const s of S) { s.m.oM = s.m.oPr = s.m.noEq = s.m.ceR = s.m.noCE = s.m.noS = 0; s.m.oPrev = 0; for (const x of this.cs(s)) if (x.e.pcomb) s.pv += x.e.pcomb; }
    const C = this.cb = { S, r: 0, range: 'close', on: true, a, noS: 0, allA: A.allA, fin: [], id: ++this.uid }; if (B.ensnare) { S[0].cTax = (S[0].cTax || 0) + 1; B.ensnare = 0; } this.log(`Combat: ${this.name(A)} against ${this.name(B)}.`, 'act'); for (const s of S) { const i = s.m.e.cbIn; if (i?.b) this.blood(s.m, i.b); if (i?.d && s.p.hand.length) { this.toAsh(s.p, s.p.hand[rnd() * s.p.hand.length | 0], true); await this.refill(s.p); } } await this.beat(800);
    const live = () => C.on && S.every(s => this.ok(s.m)); let keep = false;
    const win = async (s, q, t, test, extra = []) => {
      const o = await this.ask(s.p, { q, C, s, t, opts: [...this.plays(s.p, 'C', [s.m], (e, m, h) => !e.cx && !(e.one && s.cu.has(h.c.n)) && !(e.range && e.range !== C.range && q !== 'pre' && q !== 'man') && !(e.r2 && C.r < 2) && !(e.r1 && C.r > 1) && (e.cS ? e.cS.w === q && (!e.cS.f || e.cS.f(this, C, s)) : test(e, h))), ...extra, PASS()] }); if (o.pass) return null;
      if (o.k === 'play') { s.cu.add(o.h.c.n); await this.use(s.p, o); if (!o.cx && o.e.cS) await o.e.cS.run(this, C, s, o.h); if (!o.cx && o.e.ttMan) s.ttMan = 1; } if (o.k === 'sc') await o.run(); return o;
    };
    const exs = (s, k) => { const r = []; for (const x of this.scs(k)) if ((x.ctrl || x.m?.ctrl || x.p) === s.p) for (const z of x.e.sc[k](this, C, s, x) || []) r.push({ k: 'sc', ref: x.u, v: 1, ...z, label: `${x.c.n}: ${z.label}` }); return r; };
    const boost = (s, e) => { if (e.setStr) s.str += Math.max(0, e.setStr - this.str(s.m) - s.str); if (e.str) { if (e.rnd) s.rs += e.str; else s.str += e.str; } if (e.env) s.env = Math.max(s.env, e.env); if (e.aggH) s.agg = 1; if (e.aggC) { s.agg = 1; s.aggC = 1; } if (e.oPress) s.oP++; if (e.oMan) s.oM++; if (e.cgain) this.blood(s.m, e.cgain); if (e.pvEach) { s.pvc = (s.pvc || 0) + e.pvEach; s.pvr += e.pvEach; } };
    while (C.on && C.r < 12) {
      C.r++; for (const s of S) if (C.r > 1 && s.relent) { s.p.handX += 2; s.relent = 0; this.refill(s.p); } for (const s of S) if (s.ttMan) { s.oM++; s.ttMan = 0; } C.pr = C.range; C.range = 'close'; C.setR = 0; for (const s of S) { s.ph = s.hurt || 0; s.hurt = 0; s.pdR = s.dmR || 0; s.dmR = 0; s.pvrN = 0; for (const x of this.srcs(s.m)) if (x.e.proundN) s.pvrN += x.e.proundN; s.fsN = 0; s.addlN = 0; s.addOnly = null; } C.grap = false; C.addl = [0, 0]; for (const s of S) { s.rs = 0; s.agg = s.aggC ? 1 : 0; s.pvr = s.pvc || 0; s.nAg = s.fsr = s.ndr = 0; s.lost = 0; s.dealt = 0; s.noP = 0; s.xs = []; s.strike = null; s.prevAll = false; s.mbl = 0; for (const x of this.cs(s)) if (x.e.aggH) s.agg = 1; s.cu = new Set([...s.cu].filter(n => DB.names.get(norm(n))?.[0]?.x.includes('each combat'))); }
      if (C.r > 1) this.log(`Round ${C.r}.`);
      C.ph = 'pre'; await this.beat(250); for (const x of [...this.scs('preX')]) if (live()) await x.e.sc.preX(this, C, x, S.find(s => s.m === (x.m || x))); if (!live()) break;
      for (const s of S) for (let i = 0; i < 4 && live(); i++) { const o = await win(s, 'pre', 'Before range: play a combat card?', e => (e.pre || (e.str && !e.strike && !e.bstr)) && (e.env || e.str || e.setStr || e.aggH), exs(s, 'pre')); if (!o) break; boost(s, o.e || {}); }
      if (!live()) break;
      if (C.r === 1 && a?.blocker === B && this.cs(S[1]).some(x => x.e.sniper) && !keep && await this.choose(B.ctrl, 'Sniper Rifle: start at long range?', ['Yes'], { v: () => 3, none: 'No' })) { keep = true; C.range = 'long'; S[1].must = 1; this.log(`${this.name(B)} opens fire from afar.`); }
      if (C.wc) { const n = C.wc === 2 ? C.r : 1; for (const s of S) { for (const r of [...s.m.att]) if (r.life && (r.life -= n) <= 0) this.drop(r); if (this.ok(s.m)) await this.damage(s.m, n, false, s, true); } if (!live()) break; }
      if (C.r === 1) for (const q of this.alive()) if (!q.ootUsed) { const h = q.hand.find(x => x.c.modes.some(r => r.e.frenzyM)); if (!h) continue; const o = await this.ask(q, { q: 'sc', t: `Play ${h.c.n} on a vampire in combat?`, opts: [{ k: 'play', h, r: h.c.modes[0], e: h.c.modes[0].e, m: null, ref: h.u, label: h.c.n, v: 2 }, PASS('No')] }); if (!o.pass) { q.ootUsed = true; await this.use(q, o); const t = await this.choose(q, 'Frenzy: choose a vampire in combat', S.filter(z => !z.m.ally).map(z => z.m), { v: z => 1 }); const side = S.find(z => z.m === t); if (side) { side.noEq = 1; side.noPr = 'end'; side.oPc = (side.oPc || 0) + 1; } } }
      C.ph = 'range'; await this.beat(250);
      if (!keep && !C.setR) {
        let last = null, i = 0, pass = 0;
        while (pass < 2 && live()) {
          const s = S[i]; i ^= 1; if (last === s || s.noMan === (C.range === 'close' ? 'long' : 'close')) { pass++; continue; }
          const ex = []; if (s.oM) ex.push({ k: 'oM', label: 'Optional maneuver' }); if (s.ddR === C.r && C.range === 'long' && s.m.blood > 0) ex.push({ k: 'dd', label: 'Burn 1 blood: maneuver to close (Dance with the Devil)' }); if (s.qmR === C.r && !s.qmUsed && s.m.blood > 0) ex.push({ k: 'qm', label: 'Burn 1 blood: additional maneuver (Quick Meld)' }); for (const x of this.cs(s)) if (x.e.oMan && !(x.e.oManF && !x.e.oManF(this, s.m, s.opp.m)) && !(x.e.oMan === 2 && C.r > 1) && !(x.e.oMan === 3 && !(C.r === 1 && a?.k === 'fight' && a.m === x)) && (s.manUsed?.get(x) || 0) < (x.e.oManN || 1)) ex.push({ k: 'xM', x, ref: s.m.u, label: `Maneuver with ${x.c.n}` });
          const o = await win(s, 'man', `${C.range === 'close' ? 'Close' : 'Long'} range. Maneuver?`, e => e.man && !(e.manTo && e.manTo === C.range), ex); if (!o) { pass++; continue; } if (o.cx) { i ^= 1; continue; }
          pass = 0; last = s; C.range = C.range === 'close' ? 'long' : 'close'; if (o.k === 'oM') s.oM--; if (o.k === 'dd') { this.blood(s.m, -1); s.ddR = 0; } if (o.k === 'qm') { this.blood(s.m, -1); s.qmUsed = 1; } if (o.k === 'xM') { s.once.add(o.x); s.manUsed = s.manUsed || new Map(); s.manUsed.set(o.x, (s.manUsed.get(o.x) || 0) + 1); } if (o.k === 'play') { if (o.e.oPress) s.oP++; if (o.e.pvR) s.pv += o.e.pvR; if (o.e.dd) s.ddR = C.r; if (o.e.qm) s.qmR = C.r; } this.log(`${this.name(s.m)} maneuvers: ${C.range === 'close' ? 'Close' : 'Long'} range.`); await this.beat(400);
        }
      } keep = false;
      for (const s of S) for (let i = 0; i < 3 && live(); i++) { const o = await win(s, 'bstr', 'Before strikes: play a card?', e => e.bstr && (e.grap ? C.range === 'close' : e.str || e.aggH || e.oPress)); if (!o) break; boost(s, o.e); if (o.e.grap) { C.grap = true; if (o.e.keep) s.keep = true; } }
      C.ph = 'strike'; await this.beat(250);
      for (const s of S) s.strike = live() ? await this.strike(C, s) : null;
      for (const s of S) if (live() && s.strike?.wpn && s.sx && /gun/i.test(s.sx.c.x) && !s.ammoUsed) { const os = this.plays(s.p, 'C', [s.m], e => e.ammo); if (os.length) { const o = await this.ask(s.p, { q: 'sc', t: `Play ${os[0].h.c.n} on the gun?`, opts: [...os.map(x => ({ ...x, v: 2.5 })), PASS('No')] }); if (!o.pass) { await this.use(s.p, o); if (!o.cx) { s.ammoUsed = 1; s.ammoGun = s.sx; s.ammoE = o.e.ammo; } } } }
      if (live()) await this.hit(C, S, true);
      // golpes adicionais (uma fonte por rodada)
      if (live()) { const n = []; for (const s of S) { if (s.strike?.both) { n.push(0); continue; } let k = s.strike?.addl || s.addlN || 0; const oa = this.cs(s).find(x => x.e.oAddl && !s.once.has('oa')); if (!k && oa) { k = 1; s.once.add('oa'); } let k2 = 0; for (const x of this.cs(s)) for (const z of x.e.addlA || []) if (live() && !(k && !z.nolim) && !(z.r1 && C.r > 1) && !(z.f && !z.f(this, C, s, x)) && !(z.c && (s.m.blood < z.c + (s.m.ally ? 1 : 0))) && !this.zUsed(s.m, z, C)) { if (z.c || z.card) { const pw = Bot.power(this, s, C.range === 'long'), y = await this.choose(s.p, `${x.c.n}: ${z.how || `burn ${z.c} blood for`} an additional strike?`, ['Additional strike'], { v: () => (s.m.blood > (z.c || 0) ? pw * 1.1 - (z.c || 1) * .9 - .2 : -1), none: 'No' }); if (!y) continue; if (z.pay && await z.pay(this, s, x) === false) continue; if (s.m.ally) s.m.blood -= z.c || 0; else this.blood(s.m, -(z.c || 0)); } this.zUse(s.m, z, C); if (z.only) s.addOnly = S => z.only(S, s); if (z.nolim) k2 += z.n || 1; else k = z.n || 1; } if (!k) { const o = await win(s, 'addl', 'Play an additional strike?', e => e.addl && !e.strike && !e.nolim); if (o) k = o.e.addl || 0; } const o = await win(s, 'addl', 'Play an additional strike?', e => e.nolim); if (o) k += o.e.addl || 0; n.push(k + k2); } for (let i = 0; i < Math.max(...n) && live(); i++) { const fx = S.map(s => s.strike?.addlS); for (const j of [0, 1]) S[j].strike = i < n[j] ? (fx[j] ? { hand: fx[j].hand, addlS: fx[j] } : await this.strike(C, S[j], true)) : null; await this.hit(C, S, false); } }
      for (const s of S) if (this.ok(s.m) && !s.m.ally) { const o = await win(s, 'eor', 'End of round: use a card?', e => e.taste && s.opp.lost > 0); if (o && o.e.taste) { this.blood(s.m, s.opp.lost); this.log(`${this.name(s.m)} regains ${s.opp.lost} blood.`, 'good'); } }
      if (!live()) break;
      C.ph = 'press'; await this.beat(250); for (const s of S) if (s.dotb && this.ok(s.m)) await this.damage(s.m, 1, false, s, true); let cont = false, i = 0, pass = 0, last = null;
      if (C.trap > 0) { C.trap--; cont = true; this.log('Trap holds the combatants for another round.'); }
      for (const s of S) if (s.tacticsDraw) { this.draw1(s.p); while (s.p.hand.length > this.hmax(s.p)) this.toAsh(s.p, await this.pickDisc(s.p, 'Improvised Tactics: discard down to hand size'), true); } while (pass < 2) { const s = S[i]; i ^= 1; if (last === s || s.noP || s.noPr === (cont ? 'end' : 'cont')) { pass++; continue; } const ex = []; if (s.oP) ex.push({ k: 'oP', label: cont ? 'Press: end combat' : 'Press: continue combat' }); if (s.oPc && !cont) ex.push({ k: 'oPc', label: 'Press: continue combat (Meat Hook)' }); if (s.oPe && cont) ex.push({ k: 'oPe', label: 'Press: end combat' }); for (const x of this.cs(s)) if (x.e.oPress && !(x.e.oPressF && !x.e.oPressF(this, s.m, s.opp.m)) && !(x.e.oPressC && cont) && !s.once.has(x)) ex.push({ k: 'xP', x, label: `Press with ${x.c.n}` }); C.cont = cont; ex.push(...exs(s, 'prs')); const o = await win(s, 'press', cont ? 'Combat is about to continue. End it?' : 'Combat is about to end. Continue it?', e => e.press && !(e.press === 'cont' && cont) && !(e.press === 'end' && !cont), ex); if (!o) { pass++; continue; } if (o.cx) { i ^= 1; continue; } pass = 0; last = s; cont = !cont; if (o.k === 'oP') s.oP--; if (o.k === 'oPc') s.oPc--; if (o.k === 'oPe') s.oPe--; if (o.k === 'xP') s.once.add(o.x); if (o.e?.relentless) s.relent = 1; this.log(`${this.name(s.m)} presses.`); if (cont) for (const x of this.srcs(s.opp.m)) await x.e.sc?.pressed?.(this, x, C, s); }
      if (!cont) break; if (S.some(s => s.keep)) keep = true; for (const s of S) s.keep = false;
    }
    for (const s of S) if (this.ok(s.m)) { const o = await win(s, S.every(x => this.ok(x.m)) ? 'psy' : 'post', 'Combat is about to end: play a card?', () => false); if (o && C.again) { this.cb = null; this.log('A new combat begins!', 'big'); await this.check(); return this.combat(A, B, a); } }
    for (const s of S) if (s.empBurn && !s.m.gone) { this.burnMin(s.m); this.log(`${this.name(s.m)} is burned at the end of combat.`, 'bad'); } for (const f of C.fin) await f(); this.cb = null; this.log('Combat ends.'); for (const x of [...this.scs('fought')]) await x.e.sc.fought(this, x, C); await this.check(); if (A.gone && A.e.sc?.foughtD) await A.e.sc.foughtD(this, A, C, B); if (B.gone && B.e.sc?.foughtD) await B.e.sc.foughtD(this, B, C, A); for (const s of S) if (this.ok(A) && this.ok(B)) for (const x of this.srcs(s.m)) if (await x.e.sc?.again?.(this, x, C, s.opp.m)) { this.log('A new combat begins!', 'big'); return this.combat(A, B, a); }
    if (a && a.m === A && C.mist === A && a.res === 'blk' && this.ok(A) && A.blood > 0 && !a.misted) { const y = await this.choose(A.ctrl, 'Form of Mist: burn 1 blood to continue the action?', ['Continue'], { v: () => (A.blood > 1 ? 3 : -1), none: 'No' }); if (y) { this.blood(A, -1); a.cont = a.misted = 1; } } await this.beat(500);
  }
  cs(s) { return this.srcs(s.m).filter(x => !(s.noEq && x.c.ty.includes('Equipment')) && !(x !== s.m && s.opp?.m.e.noWpn && /\bweapon\b/i.test(x.c.x)) && !(x !== s.m && s.m.e.noWpn1 && /\bweapon\b/i.test(x.c.x)) && !(x !== s.m && this.mute(x, s.opp?.m))); }
  strikes(C, s, addl) {
    const o = [], m = s.m, cl = C.range === 'close';
    if (s.noSC && C.r === 1) return [{ k: 'hand', S: { none: 1 }, label: 'No strike this round' }];
    if (s.must && C.r === 1 && !addl) { for (const x of this.cs(s)) if (x.e.sniper) return [{ k: 'wpn', S: x.e.strike, x, label: `${x.c.n}: ${strikeName(x.e.strike)}` }]; }
    if (cl && !(m.e.onlyS && !m.e.onlyS(this, s.opp.m, { hand: 0 }))) o.push({ k: 'hand', S: { hand: 0, fs: m.e.fsH }, label: `Hand strike (${this.str(m) + s.str + s.rs})` }); else o.push({ k: 'hand', S: { none: 1 }, label: cl ? 'No strike' : 'No ranged strike' });
    const bar = S => (S.wpn && !S.r && m.att.some(x => x.e.noMelee)) || (S.dodge && s.opp.m.e.noDg?.(this, C, s)) || (s.m.e.onlyS && !s.m.e.onlyS(this, s.opp.m, S)) || (addl && s.addOnly && !s.addOnly(S)) || (S.oR && s.once.has(S.oR + '/' + C.r)), good = S => !bar(S) && (S.ce ? !(s.noCE && C.r === 1) && !s.opp.m.e.noCEf?.(m) : S.dodge || (S.lo ? !cl : S.r || cl)), gr = S => !C.grap || (S.hand !== undefined && !S.wpn && !S.both);
    for (const x of this.cs(s)) for (const S of [x.e.strike, x.e.strike2, x.e.strike3, ...(x.e.strikeIf || []).filter(z => z.f(this, C, s, x)).map(z => z.S)]) if (S && !(S.molotovW && x.molotovRound === C.r) && good(S) && gr(S) && !(S.c && (m.ally || m.blood < S.c)) && !((S.ce || S.dodge || S.o1) && s.once.has(S))) o.push({ k: 'wpn', S, x, label: `${x.c.n}: ${strikeName(S)}` });
    if (s.ce1 && C.r === 1 && good({ ce: 1 }) && !C.grap) o.push({ k: 'wpn', S: { ce: 1 }, x: m, label: 'Combat ends (modifier)' }); if (!C.grap) for (const S of s.xs) o.push({ k: 'wpn', S, x: m, label: strikeName(S) });
    for (const c of s.noSC ? [] : this.plays(s.p, 'C', [m], e => e.strike && !e.cx && !(e.r2 && C.r < 2) && !(e.addl && addl) && !(e.range && e.range !== C.range) && !(e.lowOnly && !(s.opp.m.ally || this.cap(s.opp.m) < this.cap(m))) && !(e.khabar && !s.opp.m.att.some(x => x.e.contractChosen === m)))) for (const S of [c.e.strike, c.e.strike2, ...this.melee(s, c.e), ...(c.e.rangedWpn ? this.cs(s).filter(x => x.e.strike?.wpn && x.e.strike.r).map(x => ({ ...x.e.strike, nd: 1, src: x })) : [])]) if (S && good(S) && gr(S) && !(S.src && S.o1 && s.once.has(S.src.e.strike))) o.push({ ...c, S: { ...S, addl: c.e.addl, addlS: c.e.addlStrike, pot: c.r.req.some(q => q[0] === 'pot'), ds: [...new Set([...c.r.req.map(q => q[0]), ...c.h.c.dr])] }, label: `${c.h.c.n}: ${strikeName(S)}${c.e.addl ? ' + additional strike' : ''}` });
    if (cl && !m.ally && this.lv(m, 'pot') && m.blood > 1) for (const x of s.opp.m.att) if (x.e.meatHook) o.push({ k: 'wpn', S: { fs: 1, c: 1, destroyX: x }, x: m, label: `Destroy ${x.c.n} (Potence, first strike)` });
    if (s.opp.m.e.sTax) return [...(m.blood > (m.ally ? 1 : 0) ? o : []), { k: 'hand', S: { none: 1 }, label: 'Do not strike' }];
    return o;
  }
  // Arma branca usada por uma carta de golpe, com o bônus dela
  melee(s, e) { return e.mel === undefined ? [] : this.cs(s).filter(x => x.e.strike?.wpn && !x.e.strike.r && /melee weapon/i.test(x.c.x)).map(x => ({ ...x.e.strike, ...(x.e.strike.hand !== undefined ? { hand: x.e.strike.hand + e.mel } : { dmg: (x.e.strike.dmg || 0) + e.mel }), ...(e.strike?.scorp ? { scorp: e.strike.scorp } : {}), ...(e.strike?.nd ? { nd: 1 } : {}), src: x })); }
  async strike(C, s, addl) {
    for (let g = 0; g < 8; g++) {
      const cso = this.plays(s.p, 'C', [s.m], e => e.cS?.w === 'strike' && (!e.cS.f || e.cS.f(this, C, s)));
      const o = await this.ask(s.p, { q: 'strike', C, s, t: `${C.range === 'close' ? 'Close' : 'Long'} range: choose the strike of ${this.name(s.m)}`, opts: [...cso, ...this.strikes(C, s, addl)] });
      if (o.k === 'play' && o.e.cS) { await this.use(s.p, o); if (!o.cx) await o.e.cS.run(this, C, s, o.h); continue; }
      if (o.k === 'play') { const e = await this.use(s.p, o); if (o.cx) continue; if (e.oPress) s.oP++; if (e.oPressEnd) s.oPe = (s.oPe || 0) + 1; if (e.unl) s.m.locked = false; if (e.mist) C.mist = s.m; if (e.oMan) s.oM++; if (e.oub) C.fin.push(() => { const t = s.opp.m; if (t.gone) return; t.blood = Math.max(0, t.blood - 1); if (t.ally && !t.blood) this.burnMin(t); }); } else if (o.S.c) this.blood(s.m, -o.S.c); if (o.S.oR) s.once.add(o.S.oR + '/' + C.r); if (o.S.ce || o.S.dodge || o.S.o1) if (o.k === 'wpn') s.once.add(o.S); else if (o.S.src) s.once.add(o.S.src.e.strike); if (e0(o).shade) C.fin.push(() => { if (this.ok(s.m)) { s.p.ash = s.p.ash.filter(h => h !== o.h); this.attach(s.m, o.h, { pay: [{ k: 'st', n: 1, c: 0, drop: 1, f: (g, y) => g.a?.m === y }] }, s.p); } }); if (o.k !== 'play' && !o.S.none) this.log(`${this.name(s.m)}: ${o.label}.`);
      if (s.opp.m.e.sTax && !o.S.none) { if (s.m.ally) s.m.blood--; else this.blood(s.m, -1); }
      let K = o.S; if (K.bone || K.scorp || K.sculpt) K = { ...K, boneH: o.h }; if (K.molotov) K = { ...K, molotovH: o.h }; if (K.unholy) K = { ...K, unholyH: o.h }; if (s.m.e.ndAll && !K.none && !K.dodge && !K.ce) K = { ...K, nd: 1 }; s.sx = o.k === 'wpn' ? o.x : o.S.src || null;
      if (!K.ce && !K.dodge && !K.none && !K.steal && !K.ko && !K.breakW && !K.cor) {
        const os = this.plays(s.p, 'C', [s.m], e => e.aim); const q = os.length ? await this.ask(s.p, { q: 'aim', C, s, t: 'Aim this strike?', opts: [...os, PASS()] }) : PASS();
        if (!q.pass) { await this.use(s.p, q); if (!q.cx) { const t = s.opp, cc = t.p.hand.filter(h => h.c.ty.includes('Combat')); let no = false; if (cc.length > 1) no = await this.choose(t.p, `${q.h.c.n}: discard two combat cards to cancel it?`, ['Cancel'], { v: () => (this.dmgOf(s, K) + 2 >= t.m.blood ? 2 : .2) - .3, none: 'No' }); if (no) { for (let i = 0; i < 2; i++) this.toAsh(t.p, await this.pickDisc(t.p, 'Discard a combat card', h => h.c.ty.includes('Combat')), true); await this.refill(t.p); } else K = { ...K, aim: q.e.aim || 2 }; } }
      }
      return K;
    }
    return { hand: 0 };
  }
  // Once per round or once per combat, remembered on the minion
  zKey(z, C) { return z.per === 'round' ? `${C.id}/${C.r}` : String(C.id); }
  zUsed(m, z, C) { return m.zu?.get(z) === this.zKey(z, C); }
  zUse(m, z, C) { (m.zu = m.zu || new Map()).set(z, this.zKey(z, C)); }
  // Weapon behind a strike, and what abilities add to its damage
  wpOf(s, S) { return S.src || (S.wpn && this.cs(s).find(x => x !== s.m && [x.e.strike, x.e.strike2, x.e.strike3].includes(S))) || null; }
  // Som do golpe, pelo que o desferiu: a mesa toca, o motor só classifica. '' = dano genérico.
  sfxOf(s, K) { if (!K) return ''; const w = this.wpOf(s, K), nm = w?.c.n || ''; if (/magnum|desert eagle/i.test(nm)) return 'magnum'; if (/shotgun/i.test(nm)) return 'shotgun'; if (/claw/i.test(nm)) return 'claws'; if (w && /melee weapon/i.test(w.c.x) && /sword|blade|dagger|axe|fang|cleaver|stake|bundi|kerrie|talith/i.test(nm)) return 'blade'; if (K.hand !== undefined && !K.wpn && (s.agg || K.agg)) return 'claws'; return ''; }
  dmgX(s, S) { let n = 0; for (const x of this.srcs(s.m)) for (const f of x.e.dmgX || []) n += f(this, s, S, x) || 0; return n; }
  dmgOf(s, S) { const n = this.dmg0(s, S); return n || S.hand !== undefined || S.dmg ? Math.max(0, n + (s.m.e.dmgX || s.m.att.some(a => a.e.dmgX) ? this.dmgX(s, S) : 0)) : n; }
  dmg0(s, S) { return (S.hand !== undefined ? Math.max(0, this.str(s.m) + s.str + s.rs + S.hand + (!S.wpn ? s.handB || 0 : 0)) : S.dmg || 0) + (s.swordW && S.src === s.swordW ? 1 : 0) + (s.ammoGun && S.src === s.ammoGun ? (typeof s.ammoE === 'object' ? s.ammoE.dmg || 0 : 1) : 0) + (S.pot && s.potB && !S.dodge && !S.ce ? s.potB : 0); }
  async hit(C, S, first) {
    C.ph = 'damage'; await this.beat(300);
    const [x, y] = S; for (const s of S) if (s.opp.strike?.dodge || s.opp.strike?.ce) for (const z of [...this.srcs(s.m)]) await z.e.sc?.foeDodgeCe?.(this, z, s); if (S.some(s => s.strike?.ce)) { for (const s of S) if (s.strike?.meld) s.opp.m.locked = false; C.on = false; this.log('Combat ends before strikes.'); for (const s of S) { if (s.strike?.ce && s.strike.aft && C.range === 'close' && this.ok(s.opp.m)) await this.damage(s.opp.m, s.strike.aft, false, null, true); if (s.strike?.ceStun && C.range === 'close' && this.ok(s.opp.m)) { this.stun(s.opp.m); this.log(`${this.name(s.opp.m)} is stunned.`); } if (s.strike?.shadow && C.a && C.a.m === s.m && !['bleed', 'polit'].includes(C.a.k)) { C.a.cont = 1; C.a.st++; } if (s.strike?.mirror && C.a && C.a.m === s.m && C.a.k !== 'bleed') { C.a.cont = 1; C.a.contNoSt = 1; } if (s.strike?.unholy && s.strike.unholyH && !s.opp.m.gone && !s.opp.m.att.some(x => x.c.n === 'Unholy Penance')) { s.p.ash = s.p.ash.filter(h => h !== s.strike.unholyH); const ctrl = s.opp.m.ctrl, striker = s.m; this.attach(s.opp.m, s.strike.unholyH, { burnAct: { who: 'minion', st: 1, onMe: 1 }, sc: { stat: (g, x, m2, k, A) => (k === 'bleed' && m2 === striker && A?.tp === ctrl ? 1 : 0) } }, s.p); } } return; }
    const dod = S.map(s => s.strike?.dodge), go = async list => {
      for (const s of S) if (s.gemini && s.opp.strike && !s.opp.strike.none) { if (rnd() < .5) { this.log(`Gemini's Mirror: tails, the strike has no effect on ${this.name(s.m)}.`); s.opp.strike = { none: 1 }; } else { this.log(`Gemini's Mirror: heads.`); s.gemini = 0; } }
      const D = []; for (const i of list) {
        const s = S[i], t = s.opp, K = s.strike; if (!K || K.none || (K.dodge && !K.both) || (dod[i ^ 1] && !K.nd && !s.ndr && !s.m.e.ndF?.(this, s, K))) continue;
        if (K.stealDisc) { const l = t.m.att.filter(a => a.e.disc || /master: discipline/i.test(a.c.x)); const w = l.length > 1 ? await this.choose(s.p, 'Steal which master: Discipline card?', l, { v: a => 2 }) : l[0]; if (w) { this.moveAtt(w, s.m); this.log(`${this.name(s.m)} steals ${w.c.n}.`); } }
        if (K.steal) { const n = Math.min(K.steal + this.srcs(s.m).reduce((n, x) => n + (x.e.stX?.(this, s, K) || 0), 0), t.m.blood); this.blood(t.m, -n); if (s.m.ally) s.m.blood += n; else this.blood(s.m, n); this.log(`${this.name(s.m)} steals ${n}.`); if (t.m.ally && t.m.blood <= 0) this.burnMin(t.m); }
        else if (K.destroyX) { this.drop(K.destroyX); this.log(`${K.destroyX.c.n} is destroyed.`); } else if (K.ko) { if (t.m.ally) { if (!K.koVamp) this.burnMin(t.m); } else { this.torpor(t.m); if (K.coma) t.m.stay = true; } } else if (K.ste || K.bRet) { const l = t.m.att.filter(a => a.c.ty.includes(K.bRet ? 'Retainer' : 'Equipment') && !(K.ste === 'weapon' && !/\bweapon\b/i.test(a.c.x))), w = await this.choose(s.p, K.bRet ? 'Burn which retainer?' : 'Steal which equipment?', l, { v: a => this.cost(a.c)[1] + 1 }); if (w && K.bRet) { this.drop(w); this.log(`${w.c.n} is burned.`); } else if (w) { this.moveAtt(w, s.m); this.log(`${this.name(s.m)} takes ${w.c.n}.`); } }
        else if (K.stM) { if (!t.m.gone) { this.takeMin(s.p, t.m); C.on = false; } } else if (K.breakW) { const w = t.m.att.find(a => a.c.ty.includes('Equipment') && (!K.stW || a.e.strike)) || (K.ret && t.m.att.find(a => a.c.ty.includes('Retainer'))); if (w && K.stW) { t.m.att = t.m.att.filter(a => a !== w); w.m = s.m; s.m.att.push(w); this.log(`${this.name(s.m)} takes ${w.c.n}.`); } else if (w) { this.drop(w); this.log(`${w.c.n} is destroyed.`); } }
        else if (K.cor) { const n = (t.m.cor.get(s.p) || 0) + 1; t.m.cor.set(s.p, n); this.log(`${this.name(t.m)} gets a corruption counter (${n}).`); if (n >= (t.m.ally ? Math.max(...this.cost(t.m.c)) : t.m.c.cap)) { t.m.cor.delete(s.p); this.takeMin(s.p, t.m); C.on = false; } }
        else { const n = (K.wpn && (t.strike?.noW || t.strike?.bollix || t.maya)) ? 0 : this.dmgOf(s, K); if (K.bomb) { D.push([s, 5, false, false]); if (s.sx) this.drop(s.sx); } if (K.meat && C.range === 'close' && !t.strike?.dodge && !s.meatUsed) { s.meatUsed = 1; s.oPc = (s.oPc || 0) + 1; } t.noFor = !!K.noFor; if (K.prevSelf) s.pvr = (s.pvr || 0) + K.prevSelf; if (K.celPrev && this.lv(t.m, 'cel') && t.m.blood > 0) t.celPrev = 1; D.push([t, n, !!((C.allA && !t.m.ally) || K.agg || (t.opp.swordAgg && K.src === t.opp.swordW) || (K.poker && norm(t.m.c.clan || '') === 'kiasyd') || (s.ammoE?.agg && K.src === s.ammoGun) || (s.agg && K.hand !== undefined && (!K.wpn || (s.aggW && !K.r))) || this.srcs(s.m).some(x => x.e.aggTo?.(this, t.m, s, K))), K.unp, K.aim, K]); if (K.selfA && (C.range === 'close' || K.selfX)) D.push([s, K.selfA, true, false]); if (s.sx?.e.stick && (s.sx.n -= n) <= 0) this.drop(s.sx); }
      }
      if (first && !list.fs) for (const s of S) { if (s.m.att.some(x => x.e.razor) && norm(s.m.c.clan || '') === 'gargoyle') D.push([s.opp, 1, false, false]); let n = s.env + (C.range === 'close' ? s.m.e.envC || 0 : 0); for (const a of s.m.att) if ((a.e.renv || (a.e.renvC && C.range === 'close') || (a.e.renvAct && C.range === 'close' && C.a && C.a.m === s.opp.m)) && !this.mute(a, s.opp.m)) n += a.e.renv || a.e.renvC || a.e.renvAct; n += s.env1 || 0; s.env1 = 0; if (n) D.push([s.opp, n, false, false]); }
      if (await this.rot(C, D)) return;
      for (const [t, n, ag, un, aim, K] of D) if (n && !t.m.gone) { t.lost += await this.damage(t.m, n, ag, t, un, true, this.sfxOf(t.opp, K)); const k = this.inf || 0; t.opp.dealt += k; if (k && K && K.hand !== undefined && !K.wpn) t.opp.dmR += k; if (k && K) for (const x of this.srcs(t.opp.m)) await x.e.sc?.struck?.(this, x, t, k, K, C); if (aim && k && !t.m.gone) { t.noP = 1; t.lost += await this.damage(t.m, aim, ag, t, un, true, '-'); t.opp.dealt += this.inf || 0; }
        if (K?.stake && k > 0 && !t.m.ally && !t.m.gone) { const w = t.opp.sx; t.opp.stakeD = (t.opp.stakeD || 0) + k; if (t.opp.stakeD > 1 && w && t.opp.m.att.includes(w)) { this.moveAtt(w, t.m); w.e = { ...w.e, stay: 1, stayTorpor: 1 }; t.wound = 1; this.log(`${this.name(t.m)} is staked and goes to torpor.`, 'bad'); } }
        if (K?.bone && K.boneH && !t.m.gone) { t.opp.p.ash = t.opp.p.ash.filter(h => h !== K.boneH); this.attach(t.m, K.boneH, { b: { str: -K.bone }, burnAct: { who: 'minion', st: 1, bc: 2, onMe: 1 } }, t.opp.p); }
        if (K?.scorp && K.boneH && !t.m.gone && !t.m.att.some(x => x.c.n === "Scorpion's Touch")) { t.opp.p.ash = t.opp.p.ash.filter(h => h !== K.boneH); const supS = K.scorp === 2; this.attach(t.m, K.boneH, { b: { str: -1 }, burnAct: { who: 'vampire', st: 1 }, ...(supS ? { sc: { unlock: (g, p2, x) => { if (x.m.ctrl === p2 && g.ok(x.m)) { if (x.m.ally) { if (--x.m.blood <= 0) g.burnMin(x.m); } else g.blood(x.m, -1); g.log(`${g.name(x.m)} burns 1 (Scorpion's Touch).`, 'bad'); } } } } : {}) }, t.opp.p); }
        if (K?.sculpt && K.boneH && !t.m.gone) { t.opp.p.ash = t.opp.p.ash.filter(h => h !== K.boneH); this.attach(t.m, K.boneH, { burnAct: { who: 'minion', st: 1 }, sc: { unlock: (g, p2, x) => { if (x.m.ctrl === p2 && g.ok(x.m)) { if (x.m.ally) { if (--x.m.blood <= 0) g.burnMin(x.m); } else g.blood(x.m, -1); g.log(`${g.name(x.m)} burns 1 (Sculpt the Flesh).`, 'bad'); } } } }, t.opp.p); }
        if (K?.poker && n > 0 && k === 0 && this.lastPrevFor >= n && t.opp.sx) { this.drop(t.opp.sx); this.log('Poker is burned (Fortitude prevented all the damage).'); }
        if (K?.burnW && t.opp.sx) this.drop(t.opp.sx); if (K?.emp) t.opp.empBurn = 1; if (K?.pounce && dod[i ^ 1]) { await this.damage(s.m, 1, false, null, false); t.oP = (t.oP || 0) + 1; } if (C.range === 'long' && n > 0) { const w = t.m.att.find(x => x.e.improvFlame); if (w) { this.drop(w); await this.damage(t.m, 2, true, null, true); } }
        if (K?.molotov && K.molotovH && !t.opp.m.gone) { t.opp.p.ash = t.opp.p.ash.filter(h => h !== K.molotovH); const w = this.attach(t.opp.m, K.molotovH, { strike: { dmg: 2, r: 1, agg: 1, wpn: 1, molotovW: 1 } }, t.opp.p); w.molotovRound = C.r; C.fin.push(() => { if (t.opp.m.att.includes(w)) this.drop(w); }); }
        if (K?.molotovW && t.opp.sx) this.drop(t.opp.sx);
        if (K?.garrote && t.wound && !t.m.ally && !t.m.gone && this.ok(t.opp.m) && t.opp.sx && await this.choose(t.opp.p, `Garrote: burn it to burn ${this.name(t.m)} instead of torpor?`, ['Burn them'], { v: () => 6, none: 'Torpor' })) { this.drop(t.opp.sx); t.wound = 0; this.burnMin(t.m); this.log(`${this.name(t.m)} is burned (Garrote).`, 'big'); } }
      for (const s of S) if (s.aggOnce) { s.agg = 0; s.aggW = 0; s.aggOnce = 0; } for (const s of S) if (s.ammoE?.burnGun && s.ammoGun && s.m.att.includes(s.ammoGun)) { this.drop(s.ammoGun); s.ammoE = null; } for (const s of S) if (s.dagon && C.range === 'close' && !s.opp.m.gone) { s.opp.lost += await this.damage(s.opp.m, 1, false, s.opp, true, true, '-'); }
      for (const s of S) if (s.darkness && !s.opp.m.gone && s.opp.m.blood > 0) { if (s.opp.m.ally) s.opp.m.blood--; else this.blood(s.opp.m, -1); s.darkness.n++; if (s.opp.m.ally && s.opp.m.blood <= 0) this.burnMin(s.opp.m); }
      for (const s of S) if (s.wound && !s.m.ally && this.ok(s.opp.m) && !s.opp.wound && !s.opp.m.gone) { const os = this.plays(s.opp.p, 'C', [s.opp.m], e => e.decap); if (os.length) { const o = await this.ask(s.opp.p, { q: 'sc', C, s: s.opp, t: `${this.name(s.m)} is going to torpor. Play Decapitate to burn them instead?`, opts: [...os.map(x => ({ ...x, v: 6 })), PASS('No')] }); if (!o.pass) { await this.use(s.opp.p, o); if (!o.cx) { s.wound = 0; this.burnMin(s.m); C.on = false; } } } }
      for (const s of S) if (s.wound && !s.m.ally && this.ok(s.opp.m)) { const os = this.plays(s.opp.p, 'C', [s.opp.m], e => e.tortured); if (os.length) { const o = await this.ask(s.opp.p, { q: 'sc', C, s: s.opp, t: `${this.name(s.m)} goes to torpor. Play Tortured Confession?`, opts: [...os.map(x => ({ ...x, v: 2 })), PASS('No')] }); if (!o.pass) { await this.use(s.opp.p, o); if (!o.cx) { C.on = false; this.reveal(s.p, s.opp.p, 'Tortured Confession'); } } } }
      for (const s of S) if (s.wound) { if (await this.amar(s)) { C.on = false; continue; } const os = this.plays(s.p, 'C', [s.m], e => e.undeadP); if (os.length) { const o = await this.ask(s.p, { q: 'sc', C, s, t: `${this.name(s.m)} should go to torpor. Play Undead Persistence?`, opts: [...os.map(x => ({ ...x, v: 4 })), PASS('Go to torpor')] }); if (!o.pass) { await this.use(s.p, o); if (!o.cx) { s.wound = 0; s.undeadP = 1; s.oP = (s.oP || 0) + 1; C.fin.push(() => { if (!s.m.gone && !s.m.torpor) this.torpor(s.m); }); continue; } } } s.wound = 0; this.torpor(s.m); }
    };
    const fs = [0, 1].filter(i => S[i].strike?.fs || ((S[i].fsr || S[i].fsN || (S[i].strike && this.srcs(S[i].m).some(x => x.e.fsF?.(this, S[i], S[i].strike)))) && S[i].strike)), rest = [0, 1].filter(i => !fs.includes(i)); if (fs.length === 1) { fs.fs = 1; await go(fs); if (!this.ok(S[rest[0]].m)) return; await go(rest); } else await go([0, 1]);
    await this.beat(600);
  }
  // Amaranth: diablerizar quem iria ao torpor
  async amar(s) {
    const o = s.opp; if (!this.ok(o.m) || o.wound || o.m.ally || s.m.ally || o.m.e.noDiab || s.m.gone) return false;
    const os = this.plays(o.p, 'C', [o.m], e => e.amar).map(x => ({ ...x, v: 2 + s.m.c.cap * .5 - (Bot.tv(this, o.p) < 2 ? Bot.val(o.m) * .6 : 0) })); if (!os.length) return false;
    const x = await this.ask(o.p, { q: 'sc', t: `${this.name(s.m)} is going to torpor. Diablerize now?`, opts: [...os, PASS('No')] }); if (x.pass) return false;
    await this.use(o.p, x); if (x.cx) return false; s.wound = 0; await this.diablerie(o.m, s.m); return true;
  }
  // Rötschreck: mestre fora de turno quando um vampiro vai sofrer dano agravado
  async rot(C, D) {
    for (const [t, n, ag] of D) if (n && ag && !t.m.ally && this.ok(t.m)) for (const q of this.alive()) if (q !== this.cur && !q.ootUsed) {
      const h = q.hand.find(h => h.c.modes.some(r => r.e.rot) && this.pays(q, null, h.c)); if (!h) continue; const r = h.c.modes.find(r => r.e.rot), own = t.p === q;
      const o = await this.ask(q, { q: 'sc', t: `${this.name(t.m)} is about to take aggravated damage. Play ${h.c.n}?`, opts: [{ k: 'play', h, r, e: r.e, m: null, ref: h.u, label: h.c.n, v: own ? (n > t.m.blood + 1 ? 4 : -2) : t.p === this.next(q) ? 3 : -1 }, PASS('No')] }); if (o.pass) continue;
      q.ootUsed = true; await this.use(q, o); C.on = false; this.torpor(t.m); this.stun(t.m); return true;
    }
    return false;
  }
  async damage(m, n, agg, s, unp, defer, fx) {
    if (!m || !m.c) return 0; m.e = m.e || {}; const n0 = n; this.lastPrevFor = 0;
    if (agg && (s?.nAg || this.srcs(m).some(x => x.e.nAg))) agg = false;
    const p = m.ctrl, foe = s?.opp?.m, C0 = this.cb || {}; this.inf = 0; if (foe && m.e.immF?.(foe)) n = 0; if (foe && m.e.aggF?.(foe)) agg = true; if (n > 0 && s && !unp) for (const x of [...this.scs('prevent')]) if ((!agg || x.e.pvAg) && (x.ctrl || x.m?.ctrl || x.p) === p && n > 0) n = await x.e.sc.prevent(this, x, m, n); if (m.e.red && s && n) n -= m.e.red; if (m.e.immN && !agg) n = 0; if (s?.marble && n && (!agg || s.marble > 1)) { if (s.mbl) n = 0; else n = Math.min(n, 1); }
    if (!unp && s && n > 0) {
      if (s.prevAll) n = 0; if (s.rock && n) { const k = Math.ceil(n / 2); n -= k; this.log(`${this.name(m)} prevents ${k} (Rockheart).`); } if (s.pvr && n) { const k = Math.min(n, s.pvr); s.pvr -= k; n -= k; this.log(`${this.name(m)} prevents ${k}.`); } for (const z of ['pvrN', 'pvN']) if (!agg && s[z] && n) { const k = Math.min(n, s[z]); s[z] -= k; n -= k; this.log(`${this.name(m)} prevents ${k}.`); } if (s.pv && n) { const k = Math.min(n, s.pv); s.pv -= k; n -= k; this.log(`${this.name(m)} prevents ${k}.`); }
      for (let i = 0; i < 6 && n > 0; i++) {
  if (s.mettle && s.mettleR !== C0.r && m.blood > 0 && await this.choose(p, `Superior Mettle: burn 1 blood to prevent all damage from the initial strike?`, ['Burn 1 blood'], { v: () => (n > 1 ? 3 : -1), none: 'Take it' })) { this.blood(m, -1); s.mettleR = C0.r; n = 0; }
  if (s.celPrev && m.blood > 0 && await this.choose(p, `Burn 1 blood (Celerity) to prevent all damage from this strike?`, ['Burn 1 blood'], { v: () => (n > 1 ? 3 : -1), none: 'Take it' })) { this.blood(m, -1); s.celPrev = 0; n = 0; }
        const os = [...this.plays(p, 'C', [m], (e, x, h) => (e.prev || e.prevX !== undefined || e.prevHalf || e.prevHalfComb) && !(e.one && s.cu.has(h.c.n)) && !e.cx && !(e.noAgg && agg) && !(s.noFor && h.c.dr.includes('for')) && !(e.prevHalfComb && s.rock)), ...this.plays(p, 'C', this.ready(p).filter(x => x !== m && !x.ally && !x.locked), e => e.touchSup)]; for (const x of m.att || []) if (x?.c && x.e.burnPv && !(agg && x.e.burnPvNA)) os.push({ k: 'sc', pv: x.e.burnPv, x, ref: m.u, label: `Burn ${x.c.n}: prevent ${x.e.burnPv > 50 ? 'all' : x.e.burnPv}`, v: agg || n > m.blood ? 5 : n > 1 ? 1.2 : -1 }); for (const x of this.srcs(m)) for (const z of x.e.sc?.pvO?.(this, x, s, n, agg) || []) os.push({ k: 'sc', ref: m.u, v: agg || n > m.blood ? 5 : 1, ...z, label: `${x.c.n}: ${z.label}` }); for (const x of this.scs('pvAny')) for (const z of x.e.sc.pvAny(this, x, s, n, agg) || []) os.push({ k: 'sc', ref: x.u, v: 1, ...z, label: `${x.c.n}: ${z.label}` }); if (!os.length) break;
        const o = await this.ask(p, { q: 'prevent', n, agg, m, t: `${this.name(m)} is about to take ${n} damage${agg ? ' aggravated' : ''}. Prevent?`, opts: [...os, PASS('Take the damage')] }); if (o.pass) break; if (o.run) { await o.run(); n = Math.max(0, n - o.pv); this.log(`${this.name(m)} prevents ${o.pv > 50 ? 'all damage' : o.pv}.`); continue; } if (o.pv) { this.drop(o.x); this.log(`${this.name(m)} burns ${o.x?.c?.n || 'a card'} and prevents damage.`); n = Math.max(0, n - o.pv); continue; }
        let k = o.e.prev || (o.e.prevHalf || o.e.prevHalfComb ? Math.ceil(n / 2) : 0); if (o.e.prevHalfComb) s.rock = 1; if (o.e.armorVit && s.opp?.strike?.wpn) { const w = this.wpOf(s.opp, s.opp.strike); if (w && /melee weapon/i.test(w.c.x)) { this.drop(w); this.log(`${w.c.n} is destroyed.`); } } if (o.e.prevX !== undefined) { const mx = Math.min(m.blood, Math.max(0, n - o.e.prevX)), q = mx ? await this.ask(p, { q: 'x', n, t: 'How much blood to pay?', opts: Array.from({ length: mx + 1 }, (_, i) => ({ k: 'n', n: i, label: String(i) })) }) : { n: 0 }; this.blood(m, -q.n); k = q.n + o.e.prevX; }
        await this.use(p, o); if (o.cx) continue; if (o.h?.c) s.cu.add(o.h.c.n); if (o.e.oPress) s.oP++; if (o.e.prevRound) s.prevAll = true; if (o.e.mettle) s.mettle = 1; if (o.h?.c.dr.includes('for')) this.lastPrevFor += Math.min(k, n); n = Math.max(0, n - k);
      }
    }
    if (n <= 0) { if (n0 > 0 && s && fx !== '-') this.ui?.onFx?.('prevent'); return 0; } let soft = 0; if (agg && s && !m.ally && !s.nAg) for (const x of [...(m.att || [])]) if (x.e.agN && await this.choose(p, `Burn ${x.c.n} to treat aggravated damage as normal this combat?`, ['Burn'], { v: () => 6, none: 'No' })) { this.drop(x); agg = false; s.nAg = 1; break; } if (agg && s && !m.ally) for (const z of m.e.agN || []) if (agg && !this.zUsed(m, z, C0) && m.blood >= (z.c || 0)) { if (z.c && !await this.choose(p, `${this.name(m)}: burn ${z.c} blood to treat aggravated damage as normal?`, ['Burn'], { v: () => 6, none: 'No' })) continue; this.blood(m, -(z.c || 0)); this.zUse(m, z, C0); if (z.n && z.n < n) soft = z.n; else agg = false; if (!z.n && s) s.nAg = 1; }
    this.inf = n; if (s) { s.mbl = 1; s.hurt = (s.hurt || 0) + n; s.took = (s.took || 0) + n; } this.log(`${this.name(m)} takes ${n} damage${agg ? ' aggravated' : ''}.`, 'bad'); this.ui?.onHit?.(m, n, fx || (agg ? 'aggravated' : ''));
    if (m.ally) { m.blood -= n; if (m.blood <= 0) this.burnMin(m); return 0; }
    let lost = 0, w = s?.wound || m.torpor ? 1 : 0;
    if (soft) { lost = -this.blood(m, -soft); if (lost < soft) w = 1; n -= soft; }
    if (!agg) { lost = -this.blood(m, -n); if (lost < n) w = 1; } else for (let i = 0; i < n; i++) { if (!w) w = 1; else if (m.blood > 0) lost += -this.blood(m, -1); else { this.burnMin(m); return lost; } }
    if (w) { if (defer && s) s.wound = 1; else this.torpor(m); } return lost;
  }
  // ---------- influência
  async influence(p) {
    const i = this.turnNo; let t = i <= 3 && p.first ? i : 4; p.first = false; t += this.sum(p, 'trans') + (p.trN || 0); p.trN = 0; if (p.noTr) { t = 0; p.noTr = 0; } p.tr = t; for (const x of [...this.scs('inf')]) { await x.e.sc.inf(this, p, x); await this.check(); }
    for (let g = 0; g < 40; g++) {
      for (const u of [...p.unc]) if (u.blood >= u.c.cap && !(!u.c.modes[0].e.nonU && this.holds(p, u.c))) { await this.enter(p, u); await this.check(); await this.beat(700); }
      const o = [...this.useOpts(p, 'inf')];
      if (p.tr >= 1 && p.pool > 1) for (const u of p.unc) if (u.blood < u.c.cap && !(this.holds(p, u.c) && !u.c.modes[0].e.nonU)) o.push({ k: 'inf', un: u, ref: u.u, label: `+1 on ${u.c.n.split(',')[0]} (${u.blood}/${u.c.cap})` });
      if (p.tr >= 2) for (const u of p.unc) if (u.blood) o.push({ k: 'back', un: u, ref: u.u, label: `Return 1 from ${u.c.n.split(',')[0]} to your pool` });
      if (p.tr >= 4 && p.pool > 1 && p.crypt.length) o.push({ k: 'crypt', label: 'New vampire from your crypt (4 transfers and 1 pool)' });
      const b = p.tr >= 4 && p.pool > 1 ? p.unc.filter(u => u.c.adv && this.ready(p).some(m => m.c.n === u.c.n && !m.c.adv)) : []; for (const u of b) o.push({ k: 'merge', un: u, ref: u.u, label: `Merge advanced ${u.c.n}` });
      if (!o.length) return; const c = await this.ask(p, { q: 'influence', t: `Influence: ${p.tr} transfer${p.tr === 1 ? '' : 's'}`, opts: [...o, PASS('End influence')] }); if (c.pass) return;
      if (c.k === 'inf') { p.tr--; this.pool(p, -1); c.un.blood++; } else if (c.k === 'back') { p.tr -= 2; c.un.blood--; this.pool(p, 1); } else if (c.k === 'crypt') { p.tr -= 4; this.pool(p, -1); this.crypt1(p); this.log(`${p.name} brings a vampire from the crypt.`); }
      else if (c.k === 'merge') { p.tr -= 4; this.pool(p, -1); p.unc = p.unc.filter(u => u !== c.un); const m = this.ready(p).find(x => x.c.n === c.un.c.n); m.c = c.un.c; m.e = { ...m.e, ...c.un.c.modes[0].e }; m.merged = 1; const G2 = m.e.mg; if (G2) { for (const k in G2.e) m.e[k] = k === 'b' ? Object.entries(G2.e.b).reduce((b, [x, n]) => ({ ...b, [x]: (b[x] || 0) + n }), m.e.b || {}) : Array.isArray(G2.e[k]) ? [...(m.e[k] || []), ...G2.e[k]] : k === 'sc' ? Grammar.join(m.e.sc, G2.e.sc) : G2.e[k]; if (G2.sect) m.sect = G2.sect; if (G2.title) { m.title = G2.title; m.city = G2.city || m.city; this.titleClash(m); } } this.log(`${m.c.n} merges with the advanced version.`, 'big'); } else await this.doUse(p, c);
      await this.beat(90);
    }
  }
}
