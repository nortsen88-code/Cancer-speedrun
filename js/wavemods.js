/* Wave modifiers: a whole wave with different rules. Announced in the shop; replaces that wave's event. */
(function (CS) {
  const G = CS.Game.prototype, E = CS.events, T = CS.enemies.TYPES, TAU = Math.PI * 2, BANDS = [150, 400, 650];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  CS.sprites.defs.p_rogue = ['..wwww.. ..wkkw.. nnnnnnnn nkkkkkkn nnnnnrrn nwwwwwwn .nwwwwn. ..n..n..'.replace(/n/g, 'd').split(' '), null];
  T.rogueprinter = { name: 'Rogue Printer', sprite: 'p_rogue', hp: 130, speed: 0, dmg: 8, money: 6, r: 10, mass: 40, unlock: 0, weight: 0, ai: 'rogue', color: '#f4f1ff', scale: 1.8 };
  CS.AI.rogue = (g, e, dt, c) => {
    if (e.t > 0) return;
    e.t = 2.6; e.state = (e.state + 1) % 2;
    for (let i = 0; i < 8; i++) c.shoot(g, e.x, e.y, (i + e.state / 2) * TAU / 8, 70, { kind: 'paper', dmg: e.dmg, from: 'A 400-page print job' });
  };
  const frozen = (g, e, t) => { e.slowT = t; e.slow = 1; e.ice = g.time + t; };

  const MODS = {
    printers: { name: 'Printer Apocalypse', rule: 'Three rogue printers flood the floor. Destroy all for $20.',
      start(g, m) {
        const p = g.player;
        m.list = [0, 1, 2].map(i => { const e = CS.enemies.make(g, 'rogueprinter', clamp(p.x + Math.cos(i * TAU / 3 - 1.57) * 170, 40, g.W - 40), clamp(p.y + Math.sin(i * TAU / 3 - 1.57) * 170, 40, g.H - 40)); if (!g.enemies.includes(e)) g.enemies.push(e); return e; });
      },
      tick(g, m) {
        if (m.paid || !m.list.every(e => e.dead)) return;
        m.paid = true; g.run.coins += 20; g.banner('PRINTERS SILENCED', '+$20 recovered toner.'); CS.sfx('event_win');
      } },
    firedrill: { name: 'Fire Drill', rule: 'Walls of fire sweep the floor. Dash through them. They burn staff too.',
      start(g, m) { m.next = 2; m.walls = []; },
      tick(g, m, dt) {
        const p = g.player;
        if ((m.next -= dt) <= 0) { m.next = 5; const up = m.count = (m.count || 0) + 1; const axis = up % 2 ? 'x' : 'y'; m.walls.push({ axis, at: Math.max(0, p[axis] - 220), end: p[axis] + 220, warn: 1.2, hit: new Set() }); CS.sfx('boss_warn'); }
        for (const w of m.walls) {
          if (w.warn > 0) { w.warn -= dt; continue; }
          w.at += 120 * dt;
          if (!w.passed && Math.abs(p[w.axis] - w.at) < 7 + p.r) { if (p.dashT > 0) w.passed = true; else if (p.takeDamage(11 * g.dmgScale(), 'The fire drill')) w.passed = true; }
          for (const e of g.enemies) if (!e.dead && !e.boss && !w.hit.has(e) && Math.abs(e[w.axis] - w.at) < 7 + e.r) { w.hit.add(e); CS.combat.hit(g, e, 35, 'Fire Drill'); }
        }
        m.walls = m.walls.filter(w => w.at < w.end);
      },
      over(ctx, g, m) {
        for (const w of m.walls) {
          const x = w.axis === 'x';
          ctx.fillStyle = w.warn > 0 ? 'rgba(255,59,92,' + (0.2 + 0.2 * Math.sin(g.time * 16)) + ')' : 'rgba(255,138,42,.75)';
          ctx.fillRect(x ? w.at - 7 : 0, x ? 0 : w.at - 7, x ? 14 : g.W, x ? g.H : 14);
          if (w.warn <= 0) { ctx.fillStyle = '#ffd84a'; for (let i = 0; i < (x ? g.H : g.W); i += 16) { const j = Math.sin(g.time * 14 + i) * 5; ctx.fillRect(x ? w.at + j : i, x ? i : w.at + j, 4, 7); } }
        }
      } },
    conveyor: { name: 'Conveyor Day', rule: 'The floor belts are on. They carry you, staff and money. They reverse.',
      tick(g, m, dt) {
        const dir = Math.floor((m.t = (m.t || 0) + dt) / 8) % 2 ? -1 : 1;
        m.dir = dir;
        const ride = o => { const i = BANDS.findIndex(y => o.y >= y && o.y <= y + 100); if (i >= 0) o.x = clamp(o.x + dir * (i % 2 ? -60 : 60) * dt, 8, g.W - 8); };
        ride(g.player); g.enemies.forEach(e => e.boss || ride(e)); g.pickups.forEach(ride);
      },
      under(ctx, g, m) {
        BANDS.forEach((y, i) => { const d = (m.dir || 1) * (i % 2 ? -1 : 1), off = ((g.time * 60 * d) % 40 + 40) % 40;
          ctx.fillStyle = 'rgba(90,86,120,.35)'; ctx.fillRect(0, y, g.W, 100); ctx.fillStyle = 'rgba(255,216,74,.45)'; ctx.fillRect(0, y, g.W, 2); ctx.fillRect(0, y + 98, g.W, 2);
          for (let x = off - 40; x < g.W; x += 40) for (let k = 0; k < 5; k++) ctx.fillRect(x - d * Math.abs(k - 2) * 5, y + 30 + k * 10, 6, 5); });
      } },
    freeze: { name: 'Hiring Freeze', rule: 'No steady arrivals. Whole teams appear frozen, then thaw together.', fx: { spawn: 0 },
      start(g, m) { m.next = 1; },
      tick(g, m, dt) {
        if ((m.next -= dt) > 0) return;
        m.next = 6;
        const p = g.player, a = g.rng() * TAU, x = clamp(p.x + Math.cos(a) * 180, 60, g.W - 60), y = clamp(p.y + Math.sin(a) * 180, 60, g.H - 60);
        const n = Math.min(Math.round((1 + g.wave * 0.45) * 6), Math.min(120, 20 + g.wave * 6) - g.enemies.length);
        if (n <= 0) return;
        for (let i = 0; i < n; i++) frozen(g, g.spawn(g.pickType()), 2.6);
        g.enemies.slice(-n).forEach((e, i) => { e.x = x + Math.cos(i * 2.4) * 9 * Math.sqrt(i); e.y = y + Math.sin(i * 2.4) * 9 * Math.sqrt(i); });
        g.ring(x, y, 60, '#8fd4ff');
      } }
  };

  const api = CS.waveMods = { defs: MODS, force: null,
    /* from wave 3; never on elite or final waves, never twice running */
    pick(g, wave) {
      if (api.force) return api.force;
      if (wave < 3 || wave >= 20 || [7, 10, 14, 15].includes(wave) || g.lastModWave === wave - 1 || g.rng() >= 0.4) return null;
      const ids = Object.keys(MODS).filter(id => id !== g.lastMod);
      return ids[g.rng() * ids.length | 0];
    } };

  function notice(g) {
    const shop = document.getElementById('shop'), d = g.plan && MODS[g.plan.id];
    const old = shop && shop.querySelector('.nextshift');
    if (old && +old.dataset.wave !== g.plan.wave) old.remove();
    if (!shop || !d || shop.querySelector('.nextshift') || !shop.firstChild) return;
    shop.insertAdjacentHTML('afterbegin', '<p class="nextshift" data-wave="' + g.plan.wave + '" style="margin:6px 8px;padding:8px;border:2px solid #ffd84a;color:#f4f1ff;background:#0b0812;text-align:center"><b style="color:#ffd84a">NEXT SHIFT: ' + d.name.toUpperCase() + '</b><br>' + d.rule + '</p>');
  }
  const update = G.update;
  G.update = function (dt, input) {
    const next = (this.wave || 0) + 1;
    if (this.state === 'shop' && (!this.plan || this.plan.wave !== next)) this.plan = { wave: next, id: api.pick(this, next) };
    if (this.state === 'running' && this.wave && this.modWave !== this.wave) {
      this.modWave = this.wave; this.wm = null;
      const id = this.plan && this.plan.wave === this.wave && this.plan.id, d = MODS[id];
      if (d) {
        this.wm = { id, def: d }; this.lastMod = id; this.lastModWave = this.wave;
        if (this.ev) { this.ev.seen = this.wave; this.ev.next = 999; E.addMod(this, 'wavemod', { label: d.name, fx: d.fx || {}, own: true }); }
        (this.run.shifts = this.run.shifts || []).push(d.name);
        if (d.start) d.start(this, this.wm);
        this.banner(d.name.toUpperCase(), d.rule); CS.sfx('event');
      }
    }
    update.call(this, dt, input);
    if (this.state === 'shop') { this.wm = null; notice(this); }
    else if (this.state === 'running' && this.wm && this.wm.def.tick && !this.over) this.wm.def.tick(this, this.wm, dt);
  };
  const floor = E.drawFloor, top = E.drawTop;
  E.drawFloor = (ctx, g) => { floor(ctx, g); if (g.wm && g.wm.def.under) g.wm.def.under(ctx, g, g.wm); };
  E.drawTop = (ctx, g) => { top(ctx, g); if (g.wm && g.wm.def.over) g.wm.def.over(ctx, g, g.wm); };
  const draw = CS.enemies.draw;
  CS.enemies.draw = (ctx, g, e) => { draw(ctx, g, e); if (e.ice > g.time) { ctx.fillStyle = 'rgba(143,212,255,.5)'; ctx.fillRect((e.x - e.r) | 0, (e.y - e.r - 2) | 0, e.r * 2, e.r * 2 + 2); } };
})(window.CS);
