/* Logo page transition.
   Leaving:  the page blurs slightly while the logo draws itself, then the browser changes page.
   Arriving: the browser keeps the blurred old page on screen until the new one is ready, then fades
             from one to the other (a view transition, styled in transition.css). Browsers without
             view transitions start the new page behind the same blur and logo, which then fade away.
   Load this in <head>, without defer, so the logo is in place before the first paint. */
(() => {
  /* The same drawing as logo.svg, with each ribbon piece tagged so transition.css can move it:
     l / r = left or right column, up / down = which way the ribbon slopes, --i = order from the top. */
  const LOGO = `<svg viewBox="0 0 1024 1224">
    <path class="l up" style="--i:0" fill="#E06C3C" d="M486 32H458L38 236L348 384H360C436 350 486 290 486 208Z"/>
    <path class="l down" style="--i:1" fill="#CCCFD4" d="M34 239V532L200 612L482 478V447Z"/>
    <path class="l up" style="--i:2" fill="#E06C3C" d="M485 481V775L34 985V689Z"/>
    <path class="l down" style="--i:3" fill="#CCCFD4" d="M38 988L354 836C432 862 480 925 480 1008V1188H472Z"/>
    <path class="r down" style="--i:0" fill="#CCCFD4" d="M543 32H560L981 239L670 384C594 355 543 294 543 212Z"/>
    <path class="r up" style="--i:1" fill="#E06C3C" d="M990 240V534L545 739L538 735V446Z"/>
    <path class="r down" style="--i:2" fill="#CCCFD4" d="M824 610L984 691L670 838L542 775V740Z"/>
    <path class="r up" style="--i:3" fill="#E06C3C" d="M992 694V988L550 1193H540V998C540 918 592 858 668 840Z"/>
  </svg>`;

  const KEY = 'thira-cover';
  const RISE = 740;      // logo drawn, then change page
  const HOLD = 80;       // pause on the logo once the new page is ready
  const LIFT = 420;      // logo and blur fade away
  const MAX_WAIT = 800;  // never hold the new page longer than this
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let cover = null, busy = false;

  function build(state) {
    cover = document.createElement('div');
    cover.className = 'pt-cover ' + state;
    cover.setAttribute('aria-hidden', 'true');
    cover.innerHTML = `<div class="pt-logo">${LOGO}</div>`;
    root.appendChild(cover);
    cover.getBoundingClientRect(); // commit the start position before animating
  }
  function clear() {
    if (cover) cover.remove();
    cover = null; busy = false;
    root.classList.remove('pt-leaving', 'pt-arriving', 'pt-lifting');
  }

  /* ---- Arriving ---- */
  let arriving = false;
  try {
    arriving = Date.now() - Number(sessionStorage.getItem(KEY)) < 10000;
    sessionStorage.removeItem(KEY);
  } catch (e) {}
  /* Land on the linked section, such as index.html#areas, and stay on it while fonts and photos
     change the page height. Stops as soon as the visitor scrolls, taps or types. */
  function settle() {
    if (location.hash.length < 2) return;
    let on = true;
    const stop = () => { on = false; };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, stop, { once: true, passive: true }));
    const go = () => {
      const spot = on && document.getElementById(location.hash.slice(1));
      if (spot) spot.scrollIntoView({ behavior: 'instant' });
    };
    const ready = document.readyState === 'loading' ? new Promise(r => document.addEventListener('DOMContentLoaded', r)) : Promise.resolve();
    ready.then(go).then(() => document.fonts.ready).then(go);
    if (document.readyState !== 'complete') addEventListener('load', go, { once: true });
    [300, 800, 1500].forEach(ms => setTimeout(go, ms));
    setTimeout(stop, 1600);
  }
  function arrive() {
    busy = true;
    root.classList.add('pt-arriving');
    build('is-covering');
    const ready = new Promise(r => document.addEventListener('DOMContentLoaded', r))
      .then(() => document.fonts.ready);
    Promise.race([ready, wait(MAX_WAIT)]).then(() => wait(HOLD)).then(() => {
      root.classList.remove('pt-arriving');
      settle();
      root.classList.add('pt-lifting');
      cover.classList.replace('is-covering', 'is-lifting');
      return wait(reduce.matches ? 300 : LIFT);
    }).then(clear);
  }
  if (arriving) {
    if ('onpagereveal' in window && 'CSSViewTransitionRule' in window) {
      addEventListener('pagereveal', e => {
        if (!e.viewTransition) { arrive(); return; }
        settle();
      }, { once: true });
    } else arrive();
  }

  /* ---- Leaving ---- */
  function leave(url) {
    busy = true;
    const early = document.createElement('link'); // fetch the next page while the logo draws
    early.rel = 'prefetch'; early.href = url;
    document.head.appendChild(early);
    build('is-below');
    root.classList.add('pt-leaving');
    cover.classList.replace('is-below', 'is-rising');
    setTimeout(() => {
      try { sessionStorage.setItem(KEY, Date.now()); } catch (e) {}
      location.href = url;
      setTimeout(clear, 5000); // if the page change fails, give the page back
    }, reduce.matches ? 300 : RISE);
  }

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    const to = new URL(a.href, location.href);
    if (!/^(https?|file):$/.test(to.protocol) || to.origin !== location.origin) return;
    if (to.pathname === location.pathname && to.search === location.search) return; // section link on this page
    e.preventDefault();
    if (!busy) leave(to.href);
  });

  /* Coming back with the browser's back button can restore a page frozen mid transition */
  addEventListener('pageshow', e => { if (e.persisted) clear(); });
})();
