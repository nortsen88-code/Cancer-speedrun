/* Event pacing (fit the wave, keep contracts) plus the missing event kinds. Loads after eventlist.js. */
(function (CS) {
  const E = CS.events, G = CS.Game.prototype, give = E.give;
  const out = (title, line, ...lines) => ({ title, line, lines });
  const mod = (g, label, fx, good) => E.addMod(g, 'ev_now', { label, fx, good, own: true });

  /* Only offer what can finish before the wave does. Choice events may open a challenge, so they need 25s. */
  const eligible = E.eligible;
  E.eligible = g => eligible(g).filter(d => g.waveLeft === undefined || g.waveLeft >= (d.span || 25));

  /* At most one early event per wave: none in wave 1, never two quiet waves in a row. */
  const update = G.update;
  G.update = function (dt, input) {
    const ev = this.ev;
    if (ev && this.state === 'running' && this.wave && ev.seen !== this.wave) {
      ev.seen = this.wave;
      const want = this.wave > 1 && (ev.quiet || this.rng() < 0.65);
      ev.quiet = !want; ev.next = want ? 2 + this.rng() * 2 : 999;
    }
    update.call(this, dt, input);
  };
  /* A wave ending used to wipe contracts and lasting effects. Only the running event's own effects go now. */
  const abort = E.abort;
  E.abort = g => {
    const keep = Object.values((g.ev && g.ev.mods) || {}).filter(m => !m.own);
    abort(g);
    if (g.ev && !g.over) { for (const m of keep) g.ev.mods[m.id] = m; E.refresh(g); }
  };

  E.add({ id: 'appreciation', cat: 'perk', name: 'Employee Appreciation Day', rarity: 'uncommon', cooldown: 200, duration: 16, span: 20,
    who: 'Management', desc: ['You are valued. The valuation is temporary.', 'There is cake. Legal has approved looking at it.'],
    notice: 'Appreciation expires without notice.',
    terms: () => ({ effect: '16s: +25% damage and speed, triple pickup range.', reward: 'Heal 25%.' }),
    start: g => mod(g, 'Appreciated: stronger and faster', { damage: 1.25, speed: 1.25, pickup: 3 }, true),
    objective: () => 'Enjoy it while it lasts',
    reward: g => out('Appreciation concluded', 'Please return the good feelings to reception.', give.heal(g, 0.25)) });

  E.add({ id: 'audit', cat: 'encounter', name: 'Surprise Audit', rarity: 'common', cooldown: 190, span: 0,
    who: 'The Auditor', desc: ['"Your numbers are very interesting. None of them are real."'],
    notice: 'The audit is random. You were selected on purpose.',
    choices: () => [
      { label: 'Pay the settlement', gain: 'Nothing happens to you.', cost: 'Lose 30% of your Hush Money.', line: '"Pleasure doing paperwork."',
        run: g => [E.fine(g, 0.3)] },
      { label: 'Contest the findings', gain: 'Survive 18s: $25.', cost: 'More staff, and they hit 25% harder.',
        run: (g, a) => { E.challenge(g, a, { duration: 18, start: g => mod(g, 'Under audit', { spawn: 1.4, hurt: 1.25 }), objective: () => 'Survive the audit',
          reward: g => out('Audit dismissed', 'The evidence was also shredded.', give.coins(g, 25)) }); return []; } },
      { label: 'Cook the books', gain: '+$20 now.', cost: '30s: you take 30% more damage.', line: '"Delicious. Illegal, but delicious."',
        run: g => { E.addMod(g, 'cooked', { label: 'Cooked books: take +30% damage', t: 30, fx: { hurt: 1.3 } }); return [give.coins(g, 20), '30% more damage taken for 30s']; } }
    ] });

  /* one event that only happens in each world */
  const local = (world, id, name, desc, label, fx) => E.add({ id, cat: 'world', name, rarity: 'common', cooldown: 180, duration: 16, span: 20,
    who: 'Building Notice', desc: [desc], notice: 'Local conditions apply.', when: g => g.world.id === world,
    terms: () => ({ effect: '16s: ' + label + '.', reward: 'Survive: $10.' }),
    start: g => mod(g, name + ': ' + label, fx), objective: () => 'Ride it out',
    reward: g => out(name + ' is over', 'Nobody will be held accountable.', give.coins(g, 10)) });
  local('office', 'replyall', 'Reply-All Storm', 'Someone has emailed everyone. Everyone is replying in person.', 'more staff, double pickup range', { spawn: 1.5, pickup: 2 });
  local('vent', 'filter', 'Clogged Filters', 'The air is thick enough to invoice.', 'you move 20% slower, staff 10% slower', { speed: 0.8, enemySpeed: 0.9 });
  local('lab', 'trial', 'Unapproved Human Trial', 'Congratulations on volunteering.', '+30% damage, take 30% more', { damage: 1.3, hurt: 1.3 });
  local('tower', 'visit', 'Shareholder Visit', 'Smile. The floor is being valued.', 'staff hit 20% harder, money +50%', { hurt: 1.2, xp: 1.5 });
})(window.CS);
