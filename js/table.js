// Mesa: lê o estado do motor (G) e a pergunta aberta (Q). Não altera regras; só desenha, anima e devolve a opção escolhida.
const PHASES = [['destravar', 'Destravar'], ['mestre', 'Mestre'], ['servos', 'Servos'], ['influência', 'Influência'], ['descarte', 'Descarte']];
const CPH = [['pre', 'Antes da distância'], ['range', 'Distância'], ['strike', 'Golpe'], ['damage', 'Dano'], ['press', 'Pressão']];
const AIMQ = ['target', 'mtarget', 'feed', 'victim', 'titleTo'], WATCH = ['block', 'vote', 'bleedReact', 'raiseInt', 'raiseSt', 'delay', 'obey'];
const GLOSS = [
  [/\bbleed/i, 'Bleed', 'Ação que tira pool de outro Matusalém, em geral da sua presa.'], [/\bstealth\b/i, 'Stealth', 'Furtividade. O bloqueio só funciona se o intercept for igual ou maior.'], [/\bintercept\b/i, 'Intercept', 'Percepção de quem tenta bloquear.'],
  [/\(D\)|Ⓓ/i, 'Ⓓ Ação dirigida', 'Só o Matusalém que é alvo pode tentar bloquear.'], [/\bunlock/i, 'Unlock', 'Destravar: a carta volta à posição vertical e pode ser usada.'], [/\block(?:ed|s)?\b/i, 'Lock', 'Travar: girar a carta. Travado, o servo não age nem bloqueia.'], [/\bwakes?\b/i, 'Wake', 'O servo travado pode bloquear e reagir como se estivesse destravado.'],
  [/\btorpor\b/i, 'Torpor', 'Vampiro fora de combate. Pode ser resgatado ou diablerizado.'], [/\bmaneuver/i, 'Maneuver', 'Manobra: troca entre distância curta e longa.'], [/\bpress\b/i, 'Press', 'Pressão: continua ou encerra o combate no fim da rodada.'], [/\bfirst strike\b/i, 'First strike', 'O golpe resolve antes do golpe do oponente.'], [/\badditional strike/i, 'Additional strike', 'Golpe extra na mesma rodada.'],
  [/\bdodge\b/i, 'Dodge', 'Esquiva: anula o golpe do oponente, mas não causa dano.'], [/combat ends/i, 'Combat ends', 'O combate acaba antes de qualquer golpe.'], [/aggravated/i, 'Aggravated', 'Dano agravado: não se cura com sangue e pode queimar um vampiro ferido.'], [/\bprevent/i, 'Prevent', 'Cancela pontos de dano antes que façam efeito.'], [/\d ?R\b/, 'R (à distância)', 'O golpe também funciona à distância longa.'],
  [/\blimited\b/i, 'Limited', 'Só um aumento deste tipo por ação ou rodada.'], [/\btrifle\b/i, 'Trifle', 'Mestre que devolve a ação de mestre, uma vez por turno.'], [/out-of-turn/i, 'Out-of-turn', 'Mestre jogado no turno de outro; gasta sua próxima ação de mestre.'], [/\bunique\b/i, 'Unique', 'Só uma em jogo. Se houver outra, as duas são contestadas.'], [/referendum|\bvotes?\b/i, 'Referendum', 'Votação: passa se houver mais votos a favor do que contra.'], [/\bthe edge\b/i, 'Edge', 'Vantagem de quem deu o último bleed: 1 de pool por turno ou 1 voto.'], [/\bburn/i, 'Burn', 'Queimar: pagar o recurso ou mandar a carta para as cinzas.']
];

