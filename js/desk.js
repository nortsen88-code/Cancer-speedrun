/* After Hours: the Lung Inc. office behind the menus. Pixel art drawn around the title layout. Presentation only. */
(function (CS) {
  const $ = id => document.getElementById(id), K = '#0b0812', root = document.documentElement.style;
  const canvas = () => document.createElement('canvas');
  const cv = canvas(); cv.id = 'desk'; cv.setAttribute('aria-hidden', 'true');
  const glass = canvas(); glass.id = 'glass'; glass.setAttribute('aria-hidden', 'true');
  $('overlay').after(cv, glass);
  const out = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  /* Wall and furniture are painted and lit once per layout; only the small live details redraw. */
  const lit = canvas(), dim = canvas();
  /* Hovered option: a line from management. */
  const MOOD = { worlds: 'Clock in. Nobody has clocked out.', continue: 'Your shift never ended.', chars: 'Choose who takes the blame.',
    drawer: 'All contents are company property.', records: 'HR has been taking notes.', settings: 'Adjust your discomfort.' };
  let x = out, a = 2, W = 0, H = 0, S = null, t = 0, queued = false;

  const R = (X, Y, w, h, c) => { x.fillStyle = c; x.fillRect(X | 0, Y | 0, w | 0, h | 0); };
  /* Outlined block with a lit top and shaded base, like the sprites. */
  const B = (X, Y, w, h, c, hi, lo) => { R(X, Y, w, h, K); R(X + 1, Y + 1, w - 2, h - 2, c); R(X + 1, Y + 1, w - 2, 1, hi); R(X + 1, Y + h - 2, w - 2, 1, lo); };
  const text = (s, X, Y, c, k) => CS.pixelText(x, s, X, Y, c, k);
  /* An element's box in art pixels. */
  const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? { x: Math.round(r.left / a), y: Math.round(r.top / a), w: Math.round(r.width / a), h: Math.round(r.height / a) } : null; };
  const wideQuery = matchMedia('(min-width: 760px) and (min-aspect-ratio: 21/20)');

  /* ---------- furniture ---------- */
  function wall(floorY) {
    const r = CS.mulberry(1987);
    R(0, 0, W, floorY, '#332c47');
    for (let i = -12; i < W; i += 48) for (let j = 18; j < floorY; j += 44) {
      R(i, j, 48, 44, ['#332c47', '#352e4a', '#302a43'][(r() * 3) | 0]);
      R(i, j, 48, 1, K); R(i, j, 1, 44, K); R(i + 1, j + 1, 47, 1, '#433b5c'); R(i + 1, j + 1, 1, 43, '#3d3654');
      for (const [p, q] of [[4, 4], [43, 4], [4, 39], [43, 39]]) { R(i + p, j + q, 2, 2, '#1d182a'); R(i + p, j + q, 1, 1, '#6a6488'); }
    }
    for (let i = 0; i < W * floorY / 60; i++) R(r() * W, r() * floorY, 1, 1, r() < 0.5 ? '#221d33' : '#4a4264');
    /* ceiling void, ribbed duct and cable tray */
    R(0, 0, W, 9, '#100d1b'); B(-2, 1, W + 4, 7, '#3a3550', '#6a6488', '#221d33');
    for (let i = 10; i < W; i += 26) { B(i, 0, 4, 9, '#4a4660', '#8a86a0', '#2a2638'); }
    R(0, 11, W, 1, K); R(0, 12, W, 1, '#4a4660'); for (let i = 3; i < W; i += 9) R(i, 10, 2, 4, K);
    /* wainscot */
    const wy = floorY - 30;
    R(0, wy, W, 30, '#27213a'); B(-2, wy - 3, W + 4, 5, '#4a4660', '#8a86a0', '#2a2638');
    for (let i = 5; i < W; i += 14) { R(i, wy + 4, 2, 22, '#191428'); R(i + 2, wy + 4, 1, 22, '#3a3354'); }
    /* the same hazard striping as the arena walls */
    R(0, floorY - 3, W, 3, K); for (let i = 0; i < W; i += 12) R(i, floorY - 3, 6, 2, '#a67c12');
  }
  /* The arena floor tiles. */
  function floor(floorY) {
    const r = CS.mulberry(42), tones = ['#2a2540', '#2d2844', '#27223b', '#2f2a47'];
    for (let j = floorY; j < H; j += 32) for (let i = -7; i < W; i += 32) {
      R(i, j, 32, 32, tones[(r() * 4) | 0]); R(i, j, 32, 1, '#3d3658'); R(i, j, 1, 32, '#3d3658');
      if (r() < 0.12) for (let k = 0; k < 5; k++) R(i + 6, j + 6 + k * 4, 20, 2, '#0e0b18');
      for (let k = 0; k < 3; k++) R(i + r() * 30, j + r() * 30, 1 + r() * 2, 1, r() < 0.5 ? '#14101f' : '#453d66');
    }
    R(0, floorY, W, 1, K);
  }
  function tube(cx, y, w) {
    R(cx - w / 2 + 6, 13, 1, y - 13, K); R(cx + w / 2 - 7, 13, 1, y - 13, K);
    B(cx - w / 2, y, w, 6, '#4a4660', '#8a86a0', '#2a2638');
  }
  /* Gunmetal casing around a screen: the old terminal bolted to the wall. */
  function casing(s, deep) {
    const e = s.edge, X = s.x - e, Y = s.y - e, w = s.w + e * 2, h = s.h + e * 2 + deep;
    R(X + 3, Y + 4, w, h, '#191428');
    B(X, Y, w, h, '#4a4660', '#8a86a0', '#2a2638'); B(X + 2, Y + 2, w - 4, h - 4, '#3d3952', '#5c5878', '#2a2638');
    B(s.x - 2, s.y - 2, s.w + 4, s.h + 4, '#1d182a', K, '#6a6488');
    R(s.x, s.y, s.w, s.h, '#120f1e');
    for (const [p, q] of [[X + 2, Y + 2], [X + w - 5, Y + 2], [X + 2, Y + h - 5], [X + w - 5, Y + h - 5]]) { R(p, q, 3, 3, K); R(p + 1, q + 1, 1, 1, '#d9d6ea'); }
    return { x: X, y: Y, w, h };
  }
  function plate(label, cx, y, k) {
    const w = (label.length * 4 - 1) * k + 8;
    B(cx - w / 2, y, w, 5 * k + 6, '#211a2e', '#4a4660', K); text(label, cx, y + 3, '#c9a46a', k);
  }
  function clock(X, Y) {
    B(X, Y, 24, 38, '#2f2640', '#5c5878', '#1d182a'); B(X + 4, Y + 4, 16, 16, '#d9d6ea', '#f4f1ff', '#9d99b8');
    for (const [p, q] of [[4, 4], [19, 4], [4, 19], [19, 19]]) R(X + p, Y + q, 1, 1, '#2f2640');
    R(X + 11, Y + 7, 1, 6, K); R(X + 12, Y + 12, 4, 1, K); R(X + 11, Y + 12, 1, 1, '#ff3b5c');
    R(X + 5, Y + 25, 14, 3, K); R(X + 6, Y + 26, 12, 1, '#c9a46a'); text('IN/OUT', X + 12, Y + 30, '#9d99b8');
  }
  function rack(X, Y) {
    B(X, Y, 24, 36, '#2a2638', '#4a4660', K);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 3; i++) { const c = j === 1 && i === 2 ? '#ff3b5c' : (i + j) % 3 ? '#d9d6ea' : '#c9a46a';
        if ((i * 5 + j * 3) % 7 !== 1) { R(X + 3 + i * 7, Y + 2 + j * 8, 5, 6, K); R(X + 4 + i * 7, Y + 3 + j * 8, 3, 4, c); } }
      B(X + 1, Y + 6 + j * 8, 22, 4, '#4a4660', '#8a86a0', '#2a2638');
    }
  }
  function board(X, Y, w) {
    const cx = X + (w >> 1);
    B(X, Y, w, 34, '#d9d6ea', '#f4f1ff', '#9d99b8'); R(X + 2, Y + 2, w - 4, 9, K); R(X + 2, Y + 11, w - 4, 1, '#ffd84a');
    text('SAFETY', cx, Y + 4, '#ffd84a');
    R(X + 3, Y + 14, w - 6, 9, '#2a2638'); text('DAYS: 0', cx, Y + 16, '#f4f1ff');
    R(X + 6, Y + 26, w - 12, 1, '#8a86a0'); R(X + 9, Y + 29, w - 18, 1, '#8a86a0');
  }
  function door(X, floorY) {
    const Y = floorY - 72;
    B(X - 3, Y - 3, 42, 75, '#4a4660', '#8a86a0', '#2a2638'); B(X, Y, 36, 72, '#2f2640', '#4a4660', '#1d182a');
    B(X + 9, Y + 9, 18, 14, '#14101f', K, '#4a4660'); R(X + 4, Y + 40, 28, 4, K); R(X + 5, Y + 41, 26, 1, '#d9d6ea');
    for (let i = 0; i < 36; i++) { R(X + i, Y + 52 + ((i / 3) | 0), 1, 5, i % 8 < 4 ? '#a67c12' : K); }
    B(X + 2, Y - 16, 32, 11, '#211a2e', '#4a4660', K); text('NO EXIT', X + 18, Y - 13, '#ffd84a');
  }
  function cabinet(X, floorY) {
    const Y = floorY - 22;
    B(X, Y, 22, 23, '#4a4660', '#8a86a0', '#2a2638');
    for (let j = 0; j < 2; j++) { B(X + 2, Y + 2 + j * 10, 18, 10, '#3d3952', '#5c5878', '#2a2638'); R(X + 7, Y + 4 + j * 10, 8, 2, '#c9a46a'); R(X + 9, Y + 8 + j * 10, 4, 1, K); }
    B(X + 4, Y - 4, 13, 5, '#c9a46a', '#f2c09a', '#a67c12');
  }
  function table(X, floorY, w) {
    const Y = floorY - 13;
    R(X + 3, Y + 4, 3, 10, K); R(X + w - 6, Y + 4, 3, 10, K); R(X + 4, Y + 4, 1, 9, '#4a4660'); R(X + w - 5, Y + 4, 1, 9, '#4a4660');
    B(X + w - 22, Y + 4, 15, 8, '#3d3952', '#5c5878', '#2a2638'); R(X + w - 17, Y + 7, 5, 1, '#c9a46a');
    B(X, Y, w, 5, '#5c5878', '#8a86a0', '#3d3952');
  }

  /* ---------- scene ---------- */
  function lightUp(target, lamps, floorY, dead) {
    const g = target.getContext('2d'), img = g.getImageData(0, 0, W, H), d = img.data;
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], STEP = 0.11;
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
      let l = 0;
      lamps.forEach((p, i) => {
        const dy = y - p.y; if (dy < 0) return;
        const half = p.w / 2 + dy * 0.6, dx = Math.abs(X - p.x); if (dx >= half) return;
        l += Math.pow(1 - dx / half, 0.7) * Math.max(0, 1 - dy / p.reach) * (dead === i ? 0.25 : 1);
      });
      const edge = Math.min(1, Math.min(X, W - X) / (W * 0.22));
      let v = (y > floorY ? 0.5 : 0.56) + edge * 0.08 + Math.min(1, l) * 0.62;
      v = Math.floor((v + (bayer[(y & 3) * 4 + (X & 3)] / 16 - 0.5) * STEP) / STEP + 0.5) * STEP;
      const i = (y * W + X) * 4;
      d[i] *= v; d[i + 1] *= v; d[i + 2] *= v * 1.02;
    }
    g.putImageData(img, 0, 0);
  }

  function scene() {
    const o = $('overlay'), tm = o.querySelector(':scope > .tm'), wide = wideQuery.matches;
    const s = { title: !!tm, wide, lamps: [] };
    let floorY = Math.round(H * 0.8);
    if (tm) {
      const q = n => box(tm.querySelector(n));
      s.logo = q('h1'); s.memo = q('.memo'); s.term = q('.term'); s.bay = q('.bay'); s.nav = q('nav');
      if (!s.logo || !s.term) return;
      s.side = s.bay && s.bay.x + s.bay.w <= s.term.x;
      s.desk = wide && innerHeight > 500 && s.nav.x < s.term.x;
      floorY = (s.side ? s.term.y + s.term.h + 12 : s.bay.y + s.bay.h) - 1;
      s.term.edge = wide ? 7 : 5;
      const lw = Math.min(W - 24, wide ? 110 : innerHeight < 700 ? 64 : 84);
      s.lamps.push({ x: s.logo.x + Math.round(s.logo.w / 2), y: Math.max(14, Math.min(s.logo.y - 12, s.desk ? 34 : s.logo.y)), w: lw, reach: floorY * 1.25 });
      if (s.desk) s.lamps.push({ x: s.term.x + (s.term.w >> 1), y: Math.max(14, Math.min(s.memo.y - 44, 26)), w: 60, reach: floorY * 1.15 });
    } else {
      const f = { x: Math.round(parseFloat(root.getPropertyValue('--sx')) / a), y: Math.round(parseFloat(root.getPropertyValue('--sy')) / a),
        w: Math.round(parseFloat(root.getPropertyValue('--sw')) / a), h: Math.round(parseFloat(root.getPropertyValue('--sh')) / a), edge: wide ? 7 : 4 };
      s.frame = f; floorY = Math.min(H - 12, f.y + f.h);
      s.lamps.push({ x: W >> 1, y: 14, w: Math.min(W - 16, f.w + 60), reach: H });
    }
    s.floorY = floorY;
    lit.width = dim.width = W; lit.height = dim.height = H;
    x = lit.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
    wall(floorY); floor(floorY);
    for (const p of s.lamps) tube(p.x, p.y, p.w);
    if (s.frame) casing(s.frame, 0);
    else furnish(s);
    dim.getContext('2d', { willReadFrequently: true }).drawImage(lit, 0, 0);
    lightUp(lit, s.lamps, floorY, -1); lightUp(dim, s.lamps, floorY, 0);
    S = s; x = out;
  }

  function furnish(s) {
    const { term, memo, bay, wide, floorY } = s, cx = term.x + (term.w >> 1);
    /* bolted message board, with a conduit down to the terminal */
    B(memo.x - 4, memo.y - 3, memo.w + 8, memo.h + 6, '#2a2638', '#5c5878', K); R(memo.x - 1, memo.y, memo.w + 2, memo.h, '#0b0812');
    for (const p of [memo.x - 2, memo.x + memo.w]) R(p, memo.y + memo.h, 2, 2, '#8a86a0');
    R(cx - 1, memo.y + memo.h + 3, 3, term.y - memo.y - memo.h - 3, K); R(cx, memo.y + memo.h + 3, 1, term.y - memo.y - memo.h - 3, '#4a4660');
    const deep = s.side ? 4 : 11, c = casing(term, deep);
    s.case = c;
    s.leds = [c.x + c.w - 16, c.y + c.h - (s.side ? 6 : 7)];
    if (!s.side) {
      for (let i = c.x + 9; i < c.x + 27; i += 3) R(i, c.y + c.h - 10, 2, 6, K);
      plate('LUNG INC.', cx, c.y + c.h - 11, 1);
    }
    if (!s.side) {
      R(c.x + 8, c.y + c.h, 2, floorY - c.y - c.h - 2, K); R(c.x + c.w - 12, c.y + c.h, 2, floorY - c.y - c.h - 2, K);
      const L = Math.max(2, bay.x), wd = Math.min(bay.w - 34, wide ? 82 : 66), dx = L + (wide ? 22 : Math.max(24, (bay.w - wd) >> 1) - 4);
      table(dx, floorY, wd);
      s.mug = [dx + 11, floorY - 16];
      for (let i = 2; i >= 0; i--) B(dx + wd - 30 + i, floorY - 16 - i * 2, 18, 4, '#d9d6ea', '#f4f1ff', '#9d99b8');
      s.stapler = [dx + wd - 42, floorY - 16];
      if (bay.x + bay.w - 24 > dx + wd + 2) cabinet(Math.min(bay.x + bay.w - 24, dx + wd + 14), floorY);
      s.hero = [Math.max(1, dx - 18), floorY - 13];
    } else s.hero = [bay.x + ((bay.w - 12) >> 1), floorY - 13];
    if (s.desk) {
      const left = s.nav.x + s.nav.w + 6, gap = c.x - left;
      if (gap >= 30) { const X = left + ((gap - 24) >> 1); clock(X, c.y + 2); rack(X, c.y + 46); }
      const right = c.x + c.w, room = W - right;
      if (room >= 52) door(right + Math.min(22, (room - 36) >> 1), floorY);
      else if (room >= 38) board(right + ((room - 34) >> 1), c.y + 6, 34);
    } else if (!wide) {
      /* tall phones have a spare band of wall under the logo: time clock, card rack, safety board */
      const top = s.logo.y + s.logo.h, free = memo.y - top;
      if (free >= 46) { const Y = top + ((free - 38) >> 1); clock(10, Y); rack(37, Y + 1); board(W - 50, Y + 2, 40); }
      if (s.nav.y - floorY > 40) for (let k = 0; k < 5; k++) R(W - 40, floorY + 10 + k * 4, 26, 2, '#0e0b18');
    }
  }

  function draw() {
    if (!S || !$('hud').hidden || !/\bopen\b/.test($('overlay').className)) return;
    const move = !still.matches, flick = move && t % 83 < 5 && t % 2 === 1;
    x = out; x.imageSmoothingEnabled = false;
    x.drawImage(flick ? dim : lit, 0, 0);
    S.lamps.forEach((p, i) => {
      const off = flick && i === 0;
      R(p.x - p.w / 2 + 3, p.y + 6, p.w - 6, 3, K); R(p.x - p.w / 2 + 4, p.y + 6, p.w - 8, 2, off ? '#8a86a0' : '#f4f1ff');
      /* dust in the light */
      if (move) for (let k = 0; k < 7; k++) {
        const yy = p.y + 12 + ((k * 29 + (t >> 2)) % Math.max(1, Math.min(110, S.floorY - p.y - 14))), half = p.w / 2 + (yy - p.y) * 0.4;
        R(p.x - half + ((k * 47 + (t >> 4)) % (half * 2)), yy, 1, 1, '#8a86a0');
      }
    });
    const screen = S.title ? S.term : S.frame;
    if (move && t % 71 < 9) { x.globalAlpha = 0.07; R(screen.x, screen.y + Math.floor((t % 71) / 9 * (screen.h - 2)), screen.w, 2, '#d9d6ea'); x.globalAlpha = 1; }
    if (!S.title) return;
    const [lx, ly] = S.leds;
    R(lx - 1, ly - 1, 4, 4, K); R(lx, ly, 2, 2, !move || t % 23 < 19 ? '#7dff5a' : '#2a7a36');
    R(lx + 5, ly - 1, 4, 4, K); R(lx + 6, ly, 2, 2, move && t % 31 < 4 ? '#ffd84a' : '#a67c12');
    R(S.memo.x - 2, S.memo.y - 2, 2, 2, !move || t % 12 < 8 ? '#ffd84a' : '#a67c12');
    /* the employee still here after hours: your selected character */
    const c = CS.characterById(CS.storage.data.last.char), [hx, hy] = S.hero, bob = move && t % 14 < 7 ? 1 : 0;
    x.globalAlpha = 0.55; R(hx, hy + 12, 12, 3, K); x.globalAlpha = 1;
    x.filter = c.tint || 'none'; x.drawImage(CS.sprites.get(c.sprite, move && t % 60 > 55 ? t % 2 : 0), hx, hy - bob); x.filter = 'none';
    if (S.mug) {
      CS.drawIcon(x, 'coffee', S.mug[0], S.mug[1]); CS.drawIcon(x, 'stapler', S.stapler[0], S.stapler[1]);
      if (move) for (let i = 0; i < 2; i++) R(S.mug[0] - 2 + (((t >> 2) + i) % 2), S.mug[1] - 7 - (((t >> 1) + i * 3) % 5), 1, 2, '#9d99b8');
    }
  }

  /* Faint scanlines on the terminal glass only; the CRT setting turns them off. */
  function glaze(s) {
    const w = Math.round(s.w * a), h = Math.round(s.h * a);
    glass.width = w; glass.height = h;
    for (const [k, v] of [['--gx', s.x * a], ['--gy', s.y * a], ['--gw', w], ['--gh', h]]) root.setProperty(k, v + 'px');
    const g = glass.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  }

  function layout() {
    queued = false;
    if (!$('hud').hidden) return;
    const vw = innerWidth, vh = innerHeight, wide = wideQuery.matches;
    a = wide ? Math.max(2, Math.floor(Math.min(vw / 400, vh / 250))) : 2;
    /* Frame for the other menus (roster, file, settings, terminal) and the boot log. */
    const p = vw > vh * 1.1 ? (vh < 560 ? 2 : Math.max(3, Math.floor(vh / 230))) : Math.max(2, Math.floor(Math.min(vw / 106, vh / 190)));
    const sw = Math.min(vw - (wide ? 64 : 20), 720), sh = Math.min(vh - (vh < 560 ? 44 : 108), 680);
    const cols = 33, logo = wide ? Math.max(6, Math.min(16, Math.floor(Math.min(vw * 0.4, 520) / cols), Math.floor(vh / 54)))
      : Math.max(4, Math.min(vw >= 700 ? 14 : 11, Math.floor((vw - 28) / cols), Math.floor(vh / 80)));
    const vars = { a, p, logo, sx: Math.round((vw - sw) / 2), sy: Math.round((vh - sh) / 2 + (wide ? 0 : 16)), sw, sh };
    for (const k in vars) root.setProperty('--' + k, vars[k] + 'px');
    W = Math.ceil(vw / a); H = Math.ceil(vh / a);
    cv.width = W; cv.height = H; cv.style.width = W * a + 'px'; cv.style.height = H * a + 'px';
    scene();
    if (S) glaze(S.title ? S.term : S.frame);
    draw();
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(layout); } };

  /* Follow the menus: rebuild when the screen changes, the window resizes or the title layout moves. */
  const sizes = new ResizeObserver(later);
  new MutationObserver(() => {
    sizes.disconnect();
    for (const el of $('overlay').querySelectorAll(':scope > .tm, .tm h1, .tm .station, .tm nav')) sizes.observe(el);
    later();
  }).observe($('overlay'), { childList: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', later);
  $('overlay').addEventListener('scroll', later, { passive: true });
  if (document.fonts) document.fonts.ready.then(later);

  /* One option is always selected; pointer and keyboard move the selection. */
  document.addEventListener('pointerover', select); document.addEventListener('focusin', select);
  function select(e) {
    const b = e.target.closest && e.target.closest('.tm nav button'); if (!b || b.classList.contains('sel')) return;
    b.parentNode.querySelectorAll('.sel').forEach(o => o.classList.remove('sel')); b.classList.add('sel');
    if (e.type === 'pointerover' && e.pointerType === 'mouse') b.focus({ preventScroll: true });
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

  setInterval(() => { if (!still.matches) { t++; draw(); } }, 140);
  still.addEventListener && still.addEventListener('change', draw);
  later();
})(window.CS);
