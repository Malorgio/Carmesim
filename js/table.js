// Mesa: lê o estado do motor (G) e a pergunta aberta (Q). Não altera regras; só desenha, anima e devolve a opção escolhida.
const PHASES = [['destravar', 'Unlock'], ['mestre', 'Master'], ['servos', 'Minion'], ['influência', 'Influence'], ['descarte', 'Discard']];
// Phase marks: one thin line on a 32 grid, the same hand as the section marks.
const PHI = {
  destravar: '<path d="M8 14.500H24V21C24 25.500 20.500 27.500 16 29.500 11.500 27.500 8 25.500 8 21ZM11.500 14.500V8.500A4.500 4.500 0 0 1 20.300 7M16 19V23.500"/>',
  mestre: '<path d="M6.500 23.500 4 9.500 10.500 14.500 16 5.500 21.500 14.500 28 9.500 25.500 23.500ZM7 28H25"/>',
  servos: '<path d="M16 2.500 18.800 7.500V19.500H13.200V7.500ZM9 19.500H23M16 19.500V28.500"/>',
  'influência': '<path d="M16 3C21 10 24.500 14.500 24.500 19.500A8.500 8.500 0 0 1 7.500 19.500C7.500 14.500 11 10 16 3ZM12 20A4 4 0 0 0 15.500 24"/>',
  descarte: '<path d="M8 17V3.500H24V17M16 9.500V28M10 22 16 28.500 22 22"/>',
  pre: '<path d="M3 16C7.500 9.500 12 7.500 16 7.500S24.500 9.500 29 16C24.500 22.500 20 24.500 16 24.500S7.500 22.500 3 16Z"/><circle cx="16" cy="16" r="3.800"/>',
  range: '<path d="M11 9 4 16 11 23M21 9 28 16 21 23M4 16H28"/>',
  strike: '<g transform="rotate(45 16 16)"><path d="M16 1.500 18.800 6.500V20H13.200V6.500ZM9 20H23M16 20V30"/></g>',
  damage: '<path d="M4 8.500C10 12.500 22 12.500 28 8.500M8 10.500 11 24 14.200 11.500M17.800 11.500 21 24 24 10.500"/>',
  press: '<path d="M7 6 17 16 7 26M16 6 26 16 16 26"/>'
}, phIcon = k => `<svg class="ni" viewBox="0 0 32 32" aria-hidden="true">${PHI[k] || PHI.servos}</svg>`;
const CPH = [['pre', 'Before range'], ['range', 'Range'], ['strike', 'Strike'], ['damage', 'Damage'], ['press', 'Press']];
const AIMQ = ['target', 'mtarget', 'feed', 'victim', 'titleTo'], WATCH = ['block', 'vote', 'bleedReact', 'raiseInt', 'raiseSt', 'delay', 'obey'];
const READ = { line: 620, char: 26, turn: 900, think: 850, cap: 5200 }, PACED = new Set(['action', 'block', 'strike', 'vote', 'bleedReact', 'master', 'raiseInt', 'raiseSt', 'man', 'press', 'influence', 'discardPhase', 'bleedMod']);
const UI = {
  stack: [], held: {}, log: false, auto: null,
  onLog(l) { Net.veil(l); if (Save.rp) return; const fx = /goes to torpor/.test(l.t) ? 'torpor' : /diablerizes/.test(l.t) ? 'diablerie' : /^Rescue|rescues|leaves torpor/i.test(l.t) ? 'rescue' : /gains \d+ (pool|blood)/.test(l.t) ? 'blood' : ''; if (fx) Sound.emit('fx', { kind: fx }); if (G && Motion.on()) { const el = m => m && (Table.slot('c' + m.u) || Table.slot(m.u)); if (fx === 'torpor') Motion.torpor(el(G.ps.flatMap(p => p.ready).find(m => l.t.startsWith(G.name(m) + ' ')))); if (/ blocks\.$/.test(l.t) && G.a?.blocker) Sound.emit('fx', { kind: 'block' }); if (/ blocks\.$/.test(l.t) && G.a?.blocker) Motion.clash(el(G.a.m), el(G.a.blocker)); } if (G && !Cena.on && l.t.startsWith(G.ps[Net.i].name + ' is ousted')) setTimeout(() => { if (G && !G.over && !G.ps[Net.i].bot) { modal = mOut; draw(); } }, 900); if (l.cls && l.cls !== 'card' && l.cls !== 'turn') UI.say = l; if (l.cls !== 'warn') UI.read = Math.min(READ.cap, (UI.read || 0) + (l.cls === 'turn' ? READ.turn : READ.line + l.t.length * READ.char)); if (l.cls === 'turn') { const me = G?.ps[Net.i]; Sound.emit('ui', { kind: me && !me.bot && l.t.startsWith(me.name + "'s") ? 'myturn' : 'phase' }); } },
  onCard(c, p, r, m) {
    UI.last = c; const lg = G.logs.at(-1); if (lg && lg.t.includes(c.n)) lg.c = c.id; const k = G.a || 't' + G.turnNo + G.phase; if (k !== UI.sk) { UI.sk = k; UI.stack = []; } UI.stack.push({ c, by: m ? G.name(m) : p.name, id: ++UI.n || (UI.n = 1), side: G.cb ? (m && m === G.cb.S[1]?.m ? 'r' : 'l') : G.a && p !== G.a.p ? 'r' : 'l', re: r?.k === 'R', d: r?.req?.reduce((b, q) => (!b || q[1] > b[1] ? q : b), null), tx: r ? brief(r.e, r.k) : '' }); if (Save.rp) return; Sound.emit('paper', { kind: r?.k === 'R' ? 'reaction' : r?.k === 'AM' ? 'modifier' : 'play' });
    const d = r?.req?.reduce((b, q) => (!b || q[1] > b[1] ? q : b), null); if (d?.[1] > 1) Sound.emit('fx', { kind: 'whisper' }); if (d && Motion.on()) { const el = Table.slot('c' + m?.u) || Table.slot(m?.u); if (el) Motion.seal(el, d[0], d[1] > 1, m.sect); }
  },
  onFx(kind) { if (!Save.rp) Sound.emit('fx', { kind }); },
  onHit(x, n, fx) {
    if (Save.rp) return;
    if (!Motion.on()) { UI.flash = x; return; }
    if (x.hand) { const a = G.a, i = x.i, from = a && (Table.slot('c' + a.m.u) || Table.slot(a.m.u)), to = Table.med(i); if (!to) return; UI.held[i] = (UI.held[i] ?? x.pool + n); const tk = UI.tk = {}; (a && a.p.i !== Net.i ? Motion.flow(from && Motion.mid(from), Motion.mid(to), n) : Promise.resolve()).then(() => { delete UI.held[i]; UI.shown[i] = G?.ps[i]?.pool; Motion.impact(Table.med(i), '−' + n); Motion.stop(); Sound.emit('vitae', { kind: fx || 'hit', n }); draw(); }); setTimeout(() => { if (UI.held[i] !== undefined && UI.tk === tk) { delete UI.held[i]; draw(); } }, 1500); }
    else { Motion.crack(Table.slot('c' + x.u) || Table.slot(x.u)); Motion.impact(Table.slot('c' + x.u)?.querySelector('.card') || Table.slot(x.u), '−' + n); Motion.stop(); if (fx !== '-') Sound.emit('vitae', { kind: fx || 'wound', n }); }
  },
  // Reading pace: each announced play holds the table long enough to be read. Space or "Next" moves on, P pauses.
  async beat(ms) { if (Save.rp) return; draw(); const k = SPEED[S.speed][1], t = Math.max(ms, UI.read || 0) * k; UI.read = 0; if (t > 0 || UI.paused) await UI.hold(t); else if (++UI.tick % 20 === 0) await new Promise(r => setTimeout(r)); UI.flash = null; },
  async think(p, q) { if (Save.rp || !PACED.has(q.q) || Cena.on) return; if (q.q === 'action' && UI.lastBot !== p.i + ':' + G.acted + ':' + G.turnNo) { UI.lastBot = p.i + ':' + G.acted + ':' + G.turnNo; UI.read = Math.max(UI.read || 0, READ.think); } if (UI.read || UI.paused) await UI.beat(0); },
  hold(t) { if (UI.want != null) { if (G && G.logs.length <= UI.want) return Promise.resolve(); UI.want = null; } return new Promise(ok => { const end = performance.now() + t; UI.skip = () => { UI.skip = null; clearTimeout(UI.ht); ok(); }; const go = () => { if (UI.paused) { UI.ht = setTimeout(go, 80); return; } const l = end - performance.now(); if (l <= 0) UI.skip?.(); else UI.ht = setTimeout(go, Math.min(l, 120)); }; go(); }); },
  step() { if (G && !Q) UI.want = G.logs.length; UI.skip?.(); }, pause() { UI.paused = !UI.paused; draw(); },
  async ask(p, q) {
    if (Net.on) return Net.ask(p, q); if (Save.rp) { const o = Save.next(p, q); if (o) return o; }
    const o = await UI.ask1(p, q); Save.pick(q, o); return o;
  },
  ask1(p, q) {
    const au = UI.auto; UI.auto = null; if (au && AIMQ.includes(q.q)) { const o = q.opts.find(o => Table.keyOf(o) === au); if (o) return Promise.resolve(o); }
    // Simple influence: one choice moves every transfer, the rules still count them one by one.
    if (q.q !== 'influence') { UI.pour = null; UI.poured = 0; UI.more = false; } else {
      const w = UI.pour, o = w && w.n-- > 0 && q.opts.find(o => o.k === 'inf' && o.un === w.un); if (o) return Promise.resolve(o); UI.pour = null;
      if (UI.poured && q.opts.every(o => o.pass || o.k === 'back')) { const e = q.opts.find(o => o.pass); if (e) { UI.poured = 0; return Promise.resolve(e); } }
    }
    Sound.duck(WATCH.includes(q.q)); return new Promise(ok => { Q = { ...q, p, ok }; sel = null; draw(); });
  },
  reset() { Object.assign(UI, { stack: [], held: {}, shown: {}, auto: null, say: null, sk: null, flash: null, log: false, want: null, read: 0, tick: 0, paused: false, lastBot: '', atk: '', arc: '', off: 0, pour: null, poured: 0, more: false });  }
};
let pend = 0; const draw = () => { if (pend) return; pend = 1; const go = () => { if (pend) { pend = 0; if (G) renderTable(); } }; requestAnimationFrame(go); setTimeout(go, 120); };
// Escolhas caras ou decisivas pedem um segundo toque; arrastar até o alvo já é um gesto deliberado.
function risk(o) {
  if (!o || Cena.on || !Q) return ''; const a = G.a, p = Q.p; if (o.pass) return a?.k === 'bleed' && a.tp === p && a.bleed() >= p.pool && ['block', 'bleedReact'].includes(Q.q) ? 'this bleed ousts you' : '';
  for (const [t, x, y] of Table.delta(o)) { if (t === 'Blood' && x > 0 && y === 0) return 'spends the last blood'; if (t === 'Pool' && y <= 0) return 'drops your pool to 0'; }
  if (['discard', 'discardPhase'].includes(Q.q) && o.k === 'disc') { const c = o.h.c; parseCard(c); if (c.modes[0]?.e.uniq && ![...p.hand, ...p.lib].some(h => h !== o.h && h.c.id === c.id)) return 'only copy in your deck'; } return '';
}
function pickOpt(o) { if (!o) return; const r = risk(o); if (r && UI.arm !== o) { UI.arm = o; UI.armW = r; clearTimeout(UI.armT); UI.armT = setTimeout(() => { if (UI.arm === o) { UI.arm = null; if (G) renderTable(); } }, 5000); renderTable(); return; } choose(o); }
const choose = o => { const q = Q; if (!q) return; Q = null; UI.arm = null; sel = null; UI.as = null; hidePeek(); Sound.duck(false); if (q.q === 'vote' && !o.pass) Sound.emit('wax'); q.ok(o); draw(); };
const hot = u => !!Q && Q.opts.some(o => o.ref === u || o.hand === u);
// Miniatura simples, usada nas folhas (cinzas, mão revelada).
const cardEl = (c, u, w) => `<button class="thumb" style="width:${w}px" data-a="card" data-v="${c.id}" data-id="${c.id}" data-peek="${esc(c.img)}" aria-label="${esc(c.n)}"><img src="${esc(c.img)}" alt="" loading="lazy"></button>`;

