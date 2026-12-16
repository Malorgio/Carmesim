// Entrada sobre a mesa: convite com selo, linhagem, marca do Matusalém e antessala.
// Não há servidor nem senha: o perfil é um apelido guardado neste aparelho (at-me).
const CREST = {
  coroa: ['Crown', 'M3 7l4.500 4.500L12 4l4.500 7.500L21 7l-2 12H5Z'], adaga: ['Dagger', 'M12 1l2 4v9h4v2.200h-4.600V20L12 23l-1.400-3v-3.800H6V14h4V5Z'], lua: ['Moon', 'M15 2a10 10 0 1 0 7 14.500A9.500 9.500 0 0 1 15 2Z'],
  olho: ['Eye', 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7Zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600Z'], chave: ['Key', 'M7 2.500a5 5 0 1 0 3 9L16.500 18l-1.500 1.500 1.500 1.500 1.500-1.500L19.500 21l1.500-1.500-8.800-8.800A5 5 0 0 0 7 2.500Zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z'], chama: ['Flame', 'M12 1c.8 4.500 6 6.500 6 13a6 6 0 0 1-12 0c0-3 2-4.500 2-7.500 2 1 3 3 3 5 1.800-3 1.800-6.500 1-10.500Z']
};
const crest = k => `<svg class="crest" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${(CREST[k] || CREST.coroa)[1]}"/></svg>`;
const LINE = [
  { id: 'pre:V5/PM', t: 'Bleed', c: 'Malkavian', x: 'Act unseen and drain their pool.', show: ['Govern the Unaligned', 'Lost in Crowds', 'Bonding'] },
  { id: 'pre:V5/PV', t: 'Politics', c: 'Ventrue', x: 'Gather titles and win referendums.', show: ['Parity Shift', 'Kine Resources Contested', 'Governor'] },
  { id: 'pre:V5A/PG', t: 'Combat', c: 'Gangrel', x: 'Block rivals and send them to torpor.', show: ['Claws of the Dead', 'Earth Meld', 'Deep Song'] }
];
// The opening table is alive: candle light, resting cards and a little dust.
const STAGE = '<div class="top3d" aria-hidden="true"><div class="stone"><div class="velvet"></div><div class="rest"><i class="bk b1"></i><i class="bk b2"></i><i class="bk l b3"></i><i class="bk l b4"></i><i class="bk b5"></i></div></div>' + Array.from({ length: 14 }, (_, i) => `<i class="mote" style="--x:${(i * 37) % 100}%;--y:${(i * 53) % 100}%;--d:${-i * 1.7}s"></i>`).join('') + '<i class="candle a"></i><i class="candle b"></i></div>';

const Gate = {
  step: 'login', was: null, me: store.get('at-me', null), busy: false, all: store.get('cr-prof', {}), keep: store.get('cr-keep', true),
  save(o) { this.me = { name: 'Guest', crest: 'coroa', ...this.me, ...o }; store.set('at-me', this.me); this.all[this.me.name] = { ...this.all[this.me.name], ...this.me }; store.set('cr-prof', this.all); },
  // Switching profiles keeps every save, record and mark under its own name.
  use(n) { const p = this.all[n]; this.me = p ? { ...p } : { name: n, crest: 'coroa' }; this.save({ at: Date.now() }); if (p?.line && !S.deck) S.deck = p.line; return !!p?.done; },
  record(g) { const w = g.winner?.i === 0, m = this.me || {}; this.save({ games: (m.games || 0) + 1, wins: (m.wins || 0) + (w ? 1 : 0), vp: (m.vp || 0) + g.ps[0].vp }); },
  // Apelido de 2 a 24 caracteres, ou e-mail: do e-mail só fica a parte antes do @.
  read(v) { v = v.trim(); if (!v) return { e: 'Enter a nickname.' }; if (v.includes('@')) v = v.split('@')[0].slice(0, 24); if (v.length < 2) return { e: 'Use at least 2 characters.' }; if (v.length > 24) return { e: 'Use up to 24 characters.' }; return { v }; },
  wax: l => `<span class="waxw"><button class="wax" type="submit" aria-label="${l}"><i class="hf l"></i><i class="hf r"></i></button><span class="waxl" aria-hidden="true">${l}</span></span>`,
  field: (id, l, v) => `<div class="inv-f"><label for="${id}">${l}</label><input id="${id}" type="text" value="${esc(v)}" maxlength="80" autocomplete="off" spellcheck="false" aria-describedby="nerr"><p id="nerr" class="brassl" role="alert"></p></div>`,
  html() {
    const me = this.me, s = this.step;
    if (s === 'login') { const others = Object.values(this.all).filter(p => p.name !== me?.name).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 4), back = me?.done && this.keep; return `<form class="invite" data-f="enter" novalidate aria-label="Sign in"><span class="fold" aria-hidden="true"></span><h1>Carmesim</h1><p class="lead">The Jyhad awaits you.</p>${back ? `<button type="button" class="opt main" data-a="enteras" data-v="${esc(me.name)}">${crest(me.crest)}<span>Continue as ${esc(me.name)}</span></button>` : ''}${this.field('nick', back ? 'Or use another profile' : 'Nickname', back ? '' : me?.name || '')}${others.length ? `<div class="profs" role="group" aria-label="Profiles on this device">${others.map(p => `<button type="button" data-a="enteras" data-v="${esc(p.name)}">${crest(p.crest)}${esc(p.name)}</button>`).join('')}</div>` : ''}${this.wax('Enter')}<button type="button" class="opt" data-a="guest">Play as Guest</button><label class="keep"><input type="checkbox" data-a2="keep" ${this.keep ? 'checked' : ''}> Remember me on this device</label><p class="fine">Profiles live only on this device. There is no password to lose.</p></form>`; }
    if (s === 'line') return `<section class="lines" aria-label="Lineage"><h1>Choose your lineage</h1><div class="lfan" role="group" aria-label="Deck styles">${LINE.map((l, i) => { const d = Decks.get(l.id), c = d && cover(d); return c ? `<button class="lin" style="--o:${i - 1}" data-a="line" data-v="${esc(l.id)}" aria-label="${l.t}, ${l.c}. ${l.x}"><span class="minis" aria-hidden="true">${l.show.map(n => Decks.find(n)).filter(Boolean).map((m, j) => `<span class="card" style="--j:${j - 1}">${Table.face(m)}</span>`).join('')}</span><span class="card big">${Table.face(c)}</span><span class="ltx"><b>${l.t}</b><small>${l.c}</small><span>${l.x}</span></span></button>` : ''; }).join('')}</div></section><button class="vet opt pass" data-a="veteran">I already know V:TES</button>`;
    if (s === 'me') return `<form class="invite" data-f="seat" novalidate aria-label="Your mark"><span class="fold" aria-hidden="true"></span><h1>Your mark</h1>${this.field('nick', 'Name at the table', me?.name || '')}<fieldset class="crests"><legend>Crest</legend>${Object.entries(CREST).map(([k, [n]]) => `<label title="${n}"><input type="radio" name="crest" value="${k}" ${(me?.crest || 'coroa') === k ? 'checked' : ''} aria-label="${n}"><span>${crest(k)}</span></label>`).join('')}</fieldset>${this.wax('Take your seat')}</form><button class="vet opt pass" data-a="veteran">I already know V:TES</button>`;
    const d = Decks.get(S.deck), c = d && cover(d), sv = Save.peek(), g = me?.games || 0;
    return `<section class="hub" aria-label="Main menu">${c ? `<span class="card big">${Table.face(c)}</span>` : ''}<div class="hubx"><h1>Carmesim</h1><p class="lead">${esc(me?.name || 'Guest')}${g ? `, ${me.wins || 0} of ${g} games won` : ''}</p>${Save.bad ? (Save.bad = 0, '<p class="note" role="status">A damaged or outdated save was removed. Your decks and settings are safe.</p>') : ''}<nav class="menu" aria-label="Main menu">${sv ? `<button class="opt main" data-a="resume"><span>Continue game<small>Round ${sv.round}, ${sv.pool ?? 30} pool, ${esc(sv.seats[0].dk)}</small></span></button>` : ''}<button class="opt ${sv ? '' : 'main'}" data-a="lobby"><span>New game</span></button>${d ? `<button class="opt" data-a="start"><span>Quick match<small>${esc(d.name)} against ${S.foes} bot${S.foes > 1 ? 's' : ''}</small></span></button>` : ''}<button class="opt" data-a="scenes"><span>Quick tutorial</span></button><button class="opt" data-a="decks"><span>Decks</span></button><button class="opt" data-a="opts"><span>Settings</span></button><button class="opt" data-a="credits"><span>Credits</span></button><button class="opt pass" data-a="profile"><span>Switch profile</span></button></nav></div></section>`;
  },
  render() {
    const n = this.was !== this.step; morph($('#app'), `<div class="mesa gate g-${this.step} ${this.step === 'login' ? '' : 'in'} ${Motion.calm() ? 'calm' : ''}">${STAGE}<button class="gmute" data-a="mute" aria-pressed="${!!S.mute}" aria-label="${S.mute ? 'Unmute' : 'Mute'}" title="Mute (M)">${IC(S.mute ? 'mute' : 'sound')}</button><div class="gatec" data-k="g-${this.step}">${this.html()}</div></div>${modal ? modal() : ''}`);
    AudioManager.scene(); Stage.sync(); if (!n) return; this.was = this.step; this.busy = false; const el = $('.gatec'); if (!Motion.calm()) { const t = this.step === 'line' ? [...el.querySelectorAll('.lin')] : [el]; t.forEach((x, i) => Motion.run(x, [{ opacity: 0, translate: '0 46px' }, { opacity: 1, translate: '0 0' }], 260, Motion.T.spring, { delay: i * 60, fill: 'backwards' })); }
    (this.step === 'login' && this.me ? $('.invite .opt.main') || $('.wax') : $('#nick') || $('.lin') || $('.hub .opt:not(:disabled)'))?.focus({ preventScroll: true });
  },
  go(s) { this.step = s; render(); },
  err(t) { const i = $('#nick'), p = $('#nerr'); p.textContent = t; i.setAttribute('aria-invalid', 'true'); i.focus(); i.select(); },
  // Selo parte (180 ms), o convite desliza para fora e a mesa assenta no ângulo de jogo.
  async crack(next) {
    if (this.busy) return; this.busy = true; Sound.emit('wax', { kind: 'break' });
    if (!Motion.calm()) {
      const w = $('.wax'), l = w?.querySelector('.l'), r = w?.querySelector('.r'), inv = $('.gatec'), T = Motion.T, o = { fill: 'forwards' }; if (w) { const [x, y] = Motion.mid(w); Motion.dust(x, y, 9); Motion.run(l, [{ transform: 'none' }, { transform: 'translate(-13px,5px) rotate(-19deg)' }], T.base, 'cubic-bezier(.2,.8,.3,1)', o); Motion.run(r, [{ transform: 'none' }, { transform: 'translate(13px,9px) rotate(16deg)' }], T.base, 'cubic-bezier(.2,.8,.3,1)', o); await new Promise(k => setTimeout(k, T.base)); }
      $('.gate')?.classList.add('in'); Motion.run(inv, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-115vh) rotate(-3deg)', opacity: 1 }], T.flow, 'cubic-bezier(.6,0,.9,.5)', o); Sound.emit('paper', { kind: 'slide' }); await new Promise(k => setTimeout(k, T.flow));
    }
    next();
  }
};
Object.assign(A, {
  guest: () => Gate.crack(() => Gate.go(Gate.use('Guest') ? 'hub' : 'line')),
  enteras: v => Gate.crack(() => Gate.go(Gate.use(v) ? 'hub' : 'line')), decks: () => { Gate.step = Gate.was = null; S.view = 'decks'; S.edit = null; render(); },
  line: v => { S.deck = v; saveCfg(); Gate.save({ line: v }); Gate.go('me'); },
  veteran: () => { const quick = Gate.step === 'me', r = quick && Gate.read($('#nick').value); if (r?.e) return Gate.err(r.e); Gate.save({ done: 1, ...(quick ? { name: r.v, crest: $('[name=crest]:checked')?.value } : {}) }); quick ? startGame() : Gate.go('hub'); },
  lobby: () => { modal = null; Gate.step = Gate.was = null; S.view = 'jogar'; render(); $('main h1')?.setAttribute('tabindex', '-1'); $('main h1')?.focus(); }, hub: () => Gate.go('hub'), profile: () => Gate.go('login')
});
document.addEventListener('submit', e => {
  e.preventDefault(); if (Gate.busy) return; const k = e.target.dataset.f, r = Gate.read($('#nick').value); if (r.e) return Gate.err(r.e);
  if (k === 'enter') Gate.crack(() => Gate.go(Gate.use(r.v) ? 'hub' : 'line'));
  if (k === 'seat') { const cr = $('[name=crest]:checked')?.value; Gate.crack(() => { const first = !Gate.me?.done; Gate.save({ name: r.v, crest: cr, done: 1 }); if (first) Cena.open(0, 'tour'); else Gate.go('hub'); }); }
});
document.addEventListener('input', e => { if (e.target.id === 'nick' && $('#nerr')?.textContent) { $('#nerr').textContent = ''; e.target.removeAttribute('aria-invalid'); } });

document.addEventListener('change', e => { if (e.target.dataset?.a2 === 'keep') { Gate.keep = e.target.checked; store.set('cr-keep', Gate.keep); } });
