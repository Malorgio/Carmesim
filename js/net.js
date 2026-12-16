// Server session and online tables. The server keeps accounts and an ordered list of decisions; the rules stay in engine.js.
// Every player runs the same match from the same seed and answers each question from that list, so all tables stay equal.
const NETERR = {
  net: 'The server did not answer. Check your connection and try again.', session: 'Your session ended. Sign in again.', slow: 'Too many attempts. Wait 15 minutes and try again.', login: 'Wrong login or password.', suspended: 'This account is suspended.', key: 'This key does not open any door. Check each letter.',
  taken: 'That login is in use.', displaytaken: 'That display name is in use.', display: 'Use 2 to 24 characters.', password: 'Use 8 to 64 characters, different from your login and from the old password.', old: 'The current password is wrong.', oath: 'Accept the legacy to go on.', founder: 'A founder cannot be erased.', complete: 'The lineage is complete.',
  notable: 'No table with that code.', version: 'That table uses another version of the game. Update Carmesim on both sides.', deck: 'This deck cannot be used online.', started: 'That match already started.', table: 'That table changed. Try again.', full: 'That table is full.', alone: 'Invite at least one person before starting.', toomany: 'You already host 5 tables. Close one first.', present: 'That player is back.', target: 'Choose another member.', reason: 'Write the reason, 3 to 200 characters.', admin: 'Only an administrator can do this.', over: 'That match is over.', away: 'A bot holds your seat now. Come back from the Online page.'
};
const netErr = r => NETERR[r?.error] || 'Something went wrong on the server. Try again.';
const Net = {
  i: 0, on: null, me: null, tk: null, complete: false, off: false, lob: null, msg: '', BOT: {},
  get ready() { return !!SERVER.url; },
  async rpc(fn, o = {}, auth = true) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000), tk = this.tk; let r;
    try { const x = await fetch(`${SERVER.url}/rest/v1/rpc/cr_${fn}`, { method: 'POST', signal: c.signal, headers: { apikey: SERVER.key, 'Content-Type': 'application/json', ...(/^eyJ/.test(SERVER.key) ? { Authorization: 'Bearer ' + SERVER.key } : {}) }, body: JSON.stringify(auth ? { p_token: tk, ...o } : o) }); r = await x.json(); if (!x.ok) { console.warn(fn, r?.message || x.status); r = { error: x.status >= 500 ? 'net' : 'server' }; } } catch { r = { error: 'net' }; } clearTimeout(t);
    this.off = r?.error === 'net'; if (auth && r?.error === 'session' && tk && tk === this.tk) this.expire(); return r;
  },
  // ---- session
  keep(tk, me) { this.tk = tk; this.me = me; try { (Gate.keep ? localStorage : sessionStorage).setItem('cr-tk', JSON.stringify({ tk, me })); } catch { } this.adopt(me); },
  // Saves, record and preferences stay on this device under the login, as before; the name shown comes from the server.
  adopt(me) { const n = Object.keys(Gate.all).find(n => n.toLowerCase() === me.login.toLowerCase()) || me.login, done = Gate.use(n); Gate.save({ disp: me.display, crest: me.crest }); return done; },
  fresh(me) { this.me = me; for (const s of [localStorage, sessionStorage]) try { const d = JSON.parse(s.getItem('cr-tk')); if (d?.tk === this.tk) s.setItem('cr-tk', JSON.stringify({ tk: this.tk, me })); } catch { } Gate.save({ disp: me.display, crest: me.crest }); },
  drop() { this.tk = this.me = this.lob = null; for (const s of [localStorage, sessionStorage]) try { s.removeItem('cr-tk'); } catch { } },
  expire() { this.drop(); if (G && Net.on) A.quit(); if (G) return; this.msg = NETERR.session; modal = null; Gate.go('login'); },
  // A known player enters at once; the session is checked behind the menu and a server out of reach does not lock anyone out of the bots.
  boot() {
    if (!this.ready) return; Gate.step = 'login'; let d = null; for (const s of [localStorage, sessionStorage]) try { d ||= JSON.parse(s.getItem('cr-tk')); } catch { }
    if (d?.tk && d.me) { this.tk = d.tk; this.me = d.me; Gate.step = this.adopt(d.me) ? 'hub' : 'line'; this.rpc('me').then(r => { if (r.me) { this.fresh(r.me); this.complete = r.complete; if (!G && !Key.on && Gate.ready) render(); } }); }
    else this.rpc('door', {}, false).then(r => { if (!r.error) { this.complete = r.complete; if (Gate.ready && Gate.step && !Key.on && !Rite.on) render(); } });
  },
  async signIn(n, pw) { if (!n.trim()) return Gate.err('Enter your login.'); if (!pw) return Gate.err('Enter your password.', 'pw'); Gate.busy = true; const r = await this.rpc('login', { p_login: n, p_pw: pw }, false); Gate.busy = false; if (r.error) return Gate.err(netErr(r), 'pw'); this.msg = ''; Gate.show = false; this.keep(r.token, r.me); Gate.leave(() => Gate.go(Gate.me.done ? 'hub' : 'line')); },
  signOut() { this.rpc('logout'); this.drop(); },

  // ---- lobby
  deck() { const d = Decks.get(S.deck); return d && { name: d.name.slice(0, 120), cards: d.cards }; },
  async lobby() { clearTimeout(this.lt); if (!this.me || S.view !== 'online' || G || Gate.step) return; const r = await this.rpc('tables'), was = JSON.stringify(this.lob); if (S.view !== 'online' || G || Gate.step) return; if (!r.error) { const go = this.lob && r.mine.find(t => t.state === 'playing' && this.lob.mine.some(x => x.id === t.id && x.state === 'open')); this.lob = r; if (go) return this.enter(go.id); } if (JSON.stringify(this.lob) !== was || r.error) render(); this.lt = setTimeout(() => this.lobby(), document.hidden ? 15000 : 3500); },
  async act(fn, o) { const r = await this.rpc(fn, o); this.say = r.error ? netErr(r) : ''; if (r.error) { render(); return null; } await this.lobby(); return r; },
  bots(t) { const used = new Set(t.seats.map(s => s.name.toLowerCase())), names = BOTN.map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(n => !used.has(n.toLowerCase())), ds = DB.precons.filter(d => d.main && Decks.playable(d)).map(d => [Math.random(), d]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return Array.from({ length: t.size - t.seats.length }, (_, i) => ({ name: names[i], deck: { name: ds[i % ds.length].name, cards: ds[i % ds.length].cards } })); },

  // ---- match
  async enter(id) {
    if (this.busy) return; this.busy = 1; this.lob = null; const no = r => { this.busy = 0; this.say = netErr(r); S.view = 'online'; Gate.step = Gate.was = null; render(); }; let v = await this.rpc('sync', { p_table: id, p_from: -1 }); if (v.error) return no(v); if (v.ver !== VERSION) return no({ error: 'version' });
    const me = v.seats.find(s => s.me); if (v.state === 'over') return no({ error: 'over' });
    for (let n = v.moves, t = 0; me.bot && t < 8; t++) { const r = await this.rpc('move', { p_table: id, p_n: n, p_kind: 'back', p_d: {} }); if (!r.error || r.error === 'table') break; if (r.error !== 'behind') return no(r); v = await this.rpc('sync', { p_table: id, p_from: -1 }); if (v.error) return no(v); n = v.moves; }
    const seats = v.seats.map(s => ({ name: s.name, dk: s.deck.name, deck: { id: 'net' + s.i, ...s.deck }, bot: !s.human, lvl: v.lvl })); if (seats.some(s => Object.keys(s.deck.cards).some(c => !DB.cards[c]))) return no({ error: 'deck' });
    labRun = null; await new Promise(r => setTimeout(r, 60)); const on = this.on = { id, i: me.i, at: 0, log: [], seats: v.seats, idle: 0, wait: null, choice: null }; this.i = me.i; if (!await this.pull(on)) { this.on = null; this.i = 0; return no({ error: 'net' }); }
    this.busy = 0; this.say = ''; Gate.step = Gate.was = null; Save.rp = on.log.length ? { net: 1 } : null; this.tick(on); Sound.emit('fx', { kind: 'door' }); return play(seats, v.first, v.seed);
  },
  async pull(on) {
    for (; ;) { const r = await this.rpc('sync', { p_table: on.id, p_from: on.log.length }); if (on !== this.on) return false; on.lost = !!r.error; if (r.error) { draw(); return false; } on.seats = r.seats; on.idle = r.idle; on.st = r.state; let k = 0; for (const m of r.moves) if (m.n === on.log.length) { on.log.push(m); k++; } if (k) on.wake?.(); if (r.moves.length < 2000) return true; }
  },
  tick(on) { clearTimeout(on.t); on.t = setTimeout(async () => { if (on !== this.on) return; await this.pull(on); if (on !== this.on) return; if (on.wait) draw(); if (!G?.over) this.tick(on); }, document.hidden ? 5000 : on.wait && on.wait.i !== on.i ? 900 : 3000); },
  // Adds one decision at the end of the list. Someone else may have been faster: read theirs first, then try again.
  async post(on, k, d) { const r = await this.rpc('move', { p_table: on.id, p_n: on.log.length, p_kind: k, p_d: d }); if (on !== this.on) return false; if (!r.error) { if (r.n === on.log.length) { on.log.push({ n: r.n, s: k === 'away' ? d.i : on.i, k, d }); on.wake?.(); } else await this.pull(on); return true; } if (r.error === 'net') { on.lost = true; draw(); await new Promise(z => setTimeout(z, 1800)); } await this.pull(on); return r.error; },
  sum: g => `${g.logs.length}.${g.turnNo}.${g.ps.map(p => `${p.pool}/${p.hand.length}/${p.ready.length}`).join('.')}`,
  async ask(p, q) {
    const on = this.on, g = G; on.wait = p; on.choice = null; let open = false;
    const close = () => { on.wait = null; on.wake = null; if (open && Q?.q === q.q && Q.p === p) { Q = null; UI.arm = null; sel = null; Sound.duck(false); } };
    for (; ;) {
      if (g.stop || on !== this.on) throw new GameOver();
      while (on.at < on.log.length) { const o = this.take(g, on, on.log[on.at++], p, q); if (o) { close(); return o === this.BOT ? Bot.pick(g, p, q) : o; } }
      if (Save.rp) { Save.rp = null; UI.read = 0; UI.shown = {}; UI.stack = []; AudioManager.scene(); draw(); }
      if (p.i === on.i) {
        if (on.choice) { const e = await this.post(on, 'pick', [q.q, q.opts.indexOf(on.choice), this.sum(g)]); if (['over', 'away', 'notable', 'session'].includes(e) && on.at === on.log.length) { on.gone = true; draw(); await new Promise(r => { on.wake = r; }); } continue; }
        if (!open) { open = true; UI.ask1(p, q).then(o => { if (open && on.wait === p) { on.choice = o; on.wake?.(); } }); }
      }
      draw(); if (on.at === on.log.length && !on.choice) await new Promise(r => { on.wake = r; });
    }
  },
  take(g, on, m, p, q) {
    const s = g.ps[m.s]; if (!s) return null; if (m.k === 'away') { s.bot = true; g.log(`${s.name} left the table. A bot plays for them.`, 'warn'); return s === p ? this.BOT : null; } if (m.k === 'back') { s.bot = false; g.log(`${s.name} is back at the table.`, 'warn'); return null; }
    if (m.k === 'op') { const [n, ...v] = m.d; if (Object.hasOwn(ADJ, n) && v.every(Number.isInteger) && (n !== 'pool' || g.ps[v[0]])) { g.log(`Manual change by ${s.name}: ${n === 'pool' ? 'pool' : n === 'blood' ? 'blood' : n}.`, 'warn'); ADJ[n](g, ...v); } return null; }
    if (s !== p) return null; const [k, i, h] = m.d, o = q.opts[i]; if (k !== q.q || !o || h !== this.sum(g)) { this.split(); throw new GameOver(); } return o;
  },
  async op(...d) { const on = this.on; for (let t = 0; t < 6 && on === this.on; t++) { const r = await this.post(on, 'op', d); if (r === true) return; if (r !== 'behind' && r !== 'net') return; } },
  // Two games that disagree must stop: going on would show each player a different match.
  split() { Save.rp = null; const on = this.on; setTimeout(() => { if (this.on === on) { G && (G.stop = true); modal = () => sheet('<h2>The tables no longer match</h2><p class="sub">Your game and the others reached different results, so this match cannot go on here. Check that everyone uses the same version of Carmesim.</p><div class="row"><button class="btn pri" data-a="quit">Main Menu</button></div>'); draw(); } }); },
  // What a card lets one player see is written only in that player's log.
  veil(l) { if (!this.on || !G) return; const t = l.t, r = /( looks at the hand of [^:]+| sees (?:the top of|in the hand|the hand)[^:]*):/.exec(t), u = / sees (.+) in the uncontrolled region of /.exec(t); if (!r && !u) return; const w = G.ps.find(p => t.startsWith(p.name + ' ')) || G.ps.find(p => [...p.ready, ...p.ready.flatMap(m => m.att), ...p.perms].some(m => t.startsWith(G.name(m)) || t.startsWith(m.c?.n))); if (w?.i === this.i) return; l.t = r ? t.slice(0, r.index + r[0].length - 1) + '.' : t.replace(u[1], 'a card'); },
  panel() {
    const on = this.on; if (!on || !G || G.over || Q) return ''; if (on.gone) return Table.ribbon('Your seat is taken', '<button class="opt main" data-a="quit">Main Menu</button>', 'The match ended or a bot holds your seat. You can return from the Online page.'); if (on.lost) return Table.ribbon('Connection lost', '', 'Trying again. The match waits for you.'); const p = on.wait; if (on.choice) return Table.ribbon('Sending your decision', '', ''); if (!p || p.i === on.i) return '';
    const s = on.seats.find(s => s.i === p.i), aw = s && (s.quiet > 60 || on.idle > 300); return Table.ribbon(`Waiting for ${p.name}`, aw ? `<button class="opt" data-a="netaway" data-v="${p.i}">Let a Bot Play for ${esc(p.name)}</button>` : '', s?.quiet > 20 ? `No sign of ${esc(p.name)} for ${s.quiet} seconds.` : '');
  },
  finish(g) { const on = this.on; clearTimeout(on.t); this.rpc('finish', { p_table: on.id, p_result: { winner: g.winner?.name || null, rounds: g.round, vp: g.ps.map(p => p.vp) } }); },
  stop() { const on = this.on; if (!on) return; this.on = null; this.i = 0; clearTimeout(on.t); on.wake?.(); }
};

