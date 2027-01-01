/* World atmosphere: wall machinery under the action, sparse drifting particles over it, synth music and room tone. */
(function (CS) {
  const E = CS.events, G = CS.Game.prototype, TAU = Math.PI * 2;
  const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); };
  const seen = (g, x, y) => { const v = g.cam || { x: 0, y: 0 }; return x > v.x - 80 && x < v.x + 900 && y > v.y - 80 && y < v.y + 1000; };
  const SPOTS = [[150, 40], [450, 40], [750, 40], [1050, 40], [150, 868], [450, 868], [750, 868], [1050, 868], [34, 220], [34, 660], [1166, 220], [1166, 660]];
  const MACHINE = {
    office(c, x, y, t, i) { box(c, x - 14, y - 12, 28, 24, '#1c1830');
      if (i % 2) for (let k = 0; k < 8; k++) box(c, x - 10 + (k % 4) * 6, y - 7 + (k >> 2) * 9, 3, 3, Math.sin(t * 5 + k * 2 + i) > 0 ? '#7dff5a' : '#2a7a36');
      else { box(c, x - 11, y - 8, 22, 6, '#4a4660'); box(c, x - 11 + (Math.sin(t * 1.7 + i) + 1) * 10, y - 8, 2, 6, '#d9d6ea'); box(c, x - 8, y + 2, 16, 8, '#8a86a0'); } },
    vent(c, x, y, t, i) { box(c, x - 17, y - 17, 34, 34, '#26332c'); c.strokeStyle = '#5c6e63'; c.lineWidth = 5;
      for (let k = 0; k < 3; k++) { const a = t * (3 + i % 3) + k * TAU / 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); c.stroke(); }
      const s = (t * 0.6 + i * 0.3) % 1; c.globalAlpha = 0.18 * (1 - s); c.fillStyle = '#d9d6ea'; c.beginPath(); c.arc(x + 20, y - s * 26, 4 + s * 12, 0, TAU); c.fill(); c.globalAlpha = 1; },
    lab(c, x, y, t, i) { box(c, x - 11, y - 18, 22, 36, '#1d3030'); box(c, x - 8, y - 12, 16, 26, '#2a5a36');
      for (let k = 0; k < 3; k++) box(c, x - 6 + k * 5, y + 12 - ((t * 14 + k * 11 + i * 7) % 24), 2, 2, '#7dff5a'); box(c, x - 11, y - 18, 22, 4, Math.sin(t * 2 + i) > 0 ? '#c677ff' : '#4c2470'); },
    tower(c, x, y, t, i) { box(c, x - 22, y - 9, 44, 18, '#0b0812');
      for (let k = 0; k < 7; k++) { const h = 2 + Math.abs(Math.sin(k * 1.9 + i + Math.floor(t * 2 + k) * 0.7)) * 11; box(c, x - 19 + k * 6, y + 7 - h, 4, h | 0, (k + i + (t | 0)) % 3 ? '#7dff5a' : '#ff3b5c'); } }
  };
  /* particle: [colour, x drift, y drift, width, height] */
  const AIR = { office: ['#f4f1ff', 9, 13, 3, 4], vent: ['#8a86a0', 34, -8, 2, 2], lab: ['#c677ff', 4, -17, 2, 2], tower: ['#ffd84a', -6, 20, 2, 3] };
  const wrap = (v, m) => ((v % m) + m) % m;
  const floor = E.drawFloor, top = E.drawTop;
  E.drawFloor = (ctx, g) => {
    const m = MACHINE[g.world.id];
    if (m) SPOTS.forEach(([x, y], i) => { if (seen(g, x, y)) { m(ctx, x, y, g.time, i); ctx.globalAlpha = 1; } });
    floor(ctx, g);
  };
  E.drawTop = (ctx, g) => {
    top(ctx, g);
    const a = AIR[g.world.id], v = g.cam; if (!a || !v) return;
    ctx.globalAlpha = 0.3; ctx.fillStyle = a[0];
    for (let i = 0; i < 26; i++) ctx.fillRect((v.x + wrap(i * 173 + g.time * a[1] + Math.sin(g.time + i) * 8 - v.x, 430)) | 0, (v.y + wrap(i * 97 + g.time * a[2] - v.y, 870)) | 0, a[3], a[4]);
    ctx.globalAlpha = 1;
  };

  /* music: [tempo, root Hz, bass steps, lead steps, lead wave, room tone cutoff]; steps are semitones, . is a rest */
  const SONG = {
    office: [104, 110, '0 . 0 . 7 . 5 . 0 . 0 . 3 . 5 .', '. . 12 . . . 15 . . . 12 . 19 . . .', 'triangle', 320],
    vent: [92, 82.4, '0 0 . . 0 . . . 1 1 . . -2 . . .', '. . . . 12 . . . . . . . 13 . . .', 'square', 900],
    lab: [80, 98, '0 . . . . . 6 . . . . . 1 . . .', '12 . 18 . . . 13 . 19 . . . 17 . . .', 'sine', 220],
    tower: [120, 87.3, '0 . 0 12 . 0 . . -4 . -4 8 . -5 . .', '12 . . 15 . . 19 . 20 . . 19 . . 15 .', 'square', 160]
  };
  const M = CS.music = { notes: 0, last: 0, world: 'office', boss: false };
  let ac, gain, tone, filter, step = 0, at = 0;
  const level = () => (CS.isMuted && CS.isMuted()) || performance.now() - M.last > 300 ? 0 : CS.storage.data.settings.music / 0.35;
  function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (ac || !AC) return;
    ac = M.ctx = new AC(); gain = ac.createGain(); gain.gain.value = 0; gain.connect(ac.destination);
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    tone = ac.createBufferSource(); tone.buffer = buf; tone.loop = true;
    filter = ac.createBiquadFilter(); filter.type = 'lowpass';
    const soft = ac.createGain(); soft.gain.value = 0.25; tone.connect(filter).connect(soft).connect(gain); tone.start();
    setInterval(M.tick, 90);
  }
  const note = (f, t, len, type, vol) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(v).connect(gain); o.start(t); o.stop(t + len); M.notes++; };
  M.tick = () => {
    if (!ac) return;
    const l = level(), s = SONG[M.world];
    gain.gain.setTargetAtTime(0.06 * l, ac.currentTime, 0.15);
    filter.frequency.value = s[5];
    if (!l) { at = 0; return; }
    if (ac.state === 'suspended') ac.resume();
    const len = 60 / (s[0] * (M.boss ? 1.3 : 1)) / 2;
    if (at < ac.currentTime) at = ac.currentTime + 0.05;
    while (at < ac.currentTime + 0.25) {
      for (const [seq, mul, type, vol] of [[s[2], 1, 'triangle', 0.9], [s[3], 2, s[4], 0.3]]) { const n = seq.split(' ')[step % 16]; if (n !== '.') note(s[1] * mul * Math.pow(2, n / 12), at, len * 1.6, type, vol); }
      if (M.boss && step % 2 === 0) note(55, at, 0.08, 'sawtooth', 0.6);
      at += len; step++;
    }
  };
  addEventListener('pointerdown', start); addEventListener('keydown', start);
  const update = G.update;
  G.update = function (dt, input) {
    update.call(this, dt, input);
    if (CS.main && CS.main.game === this && !this.over) { M.last = performance.now(); M.world = this.world.id; M.boss = !!this.boss; }
  };
})(window.CS);