const UI = {
  stack: [], held: {}, log: false, auto: null,
  onLog(l) { if (l.cls && l.cls !== 'card' && l.cls !== 'turn') UI.say = l; },
  onCard(c, p, r, m) {
    UI.last = c; const k = G.a || 't' + G.turnNo + G.phase; if (k !== UI.sk) { UI.sk = k; UI.stack = []; } UI.stack.push({ c, by: m ? G.name(m) : p.name, id: ++UI.n || (UI.n = 1) }); Sound.emit('paper', { kind: 'play' });
    const d = r?.req?.reduce((b, q) => (!b || q[1] > b[1] ? q : b), null); if (d && Motion.on()) { const el = Table.slot('c' + m?.u) || Table.slot(m?.u); if (el) Motion.seal(el, d[0], d[1] > 1); }
  },
  onHit(x, n) {
    if (!Motion.on()) { UI.flash = x; return; }
    if (x.hand) { const a = G.a, i = x.i, from = a && (Table.slot('c' + a.m.u) || Table.slot(a.m.u)), to = Table.med(i); if (!to) return; UI.held[i] = (UI.held[i] ?? x.pool + n); const tk = UI.tk = {}; Motion.flow(from && Motion.mid(from), Motion.mid(to), n).then(() => { delete UI.held[i]; UI.shown[i] = G?.ps[i]?.pool; Motion.impact(Table.med(i), '−' + n); Motion.stop(); Sound.emit('vitae', { kind: 'hit', n }); draw(); }); setTimeout(() => { if (UI.held[i] !== undefined && UI.tk === tk) { delete UI.held[i]; draw(); } }, 1500); }
    else { Motion.impact(Table.slot('c' + x.u)?.querySelector('.card') || Table.slot(x.u), '−' + n); Motion.stop(); Sound.emit('vitae', { kind: 'wound', n }); }
  },
  async beat(ms) { draw(); const t = ms * SPEED[S.speed][1]; if (t > 0) await new Promise(r => setTimeout(r, t)); else if (Math.random() < .05) await new Promise(r => setTimeout(r)); UI.flash = null; },
  ask(p, q) {
    const au = UI.auto; UI.auto = null; if (au && AIMQ.includes(q.q)) { const o = q.opts.find(o => Table.keyOf(o) === au); if (o) return Promise.resolve(o); }
    Sound.duck(WATCH.includes(q.q)); return new Promise(ok => { Q = { ...q, p, ok }; sel = null; draw(); });
  },
  reset() { Object.assign(UI, { stack: [], held: {}, shown: {}, auto: null, say: null, sk: null, flash: null, log: false }); }
};
let pend = 0; const draw = () => { if (pend) return; pend = 1; const go = () => { if (pend) { pend = 0; if (G) renderTable(); } }; requestAnimationFrame(go); setTimeout(go, 120); };
// Escolhas caras ou decisivas pedem um segundo toque; arrastar até o alvo já é um gesto deliberado.
function risk(o) {
  if (!o || Cena.on || !Q) return ''; const a = G.a, p = Q.p; if (o.pass) return a?.k === 'bleed' && a.tp === p && a.bleed() >= p.pool && ['block', 'bleedReact'].includes(Q.q) ? 'este bleed expulsa você' : '';
  for (const [t, x, y] of Table.delta(o)) { if (t === 'Sangue' && x > 0 && y === 0) return 'gasta o último sangue'; if (t === 'Pool' && y <= 0) return 'zera seu pool'; }
  if (['discard', 'discardPhase'].includes(Q.q) && o.k === 'disc') { const c = o.h.c; parseCard(c); if (c.modes[0]?.e.uniq && ![...p.hand, ...p.lib].some(h => h !== o.h && h.c.id === c.id)) return 'única cópia no deck'; } return '';
}
function pickOpt(o) { if (!o) return; const r = risk(o); if (r && UI.arm !== o) { UI.arm = o; UI.armW = r; clearTimeout(UI.armT); UI.armT = setTimeout(() => { if (UI.arm === o) { UI.arm = null; if (G) renderTable(); } }, 5000); renderTable(); return; } choose(o); }
// Motivo curto de uma carta da mão não servir agora.
function whyNot(u) {
  const p = G?.ps[0], h = p?.hand.find(x => x.u === u); if (!h || hot(u)) return ''; if (!Q) return G.cur === p ? '' : 'não é sua vez.'; const c = h.c, ks = new Set(c.modes.map(r => r.k)), vs = G.ready(p), can = vs.filter(m => c.modes.some(r => G.can(m, c, r)));
  if (ks.has('M')) { if (Q.q !== 'master') return 'só na fase de mestre.'; return G.cost(c)[1] >= p.pool ? 'falta pool.' : 'sem alvo ou requisito.'; }
  if (!can.length) return c.dr.length ? `nenhum servo com ${c.dr.map(d => DISC[d]).join(' ou ')}.` : 'nenhum servo cumpre o requisito.'; if (!can.some(m => G.pays(p, m, c))) return c.cost?.[0] === 'P' ? 'falta pool.' : 'falta sangue.';
  if (Q.q === 'action') { if (can.every(m => m.locked)) return 'servos travados.'; if (ks.has('C')) return 'só em combate.'; if (ks.has('R')) return 'só como reação.'; if (ks.has('AM')) return 'só durante uma ação.'; } return 'não serve neste momento.';
}
const choose = o => { const q = Q; if (!q) return; Q = null; UI.arm = null; sel = null; hidePeek(); Sound.duck(false); if (q.q === 'vote' && !o.pass) Sound.emit('wax'); q.ok(o); draw(); };
const hot = u => !!Q && Q.opts.some(o => o.ref === u || o.hand === u);
// Miniatura simples, usada nas folhas (cinzas, mão revelada).
const cardEl = (c, u, w) => `<button class="thumb" style="width:${w}px" data-a="card" data-v="${c.id}" data-peek="${esc(c.img)}" aria-label="${esc(c.n)}"><img src="${esc(c.img)}" alt="" loading="lazy"></button>`;

