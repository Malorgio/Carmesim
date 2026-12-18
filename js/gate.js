// Sign in, first steps and main menu, over the live table.
// There is no server: accounts live on this device. A password is kept only as a salted, stretched hash.
const CREST = {
  coroa: ['Crown', 'M3 7l4.500 4.500L12 4l4.500 7.500L21 7l-2 12H5Z'], adaga: ['Dagger', 'M12 1l2 4v9h4v2.200h-4.600V20L12 23l-1.400-3v-3.800H6V14h4V5Z'], lua: ['Moon', 'M15 2a10 10 0 1 0 7 14.500A9.500 9.500 0 0 1 15 2Z'],
  olho: ['Eye', 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7Zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600Z'], chave: ['Key', 'M7 2.500a5 5 0 1 0 3 9L16.500 18l-1.500 1.500 1.500 1.500 1.500-1.500L19.500 21l1.500-1.500-8.800-8.800A5 5 0 0 0 7 2.500Zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z'], chama: ['Flame', 'M12 1c.8 4.500 6 6.500 6 13a6 6 0 0 1-12 0c0-3 2-4.500 2-7.500 2 1 3 3 3 5 1.800-3 1.800-6.500 1-10.500Z']
};
const crest = k => `<svg class="crest" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${(CREST[k] || CREST.coroa)[1]}"/></svg>`;
// Clan symbols come from KRCG, like the card art; the old crest stays behind as the offline fallback.
// Símbolos de clã locais (assets/clan, do KRCG); o remoto é só reserva se o arquivo faltar.
const clanSym = (clan, cls = 'clansym') => { if (!clan) return ''; const slug = norm(clan).replace(/ /g, ''); return `<img class="${cls}" src="assets/clan/${slug}.svg" onerror="this.onerror=null;this.src='https://static.krcg.org/svg/clan/${slug}.svg'" alt="" loading="lazy" draggable="false">`; };
const LINE = [
  { id: 'pre:V5/PM', t: 'Bleed', c: 'Malkavian', x: 'Act unseen and drain their pool.', show: ['Govern the Unaligned', 'Lost in Crowds', 'Bonding'] },
  { id: 'pre:V5/PV', t: 'Politics', c: 'Ventrue', x: 'Gather titles and win referendums.', show: ['Parity Shift', 'Kine Resources Contested', 'Governor'] },
  { id: 'pre:V5A/PG', t: 'Combat', c: 'Gangrel', x: 'Block rivals and send them to torpor.', show: ['Claws of the Dead', 'Earth Meld', 'Deep Song'] }
];
// The opening table: still light, a little dust.
const STAGE = '<div class="top3d" aria-hidden="true"><div class="stone"><div class="velvet"></div></div>' + Array.from({ length: 12 }, (_, i) => `<i class="mote" style="--x:${(i * 37 + 6) % 100}%;--y:${(i * 53 + 11) % 100}%;--d:${-i * 2.1}s"></i>`).join('') + '</div>';

// SHA-256, so the same code works over http, file:// and the desktop app, where crypto.subtle may be missing.
const sha256 = (() => {
  const K = [], H0 = []; for (let n = 2; K.length < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) p = false; if (!p) continue; const f = x => (x - Math.floor(x)) * 2 ** 32 | 0; if (H0.length < 8) H0.push(f(Math.sqrt(n))); K.push(f(Math.cbrt(n))); }
  const W = new Int32Array(64); return str => {
    const b = new TextEncoder().encode(str), n = (b.length + 9 + 63) >> 6, m = new Int32Array(n * 16), h = [...H0]; b.forEach((x, i) => { m[i >> 2] |= x << (24 - i % 4 * 8); }); m[b.length >> 2] |= 128 << (24 - b.length % 4 * 8); m[n * 16 - 1] = b.length * 8;
    for (let o = 0; o < m.length; o += 16) { let [a, c, d, e, f, g, i, j] = h; for (let t = 0; t < 64; t++) { if (t < 16) W[t] = m[o + t]; else { const x = W[t - 15], y = W[t - 2]; W[t] = W[t - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + W[t - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0; } const t1 = j + ((f >>> 6 | f << 26) ^ (f >>> 11 | f << 21) ^ (f >>> 25 | f << 7)) + (f & g ^ ~f & i) + K[t] + W[t] | 0, t2 = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & c ^ a & d ^ c & d) | 0; j = i; i = g; g = f; f = e + t1 | 0; e = d; d = c; c = a; a = t1 + t2 | 0; } [a, c, d, e, f, g, i, j].forEach((x, k) => { h[k] = h[k] + x | 0; }); }
    return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  };
})();
const hashPw = (pw, salt) => { let h = salt + pw; for (let i = 0; i < 12000; i++) h = sha256(salt + h); return h; };

const Gate = {
  step: 'login', was: null, mode: 'in', me: store.get('at-me', null), busy: false, ready: false, all: store.get('cr-prof', {}), keep: store.get('cr-keep', true),
  label(d = 'Guest') { return this.me?.disp || this.me?.name || d; },
  save(o) { this.me = { name: 'Guest', crest: 'coroa', ...this.me, ...o }; store.set('at-me', this.me); this.all[this.me.name] = { ...this.all[this.me.name], ...this.me }; store.set('cr-prof', this.all); },
  // Switching profiles keeps every save, record and mark under its own name.
  use(n) { const p = this.all[n]; this.me = p ? { ...p } : { name: n, crest: 'coroa' }; this.save({ at: Date.now() }); if (p?.line && !S.deck) S.deck = p.line; return !!p?.done; },
  record(g) { const w = g.winner?.i === Net.i, m = this.me || {}; this.save({ games: (m.games || 0) + 1, wins: (m.wins || 0) + (w ? 1 : 0), vp: (m.vp || 0) + g.ps[Net.i].vp, hist: [{ at: Date.now(), dk: g.ps[Net.i].dk || '', foes: g.ps.filter(p => p.i !== Net.i).map(p => p.dk || p.name), w: w ? 1 : 0, vp: g.ps[Net.i].vp, r: g.round }, ...(m.hist || [])].slice(0, 60) }); },
  // A username of 2 to 24 characters, or an email: only the part before the @ is kept.
  read(v) { v = v.trim(); if (!v) return { e: 'Enter your email or username.' }; if (v.includes('@')) v = v.split('@')[0].slice(0, 24); if (v.length < 2) return { e: 'Use at least 2 characters.' }; if (v.length > 24) return { e: 'Use up to 24 characters.' }; return { v: Object.keys(this.all).find(n => n.toLowerCase() === v.toLowerCase()) || v }; },
  field: (id, l, v, o = {}) => `<div class="fld"><label for="${id}">${l}</label><div class="inp"><input id="${id}" name="${id}" type="${o.pw && !Gate.show ? 'password' : 'text'}" value="${esc(v)}" maxlength="80" autocomplete="${o.ac}" autocapitalize="none" spellcheck="false" aria-describedby="${id}-e">${o.eye ? `<button type="button" class="eye" data-a="eye" aria-pressed="${!!Gate.show}">${Gate.show ? 'Hide' : 'Show'}</button>` : ''}</div><p id="${id}-e" class="ferr" role="alert"></p></div>`,
  html() {
    const me = this.me, s = this.step, logo = `<h1 class="logo" aria-label="Carmesim"><img src="${LOGO}" alt=""></h1>`;
    const rt = Rite.html(s); if (rt) return rt;
    if (s === 'login' && Net.ready) return `<form class="col login" data-f="enter" novalidate aria-label="Sign in">${logo}${Net.msg ? `<p class="note" role="status">${esc(Net.msg)}</p>` : ''}<p class="lead">${Net.complete ? 'The lineage is complete' : 'The Jyhad awaits you'}</p>${this.field('nick', 'Login', me?.name && me.name !== 'Guest' && me.disp ? me.name : '', { ac: 'username' })}${this.field('pw', 'Password', '', { pw: 1, eye: 1, ac: 'current-password' })}<label class="keep"><input type="checkbox" data-a2="keep" ${this.keep ? 'checked' : ''}><span>Keep me signed in</span></label><button class="cta" type="submit">Sign In</button><button class="btn kbtn" type="button" data-a="rkey">I Have a Progeny Key</button><div class="alt"><button type="button" class="lnk" data-a="prologue">The Lineage</button><button type="button" class="lnk" data-a="opts">Settings</button></div><p class="fine">Entry is by invitation only.</p></form>`;
    if (s === 'login') {
      const nw = this.mode === 'new', last = me && me.name !== 'Guest' && me.done ? me.name : '';
      return `<form class="col login" data-f="${nw ? 'create' : 'enter'}" novalidate aria-label="${nw ? 'Create account' : 'Sign in'}">${logo}<p class="lead">${nw ? 'Create your account' : 'The Jyhad awaits you'}</p>${this.field('nick', 'Email or username', nw ? '' : last, { ac: 'username' })}${this.field('pw', 'Password', '', { pw: 1, eye: 1, ac: nw ? 'new-password' : 'current-password' })}${nw ? this.field('pw2', 'Confirm password', '', { pw: 1, ac: 'new-password' }) : ''}<label class="keep"><input type="checkbox" data-a2="keep" ${this.keep ? 'checked' : ''}><span>Keep me signed in</span></label><button class="cta" type="submit">${nw ? 'Create Account' : 'Sign In'}</button><div class="alt"><button type="button" class="lnk" data-a="mode">${nw ? 'Back to Sign In' : 'Create Account'}</button><button type="button" class="lnk" data-a="guest">Continue as Guest</button></div><p class="fine">Accounts are stored only on this device. A lost password cannot be recovered.</p></form>`;
    }
    if (s === 'line') return `<section class="lines" aria-label="Lineage"><h1>Choose your lineage</h1><div class="lfan" role="group" aria-label="Deck styles">${LINE.map((l, i) => { const d = Decks.get(l.id), c = d && cover(d); return c ? `<button class="lin" style="--o:${i - 1}" data-a="line" data-v="${esc(l.id)}" aria-label="${l.t}, ${l.c}. ${l.x}"><span class="card big">${Table.face(c)}</span><span class="ltx"><b>${l.t}</b><small>${l.c}</small><span>${l.x}</span></span></button>` : ''; }).join('')}</div><button class="lnk" data-a="veteran">I already know V:TES</button></section>`;
    if (s === 'me') { const cur = me?.clan || LINE.find(l => l.id === me?.line)?.c || 'Malkavian'; return `<form class="col" data-f="seat" novalidate aria-label="Your clan"><h1>Choose your clan</h1><fieldset class="crests clans"><legend class="vh">Clan</legend>${Lib.clans().map(c => `<label title="${esc(c)}"><input type="radio" name="clan" value="${esc(c)}" ${cur === c ? 'checked' : ''} aria-label="${esc(c)}"><span>${clanSym(c)}<small>${esc(c)}</small></span></label>`).join('')}</fieldset><button class="cta" type="submit">Take Your Seat</button><div class="alt"><button type="button" class="lnk" data-a="veteran">Skip the Tutorial</button></div></form>`; }
    const sv = Save.peek(), g = me?.games || 0, it = (a, t, x = '', c = '') => `<button class="mi rise ${c}" data-a="${a}"><span>${t}</span>${x ? `<small>${x}</small>` : ''}</button>`, gp = (t, h) => `<div class="mg" role="group" aria-label="${t}"><h2 class="rise">${t}</h2>${h}</div>`, d = Decks.get(S.deck), c = d && cover(d), er = d ? Decks.check(d) : [], meta = d ? [...new Set([LINE.find(l => l.id === d.id)?.t, d.clan, d.tag].filter(Boolean))].join(' · ') : '';
    return `<section class="hub">${logo}${Save.bad ? (Save.bad = 0, '<p class="note" role="status">A damaged or outdated save was removed. Your decks and settings are safe.</p>') : ''}<nav class="menu" aria-label="Main menu">${gp('Play', (sv ? it('resume', 'Continue Match', `Round ${sv.round}, ${sv.pool ?? 30} pool, ${esc(sv.seats[0].dk)}`, 'first') : '') + it('lobby', 'New Match', '', sv ? '' : 'first') + (Net.me ? it('online', 'Online Tables') : '') + it('scenes', 'Quick Tutorial'))}${gp('Collection', it('decks', 'Deck Builder') + it('cards', 'Card Library'))}${gp('World', it('codex', 'Codex') + (Net.me ? it('book', 'Book of Lineages') : '') + it('me', 'Profile') + it('opts', 'Settings'))}</nav></section>
    <aside class="plinth rise" aria-label="Your deck">${c ? `<button class="pcard" data-a="mydeck" aria-label="Open your deck, ${esc(d.name)}"><span class="card big">${Table.face(c)}</span></button>` : `<span class="pcard pempty" aria-hidden="true">${crest(me?.crest)}</span>`}<div class="pinfo stack" style="gap:8px"><p><small>Your deck</small><b>${d ? esc(d.name) : 'No deck chosen'}</b>${meta ? `<small>${esc(meta)}</small>` : ''}</p>${d ? `<p class="small">${er.length ? esc(er[0]) : 'Tournament legal'}</p>${covBar(d)}<div class="row"><button class="btn pri" data-a="lobby">Play</button><button class="btn" data-a="mydeck">Edit</button><button class="btn" data-a="decks">Change</button></div>` : '<div class="row"><button class="btn pri" data-a="decks">Choose a Deck</button></div>'}</div></aside>
    <footer class="gfoot"><div><span class="gwho">${crest(me?.crest)}${clanSym(me?.clan)}</span><span>${esc(this.label())}${g ? `<small>${me.wins || 0} of ${g} matches won</small>` : ''}</span><button class="lnk" data-a="profile">Sign Out</button></div><span class="ver">Version ${VERSION}</span><div><button class="lnk" data-a="credits">Credits</button><button class="snd" data-a="mute" aria-pressed="${!!S.mute}" title="Sound (M)">${IC(S.mute ? 'mute' : 'sound')}<span>${S.mute ? 'Sound off' : 'Sound on'}</span><kbd>M</kbd></button></div></footer>`;
  },
  render() {
    if (Key.on) return; delete $('#app').dataset.v; const n = this.was !== this.step + this.mode; morph($('#app'), `<div class="mesa gate g-${this.step} ${Motion.calm() ? 'calm' : ''}">${STAGE}<div class="gatec" data-k="g-${this.step}">${this.html()}</div>${this.step === 'hub' ? '' : `<button class="gmute" data-a="mute" aria-pressed="${!!S.mute}" aria-label="${S.mute ? 'Unmute' : 'Mute'}" title="Sound (M)">${IC(S.mute ? 'mute' : 'sound')}</button>`}</div>${modal ? modal() : ''}`);
    AudioManager.scene(); Stage.sync(); if (!n) return; this.was = this.step + this.mode; this.busy = false; if (!Motion.calm()) Motion.run($('.gatec'), [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], 220, 'cubic-bezier(.2,.8,.2,1)');
    (this.step === 'login' ? (this.mode === 'in' && $('#nick')?.value ? $('#pw') : $('#nick')) : $('.rite input') || $('.lin') || $('.mi') || $('.cta'))?.focus({ preventScroll: true });
  },
  go(s) { this.step = s; render(); },
  err(t, id = 'nick') { const i = $('#' + id), p = $(`#${id}-e`); if (!p) return; p.textContent = t; i.setAttribute('aria-invalid', 'true'); i.focus(); i.select(); },
  // Short, dry exit: 120 ms out, 220 ms in. Nothing opens before the card database is ready.
  async leave(next) {
    if (this.busy) return; this.busy = true; Sound.emit('ui', { kind: 'open' }); if (!Motion.calm()) { const e = $('.gatec'); if (e) Motion.run(e, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -8px' }], 120, 'ease-in', { fill: 'forwards' }); await new Promise(k => setTimeout(k, 120)); }
    try { await this.boot; } catch { } const e = $('.gatec'); next(); e?.getAnimations().forEach(a => { if (a.effect.getTiming().fill === 'forwards') a.cancel(); }); this.busy = false;
  },
  enter(n) { store.set('cr-in', this.keep ? n : null); this.show = false; return this.leave(() => { this.mode = 'in'; this.go(this.use(n) ? 'hub' : 'line'); }); },
  signIn(n, pw) {
    const p = this.all[n]; if (!p) return this.err('No account with that name on this device. Create one below.'); if (!p.pw) return pw ? this.err('This account has no password. Leave this field empty.', 'pw') : this.enter(n);
    if (!pw) return this.err('Enter your password.', 'pw'); if (hashPw(pw, p.pw.s) !== p.pw.h) return this.err('Wrong password.', 'pw'); return this.enter(n);
  },
  create(n, pw, pw2) {
    if (n === 'Guest' || this.all[n]) return this.err('That name is already in use on this device.'); if (pw.length < 6) return this.err('Use at least 6 characters.', 'pw'); if (pw !== pw2) return this.err('The passwords do not match.', 'pw2');
    const s = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); this.me = { name: n, crest: 'coroa' }; this.save({ pw: { s, h: hashPw(pw, s) } }); return this.enter(n);
  }
};
// "Keep me signed in": the next start goes straight to the main menu.
{ const n = store.get('cr-in', null); if (n && !SERVER.url && Gate.keep && Gate.all[n]?.done) { Gate.me = { ...Gate.all[n] }; Gate.step = 'hub'; } }
Object.assign(A, {
  guest: () => Gate.enter('Guest'), mode: () => { Gate.mode = Gate.mode === 'in' ? 'new' : 'in'; Gate.show = false; render(); $('#nick').value = ''; },
  eye: () => { Gate.show = !Gate.show; for (const i of document.querySelectorAll('#pw,#pw2')) i.type = Gate.show ? 'text' : 'password'; const b = $('.eye'); b.textContent = Gate.show ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', Gate.show); $('#pw').focus(); },
  decks: () => { Gate.step = Gate.was = null; S.view = 'decks'; S.edit = null; render(); },
  line: v => { S.deck = v; saveCfg(); Gate.save({ line: v }); Gate.leave(() => Gate.go('me')); },
  veteran: () => { const c = $('[name=clan]:checked')?.value; Gate.save({ done: 1, ...(c ? { clan: c } : {}) }); Gate.leave(() => Gate.go('hub')); },
  lobby: () => { modal = null; Gate.step = Gate.was = null; S.view = 'jogar'; render(); $('main h1')?.setAttribute('tabindex', '-1'); $('main h1')?.focus(); }, hub: () => Gate.go('hub'),
  profile: () => { if (Net.me) Net.signOut(); store.set('cr-in', null); Gate.leave(() => Gate.go('login')); }
});
document.addEventListener('submit', e => {
  e.preventDefault(); if (Gate.busy) return; const k = e.target.dataset.f, v = i => $('#' + i)?.value || ''; if (k === 'rkey' || k === 'rjoin') return Rite.submit(k, v); if (Object.hasOwn(Forms, k)) { Gate.busy = true; Forms[k](v).finally(() => { Gate.busy = false; }); return; } if (k === 'enter' && Net.ready) return Net.signIn(v('nick'), v('pw'));
  if (k === 'seat') { const cl = $('[name=clan]:checked')?.value, first = !Gate.me?.done; Gate.save({ ...(cl ? { clan: cl } : {}), done: 1 }); if (Net.me) Net.rpc('profile', { p_display: Net.me.display, p_crest: Gate.me.crest || 'coroa' }).then(r => r.me && Net.fresh(r.me)); Gate.leave(() => { if (first) Cena.open(0, 'tour'); else Gate.go('hub'); }); return; }
  const r = Gate.read(v('nick')); if (r.e) return Gate.err(r.e); if (k === 'enter') Gate.signIn(r.v, v('pw')); if (k === 'create') Gate.create(r.v, v('pw'), v('pw2'));
});
document.addEventListener('input', e => { const p = document.getElementById(e.target.id + '-e'); if (p?.textContent) { p.textContent = ''; e.target.removeAttribute('aria-invalid'); } });
document.addEventListener('change', e => { if (e.target.dataset?.a2 === 'keep') { Gate.keep = e.target.checked; store.set('cr-keep', Gate.keep); } });
