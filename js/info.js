// Card knowledge for the interface: icons, eligibility, hand states and the card/rulings modal.
// Reads the engine, never changes a rule.
const ICP = {
  pass: 'M4 11h11l-4-4 2-2 7.500 7-7.500 7-2-2 4-4H4Z',
  mute: 'M3 9v6h4l5 5V4L7 9Zm12.500 3 3-3-1.500-1.500-3 3-3-3L9.500 9Zm-1 1-3 3 1.500 1.500 3-3 3 3 1.500-1.500-3-3Z', sound: 'M3 9v6h4l5 5V4L7 9Zm11-1.500v9a5 5 0 0 0 0-9ZM14 3v2.500a7 7 0 0 1 0 13V21a9.500 9.500 0 0 0 0-18Z',
  drop: 'M12 2c4 6 7 9.500 7 13a7 7 0 0 1-14 0c0-3.500 3-7 7-13Z', bleed: 'M4 4h16l-2 5-2-2-1 13-3-11-3 11L8 7 6 9Z', shield: 'M12 2 4 5v6c0 5 3.500 9 8 11 4.500-2 8-6 8-11V5Z', lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10Zm2.500 0h5V7a2.500 2.500 0 0 0-5 0Z',
  swap: 'M7 4 2 9l5 5v-3h9V7H7Zm10 6v3H8v4h9v3l5-5Z', sword: 'M20 2 9 11l4 4L22 4V2ZM8 12l-3 3 1.500 1.500L2 21l1 1 4.500-4.500L9 19l3-3Z', rescue: 'M12 2 5 10h4v7h6v-7h4ZM5 19h14v3H5Z', skull: 'M12 2a9 9 0 0 0-9 9c0 3 1.500 5.500 4 7v4h10v-4c2.500-1.500 4-4 4-7a9 9 0 0 0-9-9ZM8.500 13a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm7 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z',
  fire: 'M13 2c1 4-5 6-5 11 0 1-2-1-2-3-2 2-3 4-3 6a9 7 0 0 0 18 0c0-5-5-7-8-14Z', star: 'm12 2 3 7 7 .6-5.400 4.700L18.300 22 12 18l-6.300 4 1.700-7.700L2 9.600 9 9Z', card: 'M6 2h12v20H6Zm3 4v5h6V6Z', vote: 'M4 13h16v9H4Zm4-2 5-9 5 3-3.500 6Z', crown: 'm3 7 5 4 4-7 4 7 5-4-2 12H5Z', eye: 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7Zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z', hand: 'M6 12V5h2v6h1V3h2v8h1V4h2v7h1V6h2v10c0 4-2 6-5 6s-5-2-7-6l-2-4Z', gear: 'M10 2h4l.500 3 2.500 1.500 3-1 2 3.500-2.500 2v2l2.500 2-2 3.500-3-1-2.500 1.500-.500 3h-4l-.500-3L7 17.500l-3 1L2 15l2.500-2v-2L2 9l2-3.500 3 1L9.500 5ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', person: 'M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM3 22c0-5 4-8 9-8s9 3 9 8Z', cloud: 'M2 12c4-6 16-6 20 0-4 6-16 6-20 0Z', sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM11 1h2v4h-2Zm0 18h2v4h-2ZM1 11h4v2H1Zm18 0h4v2h-4Z'
};
const IC = n => `<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICP[n] || ICP.card}"/></svg>`;
const KICON = { A: 'bleed', AM: 'cloud', R: 'shield', C: 'sword', M: 'crown', P: 'vote', E: 'gear', T: 'person', L: 'person', V: 'sun', K: 'drop', W: 'star' };
const KNAME = { A: 'ACTION', AM: 'MODIFIER', R: 'REACTION', C: 'COMBAT', M: 'PLAY', P: 'VOTE', E: 'EQUIP', T: 'EMPLOY', L: 'RECRUIT', V: 'EVENT', W: 'PLAY' };
const KWHEN = {
  A: 'During your minion phase, as the action of a ready unlocked minion.', P: 'During your minion phase, as the action of a ready unlocked vampire. A referendum follows if it succeeds.', E: 'During your minion phase, as an equip action of a ready unlocked minion.', T: 'During your minion phase, as an employ action of a ready unlocked minion.', L: 'During your minion phase, as a recruit action of a ready unlocked minion.',
  AM: 'While one of your minions is acting.', R: 'While another Methuselah’s minion is acting, by a ready unlocked minion of yours (or one that can wake).', C: 'During combat, by one of your minions in that combat.', M: 'During your master phase, using a master phase action.', V: 'During your discard phase, using a discard phase action.', K: 'Once you control the vampire, after moving blood onto it during your influence phase.', W: 'As stated on the card.'
};
const GLOSS = [
  [/\bbleed/i, 'Bleed', 'An action that burns another Methuselah’s pool, usually your prey’s.'], [/\bstealth\b/i, 'Stealth', 'How hidden the action is. A block only works if intercept equals or beats it.'], [/\bintercept\b/i, 'Intercept', 'How well the blocking minion sees the action.'],
  [/\(D\)|Ⓓ/i, 'Directed action', 'Only the Methuselah being targeted can try to block.'], [/\bunlock/i, 'Unlock', 'Turn the card upright. It can be used again.'], [/\block(?:ed|s)?\b/i, 'Lock', 'Turn the card sideways. A locked minion cannot act or block.'], [/\bwakes?\b/i, 'Wake', 'A locked minion may block and react as if it were unlocked.'],
  [/\btorpor\b/i, 'Torpor', 'A wounded vampire out of play until rescued, or diablerized.'], [/\bmaneuver/i, 'Maneuver', 'Switch between close and long range.'], [/\bpress\b/i, 'Press', 'Continue or end combat after a round.'], [/\bfirst strike\b/i, 'First strike', 'Resolves before the opposing strike.'], [/\badditional strike/i, 'Additional strike', 'One more strike in the same round.'],
  [/\bdodge\b/i, 'Dodge', 'Avoids the opposing strike and deals no damage.'], [/combat ends/i, 'Combat ends', 'Combat stops before any other strike resolves.'], [/aggravated/i, 'Aggravated', 'Damage that cannot be mended with blood and can burn a wounded vampire.'], [/\bprevent/i, 'Prevent', 'Cancel points of damage before they take effect.'], [/\d ?R\b/, 'R (ranged)', 'The strike also works at long range.'],
  [/\blimited\b/i, 'Limited', 'Only one increase of this kind per action.'], [/\btrifle\b/i, 'Trifle', 'A master that gives the master phase action back, once per turn.'], [/out-of-turn/i, 'Out-of-turn', 'A master played on another turn. It uses up your next master phase action.'], [/\bunique\b/i, 'Unique', 'Only one can be in play. A second copy is contested.'], [/referendum|\bvotes?\b/i, 'Referendum', 'A vote. It passes with more votes for than against.'], [/\bthe edge\b/i, 'The Edge', 'Held by the last successful bleeder: 1 pool each turn, or 1 vote.'], [/\bburn/i, 'Burn', 'Pay the resource, or send the card to the ash heap.']
];
const plain = t => String(t).replace(/\{(?:[^{}|]*\|)?([^{}]*)\}/g, '$1').replace(/<([^<>]+)>/g, '$1').replace(/(^|[\s(])\/([^/\n]+)\/(?=[\s.,;:)]|$)/g, '$1$2');
// Official text with Discipline symbols drawn in place.
const rich = t => esc(plain(t)).replace(/\[([a-z]{3}|[A-Z]{3})\]/g, (m, d) => { const l = d.toLowerCase(); return DISC[l] ? Table.disc(l, d !== l) : m; });

