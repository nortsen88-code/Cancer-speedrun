/* 20-wave loop and between-wave shop. Load after game.js. */
(function (CS) {
  const G = CS.Game.prototype, P = CS.Player.prototype, MAX = 4;
  const I = (id, name, price, desc, apply) => ({ id, name, price, desc, apply });
  const ITEMS = CS.ITEMS = [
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
    g.bossNeed = g.run.bosses + (g.wave === 20 ? 1 : 0); g.bossT = g.wave === 20 ? 3 : Infinity;
    g.spawnAcc = 0; g.state = 'running';
    g.banner('WAVE ' + g.wave + ' / 20', g.wave === 20 ? 'The department head will see you.' : [7, 10, 14, 15].includes(g.wave) ? 'Elite review.' : g.world.name);
  }
  G.direct = function (dt) {
    if (!this.wave) { this.spent = -20; this.locked = []; this.rolls = 0; this.state = 'between'; return; }
    const w = this.wave, boss = this.enemies.some(e => e.boss);
    this.spawnAcc += (1 + w * 0.45) * (boss ? 0.3 : 1) * (this.ev ? this.ev.spawnMult : 1) * dt;
    while (this.spawnAcc >= 1) { this.spawnAcc--; if (this.enemies.length < Math.min(120, 20 + w * 6)) this.spawn(this.pickType()); }
    if ([7, 10, 14, 15].includes(w) && !this.eliteDone) { this.eliteDone = w; for (let i = 0; i < Math.floor(w / 7) + 1; i++) { const e = this.spawn(this.world.elite); if (!e.elite) { e.elite = true; e.hp = e.maxHp = e.hp * 3; } } }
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
  const PRICE = CS.PRICE = { stapler: [25, 'common'], mop: [30, 'common'], invoice: [40, 'rare'], binders: [45, 'rare'], citation: [55, 'epic'] };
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
      const ids = CS.shopPool(), id = ids[g.rng() * ids.length | 0];
      return { kind: 'weapon', id, name: CS.combat.WEAPONS[id].name, price: (PRICE[id] || [50])[0], rarity: (PRICE[id] || [0, 'epic'])[1], desc: 'New weapon, or +1 level (30% faster) if owned. Max level 4.' };
    }
    if (r < 0.65) return Object.assign({ kind: 'item' }, CS.rollItem(g));
    const u = CS.rollUpgrades(g, 1)[0];
    if (!u) return Object.assign({ kind: 'item' }, ITEMS[0]);
    return { kind: 'up', id: u.id, name: u.name, desc: u.desc, price: { common: 15, uncommon: 20, rare: 28, epic: 45, legendary: 70 }[u.rarity], rarity: u.rarity };
  }
  function roll(g) {
    if (g.wave) { g.stock = [0, 1, 2, 3].map(i => g.locked[i] || offer(g)); return; }
    const ids = CS.shopPool().filter(id => id !== g.player.weapons[0].id), id = ids[g.rng() * ids.length | 0];
    g.stock = [{ kind: 'weapon', id, name: CS.combat.WEAPONS[id].name, desc: 'Second weapon.' }, ITEMS[2], ITEMS[5]].map(o => Object.assign({ kind: 'item' }, o, { price: 20, flat: true }));
  }
  /* One rule for both the button and the purchase, whatever the rarity. */
  function blocked(g, o) {
    const p = g.player;
    if (o.kind === 'weapon') { const w = p.weapons.find(x => CS.family(x.id) === o.id); return w ? ((w.lv || 1) >= 4 ? 'MAX LEVEL' : '') : (p.weapons.length >= MAX ? 'SLOTS FULL: sell a weapon' : ''); }
    return o.kind === 'up' && (p.upgrades[o.id] || 0) >= CS.upgradeById(o.id).max ? 'MAX STACKS' : '';
  }
  function buy(g, i) {
    const o = g.stock[i], p = g.player;
    if (!o || wallet(g) < price(g, o) || blocked(g, o)) return;
    const cost = price(g, o);
    if (o.kind === 'weapon') {
      const w = p.weapons.find(x => CS.family(x.id) === o.id);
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
  box.id = 'shop';
  document.body.appendChild(box);
  const hide = () => { box.style.display = 'none'; };
  /* phones: scale the whole cabinet uniformly so it fits the visible screen; zoom also shrinks its layout box */
  function fitPhone() {
    const vm = box.querySelector && box.querySelector('.vm');
    if (!vm || !window.matchMedia) return;
    const st = vm.style;
    st.zoom = st.width = st.margin = '';
    if (!matchMedia('(max-width:600px)').matches || box.style.display === 'none') return;
    const w = vm.offsetWidth, h = vm.offsetHeight + 4; /* 4px hard drop shadow */
    const css = getComputedStyle(box), note = box.querySelector('.nextshift');
    /* the padding includes the safe-area insets; the bottom one is read from a probe in shop.css */
    const top = parseFloat(css.paddingTop), safe = parseFloat(css.scrollPaddingBottom) || 0;
    const free = box.clientHeight - top - safe - (note ? note.offsetHeight + 10 : 0) - 2;
    const z = Math.min(1, free / h);
    st.width = w + 'px';
    st.zoom = z;
    st.margin = Math.max(0, (free / z - h) / 2) + 'px auto 4px';
  }
  if (window.MutationObserver) new MutationObserver(fitPhone).observe(box, { childList: true });
  if (window.addEventListener) window.addEventListener('resize', fitPhone);
  if (document.fonts) document.fonts.ready.then(fitPhone);
  const RC = { common: '#b9b5cf', uncommon: '#7dff5a', rare: '#4aa8ff', epic: '#c677ff', legendary: '#ffc53d' };
  const GUN = { stapler: 'M4 20h34l6 8H10zM8 32h36v7H8z', mop: 'M30 3l5 3-14 26-5-3zM10 29l18 9-6 9-18-9z', invoice: 'M12 4h24l6 8v32H12zM17 17h19v3H17zM17 26h19v3H17zM17 35h11v3H17z', binders: 'M6 8h11v34H6zM19 8h11v34H19zM33 10l10-2 4 33-10 2z' };
  function art(o) {
    if (CS.art && CS.art[o.id]) return CS.art[o.id];
    const c = RC[o.rarity] || '#d9d6ea';
    const body = o.kind === 'weapon'
      ? '<path fill="#aeb6bd" stroke="' + c + '" stroke-width="2" d="' + (GUN[o.id] || 'M5 18h30v-6h10v22H35v-6H22l-4 14h-9l4-14H5z') + '"/>'
      : '<path fill="#000" d="M6 0h36v48H6z"/><path fill="' + c + '" d="M12 6h24v36H12z"/><path fill="#e8e0bd" d="M12 18h24v18H12z"/><path fill="#000" d="M21 21h6v3h3v6h-3v3h-6v-3h-3v-6h3z"/>';
    return '<svg viewBox="0 0 48 48" aria-hidden="true">' + body + '</svg>';
  }
  /* VEND-O-MAT wordmark: heavy 7x9 letters, one rect per run of pixels */
  const L = { V: '63 63 63 63 63 36 36 1c 1c', E: '7f 7f 60 60 7e 60 60 7f 7f', N: '63 73 73 7b 6f 6f 67 67 63', D: '7c 7e 67 63 63 63 67 7e 7c', O: '3e 7f 63 63 63 63 63 7f 3e', M: '63 77 7f 6b 63 63 63 63 63', A: '1c 3e 63 63 7f 7f 63 63 63', T: '7f 7f 1c 1c 1c 1c 1c 1c 1c', '-': '0 0 0 70 70 0 0 0 0' };
  const MARK = (() => {
    let x = 0, d = '';
    for (const ch of 'VEND-O-MAT') {
      L[ch].split(' ').forEach((h, y) => (parseInt(h, 16).toString(2).padStart(7, '0').match(/1+/g) ? [...parseInt(h, 16).toString(2).padStart(7, '0').matchAll(/1+/g)] : []).forEach(r => { d += 'M' + (x + r.index) + ' ' + y + 'h' + r[0].length + 'v1h-' + r[0].length + 'z'; }));
      x += ch === '-' ? 4 : 8;
    }
    return '<svg class="mark" viewBox="0 0 ' + x + ' 10" role="img" aria-label="VEND-O-MAT"><path class="cast" transform="translate(1 1)" d="' + d + '"/><path class="face" d="' + d + '"/><path class="shine" d="' + d + '"/></svg>';
  })();
  const key = (a, t, cls, off) => '<button class="key ' + (cls || '') + '" data-shop="' + a + '"' + (off ? ' disabled' : '') + '>' + t + '</button>';
  /* desktop-only readout; hidden under 601px by shop.css */
  function spec(g) {
    const s = g.player.stats, pc = v => Math.round(v * 100) + '%';
    const rows = a => a.map(r => '<p>' + r[0] + '<span>' + r[1] + '</span></p>').join('');
    return '<div class="spec"><b>SHIFT REPORT</b>' + rows([['Next wave', (g.wave || 0) + 1], ['Reroll', g.wave ? '$' + (3 + g.rolls * 3) : 'after wave 1'], ['Held bays', g.locked.filter(Boolean).length]]) +
      '<b>EMPLOYEE FILE</b>' + rows([['Max HP', Math.round(s.maxHp)], ['Damage', pc(s.damage)], ['Attack speed', pc(s.atkSpeed)], ['Crit chance', pc(s.crit)], ['Crit damage', 'x' + +s.critMult.toFixed(2)], ['Move speed', Math.round(s.speed)], ['Armor', pc(s.armor)], ['Dodge', pc(s.dodge)], ['Pickup range', Math.round(s.pickup)]]) + '</div>';
  }
  function draw(g) {
    const p = g.player;
    CS.gearSync(g);
    if (!g.stock[g.sel]) g.sel = Math.max(0, g.stock.findIndex(Boolean));
    const i = g.sel, o = g.stock[i], short = o ? price(g, o) - wallet(g) : 0;
    const slots = [0, 1, 2, 3].map(n => {
      const q = g.stock[n], code = '<span class="code">A' + (n + 1) + (g.locked[n] ? ' HELD' : '') + '</span>';
      if (!q) return '<div class="slot empty">' + code + '<i class="coil"></i><em>SOLD OUT</em></div>';
      const no = wallet(g) < price(g, q);
      return '<button class="slot k-' + q.kind + (n === i ? ' on' : '') + (no ? ' poor' : '') + (g.locked[n] ? ' held' : '') + (q.rarity ? ' r-' + q.rarity : '') + '" style="--rc:' + (RC[q.rarity] || '#d9d6ea') + '" data-shop="sel:' + n + '">' + code + '<span class="pack">' + art(q) + '</span><i class="coil"></i><b>' + q.name + '</b><span class="rar">' + '<u style="--n:' + (Object.keys(RC).indexOf(q.rarity) + 1) + '"></u>' + (q.rarity || q.kind) + '</span><small>' + q.desc + '</small>' + (CS.gearCompletes(p, q) ? '<small style="color:#ffd84a">Completes ' + CS.gearCompletes(p, q).name + '</small>' : '') + '<span class="tag' + (no ? ' no' : '') + '">$' + price(g, q) + (no ? '<i>NO FUNDS</i>' : '') + '</span></button>';
    }).join('');
    box.innerHTML = '<div class="vm"><h2 class="plate"><small>LUNG INC.</small>' + MARK + '<span>MODEL VM-98 · UNIT 0451</span></h2><div class="glass">' + slots + '</div><div class="panel"><div class="lcd' + (short > 0 ? ' bad' : '') + '"><div class="cash">HUSH MONEY <b>$' + wallet(g) + '</b></div>' +
      (o ? 'A' + (i + 1) + ' ' + o.name + ' · $' + price(g, o) + (short > 0 ? '<br>INSUFFICIENT FUNDS: need $' + short : '') : 'MACHINE EMPTY') + (o && blocked(g, o) ? '<br>' + blocked(g, o) : '') + (g.wave ? '' : '<br>Pick one to start.') + (o && g.ask === i ? '<br>Press CONFIRM to dispense.' : '') + '</div><div class="pad">' +
      [0, 1, 2, 3].map(n => key('sel:' + n, 'A' + (n + 1), n === i ? 'lit' : '', !g.stock[n])).join('') + '<span class="coin" aria-hidden="true">$</span></div><div class="keys">' +
      key('buy:' + i, g.ask === i ? 'CONFIRM' : 'BUY', 'buy', !o || short > 0 || !!blocked(g, o)) +
      key('lock:' + i, g.locked[i] ? 'UNLOCK' : 'LOCK', g.locked[i] ? 'amber' : '', !g.wave || !o) +
      key('roll', 'REROLL' + (g.wave ? ' $' + (3 + g.rolls * 3) : ''), '', !g.wave || wallet(g) < 3 + g.rolls * 3) +
      '</div></div><div class="plates" aria-hidden="true"><span class="maker">NO REFUNDS<br>NO APPEALS</span><span class="warn">DO NOT ROCK<br>OR TILT</span></div><div class="tray">PUSH</div><div class="feet"></div></div><div class="load"><b>LOADOUT · weapons ' + p.weapons.length + '/' + MAX + '</b>' +
      p.weapons.map((w, n) => '<p>' + CS.art[w.id] + CS.combat.WEAPONS[w.id].name + ' L' + (w.lv || 1) + (n ? key('sw:' + n, 'Sell $' + 15 * (w.lv || 1)) : '<span>starter</span>') + '</p>').join('') +
      (p.items || []).map((q, n) => '<p>' + CS.art[q.id] + q.name + key('si:' + n, 'Sell $' + Math.floor(q.price / 2)) + '</p>').join('') +
      (p.boons || []).map(id => '<p style="color:var(--vio)">' + CS.bossRewards[id][1] + '<span>' + CS.bossRewards[id][2] + '</span></p>').join('') +
      Object.keys(p.upgrades).map(id => '<p>' + CS.upgradeById(id).name + '<span>x' + p.upgrades[id] + '</span></p>').join('') +
      CS.gearActive(p).map(y => '<p style="color:#ffd84a">' + y.name + '<span>' + y.desc + '</span></p>').join('') +
      (g.wave ? key('next', 'START WAVE ' + (g.wave + 1), 'buy next') : '') + '</div>' + spec(g);
    box.style.display = 'block';
    fitPhone();
  }
  function dispense(n) {
    const from = box.querySelector && box.querySelector('[data-shop="sel:' + n + '"] svg');
    if (!from || !from.animate) return;
    const a = from.getBoundingClientRect(), t = box.querySelector('.tray').getBoundingClientRect(), el = from.cloneNode(true);
    el.setAttribute('class', 'drop'); el.style.left = a.left + 'px'; el.style.top = a.top + 'px';
    document.body.appendChild(el);
    el.animate([{ transform: 'none' }, { transform: 'translate(' + (t.left + t.width / 2 - a.left - 27) + 'px,' + (t.top - a.top) + 'px) rotate(160deg)' }], { duration: 550, easing: 'cubic-bezier(.5,0,1,.6)' }).onfinish = () => el.remove();
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-shop]'), g = CS.main.game;
    if (!b || !g || g.state !== 'shop') return;
    const [a, n] = b.dataset.shop.split(':'), i = +n, p = g.player;
    if (a === 'buy' && g.ask !== i) { g.ask = wallet(g) >= price(g, g.stock[i]) ? i : null; return draw(g); }
    g.ask = null;
    if (a === 'sel') g.sel = i;
    if (a === 'buy') { const q = g.stock[i]; if (q && wallet(g) >= price(g, q) && !blocked(g, q)) dispense(i); buy(g, i); if (g.state !== 'shop') return; }
    if (a === 'lock') g.locked[i] = g.locked[i] ? null : g.stock[i];
    if (a === 'roll' && wallet(g) >= 3 + g.rolls * 3) { g.spent += 3 + g.rolls++ * 3; roll(g); }
    if (a === 'sw' && i) { g.spent -= 15 * (p.weapons[i].lv || 1); p.weapons.splice(i, 1); }
    if (a === 'si') { g.spent -= Math.floor(p.items.splice(i, 1)[0].price / 2); p.recompute(); }
    if (a === 'next') { hide(); return begin(g); }
    draw(g);
  });
})(window.CS);
