/* World data: rosters, sprites, behaviours, hazards, obstacles and floor art. Load after bosses.js, before game.js. */
(function (CS) {
  const TAU = Math.PI * 2, S = CS.sprites.defs, TYPES = CS.enemies.TYPES;
  const sp = (n, a, b) => { S[n] = [a.split(' '), b ? b.split(' ') : null]; };
  sp('w_drone', 'kk......kk .kkkkkkkk. ...kggk... ..kgrrgk.. ..kggggk.. ...kkkk...', '.kk....kk. .kkkkkkkk. ...kggk... ..kgrrgk.. ..kggggk.. ...kkkk...');
  sp('w_paper', '.kkkkkk. .kwwwwk. .kwkkwk. kkkkkkkk ktwwwwtk ktwccwtk kttttttk .kk..kk.');
  sp('w_chair', '..kkkk.. ..kbbk.. ..kbbk.. .kbbbbk. kkkkkkkk ...kk... .kkkkkk. .k.kk.k.');
  sp('w_valve', '..rrrr.. .r.kk.r. ..rrrr.. ...kk... .kggggk. kgnggngk kGGGGGGk .k.kk.k.');
  sp('w_fan', 'kkkkkkkkkk kgg.GGGGgk kg.gGG.Ggk kGGgkkg.Gk kG.gkkgGGk kgG.GGg.gk kgGGGG.ggk kkkkkkkkkk', 'kkkkkkkkkk kGGggggGGk kGGggggGGk kggGkkGggk kggGkkGggk kGGggggGGk kGGggggGGk kkkkkkkkkk');
  sp('w_soot', '..kkkk.. .kddddk. kdnddndk kddddddk .kdddkk. ..k..k..');
  sp('w_specimen', '...nn... ..nNNn.. .nwkNNn. nNNNNwkn nNNNNNNn .n.nn.n.', '........ ...nn... .nNNNNn. nwkNNwkn nNNNNNNn nn.nn.nn');
  sp('w_sentry', '...kk... ..kppk.. .kpwwpk. ..kppk.. ...gg... ..gggg.. .g.gg.g. g..gg..g');
  sp('w_petri', '..cccc.. .cppPpc. cpPppppc cppppPpc cpPppppc .cppPpc. ..cccc..');
  sp('w_guard', '..kkkk.. ..kssk.. .kkkkkk. bbkddrdk bbkddddk bbkddddk bb.kkkk. ...k..k.');
  sp('w_ticker', 'kkkkkkkkkk knnkkkrrkk kkknkrkkrk kkkkrkkkkk kkkkkkkkkk ....gg.... ..gggggg..');
  sp('w_aide', '..hhhh.. .hsssh.. .hksksh. ..ssss.. .rrwwrr. .rrwwrgg ..rrrrgg ..k..k..');
  sp('b_subject', '.....pppppp..... ...pp......pp... ..p...nnnn...p.. .p...nNNNNn...p. .p..nNwkNwkn..p. .p..nNNNNNNn..p. .p..nNkwkwNn..p. .p...nNNNNn...p. .p..n.nNNn.n..p. ..p..n.nn.n..p.. ..kkkkkkkkkkkk.. .kGGpGGppGGpGGk. .kkkkkkkkkkkkkk.');

  const T = (id, name, sprite, o) => { TYPES[id] = Object.assign({ name, sprite, hp: 30, speed: 40, dmg: 9, r: 6, money: 2, mass: 1, ai: 'chase', color: '#d9d6ea', unlock: 0, weight: 0 }, o); };
  T('drone', 'Security Drone', 'w_drone', { ai: 'drone', hp: 26, speed: 62, color: '#8a86a0' });
  T('paper', 'Paperwork Thrower', 'w_paper', { ai: 'lob', hp: 40, speed: 32, color: '#f4f1ff' });
  T('chair', 'Runaway Office Chair', 'w_chair', { ai: 'roll', hp: 55, speed: 110, dmg: 13, money: 3, mass: 2, color: '#4aa8ff' });
  T('valve', 'Steam Valve', 'w_valve', { ai: 'steam', hp: 60, speed: 34, money: 3, color: '#d9d6ea' });
  T('extractor', 'Extractor Fan', 'w_fan', { ai: 'suck', hp: 95, speed: 20, r: 8, money: 4, mass: 4, color: '#7dff5a' });
  T('soot', 'Soot Clog', 'w_soot', { ai: 'soot', hp: 34, speed: 58, color: '#4a4660' });
  T('specimen', 'Escaped Specimen', 'w_specimen', { ai: 'hop', hp: 42, speed: 40, dmg: 12, color: '#7dff5a' });
  T('sentry', 'Laser Calibrator', 'w_sentry', { ai: 'laser', hp: 70, speed: 26, money: 4, color: '#b45cff' });
  T('petri', 'Unsupervised Culture', 'w_petri', { ai: 'divide', hp: 48, speed: 30, money: 2, color: '#b45cff' });
  T('guard', 'Executive Security', 'w_guard', { ai: 'shield', hp: 120, speed: 36, dmg: 16, r: 8, money: 6, mass: 4, color: '#4aa8ff' });
  T('ticker', 'Stock Ticker', 'w_ticker', { ai: 'spiral', hp: 85, speed: 24, r: 7, money: 5, color: '#7dff5a' });
  T('aide', 'Executive Assistant', 'w_aide', { ai: 'heal', hp: 55, speed: 48, money: 5, color: '#ff3b5c' });

  const tele = (g, o) => g.tele.push(Object.assign({ t: 1.1, delay: 0, dmg: 9, color: '#ff3b5c', flash: 0.18 }, o));
  const keep = (e, c, dt, want) => { if (c.d > want + 20) c.move(e, c.dx, c.dy, c.sp, dt); else if (c.d < want - 30) c.move(e, -c.dx, -c.dy, c.sp, dt); };
  CS.AI = {
    drone(g, e, dt, c) { c.move(e, c.dx - (c.d < 120 ? c.dy * 1.6 : 0), c.dy + (c.d < 120 ? c.dx * 1.6 : 0), c.sp, dt); if (e.t <= 0 && c.d < 200) { e.t = 2.6; c.shoot(g, e.x, e.y, Math.atan2(c.dy, c.dx), 120, { dmg: e.dmg, from: 'A security drone' }); } },
    lob(g, e, dt, c) { keep(e, c, dt, 120); if (e.t <= 0 && c.d < 230) { e.t = 3.6; tele(g, { shape: 'circle', x: g.player.x, y: g.player.y, r: 28, color: '#f4f1ff', tape: 1.2 }); } },
    roll(g, e, dt) { if (e.t <= 0) { e.t = 1.8; e.ca = Math.atan2(g.player.y - e.y, g.player.x - e.x); } const v = e.speed * Math.max(0, e.t - 0.5); e.x += Math.cos(e.ca || 0) * v * dt; e.y += Math.sin(e.ca || 0) * v * dt; },
    steam(g, e, dt, c) { c.move(e, c.dx, c.dy, c.sp, dt); if (e.t <= 0 && c.d < 180) { e.t = 4; tele(g, { shape: 'circle', x: e.x, y: e.y, r: 46, t: 0.9, color: '#d9d6ea' }); } },
    suck(g, e, dt, c) { c.move(e, c.dx, c.dy, c.sp, dt); const p = g.player; if (c.d < 140 && p.dashT <= 0) { p.x -= c.dx / c.d * 32 * dt; p.y -= c.dy / c.d * 32 * dt; } },
    soot(g, e, dt, c) { c.move(e, c.dx, c.dy, c.sp, dt); if (c.d < 26 && e.t <= 0) { e.t = 3; tele(g, { shape: 'circle', x: e.x, y: e.y, r: 36, t: 0.7, dmg: 5, tape: 2, color: '#8a86a0' }); } },
    hop(g, e, dt, c) { if (e.t <= 0) { e.t = 1.3; e.ca = Math.atan2(c.dy, c.dx) + (g.rng() - 0.5) * 0.9; } if (e.t > 0.9) { e.x += Math.cos(e.ca) * 190 * dt; e.y += Math.sin(e.ca) * 190 * dt; } },
    laser(g, e, dt, c) { keep(e, c, dt, 140); if (e.t <= 0 && c.d < 250) { e.t = 4; tele(g, { shape: 'line', x: e.x, y: e.y, a: Math.atan2(c.dy, c.dx), len: 300, w: 14, t: 1, color: '#c677ff' }); } },
    divide(g, e, dt, c) { c.move(e, c.dx, c.dy, c.sp, dt); if (e.t <= 0) { e.t = 7; if (g.enemies.filter(o => o.type === 'petri').length < 10) CS.enemies.make(g, 'petri', e.x + 12, e.y); } },
    shield(g, e, dt, c) { e.armor = g.time % 5 < 2.5 ? 0.8 : 0; c.move(e, c.dx, c.dy, c.sp * (e.armor ? 0.5 : 1.3), dt); if (e.armor && e.t <= 0) { e.t = 0.6; g.ring(e.x, e.y, 14, '#4aa8ff'); } },
    spiral(g, e, dt, c) { keep(e, c, dt, 130); if (e.t <= 0 && c.d < 250) { e.t = 0.45; e.state = (e.state + 1) % 14; c.shoot(g, e.x, e.y, e.state * TAU / 14, 70, { dmg: e.dmg, from: 'A falling share price' }); } },
    heal(g, e, dt, c) { keep(e, c, dt, 150); if (e.t <= 0) { e.t = 3; g.ring(e.x, e.y, 70, '#ff3b5c'); for (const o of g.near(e.x, e.y, 70)) if (o !== e && !o.boss && !o.ally) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.25); } }
  };

  /* roster rows: [enemy, first wave, weight] */
  const rect = (g, x, y, w, h, c, o) => { g.fillStyle = o || '#05030a'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = c; g.fillRect(x, y, w, h); };
  const SPOTS = [[300, 250], [900, 250], [300, 650], [900, 650]];
  const W = (o) => o;
  CS.worlds = [
    W({ id: 'office', name: 'Lung Inc. Headquarters', desc: 'Open-plan cubicles, security drones and a manager who wants a word.', accent: '#8dff3f', mult: 1, coin: 1, bossHp: 3, boss: 'manager', elite: 'manager',
      roster: [['intern', 1, 30], ['drone', 2, 9], ['paper', 4, 8], ['chair', 6, 6], ['customer', 8, 8], ['focus', 10, 6], ['printer', 13, 3]],
      reward: 'Severance package: start every run with +$20.', lights: ['#7dff5a', '#4aa8ff', '#d9d6ea'], obstacles: [], hazard: 'Sprinkler tests',
      tick: g => tele(g, { shape: 'circle', x: g.player.x + (g.rng() - 0.5) * 120, y: g.player.y + (g.rng() - 0.5) * 120, r: 40, t: 1.4, dmg: 4, tape: 1.5, color: '#4aa8ff', label: 'SPRINKLER' }) }),
    W({ id: 'vent', name: 'The Ventilation Plant', desc: 'Duct runs, turbines and steam lines. The air here is billed by the breath.', accent: '#3ddc84', mult: 1.3, coin: 1.15, bossHp: 2, boss: 'compliance', elite: 'extractor',
      roster: [['soot', 1, 24], ['valve', 2, 12], ['intern', 1, 8], ['extractor', 6, 5], ['compliance', 10, 4], ['printer', 12, 3]],
      reward: 'Filtered lungs: +10 max HP on every run.', lights: ['#3ddc84', '#3ddc84', '#ffd84a'], obstacles: SPOTS, hazard: 'Pipe steam jets',
      tick: g => tele(g, { shape: 'line', x: 12, y: g.player.y + (g.rng() - 0.5) * 100, a: 0, len: g.W - 24, w: 30, t: 1.4, dmg: 12, color: '#d9d6ea', label: 'STEAM' }),
      paint(g, r) {
        for (let y = 90; y < 900; y += 180) { g.fillStyle = '#26332c'; g.fillRect(0, y, 1200, 14); g.fillStyle = '#3f5248'; g.fillRect(0, y + 2, 1200, 3); for (let x = 40; x < 1200; x += 160) rect(g, x, y - 3, 10, 20, '#4b5a50'); }
        for (let i = 0; i < 24; i++) { const x = 40 + r() * 1100 | 0, y = 40 + r() * 800 | 0; g.fillStyle = '#070b09'; g.fillRect(x, y, 40, 30); g.fillStyle = '#35443c'; for (let k = 3; k < 28; k += 6) g.fillRect(x + 3, y + k, 34, 2); }
      },
      block(g, x, y) { rect(g, x - 30, y - 30, 60, 60, '#2c3a33'); g.fillStyle = '#0a100d'; g.beginPath(); g.arc(x, y, 23, 0, TAU); g.fill(); g.fillStyle = '#6b7d71'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, 21, k * 1.57, k * 1.57 + 0.7); g.fill(); } } }),
    W({ id: 'lab', name: 'Research & Development', desc: 'Containment chambers under purple light. Several are already open.', accent: '#c677ff', mult: 1.65, coin: 1.3, bossHp: 1, boss: 'subject', elite: 'sentry',
      roster: [['specimen', 1, 26], ['petri', 3, 8], ['sentry', 6, 6], ['influencer', 9, 5], ['consultant', 12, 4]],
      reward: 'Stolen formula: +8% damage on every run.', lights: ['#b45cff', '#ff6ad5', '#b45cff'], obstacles: SPOTS.concat([[600, 180], [600, 720]]), hazard: 'Containment leaks',
      tick: g => { for (let i = 0; i < 3; i++) tele(g, { shape: 'circle', x: g.player.x + (g.rng() - 0.5) * 220, y: g.player.y + (g.rng() - 0.5) * 220, r: 30, t: 1.5, delay: i * 0.3, color: '#b45cff', label: i ? '' : 'LEAK' }); },
      paint(g, r) {
        g.fillStyle = 'rgba(180,92,255,.09)'; for (let x = 0; x < 1200; x += 96) g.fillRect(x, 0, 2, 900); for (let y = 0; y < 900; y += 96) g.fillRect(0, y, 1200, 2);
        for (let i = 0; i < 22; i++) { const x = 40 + r() * 1090 | 0, y = 50 + r() * 790 | 0; rect(g, x, y, 34, 22, '#2b2440'); g.fillStyle = r() < 0.5 ? '#7a3fb8' : '#8a1f35'; g.fillRect(x + 4, y + 4, 15, 10); g.fillStyle = '#d9d6ea'; g.fillRect(x + 23, y + 5 + (r() * 8 | 0), 8, 2); }
      },
      block(g, x, y) { rect(g, x - 22, y - 30, 44, 60, '#1d3030'); g.fillStyle = 'rgba(125,255,90,.35)'; g.fillRect(x - 16, y - 20, 32, 40); g.fillStyle = '#4c2470'; g.fillRect(x - 8, y - 6, 16, 18); g.fillStyle = '#b45cff'; g.fillRect(x - 22, y - 30, 44, 8); g.fillRect(x - 22, y + 24, 44, 6); } }),
    W({ id: 'tower', name: 'Executive Tower', desc: 'Marble, red carpet and private security. The Shareholder is in.', accent: '#ff3b5c', mult: 2, coin: 1.45, bossHp: 2, boss: 'shareholder', elite: 'guard',
      roster: [['lawyer', 1, 14], ['intern', 1, 12], ['guard', 3, 7], ['aide', 5, 5], ['ticker', 7, 6], ['brand', 10, 5], ['shareholder', 12, 5], ['consultant', 14, 4]],
      reward: 'Corner office: +6% move speed on every run.', lights: ['#ff3b5c', '#7dff5a', '#ffd84a'], obstacles: SPOTS.concat([[600, 200], [600, 700]]), hazard: 'Security laser sweeps',
      tick: g => { for (let i = -1; i < 2; i += 2) tele(g, { shape: 'line', x: g.player.x + i * 55, y: 16, a: Math.PI / 2, len: g.H - 30, w: 16, t: 1.2, dmg: 14, color: i < 0 ? '#ff3b5c' : '#7dff5a', label: i < 0 ? 'SECURITY SWEEP' : '' }); },
      paint(g, r) {
        g.fillStyle = 'rgba(8,4,8,.55)'; g.fillRect(0, 0, 1200, 900); g.fillStyle = '#3a0d18'; g.fillRect(520, 0, 160, 900); g.fillRect(0, 380, 1200, 140);
        g.fillStyle = '#a67c12'; for (const x of [520, 677]) g.fillRect(x, 0, 3, 900); for (const y of [380, 517]) g.fillRect(0, y, 1200, 3);
        for (let i = 0; i < 18; i++) { const x = 40 + r() * 1080 | 0, y = 50 + r() * 790 | 0; rect(g, x, y, 62, 26, '#3b2418'); g.fillStyle = '#ffd84a'; g.fillRect(x + 6, y + 6, 8, 3); g.fillStyle = '#d9d6ea'; g.fillRect(x + 36, y + 7, 14, 10); }
      },
      block(g, x, y) { rect(g, x - 24, y - 24, 48, 48, '#4a4048'); g.fillStyle = '#6a5c66'; g.fillRect(x - 24, y - 24, 48, 8); g.fillStyle = '#a67c12'; g.fillRect(x - 24, y + 14, 48, 4); g.fillStyle = '#8a8090'; for (let k = -16; k < 20; k += 12) g.fillRect(x + k, y - 14, 4, 26); } })
  ];
  CS.worldIndex = id => Math.max(0, CS.worlds.findIndex(w => w.id === id));
  CS.unlocked = i => i === 0 || !!CS.storage.data.worlds.done[CS.worlds[i - 1].id];
})(window.CS);
