/* All sound effects: synth voices, per-weapon and per-enemy sounds, overlap limits, saved mute. */
(function (CS) {
  /* start Hz, end Hz, wave, seconds, loudness */
  const S = {}, row = (n, a, b, w, d, v) => { S[n] = { notes: [a], end: b, wave: w, dur: d, vol: v || 1 }; };
  const tune = (n, notes, w, d, v) => { S[n] = { notes, wave: w, dur: d, vol: v || 1.3 }; };
  ('shoot 520 260 square .06|swing 300 90 triangle .12|hit 180 120 square .03 .6|boom 110 30 sawtooth .25|crit 700 1500 square .08|kill 240 60 triangle .09|' +
   'coin 990 1480 square .07|hurt 200 60 sawtooth .2 1.4|dash 200 600 sine .09|shield 500 1000 sine .18|zap 900 1400 sawtooth .07|' +
   /* weapons */ 'staple 650 210 square .05|mop 260 70 sine .16|invoice 420 780 triangle .1|binder 340 300 triangle .04 .7|cite 1200 500 sawtooth .09|rivet 900 100 square .09|' +
   'saw 180 220 sawtooth .09 .6|launch 150 420 sine .12|fax 1500 1900 square .08 .7|hammer 80 35 square .3|print 900 850 square .03|drill 140 170 sawtooth .08|laser 1600 300 sine .15|stamp 220 70 triangle .08|fired 600 100 sawtooth .3|' +
   /* enemies and pickups */ 'eshot 340 180 triangle .07 .7|charge 90 260 sawtooth .3|blink 1000 200 sine .14|rage 160 320 square .25|metal 1100 240 square .06|bigkill 130 35 sawtooth .35 1.3|heal 520 1040 sine .2')
    .split('|').forEach(r => { const [n, a, b, w, d, v] = r.split(' '); row(n, +a, +b, w, +d, +v); });
  tune('chest', [660, 880, 1320], 'square', 0.07); tune('steal', [880, 440, 220], 'square', 0.07); tune('hire', [392, 523], 'square', 0.09);
  tune('event', [440, 440, 587], 'square', 0.1); tune('event_win', [523, 659, 784], 'triangle', 0.1); tune('event_fail', [330, 277, 220], 'sawtooth', 0.14);
  tune('boss_intro', [110, 104, 98, 65], 'sawtooth', 0.22, 1.8); tune('boss_warn', [740, 740], 'square', 0.09); tune('boss_phase', [196, 277, 370], 'sawtooth', 0.12, 1.6);
  tune('boss_down', [392, 523, 659, 1047], 'square', 0.12, 1.6); tune('win', [523, 659, 784, 1047, 784, 1047], 'triangle', 0.14, 1.8); tune('lose', [392, 330, 262, 196], 'triangle', 0.22, 1.8);

  const GAP = { hit: 0.09, kill: 0.07, coin: 0.08, binder: 0.2, saw: 0.18, eshot: 0.15, metal: 0.1 };
  const VIP = /^(boss|event|win|lose|hurt|steal|chest)/, MAX = 6;
  let ac, voices = [], asWeapon = null;
  const last = {}, set = () => CS.storage.data.settings;
  CS.isMuted = () => !!set().muted;
  const A = CS.audio = { defs: S, played: {}, play(n) {
    if (asWeapon && /^(shoot|swing|zap)$/.test(n)) n = asWeapon;
    const s = S[n], AC = window.AudioContext || window.webkitAudioContext, vol = set().sfx;
    if (CS.isMuted() || !s || !AC || !(vol > 0)) return;
    ac = ac || new AC(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, len = s.dur * s.notes.length;
    if (t - (last[n] === undefined ? -9 : last[n]) < (GAP[n] || 0.05)) return;
    voices = voices.filter(end => end > t);
    if (voices.length >= MAX && !VIP.test(n)) return;
    last[n] = t; voices.push(t + len); A.played[n] = (A.played[n] || 0) + 1;
    s.notes.forEach((f, i) => {
      const o = ac.createOscillator(), v = ac.createGain(), at = t + i * s.dur;
      o.type = s.wave; o.frequency.setValueAtTime(f, at); if (s.end) o.frequency.exponentialRampToValueAtTime(s.end, at + s.dur);
      v.gain.setValueAtTime(0.04 * s.vol * vol / 0.6, at); v.gain.exponentialRampToValueAtTime(0.001, at + s.dur);
      o.connect(v).connect(ac.destination); o.start(at); o.stop(at + s.dur);
    });
  }, voices: () => voices.length };

  /* each weapon keeps its own voice, including its evolved form */
  const W = CS.combat.WEAPONS, VOICE = { stapler: 'staple', mop: 'mop', invoice: 'invoice', citation: 'cite', rivet: 'rivet', launcher: 'launch', fax: 'fax' };
  for (const id in W) if (W[id].fire) {
    const fire = W[id].fire, base = Object.keys(W).find(k => W[k].evo && W[k].evo.to === id) || id;
    W[id].fire = function (g, w) {
      asWeapon = VOICE[base] || null;
      const ok = fire.call(this, g, w); asWeapon = null;
      if (ok && base === 'sawring') A.play('saw');
      return ok;
    };
  }
  const MACHINE = /printer|drone|valve|extractor|chair|sentry|ticker/;
  const onHit = CS.onHit, onKill = CS.onKill;
  CS.onHit = (g, e, crit, source) => { if (onHit) onHit(g, e, crit, source); if (/Binders|Cyclone/.test(source)) A.play('binder'); };
  CS.onKill = (g, e, source) => { if (onKill) onKill(g, e, source); if (e.elite) A.play('bigkill'); else if (MACHINE.test(e.type)) A.play('metal'); };
  /* enemies announce what they are about to do; watched from outside so their AI is untouched */
  const G = CS.Game.prototype, update = G.update;
  G.update = function (dt, input) {
    const shots = this.shots.length, coins = this.run.coins, hp = this.player.hp, hired = this.enemies.length;
    update.call(this, dt, input);
    if (this.state !== 'running' || CS.main.game !== this) return;
    if (this.shots.length > shots) A.play('eshot');
    if (this.player.hp - hp >= 5) A.play('heal');
    for (const e of this.enemies) {
      const ai = e.def.ai;
      if (e.state === 1 && e.heard !== 1) { if (ai === 'charger' || ai === 'lawyer' || ai === 'exploder') A.play('charge'); else if (ai === 'consultant') A.play('blink'); else if (ai === 'steal') A.play('steal'); }
      e.heard = e.state;
      if (e.raged && !e.cried) { e.cried = true; A.play('rage'); }
      if (ai === 'recruit') { if (e.t > (e.was || 0) + 3 && this.enemies.length > hired) A.play('hire'); e.was = e.t; }
    }
  };

  const btn = document.createElement('button'), label = () => { btn.textContent = CS.isMuted() ? 'SOUND OFF' : 'SOUND ON'; };
  btn.style.cssText = 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:99;font:10px monospace;opacity:.6';
  btn.onclick = () => { set().muted = !set().muted; CS.storage.save(); label(); btn.blur(); };
  label(); document.body.appendChild(btn);
})(window.CS);