const Elig = {
  hand: u => G?.ps[0]?.hand.find(h => h.u === u),
  needs(c) { const r = []; if (c.cr.length) r.push(c.cr.map(x => x[0].toUpperCase() + x.slice(1)).join(' or ')); if (c.dr.length) r.push(c.dr.map(d => DISC[d] || d).join(' or ')); return r.join(', '); },
  // Who, among your ready minions, could use this card right now or later this turn.
  who(c) {
    if (!G || c.k) return []; parseCard(c); const p = G.ps[0], need = this.needs(c), ks = new Set(c.modes.map(r => r.k)); if ([...ks].every(k => 'MVW'.includes(k))) return [];
    return p.ready.map(m => {
      const fit = c.modes.filter(r => !'MVW'.includes(r.k) && G.can(m, c, r)), turn = G.cur === p && !ks.has('R'); let why = '';
      if (m.torpor) why = 'in torpor'; else if (!fit.length) why = need ? `no ${need}` : 'does not meet the requirement'; else if (!fit.some(r => G.pays(p, m, c, 0, r.e))) why = c.cost?.[0] === 'P' ? 'not enough pool' : m.ally ? 'not enough life' : 'not enough blood'; else if (m.locked && !fit.some(r => r.e.wake || r.e.unl || r.k === 'C' || r.k === 'AM')) why = 'locked'; else if (m.fresh && turn && !fit.some(r => 'RC'.includes(r.k))) why = 'arrived this turn';
      const sup = fit.some(r => r.req.some(q => q[1] > 1)); return { m, ok: !why, why, sup };
    });
  },
  compat(m, h) { const c = h.c, p = G.ps[0]; parseCard(c); return m.ctrl === p && c.modes.some(r => !'MVW'.includes(r.k) && G.can(m, c, r) && G.pays(p, m, c, 0, r.e)); },
  why(u) {
    const p = G?.ps[0], h = this.hand(u); if (!h || hot(u)) return ''; const c = h.c; parseCard(c); const ks = new Set(c.modes.map(r => r.k)), need = this.needs(c), w = this.who(c);
    if (ks.has('V') && ks.size === 1) return 'Only in your discard phase'; if (ks.has('M')) { if (Q?.q !== 'master') return G.cur === p && G.phase !== 'destravar' && G.phase !== 'mestre' ? 'Only in your master phase' : G.cur === p ? 'Wait for your master phase' : 'Only in your master phase'; return G.cost(c)[1] >= p.pool ? 'Not enough pool' : 'No legal target or requirement'; }
    if (!w.some(x => x.ok)) { const a = w.filter(x => !x.m.torpor); if (!a.length) return 'You have no ready minion'; if (a.every(x => /^no |does not/.test(x.why))) return need ? `Requires a minion with ${need}` : 'No minion meets the requirement'; const b = a.find(x => !/^no |does not/.test(x.why)); return { locked: 'Your minions that can use it are locked', 'not enough pool': 'Not enough pool', 'not enough blood': 'Not enough blood', 'not enough life': 'Not enough life', 'arrived this turn': 'Minion arrived this turn' }[b.why] || 'No minion can use it'; }
    if (ks.has('C')) return 'Only in combat'; if (ks.has('R')) return G.cur === p ? 'Only while another Methuselah acts' : 'Waiting for a bot to act'; if (ks.has('AM')) return 'Only while your minion acts'; if (G.cur !== p) return 'Not your turn'; if (Q?.q === 'action') return p.ready.some(m => !m.ally && !m.torpor && !m.locked && m.blood === 0) ? 'A vampire with no blood must hunt first' : 'No legal target right now'; return 'Only in your minion phase';
  },
  // State of a card in hand: play, react, swap, off or idle.
  state(h) {
    const c = h.c; parseCard(c); const o = Q ? Q.opts.filter(o => o.ref === h.u || o.hand === h.u) : [], p = G.ps[0];
    if (o.length) {
      const play = o.find(x => x.k !== 'disc'); if (!play) return { s: 'swap', b: Q.q === 'discardPhase' ? 'SWAP 1' : 'DISCARD', i: 'swap', t: Q.q === 'discardPhase' ? 'Discard it and draw a new card' : 'Choose this card to discard' };
      const k = play.r?.k || c.modes[0]?.k, t = Table.short(c); return k === 'R' ? { s: 'react', b: 'REACTION', i: 'shield', t } : { s: 'play', b: KNAME[k] || 'PLAY', i: KICON[k] || 'card', t };
    }
    if (G.cur !== p && !Q && c.modes.some(r => r.k === 'R') && this.who(c).some(x => x.ok)) return { s: 'react', b: 'REACTION', i: 'shield', t: 'Ready if a bot acts against you' };
    if (Q && (sel || AIMQ.includes(Q.q))) return { s: 'idle', t: '' }; return { s: 'off', i: 'lock', t: this.why(h.u) };
  }
};

