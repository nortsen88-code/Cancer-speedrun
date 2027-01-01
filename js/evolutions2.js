/* Evolutions, batch 2: weapon at level 4 plus its matching item. Each keeps the base attack and adds a new one. */
(function (CS) {
  const C = CS.combat, W = C.WEAPONS;
  const live = g => g.enemies.filter(e => !e.dead && !e.ally);
  const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
  const evo = (from, to, item, def) => {
    /* the "_max" entry is never owned, so the upgrade-recipe code leaves these alone */
    W[from].evo = { to, item, need: { _max: 1 } };
    W[to] = Object.assign({}, W[from], { evo: undefined }, def);
  };
  const rivet = W.rivet, saw = W.sawring, cup = W.launcher, fax = W.fax, ham = W.hammer;

  evo('rivet', 'railriveter', 'keycard', { name: 'Rail Riveter', desc: 'Each shot leaves a seam that bursts along its whole length.',
    fire(g, w) {
      const n = g.projs.length, ok = rivet.fire(g, w);
      if (ok) w.seams = (w.seams || []).concat(g.projs.slice(n).map(q => ({ x: q.x, y: q.y, a: Math.atan2(q.vy, q.vx), t: 0.4 })));
      return ok;
    },
    tick(g, w, dt) {
      for (const s of w.seams || []) {
        s.t -= dt; if (s.t > 0 || s.done) continue;
        s.done = true; g.shake(1.5);
        for (const e of live(g)) { const dx = e.x - s.x, dy = e.y - s.y, along = dx * Math.cos(s.a) + dy * Math.sin(s.a);
          if (along > 0 && along < 300 && Math.abs(dy * Math.cos(s.a) - dx * Math.sin(s.a)) < e.r + 10) C.hit(g, e, 22, 'Rivet Sniper'); }
      }
      w.seams = (w.seams || []).filter(s => s.t > -0.15);
    },
    draw(ctx, g, w) {
      for (const s of w.seams || []) { ctx.strokeStyle = s.done ? '#ffffff' : 'rgba(255,138,42,.6)'; ctx.lineWidth = s.done ? 7 : 2;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(s.a) * 300, s.y + Math.sin(s.a) * 300); ctx.stroke(); }
    } });

  evo('sawring', 'tablesaw', 'lunchbox', { name: 'Runaway Table Saw', desc: 'Keeps the ring and throws blades that ricochet off the walls.',
    tick(g, w, dt) {
      const p = g.player;
      w.blades = (w.blades || []).filter(b => (b.life -= dt) > 0);
      w.next = (w.next || 0) - dt;
      const t = w.next <= 0 && C.nearest(g, p.x, p.y, 260);
      if (t) { const a = Math.atan2(t.y - p.y, t.x - p.x); w.next = 2.2; w.blades.push({ x: p.x, y: p.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, life: 4 }); }
      for (const b of w.blades) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 12 || b.x > g.W - 12) { b.vx *= -1; b.x = Math.max(12, Math.min(g.W - 12, b.x)); }
        if (b.y < 12 || b.y > g.H - 12) { b.vy *= -1; b.y = Math.max(12, Math.min(g.H - 12, b.y)); }
        for (const e of live(g)) if (!(e.sawT > g.time) && near(e, b, e.r + 12)) { e.sawT = g.time + 0.35; C.hit(g, e, 14, 'Saw Ring'); }
      }
    },
    draw(ctx, g, w) {
      saw.draw(ctx, g, w);
      for (const b of w.blades || []) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(g.time * 18); ctx.fillStyle = '#d9d6ea';
        for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-10, -3, 20, 6); } ctx.fillStyle = '#ff8a2a'; ctx.fillRect(-3, -3, 6, 6); ctx.restore(); }
    } });

  evo('launcher', 'mortar', 'coffee', { name: 'Triple Espresso Mortar', desc: 'Bursts leave coffee pools. Stand in one to fire much faster.',
    tick(g, w, dt) {
      const before = (w.cups || []).slice(), p = g.player;
      cup.tick(g, w, dt);
      w.pools = (w.pools || []).filter(q => (q.t -= dt) > 0);
      for (const c of before) if (!w.cups.includes(c)) {
        const q = { x: c.x, y: c.y, r: 32 * p.stats.area, t: 3.5 };
        w.pools.push(q); g.zones.push({ x: q.x, y: q.y, r: q.r, t: 3.5, tick: 0, dmg: 4, slow: 0.25, color: '#c9a46a', source: 'Coffee Launcher' });
      }
      w.buzz = w.pools.some(q => near(p, q, q.r));
      if (w.buzz) w.t -= dt;
    },
    draw(ctx, g, w) { if (!w.buzz) return; ctx.fillStyle = '#c9a46a'; for (let i = 0; i < 3; i++) ctx.fillRect(g.player.x - 7 + i * 6, g.player.y - 14 - (g.time * 20 + i * 4) % 9, 2, 4); } });

  evo('fax', 'server', 'idcard', { name: 'Reply-All Server', desc: 'Everyone faxed forwards it to a neighbour a moment later.',
    fire(g, w) {
      const n = g.fx.length, ok = fax.fire(g, w);
      for (const f of g.fx.slice(n).filter(f => f.kind === 'bolt')) { const e = live(g).find(o => near(o, { x: f.x2, y: f.y2 }, 3)); if (e) (w.q = w.q || []).push({ e, t: 0.55 }); }
      return ok;
    },
    tick(g, w, dt) {
      for (const r of w.q || []) {
        if ((r.t -= dt) > 0) continue;
        const o = C.nearest(g, r.e.x, r.e.y, 110, new Set([r.e]));
        if (o) { g.fx.push({ kind: 'bolt', color: '#ffd84a', x1: r.e.x, y1: r.e.y, x2: o.x, y2: o.y, t: 0, dur: 0.2 }); C.hit(g, o, 12, 'Fax Machine'); w.forwarded = (w.forwarded || 0) + 1; }
      }
      w.q = (w.q || []).filter(r => r.t > 0);
    } });

  evo('hammer', 'piston', 'badge', { name: 'Seismic Piston', desc: 'Each slam sends three quakes marching at the nearest enemy.',
    fire(g, w) {
      const p = g.player, t = C.nearest(g, p.x, p.y, 300), ok = ham.fire(g, w);
      if (ok && t) { const a = Math.atan2(t.y - p.y, t.x - p.x); w.quakes = [1, 2, 3].map(i => ({ x: p.x + Math.cos(a) * 48 * i, y: p.y + Math.sin(a) * 48 * i, t: 0.18 * i })); }
      return ok;
    },
    tick(g, w, dt) {
      ham.tick(g, w, dt);
      for (const q of w.quakes || []) if ((q.t -= dt) <= 0) { C.explode(g, q.x, q.y, 32 * g.player.stats.area, 18, 'Pneumatic Hammer', '#c9a46a'); g.shake(2); }
      w.quakes = (w.quakes || []).filter(q => q.t > 0);
    } });
  const printer = W.printer, drill = W.drill, laser = W.pointer, bill = W.overdue, term = W.terminator;

  const jam = (g, w, t) => {
    w.used = true; C.explode(g, t.x, t.y, 48 * g.player.stats.area, 30, 'Office Printer', '#f4f1ff');
    for (let i = 0; i < 10; i++) C.addProj(g, { kind: 'staple', color: '#f4f1ff', len: 4, x: t.x, y: t.y, vx: Math.cos(i * 0.628) * 220, vy: Math.sin(i * 0.628) * 220, r: 4, dmg: 9, pierce: 1, bounce: 0, life: 0.6, source: 'Office Printer' });
  };

  evo('printer', 'copier', 'brokenprinter', { name: 'Rogue Photocopier', desc: 'The turret chases enemies and jams into a paper explosion.',
    tick(g, w, dt) {
      const t = w.turret, e = t && C.nearest(g, t.x, t.y, 260);
      if (e && !near(t, e, 50)) { const a = Math.atan2(e.y - t.y, e.x - t.x); t.x += Math.cos(a) * 45 * dt; t.y += Math.sin(a) * 45 * dt; }
      printer.tick(g, w, dt);
      if (t && !w.turret) jam(g, w, t);
    },
    /* at level 4 a new turret arrives before the old one expires, so replacing it jams it too */
    fire(g, w) { if (w.turret) jam(g, w, w.turret); return printer.fire(g, w); } });

  evo('drill', 'borer', 'watch', { name: 'Core Borer', desc: 'Keeps its speed between targets and bores through whoever is behind.',
    fire(g, w) {
      const kept = w.ramp || 0, ok = drill.fire(g, w);
      if (!ok) return ok;
      w.ramp = Math.max(w.ramp, kept);
      const p = g.player, a = Math.atan2(w.on.y - p.y, w.on.x - p.x);
      if (w.ramp >= 8) for (const e of live(g)) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * Math.cos(a) + dy * Math.sin(a);
        if (e !== w.on && along > 0 && along < 150 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < e.r + 8) { w.used = true; C.hit(g, e, 3 * (1 + w.ramp / 8), 'Industrial Drill', { quiet: true }); } }
      w.a2 = a; return ok;
    },
    draw(ctx, g, w) {
      drill.draw(ctx, g, w);
      const p = g.player; if (!w.on || w.on.dead || w.ramp < 8) return;
      ctx.strokeStyle = 'rgba(255,138,42,.5)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(w.a2) * 150, p.y + Math.sin(w.a2) * 150); ctx.stroke();
    } });

  evo('pointer', 'auditbeam', 'redpen', { name: 'Audit Beam', desc: 'After each shot the laser sweeps a full circle.',
    fire(g, w) {
      const t = C.nearest(g, g.player.x, g.player.y, 260), ok = laser.fire(g, w);
      if (ok && t) w.sweep = { a: Math.atan2(t.y - g.player.y, t.x - g.player.x), turned: 0, hit: new Set() };
      return ok;
    },
    tick(g, w, dt) {
      const s = w.sweep, p = g.player; if (!s) return;
      s.a += dt * 7; s.turned += dt * 7;
      for (const e of live(g)) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * Math.cos(s.a) + dy * Math.sin(s.a);
        if (!s.hit.has(e) && along > 0 && along < 200 && Math.abs(dy * Math.cos(s.a) - dx * Math.sin(s.a)) < e.r + 8) { s.hit.add(e); w.used = true; C.hit(g, e, 18, 'Laser Pointer'); } }
      if (s.turned > Math.PI * 2) w.sweep = null;
    },
    draw(ctx, g, w) { const s = w.sweep, p = g.player; if (!s) return; ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(s.a) * 200, p.y + Math.sin(s.a) * 200); ctx.stroke(); } });

  evo('overdue', 'finalnotice', 'case', { name: 'Final Notice', desc: 'Bills crawl after debtors and split into two when they burst.',
    tick(g, w, dt) {
      for (const b of w.bills || []) { const e = b.age > 0.5 && C.nearest(g, b.x, b.y, 150); if (e) { const a = Math.atan2(e.y - b.y, e.x - b.x); b.x += Math.cos(a) * 40 * dt; b.y += Math.sin(a) * 40 * dt; } }
      const before = (w.bills || []).slice();
      bill.tick(g, w, dt);
      for (const b of before) if (!w.bills.includes(b) && !b.child && b.age < 15) { w.used = true; for (const d of [-34, 34]) w.bills.push({ x: b.x + d, y: b.y, age: 0, child: true }); }
    } });

  evo('terminator', 'layoffs', 'insurance', { name: 'Mass Layoffs', desc: 'Every 4th termination sends a sweep that executes the weak.',
    fire(g, w) {
      const ok = term.fire(g, w);
      if (ok && (w.n = (w.n || 0) + 1) % 4 === 0) { w.sweep = { x: g.player.x, y: g.player.y - 190, end: g.player.y + 190, hit: new Set() }; g.text(g.player.x, g.player.y - 26, 'MASS LAYOFFS', '#ff6ad5', 1); }
      return ok;
    },
    tick(g, w, dt) {
      const s = w.sweep; if (!s) return;
      const from = s.y; s.y += 420 * dt;
      for (const e of live(g)) if (!s.hit.has(e) && e.y >= from - 8 && e.y <= s.y + 8 && Math.abs(e.x - s.x) < 200) {
        s.hit.add(e); w.used = true;
        const weak = !e.boss && e.hp < (e.maxHp || e.hp) * 0.5;
        C.hit(g, e, weak ? 9999 : 20, 'HR Termination Device', { noCrit: weak });
      }
      if (s.y > s.end) w.sweep = null;
    },
    draw(ctx, g, w) { const s = w.sweep; if (!s) return; ctx.fillStyle = 'rgba(255,106,213,.25)'; ctx.fillRect(s.x - 200, s.y - 12, 400, 12); ctx.fillStyle = '#ff6ad5'; ctx.fillRect(s.x - 200, s.y, 400, 3); } });
})(window.CS);
