/* Arsenal phase 2: six weapons, pixel art and synthesised sounds. */
(function (CS) {
  const C = CS.combat, W = C.WEAPONS, TAU = Math.PI * 2;
  const live = g => g.enemies.filter(e => !e.dead && !e.ally);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  CS.shopPool = () => Object.keys(W).filter(id => !Object.values(W).some(d => d.evo && d.evo.to === id));
  Object.assign(W, {
    hammer: { name: 'Pneumatic Hammer', cd: 1.8, desc: 'Expanding shockwave that shoves and slows crowds.',
      tick(g, w, dt) {
        const v = w.wave; if (!v) return;
        v.r += 220 * dt;
        for (const e of live(g)) if (!v.hit.has(e) && dist(e, v) < v.r + e.r) {
          v.hit.add(e); if (!e.boss) { e.slowT = 1; e.slow = 0.5; }
          C.hit(g, e, 20, 'Pneumatic Hammer', { knock: 320, noSlow: true });
        }
        if (v.r > 85 * g.player.stats.area) w.wave = null;
      },
      fire(g, w) {
        const p = g.player;
        if (!live(g).some(e => dist(e, p) < 85 * p.stats.area)) return false;
        w.wave = { x: p.x, y: p.y, r: 8, hit: new Set() }; g.shake(3); CS.sfx('hammer'); return true;
      },
      draw(ctx, g, w) { const v = w.wave; if (!v) return; ctx.strokeStyle = '#c9a46a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, TAU); ctx.stroke(); } },
    printer: { name: 'Office Printer', cd: 7, desc: 'Deploys a turret that prints sheets at enemies for 6s.',
      tick(g, w, dt) {
        const t = w.turret; if (!t) return;
        if ((t.life -= dt) <= 0) { w.turret = null; return; }
        const e = C.nearest(g, t.x, t.y, 160);
        if ((t.cool -= dt) > 0 || !e) return;
        t.cool = 0.35 / g.player.stats.atkSpeed;
        const a = Math.atan2(e.y - t.y, e.x - t.x);
        C.addProj(g, { kind: 'staple', color: '#f4f1ff', len: 4, x: t.x, y: t.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 4, dmg: 9, pierce: g.player.stats.pierce, bounce: 0, life: 0.8, source: 'Office Printer' });
        CS.sfx('print');
      },
      fire(g, w) { w.turret = { x: g.player.x, y: g.player.y, life: 6, cool: 0 }; return true; },
      draw(ctx, g, w) { const t = w.turret; if (!t) return; const x = t.x | 0, y = t.y | 0; ctx.fillStyle = '#0b0812'; ctx.fillRect(x - 7, y - 6, 14, 12); ctx.fillStyle = '#9d99b8'; ctx.fillRect(x - 6, y - 5, 12, 10); ctx.fillStyle = '#f4f1ff'; ctx.fillRect(x - 4, y - 9, 8, 5); } },
    drill: { name: 'Industrial Drill', cd: 0.12, desc: 'Short range. Damage ramps while it stays on one target.',
      fire(g, w) {
        const p = g.player, e = C.nearest(g, p.x, p.y, 62 * p.stats.area);
        w.on = e;
        if (!e) return false;
        w.ramp = e === w.last ? Math.min(20, w.ramp + 1) : 0; w.last = e;
        C.hit(g, e, 4 * (1 + w.ramp / 8), 'Industrial Drill', { quiet: true }); CS.sfx('drill'); return true;
      },
      draw(ctx, g, w) { const e = w.on; if (!e || e.dead) return; ctx.strokeStyle = w.ramp > 10 ? '#ff8a2a' : '#d9d6ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(g.player.x, g.player.y); ctx.lineTo(e.x + Math.random() * 4 - 2, e.y + Math.random() * 4 - 2); ctx.stroke(); } },
    pointer: { name: 'Laser Pointer', cd: 1.4, desc: 'Instant beam through every enemy in a line.',
      fire(g) {
        const p = g.player, t = C.nearest(g, p.x, p.y, 260);
        if (!t) return false;
        const d = dist(t, p) || 1, ux = (t.x - p.x) / d, uy = (t.y - p.y) / d;
        for (const e of live(g)) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * ux + dy * uy; if (along > 0 && along < 280 && Math.abs(dx * uy - dy * ux) < e.r + 4 + 3 * p.stats.projectiles) C.hit(g, e, 30, 'Laser Pointer'); }
        g.fx.push({ kind: 'bolt', color: '#ff3b5c', x1: p.x, y1: p.y, x2: p.x + ux * 280, y2: p.y + uy * 280, t: 0, dur: 0.12 }); CS.sfx('laser'); return true;
      } },
    overdue: { name: 'Overdue Invoice', cd: 1.6, desc: 'Drops a bill that explodes on contact. Older bills hit harder.',
      tick(g, w, dt) {
        w.bills = (w.bills || []).filter(b => {
          b.age += dt;
          if (b.age < 0.5 || !live(g).some(e => dist(e, b) < e.r + 12)) return b.age < 15;
          C.explode(g, b.x, b.y, 38 * g.player.stats.area, 20 + 5 * Math.min(10, b.age), 'Overdue Invoice', '#ff3b5c'); return false;
        });
      },
      fire(g, w) { w.bills = w.bills || []; if (w.bills.length >= 6 + 2 * g.player.stats.projectiles) return false; w.bills.push({ x: g.player.x, y: g.player.y, age: 0 }); CS.sfx('stamp'); return true; },
      draw(ctx, g, w) { for (const b of w.bills || []) { const x = b.x | 0, y = b.y | 0; ctx.fillStyle = '#f4f1ff'; ctx.fillRect(x - 4, y - 5, 8, 10); ctx.fillStyle = b.age > 8 ? '#ff3b5c' : '#4a4660'; ctx.fillRect(x - 3, y - 3, 6, 2); } } },
    terminator: { name: 'HR Termination Device', cd: 1, desc: 'Executes non-boss enemies below 30% health.',
      fire(g) {
        const p = g.player, list = live(g).filter(e => dist(e, p) < 170);
        if (!list.length) return false;
        const weak = e => !e.boss && e.hp < (e.maxHp || e.hp) * 0.3;
        const t = list.find(weak) || list[0], end = weak(t);
        g.fx.push({ kind: 'bolt', color: '#ff6ad5', x1: p.x, y1: p.y, x2: t.x, y2: t.y, t: 0, dur: 0.2 });
        C.hit(g, t, end ? 9999 : 16, 'HR Termination Device', { noCrit: end }); CS.sfx('fired'); return true;
      } }
  });
  Object.assign(CS.PRICE, { hammer: [50, 'rare'], printer: [60, 'epic'], drill: [45, 'rare'], pointer: [50, 'rare'], overdue: [45, 'uncommon'], terminator: [65, 'epic'] });


  /* name: [start Hz, end Hz, wave, seconds] */
  const S = { shoot: [520, 260, 'square', 0.06], swing: [300, 90, 'triangle', 0.12], hit: [180, 120, 'square', 0.03], boom: [110, 30, 'sawtooth', 0.25],
    hammer: [80, 35, 'square', 0.3], print: [900, 850, 'square', 0.03], drill: [140, 170, 'sawtooth', 0.08], laser: [1600, 300, 'sine', 0.15], stamp: [220, 70, 'triangle', 0.08], fired: [600, 100, 'sawtooth', 0.3] };
  let ac, muted = false;
  const last = {};
  CS.audio = { play(n) {
    const s = S[n], AC = window.AudioContext || window.webkitAudioContext;
    if (muted || !s || !AC) return;
    ac = ac || new AC(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime; if (t - (last[n] || -1) < 0.05) return; last[n] = t;
    const o = ac.createOscillator(), v = ac.createGain();
    o.type = s[2]; o.frequency.setValueAtTime(s[0], t); o.frequency.exponentialRampToValueAtTime(s[1], t + s[3]);
    v.gain.setValueAtTime(0.04, t); v.gain.exponentialRampToValueAtTime(0.001, t + s[3]);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + s[3]);
  } };
  const btn = document.createElement('button');
  btn.textContent = 'SOUND ON';
  btn.style.cssText = 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:99;font:10px monospace;opacity:.6';
  btn.onclick = () => { muted = !muted; btn.textContent = muted ? 'SOUND OFF' : 'SOUND ON'; btn.blur(); };
  document.body.appendChild(btn);
})(window.CS);
