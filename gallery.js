/* Coverflow gallery. Drag, flick, click a side photo, use the arrow keys, the buttons or the dots.
   The photos live in gallery.html: add, remove or reorder the <figure> items there and this adapts.
   Adapted from the CoverflowCarousel React component to plain JavaScript. */
(() => {
  const root = document.querySelector('.cf');
  if (!root) return;
  const ROTATE = 44;     // degrees the first neighbour tilts
  const DEPTH = 0.6;     // how far it recedes, as a fraction of the photo width
  const FALLOFF = 0.56;  // below 1 the tilt eases off as photos travel out
  const FADE = 0.1;      // opacity lost per step from the centre
  const GAP = 0.05;      // space between photos, as a fraction of the photo width

  const frame = root.querySelector('.cf-frame');
  const cards = [...root.querySelectorAll('.cf-card')];
  const caption = root.querySelector('.cf-caption');
  const dots = root.querySelector('.cf-dots');
  const count = cards.length;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let pos = 0, target = 0, width = 0, raf = 0, drag = null, selected = -1;

  const indexAt = p => ((Math.round(p) % count) + count) % count;

  cards.forEach((card, i) => {
    card.setAttribute('role', 'group');
    card.setAttribute('aria-roledescription', 'slide');
    card.setAttribute('aria-label', `${i + 1} of ${count}`);
  });
  dots.innerHTML = cards.map((c, i) => `<button type="button" aria-label="Show photo ${i + 1}: ${c.dataset.title}"></button>`).join('');

  function select(i) {
    if (i === selected) return;
    selected = i;
    [...dots.children].forEach((d, n) => n === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
    caption.innerHTML = '<div><p class="heading-5"></p><p class="body-6 mute"></p></div>';
    caption.querySelector('.heading-5').textContent = cards[i].dataset.title;
    caption.querySelector('.mute').textContent = cards[i].dataset.note || '';
  }

  function paint() {
    if (!width) return;
    const pitch = width * (1 + GAP);
    cards.forEach((card, i) => {
      // Fold the distance into the shorter way round the ring, which is what makes it loop
      let offset = (((i - pos) % count) + count) % count;
      if (offset > count / 2) offset -= count;
      const distance = Math.abs(offset), ramp = Math.pow(distance, FALLOFF);
      const tilt = Math.min(ROTATE * ramp, 82) * Math.sign(offset);
      card.style.transform = `translateX(calc(-50% + ${offset * pitch}px)) translateZ(${-DEPTH * width * ramp}px) rotateY(${-tilt}deg)`;
      // A photo jumps across the ring at half a turn out, so it has to be invisible by then
      const edge = Math.min(1, Math.max(0, count / 2 - distance));
      card.style.opacity = Math.max(0, 1 - FADE * distance) * edge;
      card.style.zIndex = 100 - Math.round(distance);
    });
  }

  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function settle(to) {
    stop();
    target = to;
    select(indexAt(to));
    if (reduce.matches) { pos = to; paint(); return; }
    let last = performance.now();
    const step = now => {
      // Ease by elapsed time, so it feels the same on 60 Hz and 120 Hz screens
      pos += (to - pos) * (1 - Math.pow(0.84, Math.max(0, now - last) / 16.7));
      last = now;
      if (Math.abs(to - pos) < 0.0004) { pos = to; raf = 0; paint(); return; }
      paint();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  const nudge = by => settle(Math.round(target) + by);
  const goTo = i => settle(i + Math.round((target - i) / count) * count); // the shorter way round

  frame.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    stop();
    frame.setPointerCapture(e.pointerId);
    target = pos;
    drag = { id: e.pointerId, x: e.clientX, pos, v: 0, t: performance.now(), moved: false };
  });
  frame.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId || !width) return;
    const dx = e.clientX - drag.x, now = performance.now(), before = pos;
    if (Math.abs(dx) > 6) drag.moved = true;
    pos = drag.pos - dx / (width * (1 + GAP));
    drag.v = (pos - before) / Math.max(now - drag.t, 1) * 1000; // photos per second, for the flick
    drag.t = now;
    select(indexAt(pos));
    paint();
  });
  const end = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (!d.moved && e.type === 'pointerup') {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const i = cards.indexOf(hit && hit.closest('.cf-card'));
      if (i >= 0) { goTo(i); return; }
    }
    const v = performance.now() - d.t > 100 ? 0 : d.v; // held still before letting go: no flick
    settle(Math.round(pos + Math.max(-2, Math.min(2, v * 0.18))));
  };
  frame.addEventListener('pointerup', end);
  frame.addEventListener('pointercancel', end);
  frame.addEventListener('keydown', e => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (by) { e.preventDefault(); nudge(by); }
  });
  root.querySelector('.cf-prev').addEventListener('click', () => nudge(-1));
  root.querySelector('.cf-next').addEventListener('click', () => nudge(1));
  dots.addEventListener('click', e => { const i = [...dots.children].indexOf(e.target.closest('button')); if (i >= 0) goTo(i); });

  root.classList.add('is-ready');
  select(0);
  new ResizeObserver(() => { width = cards[0].offsetWidth; paint(); }).observe(frame);
})();
