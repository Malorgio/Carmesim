// Base de cartas: vem no pacote (data/cards.js) e, com internet, é renovada em segundo plano a cada 14 dias.
const DB = { cards: {}, list: [], names: new Map(), precons: [], date: null };
const SRC = 'https://static.krcg.org/data/vtes.json', CACHE = 'slim-4';
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/™/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^the /, '').replace(/ the$/, '');

const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open('meia-lua-solo', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const kv = async (mode, fn) => { const d = await idb(); return new Promise((ok, no) => { const q = fn(d.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };

function slim(c) {
  const pre = {};
  for (const p of c.prints) for (const o of p.occurrences) if (o.type === 'Precon' && o.bundle) pre[p.set.code + '/' + o.bundle] = (pre[p.set.code + '/' + o.bundle] || 0) + o.copies;
  return {
    id: c.id, n: c.printed_name, k: c.kind === 'Crypt', ty: c.types, x: c.text || '', cost: c.cost ? [c.cost.type[0], c.cost.value] : null, tr: !!c.trifle,
    cr: c.clan_requirement || [], dr: c.discipline_requirement?.disciplines || [], clan: c.clan || '', cap: c.capacity || 0, grp: c.group || '',
    d: c.disciplines || [], title: c.title || '', adv: !!c.advanced, img: c.url, ban: !!c.banned, v5: (c.formats || []).includes('V5'), pre, alt: (c.name_variants || []).map(v => v.name),
    r: (c.rulings || []).map(r => [(r.references || []).reduce((t, f) => t.replace(f.text, ''), r.text).trim(), (r.references || []).map(f => [f.label, f.url])])
  };
}

async function refreshDB() { const r = await fetch(SRC); if (!r.ok) throw Error('HTTP ' + r.status); const s = { at: Date.now(), list: (await r.json()).map(slim) }; try { await kv('readwrite', x => x.put(s, CACHE)); } catch { } return s; }
async function loadDB() {
  let saved = window.CARDS || null;
  try { const c = await kv('readonly', s => s.get(CACHE)); if (c && (!saved || c.at > saved.at)) saved = c; } catch { }
  if (!saved) saved = await refreshDB(); else if (Date.now() - saved.at > 14 * 864e5 && navigator.onLine) setTimeout(() => refreshDB().catch(() => { }), 8000);
  window.CARDS = null;
  DB.list = saved.list; DB.date = saved.at;
  for (const c of DB.list) {
    DB.cards[c.id] = c;
    for (const n of new Set([c.n, ...c.alt].map(norm))) { if (!n) continue; if (!DB.names.has(n)) DB.names.set(n, []); DB.names.get(n).push(c); }
  }
  buildPrecons(); await Art.load();
}

// Artes: não vão no pacote (são dos detentores dos direitos). Cada carta vista numa partida fica guardada e abre sem internet.
const Art = {
  has: new Set(), backs: { lib: 'https://static.krcg.org/card/cardbacklibrary.jpg', cry: 'https://static.krcg.org/card/cardbackcrypt.jpg' },
  async load() {
    try {
      const R = IDBKeyRange.bound('art:', 'art:￿'), ks = await kv('readonly', s => s.getAllKeys(R)), bs = await kv('readonly', s => s.getAll(R));
      ks.forEach((k, i) => { const id = k.slice(4), c = DB.cards[id], u = URL.createObjectURL(bs[i]); this.has.add(id); if (c) c.img = u; else if (this.backs[id]) document.documentElement.style.setProperty('--back-' + id, `url("${u}")`); });
    } catch { }
  },
  async keep(cards) {
    if (!navigator.onLine) return; navigator.storage?.persist?.().catch(() => { }); const q = [...Object.entries(this.backs), ...cards.map(c => [String(c.id), c.img])].filter(([k, u]) => !this.has.has(k) && /^https/.test(u)); let bad = 0;
    const work = async () => { for (let x; bad < 4 && (x = q.shift());) { this.has.add(x[0]); try { const r = await fetch(x[1]); if (!r.ok) throw 0; const b = await r.blob(); await kv('readwrite', s => s.put(b, 'art:' + x[0])); } catch { bad++; this.has.delete(x[0]); } } }; await Promise.all([work(), work(), work()]);
  }
};

const SETN = { V5: 'Fifth Edition', V5A: 'Fifth Edition', V5C: 'Fifth Edition', SV5: 'Sabbat V5' };
function buildPrecons() {
  const m = {};
  for (const c of DB.list) for (const k in c.pre) (m[k] = m[k] || []).push([c.id, c.pre[k]]);
  for (const k in m) {
    let cr = 0, li = 0; const clans = {};
    for (const [id, n] of m[k]) { const c = DB.cards[id]; if (c.k) { cr += n; clans[c.clan] = (clans[c.clan] || 0) + n; } else li += n; }
    if (cr !== 12 || li < 60 || li > 90) continue;
    const set = k.split('/')[0], b = k.split('/')[1], clan = Object.entries(clans).sort((a, b) => b[1] - a[1])[0];
    const name = clan[1] >= 7 ? clan[0] : (b.startsWith('P') && b.length > 4 ? 'Path of ' + b.slice(1) : clan[0] + ' and allies');
    DB.precons.push({ id: 'pre:' + k, name, clan: clan[0], set, tag: SETN[set] || set, main: !!SETN[set], pre: true, cards: Object.fromEntries(m[k]) });
  }
  DB.precons.sort((a, b) => (b.main - a.main) || a.tag.localeCompare(b.tag) || a.name.localeCompare(b.name));
}

// ---------- decks ----------
const Decks = {
  all() { try { return JSON.parse(localStorage.getItem('ml-decks') || '[]'); } catch { return []; } },
  save(d) { const l = this.all().filter(x => x.id !== d.id); l.unshift(d); localStorage.setItem('ml-decks', JSON.stringify(l)); },
  del(id) { localStorage.setItem('ml-decks', JSON.stringify(this.all().filter(x => x.id !== id))); },
  get(id) { return this.all().find(d => d.id === id) || DB.precons.find(d => d.id === id); },
  split(d) { const cr = [], li = []; for (const id in d.cards) { const c = DB.cards[id]; if (c) (c.k ? cr : li).push([c, d.cards[id]]); } cr.sort((a, b) => b[1] - a[1] || b[0].cap - a[0].cap); li.sort((a, b) => a[0].ty[0].localeCompare(b[0].ty[0]) || a[0].n.localeCompare(b[0].n)); return { cr, li, nc: cr.reduce((s, x) => s + x[1], 0), nl: li.reduce((s, x) => s + x[1], 0) }; },
  check(d) {
    const { cr, nc, nl, li } = this.split(d), e = [];
    if (nc < 12) e.push(`The crypt has ${nc} cards; the minimum is 12.`);
    if (nl < 60 || nl > 90) e.push(`The library has ${nl} cards; it needs 60 to 90.`);
    const g = [...new Set(cr.map(([c]) => c.grp).filter(g => /\d/.test(g)).map(g => +g.replace(/\D/g, '')))].sort((a, b) => a - b);
    if (g.length > 2 || (g.length === 2 && g[1] - g[0] > 1)) e.push(`Groups ${g.join(', ')}: the crypt allows only one group or two consecutive ones.`);
    const b = [...cr, ...li].filter(([c]) => c.ban).map(([c]) => c.n); if (b.length) e.push('Banned in tournaments: ' + b.join(', ') + '.');
    return e;
  },
  playable(d) { const s = this.split(d); return s.nc >= 4 && s.nl >= 10; },
  // Aceita texto do Lackey, VDB, TWD, Amaranth, e linhas "4x Nome".
  parse(txt) {
    const cards = {}, miss = []; let name = '';
    for (let l of txt.split(/\r?\n/)) {
      l = l.trim(); if (!l) continue;
      const dn = l.match(/^deck name\s*:\s*(.+)/i); if (dn) { name = dn[1]; continue; }
      if (/^(crypt|library|master|action|combat|reaction|equipment|ally|allies|retainer|event|political|power|conviction)\b[^:]*[(:\[]/i.test(l) && !/^\d/.test(l)) continue;
      const m = l.match(/^-?\s*(\d{1,2})\s*x?\s+(.+)$/i); if (!m) continue;
      const c = this.find(m[2]); if (c) cards[c.id] = (cards[c.id] || 0) + +m[1]; else miss.push(m[2]);
    }
    return { name, cards, miss };
  },
  find(s) {
    const g = (s.match(/\(?g(\d+)\)?/i) || s.match(/:\s*(\d+)\s*$/) || [])[1], adv = /\badv\b/i.test(s);
    let t = s.split(/\t|\s{2,}|\s--\s/)[0].replace(/\((g\d+|adv|g\d+ adv)\)/ig, ''), w = norm(t).split(' ');
    for (let i = w.length; i > 0; i--) {
      const r = DB.names.get(w.slice(0, i).join(' ')); if (!r) continue;
      if (i < w.length && i < 2 && w.length - i > 6 && !/\d/.test(s)) continue;
      return r.find(c => (!g || c.grp === 'G' + g) && c.adv === adv) || r.find(c => c.adv === adv) || r[0];
    }
    return null;
  },
  text(d) { const s = this.split(d); return `Deck Name: ${d.name}\n\nCrypt (${s.nc})\n` + s.cr.map(([c, n]) => `${n}x ${c.n}${c.adv ? ' (ADV)' : ''} (${c.grp})`).join('\n') + `\n\nLibrary (${s.nl})\n` + s.li.map(([c, n]) => `${n}x ${c.n}`).join('\n'); }
};
