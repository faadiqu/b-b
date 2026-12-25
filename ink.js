/* The hero headline inks itself onto the page, word by word, then becomes the real text.
   Adapted from ink-headline by ryanonline1234 (MIT, github.com/ryanonline1234/ease-atlas), without React.
   The words are real text throughout. Reduced motion, or no WebGL2, shows the plain headline. */
(() => {
  const halves = [...document.querySelectorAll('.ap-title .half')];
  if (!halves.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const DURATION = 1800;  // one word soaking in, bleeding and drying
  const STAGGER = 240;    // gap between words
  const BLEED = 0.6, FEATHER = 0.12, NOISE = 2.2, DRY = 0.9, MAX = 8;

  const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.0,1.0); }`;
  // Mask: r = letters, g = word number + 1. A noisy front soaks through each word in reading order,
  // the wet edge bleeds past the letters and pools into an outline, then it dries back to the letter.
  const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 fragColor;
uniform sampler2D uMask; uniform vec2 uRes; uniform float uP[8]; uniform vec2 uSpan[8]; uniform vec4 uTile[8];
uniform float uFeather, uBleed, uNoise, uEm, uLod, uDry; uniform vec3 uInk0, uInk1; uniform vec2 uGrad;
uint hashU(uvec2 p){ uint n=p.x*1664525u^(p.y*22695477u+12345u); n^=n>>15u; n*=2246822519u; n^=n>>13u; n*=3266489917u; n^=n>>16u; return n; }
float hash2(vec2 p){ ivec2 ip=ivec2(floor(p))+32768; return float(hashU(uvec2(ip)))/4294967295.0; }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.0-2.0*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float v=0.0,a=0.5; mat2 m=mat2(0.8,0.6,-0.6,0.8); for(int i=0;i<4;i++){ v+=a*vnoise(p); p=m*p*2.03+11.7; a*=0.5; } return v/0.9375; }
void main(){
  vec4 m0=texelFetch(uMask,ivec2(vUv*uRes),0);
  float unit=floor(m0.g*255.0+0.5);
  if(unit<0.5){ fragColor=vec4(0); return; }
  int k=int(unit)-1; float p=uP[k];
  if(p<=0.0){ fragColor=vec4(0); return; }
  float glyph=m0.r; vec2 px=vUv*uRes, q=px/uEm;
  float n=fbm(q*uNoise+unit*3.17); vec2 span=uSpan[k];
  float lean=clamp((vUv.x-span.x)/max(span.y-span.x,1e-4),0.0,1.0);
  float f=mix(n,lean,0.35), w=max(uFeather,0.01);
  vec2 fq=q*9.0;
  float r1=1.0-abs(2.0*vnoise(vec2(fq.x*3.0+fq.y*1.2,fq.y*0.7-fq.x*0.3)+vnoise(fq*1.7)*1.5)-1.0);
  float r2=1.0-abs(2.0*vnoise(vec2(fq.x*0.6-fq.y*0.4+5.0,fq.y*3.0+fq.x*0.9)+vnoise(fq*1.3+9.0)*1.5)-1.0);
  float fib=pow(max(r1,r2),14.0);
  float t=-w+(1.0+2.0*w)*p;
  float front=1.0-smoothstep(t-w,t+w*0.25,f-fib*w*0.35);
  float band=smoothstep(t-w*0.9,t,f)*(1.0-smoothstep(t,t+w*0.25,f));
  float settle=smoothstep(0.62,uDry,p);
  front=mix(front,1.0,settle);
  float wet=0.8+0.15*band+0.06*(vnoise(q*40.0)-0.5);
  float inside=glyph*front*mix(wet,1.0,settle);
  float soft=textureLod(uMask,vUv,uLod+1.0).r;
  float rag=(fbm(q*6.0+unit*1.3)-0.5)*0.22;
  float grow=1.0-pow(1.0-clamp(p/0.45,0.0,1.0),2.0);
  float level=mix(0.48,0.15,grow*uBleed), s=soft+rag;
  float bled=smoothstep(level-0.025,level+0.025,s)*(1.0-glyph);
  float rim=bled*(1.0-smoothstep(level+0.02,level+0.11,s));
  float fade=smoothstep(0.0,0.06,p)*(1.0-smoothstep(0.45,0.82,p));
  vec4 tile=uTile[k];
  float edge=min(min(px.x-tile.x,tile.z-px.x),min(px.y-tile.y,tile.w-px.y));
  float outside=(bled*0.14+rim*0.62+rim*fib*0.25)*front*fade*smoothstep(0.0,uEm*0.12,edge);
  float a=clamp(inside+outside,0.0,1.0);
  vec3 ink=mix(uInk0,uInk1,clamp((px.x-uGrad.x)/max(uGrad.y-uGrad.x,1.0),0.0,1.0));
  fragColor=vec4(ink*a,a);
}`;

  let order = 0;
  function prepare(half) {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(prog, n);
    // each word in its own span, so it can be measured
    const words = half.textContent.trim().split(/\s+/).slice(0, MAX);
    half.textContent = '';
    const spans = words.map((w, i) => {
      if (i) half.append(' ');
      const s = document.createElement('span');
      s.textContent = w; half.append(s);
      return s;
    });
    const delays = spans.map(() => order++ * STAGGER);
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'ink';
    const tex = gl.createTexture(), ps = new Float32Array(MAX), uP = U('uP');

    function build() {
      const cs = getComputedStyle(half), em = parseFloat(cs.fontSize), dpr = Math.min(devicePixelRatio || 1, 2);
      const box = half.getBoundingClientRect(), pad = Math.ceil(em * 0.35);
      const ox = Math.floor((box.left - pad) * dpr) / dpr, oy = Math.floor((box.top - pad) * dpr) / dpr;
      const W = Math.ceil((box.right + pad - ox) * dpr), H = Math.ceil((box.bottom + pad - oy) * dpr);
      canvas.width = W; canvas.height = H;
      canvas.style.cssText = `left:${ox - box.left}px;top:${oy - box.top}px;width:${W / dpr}px;height:${H / dpr}px`;
      const mask = document.createElement('canvas');
      mask.width = W; mask.height = H;
      const m = mask.getContext('2d');
      m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
      const rects = spans.map(s => s.getBoundingClientRect()), span = new Float32Array(MAX * 2), tile = new Float32Array(MAX * 4);
      const sameRow = (a, b) => a && b && Math.abs(a.top - b.top) < em / 2;
      rects.forEach((r, i) => {
        const L = rects[i - 1], R = rects[i + 1];
        const x0 = sameRow(L, r) ? Math.round(((L.right + r.left) / 2 - ox) * dpr) : 0;
        const x1 = sameRow(r, R) ? Math.round(((r.right + R.left) / 2 - ox) * dpr) : W;
        const y0 = L && !sameRow(L, r) ? Math.round(((L.bottom + r.top) / 2 - oy) * dpr) : 0;
        const y1 = R && !sameRow(r, R) ? Math.round(((r.bottom + R.top) / 2 - oy) * dpr) : H;
        m.fillStyle = `rgb(0,${i + 1},0)`; m.fillRect(x0, y0, x1 - x0, y1 - y0);
        tile.set([x0, H - y1, x1, H - y0], i * 4);
        span.set([(r.left - ox) * dpr / W, (r.right - ox) * dpr / W], i * 2);
      });
      m.globalCompositeOperation = 'lighter'; m.fillStyle = 'rgb(255,0,0)';
      m.font = `${cs.fontStyle} ${cs.fontWeight} ${em * dpr}px ${cs.fontFamily}`;
      if ('letterSpacing' in m) m.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : parseFloat(cs.letterSpacing) * dpr + 'px';
      m.fontKerning = 'normal'; m.textBaseline = 'alphabetic';
      spans.forEach((s, i) => {
        const mark = document.createElement('span');
        mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
        s.append(mark);
        const base = mark.getBoundingClientRect().top;
        mark.remove();
        m.fillText(words[i], (rects[i].left - ox) * dpr, Math.round((base - oy) * dpr));
      });
      gl.viewport(0, 0, W, H);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform2f(U('uRes'), W, H);
      gl.uniform2fv(U('uSpan'), span); gl.uniform4fv(U('uTile'), tile);
      gl.uniform1f(U('uFeather'), FEATHER); gl.uniform1f(U('uBleed'), BLEED); gl.uniform1f(U('uNoise'), NOISE);
      gl.uniform1f(U('uEm'), em * dpr); gl.uniform1f(U('uDry'), DRY);
      gl.uniform1f(U('uLod'), Math.max(0, Math.log2(Math.max(1, em * dpr * 0.12))));
      gl.uniform2f(U('uGrad'), (box.left - ox) * dpr, (box.right - ox) * dpr);
      // the heading fades from black to grey, unless a colour was picked in the Palette panel
      const own = getComputedStyle(half.parentElement).webkitTextFillColor, base = getComputedStyle(half.parentElement).color;
      const picked = own !== base || /-webkit-text-fill-color/.test(document.getElementById('region-styles')?.textContent.match(/\.hero h1\{[^}]*\}/)?.[0] || '');
      const c = m.canvas.getContext('2d');
      c.globalCompositeOperation = 'source-over'; c.fillStyle = own; c.fillRect(0, 0, 1, 1);
      const d = [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255);
      gl.uniform3f(U('uInk0'), ...(picked ? d : [0, 0, 0]));
      gl.uniform3f(U('uInk1'), ...(picked ? d : [0.4, 0.4, 0.4]));
    }
    return {
      build,
      mount() { half.append(canvas); },
      draw(ms) {
        delays.forEach((d, i) => { ps[i] = Math.max(0, Math.min(1, (ms - d) / DURATION)); });
        gl.uniform1fv(uP, ps);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      done() { half.classList.remove('inking'); canvas.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
  }

  const parts = halves.map(prepare);
  if (parts.some(p => !p)) { parts.forEach(p => p && p.done()); return; }
  halves.forEach(h => h.classList.add('inking'));
  let over = false;
  const finish = () => { if (over) return; over = true; removeEventListener('resize', rebuild); parts.forEach(p => p.done()); };
  const rebuild = () => { try { parts.forEach(p => p.build()); } catch (e) { finish(); } };
  const total = DURATION * DRY + (order - 1) * STAGGER + 60;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  (async () => {
    const cs = getComputedStyle(halves[0]);
    await Promise.race([Promise.all([document.fonts.ready, document.fonts.load(`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`)]), wait(1500)]);
    // after a page change, wait for the logo cover to start lifting
    for (let i = 0; i < 60 && document.querySelector('.pt-cover:not(.is-lifting)'); i++) await wait(50);
    rebuild();
    if (over) return;
    parts.forEach(p => p.mount());
    addEventListener('resize', rebuild);
    setTimeout(finish, total + 4000); // never leave the headline hidden
    let start = 0;
    requestAnimationFrame(function step(now) {
      if (over) return;
      start = start || now;
      parts.forEach(p => p.draw(now - start));
      if (now - start < total) requestAnimationFrame(step); else finish();
    });
  })().catch(finish);
})();
