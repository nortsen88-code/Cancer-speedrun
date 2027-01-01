/* Arsenal expansion: extra weapons, items, pixel art, synergies. Loads after waves.js. */
(function (CS) {
  const C = CS.combat, TAU = Math.PI * 2;
  const has = (g, id) => (g.player.items || []).some(i => i.id === id);
  const snd = n => CS.sfx(n);
  Object.assign(C.WEAPONS, {
    rivet: { name: 'Rivet Sniper', cd: 0.9, desc: 'Long-range nail at the toughest enemy. Rusty Keycard: +3 pierce.',
      fire(g) {
        const p = g.player, s = p.stats;
        let t = null;
        for (const e of g.enemies) if (!e.dead && !e.ally && Math.hypot(e.x - p.x, e.y - p.y) < 300 && (!t || e.hp > t.hp)) t = e;
        if (!t) return false;
        const a = Math.atan2(t.y - p.y, t.x - p.x), n = 1 + s.projectiles;
        for (let i = 0; i < n; i++) {
          const an = a + (i - (n - 1) / 2) * 0.07;
          C.addProj(g, { kind: 'staple', color: '#d9d6ea', len: 14, x: p.x, y: p.y, vx: Math.cos(an) * 520, vy: Math.sin(an) * 520,
            r: 2, dmg: 34, pierce: s.pierce + (has(g, 'keycard') ? 3 : 0), bounce: 0, life: 0.7, source: 'Rivet Sniper' });
        }
        snd('shoot'); return true;
      } },
    sawring: { name: 'Saw Ring', cd: 0.25, desc: 'Constantly shreds anything touching its ring. Suspicious Lunchbox: cutting heals.',
      fire(g) {
        const p = g.player, s = p.stats, R = 34 * s.area * s.size;
        let n = 0;
        for (const e of g.enemies.slice()) if (!e.dead && !e.ally && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r) { C.hit(g, e, 7 + 2 * s.projectiles, 'Saw Ring', { quiet: true }); n++; }
        if (n && has(g, 'lunchbox')) p.heal(0.5);
        return n > 0;
      },
      draw(ctx, g) {
        const p = g.player, R = 34 * p.stats.area * p.stats.size, a = performance.now() / 120;
        ctx.fillStyle = '#d9d6ea';
        for (let i = 0; i < 12; i++) ctx.fillRect((p.x + Math.cos(a + i * TAU / 12) * R - 1) | 0, (p.y + Math.sin(a + i * TAU / 12) * R - 1) | 0, 3, 3);
      } },
    launcher: { name: 'Coffee Launcher', cd: 1.5, desc: 'Lobs cups that burst on landing. Cold Coffee: 40% wider burst.',
      tick(g, w, dt) {
        w.cups = (w.cups || []).filter(c => {
          if ((c.t += dt) < 0.55) return true;
          C.explode(g, c.x, c.y, 34 * g.player.stats.area * (has(g, 'coffee') ? 1.4 : 1), 26, 'Coffee Launcher', '#c9a46a');
          return false;
        });
      },
      fire(g, own) {
        const p = g.player, e = C.nearest(g, p.x, p.y, 220);
        const w = own || p.weapons.find(x => x.id === 'launcher');
        if (!e) return false;
        for (let i = 0; i <= p.stats.projectiles; i++) (w.cups = w.cups || []).push({ sx: p.x, sy: p.y, x: e.x + i * 28, y: e.y, t: 0 });
        snd('swing'); return true;
      },
      draw(ctx, g, w) {
        for (const c of w.cups || []) {
          const k = c.t / 0.55, x = (c.sx + (c.x - c.sx) * k) | 0, y = (c.sy + (c.y - c.sy) * k - Math.sin(k * Math.PI) * 40) | 0;
          ctx.fillStyle = '#f4f1ff'; ctx.fillRect(x - 3, y - 3, 6, 7); ctx.fillStyle = '#5a3420'; ctx.fillRect(x - 3, y - 3, 6, 2);
        }
      } },
    fax: { name: 'Fax Machine', cd: 1.1, desc: 'A signal that jumps between enemies. Corporate ID: 2 extra jumps.',
      fire(g) {
        const p = g.player, seen = new Set();
        let x = p.x, y = p.y, e = C.nearest(g, x, y, 180);
        if (!e) return false;
        for (let i = 0; e && i < 3 + p.stats.pierce + (has(g, 'idcard') ? 2 : 0); i++) {
          g.fx.push({ kind: 'bolt', color: '#4aa8ff', x1: x, y1: y, x2: e.x, y2: e.y, t: 0, dur: 0.15 });
          seen.add(e); x = e.x; y = e.y; C.hit(g, e, 15, 'Fax Machine'); e = C.nearest(g, x, y, 90, seen);
        }
        snd('shoot'); return true;
      } }
  });
  Object.assign(CS.PRICE, { rivet: [45, 'rare'], sawring: [40, 'rare'], launcher: [50, 'rare'], fax: [55, 'epic'] });
  const I = (id, name, price, rarity, desc, apply) => CS.ITEMS.push({ id, name, price, rarity, desc: desc + ' Stacks.', apply });
  I('mask', 'Compliance Mask', 32, 'rare', '+1 recharging shield.', s => { s.shield += 1; });
  I('keycard', 'Rusty Keycard', 24, 'uncommon', '+1 pierce, -8% attack speed.', s => { s.pierce += 1; s.atkSpeed *= 0.92; });
  I('lunchbox', 'Suspicious Lunchbox', 26, 'uncommon', '5% heal on kill, -5% damage.', s => { s.healKill += 0.05; s.damage *= 0.95; });
  I('watch', 'Broken Watch', 22, 'common', 'Dash recharges 15% faster.', s => { s.dashCd *= 0.85; });

})(window.CS);
