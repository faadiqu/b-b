/* The home page logo as a see-through 3D object, drawn with Three.js.
   The logo is two ribbons, each winding round its own upright axis: orange passes in front, grey behind.
   On arrival the two ribbons turn in from either side and join. After that they sway gently and
   lean towards the pointer. Scrolling unwinds them as the photo opens.
   If Three.js or WebGL is missing, or reduced motion is on, the flat logo.svg is used instead. */
(async () => {
  const hero = document.querySelector('.hero.ap'), slot = hero && hero.querySelector('.ap-logo');
  if (!slot || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;

  const CLEAR = 0.66;      // how solid the logo is: 0 invisible, 1 solid
  const SWAY = 0.3;        // idle turn to each side, in radians
  const LEAN = 0.4;        // extra turn towards the pointer
  const JOIN = 1700;       // time for the two halves to come together, in ms
  const BULGE = 150, THICK = 30;            // ribbon curve and thickness, in logo.svg units
  const WIDE = 1.7, TALL = 1.36;            // canvas size, as multiples of the logo height
  const ORANGE = '#E3622B', GREY = '#CCCFD4';
  // the same eight shapes as logo.svg
  const LEFT = [
    [ORANGE, 'M486 32H458L38 236L348 384H360C436 350 486 290 486 208Z'],
    [GREY, 'M34 239V532L200 612L482 478V447Z'],
    [ORANGE, 'M485 481V775L34 985V689Z'],
    [GREY, 'M38 988L354 836C432 862 480 925 480 1008V1188H472Z']];
  const RIGHT = [
    [GREY, 'M543 32H560L981 239L670 384C594 355 543 294 543 212Z'],
    [ORANGE, 'M990 240V534L545 739L538 735V446Z'],
    [GREY, 'M824 610L984 691L670 838L542 775V740Z'],
    [ORANGE, 'M992 694V988L550 1193H540V998C540 918 592 858 668 840Z']];

  let T;
  try { T = await import('https://unpkg.com/three@0.170.0/build/three.module.min.js'); } catch (e) { return; }
  let renderer;
  try { renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { return; }

  /* Shapes */
  function outline(d) {
    const pts = [];
    let x = 0, y = 0;
    for (const [, c, rest] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
      const n = (rest.match(/-?[\d.]+/g) || []).map(Number);
      if (c === 'M' || c === 'L') [x, y] = n;
      else if (c === 'H') x = n[0];
      else if (c === 'V') y = n[0];
      else if (c === 'C') {
        for (let i = 1; i < 16; i++) {
          const t = i / 16, s = 1 - t, mix = k => s ** 3 * (k ? y : x) + 3 * s * s * t * n[k] + 3 * s * t * t * n[2 + k] + t ** 3 * n[4 + k];
          pts.push([mix(0), mix(1)]);
        }
        x = n[4]; y = n[5];
      } else continue;
      pts.push([x, y]);
    }
    return pts;
  }
  // Slice the shape into thin upright strips, bend them along the ribbon's curve and give them thickness.
  function ribbon(d, from, to, side) {
    const pts = outline(d), xs = pts.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), mid = (from + to) / 2;
    const cuts = [...new Set([...xs, ...Array.from({ length: 41 }, (_, i) => lo + (hi - lo) * i / 40)])].sort((a, b) => a - b);
    const cols = cuts.map(x => {
      const at = Math.min(hi - 0.01, Math.max(lo + 0.01, x)), ys = [];
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        if ((p[0] <= at) !== (q[0] <= at)) ys.push(p[1] + (q[1] - p[1]) * (at - p[0]) / (q[0] - p[0]));
      });
      const z = side * BULGE * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - from) / (to - from))));
      return { x: x - mid, top: 612 - Math.min(...ys), low: 612 - Math.max(...ys), f: z + THICK / 2, b: z - THICK / 2 };
    });
    const pos = [], index = [];
    const strip = (a, b) => { // a and b: the two long edges, listed so that the face points outwards
      const base = pos.length / 3;
      cols.forEach(c => pos.push(...a(c), ...b(c)));
      for (let i = 0; i < cols.length - 1; i++) { const k = base + i * 2; index.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    };
    const FT = c => [c.x, c.top, c.f], FL = c => [c.x, c.low, c.f], BT = c => [c.x, c.top, c.b], BL = c => [c.x, c.low, c.b];
    strip(FT, FL); strip(BL, BT); strip(BT, FT); strip(FL, BL);
    const cap = (...p) => { const k = pos.length / 3; p.forEach(v => pos.push(...v)); index.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const first = cols[0], last = cols[cols.length - 1];
    cap(FT(first), BT(first), BL(first), FL(first));
    cap(FT(last), FL(last), BL(last), BT(last));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos.map(v => v / 1224), 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }

  /* Scene */
  const scene = new T.Scene(), logo = new T.Group();
  scene.add(logo);
  const camera = new T.PerspectiveCamera(20, WIDE / TALL, 0.1, 20);
  camera.position.z = TALL / 2 / Math.tan(T.MathUtils.degToRad(10));
  // soft studio panels for the surface to reflect
  const studio = new T.Scene();
  studio.background = new T.Color('#cfc6c0');
  [[0, 5, 2, 7, 2, 7], [-5, 1, 3, 2, 6, 5], [5, 0, 2, 1.5, 6, 3]].forEach(([x, y, z, w, h, power]) => {
    const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(power, power, power), side: T.DoubleSide }));
    panel.position.set(x, y, z); panel.lookAt(0, 0, 0); studio.add(panel);
  });
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.04).texture;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();
  const sun = new T.DirectionalLight('#ffffff', 1.3);
  sun.position.set(-1.5, 2, 3);
  scene.add(sun);

  // a little of its own light keeps the colour true to the flat logo
  const skin = colour => new T.MeshPhysicalMaterial({ color: colour, emissive: colour, emissiveIntensity: colour === ORANGE ? 0.5 : 0.3, transparent: true, opacity: CLEAR, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15, depthWrite: false });
  const skins = { [ORANGE]: skin(ORANGE), [GREY]: skin(GREY) };
  const half = (parts, from, to) => {
    const g = new T.Group(), x = ((from + to) / 2 - 512) / 1224;
    parts.forEach(([colour, d]) => {
      const m = new T.Mesh(ribbon(d, from, to, colour === ORANGE ? 1 : -1), skins[colour]);
      m.renderOrder = colour === ORANGE ? 1 : 0;
      g.add(m);
    });
    g.position.x = x;
    logo.add(g);
    return { g, x };
  };
  const left = half(LEFT, 34, 486), right = half(RIGHT, 538, 992);

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `width:${WIDE * 100 / 0.85}%;height:${TALL * 100}%`;
  slot.append(canvas);
  function size() {
    const h = slot.clientHeight;
    if (!h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(h * WIDE, h * TALL, false);
    wake();
  }

  /* Movement */
  const aim = { x: 0, y: 0 }, now = { x: 0, y: 0 };
  let start = 0, last = 0, clock = 0, frame = 0, seen = true;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    aim.x = e.clientX / innerWidth * 2 - 1; aim.y = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { aim.x = aim.y = 0; });

  const busy = () => document.querySelector('.pt-cover:not(.is-lifting)'); // the page-change logo is showing
  const awake = () => seen && !document.hidden && hero.classList.contains('is-live') && (hero.open || 0) < 0.25;
  function wake() { if (!frame && awake()) { last = 0; frame = requestAnimationFrame(step); } }
  function step(t) {
    frame = 0;
    if (!awake()) return;
    frame = requestAnimationFrame(step);
    if (busy()) { last = 0; return; }
    const dt = last ? Math.min(50, t - last) : 16;
    last = t; clock += dt;
    start = Math.min(1, start + dt / JOIN);
    const join = 1 - (1 - start) ** 4, apart = 1 - join, open = Math.min(1, (hero.open || 0) / 0.22);
    const ease = 1 - Math.exp(-dt / 220);
    now.x += (aim.x - now.x) * ease; now.y += (aim.y - now.y) * ease;
    const s = clock / 1000;
    logo.rotation.y = join * (Math.sin(s * 0.6) * SWAY + now.x * LEAN);
    logo.rotation.x = join * (Math.sin(s * 0.45 + 1) * 0.06 + now.y * LEAN * 0.45);
    logo.position.y = Math.sin(s * 0.8) * 0.008;
    // the halves turn in from either side and join; scrolling unwinds them again
    const turn = apart * 2.6 + open * 1.5 + Math.sin(s * 0.5) * 0.06, gap = apart * 0.26 + open * 0.05;
    left.g.rotation.y = -turn; right.g.rotation.y = turn;
    left.g.position.x = left.x - gap; right.g.position.x = right.x + gap;
    canvas.style.opacity = Math.min(1, start * 2.5);
    renderer.render(scene, camera);
  }

  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); frame = 0; seen = false; canvas.remove(); slot.classList.remove('is-3d'); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(hero);
  new ResizeObserver(size).observe(slot);
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);
  slot.classList.add('is-3d');
  size();
})();
