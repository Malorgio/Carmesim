// Audio manager: four channels, crossfaded music states, varied effects and a procedural fallback.
// Files live in assets/audio (see CREDITS_AUDIO.md). If one cannot load, the same cue is synthesised.
const TRACKS = { title: 'music-title.m4a', game: 'music-game.m4a', critical: 'music-critical.m4a', amb: 'ambience.m4a', theme: 'score-theme.m4a', archive: 'score-archive.m4a', bed: 'score-bed.m4a', tension: 'score-tension.m4a', drama: 'score-drama.m4a', opening: 'opening.m4a', rite: 'score-rite.m4a', lineage: 'opening-lineage.m4a', awake: 'opening-awake.m4a', ending: 'opening-ending.m4a' };
const FX = { hover: [['hover1', 'hover2'], .22], draw: [['draw1', 'draw2'], .6], shuffle: [['shuffle'], .6], play: [['play1', 'play2', 'play3'], .9], modifier: [['modifier'], .7], reaction: [['reaction'], .7], lock: [['lock'], .5], unlock: [['unlock'], .5], blood: [['blood1', 'blood2'], .8], wound: [['wound2'], .85], pool: [['pool'], .9], torpor: [['torpor2'], .85], menuhover: [['menuhover'], .5], menuclick: [['menuclick'], .65], magnum: [['magnum'], .95], shotgun: [['shotgun'], .9], blade: [['blade'], .8], claws: [['claws'], .8], aggravated: [['aggravated'], .85], prevent: [['prevent'], .7], bleed: [['bleed'], .8], rescue: [['rescue'], .6], diablerie: [['diablerie'], .9], phase: [['phase'], .28], turn: [['turn'], .5], open: [['open'], .7], close: [['close'], .6], vote: [['vote'], .7], victory: [['victory'], .9], defeat: [['defeat'], .8], heart: [['heart'], .8], rise: [['rise'], .55], burn: [['aggravated'], .7], whisper: [['whisper'], .3], chain: [['chain'], .45], door: [['door'], .7], block: [['block'], .6], act: [['act'], .5], fight: [['fight'], .65], coin: [['coin'], .4], stone: [['stone'], .3], wax: [['wax'], .6], crypt: [['crypt'], .7], seal: [['seal'], .9] };
const CREDITS = [
  ['Carmesim score: opening, theme, archive, match layers', 'Written for this game (scripts/score.js)', 'Carmesim', 'https://github.com/Malorgio/Carmesim', 'Original'], ['Choir, steel, chain, door, wax and drum effects', 'Written for this game (scripts/score.js)', 'Carmesim', 'https://github.com/Malorgio/Carmesim', 'Original'],
  ['Luxury effects: menu velvet and wax seal, Magnum and shotgun, blade, claws, combat damage, aggravated, prevention, bleed, torpor', 'Synthesised for this game, no samples', 'Carmesim', 'https://github.com/Malorgio/Carmesim', 'Original'],
  ['Classic soundtrack: menu', 'Flare Main', 'Brandon Morris', 'https://opengameart.org/content/flare-main'], ['Classic soundtrack: match', 'Osare (Unrest Theme)', 'Augmentality (Brandon Morris)', 'https://opengameart.org/content/osare-unrest-theme'], ['Classic soundtrack: tension', 'Dark Ambient Drone', 'Tsorthan Grove', 'https://opengameart.org/content/dark-ambient-drone'],
  ['Wind and stone', 'Dark Cavern Ambient', 'Paul Wortmann', 'https://opengameart.org/content/dark-cavern-ambient'], ['Defeat sting', 'String and piano horror stings (abyss)', 'congusbongus', 'https://opengameart.org/content/string-and-piano-horror-stings'], ['Heartbeat', 'Heartbeat sounds (slow)', 'bart', 'https://opengameart.org/content/heartbeat-sounds'],
  ['Card effects', '54 Casino sound effects', 'Kenney', 'https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips'], ['Book, door and blade effects', '50 RPG sound effects', 'Kenney', 'https://opengameart.org/content/50-rpg-sound-effects'], ['Blood, impact, bell and gong effects', '100 CC0 SFX', 'rubberduck', 'https://opengameart.org/content/100-cc0-sfx']
];
const VOL0 = { master: .8, music: .55, sfx: .8, amb: .45 };
const AudioManager = {
  ctx: null, ch: {}, buf: new Map(), now: {}, last: {}, state: '', since: 0, fails: new Set(),
  vol(k) { return Math.max(0, Math.min(1, +(S.vol?.[k] ?? VOL0[k]))); },
  // Browsers only allow sound after a gesture, so the context opens on the first one.
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => { }); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { this.ctx = new C(); } catch { return; } const g = () => this.ctx.createGain(), m = this.ch.master = g(); m.connect(this.ctx.destination); for (const k of ['music', 'sfx', 'amb']) { this.ch[k] = g(); this.ch[k].connect(m); }
    this.apply(); this.ctx.resume?.().catch(() => { }); for (const k in FX) FX[k][0].forEach(n => this.load(n + '.wav')); const s = this.state; this.state = ''; this.music(s || 'title'); this.loop('amb', 'amb', 'amb'); this.bells();
  },
  // At start-up: the desktop app may play at once; a browser waits for the first click or key.
  boot() { this.unlock(); },
  apply() { if (!this.ctx) return; const t = this.ctx.currentTime; this.ch.master.gain.setTargetAtTime(S.mute ? 0 : this.vol('master'), t, .05); this.ch.music.gain.setTargetAtTime(this.vol('music') * (this.ducked ? .45 : 1), t, .25); this.ch.sfx.gain.setTargetAtTime(this.vol('sfx'), t, .03); this.ch.amb.gain.setTargetAtTime(this.vol('amb'), t, .1); },
  load(f) {
    if (!this.buf.has(f)) this.buf.set(f, (async () => {
      try { const r = await fetch('assets/audio/' + f); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(); return await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(b, ok, no); p?.then?.(ok, no); }); }
      catch { // opened straight from disk: let the media element read the file
        const e = await new Promise(ok => { const a = new Audio('assets/audio/' + f); a.preload = 'auto'; a.oncanplay = () => ok(a); a.onerror = () => ok(null); setTimeout(() => ok(null), 4000); a.load(); }); if (!e) this.fails.add(f); return e;
      }
    })()); return this.buf.get(f);
  },
  // One looping layer. The next pass starts before the last one ends, so the seam is never heard.
  async loop(slot, name, ch, fade = 2.2, lv = 1, when = 0) {
    const id = {}, old = this.now[slot]; this.now[slot] = id; const c = this.ctx, g = id.g = c.createGain(); g.gain.value = 0; g.connect(this.ch[ch]); this.drop(old, fade); const b = await this.load(TRACKS[name]); if (this.now[slot] !== id) return g.disconnect();
    id.lv = lv; g.gain.setTargetAtTime(lv, c.currentTime, fade / 3);
    if (b instanceof HTMLAudioElement) { id.el = b; b.loop = true; b.currentTime = 0; b._id = id; let z = 0; const own = /^score/.test(TRACKS[name]), v = () => { if (b._id !== id) return; const on = this.now[slot] === id; z += ((on ? id.lv : 0) - z) * .07; if (!on && z < .01) { b.pause(); return; } b.volume = S.mute ? 0 : Math.max(0, Math.min(1, z * this.vol('master') * this.vol(ch) * (this.ducked && ch === 'music' ? .45 : 1))); if (own && b.duration && b.currentTime > b.duration - .6) b.currentTime -= b.duration - 3; setTimeout(v, 60); }; v(); b.play().catch(() => { }); return; }
    if (!b) { id.syn = this.drone(g, name); return; } const x = Math.min(3, b.duration / 4); let at = when || c.currentTime + .03;
    const pass = () => { if (this.now[slot] !== id) return; const s = c.createBufferSource(), e = c.createGain(); s.buffer = b; s.connect(e); e.connect(g); e.gain.setValueAtTime(id.n ? 0 : 1, at); if (id.n) e.gain.linearRampToValueAtTime(1, at + x); e.gain.setValueAtTime(1, at + b.duration - x); e.gain.linearRampToValueAtTime(0, at + b.duration); s.start(at); id.src = [s, id.src?.[0]].filter(Boolean); id.n = 1; at += b.duration - x; id.t = setTimeout(pass, Math.max(50, (at - c.currentTime - 1.5) * 1000)); }; pass();
  },
  drop(o, fade) { if (!o) return; clearTimeout(o.t); const t = this.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); setTimeout(() => { try { o.src?.forEach(s => s.stop()); o.syn?.forEach(s => s.stop()); o.g.disconnect(); } catch { } }, fade * 1400); },
  // title: guitar and wind | game: the match theme | critical: the same theme, lower, under a tension layer | end: silence, for the closing chord
  // Layers of the original score: they share tempo and harmony and start on the same sample, so a layer can enter at any time.
  async field() {
    const k = this.fk = {}; await Promise.all(['bed', 'tension', 'drama'].map(n => this.load(TRACKS[n]))); if (this.fk !== k) return; const at = this.ctx.currentTime + .12; this.loop('music', 'bed', 'music', 3, 1, at); this.loop('ten', 'tension', 'music', 2, 0, at); this.loop('dra', 'drama', 'music', 2, 0, at); this.lev = -1; this.level(this.want || 0);
  },
  level(n) { this.want = n; if (this.lev === n || !this.now.ten) return; this.lev = n; const t = this.ctx.currentTime; for (const [k, v] of [['music', [1, .85, .6][n]], ['ten', [0, .55, .75][n]], ['dra', [0, 0, .7][n]]]) { const o = this.now[k]; if (!o) continue; o.lv = v; if (!o.el) o.g.gain.setTargetAtTime(v, t, n && k !== 'music' ? .9 : 2.6); } },
  quiet(...l) { for (const k of l) if (this.now[k]) { this.drop(this.now[k], 2.4); this.now[k] = null; } },
  score(s) {
    if (s === this.state) return; const was = this.state; this.state = s; this.since = performance.now(); if (!this.ctx) return; const m = x => (x === 'game' || x === 'critical' ? 'field' : x); if (m(s) === m(was) && this.now.music) return; this.fk = null; this.quiet('tense', 'ten', 'dra');
    if (m(s) === 'field') { this.quiet('music'); this.field(); } else if (s === 'title') this.loop('music', 'theme', 'music', 3); else if (s === 'archive' || s === 'rite') this.loop('music', s, 'music', 3); else this.quiet('music');
  },
  // The opening is one take: wind, a rising cluster, and the name falling at 4 s.
  async opening() { if (!this.ctx || !Key.on) return; const t0 = Key.on.t0, b = await this.load(TRACKS.opening), at = (performance.now() - t0) / 1000; if (!b || !Key.on || Key.on.t0 !== t0 || this.op) return; if (b instanceof HTMLAudioElement) { b.currentTime = at; b.volume = S.mute ? 0 : this.vol('master') * this.vol('music'); b.play().then(() => { this.op = { el: b }; }, () => { }); return; } if (this.ctx.state !== 'running') { this.ctx.addEventListener('statechange', () => this.opening(), { once: true }); return; } const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.connect(g); g.connect(this.ch.music); s.start(0, Math.max(0, at)); this.op = { g, s }; },
  // One-shot pieces of the lineage: the prologue, the awakening and the closing of the thirteenth generation.
  async cue(n) {
    if (!this.ctx) return; this.hush(); const id = this.cu = {}, t0 = performance.now(), b = await this.load(TRACKS[n]); if (!b || this.cu !== id) return; const at = (performance.now() - t0) / 1000;
    if (b instanceof HTMLAudioElement) { id.el = b; b.currentTime = at; const v = () => { if (this.cu !== id) return; b.volume = S.mute ? 0 : this.vol('master') * this.vol('music'); setTimeout(v, 100); }; v(); b.play().catch(() => { }); return; }
    const s = id.s = this.ctx.createBufferSource(), g = id.g = this.ctx.createGain(); s.buffer = b; s.connect(g); g.connect(this.ch.music); s.start(0, Math.min(at, b.duration - .1)); s.onended = () => { if (this.cu === id) this.cu = null; };
  },
  hush() { const o = this.cu; this.cu = null; if (!o) return; if (o.el) { const f = () => { o.el.volume = Math.max(0, o.el.volume - .05); if (o.el.volume > 0) setTimeout(f, 50); else o.el.pause(); }; f(); } else if (o.g) { o.g.gain.setTargetAtTime(0, this.ctx.currentTime, .4); o.s.stop(this.ctx.currentTime + 3); } },
  opened() { const o = this.op, cut = !Key.late; this.op = null; if (!o) return; if (o.el) { const f = () => { o.el.volume = Math.max(0, o.el.volume - .03); if (o.el.volume > 0) setTimeout(f, 60); else o.el.pause(); }; f(); } else { o.g.gain.setTargetAtTime(0, this.ctx.currentTime, cut ? .35 : 1.4); o.s.stop(this.ctx.currentTime + 7); } },
  music(s) {
    if (S.score !== 'classic') return this.score(s); if (s === 'archive' || s === 'rite') s = 'title'; if (s === 'intro') s = 'end';
    if (s === this.state) return; const was = this.state, base = x => (x === 'critical' ? 'game' : x === 'end' ? '' : x); this.state = s; this.since = performance.now(); if (!this.ctx) return;
    if (base(s) !== base(was) || !this.now.music) { if (base(s)) this.loop('music', base(s), 'music', 2.4); else { this.drop(this.now.music, 1.6); this.now.music = null; } }
    if (s === 'critical') this.loop('tense', 'critical', 'music', 1.6).then(() => this.pulse()); else if (this.now.tense) { this.drop(this.now.tense, 3); this.now.tense = null; }
    const g = this.now.music?.g; if (g && base(s) === base(was)) g.gain.setTargetAtTime(s === 'critical' ? .5 : 1, this.ctx.currentTime, .6);
  },
  // Which music fits what is on screen. Tension: heavy bleed, a tight block, low pool or a minion near torpor. It holds for a while so it never flickers.
  scene() {
    if (Key.on) return; let s = !G && !Gate.step && S.view !== 'jogar' ? 'archive' : 'title'; const rt = !G && Rite.music(); if (rt) s = rt; if (G?.over) s = 'end'; else if (G && !Cena.on) { const me = G.ps[Net.i], a = G.a, b = a?.cand || a?.blocker, tight = b && !b.fake && (a.p === me || b.ctrl === me) && Math.abs(G.icept(b, a) - a.stealth()) <= 1 && (a.k === 'bleed' ? a.bleed() >= 3 : b.blood < 3); s = !me.out && (me.pool <= 5 || (a?.k === 'bleed' && a.tp === me && a.bleed() >= 4) || tight || (G.cb && G.cb.S.some(x => x.m.ctrl === me && !x.m.ally && (x.m.torpor || x.m.blood < 2)))) ? 'critical' : 'game'; }
    if (G && S.score !== 'classic' && this.ctx) { const l = s === 'critical' || G.cb ? 2 : G.a || G.ref || G.ps[Net.i].pool <= 10 ? 1 : 0; if (l >= (this.want || 0) || performance.now() - (this.lt || 0) > 9000) { if (l !== this.want) this.lt = performance.now(); this.level(l); } }
    if (this.state === 'critical' && s === 'game' && performance.now() - this.since < 12000) return; if (s === 'critical' && this.state !== 'critical') this.fx('heart'); this.music(s);
  },
  async fx(n) {
    const d = FX[n]; if (!d || !this.ctx || S.mute || this.ctx.state !== 'running' || this.vol('sfx') === 0) return; const t = performance.now(); if (t - (this.last[n] || 0) < (/hover/.test(n) ? 90 : 45)) return; this.last[n] = t; const l = d[0], i = this['i' + n] = ((this['i' + n] ?? -1) + 1 + (l.length > 2 ? Math.random() * (l.length - 1) | 0 : 0)) % l.length, b = await this.load(l[i] + '.wav'), p = .94 + Math.random() * .12;
    if (b instanceof HTMLAudioElement) { const e = b.cloneNode(); e.volume = this.vol('master') * this.vol('sfx') * d[1]; e.playbackRate = p; e.play().catch(() => { }); return; } if (!b) return this.synth(n, d[1]);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = p; g.gain.value = d[1]; s.connect(g); g.connect(this.ch.sfx); s.start(); if (n === 'victory') this.fx('crypt'); if (n === 'defeat') this.chord(false);
  },
  // ---- procedural fallback
  tone(f, t0, d, v, type = 'sine', out = this.ch.sfx) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); return o; },
  noise(d, v, f) { const c = this.ctx, n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.connect(q); q.connect(g); g.connect(this.ch.sfx); s.start(); },
  synth(n, v) { if (/magnum|shotgun/.test(n)) { this.tone(55, 0, 1.6, v * .8); return this.noise(.5, v * .7, 300); } if (/blade|claws/.test(n)) return this.noise(.35, v * .5, 3400); if (/menuhover|menuclick/.test(n)) { this.tone(90, 0, .3, v * .4); return this.noise(.1, v * .25, 500); } if (/hover|draw|play|shuffle|modifier|open|close|lock|unlock|vote/.test(n)) return this.noise(n === 'shuffle' ? .5 : .12, v * .5, n === 'hover' ? 5200 : 2600); if (/turn|phase/.test(n)) return this.tone(n === 'turn' ? 660 : 330, 0, .8, v * .3, 'triangle'); if (/victory|defeat/.test(n)) return this.chord(n === 'victory'); this.tone(/blood|bleed/.test(n) ? 210 : 80, 0, .4, v * .5); this.noise(.15, v * .3, 600); },
  // A plucked gut string: a short burst of noise in a tuned, damped loop (Karplus-Strong).
  string(f) {
    const k = 'ks' + f.toFixed(1); if (this.buf.has(k)) return this.buf.get(k); const c = this.ctx, sr = c.sampleRate, n = Math.round(sr / f), L = sr * 4.5 | 0, b = c.createBuffer(1, L, sr), y = b.getChannelData(0); let z = 0;
    for (let i = 0; i < n; i++) y[i] = z = z * .62 + (Math.random() * 2 - 1) * .38; for (let i = n; i < L; i++) y[i] = (y[i - n] * .52 + y[i - n - (i > n ? 1 : 0)] * .48) * .9965; for (let i = 0; i < L; i++) y[i] *= Math.min(1, (L - i) / (sr * .6)); let pk = .001; for (let i = 0; i < L; i += 3) pk = Math.max(pk, Math.abs(y[i])); for (let i = 0; i < L; i++) y[i] /= pk; this.buf.set(k, b); return b;
  },
  pluck(f, t0, v, out = this.ch.music) { const c = this.ctx, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.string(f); q.type = 'lowpass'; q.frequency.value = 1500; g.gain.value = v; s.connect(q); q.connect(g); g.connect(out); s.start(c.currentTime + t0); return s; },
  // Closing chords. Victory resolves quietly from D minor to D major; defeat sinks through D minor to its flat second.
  chord(win) { const l = win ? [[0, 73.4, 110, 146.8, 174.6], [1.9, 73.4, 110, 146.8, 185, 220]] : [[0, 73.4, 110, 146.8, 174.6], [2.2, 77.8, 116.5, 155.6], [4.4, 36.7, 73.4, 110]]; for (const [t, ...n] of l) n.forEach((f, i) => this.pluck(f, t + i * .09, .34 - i * .03, this.ch.sfx)); this.tone(36.7, 0, 6, .2, 'sine'); },
  // Far, muffled bell, now and then.
  bells() { clearTimeout(this.bt); this.bt = setTimeout(() => { if (this.ctx.state === 'running' && !S.mute) { const q = this.ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 480; q.connect(this.ch.amb); [146.8, 293.7, 350, 440.5].forEach((f, i) => this.tone(f, 0, 6.5 - i, .16 / (i + 1), 'sine', q)); } this.bells(); }, 38000 + Math.random() * 52000); },
  // Ritual pulse under the tension layer, barely there.
  pulse() { const me = this.now.tense; if (!me || me.pt) return; const b = () => { if (this.now.tense !== me) return; if (this.ctx.state === 'running') [0, .34].forEach((d, i) => this.tone(48 - i * 5, d, .5, .3 - i * .12, 'sine', me.g)); me.pt = setTimeout(b, 2600); }; b(); },
  wind(out, v) { const c = this.ctx, n = c.sampleRate * 6, b = c.createBuffer(1, n, c.sampleRate), y = b.getChannelData(0); let z = 0; for (let i = 0; i < n; i++) y[i] = z = z * .97 + (Math.random() * 2 - 1) * .12; for (let i = 0, k = c.sampleRate; i < k; i++) y[i] = y[i] * i / k + y[n - k + i] * (1 - i / k); const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), d = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 5; q.type = 'bandpass'; q.frequency.value = 320; q.Q.value = .8; g.gain.value = v; o.frequency.value = .07; d.gain.value = v * .6; o.connect(d); d.connect(g.gain); s.connect(q); q.connect(g); g.connect(out); s.start(); o.start(); return [s, o]; },
  // Whole-track fallback: low filtered drone, then sparse guitar in D Phrygian (login), thinner during the match, none under tension.
  drone(out, n) {
    if (n === 'amb') return this.wind(out, .6); const c = this.ctx, f = c.createBiquadFilter(), l = []; f.type = 'lowpass'; f.frequency.value = n === 'critical' ? 240 : 170; f.connect(out);
    for (const [i, h] of (n === 'critical' ? [36.7, 38.9, 73.4] : [36.7, 73.6, 55]).entries()) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = h; o.detune.value = i * 5 - 5; g.gain.value = (n === 'title' ? .1 : .16) / (i + 1); o.connect(g); g.connect(f); o.start(); l.push(o); } if (n === 'critical') return l;
    const D = [146.8, 155.6, 174.6, 196, 220, 233.1, 261.6, 293.7], gap = n === 'title' ? 1 : 1.9; let i = 4, k = 0, t, on = true; const go = () => { if (!on) return; if (c.state === 'running') { if (k % 6 === 0) this.pluck(k % 12 ? 77.8 : 73.4, 0, .5, out); i = Math.max(0, Math.min(7, i + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); if (Math.random() < .78) this.pluck(D[i], .04, .3, out); k++; } t = setTimeout(go, (620 + (k % 3 === 2 ? 700 : 0)) * gap); }; go(); l.push({ stop() { on = false; clearTimeout(t); } }); return l;
  }
};
for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, () => AudioManager.unlock(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { const c = AudioManager.ctx; if (c) (document.hidden ? c.suspend() : c.resume()).catch(() => { }); });
Sound.on('paper', d => AudioManager.fx({ play: 'play', land: 'play', draw: 'draw', lock: 'lock', unlock: 'unlock', lift: 'hover', slide: 'open', modifier: 'modifier', reaction: 'reaction', shuffle: 'shuffle' }[d.kind] || 'play'));
Sound.on('vitae', d => AudioManager.fx({ hit: 'pool', flow: 'blood' }[d.kind] || d.kind));
Sound.on('wax', () => AudioManager.fx('menuclick')); Sound.on('fx', d => AudioManager.fx(d.kind)); Sound.on('duck', d => { AudioManager.ducked = d.on; AudioManager.apply(); });
Sound.on('ui', d => AudioManager.fx({ open: 'open', close: 'close', select: 'hover', phase: 'phase', myturn: 'turn' }[d.kind]));
// Menus answer in velvet and seal wax, never struck brass, never a modern interface.
{ let h = null; const q = '.mi,.cta,.btn,.opt,.seg button,.lc>button,.deck,.cx'; document.addEventListener('pointerover', e => { const b = e.pointerType !== 'touch' && e.target.closest?.(q); if (b && b !== h) AudioManager.fx('menuhover'); h = b || null; }); document.addEventListener('click', e => { if (e.target.closest?.('.mi,.cta,.btn.pri,.opt:not(.pass),.seg button,.switch,.med')) AudioManager.fx('menuclick'); }, true); }
let hovEl = null; document.addEventListener('pointerover', e => { const c = e.target.closest?.('.inhand .card'); if (c && c !== hovEl) AudioManager.fx('hover'); hovEl = c || null; }); document.addEventListener('focusin', e => { if (e.target.closest?.('.inhand .card')) AudioManager.fx('hover'); });
Object.assign(A, { score: v => { S.score = v; saveCfg(); const M = AudioManager, s = M.state; M.fk = null; M.quiet('music', 'tense', 'ten', 'dra'); M.state = ''; if (M.ctx) M.music(s || 'title'); G ? renderTable() : render(); }, mute: () => { S.mute = !S.mute; saveCfg(); AudioManager.apply(); G ? renderTable() : render(); } });
document.addEventListener('keydown', e => { if (/^m$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) A.mute(); });
