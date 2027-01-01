/* Title screen. Replaces CS.ui.menu; load after eventui.js and before main.js. The scene behind it is drawn by desk.js. */
(function (CS) {
  const MSG = ['Your health is our secondary priority.', 'Employee satisfaction: within acceptable parameters.', 'Productivity is temporary. Corporate profit is forever.',
    'Your insurance claim has been automatically denied.', 'Breathing on company time will be invoiced.', 'The exit interview is now mandatory on entry.',
    'Congratulations. Your position has been eliminated in advance.', 'Please do not bleed on leased equipment.'];
  const orig = CS.ui.menu, still = matchMedia('(prefers-reduced-motion: reduce)');
  let n = Math.random() * MSG.length | 0;
  CS.ui.menu = function () {
    orig.call(this);
    const o = document.getElementById('overlay'), logo = o.querySelector('h1').innerHTML, d = CS.storage.data, s = d.stats;
    const c = CS.characterById(d.last.char), weapon = CS.combat.WEAPONS[c.weapon], open = CS.characters.filter(x => CS.isUnlocked(x)).length;
    const b = (act, label, tag, cls) => '<button data-act="' + act + '" class="' + (cls || '') + '"><span>' + label + '</span><small>' + tag + '</small></button>';
    const row = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';
    o.innerHTML = '<main class="tm"><h1 aria-label="Cancer Speedrun">' + logo + '</h1>' +
      '<section class="station" aria-label="Employee file"><p class="memo" role="status">' + MSG[n] + '</p><div class="bay" aria-hidden="true"></div>' +
      '<div class="term"><p class="who"><small>On shift</small><b>' + c.name + '</b><span>' + (weapon ? weapon.name : '') + '</span></p>' +
      '<dl>' + row('Best wave', s.bestWave || '—') + row('Finished runs', s.runs) + row('Wins', s.wins) + '</dl></div></section>' +
      '<nav>' + (CS.main.held ? b('continue', 'Continue', 'Wave ' + CS.main.held.wave, 'main') : '') +
      b('worlds', 'New run', c.name, 'main') + b('chars', 'Character select', open + '/' + CS.characters.length) +
      b('drawer', 'Collection / Unlocks', 'Drawer') + b('records', 'Statistics', 'File') + b('settings', 'Settings', 'Sys') + '</nav></main>';
    o.className = 'open title'; o.scrollTop = 0;
    const first = o.querySelector('nav button');
    if (first) { first.classList.add('sel'); if (!CS.touch.active) first.focus({ preventScroll: true }); }
  };
  setInterval(() => { const m = document.querySelector('.memo'); if (m && !still.matches) m.textContent = MSG[n = (n + 1) % MSG.length]; }, 9000);
})(window.CS);