// ---------- card and rulings modal
function blocks(c) {
  const pre = [], fx = []; for (const l of c.x.split('\n').map(s => s.trim()).filter(Boolean)) { const m = l.match(/^((?:\[[A-Za-z]{3}\]\s*(?:or|and|,|\+|\/)?\s*)+)(.*)$/); if (m && [...m[1].matchAll(/\[(\w{3})\]/g)].every(x => DISC[x[1].toLowerCase()])) fx.push({ ds: [...m[1].matchAll(/\[(\w{3})\]/g)].map(x => x[1]), t: m[2] }); else if (fx.length) fx.at(-1).t += '\n' + l; else pre.push(l); } return { pre, fx };
}
const COLS = ['This text is not applied by the game', 'Resolved in part by the game', 'Resolved automatically by the game'];
const mCard = (c, m, u) => () => {
  parseCard(c); const { pre, fx } = blocks(c), h = u && Elig.hand(u), st = h && Elig.state(h), rem = [...new Set(c.modes.map(x => x.e.rem).filter(Boolean))], k = c.modes[0]?.k, ready = st && ['play', 'react', 'swap'].includes(st.s), who = h ? Elig.who(c) : [], pool = G && !c.k && c.cost?.[0] === 'P', g = GLOSS.filter(([re]) => re.test(c.x)), r = c.r || [];
  const when = [...new Set(c.modes.map(x => KWHEN[x.k]).filter(Boolean))], lim = pre.join(' ').split(/(?<=\.)\s+/).filter(s => /only usable|only one|requires|not usable|once each|cannot be used/i.test(s)), body = c.k ? c.x : pre.filter(l => !lim.includes(l)).join('\n').split(/(?<=\.)\s+/).filter(s => !lim.includes(s)).join(' ');
  const ds = c.k ? c.d || [] : c.dr, cost = c.k ? `Capacity ${c.cap}` : c.cost ? `${c.cost[1]} ${c.cost[0] === 'P' ? 'pool' : c.cost[0] === 'B' ? 'blood' : 'conviction'}` : 'Free';
  const sec = (t, x, cl = '') => `<section class="ci-s ${cl}"><h3>${t}</h3>${x}</section>`, md = (d, sup) => c.modes.find(x => x.req.some(q => q[0] === d && (sup ? q[1] > 1 : q[1] < 2)));
  const eff = f => { const sup = f.ds.every(d => d !== d.toLowerCase()), d = f.ds[0].toLowerCase(), x = md(d, sup), b = x && brief(x.e, x.k), as = f.t.match(/^As (?:\[\w+\] )?above,?\s*(?:but|and|except)?\s*(.+)$/is); return `<div class="ci-fx ${sup ? 'sup' : ''}"><p class="ci-h">${f.ds.map(d => Table.disc(d.toLowerCase(), d !== d.toLowerCase())).join('')}<b>${sup ? 'Superior' : 'Basic'} effect</b> <span>${esc(f.ds.map(d => DISC[d.toLowerCase()]).join(' and '))}</span></p><p>${rich(f.t)}</p>${sup && as ? `<p class="ci-d"><b>Difference:</b> ${rich(as[1])}</p>` : b ? `<p class="ci-d"><b>In short:</b> ${esc(b)}</p>` : ''}</div>`; };
  return sheet(`<div class="ci-l"><figure class="ci-img"><img src="${esc(c.img)}" alt="${esc(c.n)}"><figcaption>${rich(c.x)}</figcaption></figure><dl class="ci-m"><div><dt>Type</dt><dd>${esc(c.ty.map(t => TYPEPT[t]).join(', '))}</dd></div><div><dt>${ds.length > 1 ? 'Disciplines' : 'Discipline'}</dt><dd>${ds.length ? ds.map(d => Table.disc(d.toLowerCase(), d !== d.toLowerCase())).join('') : 'None'}</dd></div><div><dt>Cost</dt><dd>${esc(cost)}</dd></div>${c.k ? `<div><dt>Clan</dt><dd>${esc(c.clan)} ${esc(c.grp)}</dd></div>` : c.cr.length ? `<div><dt>Clan</dt><dd>${esc(c.cr.join(', '))}</dd></div>` : ''}</dl>
  ${m && G && !m.gone && m.ctrl ? `<details class="ci-adj"><summary>Manual controls</summary><div class="list"><div><span class="sp">${m.ally ? 'Life' : 'Blood'}</span><span class="qty"><button data-a="adjb" data-v="${m.u},-1" aria-label="Less">−</button><b>${m.blood}</b><button data-a="adjb" data-v="${m.u},1" aria-label="More">+</button></span></div></div><div class="row"><button class="btn" data-a="adjl" data-v="${m.u}">${m.locked ? 'Unlock' : 'Lock'}</button><button class="btn" data-a="adjt" data-v="${m.u}">${m.torpor ? 'Out of torpor' : 'To torpor'}</button><button class="btn bad" data-a="adjx" data-v="${m.u}">Burn</button></div></details>` : ''}</div>
  <div class="ci-r"><header class="ci-top"><div><h2 id="ci-t">${esc(c.n)}${c.adv ? ' (Advanced)' : ''}</h2><p class="ci-b"><span class="bdg">${IC(KICON[c.k ? 'K' : k])}${esc(c.ty.map(t => TYPEPT[t]).join(', '))}</span>${h ? `<span class="bdg ${ready ? 'yes' : 'no'}">${IC(ready ? 'star' : 'lock')}${ready ? (st.s === 'swap' ? 'Can be swapped' : 'Ready to use') : 'Unavailable now'}</span>` : ''}</p></div><button class="btn" data-a="close">Close</button></header>
  ${h ? sec('Can I use it?', `${ready ? `<p>${esc(st.s === 'swap' ? st.t : 'Yes. Choose it in your hand to continue.')}</p>` : `<p class="why">${esc(st.t || Elig.why(u))}.</p>`}<ul class="ci-e">${pool ? `<li class="${G.cost(c)[1] < G.ps[0].pool ? 'ok' : 'ko'}">Cost ${G.cost(c)[1]} pool, you have ${G.ps[0].pool}</li>` : ''}${who.map(x => `<li class="${x.ok ? 'ok' : 'ko'}"><b>${esc(x.m.c.n.split(',')[0])}</b> ${x.ok ? (x.sup ? 'qualifies, superior' : 'qualifies') : esc(x.why)}</li>`).join('')}</ul>`) : ''}
  ${c.k ? '' : sec('When to use', when.map(w => `<p>${esc(w)}</p>`).join('') + lim.map(l => `<p>${rich(l)}</p>`).join(''))}
  ${body.trim() || fx.length ? sec(c.k ? 'Ability' : 'Effect', `${body.trim() ? `<p class="ci-x">${rich(body)}</p>` : ''}${fx.map(eff).join('')}<p class="ci-auto a${c.auto}"><span class="dot a${c.auto}"></span>${COLS[c.auto]}</p>${c.auto === 1 && rem[0] ? `<p class="small">Not applied: “${esc(rem[0].slice(0, 140))}”. Use the manual controls for it.</p>` : ''}`) : ''}
  ${m?.att?.length ? sec('Attached cards', `<div class="list">${m.att.map(x => `<button data-a="card" data-v="${x.c.id}"><span class="sp">${esc(x.c.n)}</span></button>`).join('')}</div>`) : ''}
  ${sec('Rules and rulings', r.length ? `<ul class="ci-rl">${r.map(([t, f]) => `<li>${rich(t)}${f.length ? ` <span class="ref">${f.map(([l, y]) => /^https:\/\//.test(y) ? `<a href="${esc(y)}" target="_blank" rel="noopener noreferrer">${esc(l)}</a>` : esc(l)).join(', ')}</span>` : ''}</li>`).join('')}</ul>` : '<p class="sub">No official rulings for this card.</p>')}
  ${g.length ? sec('Glossary', `<dl class="ci-g">${g.map(([, t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`) : ''}</div>`, 'cinfo', 'ci-t');
};
function inspect(u, id) { const c = (u && cardBy(u)) || DB.cards[id]; if (!c) return; hidePeek(); Sound.emit('ui', { kind: 'open' }); modal = mCard(c, u && G ? G.find(u) : null, u); G ? renderTable() : render(); $('.sheet [data-a=close]')?.focus({ preventScroll: true }); }

// ---------- preview of the real card: hand, table and lists
function peekCard(el) {
  if (!el || Drag?.on?.g) return hidePeek(); const inh = el.closest('.inhand'), id = el.dataset.id, c = id && DB.cards[id], r = el.getBoundingClientRect(), src = el.dataset.peek || c?.img; if (!src) return hidePeek();
  const h = inh && Elig.hand(+el.dataset.v), st = h && Elig.state(h); pk.className = inh ? 'inh' : '';
  pk.innerHTML = `<img src="${esc(src)}" alt="">${c ? `<div class="pk-t"><b>${esc(c.n)}</b><p>${rich(c.x)}</p></div>` : ''}${st?.t ? `<p class="pk-s ${st.s}">${IC(st.i)}${esc(st.t)}</p>` : ''}`;
  pk.style.display = 'block'; const w = pk.offsetWidth, H = pk.offsetHeight, x = inh ? Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) : r.right + w + 16 < innerWidth ? r.right + 12 : Math.max(8, r.left - w - 12);
  const top = (inh ? el.closest('.fan').getBoundingClientRect().top - 30 : r.top) ; pk.style.left = x + 'px'; pk.style.top = Math.max(8, inh ? top - H : Math.min(innerHeight - H - 8, top - 100)) + 'px';
}
