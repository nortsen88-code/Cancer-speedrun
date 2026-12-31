/* 20-wave loop and between-wave shop. Load after game.js. */
(function (CS) {
  const G = CS.Game.prototype, P = CS.Player.prototype, MAX = 4;
  const I = (id, name, price, desc, apply) => ({ id, name, price, desc, apply });
  const ITEMS = [
    I('idcard', 'Corporate ID', 18, 'Shop prices -8%.', s => s.discount += 0.08),
    I('coffee', 'Cold Coffee', 16, '+15% speed, -10 max HP.', s => { s.speed *= 1.15; s.maxHp -= 10; }),
    I('gstapler', 'Golden Stapler', 30, '+12% crit, +0.25 crit damage.', s => { s.crit += 0.12; s.critMult += 0.25; }),
    I('case', 'Executive Briefcase', 25, '+25% Hush Money from drops.', s => s.coinGain *= 1.25),
    I('handbook', 'Employee Handbook', 22, '+7% armor, -5% speed.', s => { s.armor += 0.07; s.speed *= 0.95; }),
    I('overtime', 'Unpaid Overtime', 28, '+25% damage, -15 max HP.', s => { s.damage *= 1.25; s.maxHp -= 15; })
  ];
  const rc = P.recompute;
  P.recompute = function () {
    rc.call(this);
    const s = this.stats; s.discount = 0;
    for (const it of this.items || []) it.apply(s);
    s.maxHp = Math.max(20, s.maxHp); s.armor = Math.min(0.6, s.armor);
    if (this.hp !== undefined) this.hp = Math.min(this.hp, s.maxHp);
  };
  const uw = CS.combat.updateWeapons;
  CS.combat.updateWeapons = function (g, dt) {
    const p = g.player, all = p.weapons, s = p.stats, base = s.atkSpeed;
    for (const w of all) { p.weapons = [w]; s.atkSpeed = base * (1 + 0.3 * ((w.lv || 1) - 1)); uw(g, dt); }
    p.weapons = all; s.atkSpeed = base;
  };

  const wallet = g => Math.floor(g.run.coins - g.spent);
  const price = (g, o) => o.flat ? 20 : Math.max(1, Math.round(o.price * (1 + g.wave * 0.1) * (1 - Math.min(0.4, g.player.stats.discount))));

  function begin(g) {
    g.wave = (g.wave || 0) + 1;
    g.waveLeft = Math.min(60, 20 + g.wave * 2);
    g.bossNeed = g.run.bosses + (g.wave % 5 ? 0 : 1); g.bossT = g.wave % 5 ? Infinity : 3;
    g.spawnAcc = 0; g.state = 'running';
    g.banner('WAVE ' + g.wave + ' / 20', g.wave % 5 === 0 ? 'A senior colleague is attending.' : g.wave % 7 === 0 ? 'Elite review.' : '');
  }
  G.direct = function (dt) {
    if (!this.wave) { this.spent = -20; this.locked = []; this.rolls = 0; this.state = 'between'; return; }
    const w = this.wave, boss = this.enemies.some(e => e.boss);
    this.spawnAcc += (1 + w * 0.45) * (boss ? 0.3 : 1) * (this.ev ? this.ev.spawnMult : 1) * dt;
    while (this.spawnAcc >= 1) { this.spawnAcc--; if (this.enemies.length < Math.min(120, 20 + w * 6)) this.spawn(this.pickType()); }
    if (w % 7 === 0 && !this.eliteDone) { this.eliteDone = w; for (let i = 0; i < w / 7 + 1; i++) this.spawn('manager'); }
    if (this.eliteDone !== w) this.eliteDone = 0;
    this.waveLeft -= dt;
    if (this.waveLeft <= 0 && !boss && this.run.bosses >= this.bossNeed) finish(this);
  };
  function finish(g) {
    if (g.wave >= 20) return g.end(true);
    if (CS.events) CS.events.abort(g);
    g.enemies.length = g.shots.length = g.projs.length = g.zones.length = g.delayed.length = 0;
        g.pickups = [];
    g.run.coins += 12 + g.wave * 4;
    g.player.hp = g.player.stats.maxHp;
    g.rolls = 0; g.stock = null; g.state = 'between';
  }
  const up = G.update;
  G.update = function (dt, input) {
    up.call(this, dt, input);
    if (this.over) return hide();
    if (this.state === 'between') { roll(this); this.state = 'shop'; draw(this); }
  };
  const PRICE = { stapler: [25, 'common'], mop: [30, 'common'], invoice: [40, 'rare'], binders: [45, 'rare'], citation: [55, 'epic'] };
  const make = CS.enemies.make;
  CS.enemies.make = function (g, type, x, y) {
    const e = make.call(this, g, type, x, y), w = g.wave || 1;
    if (!e) return e;
    e.speed *= 1 + Math.min(0.15, w * 0.008);
    if (w >= 8 && !e.boss && !e.elite && g.rng() < Math.min(0.12, (w - 7) * 0.01)) { e.elite = true; e.hp *= 2.5; e.r *= 1.25; e.def = Object.assign({}, e.def, { money: e.def.money }); }
    return e;
  };
  const pick = G.pickType;
  G.pickType = function () { const t = this.time; this.time = ((this.wave || 1) - 1) * 24; const id = pick.call(this); this.time = t; return id; };
  function offer(g) {
    const r = g.rng();
    if (r < 0.3) {
      const ids = Object.keys(CS.combat.WEAPONS), id = ids[g.rng() * ids.length | 0];
      return { kind: 'weapon', id, name: CS.combat.WEAPONS[id].name, price: (PRICE[id] || [50])[0], rarity: (PRICE[id] || [0, 'epic'])[1], desc: 'New weapon, or +1 level (30% faster) if owned. Max level 4.' };
    }
    if (r < 0.65) return Object.assign({ kind: 'item' }, ITEMS[g.rng() * ITEMS.length | 0]);
    const u = CS.rollUpgrades(g, 1)[0];
    if (!u) return Object.assign({ kind: 'item' }, ITEMS[0]);
    return { kind: 'up', id: u.id, name: u.name, desc: u.desc, price: { common: 15, uncommon: 20, rare: 28, epic: 45, legendary: 70 }[u.rarity], rarity: u.rarity };
  }
  function roll(g) {
    if (g.wave) { g.stock = [0, 1, 2, 3].map(i => g.locked[i] || offer(g)); return; }
    const ids = Object.keys(CS.combat.WEAPONS).filter(id => id !== g.player.weapons[0].id), id = ids[g.rng() * ids.length | 0];
    g.stock = [{ kind: 'weapon', id, name: CS.combat.WEAPONS[id].name, desc: 'Second weapon.' }, ITEMS[2], ITEMS[5]].map(o => Object.assign({ kind: 'item' }, o, { price: 20, flat: true }));
  }
  function buy(g, i) {
    const o = g.stock[i], p = g.player;
    if (!o || wallet(g) < price(g, o)) return;
    const cost = price(g, o);
    if (o.kind === 'weapon') {
      const w = p.weapons.find(x => x.id === o.id);
      if (w) { if ((w.lv || 1) >= 4) return; w.lv = (w.lv || 1) + 1; }
      else if (p.weapons.length < MAX) p.weapons.push({ id: o.id, t: 0.2, a: 0, lv: 1 });
      else return;
    } else if (o.kind === 'up') {
      if ((p.upgrades[o.id] || 0) >= CS.upgradeById(o.id).max) return;
      p.addUpgrade(o.id);
    } else { (p.items = p.items || []).push(o); p.recompute(); }
    g.spent += cost; g.stock[i] = g.locked[i] = null;
    if (!g.wave) { g.spent = 0; hide(); begin(g); }
  }

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:50;overflow-y:auto;background:#0b0812f2;color:#eee;font:14px monospace;padding:16px max(12px,env(safe-area-inset-left)) 32px;display:none';
  document.body.appendChild(box);
  const hide = () => { box.style.display = 'none'; };
  const btn = (a, t) => '<button data-shop="' + a + '" style="min-height:44px;margin:4px;padding:8px 12px;background:#231e36;color:#eee;border:1px solid #7dff5a;font:inherit;touch-action:manipulation">' + t + '</button>';
  function draw(g) {
    const p = g.player;
    box.innerHTML = '<h2>Vending Machine · ' + (g.wave ? 'after wave ' + g.wave : 'pick one to start') + '</h2><p>Hush Money: ' + wallet(g) + '</p>' +
      g.stock.map((o, i) => !o ? '' : '<div style="border:1px solid #3a3058;padding:8px;margin:8px 0"><b>' + o.name + '</b><br><small>' + (o.rarity || o.kind) + ' · ' + o.desc + '</small><br>' + btn('buy:' + i, g.ask === i ? 'Confirm $' + price(g, o) + '?' : wallet(g) < price(g, o) ? 'Need $' + (price(g, o) - wallet(g)) + ' more' : 'Buy $' + price(g, o)) + (g.wave ? btn('lock:' + i, g.locked[i] ? 'Unlock' : 'Lock') : '') + '</div>').join('') +
      (g.wave ? btn('roll', 'Reroll $' + (3 + g.rolls * 3)) : '') + '<h3>Loadout (' + p.weapons.length + '/' + MAX + ')</h3>' +
      p.weapons.map((w, i) => '<p>' + CS.combat.WEAPONS[w.id].name + ' L' + (w.lv || 1) + (i ? btn('sw:' + i, 'Sell ' + 15 * (w.lv || 1)) : ' (starter)') + '</p>').join('') +
      (p.items || []).map((o, i) => '<p>' + o.name + btn('si:' + i, 'Sell ' + Math.floor(o.price / 2)) + '</p>').join('') +
      (g.wave ? btn('next', 'Start wave ' + (g.wave + 1)) : '');
    box.style.display = 'block';
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-shop]'), g = CS.main.game;
    if (!b || !g || g.state !== 'shop') return;
    const [a, n] = b.dataset.shop.split(':'), i = +n, p = g.player;
    if (a === 'buy' && g.ask !== i) { g.ask = wallet(g) >= price(g, g.stock[i]) ? i : null; return draw(g); }
    g.ask = null;
    if (a === 'buy') { buy(g, i); if (g.state !== 'shop') return; }
    if (a === 'lock') g.locked[i] = g.locked[i] ? null : g.stock[i];
    if (a === 'roll' && wallet(g) >= 3 + g.rolls * 3) { g.spent += 3 + g.rolls++ * 3; roll(g); }
    if (a === 'sw' && i) { g.spent -= 15 * (p.weapons[i].lv || 1); p.weapons.splice(i, 1); }
    if (a === 'si') { g.spent -= Math.floor(p.items.splice(i, 1)[0].price / 2); p.recompute(); }
    if (a === 'next') { hide(); return begin(g); }
    draw(g);
  });
})(window.CS);
