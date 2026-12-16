// Autosave. A match is its seed, its decks and the choices you made: replaying them rebuilds the exact table.
// The engine stays the only source of truth, and a save that no longer fits is discarded instead of loaded.
const SAVEV = 3;
const ADJ = {
  pool(g, i, n) { const p = g.ps[i]; p.pool = Math.max(0, p.pool + n); g.log(`Manual change: ${p.name} is at ${p.pool} pool.`, 'warn'); },
  blood(g, u, n) { const m = g.find(u); if (m) m.blood = Math.max(0, m.blood + n); }, lock(g, u) { const m = g.find(u); if (m) m.locked = !m.locked; }, torpor(g, u) { const m = g.find(u); if (m) m.torpor ? m.torpor = false : g.torpor(m); }, burn(g, u) { const m = g.find(u); if (m) g.burnMin(m); }
};
const Save = {
  cur: null, rp: null, key: () => 'cr-save:' + (Gate.me?.name || ''),
  begin(seats, first, seed) { this.cur = { v: SAVEV, at: Date.now(), seed, first, seats: seats.map(s => ({ name: s.name, dk: s.dk, bot: s.bot, lvl: s.lvl, deck: { id: s.deck.id, name: s.deck.name, cards: s.deck.cards } })), picks: [], ops: [], round: 1 }; },
  peek() {
    const d = store.get(this.key(), null); if (d === null) return null;
    try { if (d.v !== SAVEV || !Array.isArray(d.picks) || !Array.isArray(d.ops) || !(d.seats.length > 1) || !Number.isInteger(d.seed) || !(d.first >= 0 && d.first < d.seats.length) || !d.seats.every(s => s.name && Object.keys(s.deck.cards).every(i => DB.cards[i]))) throw 0; return d; } catch { this.clear(); this.bad = 1; return null; }
  },
  write() { const c = this.cur; if (!c || this.rp || !c.picks.length) return; c.at = Date.now(); c.round = G?.round || c.round; c.pool = G?.ps[0]?.pool; store.set(this.key(), c); },
  clear() { try { localStorage.removeItem(this.key()); } catch { } },
  on() { return this.cur && G && !Cena.on && G.sv === this.cur; },
  pick(q, o) { if (!this.on() || this.rp) return; this.cur.picks.push([q.q, q.opts.indexOf(o)]); this.write(); },
  op(n, ...v) { if (Net.on) return Net.op(n, ...v); ADJ[n](G, ...v); if (this.on()) { this.cur.ops.push([this.cur.picks.length, n, ...v]); this.write(); } },
  // During a replay every question is answered from the list; the first one past the end goes back to the player.
  next(p, q) {
    const c = this.cur, r = this.rp; for (const [at, n, ...v] of c.ops) if (at === r.i) ADJ[n](r.g, ...v);
    if (r.i >= c.picks.length) { this.rp = null; r.ok(); return null; } const [k, i] = c.picks[r.i++], o = q.opts[i]; if (k !== q.q || !o) { const e = Error('This save no longer matches the rules.'); r.no(e); throw new GameOver(); } return o;
  }
};