function vOnline() {
  const L = Net.lob, d = Decks.get(S.deck), opt = allDecks().filter(d => Decks.playable(d)).map(x => `<option value="${esc(x.id)}" ${x.id === S.deck ? 'selected' : ''}>${esc(x.name)}${x.pre ? ' · ' + esc(x.tag) : ''}</option>`).join(''), o = S.on ||= { size: 4, lvl: 1 };
  const card = t => { const me = t.seats.some(s => s.me), free = t.size - t.seats.length, op = t.state === 'open'; return `<article class="glass pad stack tb"><div class="row"><h2>${op ? (t.host ? 'Your table' : `Table of ${esc(t.hostName)}`) : 'Match in progress'}</h2><span class="sp"></span>${op ? `<span class="tcode" aria-label="Table code">${esc(t.code)}</span><button class="btn" data-a="netcopy" data-v="${esc(t.code)}">Copy Code</button>` : ''}</div><ul class="tbs">${t.seats.map(s => `<li class="${s.me ? 'me' : ''}"><b>${esc(s.name)}</b><small>${s.human ? esc(s.deck?.name || '') : 'Bot'}${s.human && s.bot ? ', a bot holds the seat' : ''}</small></li>`).join('')}${op ? `${t.invited.map(n => `<li class="inv"><b>${esc(n)}</b><small>Invited</small></li>`).join('')}${Array.from({ length: Math.max(0, free - t.invited.length) }, () => '<li class="free"><b>Free seat</b><small>A bot sits here if nobody comes</small></li>').join('')}` : ''}</ul>
    <div class="row">${op ? `${t.host ? `<button class="btn pri" data-a="netstart" data-v="${t.id}" ${t.seats.length < 2 ? 'disabled' : ''}>Start Match</button>` : '<span class="sub">The host starts the match.</span>'}${free ? `<button class="btn" data-a="netinv" data-v="${t.id}">Invite Members</button>` : ''}<span class="sp"></span><button class="btn bad" data-a="netleave" data-v="${t.id}">${t.host ? 'Close Table' : 'Leave Table'}</button>` : `<button class="btn pri" data-a="netenter" data-v="${t.id}">Return to the Table</button><span class="sp"></span><button class="btn bad" data-a="netleave" data-v="${t.id}">Give My Seat to a Bot</button>`}</div>${op && t.host && t.seats.length < 2 ? '<p class="small">You need at least one other person to start.</p>' : ''}</article>`; };
  return `<header class="top"><h1>Online</h1><p class="sub">Open a table, send its code, and play with members of the lineage. Bots take the empty seats.</p></header><div class="two"><section class="stack" style="gap:20px">${Net.say ? `<p class="note" role="alert">${esc(Net.say)}</p>` : ''}${!L ? `<div class="glass pad"><p class="sub">${Net.off ? NETERR.net : 'Looking for your tables.'}</p></div>` : `${L.invites.map(t => `<article class="glass pad row inviteb"><div><h2>${esc(t.by)} invites you</h2><p class="sub">${t.seats.length} of ${t.size} seats taken</p></div><span class="sp"></span><button class="btn pri" data-a="netjoin" data-v="${esc(t.code)}">Take a Seat</button><button class="btn" data-a="netleave" data-v="${t.id}">Decline</button></article>`).join('')}${L.mine.map(card).join('') || (L.invites.length ? '' : '<div class="glass pad stack empt"><h2>No table yet</h2><p class="sub">Open one, or type the code someone sent you.</p></div>')}`}</section>
  <aside class="glass pad stack sticky" style="gap:18px"><div class="field"><label for="ndeck">Your deck</label><select id="ndeck" data-c="ndeck">${opt}</select></div><h2>Join a table</h2><form class="row" data-f="netcode" novalidate><input type="text" id="ncode" maxlength="6" placeholder="Code" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Table code" style="flex:1 1 120px;width:auto;text-transform:uppercase"><button class="btn" type="submit">Join</button></form>
  <h2>Open a table</h2><div class="field"><span class="lab">Seats</span>${seg('nsize', [2, 3, 4, 5].map(n => [n, n]), o.size)}</div><div class="field"><span class="lab">Level of the bots that fill it</span>${seg('nlvl', LEVELS.map((l, i) => [i, l.n]), o.lvl)}</div><button class="btn pri" data-a="netnew" ${d && Decks.playable(d) ? '' : 'disabled'}>Open Table</button></aside></div>`;
}
const mInvite = id => () => { const t = Net.lob?.mine.find(t => t.id === id), l = Net.lob?.members || []; if (!t) return ''; return sheet(`<h2>Invite members</h2><p class="sub">The invitation appears on their Online page. The code <b class="tcode">${esc(t.code)}</b> also works.</p><ul class="mem">${l.map(m => { const at = t.seats.some(s => s.name === m.name), iv = t.invited.includes(m.name); return `<li><i class="dotp ${m.here ? 'on' : ''}" aria-hidden="true"></i><b>${esc(m.name)}</b><small>${m.here ? 'Online now' : 'Away'}</small><span class="sp"></span>${at ? '<small>Seated</small>' : iv ? '<small>Invited</small>' : `<button class="btn" data-a="netsend" data-v="${t.id},${m.id}">Invite</button>`}</li>`; }).join('') || '<li><span class="sub">No other member has joined yet. Share your Progeny Key first.</span></li>'}</ul><div class="row"><button class="btn pri" data-a="close">Done</button></div>`); };
Object.assign(A, {
  netback: () => { A.quit(); A.online(); }, online: () => { Gate.step = Gate.was = null; Net.say = ''; A.view('online'); }, nsize: v => { S.on.size = +v; render(); }, nlvl: v => { S.on.lvl = +v; render(); },
  netnew: () => Net.act('table_new', { p_size: S.on.size, p_lvl: S.on.lvl, p_deck: Net.deck(), p_ver: VERSION }), netjoin: async v => { if (await Net.act('table_join', { p_code: v, p_deck: Net.deck(), p_ver: VERSION })) { const i = $('#ncode'); if (i) i.value = ''; const t = Net.lob?.mine.find(t => t.code === v.trim().toUpperCase() && t.state === 'playing'); if (t) Net.enter(t.id); } },
  netleave: v => Net.act('table_leave', { p_table: v }), netinv: v => { modal = mInvite(v); render(); }, netsend: v => { const [t, a] = v.split(','); Net.act('invite', { p_table: t, p_account: a }); }, netenter: v => Net.enter(v),
  // Someone may sit down while the host presses Start, so the seats are read again right before.
  netstart: async v => { for (let i = 0; i < 3; i++) { const l = await Net.rpc('tables'), t = l.mine?.find(t => t.id === v); if (!t) { Net.say = netErr(l.error ? l : { error: 'notable' }); return render(); } const r = t.state === 'playing' ? t : await Net.rpc('table_start', { p_table: v, p_bots: Net.bots(t) }); if (r.error === 'table') continue; if (r.error) { Net.say = netErr(r); return render(); } if (!G) Net.enter(v); return; } },
  netcopy: async (v, b) => { try { await navigator.clipboard.writeText(v); b.textContent = 'Copied'; } catch { b.textContent = v; } }, netaway: v => Net.post(Net.on, 'away', { i: +v }), netquit: async () => { const on = Net.on; A.quit(); if (on) { await Net.rpc('table_leave', { p_table: on.id }); } }
});
document.addEventListener('change', e => { if (e.target.dataset?.c === 'ndeck') { S.deck = e.target.value; saveCfg(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && Net.on) Net.pull(Net.on); else if (!document.hidden && S.view === 'online') Net.lobby(); });
