/* Rare encounters: golden intern, a secret mini-boss with a hidden hire, shop deals, one rare event. */
(function (CS) {
  const T = CS.enemies.TYPES, S = CS.sprites.defs, G = CS.Game.prototype, E = CS.events;
  const R = () => CS.storage.data.r;
  S.p_gold = ['..YYYY.. .YyyyyY. ..ykyk.. ..yyyy.. .YyyyyY. y.yyyy.y ..Y..Y.. ..Y..Y..'.split(' '), null];
  S.p_auditor = ['..kkkk.. .kkkkkk. .kwkkwk. ..ssss.. .dddddd. dddwwddd d.dyydd. ..k..k..'.split(' '), null];
  const add = (id, name, sprite, o) => { T[id] = Object.assign({ name, sprite, r: 6, mass: 1, unlock: 0, weight: 0, elite: true }, o); };
  add('goldintern', 'Golden Intern', 'p_gold', { hp: 140, speed: 62, dmg: 0, money: 16, ai: 'gold', color: '#ffd84a' });
  add('nightaudit', 'The Night Auditor', 'p_auditor', { hp: 420, speed: 34, dmg: 14, money: 25, mass: 8, r: 9, ai: 'nightaudit', color: '#ffd84a', scale: 1.6 });
  Object.assign(CS.AI, {
    gold(g, e, dt, c) {
      e.life = (e.life === undefined ? 15 : e.life) - dt;
      if (c.d < 130) c.move(e, -c.dx - c.dy * 0.6, -c.dy + c.dx * 0.6, c.sp, dt);
      if (e.life <= 0) { e.dead = true; g.text(e.x, e.y - 14, 'GOT AWAY', '#ffd84a', 1); }
    },
    nightaudit(g, e, dt, c) {
      if (c.d > 110) c.move(e, c.dx, c.dy, c.sp, dt);
      if (e.t > 0) return;
      e.t = 2.8; e.state = (e.state + 1) % 2;
      for (let i = 0; i < 10; i++) c.shoot(g, e.x, e.y, (i + e.state / 2) * Math.PI / 5, 75, { dmg: e.dmg * 0.7, from: 'An itemised deduction' });
    }
  });
  CS.characters.push({ id: 'auditor', name: 'Retired Auditor', sprite: 'p_auditor', weapon: 'invoice', secret: true,
    passive: 'Paper Trail: +15% money, +8% critical chance, -15 max HP.', need: null,
    unlocked: () => !!(R() && R().got.auditor), apply: s => { s.xpGain *= 1.15; s.crit += 0.08; s.maxHp -= 15; } });
  E.add({ id: 'goldrain', cat: 'perk', name: 'Accounting Error', rarity: 'rare', cooldown: 600, minTime: 60, duration: 12, span: 16,
    who: 'Payroll', desc: ['A decimal point has moved. Collect before anyone notices.'], notice: 'This never happened.',
    terms: () => ({ effect: 'Money falls from the ceiling for 12s.', reward: 'Whatever you pick up.' }),
    objective: () => 'Collect the evidence',
    tick: (g, a, dt) => { if ((a.data.t = (a.data.t || 0) - dt) <= 0) { a.data.t = 0.5; g.drop('coin', g.player.x + (g.rng() - 0.5) * 200, g.player.y + (g.rng() - 0.5) * 200, 2); } return null; },
    reward: () => ({ title: 'Error corrected', line: 'Finance is looking for someone to blame.', lines: [] }) });

  CS.rare = {
    wave(g) {
      if (g.wave >= 20) return;
      const rich = g.run.coins - (g.spent || 0) >= 150;
      if (g.wave >= 6 && !g.audited && g.rng() < (rich ? 0.5 : 0.03)) {
        g.audited = true; g.spawn('nightaudit'); g.banner('THE NIGHT AUDITOR', 'Beat him before the shift ends.');
      } else if (g.wave >= 3 && g.rng() < 0.05) { g.spawn('goldintern'); g.banner('GOLDEN INTERN', 'Catch him within 15 seconds.'); }
    },
    /* at most one deal per two shops; locked offers are left alone */
    deal(g, roll) {
      const free = [0, 1, 2, 3].filter(i => g.stock[i] && !g.locked[i]);
      if (!free.length) return;
      if (roll < 0.5) for (const i of free) { const o = g.stock[i]; o.price = Math.round(o.price * 0.7); o.desc = 'CLEARANCE, 30% off. ' + o.desc; }
      else { const epics = CS.ITEMS.filter(x => x.rarity === 'epic'), it = epics[g.rng() * epics.length | 0];
        g.stock[free[0]] = Object.assign({ kind: 'item' }, it, { price: Math.round(it.price / 2), desc: 'LIQUIDATION, half price. ' + it.desc }); }
      const slot = document.querySelector('#shop [data-shop^="sel:"]'); if (slot) slot.click();
    }
  };
  const update = G.update;
  G.update = function (dt, input) {
    update.call(this, dt, input);
    if (this.over) return;
    if (this.state === 'running' && this.wave && this.rareWave !== this.wave) { this.rareWave = this.wave; CS.rare.wave(this); }
    if (this.state === 'shop' && this.wave >= 2 && this.dealWave !== this.wave) {
      this.dealWave = this.wave;
      const now = !this.dealt && this.rng() < 0.12;
      this.dealt = now; if (now) CS.rare.deal(this, this.rng());
    }
  };
  const onKill = CS.onKill;
  CS.onKill = (g, e, source) => {
    if (onKill) onKill(g, e, source);
    if (e.type !== 'nightaudit') return;
    g.player.heal(g.player.stats.maxHp * 0.5);
    if (R().got.auditor) return;
    R().got.auditor = R().fresh.auditor = true; CS.storage.save(); g.banner('NEW HIRE UNLOCKED', 'Retired Auditor has joined the roster.');
  };
  const draw = CS.enemies.draw;
  CS.enemies.draw = (ctx, g, e) => {
    if (e.type === 'goldintern' || e.type === 'nightaudit') { ctx.save(); ctx.globalAlpha = 0.22 + 0.1 * Math.sin(g.time * 6); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 2.2, 0, 7); ctx.fill(); ctx.restore(); }
    draw(ctx, g, e);
  };
})(window.CS);
