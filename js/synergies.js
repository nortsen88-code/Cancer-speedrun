/* Gear synergies (weapons, items, upgrades). Re-checked live, so selling a part switches one off. */
(function (CS) {
  const C = CS.combat, W = C.WEAPONS, G = CS.Game.prototype;
  const base = id => Object.keys(W).find(k => W[k].evo && W[k].evo.to === id) || id;
  const owns = (p, need) => need.split('|').some(key => { const [t, id] = key.split(':');
    return t === 'w' ? p.weapons.some(w => base(w.id) === id) : t === 'i' ? (p.items || []).some(i => i.id === id) : !!p.upgrades[id]; });
  const label = need => need.split('|').map(key => { const [t, id] = key.split(':');
    return t === 'w' ? W[id].name : t === 'i' ? CS.ITEMS.find(i => i.id === id).name : CS.upgradeById(id).name; }).join(' or ');
  const list = CS.gearSynergies = [
    ['ricochet', 'Projectile', 'Return to Sender', 'Staples and Broken Printer shots ricochet once more.', 'w:stapler', 'i:brokenprinter'],
    ['triplicate', 'Projectile', 'In Triplicate', 'The printer turret fires three sheets. Side sheets deal half damage.', 'w:printer', 'w:stapler'],
    ['unmanned', 'Automated', 'Unmanned Floor', 'Printer and bot turret shots pierce one more enemy.', 'w:printer', 'u:bot'],
    ['demolition', 'Close range', 'Demolition Crew', 'Hammer-struck enemies take +35% damage for 3s.', 'w:hammer', 'w:drill'],
    ['wetshred', 'Close range', 'Wet Shredding', 'Saw Ring cuts slow enemies by 40% (20% on bosses).', 'w:mop', 'w:sawring'],
    ['goldstd', 'Critical hit', 'Gold Standard', 'Rivet and laser criticals burst into gold shrapnel.', 'w:pointer|w:rivet', 'i:gstapler'],
    ['collections', 'Economy', 'Collections Department', 'Invoice and Overdue kills have a 35% chance to drop $1.', 'w:invoice|w:overdue', 'i:case'],
    ['severance', 'Economy', 'Severance Withheld', 'HR Termination Device kills drop $1.', 'w:terminator', 'i:insurance'],
    ['labbrew', 'Experimental', 'Lab Brew', 'Coffee Launcher bursts leave a toxic puddle.', 'w:launcher', 'i:formula'],
    ['fumes', 'Experimental', 'Fume Hood Failure', 'Unapproved Formula explosions leave a slowing cloud.', 'i:formula', 'i:fish'],
    /* these four already work inside their weapons; listed here so they are tracked and shown */
    ['masterkey', 'Projectile', 'Master Key', 'Rivet Sniper pierces 3 more.', 'w:rivet', 'i:keycard'],
    ['packedlunch', 'Close range', 'Packed Lunch', 'Saw Ring cuts heal you.', 'w:sawring', 'i:lunchbox'],
    ['doubleshot', 'Area', 'Double Shot', 'Coffee Launcher bursts are 40% wider.', 'w:launcher', 'i:coffee'],
    ['broadcast', 'Precision', 'Broadcast', 'Fax Machine jumps 2 more times.', 'w:fax', 'i:idcard']
  ].map(([id, cat, name, desc, ...need]) => ({ id, cat, name, desc, need }));

  CS.gearSync = g => {
    const p = g.player, stats = CS.storage.data.stats;
    p.gear = {}; p.told = p.told || {};
    for (const y of list) {
      if (!y.need.every(n => owns(p, n))) { delete p.told[y.id]; continue; }
      p.gear[y.id] = true;
      if (g.state !== 'running' || p.told[y.id]) continue;
      p.told[y.id] = true; g.banner(y.name.toUpperCase(), y.desc);
      if (!stats.synergies['gear_' + y.id]) { stats.synergies['gear_' + y.id] = 1; CS.storage.save(); }
    }
  };
  const missing = (p, y) => y.need.filter(n => !owns(p, n));
  CS.gearActive = p => list.filter(y => p.gear && p.gear[y.id]);
  CS.gearNear = p => list.filter(y => missing(p, y).length === 1).map(y => y.name + ': add ' + label(missing(p, y)[0]));
  CS.gearCompletes = (p, o) => { const key = o.kind[0] + ':' + o.id;
    return list.find(y => { const m = missing(p, y); return m.length === 1 && m[0].split('|').includes(key); }); };
  CS.gearKnown = () => list.filter(y => CS.storage.data.stats.synergies['gear_' + y.id]);

  const update = G.update;
  G.update = function (dt, input) { update.call(this, dt, input); if (!this.over) CS.gearSync(this); };
  const on = (g, id) => !!(g.player.gear && g.player.gear[id]);

  const move = C.updateProjectiles;
  C.updateProjectiles = (g, dt) => {
    for (const q of g.projs.slice()) {
      if (q.syn) continue;
      q.syn = true;
      if (on(g, 'ricochet') && /^(Industrial Stapler|Nail Gun Barrage|Broken Printer)$/.test(q.source)) q.bounce++;
      if (on(g, 'unmanned') && /^(Office Printer|Automation Bot)$/.test(q.source)) q.pierce++;
      if (on(g, 'triplicate') && q.source === 'Office Printer') for (const a of [-0.3, 0.3])
        g.projs.push(Object.assign({}, q, { vx: q.vx * Math.cos(a) - q.vy * Math.sin(a), vy: q.vx * Math.sin(a) + q.vy * Math.cos(a), dmg: q.dmg / 2, hit: new Set() }));
    }
    move(g, dt);
  };
  const boom = C.explode;
  C.explode = (g, x, y, r, dmg, source, color) => {
    boom(g, x, y, r, dmg, source, color);
    const zone = (t, d, slow) => g.zones.push({ x, y, r: r * 0.8, t, tick: 0, dmg: d, slow, color: '#8dff3f', source });
    if (source === 'Coffee Launcher' && on(g, 'labbrew')) zone(2, 5, 0.25);
    if (source === 'Unapproved Formula' && on(g, 'fumes')) zone(2.5, 3, 0.45);
  };
  const onHit = CS.onHit, onKill = CS.onKill;
  CS.onHit = (g, e, crit, source) => {
    if (onHit) onHit(g, e, crit, source);
    if (source === 'Pneumatic Hammer' && on(g, 'demolition')) e.marked = 3;
    if (source === 'Saw Ring' && on(g, 'wetshred')) { e.slowT = 0.5; e.slow = e.boss ? 0.2 : Math.max(e.slow, 0.4); }
    if (crit && /^(Rivet Sniper|Laser Pointer)$/.test(source) && on(g, 'goldstd') && !(g.goldAt > g.time)) {
      g.goldAt = g.time + 0.35; C.explode(g, e.x, e.y, 24, 9, 'Gold Standard', '#ffd84a');
    }
  };
  CS.onKill = (g, e, source) => {
    if (onKill) onKill(g, e, source);
    if (on(g, 'collections') && /^(Returning Invoices|Overdue Invoice)$/.test(source) && g.rng() < 0.35) g.drop('coin', e.x, e.y, 1);
    if (on(g, 'severance') && source === 'HR Termination Device') g.drop('coin', e.x, e.y, 1);
  };
})(window.CS);
