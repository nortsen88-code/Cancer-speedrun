/* Enemy personality: flee, rage, zigzag, plus a thief, a recruiter and a protector. Loads after worlds.js. */
(function (CS) {
  const T = CS.enemies.TYPES, S = CS.sprites.defs, G = CS.Game.prototype;
  const art = (n, rows) => { S[n] = [rows.split(' '), null]; };
  art('p_thief', '..kkkk.. .kkkkkk. .kskksk. ..ssss.. .GGGGGGy .GGGGGyy ..GGGG.. ..k..k..');
  art('p_recruiter', '..hhhh.. ..ssss.. ..kssk.. ..ssss.o .nnnnnoo .nnnnnoo ..nnnn.o ..k..k..');
  art('p_steward', '..yyyy.. .yyyyyy. ..ksks.. bbssss.. bbbrrrr. bbbrrrr. bb.rrr.. ...k.k..');
  const add = (id, name, o) => { T[id] = Object.assign({ name, sprite: 'p_' + id, r: 6, mass: 1, unlock: 0, weight: 0 }, o); };
  add('thief', 'Expense Thief', { hp: 45, speed: 72, dmg: 3, money: 2, ai: 'steal', color: '#ffd84a' });
  add('recruiter', 'Aggressive Recruiter', { hp: 80, speed: 30, dmg: 8, money: 5, ai: 'recruit', color: '#7dff5a' });
  add('steward', 'Union Steward', { hp: 110, speed: 34, dmg: 10, money: 5, mass: 3, r: 7, ai: 'protect', color: '#4aa8ff' });
  T.intern.ai = 'panic'; T.customer.ai = 'rage'; T.mini.ai = 'zigzag';
  for (const w of CS.worlds) w.roster.push(['thief', 4, 4], ['steward', 6, 3], ['recruiter', 8, 3]);

  Object.assign(CS.AI, {
    panic(g, e, dt, c) { if (e.fear > 0) { e.fear -= dt; c.move(e, -c.dx, -c.dy, c.sp * 1.4, dt); } else c.move(e, c.dx, c.dy, c.sp, dt); },
    rage(g, e, dt, c) {
      const mad = e.hp < e.maxHp * 0.5;
      if (mad && !e.raged) { e.raged = true; g.text(e.x, e.y - 16, 'MANAGER!', '#ff3b5c', 0.9); }
      c.move(e, c.dx, c.dy, c.sp * (mad ? 1.8 : 1), dt);
    },
    zigzag(g, e, dt, c) { const k = Math.sin(e.anim * 2) * 1.3; c.move(e, c.dx - c.dy * k, c.dy + c.dx * k, c.sp, dt); },
    steal(g, e, dt, c) {
      if (e.state === 1) { c.move(e, -c.dx, -c.dy, c.sp * 1.15, dt); if (e.t <= 0) { e.dead = true; g.text(e.x, e.y - 12, 'ESCAPED', '#ff3b5c', 1); } return; }
      c.move(e, c.dx, c.dy, c.sp, dt);
      const n = Math.min(8, Math.floor(g.run.coins - (g.spent || 0)));
      if (n > 0 && c.d < e.r + g.player.r + 4) { g.run.coins -= n; e.loot = n; e.state = 1; e.t = 6; g.text(g.player.x, g.player.y - 24, '-$' + n + ' STOLEN', '#ffd84a', 1.2); CS.sfx('coin'); }
    },
    recruit(g, e, dt, c) {
      if (c.d > 170) c.move(e, c.dx, c.dy, c.sp, dt); else if (c.d < 130) c.move(e, -c.dx, -c.dy, c.sp, dt);
      if (e.t > 0) return;
      e.t = 7;
      if (g.enemies.length >= 60) return;
      for (const side of [-14, 14]) { const n = CS.enemies.make(g, 'intern', e.x + side, e.y + 6); n.def = Object.assign({}, n.def, { money: 0 }); }
      g.ring(e.x, e.y, 24, '#7dff5a'); g.text(e.x, e.y - 16, 'NOW HIRING', '#7dff5a', 0.9);
    },
    protect(g, e, dt, c) {
      if (c.d > 90) c.move(e, c.dx, c.dy, c.sp, dt);
      for (const o of g.near(e.x, e.y, 55)) if (o !== e && !o.boss && !o.ally && o.type !== 'steward' && Math.hypot(o.x - e.x, o.y - e.y) < 55) o.cover = 0.15;
    }
  });

  const HELLO = { thief: 'Steals Hush Money and runs. Kill it to get the money back.', recruiter: 'Keeps its distance and hires more interns.', steward: 'Coworkers inside its circle take half damage. Kill it first.' };
  const make = CS.enemies.make;
  CS.enemies.make = function (g, type, x, y) {
    if (HELLO[type] && g.enemies.filter(e => e.type === type && !e.dead).length >= 2) type = 'intern';
    if (HELLO[type] && g.state === 'running' && !(g.met = g.met || {})[type]) { g.met[type] = true; g.banner(T[type].name.toUpperCase(), HELLO[type]); }
    return make.call(this, g, type, x, y);
  };
  const onKill = CS.onKill;
  CS.onKill = (g, e, source) => {
    if (onKill) onKill(g, e, source);
    if (e.loot) { g.run.coins += e.loot; g.text(e.x, e.y - 20, '+$' + e.loot + ' RECOVERED', '#7dff5a', 1.2); e.loot = 0; }
    for (const o of g.enemies) if (o.type === 'intern' && !o.dead && !o.ally && !(o.calm > g.time) && Math.hypot(o.x - e.x, o.y - e.y) < 50 && g.rng() < 0.35) { o.fear = 1; o.calm = g.time + 5; }
  };
  const update = G.update;
  G.update = function (dt, input) {
    for (const e of this.enemies) {
      e.cover = (e.cover || 0) - dt;
      if (e.cover > 0 && !e.armor) { e.armor = 0.5; e.covered = true; }
      else if (e.cover <= 0 && e.covered) { e.armor = 0; e.covered = false; }
    }
    update.call(this, dt, input);
  };
  const draw = CS.enemies.draw;
  CS.enemies.draw = (ctx, g, e) => {
    if (e.type === 'steward') { ctx.strokeStyle = 'rgba(74,168,255,.45)'; ctx.fillStyle = 'rgba(74,168,255,.07)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, e.y, 55, 0, 7); ctx.fill(); ctx.stroke(); }
    draw(ctx, g, e);
    if (e.covered) { ctx.fillStyle = '#4aa8ff'; ctx.fillRect((e.x - 3) | 0, (e.y - 12) | 0, 6, 2); }
    if (e.loot) CS.pixelText(ctx, '$', e.x, e.y - 14, '#ffd84a');
    if (e.fear > 0) CS.pixelText(ctx, '!', e.x, e.y - 14, '#f4f1ff');
    if (e.type === 'recruiter' && e.t < 1) CS.pixelText(ctx, '+', e.x, e.y - 15, '#7dff5a');
  };
})(window.CS);
