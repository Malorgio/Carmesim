// Audio manager: four channels, crossfaded music states, varied effects and a procedural fallback.
// Files live in assets/audio (see CREDITS_AUDIO.md). If one cannot load, the same cue is synthesised.
const TRACKS = { title: 'music-title.mp3', game: 'music-game.m4a', critical: 'music-critical.mp3', amb: 'ambience.m4a' };
const FX = { hover: [['hover1', 'hover2'], .22], draw: [['draw1', 'draw2'], .6], shuffle: [['shuffle'], .6], play: [['play1', 'play2', 'play3'], .9], modifier: [['modifier'], .7], reaction: [['reaction'], .7], lock: [['lock'], .5], unlock: [['unlock'], .5], blood: [['blood1', 'blood2'], .8], wound: [['wound'], .8], pool: [['pool'], .9], torpor: [['torpor'], .8], rescue: [['rescue'], .6], diablerie: [['diablerie'], .9], phase: [['phase'], .28], turn: [['turn'], .5], open: [['open'], .7], close: [['close'], .6], vote: [['vote'], .7], victory: [['victory'], .9], defeat: [['defeat'], .8], heart: [['heart'], .8] };
const CREDITS = [
  ['Opening and login music', 'Vampire’s Piano', 'TAD', 'https://opengameart.org/content/vampires-piano'], ['Match music', 'Dark Castle – Part I', 'Umplix', 'https://opengameart.org/content/dark-castle-part-i'], ['Critical moment music', 'Darkest Hour', 'Indieteur', 'https://opengameart.org/content/darkest-hour'],
  ['Table ambience', 'Dungeon Ambience', 'yd', 'https://opengameart.org/content/dungeon-ambience'], ['Defeat sting', 'String and piano horror stings (abyss)', 'congusbongus', 'https://opengameart.org/content/string-and-piano-horror-stings'], ['Heartbeat', 'Heartbeat sounds (slow)', 'bart', 'https://opengameart.org/content/heartbeat-sounds'],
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
    this.apply(); this.ctx.resume?.().catch(() => { }); for (const k in FX) FX[k][0].forEach(n => this.load(n + '.wav')); const s = this.state; this.state = ''; this.music(s || 'title'); this.loop('amb', 'amb', 'amb');
  },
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
  async loop(slot, name, ch, fade = 2.2) {
    const id = {}, old = this.now[slot]; this.now[slot] = id; const c = this.ctx, g = id.g = c.createGain(); g.gain.value = 0; g.connect(this.ch[ch]); this.drop(old, fade); const b = await this.load(TRACKS[name]); if (this.now[slot] !== id) return g.disconnect();
    g.gain.setTargetAtTime(1, c.currentTime, fade / 3);
    if (b instanceof HTMLAudioElement) { id.el = b; b.loop = true; b.currentTime = 0; const v = () => { if (this.now[slot] !== id) return; b.volume = S.mute ? 0 : this.vol('master') * this.vol(ch); id.t = setTimeout(v, 200); }; v(); b.play().catch(() => { }); return; }
    if (!b) { id.syn = this.drone(g, name); return; } const x = Math.min(3, b.duration / 4); let at = c.currentTime + .03;
    const pass = () => { if (this.now[slot] !== id) return; const s = c.createBufferSource(), e = c.createGain(); s.buffer = b; s.connect(e); e.connect(g); e.gain.setValueAtTime(id.n ? 0 : 1, at); if (id.n) e.gain.linearRampToValueAtTime(1, at + x); e.gain.setValueAtTime(1, at + b.duration - x); e.gain.linearRampToValueAtTime(0, at + b.duration); s.start(at); id.src = [s, id.src?.[0]].filter(Boolean); id.n = 1; at += b.duration - x; id.t = setTimeout(pass, Math.max(50, (at - c.currentTime - 1.5) * 1000)); }; pass();
  },
  drop(o, fade) { if (!o) return; clearTimeout(o.t); const t = this.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); setTimeout(() => { try { o.el?.pause(); o.src?.forEach(s => s.stop()); o.syn?.forEach(s => s.stop()); o.g.disconnect(); } catch { } }, fade * 1400); },
  music(s) { if (s === this.state) return; this.state = s; this.since = performance.now(); if (!this.ctx) return; if (!s) { this.drop(this.now.music, 1.2); this.now.music = null; return; } this.loop('music', s, 'music', s === 'critical' ? 1.4 : 2.4); },
  // Which music fits what is on screen. A change of mood holds for a while so it never flickers.
  scene() {
    let s = 'title'; if (G && !G.over && !Cena.on) { const me = G.ps[0], a = G.a, hot = !me.out && (me.pool <= 5 || (a?.k === 'bleed' && a.tp === me && a.bleed() >= 4) || me.ready.some(m => m.torpor && G.cb) || (G.cb && G.cb.S.some(x => x.m.ctrl === me && !x.m.ally && x.m.blood < 2))); s = hot ? 'critical' : 'game'; }
    if (this.state === 'critical' && s === 'game' && performance.now() - this.since < 12000) return; if (s === 'critical' && this.state !== 'critical') this.fx('heart'); this.music(s);
  },
  async fx(n) {
    const d = FX[n]; if (!d || !this.ctx || S.mute || this.ctx.state !== 'running' || this.vol('sfx') === 0) return; const t = performance.now(); if (t - (this.last[n] || 0) < (n === 'hover' ? 90 : 45)) return; this.last[n] = t; const l = d[0], i = this['i' + n] = ((this['i' + n] ?? -1) + 1 + (l.length > 2 ? Math.random() * (l.length - 1) | 0 : 0)) % l.length, b = await this.load(l[i] + '.wav'), p = .94 + Math.random() * .12;
    if (b instanceof HTMLAudioElement) { const e = b.cloneNode(); e.volume = this.vol('master') * this.vol('sfx') * d[1]; e.playbackRate = p; e.play().catch(() => { }); return; } if (!b) return this.synth(n, d[1]);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = p; g.gain.value = d[1]; s.connect(g); g.connect(this.ch.sfx); s.start(); if (n === 'victory') this.chord();
  },
  // ---- procedural fallback
  tone(f, t0, d, v, type = 'sine', out = this.ch.sfx) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); return o; },
  noise(d, v, f) { const c = this.ctx, n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.connect(q); q.connect(g); g.connect(this.ch.sfx); s.start(); },
  synth(n, v) { if (/hover|draw|play|shuffle|modifier|open|close|lock|unlock|vote/.test(n)) return this.noise(n === 'shuffle' ? .5 : .12, v * .5, n === 'hover' ? 5200 : 2600); if (/turn|phase/.test(n)) return this.tone(n === 'turn' ? 660 : 330, 0, .8, v * .3, 'triangle'); if (/victory/.test(n)) return this.chord(); if (/defeat/.test(n)) return [110, 130.8, 103.8].forEach((f, i) => this.tone(f, i * .5, 2, .25, 'triangle')); this.tone(/blood/.test(n) ? 210 : 80, 0, .25, v * .5); this.noise(.1, v * .3, 600); },
  chord() { [196, 246.9, 293.7, 392, 493.9].forEach((f, i) => this.tone(f, i * .16, 2.6, .12, 'triangle')); },
  drone(out, n) { const c = this.ctx, base = { title: 55, game: 49, critical: 58.3, amb: 36.7 }[n], f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = n === 'critical' ? 520 : 300; f.connect(out); return [1, 1.5, 1.189, 2.005].map((k, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = base * k; o.detune.value = i * 4 - 6; g.gain.value = .07 / (i + 1); o.connect(g); g.connect(f); o.start(); return o; }); }
};
for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, () => AudioManager.unlock(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { const c = AudioManager.ctx; if (c) (document.hidden ? c.suspend() : c.resume()).catch(() => { }); });
Sound.on('paper', d => AudioManager.fx({ play: 'play', land: 'play', draw: 'draw', lock: 'lock', unlock: 'unlock', lift: 'hover', slide: 'open', modifier: 'modifier', reaction: 'reaction', shuffle: 'shuffle' }[d.kind] || 'play'));
Sound.on('vitae', d => AudioManager.fx({ hit: 'pool', wound: 'wound', flow: 'blood' }[d.kind] || 'blood'));
Sound.on('wax', () => AudioManager.fx('vote')); Sound.on('fx', d => AudioManager.fx(d.kind)); Sound.on('duck', d => { AudioManager.ducked = d.on; AudioManager.apply(); });
Sound.on('ui', d => AudioManager.fx({ open: 'open', close: 'close', select: 'hover', phase: 'phase', myturn: 'turn' }[d.kind]));
let hovEl = null; document.addEventListener('pointerover', e => { const c = e.target.closest?.('.inhand .card'); if (c && c !== hovEl) AudioManager.fx('hover'); hovEl = c || null; }); document.addEventListener('focusin', e => { if (e.target.closest?.('.inhand .card')) AudioManager.fx('hover'); });
Object.assign(A, { mute: () => { S.mute = !S.mute; saveCfg(); AudioManager.apply(); G ? renderTable() : render(); } });
document.addEventListener('keydown', e => { if (/^m$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) A.mute(); });
