/* Home page opening: scrolling opens the photo window from the logo at the end of the headline to the whole screen. */
(() => {
  const hero = document.querySelector('.hero.ap');
  if (!hero) return;
  const OPEN_BY = 0.6;            // share of the scroll at which the window is fully open
  const REVEAL = [0.5, 0.75];     // when the details card fades in
  const RADIUS = 0.2;             // corner of the closed window, as a share of its height
  const q = s => hero.querySelector(s);
  const run = q('.ap-run'), stage = q('.ap-stage'), slot = q('.ap-slot'), win = q('.ap-window'), photo = q('.ap-photo'), tile = q('.ap-tile'), logo = q('.ap-tile img');
  const card = q('.ap-card'), line = q('.ap-foot-line'), eyebrow = q('.eyebrow'), halves = [...hero.querySelectorAll('.half')];
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = t => t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2;
  let box = null, frame = 0;

  function measure() {
    const s = stage.getBoundingClientRect(), h = slot.getBoundingClientRect();
    box = { w: s.width, h: s.height, top: h.top - s.top, left: h.left - s.left, sw: h.width, sh: h.height };
  }
  function draw() {
    frame = 0;
    if (!box) return;
    const r = run.getBoundingClientRect(), travel = r.height - box.h;
    const p = travel > 0 ? clamp(-r.top / travel) : 0;
    const open = ease(clamp(p / OPEN_BY)), shut = 1 - open;
    const right = box.w - box.left - box.sw, bottom = box.h - box.top - box.sh;
    win.style.clipPath = `inset(${box.top * shut}px ${right * shut}px ${bottom * shut}px ${box.left * shut}px round ${RADIUS * box.sh * shut}px)`;
    // the photo starts small enough to show the whole building in the window
    const small = Math.max(box.sw / box.w, box.sh / box.h) * 1.06, scale = small + (1 - small) * open;
    photo.style.transform = `translate(${(box.left + box.sw / 2 - box.w / 2) * shut}px,${(box.top + box.sh / 2 - box.h / 2) * shut}px) scale(${scale})`;
    // the logo fills the closed window, then gives way to the photo
    const cover = clamp(1 - (open - 0.02) / 0.2);
    tile.style.opacity = cover;
    photo.style.opacity = 1 - cover;
    win.style.setProperty('--shown', 1 - cover);
    logo.style.left = box.left + box.sw / 2 + 'px';
    logo.style.top = box.top + box.sh / 2 + 'px';
    logo.style.transform = `scale(${1 + open * 3})`;
    const fade = clamp(1 - open / 0.7);
    halves.forEach((el, i) => {
      const d = (i ? 40 : -40) * open;
      el.style.transform = `translateY(${d}vh)`;
      el.style.opacity = fade;
    });
    line.style.opacity = eyebrow.style.opacity = fade;
    line.inert = fade < 0.5;
    const c = clamp((p - REVEAL[0]) / (REVEAL[1] - REVEAL[0]));
    card.style.opacity = c;
    card.style.transform = `translateY(${24 * (1 - c)}px)`;
    card.inert = c < 0.5;
    win.classList.toggle('open', c > 0.5);
  }
  const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
  function setup() {
    const live = !mq.matches;
    hero.classList.toggle('is-live', live);
    if (live) { measure(); draw(); return; }
    box = null;
    [win, photo, tile, logo, card, line, eyebrow, ...halves].forEach(el => el.removeAttribute('style'));
    card.inert = line.inert = false;
  }
  setup();
  mq.addEventListener('change', setup);
  addEventListener('scroll', queue, { passive: true });
  new ResizeObserver(() => { if (hero.classList.contains('is-live')) { halves.forEach(el => { el.style.transform = ''; }); measure(); draw(); } }).observe(stage);
  document.fonts.ready.then(() => { if (hero.classList.contains('is-live')) { halves.forEach(el => { el.style.transform = ''; }); measure(); draw(); } });
})();