const Table = {
  slot: k => document.querySelector(`#app [data-k="${k}"]`), med: i => document.querySelector(`#app [data-med="${i}"]`),
  disc: (d, s) => (DISC[d] ? `<img class="dsc ${s ? 'sup' : ''}" alt="${esc(DISC[d])}${s ? ' superior' : ''}" src="assets/disc/${s ? 'sup' : 'inf'}/${d}.svg">` : ''),
  keyOf: o => (o.p && !o.h && !o.m ? 'p' + o.p.i : String(o.x?.hand ? 'p' + o.x.i : o.x?.u ?? o.m?.u ?? o.it?.u ?? o.ref ?? '')),
  // Frente da carta: só o essencial. O texto completo fica na inspeção.
  short(c) { if (c._s !== undefined) return c._s; parseCard(c); const t = [...new Set(c.modes.map(r => brief(r.e, r.k)).filter(Boolean))].slice(0, 2).join(' · '); return c._s = t || c.ty.map(t => TYPEPT[t]).join(', '); },
  // Longest word decides the size, so a title wraps but is never cut.
  fit: (n, k) => Math.min(1, k / Math.max(...n.split(/\s+/).map(w => w.length))).toFixed(2),
  // Card in your hand: the real printed card. The strip keeps the title readable while cards overlap.
  real(c) { parseCard(c); return `<span class="face real"><img class="pic" src="${esc(c.img)}" alt="" draggable="false"><span class="rtx">${rich(c.x)}</span><span class="nm" style="--fs:${this.fit(c.n, 9)}">${tyi(c)}<span>${esc(c.n)}</span></span>${c.cost ? `<span class="cost ${c.cost[0] === 'P' ? 'pool' : ''}" title="${c.cost[0] === 'P' ? 'Pool cost' : 'Blood cost'}">${esc(c.cost[1])}</span>` : ''}<i class="glare"></i></span>`; },
  face(c, o = {}) {
    const ds = c.k ? (c.d || []).map(d => [d.toLowerCase(), d !== d.toLowerCase()]) : c.dr.map(d => [d, c.modes?.some(r => r.req.some(q => q[0] === d && q[1] > 1))]);
    return `<span class="face ${c.k ? 'vmp' : 'lib'}"><img class="pic" src="${esc(c.img)}" alt="" draggable="false"><span class="nm" style="--fs:${this.fit(c.n.split(',')[0], c.k ? 12 : 10)}">${c.k ? '' : tyi(c)}<span>${esc(c.n.split(',')[0])}</span></span>${c.k ? `<span class="cap">${o.cap ?? c.cap}</span>` : c.cost && +c.cost[1] >= 0 || c.cost?.[1] === 'X' ? `<span class="cost ${c.cost[0] === 'P' ? 'pool' : ''}" title="${c.cost[0] === 'P' ? 'Pool cost' : 'Blood cost'}">${esc(c.cost[1])}</span>` : ''}<span class="foot"><span class="dss">${ds.slice(0, 6).map(([d, s]) => this.disc(d, s)).join('')}</span>${c.k ? '' : `<span class="txt">${esc(this.short(c))}</span>`}</span><i class="glare"></i></span>`;
  },
  // Espaço da carta: o espaço é o alvo do ponteiro e do FLIP; a carta dentro dele gira e sobe.
  card(c, u, o = {}) {
    const v = this.lit, on = v?.has(String(o.k ?? u)), k = o.k ?? u; return `<span class="slot ${o.cls || ''} ${o.lock ? 'lk' : ''}" data-k="${k}" ${o.style ? `style="${o.style}"` : ''}><button class="card ${hot(u) && !o.k ? 'hot' : ''} ${o.off ? 'off' : ''} ${UI.arm && UI.arm.ref === u && !UI.arm.pass && !sel ? 'armed' : ''} ${sel === u ? 'sel' : ''} ${on ? 'lit' : v && sel !== u && !o.k ? 'dim' : ''}" ${o.off ? 'data-off="1"' : ''} data-a="tap" data-v="${u}" data-id="${c.id}" ${o.nopeek ? '' : `data-peek="${esc(c.img)}"`} aria-label="${esc(c.n)}${o.say ? ', ' + o.say : ''}"><span class="shade"></span>${o.real ? this.real(c) : this.face(c, o)}</button>${o.after || ''}</span>`;
  },
  minion(m, o = {}) {
    const cp = m.ally ? null : G.cap(m), low = !m.ally && m.blood < 2 && !m.torpor, act = G.a && (G.a.m === m || G.a.cand === m || G.a.tm === m) || G.cb?.S.some(s => s.m === m);
    return this.card(m.c, m.u, { cls: `min ${act ? 'act' : ''} ${m.att.length ? 'has' : ''} ${o.cls || ''}`, k: o.k, style: m.att.length ? `--k:${Math.min(m.att.length, 5)}` : '', lock: m.locked && !o.k, cap: cp ?? undefined, say: `${m.blood}${cp ? ' of ' + cp : ''} ${m.ally ? 'life' : 'blood'}${m.locked ? ', locked' : ''}${m.torpor ? ', in torpor' : ''}`, after: `<span class="blood ${low ? 'low' : ''} ${UI.flash === m ? 'was' : ''}" style="--f:${cp ? m.blood / cp : 1}"><i></i><b>${m.blood}${cp ? `<small>/${cp}</small>` : ''}</b></span>${this.atts(m, o)}${G.title(m) ? `<span class="ttl">${esc(G.title(m))}</span>` : ''}` });
  },
  // Masters, retainers and equipment tucked behind their minion: type icon, name on your side, life and counters.
  atts(m, o = {}) {
    if (!m.att.length) return ''; const l = m.att.length > 5 ? m.att.slice(-4) : m.att, more = m.att.length - l.length;
    return `<span class="atts">${more ? `<button class="att more" data-a="card" data-v="${m.c.id}" data-u="${m.u}" aria-label="${more} more attached cards">+${more}</button>` : ''}${l.map(x => { const n = x.life || x.n, v = this.lit?.has(String(x.u)); return `<button class="att ${x.locked ? 'lkd' : ''} ${hot(x.u) && !o.k ? 'hot' : ''} ${v ? 'lit' : ''}" ${o.k ? '' : `data-k="${x.u}"`} data-a="tap" data-v="${x.u}" data-id="${x.c.id}" data-peek="${esc(x.c.img)}" aria-label="${esc(`${x.c.n}, ${x.c.ty.map(t => TYPEPT[t]).join(', ')} attached to ${G.name(m)}${x.life ? `, ${x.life} life` : x.n ? `, ${x.n} counters` : ''}${x.locked ? ', locked' : ''}`)}"><img src="${esc(x.c.img)}" alt="">${tyi(x.c)}<b>${esc(x.c.n)}</b>${n ? `<em>${n}</em>` : ''}</button>`; }).join('')}</span>`;
  },
  perm(x) { return this.card(x.c, x.u, { cls: 'perm', lock: x.locked, after: x.n ? `<span class="cnt">${x.n}</span>` : '' }); },
  medal(p) {
    const me = G.ps[Net.i], n = G.ps.length, pool = UI.held[p.i] ?? p.pool, k = 'p' + p.i, r = p === me ? '' : p === G.next(me) ? 'Prey' : p === G.prev(me) ? 'Predator' : '', hit = this.atk?.p === p;
    return `<button class="med ${G.cur === p ? 'cur' : ''} ${UI.flash === p ? 'was' : ''} ${hit ? 'target' : ''} ${this.lit?.has(k) ? 'lit' : ''}" data-a="pl" data-v="${p.i}" data-drop="${k}" aria-label="${esc(p.name)}: ${p.out ? 'ousted' : pool + ' pool'}${G.edge === p ? ', holds the Edge' : ''}"><span class="gem ${p.out ? 'dry' : ''}" data-med="${p.i}"><span class="glass2"><span class="lvl" style="--l:${p.out ? 0 : Math.min(1, .12 + pool / 34).toFixed(2)}"><i class="wv b"></i><i class="wv"></i><i class="bub"></i><i class="bub b"></i></span></span><b>${p.out ? '–' : pool}</b>${p === me && !me.bot && Gate.me ? crest(Gate.me.crest) : ''}${G.edge === p ? '<i class="edgem" title="The Edge: 1 pool in the unlock phase, or burn it for 1 vote"></i>' : ''}</span><span class="who"><b>${esc(p.name)}</b><span>${p.out ? 'Ousted' : [r && n > 1 ? `<em>${n === 2 && r ? 'Prey and predator' : r}</em>` : '', p.vp ? `<em>${p.vp} VP</em>` : '', p === me ? '' : `${p.hand.length} in hand`].filter(Boolean).join(' ')}</span>${p.dk && p !== me ? `<small>${esc(p.dk)}</small>` : ''}</span></button>`;
  },
  unc(u, mine) { return mine ? this.card(u.c, u.u, { cls: 'un', say: `influence ${u.blood} of ${u.c.cap}`, after: `<span class="blood"><i style="--f:${Math.min(1, u.blood / (u.c.cap || 1)).toFixed(2)}"></i><b>${u.blood}<small>/${u.c.cap}</small></b></span>` }) : `<span class="slot un back" data-k="${u.u}" aria-label="Uncontrolled vampire, ${u.blood} blood"><span class="bk"></span><span class="cnt">${u.blood}</span></span>`; },
  torpor(p) { const t = p.ready.filter(m => m.torpor); return t.length ? `<div class="torpor" role="group" aria-label="Torpor"><span class="tag">Torpor</span><div class="cards">${t.map(m => this.minion(m, { cls: 'cold' })).join('')}</div></div>` : ''; },
  seat(p) { const w = p.ready.reduce((s, m) => s + (m.torpor ? 1.1 : m.locked ? 1.4 : 1), 0) || 1, k = p.ready.length; return `<section style="--w:min(var(--fw),calc((97vw / ${G.ps.length - 1} - ${14 + k * 8}px) / ${w.toFixed(1)}))" class="seat ${G.cur === p ? 'cur' : ''} ${p.out ? 'out' : ''}" data-seat="${p.i}" aria-label="${esc(p.name)}">${this.medal(p)}${p.out ? '' : `<div class="line"><div class="cards ready">${p.ready.filter(m => !m.torpor).map(m => this.minion(m)).join('')}</div>${this.torpor(p)}</div><div class="cards low">${p.perms.map(x => this.perm(x)).join('')}${p.unc.map(u => this.unc(u)).join('')}</div>`}</section>`; },
  track() { const c = G.cb, l = c ? CPH : PHASES, cur = c ? c.ph : G.phase, i = l.findIndex(x => x[0] === cur); return `<ol class="track ${c ? 'fight' : ''}" aria-label="${c ? 'Combat steps' : 'Turn phases'}">${l.map(([k, t], j) => `<li class="${j === i ? 'on' : j < i ? 'done' : ''}" ${j === i ? 'aria-current="step"' : ''} title="${t}"><i>${phIcon(k)}</i><span>${t}</span></li>`).join('')}</ol>`; },
  // Central stage, mirrored on the axis: who acts and what was played | the contest and the way on | who answers and with what.
  chain(side) {
    const l = UI.stack.filter(x => x.side === side); if (!l.length) return ''; return `<div class="chain">${l.length > 3 ? `<p class="more">${l.length - 3} earlier</p>` : ''}${l.slice(-3).map(x => `<div class="cst ${x.re ? 're' : ''}">${this.card(x.c, 0, { k: 's' + x.id, cls: 'played' })}<span class="ct"><b>${tyi(x.c)} ${esc(x.c.n)}</b><small>${x.d ? `${this.disc(x.d[0], x.d[1] > 1)}${x.d[1] > 1 ? 'Superior' : 'Basic'} ` : ''}${esc(x.tx)}${x.c.cost ? ` <i>${esc(x.c.cost[1])} ${x.c.cost[0] === 'P' ? 'pool' : 'blood'}</i>` : ''}</small></span></div>`).join('')}</div>`;
  },
  // The single "go on" answer lives on the axis, always in the same place.
  passOpt() { if (!Q || Q.quiet || sel) return null; const l = Q.opts.filter(o => o.pass); return l.length === 1 ? l[0] : null; },
  axisBtn() {
    const o = this.passOpt(); if (!o) return ''; const a = G.a, arm = UI.arm === o, bl = a?.k === 'bleed' && a.tp === Q.p; let t = o.label, s = o.sub || '', ic = 'pass';
    if (Q.q === 'block' && a) { t = 'Decline Block'; ic = 'noblock'; s = bl ? `Take ${a.bleed()} bleed` : ''; } if (Q.q === 'bleedReact' && a) { t = 'Accept Bleed'; ic = 'bleed'; s = `Lose ${a.bleed()} pool`; } if (arm) { t = 'Confirm'; s = UI.armW; } t = t.replace(/^[a-z]/, x => x.toUpperCase());
    return `<div class="opts ax"><button class="opt axis ${arm ? 'armed' : ''} ${bl ? 'risk' : ''}" data-a="opt" data-v="${Q.opts.indexOf(o)}" aria-label="${esc([t, s].filter(Boolean).join(', '))}"><i class="oi">${IC(ic)}</i><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span></button></div>`;
  },
  arc() {
    const a = G.a, r = G.ref, c = G.cb, own = m => m?.ctrl ? esc(this.short1(m.ctrl.name)) : '', none = t => `<span class="slot ghost"><span class="hole">${esc(t)}</span></span>`;
    const side = (k, role, who, body) => `<div class="side ${k}"><p class="role"><b>${role}${who ? ':' : ''}</b> ${who}</p><div class="sb">${k === 'l' ? this.chain('l') + body : body + this.chain('r')}</div></div>`;
    const num = (l, n, ic, cls = '') => `<div class="stat ${cls}"><span class="ico ${ic}" aria-hidden="true"></span><b>${n}</b><span>${l}</span></div>`;
    const bar = (x, y, l) => `<div class="cbar" role="img" aria-label="${esc(l)}"><i style="width:${(x / Math.max(1, x + y) * 100).toFixed(0)}%"></i></div>`, wrap = (cls, l, mid, rr) => `<div class="arc ${cls}">${l}<div class="mid">${mid}${this.axisBtn()}</div>${rr}</div>`;
    if (c) { const x = c.S, st = (CPH.find(q => q[0] === c.ph) || [])[1] || ''; return wrap(`fight ${c.range}`, side('l', 'Acting', own(x[0].m), this.minion(x[0].m, { k: 'c' + x[0].m.u })), `<p class="cap1">Combat, round ${c.r || 1}</p><p class="rng">${c.range === 'close' ? 'Close range' : 'Long range'}</p>${st ? `<p class="stt">${st}</p>` : ''}`, side('r', 'Opposing', own(x[1].m), this.minion(x[1].m, { k: 'c' + x[1].m.u }))); }
    if (r) { const d = [...r.t.d].filter(([q, n]) => n && !q.out).map(([q, n]) => `<span>${esc(this.short1(q.name))} <b class="${n < 0 ? 'neg' : ''}">${n > 0 ? '+' : '−'}${Math.abs(n)}</b></span>`).join(''); return wrap('vote', '<div class="side l"></div>', `<p class="cap1">${esc(r.title)}</p><div class="duo">${num('For', r.f, 'yes', r.f > r.c ? 'win' : '')}<i class="vs"></i>${num('Against', r.c, 'no', r.c >= r.f ? 'win' : '')}</div>${bar(r.f, r.c, `${r.f} for, ${r.c} against`)}${d ? `<p class="fx">${d}</p>` : r.t.note ? `<p class="fx">${esc(r.t.note)}</p>` : ''}`, '<div class="side r"></div>'); }
    if (a && !a.m.gone) {
      const st = a.stealth(), b = a.cand || a.blocker, it = b ? G.icept(b, a) : null, t = a.tm?.c?.img && !a.tm.hand && a.tm.att ? a.tm : null, n = a.k === 'bleed' ? a.bleed() : 0, tp = a.tp && (a.k === 'bleed') ? a.tp : null, pool = tp && (UI.held[tp.i] ?? tp.pool);
      const stt = a.blocker ? 'Blocked' : b ? (it >= st ? 'The block succeeds' : 'Stealth beats the block') : 'No block yet';
      return wrap('', side('l', 'Acting', own(a.m), this.minion(a.m, { k: 'c' + a.m.u })), `<p class="cap1">${esc(a.title)}${n ? ` <span class="drop">${n}</span>` : ''}</p><div class="duo">${num('Stealth', st, 'st', b && st > it ? 'win' : '')}<i class="vs"></i>${num('Intercept', it ?? '–', 'in', b && it >= st ? 'win' : '')}</div>${bar(b ? st : 1, b ? it : 0, stt)}<p class="stt">${tp ? `${esc(this.short1(tp.name))}: Pool ${pool} → ${Math.max(0, pool - n)}` : `${a.blocker || b ? IC(a.blocker || it >= st ? 'block' : 'noblock') : ''}${stt}`}</p>`,
        side('r', b ? 'Blocking' : 'Target', b && !b.fake ? own(b) : a.tp ? esc(this.short1(a.tp.name)) : t ? own(t) : '', b ? (b.fake ? none(b.c.n) : this.minion(b, { k: 'c' + b.u })) : t && !t.gone ? this.minion(t, { k: 'c' + t.u }) : none(a.tp ? this.short1(a.tp.name) : 'No target')));
    }
    if (UI.stack.length && UI.sk === 't' + G.turnNo + G.phase) { const x = UI.stack.at(-1); return `<div class="arc solo"><div class="side l"></div><div class="mid"><div class="cst one">${this.card(x.c, 0, { k: 's' + x.id, cls: 'played' })}<span class="ct"><b>${tyi(x.c)} ${esc(x.c.n)}</b><small>${esc(x.by)}</small></span></div></div><div class="side r"></div></div>`; } return '';
  },
  // Custo exato antes de confirmar.
  delta(o) {
    if (!o || o.pass || !Q) return []; const p = Q.p; let b = 0, q = 0; const h = o.h, m = o.by || o.m || (o.pay && (Q.q === 'raiseInt' ? Q.b : G.a?.m));
    if (h?.c && ['play', 'master', 'event'].includes(o.k) || o.hand) { [b, q] = G.cost(h.c, o.m, o.e); b += o.e?.extra || 0; } if (o.act) { b += o.act.bc || 0; q += o.act.pc || 0; } if (o.pay) b += o.pay.c || 0; if (o.loc) { b += o.loc.bc || 0; q += o.loc.pc || 0; } if (o.k === 'inf' || o.k === 'crypt') q++; if (o.k === 'back') q--; if (o.k === 'leave') b += 2; if (o.k === 'anarch') b += o.c; if (o.S?.c && o.k !== 'play') b += o.S.c;
    const r = [], bl = o.k === 'bleed' && String(o.label).match(/Bleed for (\d+)/); if (bl) r.push(['Bleed', null, bl[1]]); else if (o.k === 'bleed' && o.act !== undefined && o.m) r.push(['Bleed', null, G.bleed(o.m) + (o.n || 0)]); if (b && m?.blood !== undefined) r.push(['Blood', m.blood, Math.max(0, m.blood - b)]); else if (b) r.push(['Blood', null, -b]); if (q) r.push(['Pool', p.pool, p.pool - q]); return r;
  },
  chip(o) { return this.delta(o).map(([t, a, b]) => `<span class="delta ${t === 'Pool' ? 'pl' : ''}">${t} ${a === null ? b : `${a} → ${b}`}</span>`).join(''); },
  // Alvos válidos da carta escolhida: chave do alvo → opções que ele confirma.
  drops(u) {
    const r = new Map(), add = (k, o, t) => { if (!r.has(k)) r.set(k, []); r.get(k).push([o, t]); }; if (!Q) return r;
    for (const o of Q.opts) { if (o.hand !== u && o.ref !== u) continue; const byHand = o.hand === u || (o.h?.u === u); if (o.ts) for (const t of o.ts) add(t.hand ? 'p' + t.i : String(t.u), o, t.hand ? 'p' + t.i : String(t.u)); else if (o.tm) add(String(o.tm.u), o); else if (o.k === 'bleed' && o.dir) add('p' + G.next(Q.p).i, o); if (byHand && o.m) add(String(o.m.u), o); if (byHand && !o.ts && (!o.m || o.k === 'play')) add('mesa', o); if (o.un) add(String(o.un.u), o); }
    return r;
  },
  // Short label first, detail on the second line. Screen readers get the whole text.
  words(l) {
    const n = l.trim().split(/\s+/).length; if (n <= 3) return [l, '']; const m = l.match(/^(Bleed for \d+) (against .+)$/) || l.match(/^(\+\d+|New vampire|Become Anarch|Enter combat|Hand strike|Leave torpor|Burn the Edge) (.+)$/) || l.match(/^([^:(]+?)(?::\s+|\s+(?=\())(.+)$/) || l.match(/^(Block with|Maneuver with|Press with|Block|Rescue|Diablerize|Equip|Employ|Recruit|Burn|Steal|Take|Merge|Pay|Play|Return) (.+)$/); if (m) return [m[1], m[2].replace(/^\((.*)\)$/, '$1')]; const w = l.split(' '); return [w.slice(0, 3).join(' '), w.slice(3).join(' ')];
  },
  // Blocks answer (steel), strikes hit (wine): same plate, different edge.
  look(o) {
    const a = G?.a, btn = (cls, ic, t, s) => Object.assign(i => `<button class="opt ${cls}" data-a="opt" data-v="${i}" aria-label="${esc([t, s].filter(Boolean).join(', '))}" ${o.h?.c ? `data-peek="${esc(o.h.c.img)}"` : ''}><i class="oi">${IC(ic)}</i><span>${esc(t)}${this.lvl(o)}${s ? `<small>${esc(s)}</small>` : ''}</span>${this.chip(o)}</button>`, { cls });
    if (Q.q === 'block' && a && o.k === 'block') return btn('rct blk', 'block', `Block with ${G.name(o.m)}`, `Intercept ${G.icept(o.m, a)} vs stealth ${a.stealth()}`);
    if (Q.q === 'strike' && o.S) { const z = o.S, n = +(o.label.match(/\((\d+)\)$/) || [])[1], nm = o.k === 'hand' && n >= 0 ? 'Hand strike' : o.label.split(': ')[0].replace(/ \(modifier\)$/, ''), w = z.none ? '' : z.hand !== undefined && n >= 0 ? `${n} damage, close range` : [o.label.includes(': ') ? o.label.split(': ').slice(1).join(': ') : '', z.dmg || z.steal ? (z.r ? 'any range' : 'close range') : ''].filter(Boolean).join(', '); return btn('stk', z.steal ? 'drop' : z.dodge ? 'cloud' : z.ce ? 'pass' : z.none ? 'pass' : z.hand !== undefined ? 'hand' : 'sword', nm.replace(/^[a-z]/, x => x.toUpperCase()), w.replace(/^[a-z]/, x => x.toUpperCase())); } return null;
  },
  // Which level of the Discipline this option uses.
  lvl: o => { const q = o.r?.req?.length ? Math.max(...o.r.req.map(x => x[1])) : 0; return q ? ` <em class="supl ${q > 1 ? 'up' : ''}">${q > 1 ? 'Superior' : 'Basic'}</em>` : ''; },
  // Action bar groups, in reading order.
  group(o) {
    if (o.pass) return 'x'; if (o.hand || (o.h && ['play', 'master', 'event'].includes(o.k)) || (o.k === 'disc')) return 'h'; if (['hunt', 'bleed', 'leave'].includes(o.k)) return 'b'; if (o.k === 'anarch') return 't'; if (['rescue', 'diab', 'burnPerm', 'stealPerm', 'move', 'fight'].includes(o.k)) return 'i'; return 'a';
  },
  icon(o) { const c = o.h?.c || o.card; return o.pass ? '' : c && !c.k && o.k !== 'disc' ? IC(KICON[o.r?.k] || TYI[c.ty[0]]) : IC({ hunt: 'drop', bleed: 'bleed', leave: 'rescue', rescue: 'rescue', diab: 'skull', burnPerm: 'fire', stealPerm: 'hand', move: 'hand', anarch: 'star', fight: 'sword', polit: 'political', vote: 'vote', equip: 'equipment', employ: 'retainer', recruit: 'ally', block: 'block', disc: 'swap', strike: 'sword', inf: 'drop', crypt: 'card' }[o.k] || (o.r?.k && KICON[o.r.k]) || 'star'); },
  prompt(vis) {
    if (!Q || Q.quiet) return ''; if (Q.q === 'influence' && !sel) return this.infl(); const ax = G.a && !G.a.m.gone || G.cb || G.ref ? this.passOpt() : null, all = Q.opts.map((o, i) => [o, i]).filter(([o]) => o !== ax), B = (o, i, l) => { const lk = this.look(o); if (lk && UI.arm !== o) return lk(i); const arm = UI.arm === o, [t, s] = arm ? ['Confirm', UI.armW] : this.words((l || o.label).replace(/^[a-z]/, x => x.toUpperCase())), s2 = [s, arm ? '' : o.sub].filter(Boolean).join(' · '); return `<button class="opt ${lk?.cls || (o.pass ? 'pass' : o.r?.k === 'R' ? 'rct' : '')} ${arm ? 'armed' : ''}" data-a="opt" data-v="${i}" aria-label="${esc(arm ? `Confirm ${l || o.label}: ${UI.armW}` : [l || o.label, o.sub].filter(Boolean).join(', '))}" ${o.card || o.h?.c ? `data-peek="${esc((o.card || o.h.c).img)}"` : ''}><i class="oi">${this.icon(o)}</i><span>${esc(t)}${this.lvl(o)}${s2 ? `<small>${esc(s2)}</small>` : ''}</span>${this.chip(o)}</button>`; }; let h, hint = '';
    if (sel) {
      // A minion was picked: its cards wait, lit, in the hand. Picking one there keeps the same minion.
      const inHand = u => Q.p.hand.some(x => x.u === u), mine = Q.p.ready.some(m => m.u === sel), as = UI.as && all.some(([o]) => o.hand === sel && o.ref === UI.as), l = all.filter(([o]) => as ? o.hand === sel && o.ref === UI.as : mine ? o.ref === sel && !(o.hand && inHand(o.hand)) : o.ref === sel || o.hand === sel), lit = mine && all.some(([o]) => o.ref === sel && o.hand && inHand(o.hand)), c = cardBy(sel); const by = {}, nm = (o, i) => B(o, i, o.who && o.hand === sel ? `${o.who}: ${o.label}` : o.label); for (const [o, i] of l) (by[this.group(o)] ||= []).push([o, i]); const gs = [['b', 'Base actions'], ['i', 'Table'], ['t', 'Transformation'], ['a', 'Abilities'], ['h', 'Cards in hand'], ['x', '']].filter(([k]) => by[k]);
      h = gs.length > 1 ? gs.map(([k, t]) => `<div class="og" role="group" aria-label="${t}"><h3>${t}</h3><div>${by[k].map(([o, i]) => nm(o, i)).join('')}</div></div>`).join('') : l.map(([o, i]) => nm(o, i)).join(''); h += '<div class="og end"><div><button class="opt pass" data-a="unsel">Back</button><button class="opt pass" data-a="seecard">Inspect</button></div></div>'; return this.ribbon(c ? c.n : Q.t, h, Q.q === 'action' && mine ? `Any action locks this minion${lit ? '. Its cards are lit in your hand' : ''}` : lit ? 'Its cards are lit in your hand' : this.drops(sel).size ? 'Drag it or pick a highlighted target' : '', gs.length > 1); }
    const many = all.filter(([o]) => !o.pass).length > 3, held = many ? all.filter(([o]) => !o.pass && (vis.has(o.hand) || (Q.q !== 'block' && vis.has(o.ref)))) : [], left = all.filter(x => !held.includes(x)); if (held.length) hint = AIMQ.includes(Q.q) ? 'Pick a highlighted target' : Q.q === 'discardPhase' ? `${Q.p.dpa} swap${Q.p.dpa === 1 ? '' : 's'} available` : Q.q === 'block' ? 'Your reactions are lit in your hand' : 'Pick a highlighted card to see what it can do';
    if (left.length > 14) { const g = new Map(); for (const [o, i] of left) { const k = o.pass ? 'pass' + i : o.who || o.label; if (!g.has(k)) g.set(k, []); g.get(k).push([o, i]); } h = [...g.values()].flat().map(([o, i]) => B(o, i)).join(''); } else h = left.map(([o, i]) => B(o, i, o.who && !o.pass ? `${o.who}: ${o.label}` : o.label)).join('');
    const T = !ax && !(G.a && !G.a.m.gone) ? Q.t : ({ block: 'Choose a blocker', strike: `Choose a strike for ${Q.s?.m ? G.name(Q.s.m) : 'your minion'}`, bleedReact: 'React to the bleed', raiseSt: 'Raise stealth', raiseInt: 'Raise intercept' }[Q.q] || Q.t); if (ax && !h) return `<p class="vh" aria-live="polite">${esc(Q.t)}</p>`;
    if (UI.arm && !UI.arm.pass && held.some(([o]) => o === UI.arm) || (UI.arm?.k === 'disc')) hint = `Pick it again to confirm: ${UI.armW}`; return this.ribbon(T, h, hint);
  },
  // Influence in one touch: each plate shows the result before you pick it.
  full: o => Math.min(Q.p.tr, o.un.c.cap - o.un.blood, Q.p.pool - 1),
  infl() {
    const p = Q.p, ix = o => Q.opts.indexOf(o), l = Q.opts.filter(o => o.k === 'inf'), back = Q.opts.filter(o => o.k === 'back'), rest = Q.opts.filter(o => !o.pass && o.k !== 'inf' && o.k !== 'back'), end = Q.opts.find(o => o.pass);
    const row = o => { const u = o.un, n = this.full(o), to = u.blood + n, cap = u.c.cap, nm = u.c.n.split(',')[0], pc = x => (x / cap * 100).toFixed(1), on = UI.arm === o; return `<div class="ifr"><button class="opt ifo ${on ? 'armed' : ''}" data-a="pour" data-v="${ix(o)}" data-peek="${esc(u.c.img)}" aria-label="${esc(`${nm}: move ${n} blood, ${u.blood} to ${to} of ${cap}. Pool ${p.pool} to ${p.pool - n}.${to >= cap ? ' Enters play.' : ''}`)}"><img src="${esc(u.c.img)}" alt=""><span class="ifn"><b>${esc(nm)}</b><span class="ifb"><i style="width:${pc(to)}%"></i><i style="width:${pc(u.blood)}%"></i></span><small>${on ? `Confirm: ${esc(UI.armW)}` : `Blood ${u.blood} → ${to} of ${cap}${to >= cap ? '<em>, enters play</em>' : ''}`}</small></span><span class="ifp">+${n}<small>Pool ${p.pool} → ${p.pool - n}</small></span></button>${n > 1 ? `<button class="opt one" data-a="opt" data-v="${ix(o)}" aria-label="${esc(nm)}: move only 1 blood">+1</button>` : ''}</div>`; };
    const b = (o, t, s) => `<button class="opt" data-a="opt" data-v="${ix(o)}"><i class="oi">${this.icon(o)}</i><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span></button>`;
    return `<section class="ask inflb" aria-live="polite"><h2>Choose a vampire to influence</h2><p class="hint">${p.tr} transfer${p.tr === 1 ? '' : 's'} this turn</p>${l.length ? `<div class="ifl">${l.map(row).join('')}</div>` : ''}<div class="opts">${rest.map(o => o.k === 'crypt' ? b(o, 'New vampire', `4 transfers, Pool ${p.pool} → ${p.pool - 1}`) : b(o, o.label)).join('')}${UI.more ? back.map(o => b(o, `Take 1 back from ${o.un.c.n.split(',')[0]}`, `2 transfers, Pool ${p.pool} → ${p.pool + 1}`)).join('') : back.length ? '<button class="opt pass" data-a="more">Take blood back</button>' : ''}<button class="opt pass" data-a="opt" data-v="${ix(end)}">End influence</button></div></section>`;
  },
  ribbon: (t, h, hint, g) => `<section class="ask ${g ? 'grp' : ''}" aria-live="polite"><h2>${esc(t)}</h2>${hint ? `<p class="hint">${hint}</p>` : ''}${h ? `<div class="opts">${h}</div>` : ''}</section>`,
  // Right column: where the turn is, what you have, and the quick controls.
  hud() {
    const me = G.ps[Net.i], b = me.ready.reduce((n, m) => n + (m.ally ? 0 : m.blood), 0), T = (a, l, ic, ti, x = '', lab = l) => `<button data-a="${a}" ${(x2 => x2 ? `data-key="${x2[1]}"` : '')(/\((\w+)\)$/.exec(ti))} aria-label="${l}" title="${ti}" ${x}><span>${ic}</span><b>${lab}</b></button>`;
    return `<aside class="hud" aria-label="Turn and controls"><p class="rd s${G.cur.i}">${G.over ? 'Match over' : G.cur === me ? 'Your turn' : `${esc(this.short1(G.cur.name))}’s turn`}</p>${this.track()}<dl class="rsc"><div><dt>Round</dt><dd>${G.round}</dd></div><div><dt>Blood</dt><dd>${b}</dd></div><div><dt>VP</dt><dd>${me.vp}</dd></div></dl><div class="tools ${UI.top ? 'open' : ''}"><button class="topmenu" data-a="topmenu" aria-expanded="${!!UI.top}" aria-label="Table menu" title="Table menu"><span>${IC('list')}</span><b>Menu</b></button>${Cena.on || Net.on ? '' : T('scenes', 'Help: quick tutorial', IC('help'), 'Quick Tutorial', '', 'Help')}${T('pause', UI.paused ? 'Resume' : 'Pause', IC(UI.paused ? 'play' : 'pause'), 'Pause or resume (P)', `aria-pressed="${!!UI.paused}"`)}${T('step', 'Next play', IC('next'), 'Next play (Space)')}${T('mute', S.mute ? 'Unmute' : 'Mute', IC(S.mute ? 'mute' : 'sound'), 'Sound (M)', `aria-pressed="${!!S.mute}"`, 'Sound')}<button class="hist" data-a="log" data-key="H" aria-expanded="${UI.log}" aria-label="Full history" title="Full history (H)"><span>${IC('list')}</span><b>History</b></button>${T('opts', 'Settings', IC('gear'), 'Settings')}</div></aside>`;
  },
  // Who is attacking whom right now. Only a bot's move against someone animates the table.
  attack() {
    const a = G.a, c = G.cb; if (Cena.on) return null; if (a && !a.m.gone && a.p.i !== Net.i) { const m = a.tm?.c && !a.tm.hand && !a.tm.gone ? a.tm : null, p = a.tp || m?.ctrl || null; if (p && p !== a.p) return { by: a.p, p, m, k: a.k + a.m.u + ':' + p.i + ':' + G.turnNo + ':' + G.acted }; }
    if (c && c.S[0].m.ctrl && c.S[0].m.ctrl.i !== Net.i && c.S[1].m.ctrl !== c.S[0].m.ctrl) return { by: c.S[0].m.ctrl, p: c.S[1].m.ctrl, m: c.S[1].m, k: 'c' + c.S[0].m.u + ':' + c.S[1].m.u + ':' + G.turnNo }; return null;
  },
  short1: n => n.split(' · ')[0],
  // Play log: the last plays, grouped by turn, with the cards a click away.
  feed() {
    const l = G.logs.slice(-46), ic = { turn: '', card: 'card', bad: 'bleed', big: 'star', act: 'sword', warn: 'eye', good: 'drop' }; return `<aside class="feed" aria-label="Play log"><header><b>Play log</b></header><div class="feedl" role="log" aria-live="off">${l.map((x, i) => {
      if (x.cls === 'turn') { const p = G.ps.find(p => x.t.startsWith(p.name)); return `<p class="ft s${p?.i ?? 0}">${esc(x.t)}</p>`; } const p = G.ps.find(p => x.t.startsWith(p.name) || p.ready.some(m => x.t.startsWith(m.c.n.split(',')[0]))), c = x.c && DB.cards[x.c], t = esc(x.t), n = c && esc(c.n);
      return `<p class="lc-${x.cls || 'nt'} s${p?.i ?? 'x'} ${i === l.length - 1 ? 'now' : ''}">${c ? tyi(c) : IC(/fails to block|not block/.test(x.t) ? 'noblock' : /block/.test(x.t) ? 'block' : ic[x.cls] || 'card')}<span>${c && t.includes(n) ? t.replace(n, `<button data-a="card" data-v="${c.id}" data-id="${c.id}" data-peek="${esc(c.img)}">${n}</button>`) : t}</span></p>`;
    }).join('')}</div></aside>`;
  }
};

function cardBy(u) { for (const p of G.ps) for (const x of [...p.hand, ...p.ready, ...p.unc, ...p.perms, ...p.ready.flatMap(m => m.att)]) if (x.u === u) return x.c; }

function renderTable() {
  const me = G.ps[Net.i], see = me.bot || !me.out, foes = G.ps.slice(1).map((_, k) => G.ps[(me.i + 1 + k) % G.ps.length]), app = $('#app'), old = new Map(), was = new Map(), gone = new Map(), first = !$('.mesa:not(.gate)'); UI.shown ||= {};
  const vis = new Set([...me.hand, ...G.ps.flatMap(p => [...p.ready, ...p.perms])].map(x => x.u)); for (const u of me.unc) vis.add(u.u);
  AudioManager.scene(); Table.lit = null; if (sel && Q) { const d = Table.drops(sel); Table.lit = new Set(d.keys()); } else if (Q && AIMQ.includes(Q.q)) Table.lit = new Set(Q.opts.filter(o => !o.pass).map(Table.keyOf));
  this_atk(); const move = Motion.on() && !first; if (move) for (const e of app.querySelectorAll('[data-k]')) { old.set(e.dataset.k, e.getBoundingClientRect()); was.set(e.dataset.k, e.classList.contains('lk')); if (e.matches('.slot.min,.slot.perm') && !/^[cs]/.test(e.dataset.k) || e.classList.contains('un')) gone.set(e.dataset.k, e); }
  const foc = document.activeElement?.dataset?.a === 'opt', lg0 = $('.log'), fd0 = $('.feedl'), fstick = !fd0 || fd0.scrollHeight - fd0.scrollTop - fd0.clientHeight < 60, stick = !lg0 || lg0.scrollHeight - lg0.scrollTop - lg0.clientHeight < 50, h = me.hand, mid = (h.length - 1) / 2;
  const rdy = me.ready.filter(m => !m.torpor), say = UI.say, lows = new Set(G.ps.flatMap(p => [...p.perms, ...p.unc]).map(x => x.u)), busy = (G.a || G.cb || G.ref) && !Q?.opts.some(o => lows.has(o.ref) || lows.has(o.x?.u) || lows.has(o.it?.u));
  // The stage folds away instead of vanishing, so the axis clears without a jump.
  let arc = Table.arc(); if (arc) { UI.arc = arc; UI.off = 0; } else if (UI.arc && Motion.on()) { if (!UI.off) { const id = UI.off = {}; setTimeout(() => { if (UI.off === id) { UI.arc = ''; UI.off = 0; draw(); } }, 260); } arc = UI.arc.replace('class="arc', 'inert aria-hidden="true" class="arc off').replace(/ data-(?:k|a|v|id|peek)="[^"]*"/g, ''); } else UI.arc = '';
  morph(app, `<div class="mesa ${Motion.calm() ? 'calm' : ''} ${busy ? 'busy' : ''} ${Table.atk ? 'atk' : ''} ${G.a || G.cb || G.ref ? 'focus' : ''} n${foes.length}"><div class="top3d" aria-hidden="true"><div class="stone"><div class="velvet"></div></div><i class="candle a"></i><i class="candle b"></i></div>
  ${Cena.bar()}
  <div class="seats">${foes.map(p => Table.seat(p)).join('')}</div>
  ${Table.feed()}
  <div class="center">${arc}${say && !G.ref && !Q && !Cena.on?.done ? `<p class="say ${say.cls}">${esc(say.t)}</p>` : ''}${Cena.panel() || Net.panel() || Table.prompt(vis)}${G.phase === 'fim' ? '<button class="opt main" data-a="result">See Result</button>' : ''}</div>
  ${Table.hud()}
  <section class="mine ${G.cur === me ? 'cur' : ''}" aria-label="Your region"><div class="left">${Table.medal(me)}<div class="cards low">${me.unc.map(u => Table.unc(u, true)).join('')}</div></div><div class="cards ready">${rdy.map(m => Table.minion(m)).join('') || (me.out ? '' : '<span class="empty">No ready minions</span>')}</div><div class="right">${Table.torpor(me)}<div class="cards low">${me.perms.map(x => Table.perm(x)).join('')}</div></div></section>
  <div class="decks3 l"><button class="deckp lib" data-a="pl" data-v="${me.i}" aria-label="Library: ${me.lib.length} cards"><b>${me.lib.length}</b><span>Library</span></button><button class="deckp cry" data-a="pl" data-v="${me.i}" aria-label="Crypt: ${me.crypt.length} cards"><b>${me.crypt.length}</b><span>Crypt</span></button></div>
  <div class="decks3 r"><button class="deckp ashp ${me.ash.length ? '' : 'bare'}" data-a="ash" title="Cards you have used or lost" aria-label="Ash heap: ${me.ash.length} cards">${me.ash.slice(-4).map(h => `<img src="${esc(h.c.img)}" alt="" draggable="false">`).join('') || navIcon('ash')}<b>${me.ash.length}</b><span>Ash Heap</span></button><button class="deckp hisp" data-a="log" title="Everything that happened in this match" aria-expanded="${UI.log}" aria-label="Full history">${navIcon('hist')}<span class="hn">History</span><span>Turn ${G.turnNo}</span></button></div>
  <div class="fan" role="group" aria-label="Your hand, ${h.length} cards" style="--n:${h.length}">${see ? h.map((x, i) => { const st = Elig.state(x), ln = UI.hov && Elig.compat(UI.hov, x); return Table.card(x.c, x.u, { real: 1, cls: `inhand st-${st.s} ${ln ? 'linked' : ''} ${x.c.modes.some(r => r.k === 'R') ? 're' : ''}`, off: st.s === 'off', say: [st.b, st.t].filter(Boolean).join(', '), style: `--o:${(i - mid).toFixed(1)};--a:${Math.abs(i - mid).toFixed(1)}` }); }).join('') : ''}</div>
  <aside class="drawer ${UI.log ? 'open' : ''}" ${UI.log ? '' : 'inert'} aria-label="Full history"><div class="row"><b>Round ${G.round}</b><span class="sp"></span><button class="btn ic" data-a="log" aria-label="Close history">×</button></div><div class="log">${(UI.log ? G.logs.slice(-400) : []).map(l => `<div class="${l.cls === 'turn' ? 'turn2' : l.cls === 'card' ? 'cd' : l.cls}">${esc(l.t)}</div>`).join('')}</div></aside></div>${modal ? modal() : ''}`);
  const lg = $('.log'); if (stick) lg.scrollTop = 1e6; if (foc) $('.opts .opt')?.focus({ preventScroll: true });
  if (move) { animate(app, old, was); leave(gone, old); } if (!first) beats(); else if (!Motion.on()) UI.shown = {}; for (const p of G.ps) if (UI.held[p.i] === undefined) UI.shown[p.i] = p.pool;
  const fd = $('.feedl'); if (fd && fstick) fd.scrollTop = 1e6;
  // Mobile: o carrossel de oponentes gira sozinho para o jogador ativo (na sua vez, para a presa).
  if (innerWidth <= 820 && foes.length > 1) { const t = G.cur === me ? foes[0] : G.cur, el = document.querySelector(`.seat[data-seat="${t.i}"]`); if (el && UI.seatFocus !== t.i) { UI.seatFocus = t.i; el.scrollIntoView({ behavior: Motion.calm() ? 'auto' : 'smooth', inline: 'start', block: 'nearest' }); } } if (Table.atk && Table.atk.k !== UI.atk && Motion.on()) { const { by, p, m } = Table.atk, A = Table.med(by.i), B = (m && (Table.slot(m.u) || Table.slot('c' + m.u))) || Table.med(p.i); if (A && B) Motion.flow(Motion.mid(A), Motion.mid(B), 3); } UI.atk = Table.atk?.k || ''; Stage.sync();
}
// Cards that left the board burn where they lay; a vampire that just entered play rises in a ring of blood light.
function leave(gone, old) {
  let n = 0; for (const [k, e] of gone) {
    const now = Table.slot(k), r = old.get(k); if (now) { if (e._un && now.classList.contains('min')) { const [x, y] = Motion.mid(now), h = Motion.spawn('halo2', x, y); Motion.run(h, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .35 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.5)' }], 1000, 'ease-out').finished.then(() => h.remove(), () => h.remove()); Sound.emit('fx', { kind: 'rise' }); if (Px.can()) Px.burst('spark', x, y + r.height * .3, 12); } now._un = now.classList.contains('un'); continue; }
    if (!r?.width || n++ > 3 || G.over || cardBy(+k)) continue; const g = e.cloneNode(true); g.removeAttribute('data-k'); g.className = 'burnt'; g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--w:${Math.min(r.width, r.height / 1.4)}px`; g.querySelectorAll('[data-k],[data-a]').forEach(x => { x.removeAttribute('data-k'); x.removeAttribute('data-a'); }); Motion.layer().append(g);
    Motion.run(g, [{ opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)', filter: 'none' }, { opacity: 1, transform: 'translateY(-6px) scale(1.04)', clipPath: 'inset(0 0 18% 0)', filter: 'brightness(1.5) saturate(1.4)', offset: .3 }, { opacity: .2, transform: 'translateY(-26px) scale(.98)', clipPath: 'inset(0 0 100% 0)', filter: 'brightness(.5) sepia(1)' }], 820, 'ease-in').finished.then(() => g.remove(), () => g.remove()); Sound.emit('fx', { kind: 'burn' }); if (Px.can()) Px.burst('ash', r.left + r.width / 2, r.top + r.height * .7, 22, { w: r.width, h: r.height * .5 });
  }
  for (const e of document.querySelectorAll('#app .slot.un')) e._un = true;
}
// One mark for each thing that begins: your turn, an action, a fight.
function beats() {
  const me = G.ps[Net.i], t = G.turnNo + ':' + G.cur?.i, a = G.a ? G.a.m.u + ':' + G.acted + ':' + G.turnNo : '', c = G.cb ? 1 : 0; if (Save.rp || Cena.on || UI.bg !== G) { UI.bg = G; UI.bt = t; UI.ba = a; UI.bc = c; return; }
  if (t !== UI.bt && G.cur === me && !me.bot && !G.over && Motion.on()) { const b = Motion.spawn('banner', 0, 0, `<b>Your Turn</b><small>Round ${G.round}</small>`); b.removeAttribute('style'); Motion.run(b, [{ opacity: 0, transform: 'scaleX(.5)' }, { opacity: 1, transform: 'none', offset: .2 }, { opacity: 1, transform: 'none', offset: .72 }, { opacity: 0, transform: 'scaleX(1.12)' }], 1500, 'cubic-bezier(.2,.8,.2,1)').finished.then(() => b.remove(), () => b.remove()); }
  if (a && a !== UI.ba) Sound.emit('fx', { kind: 'act' }); if (c && !UI.bc) Sound.emit('fx', { kind: 'fight' }); UI.bt = t; UI.ba = a; UI.bc = c;
}
const this_atk = () => { Table.atk = Table.attack(); };
function animate(app, old, was) {
  const els = [...app.querySelectorAll('[data-k]')]; for (const e of els) { e._fly?.cancel(); e._fly = null; } const now = els.map(e => e.getBoundingClientRect()), lib = $('.deckp.lib')?.getBoundingClientRect(), cry = $('.deckp.cry')?.getBoundingClientRect(); let d = 0;
  els.forEach((e, i) => {
    const k = e.dataset.k, o = old.get(k), r = now[i]; if (!r.width) return; const lk = e.classList.contains('lk');
    if (o) { if (was.get(k) !== lk && was.has(k)) Motion.turn(e.querySelector('.card') || e, lk); Motion.fly(e, o, r); return; }
    if (d++ > 12) return; const src = old.get(k.slice(1)); if (/^c/.test(k) && src) return Motion.fly(e, src, r); if (/^s/.test(k)) return Motion.land(e, { left: r.left, top: r.top - 70, width: r.width, height: r.height * 1.5, bottom: r.bottom }, r);
    const from = e.classList.contains('inhand') ? lib : e.closest('.mine') && e.classList.contains('un') ? cry : e.closest('.seat')?.querySelector('.gem')?.getBoundingClientRect(); if (from) Motion.land(e, from, r, from === lib ? 'lib' : from === cry ? 'cry' : '');
  });
  for (const p of G.ps) { const a = UI.shown[p.i]; if (a === undefined || UI.held[p.i] !== undefined || a === p.pool || p.out) continue; const n = p.pool - a, e = Table.med(p.i); if (e) Motion.impact(e, (n > 0 ? '+' : '−') + Math.abs(n), n > 0); }
}

// ---------- ponteiro: inclinação, arraste, toque longo
const Drag = {
  on: null, t: 0,
  // Where the varnish catches the light: opposite the tilt. A locked card lies on its side, so its axes turn with it.
  light(f, x, y, lk) { if (!f) return; if (lk) [x, y] = [y, 1 - x]; f.style.setProperty('--lx', (x * 100).toFixed(0) + '%'); f.style.setProperty('--ly', (y * 100).toFixed(0) + '%'); },
  // A held card has weight: it trails the pointer on a damped spring and leans and bends with its own speed.
  follow(d) {
    if (Motion.calm()) { d.g.style.transform = `translate(${d.px}px,${d.py}px) translate(-50%,-60%)`; return; } if (d.raf) return; d.gx ??= d.px; d.gy ??= d.py; d.vx = d.vy = 0; let last = 0;
    const step = now => {
      d.raf = 0; if ((Drag.on !== d && Lift.on !== d) || !d.g) return; let dt = Math.min(.032, last ? (now - last) / 1000 : .016); last = now;
      for (let i = 0; i < 2; i++) { const h = dt / 2; d.vx += ((d.px - d.gx) * 900 - d.vx * 52) * h; d.vy += ((d.py - d.gy) * 900 - d.vy * 52) * h; d.gx += d.vx * h; d.gy += d.vy * h; }
      const c = (v, m) => Math.max(-m, Math.min(m, v)), z = c(d.vx / 130, 10), ry = c(d.vx / 70, 22), rx = c(-d.vy / 70, 22);
      d.g.style.transform = `translate(${d.gx.toFixed(1)}px,${d.gy.toFixed(1)}px) translate(-50%,-60%) perspective(700px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotate(${z.toFixed(1)}deg) skewX(${(-z * .35).toFixed(1)}deg)`;
      Drag.light(d.g.querySelector('.face'), .5 - ry / 44, .4 - rx / 60);
      if (Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.px - d.gx) + Math.abs(d.py - d.gy) > .8) d.raf = requestAnimationFrame(step);
    }; d.raf = requestAnimationFrame(step);
  }
};
function dropOn(k, drag) {
  const l = Table.drops(sel).get(k) || []; if (l.length !== 1) return false; const [o, t] = l[0]; if (!drag && risk(o) && UI.arm !== o) { pickOpt(o); return true; } UI.auto = t || null; choose(o); return true;
}
document.addEventListener('pointermove', e => {
  const d = Drag.on; if (d) {
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.g && Math.hypot(dx, dy) > 8) { clearTimeout(Drag.t); if (!d.can) return; sel = d.u; hidePeek(); d.g = document.body.appendChild(d.el.cloneNode(true)); d.g.className = 'card dragging'; d.g.removeAttribute('data-a'); d.g.insertAdjacentHTML('beforeend', `<span class="dgc"></span>`); document.body.classList.add('dragon'); renderTable(); Sound.emit('paper', { kind: 'lift' }); }
    if (d.g) { const k = overKey(e), l = Table.drops(d.u).get(k), ch = l?.length === 1 ? Table.chip(l[0][0]) || '<span class="delta ok">No cost</span>' : l ? `<span class="delta ok">${l.length} options</span>` : ''; if (d.k !== k) { d.k = k; d.g.querySelector('.dgc').innerHTML = ch; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); if (l) (Table.slot(k)?.querySelector('.card') || document.querySelector(`[data-drop="${k}"]`))?.classList.add('over'); } d.px = e.clientX; d.py = e.clientY; Drag.follow(d); } return;
  }
  if (e.pointerType === 'touch' || Motion.calm()) return; const c = e.target.closest?.('.mesa .card'); if (!c) return; if (!c.closest('.inhand')) { const r = c.getBoundingClientRect(), f = c.querySelector('.face'); f.style.setProperty('--ax', ((.5 - (e.clientX - r.left) / r.width) * 8).toFixed(1) + 'px'); f.style.setProperty('--ay', ((.5 - (e.clientY - r.top) / r.height) * 8).toFixed(1) + 'px'); Drag.light(f, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, c.closest('.lk')); return; } const r = c.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); c.style.setProperty('--ry', ((x - .5) * 16).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 12).toFixed(1) + 'deg'); Drag.light(c.querySelector('.face'), x, y);
});
const overKey = e => { const x = document.elementFromPoint(e.clientX, e.clientY), s = x?.closest?.('.slot:not(.inhand)'), p = x?.closest?.('[data-drop]'); return p ? p.dataset.drop : s?.dataset.k ? s.dataset.k.replace(/^[cs]/, '') : x?.closest?.('.mesa') && !x.closest('.fan') ? 'mesa' : ''; };
document.addEventListener('pointerdown', e => {
  if (!G || modal || e.button) return; const c = e.target.closest?.('.card'); if (!c || !c.dataset.v) return; const u = +c.dataset.v, id = c.dataset.id; Drag.on = { u, el: c, x: e.clientX, y: e.clientY, can: !!c.closest('.inhand') && hot(u) };
  clearTimeout(Drag.t); Drag.t = setTimeout(() => { if (Drag.on && !Drag.on.g) { Drag.on = null; Drag.mute = 1; inspect(u, id); } }, 480);
});
const endDrag = (e, ok) => { clearTimeout(Drag.t); const d = Drag.on; Drag.on = null; if (!d?.g) return; const k = overKey(e); d.g.remove(); document.body.classList.remove('dragon'); document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); Drag.mute = 1; setTimeout(() => { Drag.mute = 0; }, 60); const far = d.y - e.clientY > Math.max(60, d.el.offsetHeight * .45); if (!ok || (k === 'mesa' && !far) || !dropOn(k, 1)) renderTable(); };
document.addEventListener('pointerup', e => endDrag(e, true)); document.addEventListener('pointercancel', e => endDrag(e, false));
document.addEventListener('click', e => { if (Drag.mute) { Drag.mute = 0; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('contextmenu', e => { const c = e.target.closest?.('.card,[data-peek]'); if (!G || !c) return; e.preventDefault(); clearTimeout(Drag.t); Drag.on = null; if (c.dataset.id) inspect(+c.dataset.v, c.dataset.id); });
document.addEventListener('dragstart', e => { if (G) e.preventDefault(); });
document.addEventListener('keydown', e => { if (!G || modal || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const c = document.activeElement?.closest?.('.card'); if (/^i$/i.test(e.key) && c) { e.preventDefault(); inspect(+c.dataset.v, c.dataset.id); } if (/^h$/i.test(e.key)) A.log(); });
// Pointing at one of your minions lights up the cards it can use.
const linkTo = el => { const u = el?.dataset?.v, m = G && !modal && u && el.closest('.mine .min') ? G.find(+u) : null; if ((UI.hov || null) === (m || null)) return; UI.hov = m; document.querySelectorAll('.fan .inhand').forEach(s => { const h = Elig.hand(+s.querySelector('.card').dataset.v); s.classList.toggle('linked', !!(m && h && Elig.compat(m, h))); }); document.querySelectorAll('.mine .linksrc').forEach(x => x.classList.remove('linksrc')); if (m) el.closest('.slot').classList.add('linksrc'); };
document.addEventListener('pointerover', e => { if (G && e.pointerType !== 'touch') linkTo(e.target.closest?.('.card')); }); document.addEventListener('focusin', e => { if (!G) return; const c = e.target.closest?.('.card'); linkTo(c); if (c && c.matches(':focus-visible')) peekCard(c); else hidePeek(); });
document.addEventListener('keydown', e => {
  if (!G || modal || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (/^p$/i.test(e.key)) A.pause(); if (e.key === ' ' && !Q && !e.target.closest('button')) { e.preventDefault(); UI.step(); }
  const c = e.target.closest?.('.inhand .card'); if (c && /^Arrow(Left|Right)$/.test(e.key)) { const l = [...document.querySelectorAll('.inhand .card')], n = l[(l.indexOf(c) + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length]; n?.focus({ preventScroll: true }); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
Object.assign(A, {
  pour(v) { const o = Q?.opts[+v]; if (!o || Q.q !== 'influence') return; const n = Table.full(o); if (Q.p.pool - n < 3 && UI.arm !== o) { UI.arm = o; UI.armW = `leaves you with ${Q.p.pool - n} pool`; renderTable(); return; } UI.pour = { un: o.un, n: n - 1 }; UI.poured = 1; choose(o); },
  more: () => { UI.more = true; renderTable(); },
  topmenu() { UI.top = !UI.top; renderTable(); },
  pause: () => UI.pause(), step: () => UI.step(),
  tap(v, b) {
    const u = +v; if (modal || !u) return inspect(0, b.dataset.id);
    if (sel && sel !== u && dropOn(String(u))) return;
    if (Q?.q === 'influence') { const o = Q.opts.find(o => o.k === 'inf' && o.ref === u); if (o) return A.pour(Q.opts.indexOf(o)); }
    if (hot(u) && sel && sel !== u && G.ps[Net.i].ready.some(m => m.u === sel)) { const l = Q.opts.filter(o => o.hand === u && o.ref === sel); if (l.length === 1) return pickOpt(l[0]); if (l.length) { UI.as = sel; sel = u; Sound.emit('ui', { kind: 'select' }); renderTable(); return; } } UI.as = null;
    if (hot(u)) { const l = Q.opts.filter(o => o.ref === u || o.hand === u); if (l.length === 1 && [...AIMQ, 'discardPhase', 'discard', 'influence', 'scene'].includes(Q.q)) return pickOpt(l[0]); sel = sel === u ? null : u; UI.hov = sel && G.ps[Net.i].ready.find(m => m.u === sel) || null; Sound.emit('ui', { kind: 'select' }); renderTable(); if (document.activeElement === b && b.matches(':focus-visible')) $('.opts .opt')?.focus(); return; }
    if (b.dataset.off) { AudioManager.fx('chain'); if (Motion.on()) b.animate([{ translate: '0 0' }, { translate: '-5px 0' }, { translate: '5px 0' }, { translate: '0 0' }], 160); } inspect(u, b.dataset.id);
  },
  pl(v) { if (Table.lit?.has('p' + v)) { if (sel) { if (dropOn('p' + v)) return; } else { const o = Q?.opts.find(o => Table.keyOf(o) === 'p' + v); if (o) return choose(o); } } modal = mPlayer(+v); renderTable(); },
  log() { UI.log = !UI.log; renderTable(); }, calm() { S.calm = !S.calm; saveCfg(); G ? renderTable() : render(); }
});
