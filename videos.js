/* ==========================================================================
   HOSPITAL VIDEOS
   This is the only file to change when you add a video to the Gallery page.

   Each block between { and } is one video. To add one, copy
   a block, paste it before the last ] and fill in your details.

   - title: the name of the video
   - note:  a few words about it                                   (optional)
   - video: a YouTube link, or a file saved in the gallery folder,
            for example "https://youtu.be/XXXXXXXXXXX" or "gallery/tour.mp4".
            Leave it as "" and the card says "Coming soon".
   - cover: the picture on the card, for example "gallery/hospital.jpg".
            With a YouTube link you can leave this out.            (optional)

   The first five make the fan. With more than five, a "View all videos"
   button appears by itself. Keep video files under 50 MB; for longer ones,
   YouTube is the better choice.
   ========================================================================== */
const VIDEOS = [
  {
    title: "Is it enough to look happy on the outside?",
    note: "Rifa Razack, Psychologist",
    video: "gallery/video1.mp4",
    cover: "gallery/video1-cover.jpg"
  },
  {
    title: "Can diabetes affect the legs?",
    note: "Dr. Shefin S. Yousuf, Consultant General Surgeon",
    video: "gallery/video2.mp4",
    cover: "gallery/video2-cover.jpg"
  },
];

/* ---- Nothing below this line needs changing ----
   Video cards start as one pile and spring out into a fan. Hover to lift one, drag it and it springs back,
   click to play. On phones they are a row to swipe. Adapted from the PhotoGallery React component
   (21st.dev) to plain JavaScript. */
(() => {
  const root = document.querySelector('.vg');
  if (!root) return;
  const list = VIDEOS.filter(v => v && v.title);
  if (!list.length) { root.hidden = true; return; }

  const FAN = 5;                       // cards in the fan
  const DROP = [15, 32, 8, 22, 44];    // how far down each card sits, in pixels
  const TILT = [-3, -1.5, 2, 3, -2.5]; // how far each card leans, in degrees
  const fan = root.querySelector('.vg-fan'), more = root.querySelector('.vg-more');
  const player = root.querySelector('.vg-player'), screen = player.querySelector('.vg-screen');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const youtube = url => (/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(url || '') || [])[1];
  const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text) el.textContent = text; return el; };

  const shown = Math.min(list.length, FAN);
  root.classList.toggle('is-few', shown <= 3); // larger cards, side by side
  list.forEach((v, i) => {
    const id = youtube(v.video), item = make('li', 'vg-item'), card = make('button', 'vg-card');
    item.style.cssText = `--x:${i - (shown - 1) / 2};--y:${DROP[i % FAN]}px;--r:${TILT[i % FAN]}deg;--lift:${TILT[i % FAN] < 0 ? -2 : 2}deg;--i:${i};z-index:${i + 1}`;
    if (i >= FAN) item.classList.add('is-extra');
    card.type = 'button';
    const cover = v.cover || (id && `https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
    if (cover) { const img = make('img'); img.src = cover; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false; card.append(img); }
    const play = make('span', 'vg-play'), icon = make('i', v.video ? 'ph ph-play' : 'ph ph-clock');
    icon.setAttribute('aria-hidden', 'true');
    play.append(icon);
    const text = make('span', 'vg-text');
    text.append(make('span', 'title-3', v.title), make('span', 'caption-4', v.video ? v.note : 'Coming soon'));
    card.append(play, text);
    card.setAttribute('aria-label', v.video ? `Play video: ${v.title}` : `${v.title}, video coming soon`);
    item.append(card);
    fan.append(item);
    handle(card, v);
  });

  /* Hover preview, dragging and clicking */
  function handle(card, v) {
    let drag = null, moved = false, preview = null;
    const file = v.video && !youtube(v.video);
    card.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || !file || reduce.matches || preview) return;
      preview = make('video', 'vg-preview');
      Object.assign(preview, { src: v.video, muted: true, loop: true, playsInline: true });
      card.querySelector('.vg-play').before(preview);
      const clip = preview;
      clip.addEventListener('timeupdate', () => { if (clip.currentTime > 5) clip.currentTime = 0; }); // only the opening seconds
      clip.play().catch(() => {});
    });
    card.addEventListener('pointerleave', () => { if (preview && !drag) { preview.remove(); preview = null; } });
    card.addEventListener('pointerdown', e => {
      moved = false;
      // touch keeps its normal scrolling; only a mouse or pen drags
      if (e.button !== 0 || e.pointerType === 'touch' || !root.classList.contains('is-open') || root.classList.contains('is-all')) return;
      drag = { x: e.clientX, y: e.clientY };
      card.setPointerCapture(e.pointerId);
    });
    card.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (moved) { card.classList.add('is-held'); card.style.translate = `${dx}px ${dy}px`; }
    });
    const drop = () => { drag = null; card.classList.remove('is-held'); card.style.translate = ''; };
    card.addEventListener('pointerup', drop);
    card.addEventListener('pointercancel', drop);
    card.addEventListener('click', () => { if (moved) { moved = false; return; } open(v); });
  }

  /* Player */
  function open(v) {
    const id = youtube(v.video);
    screen.textContent = '';
    screen.className = 'vg-screen';
    if (id) {
      const f = make('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      f.title = v.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      if (/\/shorts\//.test(v.video)) screen.classList.add('is-tall');
      screen.append(f);
    } else if (v.video) {
      const el = make('video');
      Object.assign(el, { src: v.video, controls: true, autoplay: true, playsInline: true });
      if (v.cover) el.poster = v.cover;
      // phone videos are upright: start that way and widen if this one turns out not to be
      screen.classList.add('is-tall');
      el.addEventListener('loadedmetadata', () => screen.classList.toggle('is-tall', el.videoHeight > el.videoWidth));
      el.addEventListener('error', () => { screen.textContent = ''; screen.append(make('p', 'vg-soon body-3', 'This video could not be loaded. Please try again later.')); });
      screen.append(el);
    } else {
      if (v.cover) { const img = make('img'); img.src = v.cover; img.alt = ''; screen.append(img); }
      screen.append(make('p', 'vg-soon body-3', 'This video is coming soon.'));
    }
    player.querySelector('.vg-title').textContent = v.title;
    player.querySelector('.vg-note').textContent = v.note || '';
    player.showModal();
  }
  player.querySelector('.vg-close').addEventListener('click', () => player.close());
  player.addEventListener('click', e => { if (e.target === player) player.close(); }); // a click outside the box
  player.addEventListener('close', () => { screen.textContent = ''; });               // stops the video

  if (list.length > FAN) {
    more.hidden = false;
    more.addEventListener('click', () => {
      const all = root.classList.toggle('is-all');
      more.textContent = all ? 'Show fewer' : 'View all videos';
      more.setAttribute('aria-expanded', all);
    });
  }
  root.querySelector('.vg-credit').hidden = list.every(v => v.video);

  // fan out when the pile scrolls into view
  const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { root.classList.add('is-open'); seen.disconnect(); } }, { threshold: 0.4 });
  seen.observe(fan);
})();
