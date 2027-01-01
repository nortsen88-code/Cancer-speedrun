/* Title screen. Replaces CS.ui.menu; load after eventui.js and before main.js. */
(function (CS) {
  const MSG = ['Your health is our secondary priority.', 'Employee satisfaction: within acceptable parameters.', 'Productivity is temporary. Corporate profit is forever.',
    'Your insurance claim has been automatically denied.', 'Breathing on company time will be invoiced.', 'The exit interview is now mandatory on entry.',
    'Congratulations. Your position has been eliminated in advance.', 'Please do not bleed on leased equipment.'];
  const orig = CS.ui.menu;
  let n = Math.random() * MSG.length | 0;
  CS.ui.menu = function () {
    orig.call(this);
    const o = document.getElementById('overlay'), logo = o.querySelector('h1').innerHTML, d = CS.storage.data, s = d.stats;
    const c = CS.characterById(d.last.char), open = CS.characters.filter(x => CS.isUnlocked(x)).length;
    const b = (act, label, tag, cls) => '<button data-act="' + act + '" class="' + (cls || '') + '"><i>' + CS.art[{ continue: 'overtime', worlds: 'stapler', chars: 'idcard', drawer: 'case', records: 'handbook', settings: 'keycard' }[act]] + '</i><span>' + label + '</span><small>' + tag + '</small></button>';
    o.innerHTML = '<main class="tm"><div class="brand"><b>LUNG INC.</b><span>LUNG.OS · RECRUITMENT TERMINAL</span></div><div class="haz"></div>' +
      '<h1 aria-label="Cancer Speedrun">' + logo + '</h1><p class="warn">⚠ HAZARDOUS WORKPLACE · 20-WAVE CONTRACT</p>' +
      '<nav>' + (CS.main.held ? b('continue', 'CONTINUE', 'WAVE ' + CS.main.held.wave, 'main') : '') +
      b('worlds', 'NEW RUN', c.name.toUpperCase(), 'main') + b('chars', 'CHARACTER SELECT', open + '/' + CS.characters.length) +
      b('drawer', 'COLLECTION / UNLOCKS', 'DRAWER') + b('records', 'STATISTICS', 'FILE') + b('settings', 'SETTINGS', 'SYS') + '</nav>' +
      '<dl><div><dt>Best wave</dt><dd>' + (s.bestWave || '—') + '</dd></div><div><dt>Finished runs</dt><dd>' + s.runs + '</dd></div><div><dt>Wins</dt><dd>' + s.wins + '</dd></div></dl>' +
      '<p class="memo" role="status">' + MSG[n] + '</p></main>';
    o.className = 'open title';
    const first = o.querySelector('nav button'); if (first && !CS.touch.active) first.focus({ preventScroll: true });
  };
  setInterval(() => { const m = document.querySelector('.memo'); if (m) m.textContent = MSG[n = (n + 1) % MSG.length]; }, 6000);
})(window.CS);
