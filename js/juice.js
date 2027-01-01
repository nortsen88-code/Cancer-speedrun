/* Game feel: per-weapon impacts, deaths, crits, explosions, trails, coin bursts. Visual only, plus a light kick. */
(function (CS) {
  const C = CS.combat, G = CS.Game.prototype, TAU = Math.PI * 2, CAP = 90;
  /* source: [colour, shape, pieces, kick for weapons that had none] */
  const S = CS.juiceStyles = {
    'Industrial Stapler': ['#d9d6ea', 'spark', 4], 'Nail Gun Barrage': ['#ffd84a', 'spark', 5],
    'Regulation Mop': ['#8fd4ff', 'bubble', 5], 'Floor Buffer': ['#4aa8ff', 'bubble', 6],
    'Returning Invoices': ['#f4f1ff', 'scrap', 4], 'Paper Shredder': ['#e8e0bd', 'scrap', 6],
    'Policy Binders': ['#b45cff', 'block', 3], 'Compliance Cyclone': ['#c677ff', 'block', 4],
    'Citation Gun': ['#7dff5a', 'zig', 4], 'Class Action': ['#ffd84a', 'zig', 6],
    'Rivet Sniper': ['#ffffff', 'spark', 7], 'Saw Ring': ['#ff8a2a', 'spark', 3, 50],
    'Coffee Launcher': ['#c9a46a', 'bubble', 6], 'Fax Machine': ['#4aa8ff', 'zig', 4],
    'Pneumatic Hammer': ['#c9a46a', 'block', 6], 'Office Printer': ['#f4f1ff', 'scrap', 3],
    'Industrial Drill': ['#ffb03a', 'spark', 3, 35], 'Laser Pointer': ['#ff3b5c', 'burn', 5, 90],
    'Overdue Invoice': ['#ff3b5c', 'scrap', 6], 'HR Termination Device': ['#ff6ad5', 'scrap', 5, 110]
  };
  const add = (g, f) => { if (g.fx.length < CAP) g.fx.push(Object.assign({ t: 0, rot: Math.random() * TAU }, f)); };
  const onHit = CS.onHit, onKill = CS.onKill;
  CS.onHit = (g, e, crit, source) => {
    if (onHit) onHit(g, e, crit, source);
    const s = S[source];
    if (s && (crit || !(e.fxAt > g.time))) {
      e.fxAt = g.time + 0.12;
      add(g, { kind: 'hit', x: e.x, y: e.y, color: s[0], shape: s[1], n: s[2], dur: 0.2 });
      if (s[3] && !e.boss) { const dx = e.x - g.player.x, dy = e.y - g.player.y, d = Math.hypot(dx, dy) || 1; e.kx += dx / d * s[3] / (e.mass || 1); e.ky += dy / d * s[3] / (e.mass || 1); }
    }
    if (crit) {
      add(g, { kind: 'crit', x: e.x, y: e.y, dur: 0.22 });
      if (!(g.critAt > g.time)) { g.critAt = g.time + 0.3; g.shake(1.5); CS.sfx('crit'); }
    }
  };
  CS.onKill = (g, e, source) => {
    if (onKill) onKill(g, e, source);
    add(g, { kind: 'die', x: e.x, y: e.y, sprite: e.def.sprite, flip: e.flip, sc: e.elite ? 1.3 : 1, color: (S[source] || [e.def.color])[0], dur: 0.3 });
    if (e.elite) { g.shake(4); g.ring(e.x, e.y, 30, '#ffd84a'); }
  };
  const boom = C.explode;
  C.explode = (g, x, y, r, dmg, source, color) => { add(g, { kind: 'flash', x, y, r, color: color || '#ff8a2a', dur: 0.18 }); boom(g, x, y, r, dmg, source, color); };
  const update = G.update;
  G.update = function (dt, input) {
    const before = this.run.coins;
    update.call(this, dt, input);
    if (this.state === 'running' && this.run.coins > before && !(this.coinAt > this.time)) {
      this.coinAt = this.time + 0.1; add(this, { kind: 'coin', x: this.player.x, y: this.player.y, dur: 0.35 });
    }
  };
  const dot = (ctx, x, y, w, h) => ctx.fillRect(x | 0, y | 0, w, h || w);
  const fx = C.drawFx;
  C.drawFx = (ctx, g) => {
    fx(ctx, g);
    for (const f of g.fx) {
      const k = Math.min(1, f.t / f.dur);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = ctx.strokeStyle = f.color || '#ffd84a'; ctx.lineWidth = 2;
      if (f.kind === 'hit') for (let i = 0; i < f.n; i++) {
        const a = f.rot + i * TAU / f.n, d = 3 + 11 * k, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d;
        if (f.shape === 'spark') { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 5 * (1 - k), y + Math.sin(a) * 5 * (1 - k)); ctx.stroke(); }
        else if (f.shape === 'bubble') { ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y - 6 * k, 2.5, 0, TAU); ctx.stroke(); }
        else if (f.shape === 'scrap') dot(ctx, x, y + 9 * k * k, i % 2 ? 4 : 2, i % 2 ? 2 : 4);
        else if (f.shape === 'zig') { ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo((f.x + x) / 2 + 3, (f.y + y) / 2 - 3); ctx.lineTo(x, y); ctx.stroke(); }
        else if (f.shape === 'burn') dot(ctx, x, y - 14 * k, 2);
        else dot(ctx, x - 2, y - 2, 4);
      } else if (f.kind === 'crit') {
        const l = 6 + 9 * k; ctx.fillStyle = '#ffd84a';
        dot(ctx, f.x - l, f.y - 1, l * 2 | 0, 2); dot(ctx, f.x - 1, f.y - l, 2, l * 2 | 0);
      } else if (f.kind === 'flash') {
        ctx.globalAlpha = 0.45 * (1 - k); ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.5 + 0.5 * k), 0, TAU); ctx.fill();
      } else if (f.kind === 'die') {
        ctx.translate(f.x, f.y + 6 * k); ctx.scale(1 + 0.8 * k, 1 - 0.8 * k);
        CS.sprites.draw(ctx, f.sprite, 0, 0, { frame: 0, flip: f.flip, scale: f.sc, flash: k < 0.3 ? '#ffffff' : null });
        for (let i = 0; i < 5; i++) dot(ctx, Math.cos(f.rot + i * 1.26) * 18 * k, Math.sin(f.rot + i * 1.26) * 18 * k, 2);
      } else if (f.kind === 'coin') {
        ctx.fillStyle = '#ffd84a';
        for (let i = -1; i <= 1; i++) dot(ctx, f.x + i * 7 * (0.5 + k), f.y - 10 - 14 * k + Math.abs(i) * 4, 3);
      }
      ctx.restore();
    }
  };
  const proj = C.drawProjectiles;
  C.drawProjectiles = (ctx, g) => {
    ctx.save(); ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
    for (const q of g.projs) { const s = S[q.source]; if (!s) continue; ctx.strokeStyle = s[0]; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 0.05, q.y - q.vy * 0.05); ctx.stroke(); }
    ctx.restore(); proj(ctx, g);
  };
})(window.CS);
