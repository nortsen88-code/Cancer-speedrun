/* Expanded roster, event-tracked unlocks and roster screen. Load after campaign.js. */
(function (CS) {
  const R = () => CS.storage.data.r || (CS.storage.data.r = { v: 1, got: {}, fresh: {}, env: 0, seen: {}, runs: {} });
  R(); CS.storage.save(); /* migration: adds an empty record, grants nothing from old stats */
  const kinds = p => new Set(p.weapons.map(w => w.id)).size;
  const spill = (g, r, dmg) => g.zones.push({ x: g.player.x, y: g.player.y, r: r * g.player.stats.area, t: 3, tick: 0, dmg, slow: 0.4, color: '#7dff5a', source: 'Spill' });
  const note = document.createElement('div'), queue = [];
  note.id = 'hire'; note.setAttribute('role', 'status'); document.body.appendChild(note);
  function next() {
    const c = queue[0]; if (!c) return void (note.className = '');
    note.innerHTML = '<b>LUNG INC. HR</b>New asset: ' + c.name + '<small>' + c.memo + '</small>'; note.className = 'on';
    setTimeout(() => { queue.shift(); next(); }, 3500);
  }
  function award(id) {
    const r = R(); if (r.got[id]) return;
    r.got[id] = r.fresh[id] = true; CS.storage.save();
    queue.push(CS.characterById(id)); if (queue.length === 1) next();
  }
  /* id, name, sprite, weapon, ability, hint (null = secret), memo, stats, per-frame passive */
  const add = (id, name, sprite, weapon, passive, need, memo, apply, tick) => CS.characters.push({ id, name, sprite, weapon, passive, need, memo, apply, tick, secret: !need, tint: 'hue-rotate(' + CS.characters.length * 47 + 'deg)', blurb: passive, unlocked: () => !!R().got[id] });
  const key = (p, k) => { if (p.key !== k) { p.key = k; p.recompute(); } };

  add('tip', 'The Intern', 'intern', 'stapler', 'Each 10 coin pickups: +1% damage (max +30%). Starts 10% weaker.', 'Survive 10 waves without buying a weapon', 'Your enthusiasm has been monetised.',
    (s, p) => s.damage *= 0.9 + Math.min(0.3, Math.floor((p && p.coinsGot || 0) / 10) / 100), (g, p) => key(p, Math.floor((p.coinsGot || 0) / 10)));
  add('guard', 'The Security Guard', 'inspector', 'mop', '+60 HP, +20% armor, 20% slower.', 'Defeat a boss without taking damage', 'Please stand between us and liability.',
    s => { s.maxHp += 60; s.armor += 0.2; s.speed *= 0.8; });
  add('books', 'The Accountant', 'accountant', 'invoice', 'Shop 20% cheaper. 20% less damage.', 'End a run holding $200 or more', 'Your restraint is suspicious.',
    s => { s.discount += 0.2; s.damage *= 0.8; });
  add('rnd', 'The Researcher', 'inspector', 'citation', 'Each wave tests a formula: 60% chance +50% damage, else -25% damage and lose 15% HP.', 'Defeat the R&D boss', 'Sign here. Do not read.',
    (s, p) => { if (p && p.dose) s.damage *= p.dose; });
  add('mid', 'The Middle Manager', 'hr', 'binders', 'Two support drones for 8s every 15s. Shop 25% dearer.', 'Beat the Middle Manager without buying weapons', 'Delegation approved.',
    s => { s.discount -= 0.25; }, (g, p, dt) => { if ((p.droneT = (p.droneT || 0) - dt) <= 0) { p.droneT = 15; for (const d of [-20, 20]) CS.enemies.make(g, 'intern', p.x + d, p.y).ally = 8; } });
  add('leak', 'The Whistleblower', 'intern', 'citation', 'Events arrive sooner and each pays $15.', 'Trigger three random events in one run', 'We were never here.', () => {});
  add('mopper', 'The Janitor', 'janitor', 'mop', '+25% area. Leaves a damaging chemical spill every 4s. 10% less damage.', 'Defeat 100 enemies with spills or blasts', 'Hazmat pay is not included.',
    s => { s.area *= 1.25; s.damage *= 0.9; }, (g, p, dt) => { if ((p.spillT = (p.spillT || 0) - dt) <= 0) { p.spillT = 4; spill(g, 34, 9); } });
  add('share', 'The Shareholder', 'accountant', 'invoice', '40% less HP. +5% damage per $20 held (max +100%).', 'Complete World 4', 'Welcome to the board.',
    (s, p) => { s.maxHp *= 0.6; s.damage *= 1 + Math.min(1, (p && p.held || 0) * 0.05); }, (g, p) => { p.held = Math.max(0, Math.floor((g.run.coins - (g.spent || 0)) / 20)); key(p, p.held); });

  add('hoard', 'The Hoarder', 'accountant', 'binders', 'Earns 10% interest on held money each wave.', null, 'Money unspent is money admired.', () => {});
  add('mini', 'The Minimalist', 'intern', 'stapler', '+60% damage while carrying one weapon.', null, 'We removed your other options.',
    (s, p) => { if (!p || !p.weapons || p.weapons.length === 1) s.damage *= 1.6; }, (g, p) => key(p, p.weapons.length));
  add('reg', 'The Regular', 'janitor', 'stapler', 'Recovers 1 HP every 2s.', null, 'You again. Lovely.', () => {},
    (g, p, dt) => { p.hp = Math.min(p.stats.maxHp, p.hp + dt / 2); });
  add('rat', 'The Corporate Rat', 'hr', 'citation', '+20% speed, +15% dodge, -20 HP.', null, 'You have heard every rumour.',
    s => { s.speed *= 1.2; s.dodge += 0.15; s.maxHp -= 20; });
  add('over', 'The Overachiever', 'hr', 'stapler', '+30% attack speed, -20 HP.', null, 'Stop making the others look bad.',
    s => { s.atkSpeed *= 1.3; s.maxHp -= 20; });
  add('ghost', 'The Ghost', 'inspector', 'invoice', '+30% dodge, -35 HP.', null, 'Attendance could not be verified.',
    s => { s.dodge += 0.3; s.maxHp -= 35; });
  add('coll', 'The Collector', 'janitor', 'binders', '+12% damage per different weapon type.', null, 'Asset hoarding noted.',
    (s, p) => { if (p && p.weapons) s.damage *= 1 + 0.12 * kinds(p); }, (g, p) => key(p, kinds(p)));

  const P = CS.Player.prototype, G = CS.Game.prototype;
  const rc = P.recompute;
  P.recompute = function () {
    rc.call(this);
    /* Roster stats apply last so discount and HP changes survive the earlier wrappers. */
    const c = this.char;
    if (!c.tint) return;
    const old = this.rosterMax;
    c.apply(this.stats, this);
    this.stats.dodge = Math.min(0.5, this.stats.dodge); this.stats.armor = Math.min(0.6, this.stats.armor);
    this.rosterMax = this.stats.maxHp;
    if (this.hp !== undefined) this.hp = Math.min(this.stats.maxHp, this.hp + Math.max(0, this.rosterMax - (old || this.rosterMax)));
  };
  /* The base recompute also calls char.apply, so make that call a no-op for roster characters. */
  for (const c of CS.characters) if (c.tint) { const f = c.apply; c.apply = (s, p) => { if (p) f(s, p); }; }
  const draw = P.draw;
  P.draw = function (ctx) { ctx.save(); if (this.char.tint) ctx.filter = this.char.tint; draw.call(this, ctx); ctx.restore(); };
  const dmg = P.takeDamage;
  P.takeDamage = function (a, src) { const hit = dmg.call(this, a, src); if (hit && this.game.enemies.some(e => e.boss)) this.game.bossHurt = true; return hit; };
  const col = G.collect;
  G.collect = function (q) { if (q.type === 'coin') this.player.coinsGot = (this.player.coinsGot || 0) + 1; col.call(this, q); };

  const lv = p => p.weapons.reduce((a, w) => a + (w.lv || 1), 0);
  const up = G.update;
  G.update = function (dt, input) {
    up.call(this, dt, input);
    if (this.over) return;
    const g = this, p = g.player, w = g.wave || 0, spent = g.spent || 0;
    const t = g.t || (g.t = { w: 0, kills: 0, streak: 0, lv: lv(p), spent: 0, events: 0, done: 0 });
    if (w !== t.w) { /* a wave just started */
      t.w = w; t.kills = g.run.kills; g.bossHurt = false;
      if (w === 1) { t.spent = spent; t.lv = lv(p); t.bought = false; }
      if (p.char.id === 'rnd') { p.dose = g.rng() < 0.6 ? 1.5 : 0.75; if (p.dose < 1) p.hp = Math.max(1, p.hp * 0.85); p.recompute(); g.banner('FORMULA ' + (p.dose > 1 ? 'STABLE' : 'UNSTABLE')); }
      if (p.char.id === 'leak' && g.ev) g.ev.next *= 0.5;
    }
    if (g.state === 'shop' && w) {
      if (spent > t.spent) t.bought = true;
      if (lv(p) > t.lv) g.boughtWeapon = true;
      if (g.rolls) g.rerolled = true;
      if (t.done !== w) {
        t.done = w;
        t.streak = t.bought ? 0 : t.streak + 1; t.bought = false;
        if (t.streak >= 5) award('hoard');
        if (w >= 10 && !g.boughtWeapon) award('tip');
        if (g.run.kills - t.kills <= 5) award('ghost');
        if (p.char.id === 'hoard') g.run.coins += Math.floor((g.run.coins - spent) * 0.1);
      }
    }
    t.spent = spent; t.lv = lv(p);
    if (kinds(p) >= 4) award('coll');
    if (g.state === 'running' && w && p.char.tick) p.char.tick(g, p, dt);
  };
  const E = CS.events, trig = E.trigger;
  E.trigger = (g, id) => {
    const ok = trig(g, id); if (!ok) return ok;
    R().seen[id] = true; CS.storage.save();
    if ((g.triggered = (g.triggered || 0) + 1) >= 3) award('leak');
    if (E.list.every(d => R().seen[d.id])) award('rat');
    if (g.player.char.id === 'leak') g.run.coins += 15;
    return ok;
  };
  /* Environmental kills: floor zones and blasts. */
  const env = (name) => { const f = CS.combat[name]; CS.combat[name] = function (g, ...a) { g.env = (g.env || 0) + 1; try { return f.call(this, g, ...a); } finally { g.env--; } }; };
  env('updateZones'); env('explode');
  const kill = G.killEnemy;
  G.killEnemy = function (e, src) {
    if (!e.dead && this.env && !e.boss && ++R().env >= 100) award('mopper');
    kill.call(this, e, src);
  };
  const boss = CS.bosses.onKill;
  CS.bosses.onKill = function (g, e) {
    if (!e.rewarded && !g.over) {
      if (!g.bossHurt) award('guard');
      if (e.type === 'subject') award('rnd');
      if (e.type === 'manager' && !g.boughtWeapon) award('mid');
      if (g.player.weapons.length === 1) award('mini');
    }
    return boss.call(this, g, e);
  };
  const end = G.end;
  G.end = function (victory) {
    if (this.over) return;
    const id = this.player.char.id, r = R();
    if (this.run.coins - (this.spent || 0) >= 200) award('books');
    if ((r.runs[id] = (r.runs[id] || 0) + 1) >= 10) award('reg');
    if (victory && this.world.id === 'tower') award('share');
    if (victory && !this.rerolled) award('over');
    CS.storage.save();
    end.call(this, victory);
  };

  let filter = 'all';
  CS.ui.characters = function () {
    this.reset();
    const o = document.getElementById('overlay'), r = R();
    const tabs = ['all', 'hired', 'locked'].map(f => '<button data-f="' + f + '" aria-pressed="' + (f === filter) + '">' + f + '</button>').join('');
    const cards = CS.characters.filter(c => filter === 'all' || CS.isUnlocked(c) === (filter === 'hired')).map(c => {
      const ok = CS.isUnlocked(c), hide = c.secret && !ok, s = { maxHp: 100, damage: 1, speed: 92, armor: 0, crit: 0.05, dodge: 0, discount: 0, atkSpeed: 1, area: 1, dashCd: 1.8, xpGain: 1 };
      if (!hide) c.apply(s, c.tint ? { weapons: [{ id: c.weapon }] } : undefined);
      return '<button class="emp' + (ok ? '' : ' locked') + (r.fresh[c.id] ? ' new' : '') + '" data-act="char:' + c.id + '"' + (ok ? '' : ' disabled') + '>' +
        '<img alt="" style="filter:' + (ok ? c.tint || 'none' : 'brightness(0)') + '" src="' + CS.sprites.get(hide ? 'intern' : c.sprite).toDataURL() + '">' +
        '<strong>' + (hide ? '???' : c.name) + '</strong>' + (hide ? '' : '<small>HP ' + Math.round(s.maxHp) + ' / DMG ' + Math.round(s.damage * 100) + '% / SPD ' + Math.round(s.speed) + '<br>' + CS.combat.WEAPONS[c.weapon].name + '</small><span>' + c.passive + '</span>' + (ok ? '' : '<em>' + c.need + '</em>')) + '</button>';
    }).join('');
    o.innerHTML = '<main class="roster"><h2>Personnel roster</h2><nav>' + tabs + '<button data-act="menu">Back</button></nav><div>' + cards + '</div></main>';
    o.className = 'open title'; CS.ui.openedAt = performance.now();
  };
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-f]'), c = e.target.closest('.emp');
    if (f) { filter = f.dataset.f; CS.ui.characters(); }
    if (c) { delete R().fresh[c.dataset.act.split(':')[1]]; CS.storage.save(); }
  });
})(window.CS);
