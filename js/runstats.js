/* End-of-run file: damage by weapon, synergies, encounters, achievements and a build title. Records only. */
(function (CS) {
  const G = CS.Game.prototype, W = CS.combat.WEAPONS;
  const family = id => Object.keys(W).find(k => W[k].evo && W[k].evo.to === id) || id;
  /* damage is logged under attack names; most match the weapon's name */
  const source = {};
  for (const id in W) source[W[id].name] = family(id);
  Object.assign(source, { 'Floor Buffer': 'mop' });
  const got = () => Object.keys(CS.storage.data.achievements || {}).filter(k => CS.storage.data.achievements[k]);
  const hires = () => Object.keys((CS.storage.data.r || {}).got || {});
  const log = g => g.log || (g.log = { ach: got(), hires: hires(), held: {}, gear: {}, events: {}, met: {} });

  function note(g) {
    const l = log(g), p = g.player;
    for (const w of p.weapons) l.held[family(w.id)] = W[w.id].name;
    for (const id in p.gear || {}) l.gear[id] = true;
    if (g.ev && g.ev.active) l.events[g.ev.active.id] = true;
    for (const e of g.enemies) if (e.type === 'goldintern' || e.type === 'nightaudit') l.met[e.type] = l.met[e.type] || 'met';
  }
  const update = G.update;
  G.update = function (dt, input) { log(this); update.call(this, dt, input); note(this); };
  const onKill = CS.onKill;
  CS.onKill = (g, e, src) => { if (onKill) onKill(g, e, src); if (e.type === 'goldintern' || e.type === 'nightaudit') log(g).met[e.type] = 'beaten'; };

  const ADJ = { gstapler: 'Gold-Plated', coffee: 'Overcaffeinated', brokenprinter: 'Out-of-Toner', keycard: 'Trespassing', insurance: 'Fully Insured', formula: 'Unlicensed', fish: 'Foul-Smelling', lunchbox: 'Well-Fed', idcard: 'Badge-Wearing', case: 'Executive' };
  const MOOD = { 'Critical damage': 'Nitpicking', 'Area control': 'Open-Plan', 'Defensive survival': 'Unfireable', 'High mobility': 'Restless', 'Summoning and automation': 'Self-Delegating' };
  const JOB = { stapler: 'Stapler Enthusiast', mop: 'Custodian', invoice: 'Debt Collector', binders: 'Archivist', citation: 'Safety Zealot', rivet: 'Contractor', sawring: 'Hazard', launcher: 'Barista', fax: 'Fax Evangelist', hammer: 'Demolitionist', printer: 'Print Manager', drill: 'Dentist', pointer: 'Presenter', overdue: 'Bailiff', terminator: 'Head of HR' };

  const summary = CS.runSummary = g => {
    note(g);
    const l = log(g), p = g.player, by = {};
    let other = 0;
    for (const [name, n] of Object.entries(g.run.damageBy)) { const id = source[name]; if (id) by[id] = (by[id] || 0) + n; else other += n; }
    const weapons = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, name: l.held[id] || W[id].name, dmg: Math.round(n) }));
    const synergies = CS.synergies.filter(y => p.synergies[y.id]).concat(CS.gearSynergies.filter(y => l.gear[y.id])).map(y => y.name);
    const encounters = [];
    for (const k of g.run.bossKinds) encounters.push('Boss down: ' + CS.bosses.DEFS[k].name);
    if (l.met.nightaudit) encounters.push('The Night Auditor: ' + l.met.nightaudit);
    if (l.met.goldintern) encounters.push('Golden Intern: ' + (l.met.goldintern === 'beaten' ? 'caught' : 'got away'));
    encounters.push(...(g.run.shifts || []));
    for (const id in l.events) { const d = CS.events.byId(id); if (d) encounters.push(d.name); }
    const achievements = got().filter(a => !l.ach.includes(a)).concat(hires().filter(h => !l.hires.includes(h)).map(h => 'Hired: ' + (CS.characterById(h) || { name: h }).name));
    const item = (p.items || []).find(i => ADJ[i.id]);
    const top = weapons[0] ? weapons[0].id : family(p.weapons[0].id);
    const title = (item ? ADJ[item.id] : MOOD[CS.archetype(p).name] || 'Unpaid') + ' ' + (JOB[top] || 'Temp') + (synergies.length >= 3 ? ' of Questionable Synergy' : '');
    return { title, weapons, other: Math.round(other), synergies, encounters, achievements };
  };

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const list = (head, x) => '<h3>' + head + '</h3><p class="mute">' + (x.map(esc).join('<br>') || 'None this run') + '</p>';
  const showEnd = CS.ui.showEnd;
  CS.ui.showEnd = function (g) {
    showEnd.call(this, g);
    const s = summary(g), total = s.weapons.reduce((n, w) => n + w.dmg, s.other) || 1;
    const bar = (name, n, tag) => '<div style="margin:6px 0;text-align:left"><div style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(name) + (tag || '') + '</span><span>' + n + ' · ' + Math.round(n / total * 100) + '%</span></div>' +
      '<div style="height:6px;background:#1c1830"><div style="height:6px;background:#7dff5a;width:' + (n / total * 100).toFixed(1) + '%"></div></div></div>';
    const html = '<section class="runfile"><p style="color:#ffd84a"><b>' + esc(s.title) + '</b></p><h3>Damage by weapon</h3>' +
      (s.weapons.map((w, i) => bar(w.name, w.dmg, i ? '' : ' ★ strongest')).join('') || '<p class="mute">No weapon damage</p>') +
      (s.other ? bar('Upgrades, items and allies', s.other) : '') +
      list('Synergies', s.synergies) + list('Encounters', s.encounters) + list('New achievements', s.achievements) + '</section>';
    const first = document.querySelector('#overlay button');
    if (first) first.insertAdjacentHTML('beforebegin', html);
  };
})(window.CS);
