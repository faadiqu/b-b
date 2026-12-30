/* Doctors timeline, adapted from DoctorsTimeline.jsx to plain JavaScript.
   One card is open at a time. A scroll, swipe or click opens the next, and the filter narrows the row.
   The doctors live in doctors.html: add, remove or reorder the <article> cards there and this adapts. */
(() => {
  const root = document.querySelector('.dt');
  if (!root) return;
  const TRACK = { height: 500, open: 380, shut: 72, gap: 12, radius: 24 };
  const RULER = 120;        // space between doctors on the ruler
  const SCROLL = 80;        // scroll distance per doctor, as a percentage of the screen height
  const STEP_TIME = 550;    // how long one move takes, in milliseconds: lower is faster
  const PAUSE = 80;         // short rest after a move before the next can start
  const DEPTH = 0.55;       // how far closed cards fade back
  const MORPH = 0.6;        // how much cards squeeze while changing
  const STIFF = 520;        // spring between the scroll position and the cards

  const stage = root.querySelector('.dt-stage'), head = root.querySelector('.dt-head'), row = root.querySelector('.dt-cards');
  const strip = root.querySelector('.dt-strip'), counter = root.querySelector('.dt-counter'), said = root.querySelector('.dt-status');
  const filter = root.querySelector('.dt-filter'), buttons = [...filter.querySelectorAll('.tab')];
  const all = [...root.querySelectorAll('.dt-card')].map(el => ({
    el, dept: el.dataset.dept, short: el.dataset.short,
    pic: el.querySelector('.dt-pic'), veil: el.querySelector('.dt-veil'), scrim: el.querySelector('.dt-scrim'), note: el.querySelector('.dt-note')
  }));
  let items = all, labels = [], fit = null;

  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const bound = (v, lo = 0, hi = 1) => v < lo ? lo : v > hi ? hi : v;
  const soften = t => t * t * (3 - 2 * t);
  const pad2 = n => String(n).padStart(2, '0');
  const lastOf = () => Math.max(1, items.length - 1);

  /* ---------- Sizes ---------- */
  function measure() {
    const W = root.clientWidth, phone = W < 640, tablet = !phone && W < 1024;
    const edge = phone ? 16 : tablet ? 24 : 32;
    const shut = phone ? Math.min(TRACK.shut, Math.max(26, W * 0.085)) : tablet ? 60 : TRACK.shut;
    const gap = phone ? 6 : tablet ? 10 : TRACK.gap;
    const sides = phone ? shut * 1.1 + gap * 2 : shut * 2.2 + gap * 3;
    const open = Math.max(150, Math.min(TRACK.open, W - edge * 2 - sides));
    const band = phone ? 16 : tablet ? 22 : 28;
    const room = stage.clientHeight - head.offsetHeight - 46 - band - (phone ? 72 : 56);
    const height = Math.max(200, Math.min(phone ? open * 1.55 : TRACK.height, TRACK.height, room));
    return { open, shut, gap, height, band, text: bound(open / TRACK.open, phone ? 0.74 : 0.82, 1), step: RULER * (phone ? 0.9 : 1) };
  }
  function layout() {
    fit = measure();
    const s = root.style;
    s.setProperty('--open', fit.open + 'px');
    s.setProperty('--tall', fit.height + 'px');
    s.setProperty('--band', fit.band + 'px');
    s.setProperty('--text', fit.text);
    s.height = items.length > 1 ? `calc(100svh + ${(items.length - 1) * SCROLL}svh)` : '100svh';
    // Ruler: a taller tick and a label for each doctor, small ticks between and beyond them
    const reach = Math.ceil(2400 / fit.step);
    let html = '';
    for (let k = -reach * 4; k <= (items.length - 1 + reach) * 4; k++) {
      const major = k % 4 === 0, i = major ? k / 4 : -1, named = i >= 0 && i < items.length;
      html += `<i style="left:${k * fit.step / 4}px;height:${named ? 12 : major ? 8 : 5}px"></i>`;
      if (named) html += `<span style="left:${k * fit.step / 4}px">${items[i].short}</span>`;
    }
    strip.innerHTML = html;
    labels = [...strip.querySelectorAll('span')];
  }

  /* ---------- Drawing ---------- */
  const eng = { shown: 0, aim: 0, speed: 0, focus: 0, frame: 0, stamp: 0, onScreen: false };
  function draw(pos) {
    const n = items.length, focus = eng.focus = bound(pos) * Math.max(0, n - 1), widths = [], starts = [];
    let run = 0;
    for (let i = 0; i < n; i++) {
      widths[i] = fit.shut + (fit.open - fit.shut) * soften(1 - Math.min(1, Math.abs(i - focus)));
      starts[i] = run;
      run += widths[i] + fit.gap;
    }
    const lo = Math.floor(focus), hi = Math.min(n - 1, lo + 1), between = focus - lo;
    const a = starts[lo] + widths[lo] / 2, b = starts[hi] + widths[hi] / 2, middle = a + (b - a) * between;
    const morph = Math.sin(Math.PI * between) * MORPH, squeeze = morph * fit.height * 0.08;
    const round = TRACK.radius + morph * Math.min(fit.open, 200) * 0.22;
    items.forEach((d, i) => {
      const far = Math.min(1, Math.abs(i - focus)), cut = (fit.open - widths[i]) / 2, lift = squeeze * (0.6 + 0.4 * (1 - far));
      d.el.style.transform = `translate3d(${starts[i] + widths[i] / 2 - middle}px,0,0)`;
      d.el.style.clipPath = `inset(${lift}px ${cut}px ${lift}px ${cut}px round ${round}px)`;
      d.veil.style.opacity = far * DEPTH;
      d.scrim.style.opacity = 1 - far;
      d.note.style.setProperty('--show', bound(1 - far * 1.8));
      d.note.style.pointerEvents = far < 0.5 ? '' : 'none';
      d.pic.style.transform = `translate3d(${(d.pic.tagName === 'IMG' ? bound(i - focus, -1, 1) * fit.open * 0.06 : 0)}px,0,0) scale(${1 + far * 0.05 + morph * 0.09})`;
      labels[i].classList.toggle('is-on', far < 0.5);
    });
    strip.style.transform = `translate3d(${-focus * fit.step}px,0,0)`;
    counter.textContent = pad2(Math.round(focus) + 1) + ' / ' + pad2(n);
  }

  /* ---------- Scroll position to cards ---------- */
  const live = () => eng.onScreen && !document.hidden;
  function info() {
    const box = root.getBoundingClientRect(), vh = innerHeight, travel = box.height - vh;
    return { box, travel, top: box.top + scrollY, pinned: box.top <= 1 && box.bottom >= vh - 1 };
  }
  const sample = () => { const f = info(); return f.travel > 1 ? bound(-f.box.top / f.travel) : 0; };
  function frame(now) {
    eng.frame = 0;
    if (!live()) { eng.stamp = 0; return; }
    let left = eng.stamp ? Math.min(0.05, (now - eng.stamp) / 1000) : 1 / 60;
    eng.stamp = now;
    if (mq.matches) { eng.shown = eng.aim; eng.speed = 0; }
    const damp = 2 * Math.sqrt(STIFF);
    while (left > 0) {
      const h = Math.min(left, 1 / 240);
      eng.speed += ((eng.aim - eng.shown) * STIFF - eng.speed * damp) * h;
      eng.shown += eng.speed * h;
      left -= h;
    }
    if (Math.abs(eng.aim - eng.shown) < 8e-5 && Math.abs(eng.speed) < 4e-4) { eng.shown = eng.aim; eng.speed = 0; }
    draw(eng.shown);
    if (eng.shown !== eng.aim) eng.frame = requestAnimationFrame(frame); else eng.stamp = 0;
  }
  function follow() {
    if (!live()) return;
    eng.aim = sample();
    if (!eng.frame) eng.frame = requestAnimationFrame(frame);
  }
  function snap() { eng.aim = eng.shown = sample(); eng.speed = 0; draw(eng.shown); }

  /* ---------- Moving one doctor at a time ---------- */
  const page = { frame: 0, busy: false, from: 0, to: 0, t0: 0, dur: 0, lastWheel: 0, lastMag: 0, lock: 0, settle: 0 };
  const cardY = (f, i) => f.top + (i / lastOf()) * Math.max(0, f.travel);
  function stopGlide() { cancelAnimationFrame(page.frame); page.frame = 0; page.busy = false; clearTimeout(page.settle); }
  function glideStep(now) {
    page.frame = 0;
    if (!live()) { page.busy = false; return; }
    const t = bound((now - page.t0) / page.dur);
    scrollTo(0, page.from + (page.to - page.from) * (0.5 - 0.5 * Math.cos(Math.PI * t)));
    if (t < 1) page.frame = requestAnimationFrame(glideStep);
    else { page.busy = false; page.lock = now + PAUSE; }
  }
  function glideTo(y, stretch = 1) {
    if (Math.abs(y - scrollY) < 1) return;
    if (mq.matches) { scrollTo(0, y); return; }
    Object.assign(page, { from: scrollY, to: y, dur: STEP_TIME * stretch, t0: performance.now(), busy: true });
    if (!page.frame) page.frame = requestAnimationFrame(glideStep);
  }
  function jump(i) {
    clearTimeout(page.settle);
    glideTo(cardY(info(), i), 1 + Math.max(0, Math.abs(i - Math.round(eng.focus)) - 1) * 0.22);
  }
  function settleNearest() {
    if (!live() || page.busy || mq.matches) return;
    const f = info();
    if (!f.pinned || f.travel <= 1) return;
    const y = cardY(f, Math.round(bound(-f.box.top / f.travel) * lastOf()));
    if (Math.abs(y - scrollY) > 2) glideTo(y);
  }
  const elsewhere = e => e.target.closest && e.target.closest('.pal,.menu'); // let open panels scroll normally

  addEventListener('wheel', e => {
    if (mq.matches || e.ctrlKey || !live() || elsewhere(e) || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const f = info();
    if (!f.pinned || f.travel <= 1) return;
    const now = performance.now(), mag = Math.abs(e.deltaY), dir = e.deltaY > 0 ? 1 : -1, last = lastOf();
    const fresh = now - page.lastWheel > 160 || mag > page.lastMag * 1.6 + 4 // a new gesture, not leftover momentum
      || (mag >= 100 && mag === page.lastMag); // or a mouse wheel that keeps turning
    page.lastWheel = now; page.lastMag = mag;
    const here = Math.round((page.busy ? (page.to - f.top) / f.travel : bound(-f.box.top / f.travel)) * last);
    const atEdge = dir > 0 ? here >= last : here <= 0;
    if (atEdge && !page.busy && fresh && now >= page.lock) return; // carry on down or up the page
    e.preventDefault();
    clearTimeout(page.settle);
    if (page.busy || !fresh || now < page.lock || atEdge) return;
    glideTo(cardY(f, here + dir));
  }, { passive: false });

  const touch = { y: 0, x: 0, on: false };
  addEventListener('touchstart', e => {
    const f = info();
    touch.on = e.touches.length === 1 && !elsewhere(e) && !e.target.closest('.dt-filter') && f.pinned && f.travel > 1 && live() && !mq.matches;
    if (touch.on) touch.y = e.touches[0].clientY;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!touch.on || e.touches.length !== 1) return;
    const dy = touch.y - e.touches[0].clientY, here = Math.round(eng.focus);
    if (Math.abs(dy) < 6) return;
    if ((dy > 0 ? here >= lastOf() : here <= 0) && !page.busy) { touch.on = false; return; }
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  addEventListener('touchend', e => {
    if (!touch.on) return;
    touch.on = false;
    const f = info(), dy = touch.y - e.changedTouches[0].clientY;
    const here = page.busy ? Math.round((page.to - f.top) / f.travel * lastOf()) : Math.round(eng.focus); // quick swipes add up
    if (Math.abs(dy) < 34) return;
    const next = bound(here + (dy > 0 ? 1 : -1), 0, lastOf());
    if (next !== here) jump(next);
  }, { passive: true });

  // Clicking a closed card, or reaching its button with the Tab key, opens it
  row.addEventListener('click', e => {
    const i = items.findIndex(d => d.el === e.target.closest('.dt-card'));
    if (i >= 0 && i !== Math.round(eng.focus)) { e.preventDefault(); jump(i); }
  });
  row.addEventListener('focusin', e => {
    const i = items.findIndex(d => d.el === e.target.closest('.dt-card'));
    if (i >= 0 && i !== Math.round(eng.focus) && e.target.matches(':focus-visible')) jump(i);
  });

  addEventListener('scroll', () => {
    follow();
    clearTimeout(page.settle);
    if (!page.busy && live() && !mq.matches) page.settle = setTimeout(settleNearest, 180);
  }, { passive: true });
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width && Math.abs(stage.clientHeight - root.dataset.h) < 1) { follow(); return; } // phone address bar only
    width = innerWidth; root.dataset.h = stage.clientHeight;
    layout(); snap();
  });
  document.addEventListener('visibilitychange', follow);

  /* ---------- Department filter ---------- */
  function choose(dept, move) {
    const next = all.filter(d => dept === 'All' || d.dept === dept);
    if (!next.length) return;
    stopGlide();
    const was = info();
    items = next;
    all.forEach(d => { d.el.hidden = !items.includes(d); });
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.dept === dept));
    layout();
    if (move) {
      if (was.pinned) scrollTo(0, info().top);
      else scrollTo({ top: info().top, behavior: mq.matches ? 'auto' : 'smooth' });
      said.textContent = `${items.length} ${items.length === 1 ? 'doctor' : 'doctors'}, ${dept === 'All' ? 'all departments' : dept}`;
      row.classList.remove('is-in'); void row.offsetWidth; row.classList.add('is-in');
    }
    eng.aim = eng.shown = move ? 0 : sample(); eng.speed = 0;
    draw(eng.shown);
    const on = buttons.find(b => b.dataset.dept === dept);
    filter.scrollTo({ left: on.offsetLeft - (filter.clientWidth - on.offsetWidth) / 2, behavior: move && !mq.matches ? 'smooth' : 'auto' });
  }
  filter.addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) choose(b.dataset.dept, true); });

  root.classList.add('is-ready');
  root.dataset.h = stage.clientHeight;
  // Arriving from a speciality card, such as doctors.html?dept=Cardiology
  const asked = new URLSearchParams(location.search).get('dept');
  choose(all.some(d => d.dept === asked) ? asked : 'All', false);
  new IntersectionObserver(es => {
    eng.onScreen = es[es.length - 1].isIntersecting;
    if (eng.onScreen) { row.classList.add('is-in'); follow(); }
    else { clearTimeout(page.settle); cancelAnimationFrame(eng.frame); eng.frame = 0; eng.stamp = 0; snap(); }
  }).observe(root);
  document.fonts.ready.then(() => { layout(); snap(); }); // the filter's height can change once the font loads
})();
