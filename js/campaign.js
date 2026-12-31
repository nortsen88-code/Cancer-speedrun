/* Campaign rules and screens. Load after title.js, before main.js. */
(function (CS) {
  const G = CS.Game.prototype, data = () => CS.storage.data.worlds;
  const best = g => { const b = data().best, id = g.world.id; if ((g.wave || 0) > (b[id] || 0)) { b[id] = g.wave; CS.storage.save(); } };

  const pick = G.pickType;
  G.pickType = function () {
    const list = this.world.roster.filter(r => r[1] <= (this.wave || 1));
    let n = this.rng() * list.reduce((a, r) => a + r[2], 0);
    return (list.find(r => (n -= r[2]) <= 0) || list[0])[0];
  };
  const update = G.update;
  G.update = function (dt, input) {
    update.call(this, dt, input);
    if (this.over || this.state !== 'running') return best(this);
    if (this.wave > 1 && this.wave < 20 && (this.hazardT = (this.hazardT === undefined ? 8 : this.hazardT) - dt) <= 0) { this.hazardT = Math.max(6, 13 - this.wave * 0.35); this.world.tick(this); }
    for (const o of this.world.obstacles) for (const q of [this.player, ...this.enemies]) {
      if (q.boss) continue;
      const dx = q.x - o[0], dy = q.y - o[1], d = Math.hypot(dx, dy) || 1, min = 26 + q.r;
      if (d < min) { q.x = o[0] + dx / d * min; q.y = o[1] + dy / d * min; }
    }
  };
  const end = G.end;
  G.end = function (victory) {
    if (this.over) return;
    best(this);
    if (victory) { this.firstClear = !data().done[this.world.id]; data().done[this.world.id] = true; CS.storage.data.stats.wins++; CS.storage.data.achievements['Cleared: ' + this.world.name] = true; CS.storage.save(); }
    end.call(this, victory);
  };
  const kill = CS.bosses.onKill;
  CS.bosses.onKill = function (g, e) {
    kill.call(this, g, e);
    if (g.wave >= 20 && e.type === g.world.boss) { g.rewardUp = false; document.getElementById('boon').className = ''; g.end(true); }
  };
  const P = CS.Player.prototype, rc = P.recompute;
  P.recompute = function () {
    rc.call(this);
    const d = data().done, s = this.stats;
    if (d.vent) s.maxHp += 10;
    if (d.lab) s.damage *= 1.08;
    if (d.tower) s.speed *= 1.06;
  };

  const showEnd = CS.ui.showEnd;
  CS.ui.showEnd = function (g) {
    showEnd.call(this, g);
    const o = document.getElementById('overlay'), i = CS.worldIndex(g.world.id), next = CS.worlds[i + 1];
    if (g.victory) {
      o.querySelector('h2').textContent = next ? 'World cleared' : 'Campaign complete';
      o.querySelector('.warn').textContent = g.world.name + ': ' + CS.bosses.DEFS[g.world.boss].name + ' terminated.';
      o.querySelector('.warn').insertAdjacentHTML('afterend', '<p><b>' + (g.firstClear ? 'Unlocked: ' + (next ? next.name : 'every department') + '<br>' : 'Already on file. ') + g.world.reward + '</b></p>');
    }
    o.querySelector('[data-act="start"]').insertAdjacentHTML('beforebegin', '<button class="primary big" data-act="worlds">Deployment terminal</button>');
  };
  CS.ui.worlds = function () {
    this.reset(); document.getElementById('hud').hidden = true; document.getElementById('boss').hidden = true; document.body.classList.remove('boss');
    const d = data(), o = document.getElementById('overlay');
    o.innerHTML = '<main class="dep"><header><b>LUNG INC.</b> Deployment terminal</header><div class="grid">' + CS.worlds.map((w, i) => {
      const open = CS.unlocked(i), done = d.done[w.id], B = CS.bosses.DEFS[w.boss];
      return '<button class="site ' + w.id + (done ? ' done' : '') + '" style="--c:' + w.accent + '" data-act="deploy:' + w.id + '"' + (open ? '' : ' disabled') + '><canvas width="200" height="56" data-art="' + i + '"></canvas>' +
        '<strong>' + (i + 1) + '. ' + w.name + '</strong><em>' + (done ? '✔ Completed' : open ? 'Open for deployment' : '🔒 Locked: clear ' + CS.worlds[i - 1].name) + '</em>' +
        '<span>' + w.desc + '</span><span>Boss: ' + B.name + '<br>Hazard: ' + w.hazard + '<br>Best wave: ' + (d.best[w.id] || 0) + ' / 20<br>' + w.reward + '</span></button>';
    }).join('') + '</div><button data-act="menu">Back to reception</button></main>';
    o.className = 'open title'; o.scrollTop = 0;
    o.querySelectorAll('[data-art]').forEach(c => {
      const w = CS.worlds[+c.dataset.art], x = c.getContext('2d');
      x.imageSmoothingEnabled = false; x.fillStyle = '#0b0d12'; x.fillRect(0, 0, 200, 56);
      x.fillStyle = w.accent; x.globalAlpha = 0.25; for (let i = 0; i < 200; i += 25) x.fillRect(i, 6, 3, 50); x.globalAlpha = 1;
      CS.sprites.draw(x, CS.bosses.DEFS[w.boss].sprite, 100, 30, { scale: 2.4 });
      w.roster.slice(0, 4).forEach((r, i) => CS.sprites.draw(x, CS.enemies.TYPES[r[0]].sprite, [22, 52, 148, 178][i], 40, { scale: 1.6 }));
    });
  };
})(window.CS);
