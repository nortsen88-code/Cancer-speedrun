/* Boss rewards: instant payout plus a permanent-for-this-run bonus. Load after waves.js. */
(function (CS) {
  const R = {
    manager: ['The Middle Manager', 'Executive Efficiency', '+25% attack speed.', s => { s.atkSpeed *= 1.25; }],
    compliance: ['The Compliance Department', 'Regulatory Immunity', '+15% armor, +25 max HP.', s => { s.armor = Math.min(0.6, s.armor + 0.15); s.maxHp += 25; }],
    subject: ['Subject Zero', 'Mutagen Sample', '+20% damage.', s => { s.damage *= 1.2; }],
    shareholder: ['The Shareholder', 'Hostile Acquisition', '+30% damage, +10% critical chance.', s => { s.damage *= 1.3; s.crit += 0.1; }]
  };
  CS.bossRewards = R;
  const P = CS.Player.prototype, rc = P.recompute;
  P.recompute = function () {
    rc.call(this);
    const max = this.stats.maxHp;
    for (const id of this.boons || []) R[id][3](this.stats);
    /* rc clamps HP to the pre-bonus maximum, so restore what the bonus covered. */
    if (this.boonHp > this.hp) this.hp = Math.min(this.boonHp, this.stats.maxHp);
    this.boonHp = 0;
    this.baseMax = max;
  };
  const wrapped = P.recompute;
  P.recompute = function () { if (this.boons && this.boons.length) this.boonHp = this.hp; wrapped.call(this); };

  const box = document.createElement('div');
  box.id = 'boon';
  document.body.appendChild(box);
  const kill = CS.bosses.onKill;
  CS.bosses.onKill = function (g, e) {
    if (e.rewarded) return;
    e.rewarded = true;
    kill.call(this, g, e);
    const r = R[e.type], p = g.player, pay = 40 + 8 * (g.wave || 5);
    if (!r) return;
    g.run.coins += pay;
    (p.boons = p.boons || []).push(e.type);
    p.recompute();
    g.rewardUp = true;
    box.innerHTML = '<div><h2>BOSS TERMINATED</h2><p>' + r[0] + '</p><p><b>+$' + pay + ' HUSH MONEY</b></p><h3>' + r[1] + '</h3><p>' + r[2] + ' Lasts for this run.</p><button class="primary">COLLECT</button></div>';
    box.className = 'on';
    CS.sfx('chest');
  };
  box.addEventListener('click', ev => {
    const g = CS.main.game;
    if (!ev.target.closest('button') || !g) return;
    box.className = '';
    g.rewardUp = false;
    if (g.state === 'reward') g.state = 'running';
  });
  const up = CS.Game.prototype.update;
  CS.Game.prototype.update = function (dt, input) {
    if (!this.time && !this.rewardUp) box.className = '';
    up.call(this, dt, input);
    if (this.rewardUp && this.state === 'running' && !this.over) this.state = 'reward';
    if (this.over) box.className = '';
  };
})(window.CS);