const Table = {
  slot: k => document.querySelector(`#app [data-k="${k}"]`), med: i => document.querySelector(`#app [data-med="${i}"]`),
  disc: (d, s) => (DISC[d] ? `<img class="dsc ${s ? 'sup' : ''}" alt="${esc(DISC[d])}${s ? ' superior' : ''}" src="assets/disc/${s ? 'sup' : 'inf'}/${d}.svg" onerror="this.hidden=true">` : ''),
  keyOf: o => (o.p && !o.h && !o.m ? 'p' + o.p.i : String(o.x?.hand ? 'p' + o.x.i : o.x?.u ?? o.m?.u ?? o.it?.u ?? o.ref ?? '')),
  // Frente da carta: só o essencial. O texto completo fica na inspeção.
  short(c) { if (c._s !== undefined) return c._s; parseCard(c); const t = [...new Set(c.modes.map(r => brief(r.e, r.k)).filter(Boolean))].slice(0, 2).join(' · '); return c._s = t || c.ty.map(t => TYPEPT[t]).join(', '); },
  face(c, o = {}) {
    const ds = c.k ? (c.d || []).map(d => [d.toLowerCase(), d !== d.toLowerCase()]) : c.dr.map(d => [d, c.modes?.some(r => r.req.some(q => q[0] === d && q[1] > 1))]);
    return `<span class="face ${c.k ? 'vmp' : 'lib'}"><img class="pic" src="${esc(c.img)}" alt="" draggable="false" onerror="this.hidden=true"><span class="nm">${esc(c.n.split(',')[0])}</span>${c.k ? `<span class="cap">${o.cap ?? c.cap}</span>` : c.cost && +c.cost[1] >= 0 || c.cost?.[1] === 'X' ? `<span class="cost ${c.cost[0] === 'P' ? 'pool' : ''}" title="${c.cost[0] === 'P' ? 'Custo em pool' : 'Custo em sangue'}">${esc(c.cost[1])}</span>` : ''}<span class="foot"><span class="dss">${ds.slice(0, 6).map(([d, s]) => this.disc(d, s)).join('')}</span>${c.k ? '' : `<span class="txt">${esc(this.short(c))}</span>`}</span><i class="glare"></i></span>`;
  },
  // Espaço da carta: o espaço é o alvo do ponteiro e do FLIP; a carta dentro dele gira e sobe.
  card(c, u, o = {}) {
    const v = this.lit, on = v?.has(String(o.k ?? u)), k = o.k ?? u; return `<span class="slot ${o.cls || ''} ${o.lock ? 'lk' : ''}" data-k="${k}" ${o.style ? `style="${o.style}"` : ''}><button class="card ${hot(u) && !o.k ? 'hot' : ''} ${o.off ? 'off' : ''} ${UI.arm && UI.arm.ref === u && !UI.arm.pass && !sel ? 'armed' : ''} ${sel === u ? 'sel' : ''} ${on ? 'lit' : v && sel !== u && !o.k ? 'dim' : ''}" ${o.off ? 'data-off="1"' : ''} data-a="tap" data-v="${u}" data-id="${c.id}" ${o.nopeek ? '' : `data-peek="${esc(c.img)}"`} aria-label="${esc(c.n)}${o.say ? ', ' + o.say : ''}"><span class="shade"></span>${this.face(c, o)}</button>${o.after || ''}</span>`;
  },
  minion(m, o = {}) {
    const cp = m.ally ? null : G.cap(m), low = !m.ally && m.blood < 2 && !m.torpor, act = G.a && (G.a.m === m || G.a.cand === m || G.a.tm === m) || G.cb?.S.some(s => s.m === m);
    return this.card(m.c, m.u, { cls: `min ${act ? 'act' : ''} ${o.cls || ''}`, k: o.k, lock: m.locked && !o.k, cap: cp ?? undefined, say: `${m.blood} de ${m.ally ? 'vida' : 'sangue'}${cp ? ' de ' + cp : ''}${m.locked ? ', travado' : ''}${m.torpor ? ', em torpor' : ''}`, after: `<span class="blood ${low ? 'low' : ''} ${UI.flash === m ? 'was' : ''}" style="--f:${cp ? m.blood / cp : 1}"><i></i><b>${m.blood}${cp ? `<small>/${cp}</small>` : ''}</b></span>${m.att.length ? `<span class="atn" title="${esc(m.att.map(a => a.c.n).join(', '))}">+${m.att.length}</span>` : ''}${G.title(m) ? `<span class="ttl">${esc(G.title(m))}</span>` : ''}` });
  },
  perm(x) { return this.card(x.c, x.u, { cls: 'perm', lock: x.locked, after: x.n ? `<span class="cnt">${x.n}</span>` : '' }); },
  medal(p) {
    const me = G.ps[0], n = G.ps.length, pool = UI.held[p.i] ?? p.pool, k = 'p' + p.i, r = p === me ? '' : p === G.next(me) ? 'Presa' : p === G.prev(me) ? 'Predador' : '';
    return `<button class="med ${G.cur === p ? 'cur' : ''} ${UI.flash === p ? 'was' : ''} ${this.lit?.has(k) ? 'lit' : ''}" data-a="pl" data-v="${p.i}" data-drop="${k}" aria-label="${esc(p.name)}: ${p.out ? 'expulso' : pool + ' de pool'}"><span class="gem ${p.out ? 'dry' : ''}" data-med="${p.i}"><span class="glass2"><span class="lvl" style="--l:${p.out ? 0 : Math.min(1, .12 + pool / 34).toFixed(2)}"><i class="wv b"></i><i class="wv"></i><i class="bub"></i><i class="bub b"></i></span></span><b>${p.out ? '–' : pool}</b>${p === me && !me.bot && Gate.me ? crest(Gate.me.crest) : ''}</span><span class="who"><b>${esc(p.name)}</b><span>${p.out ? 'Expulso' : [r && n > 1 ? `<em>${n === 2 && r ? 'Presa e predador' : r}</em>` : '', G.edge === p ? '<em class="edge">Edge</em>' : '', p.vp ? `<em>${String(p.vp).replace('.', ',')} VP</em>` : '', p === me ? '' : `${p.hand.length} na mão`].filter(Boolean).join(' ')}</span></span></button>`;
  },
  unc(u, mine) { return mine ? this.card(u.c, u.u, { cls: 'un', say: `influência ${u.blood} de ${u.c.cap}`, after: `<span class="cnt">${u.blood}/${u.c.cap}</span>` }) : `<span class="slot un back" data-k="${u.u}" aria-label="Vampiro não controlado, ${u.blood} de sangue"><span class="bk"></span><span class="cnt">${u.blood}</span></span>`; },
  torpor(p) { const t = p.ready.filter(m => m.torpor); return t.length ? `<div class="torpor" role="group" aria-label="Torpor"><span class="tag">Torpor</span><div class="cards">${t.map(m => this.minion(m, { cls: 'cold' })).join('')}</div></div>` : ''; },
  seat(p) { const w = p.ready.reduce((s, m) => s + (m.torpor ? 1.1 : m.locked ? 1.4 : 1), 0) || 1, k = p.ready.length; return `<section style="--w:min(var(--fw),calc((97vw / ${G.ps.length - 1} - ${14 + k * 8}px) / ${w.toFixed(1)}))" class="seat ${G.cur === p ? 'cur' : ''} ${p.out ? 'out' : ''}" aria-label="${esc(p.name)}">${this.medal(p)}${p.out ? '' : `<div class="line"><div class="cards ready">${p.ready.filter(m => !m.torpor).map(m => this.minion(m)).join('')}</div>${this.torpor(p)}</div><div class="cards low">${p.perms.map(x => this.perm(x)).join('')}${p.unc.map(u => this.unc(u)).join('')}</div>`}</section>`; },
  track() { const c = G.cb, l = c ? CPH : PHASES, cur = c ? c.ph : G.phase, i = l.findIndex(x => x[0] === cur); return `<ol class="track ${c ? 'fight' : ''}" aria-label="${c ? 'Fases do combate' : 'Fases do turno'}">${l.map(([k, t], j) => `<li class="${j === i ? 'on' : j < i ? 'done' : ''}" ${j === i ? 'aria-current="step"' : ''}>${t}</li>`).join('')}</ol>`; },
  // Arco central: quem age contra quem responde, com os dois números lado a lado.
  arc() {
    const a = G.a, r = G.ref, c = G.cb, pile = UI.stack.length && (a || UI.sk === 't' + G.turnNo + G.phase) ? `<div class="pile" aria-label="Cartas jogadas">${UI.stack.slice(-5).map((s, i, l) => this.card(s.c, 0, { k: 's' + s.id, cls: 'played', style: `--i:${i - (l.length - 1) / 2}` })).join('')}</div>` : '';
    const num = (l, n, ic, cls = '') => `<div class="stat ${cls}"><span class="ico ${ic}" aria-hidden="true"></span><b>${n}</b><span>${l}</span></div>`, none = t => `<span class="slot ghost"><span class="hole">${esc(t)}</span></span>`;
    if (c) { const s = c.S; return `<div class="arc fight ${c.range}"><div class="side l">${this.minion(s[0].m, { k: 'c' + s[0].m.u })}</div><div class="mid"><p class="cap1">Rodada ${c.r || 1}</p><p class="rng">${c.range === 'close' ? 'Distância curta' : 'Distância longa'}</p>${pile}</div><div class="side r">${this.minion(s[1].m, { k: 'c' + s[1].m.u })}</div></div>`; }
    if (r) { const d = [...r.t.d].filter(([q, n]) => n && !q.out).map(([q, n]) => `<span>${esc(q.name.split(' · ')[0])} <b class="${n < 0 ? 'neg' : ''}">${n > 0 ? '+' : '−'}${Math.abs(n)}</b></span>`).join(''); return `<div class="arc vote"><div class="mid"><p class="cap1">${esc(r.title)}</p><div class="duo">${num('a favor', r.f, 'yes', r.f > r.c ? 'win' : '')}<i class="vs"></i>${num('contra', r.c, 'no', r.c >= r.f ? 'win' : '')}</div>${d ? `<p class="fx">${d}</p>` : r.t.note ? `<p class="fx">${esc(r.t.note)}</p>` : ''}</div></div>`; }
    if (a && !a.m.gone) {
      const st = a.stealth(), b = a.cand, it = b ? G.icept(b, a) : null, t = a.tm?.c?.img && !a.tm.hand && a.tm.att ? a.tm : null;
      return `<div class="arc"><div class="side l">${this.minion(a.m, { k: 'c' + a.m.u })}</div><div class="mid"><p class="cap1">${esc(a.title)}${a.k === 'bleed' ? ` <span class="drop">${a.bleed()}</span>` : ''}</p><div class="duo">${num('Stealth', st, 'st', b && st > it ? 'win' : '')}<i class="vs"></i>${num('Intercept', it ?? '–', 'in', b && it >= st ? 'win' : '')}</div>${pile}</div><div class="side r">${b ? (b.fake ? none(b.c.n) : this.minion(b, { k: 'c' + b.u })) : t && !t.gone ? this.minion(t, { k: 'c' + t.u }) : a.tp ? none(a.tp.name.split(' · ')[0]) : none('Sem bloqueio')}</div></div>`;
    }
    return pile ? `<div class="arc solo"><div class="mid">${pile}</div></div>` : '';
  },
  // Custo exato antes de confirmar.
  delta(o) {
    if (!o || o.pass || !Q) return []; const p = Q.p; let b = 0, q = 0; const h = o.h, m = o.by || o.m || (o.pay && (Q.q === 'raiseInt' ? Q.b : G.a?.m));
    if (h?.c && ['play', 'master', 'event'].includes(o.k) || o.hand) { [b, q] = G.cost(h.c, o.m, o.e); b += o.e?.extra || 0; } if (o.act) { b += o.act.bc || 0; q += o.act.pc || 0; } if (o.pay) b += o.pay.c || 0; if (o.loc) { b += o.loc.bc || 0; q += o.loc.pc || 0; } if (o.k === 'inf' || o.k === 'crypt') q++; if (o.k === 'back') q--; if (o.k === 'leave') b += 2; if (o.k === 'anarch') b += o.c; if (o.S?.c && o.k !== 'play') b += o.S.c;
    const r = []; if (b && m?.blood !== undefined) r.push(['Sangue', m.blood, Math.max(0, m.blood - b)]); else if (b) r.push(['Sangue', null, -b]); if (q) r.push(['Pool', p.pool, p.pool - q]); return r;
  },
  chip(o) { return this.delta(o).map(([t, a, b]) => `<span class="delta ${t === 'Pool' ? 'pl' : ''}">${t} ${a === null ? b : `${a} → ${b}`}</span>`).join(''); },
  // Alvos válidos da carta escolhida: chave do alvo → opções que ele confirma.
  drops(u) {
    const r = new Map(), add = (k, o, t) => { if (!r.has(k)) r.set(k, []); r.get(k).push([o, t]); }; if (!Q) return r;
    for (const o of Q.opts) { if (o.hand !== u && o.ref !== u) continue; const byHand = o.hand === u || (o.h?.u === u); if (o.ts) for (const t of o.ts) add(t.hand ? 'p' + t.i : String(t.u), o, t.hand ? 'p' + t.i : String(t.u)); else if (o.tm) add(String(o.tm.u), o); else if (o.k === 'bleed' && o.dir) add('p' + G.next(Q.p).i, o); if (byHand && o.m) add(String(o.m.u), o); if (byHand && !o.ts && (!o.m || o.k === 'play')) add('mesa', o); if (o.un) add(String(o.un.u), o); }
    return r;
  },
  // Rótulo em até três palavras; o detalhe vai na segunda linha. O leitor de tela recebe o texto inteiro.
  words(l) {
    const n = l.trim().split(/\s+/).length; if (n <= 3) return [l, '']; let m = l.match(/^(Bleed de \d+) (em .+)$/) || l.match(/^(\+\d+|Devolver \d|Novo vampiro|Virar Anarch|Entrar em combate|Golpe de mão) (.+)$/) || l.match(/^([^:(]+?)(?::\s+|\s+(?=\())(.+)$/) || l.match(/^(Bloquear|Resgatar|Diablerizar|Equipar|Contratar|Recrutar|Queimar|Roubar|Pegar|Manobrar|Pressionar|Fundir|Pagar|Jogar) (.+)$/); if (m) return [m[1], m[2].replace(/^\((.*)\)$/, '$1')]; const w = l.split(' '); return [w.slice(0, 2).join(' '), w.slice(2).join(' ')];
  },
  prompt(vis) {
    if (!Q || Q.quiet) return ''; const all = Q.opts.map((o, i) => [o, i]), B = (o, i, l) => { const arm = UI.arm === o, [t, s] = arm ? ['Confirmar', UI.armW] : this.words(l || o.label), s2 = [s, arm ? '' : o.sub].filter(Boolean).join(' · '); return `<button class="opt ${o.pass ? 'pass' : ''} ${arm ? 'armed' : ''}" data-a="opt" data-v="${i}" aria-label="${esc(arm ? `Confirmar ${l || o.label}: ${UI.armW}` : [l || o.label, o.sub].filter(Boolean).join(', '))}" ${o.card || o.h?.c ? `data-peek="${esc((o.card || o.h.c).img)}"` : ''}><span>${esc(t)}${o.r?.req?.some(q => q[1] > 1) ? ' <em class="supl">superior</em>' : ''}${s2 ? `<small>${esc(s2)}</small>` : ''}</span>${this.chip(o)}</button>`; }; let h, hint = '';
    if (sel) { const l = all.filter(([o]) => o.ref === sel || o.hand === sel), c = cardBy(sel); h = l.map(([o, i]) => B(o, i, o.who && o.hand === sel ? `${o.who}: ${o.label}` : o.label)).join('') + '<button class="opt pass" data-a="unsel">Voltar</button><button class="opt pass" data-a="seecard">Inspecionar</button>'; return this.ribbon(c ? c.n : Q.t, h, this.drops(sel).size ? 'Arraste ou toque num alvo aceso' : ''); }
    const many = all.filter(([o]) => !o.pass).length > 5, held = many ? all.filter(([o]) => !o.pass && (vis.has(o.ref) || vis.has(o.hand))) : [], left = all.filter(x => !held.includes(x)); if (held.length) hint = AIMQ.includes(Q.q) ? 'Toque num alvo aceso' : 'Toque numa carta acesa para ver o que ela faz';
    if (left.length > 14) { const g = new Map(); for (const [o, i] of left) { const k = o.pass ? 'pass' + i : o.who || o.label; if (!g.has(k)) g.set(k, []); g.get(k).push([o, i]); } h = [...g.values()].flat().map(([o, i]) => B(o, i)).join(''); } else h = left.map(([o, i]) => B(o, i, o.who && !o.pass ? `${o.who}: ${o.label}` : o.label)).join('');
    if (UI.arm && !UI.arm.pass && held.some(([o]) => o === UI.arm) || (UI.arm?.k === 'disc')) hint = `Toque de novo para confirmar: ${UI.armW}`; return this.ribbon(Q.t, h, hint);
  },
  ribbon: (t, h, hint) => `<section class="ask" aria-live="polite"><h2>${esc(t)}</h2>${hint ? `<p class="hint">${hint}</p>` : ''}<div class="opts">${h}</div></section>`,
  // Fio de vitae entre assentos: gota aponta da mão do predador para a presa.
  thread() {
    const svg = document.getElementById('thread'); if (!svg) return; const al = G.alive(), a = G.a, big = a?.k === 'bleed' ? [a.p, a.tp] : Cena.on?.i === 0 && !Cena.on.done ? G.ps.slice(0, 2) : null, vote = !!G.ref || a?.k === 'polit', links = al.length > 1 ? al.map(p => [p, G.next(p)]) : []; if (big && !links.some(([x, y]) => x === big[0] && y === big[1])) links.push(big);
    const P = p => { const e = this.med(p.i); return e ? Motion.mid(e) : null; }; let h = ''; for (const [x, y] of links) { const A = P(x), B = P(y); if (!A || !B) continue; const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, side = Math.abs(dy) > 120, cx = (A[0] + B[0]) / 2 + (side ? (dx > 0 ? 1 : -1) * 30 : 0), cy = (A[1] + B[1]) / 2 + (side ? 60 : 46), mx = A[0] / 4 + cx / 2 + B[0] / 4, my = A[1] / 4 + cy / 2 + B[1] / 4, on = vote || big && x === big[0] && y === big[1]; h += `<g class="${on ? 'on' : ''}"><path d="M${A.map(Math.round)}Q${Math.round(cx)} ${Math.round(cy)} ${B.map(Math.round)}"/><path class="tip" d="M12 0-7 7-3 0-7-7Z" transform="translate(${Math.round(mx)} ${Math.round(my)}) rotate(${Math.round(Math.atan2(dy, dx) * 57.3)})"/></g>`; }
    if (svg._h !== h) { svg._h = h; svg.innerHTML = h; }
  }
};

function cardBy(u) { for (const p of G.ps) for (const x of [...p.hand, ...p.ready, ...p.unc, ...p.perms, ...p.ready.flatMap(m => m.att)]) if (x.u === u) return x.c; }

function renderTable() {
  const me = G.ps[0], see = me.bot || !me.out, foes = G.ps.slice(1), app = $('#app'), old = new Map(), was = new Map(), first = !$('.mesa'); UI.shown ||= {};
  const vis = new Set([...me.hand, ...G.ps.flatMap(p => [...p.ready, ...p.perms])].map(x => x.u)); for (const u of me.unc) vis.add(u.u);
  Table.lit = null; if (sel && Q) { const d = Table.drops(sel); Table.lit = new Set(d.keys()); } else if (Q && AIMQ.includes(Q.q)) Table.lit = new Set(Q.opts.filter(o => !o.pass).map(Table.keyOf));
  const move = Motion.on() && !first; if (move) for (const e of app.querySelectorAll('[data-k]')) { old.set(e.dataset.k, e.getBoundingClientRect()); was.set(e.dataset.k, e.classList.contains('lk')); }
  const foc = document.activeElement?.dataset?.a === 'opt', lg0 = $('.log'), stick = !lg0 || lg0.scrollHeight - lg0.scrollTop - lg0.clientHeight < 50, h = me.hand, mid = (h.length - 1) / 2;
  const rdy = me.ready.filter(m => !m.torpor), say = UI.say, lows = new Set(G.ps.flatMap(p => [...p.perms, ...p.unc]).map(x => x.u)), busy = (G.a || G.cb || G.ref) && !Q?.opts.some(o => lows.has(o.ref) || lows.has(o.x?.u) || lows.has(o.it?.u));
  morph(app, `<div class="mesa ${Motion.calm() ? 'calm' : ''} ${busy ? 'busy' : ''} n${foes.length}"><div class="top3d" aria-hidden="true"><div class="stone"><div class="velvet"></div></div><i class="candle a"></i><i class="candle b"></i></div><svg id="thread" aria-hidden="true">${$('#thread')?._h || ''}</svg>
  ${Table.track()}${Cena.bar()}<div class="tools">${Cena.on ? '' : '<button data-a="scenes" aria-label="Ajuda: rever cenas" title="Rever cenas"><span>?</span></button>'}<button data-a="log" aria-expanded="${UI.log}" aria-label="Histórico" title="Histórico (H)"><span>≡</span></button><button data-a="opts" aria-label="Ajustes" title="Ajustes"><span>⋯</span></button></div>
  <div class="seats">${foes.map(p => Table.seat(p)).join('')}</div>
  <div class="center">${Table.arc()}${say && !G.ref && !Q && !Cena.on?.done ? `<p class="say ${say.cls}">${esc(say.t)}</p>` : ''}${Cena.panel() || Table.prompt(vis)}${G.phase === 'fim' ? '<button class="opt" data-a="result">Ver resultado</button>' : ''}</div>
  <section class="mine ${G.cur === me ? 'cur' : ''}" aria-label="Sua região"><div class="left">${Table.medal(me)}<div class="cards low">${me.unc.map(u => Table.unc(u, true)).join('')}</div></div><div class="cards ready">${rdy.map(m => Table.minion(m)).join('') || (me.out ? '' : '<span class="empty">Nenhum servo pronto</span>')}</div><div class="right">${Table.torpor(me)}<div class="cards low">${me.perms.map(x => Table.perm(x)).join('')}</div></div></section>
  <div class="decks3"><button class="deckp lib" data-a="pl" data-v="0" aria-label="Biblioteca: ${me.lib.length} cartas"><b>${me.lib.length}</b><span>Biblioteca</span></button><button class="deckp cry" data-a="pl" data-v="0" aria-label="Cripta: ${me.crypt.length} cartas"><b>${me.crypt.length}</b><span>Cripta</span></button><button class="deckp ashp" data-a="ash" aria-label="Cinzas: ${me.ash.length} cartas"><b>${me.ash.length}</b><span>Cinzas</span></button></div>
  <div class="fan" role="group" aria-label="Sua mão" style="--n:${h.length}">${see ? h.map((x, i) => Table.card(x.c, x.u, { cls: 'inhand', nopeek: 1, off: !!Q && !sel && !AIMQ.includes(Q.q) && !hot(x.u), style: `--o:${(i - mid).toFixed(1)};--a:${Math.abs(i - mid).toFixed(1)}` })).join('') : ''}</div>
  <aside class="drawer ${UI.log ? 'open' : ''}" ${UI.log ? '' : 'inert'} aria-label="Histórico"><div class="row"><b>Rodada ${G.round}</b><span class="sp"></span><button class="btn ic" data-a="log" aria-label="Fechar histórico">×</button></div><div class="log">${(UI.log ? G.logs.slice(-160) : []).map(l => `<div class="${l.cls === 'turn' ? 'turn2' : l.cls === 'card' ? 'cd' : l.cls}">${esc(l.t)}</div>`).join('')}</div></aside></div>${modal ? modal() : ''}`);
  const lg = $('.log'); if (stick) lg.scrollTop = 1e6; if (foc) $('.opts .opt')?.focus({ preventScroll: true });
  if (move) animate(app, old, was); else if (!Motion.on()) UI.shown = {}; for (const p of G.ps) if (UI.held[p.i] === undefined) UI.shown[p.i] = p.pool;
  Table.thread();
}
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

// ---------- inspeção: texto completo, glossário e pilha, só quando pedidos
function inspect(u, id) { const c = (u && cardBy(u)) || DB.cards[id]; if (!c) return; hidePeek(); modal = mCard(c, u ? G?.find(u) : null, u && G ? whyNot(u) : ''); G ? renderTable() : render(); $('.sheet [data-a=close]')?.focus({ preventScroll: true }); }
const extras = c => { const g = GLOSS.filter(([re]) => re.test(c.x)), st = G && UI.stack.length ? UI.stack : []; return `${g.length ? `<details class="gl"><summary>Glossário (${g.length})</summary><dl>${g.map(([, t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl></details>` : ''}${st.length ? `<details class="gl"><summary>Pilha desta jogada (${st.length})</summary><ol>${st.map(s => `<li>${esc(s.by)}: ${esc(s.c.n)}</li>`).join('')}</ol></details>` : ''}`; };

// ---------- ponteiro: inclinação, arraste, toque longo
const Drag = { on: null, t: 0 };
function dropOn(k, drag) {
  const l = Table.drops(sel).get(k) || []; if (l.length !== 1) return false; const [o, t] = l[0]; if (!drag && risk(o) && UI.arm !== o) { pickOpt(o); return true; } UI.auto = t || null; choose(o); return true;
}
document.addEventListener('pointermove', e => {
  const d = Drag.on; if (d) {
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.g && Math.hypot(dx, dy) > 8) { clearTimeout(Drag.t); if (!d.can) return; sel = d.u; hidePeek(); d.g = document.body.appendChild(d.el.cloneNode(true)); d.g.className = 'card dragging'; d.g.removeAttribute('data-a'); d.g.insertAdjacentHTML('beforeend', `<span class="dgc"></span>`); document.body.classList.add('dragon'); renderTable(); Sound.emit('paper', { kind: 'lift' }); }
    if (d.g) { const k = overKey(e), l = Table.drops(d.u).get(k), ch = l?.length === 1 ? Table.chip(l[0][0]) || '<span class="delta ok">Sem custo</span>' : l ? `<span class="delta ok">${l.length} opções</span>` : ''; if (d.k !== k) { d.k = k; d.g.querySelector('.dgc').innerHTML = ch; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); if (l) (Table.slot(k)?.querySelector('.card') || document.querySelector(`[data-drop="${k}"]`))?.classList.add('over'); } d.g.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%) rotate(${Math.max(-8, Math.min(8, e.movementX))}deg)`; } return;
  }
  if (e.pointerType === 'touch' || Motion.calm()) return; const c = e.target.closest?.('.inhand .card'); if (!c) return; const r = c.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); c.style.setProperty('--ry', ((x - .5) * 16).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 12).toFixed(1) + 'deg'); c.style.setProperty('--gx', ((x - .5) * 60).toFixed(0) + '%');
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
addEventListener('resize', () => { if (G) Table.thread(); });
Object.assign(A, {
  tap(v, b) {
    const u = +v; if (modal || !u) return inspect(0, b.dataset.id);
    if (sel && sel !== u && dropOn(String(u))) return;
    if (hot(u)) { const l = Q.opts.filter(o => o.ref === u || o.hand === u); if (l.length === 1 && [...AIMQ, 'discardPhase', 'discard', 'influence', 'scene'].includes(Q.q)) return pickOpt(l[0]); sel = sel === u ? null : u; renderTable(); if (document.activeElement === b && b.matches(':focus-visible')) $('.opts .opt')?.focus(); return; }
    inspect(u, b.dataset.id);
  },
  pl(v) { if (Table.lit?.has('p' + v)) { if (sel) { if (dropOn('p' + v)) return; } else { const o = Q?.opts.find(o => Table.keyOf(o) === 'p' + v); if (o) return choose(o); } } modal = mPlayer(+v); renderTable(); },
  log() { UI.log = !UI.log; renderTable(); }, calm() { S.calm = !S.calm; saveCfg(); G ? renderTable() : render(); }
});
