/* ==========================================================================
   HOSPITAL EVENTS
   This is the only file to change when you add an event.

   To add one: copy the example block below, paste it inside the square
   brackets of EVENTS, remove the // marks and fill in your details.

   - date:  year-month-day, for example "2027-01-15"
   - time:  any wording, for example "9 am to 1 pm"            (optional)
   - place: where in the hospital                               (optional)
   - about: one or two sentences about the event
   - photo: a picture saved in the events folder                (optional)
   - link:  a page to open, for example "book.html"             (optional)
   - linkText: the words on that button, for example "Register" (optional)

   Events show under "Coming up" until their day has passed, then move to
   "Past events" by themselves. The home page shows the next three.

   Example:
   {
     title: "Free diabetes screening camp",
     date: "2027-01-15",
     time: "9 am to 1 pm",
     place: "Outpatient block",
     about: "Free blood sugar and blood pressure checks. No booking needed.",
     photo: "events/diabetes-camp.jpg",
     link: "tel:+919072647609",
     linkText: "Call to register"
   },
   ========================================================================== */
const EVENTS = [

];

/* ---- Nothing below this line needs changing ---- */
(function () {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const list = EVENTS.filter(e => e && e.title && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''))
    .map(e => { const [y, m, d] = e.date.split('-').map(Number); return Object.assign({}, e, { when: new Date(y, m - 1, d) }); });
  const upcoming = list.filter(e => e.when >= today).sort((a, b) => a.when - b.when);
  const past = list.filter(e => e.when < today).sort((a, b) => b.when - a.when);

  function card(e, level) {
    const d = e.when, h = 'h' + level;
    const meta = [e.time, e.place].filter(Boolean).map(esc).join(' · ');
    const full = d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
    return '<article class="card ev rv">' +
      (e.photo ? '<img class="ev-pic" src="' + esc(e.photo) + '" alt="" loading="lazy" decoding="async">' : '') +
      '<div class="ev-body">' +
        '<time class="ev-date" datetime="' + esc(e.date) + '"><span class="heading-4">' + d.getDate() + '</span><span class="caption-3">' + months[d.getMonth()] + ' ' + d.getFullYear() + '</span></time>' +
        '<div><' + h + ' class="title-2">' + esc(e.title) + '</' + h + '>' +
        '<p class="sr-only">' + full + '</p>' +
        (meta ? '<p class="caption-2 ev-meta">' + meta + '</p>' : '') +
        (e.about ? '<p class="body-6 mute">' + esc(e.about) + '</p>' : '') +
        (e.link ? '<a class="btn btn-quiet button-sm ev-link" href="' + esc(e.link) + '">' + esc(e.linkText || 'Find out more') + '</a>' : '') +
        '</div>' +
      '</div></article>';
  }
  function fill(el, items, level) {
    if (!el) return;
    if (items.length) { el.innerHTML = items.map(e => card(e, level)).join(''); el.hidden = false; }
    const empty = document.querySelector('[data-events-empty="' + el.dataset.events + '"]');
    if (empty) empty.hidden = items.length > 0;
    const wrap = el.closest('[data-events-section]');
    if (wrap && wrap.dataset.eventsSection === 'hide-when-empty') wrap.hidden = items.length === 0;
  }
  fill(document.querySelector('[data-events="home"]'), upcoming.slice(0, 3), 3);
  fill(document.querySelector('[data-events="upcoming"]'), upcoming, 3);
  fill(document.querySelector('[data-events="past"]'), past, 3);
})();
