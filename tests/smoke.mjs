// Full games between bots: none may break or end with invalid VP, pool or blood.
// Deterministic on purpose: fixed seeds and a deck rotation covering every precon,
// so a failure in CI reproduces locally with the same seed instead of flaking.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const rd = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = ['data/cards.js', 'js/data.js', 'js/twd.js', 'js/parser.js', 'js/engine.js', 'js/bots.js', 'js/cards.js', 'js/vampires.js', 'js/precons.js', 'js/grammar.js'].map(rd).join('\n;\n') + `
;globalThis.__go = async n => {
  await loadDB(); const pool = DB.precons.filter(d => Decks.playable(d)); let bad = 0, rounds = 0;
  for (let i = 0; i < n; i++) {
    rnd = seeded((i + 1) * 2654435761 >>> 0);
    const k = 2 + i % 4, decks = Array.from({ length: k }, (_, j) => pool[(i * 7 + j * 13) % pool.length]);
    const g = new Game(decks.map((deck, j) => ({ name: 'P' + j, bot: true, lvl: 1, deck })), { maxRounds: 40 });
    try { await g.run(i % k); rounds += g.round; const vp = g.ps.reduce((a, p) => a + p.vp, 0); if (g.round <= 40 && Math.abs(vp - k) > .01) throw Error('VP ' + vp + '/' + k); for (const p of g.ps) { if (isNaN(p.pool)) throw Error('pool NaN'); for (const m of p.ready) if (!(m.blood >= 0)) throw Error('blood ' + m.c.n); } }
    catch (e) { bad++; console.error('seed', i + 1, 'decks', decks.map(d => d.name).join(' | ')); console.error(e); }
  }
  rnd = Math.random;
  return { cards: DB.list.length, decks: pool.length, games: n, rounds, bad };
};`;
const ctx = vm.createContext({ console, setTimeout, clearTimeout, performance, structuredClone, URL, Blob, navigator: { onLine: false }, localStorage: { getItem: () => null, setItem() { } } });
ctx.window = ctx; vm.runInContext(src, ctx);
const r = await ctx.__go(60); console.log(r); if (r.bad || r.cards < 4000) process.exit(1);
