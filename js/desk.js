/* Title scene: one pixel CRT on a dark desk behind the existing menus. Presentation only. */
(function (CS) {
  const $ = id => document.getElementById(id), K = '#0b0812', root = document.documentElement.style;
  const cv = document.createElement('canvas'); cv.id = 'desk'; cv.setAttribute('aria-hidden', 'true');
  const glass = document.createElement('div'); glass.id = 'glass'; glass.setAttribute('aria-hidden', 'true');
  $('overlay').after(cv, glass);
  const x = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  /* Hovered option: a line from management. */
  const MOOD = { worlds: 'Clock in. Nobody has clocked out.', continue: 'Your shift never ended.', chars: 'Choose who takes the blame.',
    drawer: 'All contents are company property.', records: 'HR has been taking notes.', settings: 'Adjust your discomfort.' };
  let P, W, H, L, t = 0;
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  /* Outlined block with a lit top and shaded base, like the sprites. */
  const B = (a, b, w, h, c, hi, lo) => { R(a, b, w, h, K); R(a + 1, b + 1, w - 2, h - 2, c); R(a + 1, b + 1, w - 2, 1, hi); R(a + 1, b + h - 2, w - 2, 1, lo); };

  function layout() {
    P = Math.max(2, Math.floor(Math.min(innerWidth / 106, innerHeight / 190)));
    W = cv.width = Math.ceil(innerWidth / P); H = cv.height = Math.ceil(innerHeight / P);
    cv.style.width = W * P + 'px'; cv.style.height = H * P + 'px';
    const vw = Math.floor(innerWidth / P), vh = Math.floor(innerHeight / P);
    const sh = Math.min(vh - 50, Math.round(560 / P)), mw = Math.min(vw - 4, Math.max(101, Math.round(sh * 1.25)));
    const mh = sh + 20, mx = (vw - mw) >> 1, my = Math.max(3, Math.round((vh - mh - 24) * 0.5) + 3);
    L = { mx, my, mw, mh, dy: my + mh + 5 };
    const v = { sx: mx + 3, sy: my + 3, sw: mw - 6, sh, by: my + sh + 6 };
    for (const k in v) root.setProperty('--' + k, v[k] * P + 'px');
    root.setProperty('--br', innerWidth - (mx + mw - 5) * P + 'px');
    root.setProperty('--p', P + 'px');
    root.setProperty('--logo', mw >= 112 && sh * P >= 480 ? 3 : 2);
    draw();
  }

  function draw() {
    if (!$('hud').hidden) return;
    const { mx, my, mw, mh, dy } = L, cx = mx + (mw >> 1), dim = !still.matches && t % 61 < 3 && t % 2;
    x.imageSmoothingEnabled = false;
    R(0, 0, W, H, '#100d1a');
    /* the only light in the room: the screen, in stepped bands */
    x.globalAlpha = dim ? 0.015 : 0.03; for (let i = 4; i; i--) R(mx - i * 5, my - i * 5, mw + i * 10, mh + i * 10, '#8a86a0'); x.globalAlpha = 1;
    R(0, dy, W, H - dy, '#191423'); R(0, dy, W, 1, '#4a4660'); R(0, dy + 1, W, 1, K);
    x.globalAlpha = 0.07; for (let i = 0; i < 3; i++) R(mx + i * 8, dy + 2, mw - i * 16, 7 + i * 6, '#d9d6ea'); x.globalAlpha = 1;
    B(cx - 11, my + mh - 1, 22, 5, '#4a4660', '#8a86a0', '#2a2638');
    B(cx - 22, dy - 2, 44, 6, '#4a4660', '#8a86a0', '#2a2638');
    B(mx, my, mw, mh, '#8a86a0', '#d9d6ea', '#4a4660');
    R(mx + 2, my + 2, mw - 4, mh - 17, K);
    const cy = my + mh - 10;
    for (let i = 0; i < 8; i++) R(mx + 6 + i * 3, cy, 1, 5, '#4a4660');
    R(mx + 33, cy + 2, 2, 2, t % 20 < 17 ? '#7dff5a' : '#2a7a36');
    /* one mug, still warm */
    const ux = Math.min(W - 14, mx + mw - 14), uy = dy + 5;
    CS.drawIcon(x, 'coffee', ux, uy);
    if (!still.matches) for (let i = 0; i < 2; i++) R(ux + 3 + ((t + i) % 2), uy - 1 - ((t + i * 4) % 7), 1, 2, '#4a4660');
  }

  document.addEventListener('pointerover', mood); document.addEventListener('focusin', mood);
  function mood(e) {
    const b = e.target.closest && e.target.closest('.tm nav button'); if (!b) return;
    const m = MOOD[b.dataset.act], memo = document.querySelector('.memo');
    if (m && memo) memo.textContent = m;
  }

  /* Boot log before a deployment. Holds the click, then replays it so main.js starts the run as before. */
  const BOOT = [['MEMORY 640K', 'OK'], ['PULSE', 'WEAK'], ['OVERTIME', 'UNPAID'], ['HEALTH PLAN', 'NONE'], ['RIGHTS', 'WAIVED']];
  let boot = null, pass = false;
  document.addEventListener('click', e => {
    if (pass) return;
    if (boot) { e.stopPropagation(); if (boot.el.contains(e.target)) boot.go(); return; }
    const b = e.target.closest('[data-act^="deploy:"]'); if (!b || b.disabled) return;
    e.stopPropagation();
    const el = document.createElement('button'); el.id = 'bootlog';
    el.innerHTML = '<span>LUNG.OS V9.8</span>' + BOOT.map((m, i) => '<span style="animation-delay:' + (i + 1) * 0.28 + 's">' + m[0] + '<em>' + m[1] + '</em></span>').join('') +
      '<span style="animation-delay:1.8s">CLOCKING IN...</span><small>TAP TO SKIP</small>';
    const go = () => { clearTimeout(timer); el.remove(); boot = null; pass = true; b.click(); pass = false; };
    const timer = setTimeout(go, 2300);
    boot = { el, go }; document.body.appendChild(el); el.focus();
  }, true);

  addEventListener('resize', layout);
  setInterval(() => { if (!still.matches) t++; draw(); }, 140);
  layout();
})(window.CS);
