/* Phase 3 passives. Loads last so its wrappers see final stats and hooks. */
(function (CS) {
  const P = CS.Player.prototype, G = CS.Game.prototype, C = CS.combat;
  const n = (p, id) => (p.items || []).filter(i => i.id === id).length;
  Object.entries({ idcard: 'common', coffee: 'common', gstapler: 'rare', case: 'uncommon', handbook: 'uncommon', overtime: 'rare' })
    .forEach(([id, r]) => { const i = CS.ITEMS.find(x => x.id === id); i.rarity = r; i.desc += ' Stacks.'; });
  const add = (id, name, price, rarity, desc, apply) => {
    CS.ITEMS.push({ id, name, price, rarity, desc, apply: apply || (() => {}) });
  };
  add('espresso', 'Emergency Coffee', 30, 'rare', 'Hurt below 35% HP: +40% speed and attack speed for 4s (20s cooldown). Stacks add 1s.');
  add('brokenprinter', 'Broken Printer', 34, 'rare', 'Kills have a 12% chance to fire a paper shot. Stacks +12%, max 36%.');
  add('formula', 'Unapproved Formula', 48, 'epic', 'Kills have a 10% chance to explode. -10 max HP. Stacks, max 30%.', s => { s.maxHp -= 10; });
  add('insurance', 'Corporate Insurance Card', 28, 'uncommon', 'Each hit taken pays $3 Hush Money. Stacks +$3.');
  add('badge', 'Overtime Badge', 32, 'rare', '+2% damage for every wave after the first. Stacks.');
  add('desk', 'Standing Desk', 20, 'common', 'Stand still for 0.6s: +20% damage until you move. Stacks.');
  add('redpen', 'Red Pen', 26, 'uncommon', 'Non-boss enemies under 8% HP die when hit. Stacks, max 24%.');
  add('fish', 'Microwaved Fish', 40, 'epic', 'A smell that slows nearby non-boss enemies by 30%. Grows with area. Stacks slow more, max 60%.');

  CS.rollItem = g => {
    const w = i => CS.RARITY[i.rarity].weight;
    let r = g.rng() * CS.ITEMS.reduce((a, i) => a + w(i), 0);
    return CS.ITEMS.find(i => (r -= w(i)) < 0) || CS.ITEMS[0];
  };
  const rc = P.recompute;
  P.recompute = function () {
    const hp = this.hp, old = this.stats && this.stats.maxHp;
    rc.call(this);
    const s = this.stats, wave = (this.game && this.game.wave) || 1;
    if (this.espresso > 0) { s.speed *= 1.4; s.atkSpeed *= 1.4; }
    if (this.planted) s.damage *= 1 + 0.2 * n(this, 'desk');
    s.damage *= 1 + 0.02 * n(this, 'badge') * (wave - 1);
    /* recomputing never heals: only a real max HP gain adds HP */
    if (hp !== undefined && old !== undefined) this.hp = Math.min(s.maxHp, hp + Math.max(0, s.maxHp - old));
  };
  const td = P.takeDamage;
  P.takeDamage = function (...a) {
    const before = this.hp, out = td.apply(this, a);
    if (this.hp < before) {
      this.game.run.coins += 3 * n(this, 'insurance');
      const k = n(this, 'espresso');
      if (k && this.hp > 0 && this.hp < this.stats.maxHp * 0.35 && !(this.espressoCd > 0)) { this.espresso = 3 + k; this.espressoCd = 20; this.recompute(); }
    }
    return out;
  };
  const up = G.update;
  G.update = function (dt, input) {
    up.call(this, dt, input);
    const p = this.player;
    if (this.over || this.state !== 'running' || !p.items) return;
    let dirty = p.seenWave !== this.wave;
    p.seenWave = this.wave;
    p.espressoCd -= dt;
    if (p.espresso > 0 && (p.espresso -= dt) <= 0) dirty = true;
    p.still = p.x === p.lx && p.y === p.ly ? (p.still || 0) + dt : 0;
    p.lx = p.x; p.ly = p.y;
    const planted = p.still >= 0.6 && n(p, 'desk') > 0;
    if (planted !== !!p.planted) { p.planted = planted; dirty = true; }
    if (dirty) p.recompute();
    const f = n(p, 'fish');
    if (f) for (const e of this.enemies) if (!e.boss && !e.ally && Math.hypot(e.x - p.x, e.y - p.y) < 45 * p.stats.area) {
      const v = Math.min(0.6, 0.2 + 0.1 * f);
      e.slow = e.slowT > 0 ? Math.max(e.slow, v) : v; e.slowT = 0.2;
    }
  };
  const onHit = CS.onHit, onKill = CS.onKill;
  CS.onHit = (g, e, crit, source) => {
    if (onHit) onHit(g, e, crit, source);
    if (!e.boss && e.hp < e.maxHp * Math.min(0.24, 0.08 * n(g.player, 'redpen'))) e.hp = 0;
  };
  CS.onKill = (g, e, source) => {
    if (onKill) onKill(g, e, source);
    const p = g.player, pr = n(p, 'brokenprinter'), fo = n(p, 'formula');
    if (pr && g.rng() < Math.min(0.36, 0.12 * pr)) {
      const t = C.nearest(g, e.x, e.y, 200, new Set([e]));
      if (t) { const a = Math.atan2(t.y - e.y, t.x - e.x);
        C.addProj(g, { kind: 'staple', color: '#f4f1ff', len: 8, x: e.x, y: e.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, r: 3, dmg: 14, pierce: p.stats.pierce, bounce: p.stats.bounce, life: 0.8, source: 'Broken Printer' }); }
    }
    if (fo && source !== 'Unapproved Formula' && g.rng() < Math.min(0.3, 0.1 * fo)) C.explode(g, e.x, e.y, 36 * p.stats.area, 20, 'Unapproved Formula', '#7dff5a');
  };
})(window.CS);
