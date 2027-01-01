/* Title scene "Your Desk, 2:47 AM": one pixel canvas behind the existing menus. Presentation only. */
(function (CS) {
  const $ = id => document.getElementById(id), K = '#0b0812', root = document.documentElement.style;
  const cv = document.createElement('canvas'); cv.id = 'desk'; cv.setAttribute('aria-hidden', 'true');
  const glass = document.createElement('div'); glass.id = 'glass'; glass.setAttribute('aria-hidden', 'true');
  $('overlay').after(cv, glass);
  const x = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  /* Hovered option: screen light colour and a line from management. */
  const MOOD = { worlds: ['#ff3b5c', 'Clock in. Nobody has clocked out.'], continue: ['#ff3b5c', 'Your shift never ended.'],
    chars: ['#ffd84a', 'Choose who takes the blame.'], drawer: ['#b45cff', 'Everything in the drawer is company property.'],
    records: ['#4aa8ff', 'Your file is longer than your life expectancy.'], settings: ['#7dff5a', 'Adjust your discomfort.'] };
  let P, W, H, L, light = '#4aa8ff', t = 0;
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  /* Outlined block with a lit top and shaded base, like the sprites. */
  const B = (a, b, w, h, c, hi, lo) => { R(a, b, w, h, K); R(a + 1, b + 1, w - 2, h - 2, c); R(a + 1, b + 1, w - 2, 1, hi); R(a + 1, b + h - 2, w - 2, 1, lo); };
  const text = (s, a, b, c) => CS.pixelText(x, s, a, b, c);

  function layout() {
    P = Math.max(2, Math.floor(Math.min(innerWidth / 106, innerHeight / 190)));
    W = cv.width = Math.ceil(innerWidth / P); H = cv.height = Math.ceil(innerHeight / P);
    cv.style.width = W * P + 'px'; cv.style.height = H * P + 'px';
    const wide = W > H, dy = H - (wide ? 34 : H < 230 ? 58 : 62), mx = wide ? Math.round(W * 0.06) : 2, mw = wide ? Math.round(W * 0.56) : W - 4, my = wide ? 5 : H < 230 ? 17 : 19;
    L = { wide, dy, mx, my, mw, mh: dy - 3 - my };
    const s = { sx: mx + 3, sy: my + 3, sw: mw - 6, sh: L.mh - 13,
      nx: wide ? mx + mw + 10 : 3, ny: wide ? 88 : dy + 3, nw: wide ? W - mx - mw - 18 : W - 6 };
    for (const k in s) root.setProperty('--' + k, s[k] * P + 'px');
    root.setProperty('--p', P + 'px');
    root.setProperty('--logo', s.sh > 170 && s.sw > 108 ? 3 : 2);
    draw();
  }

  function draw() {
    if (!$('hud').hidden) return;
    const { wide, dy, mx, my, mw, mh } = L, dead = !still.matches && t % 53 < 3 && t % 2;
    x.imageSmoothingEnabled = false;
    /* cubicle wall and ceiling tube */
    R(0, 0, W, H, '#171326');
    for (let i = 0; i < W; i += 24) R(i, 0, 1, dy, '#211b36');
    R(0, 0, W, 2, dead ? '#4a4660' : '#d9d6ea');
    x.globalAlpha = dead ? 0.02 : 0.07; for (let i = 1; i < 5; i++) R(0, 2, W, i * 5, '#d9d6ea'); x.globalAlpha = 1;
    text('2:47', wide ? W - 20 : 14, 6, '#ff3b5c');
    if (wide) { /* night window and corkboard */
      const a = mx + mw + 10, w = W - a - 8;
      B(a, 14, w, 64, '#0f1830', '#23457a', K);
      for (let i = 0; i < w - 8; i += 11) { const h = 16 + (i * 7) % 29; R(a + 3 + i, 76 - h, 9, h, K); for (let j = 78 - h; j < 72; j += 5) if ((i + j + (t >> 4)) % 7 < 3) R(a + 5 + i + (j % 2) * 3, j, 2, 2, '#ffd84a'); }
      R(a + (w >> 1), 14, 2, 64, K);
      B(a - 3, 83, w + 6, dy - 88, '#5a3420', '#c9a46a', K);
      text('LUNG INC.', a + w / 2, 110, '#f2c09a');
      if (dy > 140) { B(a + 8, 120, 34, 22, '#2a2638', '#4a4660', K); text('SMILE', a + 25, 128, '#f4f1ff'); R(a + 24, 119, 3, 3, '#ff3b5c'); }
    }
    /* screen light spilling onto wall and desk, in stepped bands */
    x.globalAlpha = 0.06; for (let i = 3; i; i--) { R(mx - i * 4, my - i * 3, mw + i * 8, mh + i * 6, light); } x.globalAlpha = 1;
    /* monitor: stand, case, recess */
    B(mx + (mw >> 1) - 14, dy - 5, 28, 8, '#8a86a0', '#c9a46a', '#4a4660');
    B(mx, my, mw, mh, '#9d99b8', '#d9d6ea', '#4a4660');
    R(mx + 2, my + 2, mw - 4, mh - 11, K);
    const cy = my + mh - 7;
    for (let i = 0; i < 12; i++) R(mx + 5 + i * 2, cy, 1, 4, '#4a4660');
    R(mx + mw - 8, cy + 1, 3, 2, t % 12 < 9 ? '#7dff5a' : '#2a7a36');
    B(mx + mw - 17, cy - 1, 7, 6, '#8a86a0', '#d9d6ea', '#2a2638');
    B((mx + (mw >> 1)) - 13, cy - 1, 26, 7, '#2a2638', '#4a4660', K); text('LUNG', mx + (mw >> 1), cy, '#ffd84a');
    /* desk */
    R(0, dy + 2, W, H - dy, '#5a3420'); R(0, dy + 2, W, 2, '#c9a46a'); R(0, dy + 4, W, 1, K);
    for (let i = 0; i < W; i += 17) R(i, dy + 9 + (i * 5) % 23, 11, 1, '#4a2a1a');
    x.globalAlpha = 0.16; R(mx + 6, dy + 4, mw - 12, 5, light); R(mx + 14, dy + 9, mw - 28, H - dy, light); x.globalAlpha = 1;
    /* cable, keyboard, paper */
    const ky = H - (wide ? 22 : 25), kw = 60, kx = mx + (mw >> 1) - 30;
    R(kx + kw, ky + 6, 8, 1, K); R(kx + kw + 7, dy + 3, 1, ky - dy + 4, K);
    B(kx, ky, kw, 17, '#8a86a0', '#d9d6ea', '#4a4660');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 13; i++) R(kx + 4 + i * 4 + j, ky + 3 + j * 4, 3, 3, (i * 3 + j + t) % 97 ? '#d9d6ea' : light);
    B(kx - 6, H - 7, 24, 12, '#f4f1ff', '#f4f1ff', '#9d99b8'); for (let i = 0; i < 3; i++) R(kx - 3, H - 5 + i * 2, 16 - i * 3, 1, '#8a86a0');
    /* mug, stain, steam */
    const ux = Math.min(W - 13, kx + kw + 12);
    x.strokeStyle = '#3a1f12'; x.beginPath(); x.arc(ux + 2, ky + 14, 6, 0, 6.3); x.stroke();
    CS.drawIcon(x, 'coffee', ux + 4, ky + 3);
    if (!still.matches) for (let i = 0; i < 3; i++) R(ux + 3 + ((t + i) % 3), ky - 3 - ((t + i * 3) % 9), 1, 2, '#9d99b8');
    CS.drawIcon(x, 'stapler', ux + 1, H - 12);
    /* selected employee, as a desk figurine */
    const c = CS.characterById(CS.storage.data.last.char), hop = !still.matches && (t % 10 < 5 ? 0 : 1);
    const fx = Math.max(3, kx - 20);
    R(fx, ky + 14, 14, 3, K); x.filter = c.tint || 'none'; x.drawImage(CS.sprites.get(c.sprite), fx + 1, ky - 1 - hop); x.filter = 'none';
  }

  document.addEventListener('pointerover', mood); document.addEventListener('focusin', mood);
  function mood(e) {
    const b = e.target.closest && e.target.closest('.tm nav button'); if (!b) return;
    const m = MOOD[b.dataset.act], memo = document.querySelector('.memo');
    if (m) { light = m[0]; if (memo) memo.textContent = m[1]; draw(); }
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
