/* Evolutions, step 2: any slot can evolve, a ceremony, and a new attack pattern for each of the five. */
(function (CS) {
  const C = CS.combat, W = C.WEAPONS, G = CS.Game.prototype, TAU = Math.PI * 2;
  CS.family = id => Object.keys(W).find(k => W[k].evo && W[k].evo.to === id) || id;
  const meets = (p, e, extra) => Object.entries(e.need).every(([k, n]) => (p.upgrades[k] || 0) + (k === extra ? 1 : 0) >= n);
  const ready = (p, w) => { const e = W[w.id].evo; return !!e && (e.item ? (w.lv || 1) >= 4 && (p.items || []).some(i => i.id === e.item) : meets(p, e)); };
  CS.evolves = (p, id) => p.weapons.some(w => { const e = W[w.id].evo; return e && (p.upgrades[id] || 0) < (e.need[id] || 0) && meets(p, e, id); });
  CS.upgradeById('pingpong').available = g => g.player.weapons.some(w => /stapler|citation/.test(w.id));

  function ceremony(g, w) {
    const name = W[w.id].name, key = 'Evolved: ' + name, a = CS.storage.data.achievements;
    if (!a[key]) { a[key] = true; CS.storage.save(); }
    const el = document.createElement('div');
    el.className = 'evocard';
    el.style.cssText = 'position:fixed;left:8%;right:8%;top:30%;z-index:120;pointer-events:none;text-align:center;padding:18px 10px;background:#0b0812ee;border:3px solid #ffd84a;box-shadow:0 0 40px #ffd84a88;color:#f4f1ff;font:14px monospace';
    el.innerHTML = '<div style="color:#ffd84a;letter-spacing:4px">WEAPON EVOLVED</div><b style="font-size:21px;display:block;margin:10px 0">' + name + '</b>' + W[w.id].desc;
    document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
    g.ring(g.player.x, g.player.y, 90, '#ffd84a'); g.ring(g.player.x, g.player.y, 50, '#ffffff'); g.shake(6); CS.sfx('boss_down');
  }
  const refresh = CS.refreshSynergies;
  CS.refreshSynergies = g => {
    const before = g.player.weapons.map(w => w.id);
    refresh(g);
    for (const w of g.player.weapons) if (ready(g.player, w)) w.id = W[w.id].evo.to;
    g.player.weapons.forEach((w, i) => { if (w.id !== before[i]) ceremony(g, w); });
  };
  /* catches a weapon bought after its upgrades were already held */
  const update = G.update;
  G.update = function (dt, input) { update.call(this, dt, input); if (!this.over && this.player.weapons.some(w => ready(this.player, w))) CS.refreshSynergies(this); };

  const live = g => g.enemies.filter(e => !e.dead && !e.ally);
  const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

  /* Nail Gun: stand your ground to spin up; nails pin what they hit. */
  const nail = W.nailgun, nailFire = nail.fire;
  nail.desc = 'Stand still to spin up to double speed. Nails pin enemies in place.';
  nail.tick = (g, w, dt) => {
    const p = g.player, still = w.px !== undefined && Math.hypot(p.x - w.px, p.y - w.py) < 0.3;
    w.px = p.x; w.py = p.y; w.heat = Math.max(0, Math.min(1, (w.heat || 0) + (still ? dt / 2 : -dt)));
    w.t -= dt * w.heat;
  };
  nail.fire = (g, w) => {
    const n = g.projs.length, ok = nailFire(g, w);
    for (const q of g.projs.slice(n)) q.onHit = (game, shot, e) => { e.slowT = 0.7; e.slow = e.boss ? 0.2 : 0.75; };
    return ok;
  };
  nail.draw = (ctx, g, w) => { if (!w.heat) return; ctx.fillStyle = w.heat > 0.95 ? '#ff3b5c' : '#ffd84a'; ctx.fillRect(g.player.x - 8, g.player.y + 11, 16 * w.heat, 2); };

  /* Floor Buffer: you lay wax as you walk, and swept enemies become bowling pins. */
  const buff = W.buffer, buffFire = buff.fire;
  buff.desc = 'Walking lays wax. Swept enemies fly and knock into others.';
  buff.fire = (g, w) => {
    const p = g.player, r = 52 * p.stats.area * p.stats.size, ok = buffFire(g, w);
    if (ok) for (const e of live(g)) if (!e.boss && near(e, p, r)) e.flung = 0.45;
    return ok;
  };
  buff.tick = (g, w, dt) => {
    const p = g.player;
    if (!w.last || !near(p, w.last, 24)) { w.last = { x: p.x, y: p.y }; g.zones.push({ x: p.x, y: p.y, r: 15 * p.stats.area, t: 2.2, tick: 0, dmg: 3, slow: 0.45, color: '#4aa8ff', source: 'Floor Buffer' }); }
    for (const e of live(g)) if (e.flung > 0) {
      e.flung -= dt;
      for (const o of live(g)) if (o !== e && !(o.bowled > g.time) && near(e, o, e.r + o.r + 5)) { o.bowled = g.time + 0.6; C.hit(g, o, 14, 'Floor Buffer', { knock: 180 }); }
    }
  };

  /* Paper Shredder: drops a vortex that drags enemies in. */
  const shred = W.shredder, shredFire = shred.fire;
  shred.desc = 'Every 4s, opens a shredding vortex that drags enemies in.';
  shred.fire = (g, w) => {
    const ok = shredFire(g, w), e = C.nearest(g, g.player.x, g.player.y, 220);
    if (ok && e && !(w.cool > g.time)) { w.cool = g.time + 4; w.v = { x: e.x, y: e.y, t: 1.8, beat: 0 }; g.ring(e.x, e.y, 70, '#e8e0bd'); }
    return ok;
  };
  shred.tick = (g, w, dt) => {
    const v = w.v; if (!v) return;
    v.t -= dt; v.beat -= dt; const bite = v.beat <= 0; if (bite) v.beat = 0.3;
    for (const e of live(g)) if (near(e, v, 80)) {
      if (!e.boss) { const k = Math.min(1, dt * 3); e.x += (v.x - e.x) * k; e.y += (v.y - e.y) * k; }
      if (bite) C.hit(g, e, 7, 'Paper Shredder');
    }
    if (v.t <= 0) w.v = null;
  };
  shred.draw = (ctx, g, w) => {
    const v = w.v; if (!v) return;
    for (let i = 0; i < 18; i++) { const a = g.time * 7 + i * 0.9, r = 8 + (i * 13 + 60 - (g.time * 50) % 60) % 60; ctx.fillStyle = i % 3 ? '#f4f1ff' : '#e8e0bd'; ctx.fillRect(v.x + Math.cos(a) * r - 1, v.y + Math.sin(a) * r - 2, 3, 5); }
    ctx.fillStyle = '#0b0812'; ctx.fillRect(v.x - 6, v.y - 6, 12, 12);
  };

  /* Compliance Cyclone: the outer ring periodically blasts outward and returns. */
  W.cyclone.desc = 'Two rings. Every 5s the outer one blasts outward, clearing shots.';
  W.cyclone.tick = (g, w, dt) => {
    W.binders.tick(g, w, dt);
    const p = g.player; w.pc = ((w.pc || 0) + dt) % 5;
    const out = w.pc > 3.8 ? Math.sin((w.pc - 3.8) / 1.2 * Math.PI) : 0, rad = (74 + 100 * out) * p.stats.area * p.stats.size;
    for (let i = 0; i < 8; i++) {
      if (i >= 5 && !out) break;
      const a = -w.a * 0.7 + i * TAU / (out ? 8 : 5), q = { x: p.x + Math.cos(a) * rad, y: p.y + Math.sin(a) * rad };
      w.pts.push([q.x, q.y]);
      for (const e of live(g)) if (!(e.outerT > g.time) && near(e, q, e.r + 8)) { e.outerT = g.time + 0.45; C.hit(g, e, out ? 22 : 11, 'Compliance Cyclone', { knock: out ? 320 : 150 }); }
      for (const s of g.shots) if (near(s, q, 10)) s.life = 0;
    }
  };

  /* Class Action: cited targets join the suit; every fourth volley the verdict hits them all. */
  const suit = W.classaction, suitFire = suit.fire;
  suit.desc = 'Cited enemies join the suit. Every 4th volley, all are struck at once.';
  suit.fire = (g, w) => {
    const n = g.fx.length, ok = suitFire(g, w);
    if (!ok) return ok;
    w.set = (w.set || []).filter(e => !e.dead);
    for (const f of g.fx.slice(n).filter(f => f.kind === 'bolt')) { const e = live(g).find(o => near(o, { x: f.x2, y: f.y2 }, 3)); if (e && !w.set.includes(e)) w.set.push(e); }
    w.n = (w.n || 0) + 1;
    if (w.n % 4 === 0 && w.set.length) {
      const size = w.set.length;
      g.text(g.player.x, g.player.y - 26, 'VERDICT x' + size, '#ffd84a', 1); g.shake(3);
      for (const e of w.set) { g.ring(e.x, e.y, 18, '#ffd84a'); C.hit(g, e, 10 + 4 * Math.min(size, 8), 'Class Action'); }
      w.set = [];
    }
    return ok;
  };
  suit.draw = (ctx, g, w) => { ctx.fillStyle = '#ffd84a'; for (const e of w.set || []) if (!e.dead) { ctx.fillRect(e.x - 4, e.y - e.r - 8, 8, 2); ctx.fillRect(e.x - 1, e.y - e.r - 11, 2, 7); } };
})(window.CS);
