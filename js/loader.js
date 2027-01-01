/* Drives the splash from real startup work. Must be the last non-deferred script. */
(function () {
  const root = document.getElementById('loader'), img = root.querySelector('img'), fill = root.querySelector('i'),
    bar = root.querySelector('.bar'), text = root.querySelector('p'), scripts = [...document.querySelectorAll('script[defer]')];
  const total = scripts.length + 3; /* every game script, then logo, font, first frame */
  let done = 0, broken = false;
  const step = () => { const v = ++done / total; fill.style.transform = 'scaleX(' + v + ')'; bar.setAttribute('aria-valuenow', Math.round(v * 100)); };
  const fail = () => {
    if (broken) return;
    broken = true; root.classList.add('failed'); text.textContent = 'LOAD FAILED. TAP TO RETRY.';
    root.onclick = () => location.reload();
  };
  /* stop Enter or arrows reaching the menu hidden behind the splash */
  const hold = e => { if (!e.ctrlKey && !e.metaKey && /^(Enter| |Tab|Escape|Arrow)/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener('keydown', hold, true);
  scripts.forEach(s => { s.addEventListener('load', step); s.addEventListener('error', fail); });

  const logo = img.decode().then(() => {
    /* one file, shown in slices so the parts can arrive in turn; no extra download */
    const art = document.createElement('div');
    art.className = 'art'; img.before(art); art.append(img);
    for (let i = 1; i < 8; i++) { const c = img.cloneNode(); c.alt = ''; art.append(c); }
    art.insertAdjacentHTML('afterbegin', '<b class="aura"></b>');
    art.insertAdjacentHTML('beforeend', '<b class="eye"></b><b class="eye"></b>');
    art.classList.add('in');
    return Promise.all(art.getAnimations({ subtree: true }).map(a => a.finished));
  }).catch(() => {}).then(step);

  addEventListener('DOMContentLoaded', () => {
    if (broken || !document.querySelector('#overlay.open')) return fail();
    text.textContent = 'PREPARING YOUR RUN...';
    const font = document.fonts.load('12px CSPixel').catch(() => {}).then(step);
    Promise.all([logo, font]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      step();
      root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 200, fill: 'forwards' }).finished
        .then(() => { root.remove(); removeEventListener('keydown', hold, true); });
    })));
  });
})();
