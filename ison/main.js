/* A small flame, drawn by the graphics chip. Returns null where that is not available. */
function createFlame(w, h) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform float t,k;
    float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.07+11.3;a*=.5;}return s;}
    void main(){
      float y=v.y/mix(.3,1.,k),x=(v.x-.5)*2.;
      x+=(fb(vec2(x*1.1+9.,y*1.6-t*1.1))-.47)*y*1.25;
      float edge=1.-abs(x)/(.74*pow(max(1.-y*.94,0.),.62)+.001);
      float lick=fb(vec2(x*3.6+40.,y*2.3-t*2.5));
      float f=edge*1.05+(lick-.47)*(1.1+y*1.5)-y*.42;
      float a=smoothstep(.0,.3,f)*smoothstep(0.,.035,v.y)*(1.-smoothstep(.8,1.,v.y));
      vec3 c=mix(vec3(.62,.07,.01),vec3(.98,.33,.03),smoothstep(.04,.34,f));
      c=mix(c,vec3(1.,.67,.14),smoothstep(.3,.66,f));c=mix(c,vec3(1.,.93,.62),smoothstep(.66,1.12,f));
      a*=.96;gl_FragColor=vec4(c*a,a);
    }`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const ut = gl.getUniformLocation(pr, 't'), uk = gl.getUniformLocation(pr, 'k');
  return { draw(t, k) { gl.uniform1f(ut, t % 200); gl.uniform1f(uk, k); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return canvas; } };
}

{
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  /* Phones hide and show their browser bar as you scroll. Lengths follow the width only, so the page never shifts under the reader. */
  const root = document.documentElement, probe = document.createElement('div'); probe.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100lvh;visibility:hidden'; document.body.append(probe);
  let mw = 0, tall = 0;
  const measure = () => {
    if (innerWidth !== mw || !navigator.maxTouchPoints) { mw = innerWidth; tall = 0; root.style.setProperty('--u', innerHeight / 100 + 'px'); }
    const t = Math.max(probe.offsetHeight, innerHeight); if (t > tall) { tall = t; root.style.setProperty('--l', t + 'px'); }
  };
  addEventListener('resize', measure); measure();
  const inView = (el, m = 0) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < innerHeight + m; };
  const progress = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - el.firstElementChild.offsetHeight)); };

  /* Eased follow, so wheels and thumbs both feel like one motor. */
  const glide = () => { let v = null; return (p, dt) => (v = v === null || still || Math.abs(p - v) < .0004 ? p : lerp(v, p, 1 - Math.exp(-dt * 11))); };
  /* Splits a line into words that slide in and out of a slot. The plain text stays for screen readers. */
  const slot = (el) => {
    const t = el.textContent.trim(); el.innerHTML = `<span class="sr">${t}</span>` + t.split(/\s+/).map(w => `<span class="w" aria-hidden="true"><i>${w}</i></span>`).join(' ');
    return [...el.querySelectorAll('i')];
  };
  const slide = (words, y) => words.forEach((w, i) => { w.style.transform = `translateY(${(y(i) * 142).toFixed(2)}%)`; });
  const out4 = (x) => 1 - Math.pow(1 - clamp(x), 4);

  /* ------------------------------------------------ 3D mast */
  const stage = $('#stage'), tag = $('#tag'), tagB = tag.firstElementChild;
  const descent = $('#descent'), artpole = $('#artpole'), header = $('header');
  let mast = null;
  try { mast = createMast(stage); } catch (e) { document.documentElement.classList.add('no3d'); }
  let sw = 0, sh = 0, scale = DPR;
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (mast && (w !== sw || h !== sh)) { sw = w; sh = h; mast.resize(w, h, scale); }
  };
  addEventListener('resize', fit); fit();
  /* if a phone cannot keep up, draw fewer pixels rather than fewer frames */
  let slow = 0;
  const pace = (ms) => {
    if (!mast || ms > 250 || intro < 1) return; slow = lerp(slow || ms, ms, .06);
    if (slow > 25 && scale > 1) { scale = Math.max(1, scale - .35); slow = 0; mast.resize(sw, sh, scale); }
  };

  /* ------------------------------------------------ 1. descent */
  const landed = $('.landed'), lowerIt = $('#lowerIt'), sub = $('.open p');
  const wTitle = slot($('.open h1')), wPass = $$('.passing li').map(slot), wLand = slot(landed);
  let hp = 0; const follow = glide();
  /* Opening: the view starts on the technician and tilts up to the camera, 12 m overhead. */
  let intro = still || scrollY > 40 ? 1 : 0, clock = 0, go = false;
  const begin = () => { go = true; document.documentElement.classList.add('ready'); };
  if (mast) { mast.ready.then(begin); setTimeout(begin, 1500); } else begin();
  function drawDescent(t, dt) {
    hp = follow(progress(descent), dt);
    if (go && intro < 1) { clock += Math.min(dt, .1); intro = hp > .03 ? Math.min(1, intro + dt * 3) : Math.max(intro, clock >= 1.9 ? 1 : out4(clock / 1.9)); }
    const T = intro >= 1 ? 9 : clock;
    if (mast) mast.hero(hp, t, still, intro);
    slide(wTitle, i => 1 - out4((T - .12 - i * .07) / .95) - ss(.012 + i * .009, .07 + i * .009, hp));
    const o = ss(.75, 1.35, T) * (1 - ss(.01, .06, hp));
    sub.style.opacity = o; sub.style.visibility = o < .01 ? 'hidden' : '';
    lowerIt.style.opacity = o; lowerIt.style.visibility = o < .01 ? 'hidden' : '';
    /* one line at a time, always in clear sky, timed to the passing arm */
    wPass.forEach((ws, i) => { const a = .14 + i * .205; slide(ws, j => 1 - ss(a + j * .014, a + .05 + j * .014, hp) - ss(a + .16 + j * .01, a + .2 + j * .01, hp)); });
    slide(wLand, j => 1 - ss(.84 + j * .012, .9 + j * .012, hp));
    if (mast && innerWidth < 860) landed.style.left = clamp(mast.edge(170) + 12, 20, innerWidth * .36) + 'px'; else landed.style.left = '';
    if (mast) {
      const [x, y] = mast.tag(-1.02), m = clamp(1 - ss(0, .84, hp)) * 12;
      const eye = hp > .8;
      tagB.textContent = eye ? 'Eye level' : Math.max(2, Math.round(m)) + ' m';
      place(x, y, (1 - ss(.84, .9, hp)) * ss(.9, 1.4, T));
    }
  }
  function place(x, y, o) { tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; tag.style.opacity = o; }

  /* the button plays the whole descent */
  lowerIt.addEventListener('click', () => {
    const from = scrollY, to = descent.offsetTop + descent.offsetHeight - innerHeight, T = still ? 1 : 6200, t0 = performance.now();
    let live = true; const quit = () => { live = false; };
    addEventListener('touchstart', quit, { once: true, passive: true }); addEventListener('wheel', quit, { once: true, passive: true });
    (function step(n) {
      if (!live) return; const k = clamp((n - t0) / T), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      scrollTo(0, lerp(from, to, e)); if (k < 1) requestAnimationFrame(step);
    })(t0);
  });

  /* ------------------------------------------------ film */
  const film = $('#film'); let filmOn = false;
  const kind = innerWidth < 860 ? 'tall' : 'wide';
  film.poster = `assets/ground-${kind}.jpg`; film.src = `assets/ground-${kind}.mp4`;
  if (kind === 'wide') film.style.objectPosition = '30% 50%';
  new IntersectionObserver(([e]) => {
    filmOn = e.isIntersecting; if (still) return;
    if (filmOn) { const q = film.play(); if (q) q.catch(() => {}); } else film.pause();
  }, { threshold: .2, rootMargin: '120px' }).observe(film);

  /* ------------------------------------------------ 2. remote */
  const rem = { H: 12, toH: 12, f: 1, v: 0, dir: 0 };
  const stateEl = $('#state'), keys = { up: $('#up'), stop: $('#stop'), down: $('#down') };
  const say = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  const drive = (d) => { rem.dir = d; keys.up.classList.toggle('on', d > 0); keys.down.classList.toggle('on', d < 0); stateEl.classList.toggle('run', !!d); };
  keys.up.onclick = () => drive(rem.f < 1 ? 1 : 0);
  keys.down.onclick = () => drive(rem.f > 0 ? -1 : 0);
  keys.stop.onclick = () => drive(0);
  $$('input[name=h]').forEach(i => i.addEventListener('change', () => { rem.toH = +i.value; }));
  function drawRemote(t, dt) {
    rem.H = still ? rem.toH : lerp(rem.H, rem.toH, 1 - Math.exp(-dt * 4.5)); if (Math.abs(rem.H - rem.toH) < .01) rem.H = rem.toH;
    const near = rem.dir > 0 ? 1 - rem.f : rem.f, want = rem.dir * .3 * Math.min(1, .12 + near * 7);
    rem.v = rem.dir ? lerp(rem.v, want, 1 - Math.exp(-dt * 6)) : lerp(rem.v, 0, 1 - Math.exp(-dt * 14));
    rem.f = clamp(rem.f + rem.v * dt);
    if ((rem.dir > 0 && rem.f > .999) || (rem.dir < 0 && rem.f < .001)) { rem.f = rem.dir > 0 ? 1 : 0; rem.v = 0; drive(0); }
    const m = Math.max(2, Math.round(lerp(1.5, rem.H, rem.f)));
    const where = rem.f < .001 ? 'at eye level' : 'at ' + m + ' m';
    if (!rem.dir) say(stateEl, 'Camera ' + where); else say(stateEl, rem.dir > 0 ? 'Raising the camera' : 'Lowering the camera');
    if (!mast) return;
    const r = artpole.getBoundingClientRect(), box = $('.remote').getBoundingClientRect(), wide = innerWidth >= 860;
    const base = wide ? .9 : clamp((box.top - 16) / sh, .3, .95), top = wide ? .12 : (r.top + 78) / sh;
    mast.remote(rem.H, rem.f, t, still, { x: wide ? .68 : .76, h: Math.max(.3, wide ? .78 : base - Math.max(top, .06)), base });
    const [x, y] = mast.tag(-1.15);
    tagB.textContent = rem.f < .001 ? 'Eye level' : m + ' m';
    place(x, y, y > 100 && y > r.top + 20 && y < r.bottom - 20 ? 1 : 0);
  }

  /* ------------------------------------------------ 3. wire brake */
  const rig = $('#rig'), snip = $('#snip'), result = $('#result');
  const P = { arm: $('#arm'), rollers: $('#rollers'), wire: $('#wire'), tail: $('#tail'), wT: $('#wedgeT'), wB: $('#wedgeB'), link: $('#link'), spring: $('#spring'), w1: $('#w1'), w2: $('#w2'), tilt: $('#tilt'), limit: $('#limit'), slash: $('#slash'), cue: $('#cue') };
  const DROP = 66, REACH = 23, UP = 30, CUT = 288;
  const cut = { on: false, t: 0, y: CUT, d: 0, b: 0, tail: 0, back: false };
  const site = $('#brake'); $$('#brake .swap > *').forEach(el => { slot(el).forEach((w, i) => w.style.setProperty('--i', i)); });
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [232 + x * c - y * s, 176 + x * s + y * c]; };
  const set = (el, k, v) => el.setAttribute(k, v);
  function drawRig() {
    const { d, b } = cut, a = -b * 26 * Math.PI / 180;
    const [cx, cy] = rot(68, -26, a), [lx, ly] = rot(-4, -52, a), [sx, sy] = rot(24, 0, a);
    const dx = (1 - b) * REACH, dy = dx * .3;
    set(P.arm, 'transform', `translate(0 ${d - UP})`); set(P.rollers, 'transform', `translate(0 ${d - UP})`);
    set(P.w1, 'transform', `translate(70 150) rotate(${-d * 1.75})`); set(P.w2, 'transform', `translate(${cx} ${cy}) rotate(${-d * 1.75})`);
    set(P.tilt, 'transform', `rotate(${a * 180 / Math.PI} 232 176)`);
    set(P.wT, 'transform', `translate(${dx} ${-dy})`); set(P.wB, 'transform', `translate(${dx} ${dy})`);
    const px = 196 + dx;
    set(P.link, 'd', `M${px} ${98 - dy}V${134 + dy}M${px} 116L${lx} ${ly}`);
    let z = `M${sx} 184`; const n = 6, h = 184 - sy; for (let i = 1; i < n; i++) z += `L${sx + (i % 2 ? 9 : -9)} ${184 - h * i / n}`; set(P.spring, 'd', z + `L${sx} ${sy}`);
    /* wire: arm, over wheel 1, through the wedges, over wheel 2, down the pole */
    let w = `M36 ${352 - UP + d}V150A34 34 0 0 1 70 116L${cx} ${cy - 34}A34 34 0 0 1 ${cx + 34} ${cy}`;
    if (!cut.on) w += 'L334 214V1390';
    else {
      const e = cut.y - d - 6, k = Math.exp(-cut.t * 1.5), s = Math.sin(cut.t * 15) * 26 * k, s2 = Math.cos(cut.t * 12) * 20 * k + 8;
      w += `C${cx + 34 + s} ${lerp(cy, e, .4)} ${334 - s} ${lerp(cy, e, .7)} ${334 + s2} ${e}`;
    }
    set(P.wire, 'd', w);
    if (cut.on) {
      const y = cut.y + 6 + cut.tail, k = Math.exp(-cut.t * 1.6), s = Math.sin(cut.t * 13) * 18 * k;
      set(P.tail, 'd', cut.t < 1.3 ? `M334 1390C${334 - s} ${lerp(1390, y, .4)} ${334 + s} ${lerp(1390, y, .8)} ${334 - 12 * (1 - k)} ${y}` : '');
    } else set(P.tail, 'd', '');
  }
  function doCut(y) {
    if (cut.on) return; Object.assign(cut, { on: true, t: 0, y: clamp(y, 270, 400), d: 0, b: 0, tail: 0, back: false });
    P.cue.style.display = 'none'; P.limit.style.opacity = 1; result.textContent = ''; snip.disabled = true;
    if (still) { cut.t = 9; cut.d = DROP; cut.b = 1; cut.tail = 200; bitten(); drawRig(); }
  }
  function bitten() { rig.classList.add('bit'); site.classList.add('held'); /* CSS adds the jolt and the sparks */ result.textContent = 'Held within 20 cm.'; snip.textContent = 'Reset the wire'; snip.disabled = false; if (navigator.vibrate) try { navigator.vibrate([30, 30, 60]); } catch (e) {} }
  function stepRig(dt) {
    if (!cut.on) return false;
    if (cut.back) {
      cut.d = Math.max(0, cut.d - dt * 130); cut.b = Math.max(0, cut.b - dt * 2.4);
      if (!cut.d && !cut.b) { cut.on = false; cut.back = false; P.cue.style.display = ''; P.limit.style.opacity = 0; snip.textContent = 'Cut the wire'; snip.disabled = false; }
      drawRig(); return true;
    }
    const before = cut.t; cut.t += dt;
    const FALL = 1.05, k = clamp(cut.t / FALL);
    cut.b = ss(.12, .97, k); cut.tail = 620 * Math.pow(clamp(cut.t / 1.3), 2);
    const after = Math.max(0, cut.t - FALL);
    cut.d = DROP * k * k + (after ? Math.exp(-after * 7) * Math.sin(after * 34) * 5 : 0);
    if (before < FALL && cut.t >= FALL) bitten();
    drawRig(); return cut.t < 5;
  }
  drawRig();
  snip.addEventListener('click', () => { if (!cut.on) doCut(CUT); else if (!cut.back) { cut.back = true; rig.classList.remove('bit'); site.classList.remove('held'); result.textContent = ''; snip.disabled = true; } });
  {
    let last = null, first = null, trail = [];
    const at = (e) => { const m = rig.getScreenCTM().inverse(); return [e.clientX * m.a + e.clientY * m.c + m.e, e.clientX * m.b + e.clientY * m.d + m.f]; };
    const end = () => { last = first = null; trail = []; set(P.slash, 'd', ''); };
    rig.addEventListener('pointerdown', (e) => { last = first = at(e); trail = [last]; });
    rig.addEventListener('pointermove', (e) => {
      if (!last) return; const p = at(e), y = (p[1] + last[1]) / 2; trail.push(p); if (trail.length > 9) trail.shift();
      set(P.slash, 'd', 'M' + trail.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'));
      if ((last[0] - 334) * (p[0] - 334) <= 0 && last[0] !== p[0] && y > 205) doCut(y);
      last = p;
    });
    /* a plain tap on the wire counts too, a scroll that starts there does not */
    rig.addEventListener('pointerup', (e) => { const p = at(e); if (first && Math.hypot(p[0] - first[0], p[1] - first[1]) < 9 && Math.abs(p[0] - 334) < 26 && p[1] > 205) doCut(p[1]); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => rig.addEventListener(n, end));
  }

  /* ------------------------------------------------ 4. OnHive goes up */
  const hive = $('#onhive .scrub'), rise = $('.rise'), alt = $('.alt'), hivePin = $('#onhive .pin'), drones = $$('.drone'), hiveH = $('#onhive .pin h2');
  const hiveP = glide(), far = $('#onhive .far');
  function drawHive(t, dt) {
    const p = hiveP(progress(hive), dt), W = hivePin.clientWidth, H = hivePin.clientHeight, w = rise.clientWidth, ih = w * 520 / 720, up = ss(0, .66, p);
    const y = lerp(ih * .84, H * (W < 860 ? .6 : .74), up);
    rise.style.transform = `translateY(${-y}px)`; far.style.transform = `translateY(${(-20 + up * 20).toFixed(2)}%)`;
    say(alt, Math.round(up * 30) + ' m');
    const cx = rise.offsetLeft + w * .7, cy = H - y + ih * .42, sway = still ? 0 : t;
    /* the drones fan out in the clear sky between the headline and the hangar */
    const low = W < 860 ? hiveH.offsetTop + hiveH.offsetHeight + 34 : H * .2, room = Math.max(60, H - y - low);
    [[.2, .62, .1], [.54, .16, .75], [.84, .5, .4]].forEach(([fx, fy, ph], i) => {
      const k = ss(.6 + i * .07, .84 + i * .07, p), dr = drones[i], dw = dr.clientWidth;
      const e = k * k * (3 - 2 * k), span = Math.min(W, 1000), X = clamp(lerp(cx, (W < 860 ? 0 : cx - span * .62) + fx * span, e), dw * .6, W - dw * .6), Y = lerp(cy, low + fy * room, .3 * k + .7 * e) + Math.sin(sway * 1.7 + ph * 9) * 5;
      dr.style.opacity = ss(.02, .2, k); dr.style.transform = `translate(${X - dw / 2}px,${Y - dw * .4}px) rotate(${Math.sin(sway * 1.1 + i) * 2.4}deg) scale(${lerp(.45, 1, k)})`;
    });
  }

  /* ------------------------------------------------ 5. RoboM goes along */
  const tun = $('#tunnel'), tx = tun.getContext('2d'), robScrub = $('#robom .scrub'), duty = $('#duty');
  const bot = new Image(); bot.src = 'assets/robom.webp';
  const glowOf = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
  const G = {
    hot: glowOf([[0, 'rgba(255,244,190,.95)'], [.35, 'rgba(255,190,60,.6)'], [1, 'rgba(255,120,0,0)']]),
    fire: glowOf([[0, 'rgba(255,150,30,.8)'], [.5, 'rgba(240,70,10,.38)'], [1, 'rgba(200,30,0,0)']]),
    smoke: glowOf([[0, 'rgba(70,72,76,.42)'], [1, 'rgba(60,62,66,0)']]),
    foam: glowOf([[0, 'rgba(255,255,255,.95)'], [.55, 'rgba(238,246,250,.6)'], [1, 'rgba(230,240,246,0)']]),
    lamp: glowOf([[0, 'rgba(225,240,255,.55)'], [1, 'rgba(180,210,240,0)']])
  };
  const H1 = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
  let tw = 0, th = 0; const robP = glide(), warm = document.createElement('canvas'), wx = warm.getContext('2d');
  const flame = createFlame(220, 300);
  function drawTunnel(t, dt) {
    const p = robP(progress(robScrub), dt), W = tun.clientWidth, H = tun.clientHeight;
    if (W !== tw || H !== th) { tw = W; th = H; tun.width = W * DPR; tun.height = H * DPR; }
    const x = tx; x.setTransform(DPR, 0, 0, DPR, 0, 0);
    const wide = W >= 860, time = still ? 3 : t;
    const go = ss(0, .62, p), dist = Math.max(W * 2.2, 1500), X = go * dist;
    const spray = ss(.68, .72, p) * (1 - ss(.95, .99, p)), out = ss(.72, .93, p), heat = 1 - out;
    const railY = H * (wide ? .4 : .4), road = H * .84, rw = Math.min(W * .66, 430), rh = rw * 339 / 520;
    const rx = lerp(-W * .02, W * (wide ? .3 : .03), ss(0, .3, p)), ry = railY - rh * .24 + Math.sin(X * .05) * .6;
    const fx = rx + rw * 1.13 + (dist - X);
    /* wall */
    let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0f1215'); g.addColorStop(.24, '#252c32'); g.addColorStop(.42, '#4b555d'); g.addColorStop(.8, '#39424a'); g.addColorStop(.84, '#1c2126'); g.addColorStop(1, '#0e1114');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const seam = 210, o1 = -(X % seam);
    for (let a = o1; a < W + seam; a += seam) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(a, H * .3, 2, road - H * .3); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(a + 2, H * .3, 2, road - H * .3); }
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, H * .69, W, 2); x.fillStyle = 'rgba(255,197,36,.75)'; x.fillRect(0, H * .705, W, 5);
    /* lamps */
    const gap = 420, o2 = -(X % gap) + 90;
    for (let a = o2 - gap; a < W + gap; a += gap) { x.globalCompositeOperation = 'lighter'; x.drawImage(G.lamp, a - 160, H * .3 - 60, 470, 340); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#eaf4ff'; x.fillRect(a, H * .325, 150, 7); }
    /* cables */
    x.fillStyle = '#12161a'; for (let i = 0; i < 3; i++) x.fillRect(0, H * .56 + i * 9, W, 4);
    /* road */
    g = x.createLinearGradient(0, road, 0, H); g.addColorStop(0, '#2b3036'); g.addColorStop(1, '#14171a'); x.fillStyle = g; x.fillRect(0, road, W, H - road);
    x.fillStyle = 'rgba(255,255,255,.5)'; for (let a = -((X * 1.25) % 190); a < W + 190; a += 190) x.fillRect(a, lerp(road, H, .5), 96, 5);
    /* glow of the fire on the wall */
    if (fx < W + 700 && heat > .01) {
      const fl = 1 + (still ? 0 : Math.sin(time * 17) * .06 + Math.sin(time * 29) * .05), R = H * .62 * fl;
      g = x.createRadialGradient(fx, road - 50, 10, fx, road - 50, R); g.addColorStop(0, `rgba(255,140,40,${.75 * heat})`); g.addColorStop(.4, `rgba(255,90,10,${.3 * heat})`); g.addColorStop(1, 'rgba(255,80,0,0)');
      x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
    }
    /* rail */
    const rt = railY + rh * .0, rhh = Math.max(12, rh * .1);
    x.fillStyle = '#e2571a'; x.fillRect(0, rt, W, rhh); x.fillStyle = '#ff8a4a'; x.fillRect(0, rt, W, rhh * .22); x.fillStyle = '#a93a0c'; x.fillRect(0, rt + rhh * .8, W, rhh * .2);
    for (let a = -(X % 260); a < W + 260; a += 260) { x.fillStyle = '#3a434b'; x.fillRect(a, H * .3, 9, rt - H * .3); x.fillStyle = '#c0c9cf'; x.fillRect(a - 9, rt + rhh * .34, 5, 5); x.fillRect(a + 12, rt + rhh * .34, 5, 5); }
    /* what the camera sees */
    const ex = rx + rw * .15, ey = ry + rh * .84, aim = lerp(Math.sin(time * .9) * 70 + 40, fx - ex, ss(.5, .62, p));
    g = x.createLinearGradient(ex, ey, ex + aim, road); g.addColorStop(0, 'rgba(255,214,90,.4)'); g.addColorStop(1, 'rgba(255,214,90,0.03)');
    x.fillStyle = g; x.beginPath(); x.moveTo(ex - 5, ey); x.lineTo(ex + aim - 70, road + 14); x.lineTo(ex + aim + 70, road + 14); x.lineTo(ex + 5, ey); x.fill();
    /* fire */
    const size = Math.min(W * .3, 190), n = 64;
    if (fx > -300 && fx < W + 400) {
      for (let i = 0; i < 26; i++) { const ph = (time * (.16 + H1(i) * .1) + H1(i + 9)) % 1, sm = .35 + .65 * Math.max(heat, spray); const s = size * (.5 + ph * 1.5); x.globalAlpha = Math.sin(ph * 3.14) * sm * (p > .985 ? .5 : 1); x.drawImage(G.smoke, fx - s / 2 + (H1(i + 3) - .5) * size * .7 + Math.sin(ph * 5 + i) * 18 - ph * 50, road - size * .5 - ph * H * .5 - s / 2, s, s); }
      const lit = flame && heat > .02 && flame.draw(time, heat);
      if (lit) {
        const fw = size * 1.5, fh = fw * 300 / 220;
        x.globalAlpha = .16; x.save(); x.translate(fx - fw / 2, road + 16); x.scale(1, -.42); x.drawImage(lit, 0, -fh, fw, fh); x.restore(); /* on the wet road */
        x.globalAlpha = 1; x.drawImage(lit, fx - fw / 2, road + 14 - fh, fw, fh);
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = .3; x.drawImage(G.fire, fx - size * 1.3, road - size * 1.35, size * 2.6, size * 2.2);
        for (let i = 0; i < 16; i++) { const ph = (time * (.42 + H1(i) * .3) + H1(i + 77)) % 1; x.globalAlpha = (1 - ph) * heat; x.fillStyle = '#ffb04a'; const r = 1 + H1(i + 4) * 1.3; x.fillRect(fx + (H1(i + 12) - .5) * size * .8 + Math.sin(ph * 7 + i * 2) * 16, road - size * (.35 + ph * 1.9), r, r); }
      }
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n && !flame; i++) {
        const ph = (time * (.75 + H1(i) * .7) + H1(i + 31)) % 1, k = heat * (heat > .02 ? 1 : 0), s = size * (.62 - ph * .42) * (.35 + .65 * k);
        x.globalAlpha = (1 - ph) * Math.min(1, k * 1.6);
        const px = fx + (H1(i + 5) - .5) * size * 1.05 * (1 - ph * .55) + Math.sin(ph * 6 + i + time * 3) * 7, py = road + 6 - ph * size * (1.05 + H1(i + 7) * .75) * (.3 + .7 * k);
        x.drawImage(ph < .38 ? G.hot : G.fire, px - s / 2, py - s / 2, s, s);
      }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      /* foam on the ground */
      for (let i = 0; i < 40; i++) { const k = ss(i / 60, i / 60 + .4, out); if (!k) continue; const s = size * (.16 + H1(i + 50) * .24) * k; x.globalAlpha = .62; x.drawImage(G.foam, fx + (H1(i + 60) - .5) * size * 1.35 - s / 2, road + 8 - H1(i + 70) * size * .22 * (1 - Math.abs(H1(i + 60) - .5) * 1.8) - s / 2, s, s * .52); }
      x.globalAlpha = 1;
    }
    /* discharge */
    if (spray > .01) {
      const nx = rx + rw * .915, ny = ry + rh * .93;
      for (let i = 0; i < 90; i++) {
        const ph = (time * (1.5 + H1(i) * .6) + H1(i + 21)) % 1, s = lerp(rw * .06, size * .62, ph), off = (H1(i + 40) - .5) * size * .75 * ph;
        const px = lerp(nx, fx, 1 - (1 - ph) * (1 - ph) * .55 - (1 - ph) * .45) + off, py = lerp(ny, road, ph * ph * .35 + ph * .65);
        x.globalAlpha = spray * (1 - ph * .72) * .62; x.drawImage(G.foam, px - s / 2, py - s / 2, s, s);
      }
      x.globalAlpha = 1;
    }
    /* what it is tracking */
    const track = ss(.5, .6, p) * (1 - ss(.9, .95, p));
    if (track > .01) {
      const q = size * lerp(1.25, .8, track), qx = Math.min(q, W - 14 - fx), cx = fx, cy = road - size * .5, l = q * .3; x.globalAlpha = track; x.strokeStyle = '#ffc524'; x.lineWidth = 2.5; x.beginPath();
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.moveTo(cx + a * qx - a * l, cy + b * q); x.lineTo(cx + a * qx, cy + b * q); x.lineTo(cx + a * qx, cy + b * q - b * l); }
      x.stroke(); x.globalAlpha = 1;
    }
    if (bot.complete && bot.naturalWidth) {
      x.drawImage(bot, rx, ry, rw, rh);
      const near = heat * ss(W * 1.5, W * .55, fx - rx); /* firelight on the housing */
      if (near > .01) {
        if (warm.width !== 520) { warm.width = 520; warm.height = 339; }
        wx.globalCompositeOperation = 'source-over'; wx.clearRect(0, 0, 520, 339); wx.drawImage(bot, 0, 0, 520, 339); wx.globalCompositeOperation = 'source-in';
        const w = wx.createRadialGradient(560, 430, 40, 560, 430, 470); w.addColorStop(0, 'rgba(255,150,50,.75)'); w.addColorStop(1, 'rgba(255,90,10,0)'); wx.fillStyle = w; wx.fillRect(0, 0, 520, 339);
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = near * (.72 + (still ? 0 : Math.sin(time * 19) * .08)); x.drawImage(warm, rx, ry, rw, rh); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      }
    }
    g = x.createLinearGradient(0, 0, 0, H * .34); g.addColorStop(0, 'rgba(12,15,18,.9)'); g.addColorStop(1, 'rgba(12,15,18,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H * .34);
    const s = p < .4 ? 'On patrol' : p < .69 ? 'Heat detected' : p < .93 ? 'Extinguishing' : 'Fire out';
    say(duty, s); duty.className = s === 'On patrol' ? '' : s === 'Fire out' ? 'done' : 'hot';
  }

  /* ------------------------------------------------ 6. 268 */
  const field = $('#field'), fc = field.getContext('2d'), num = $('#num'); let wave = still ? 99 : -1, fw = 0;
  const RISE = 1.5, TRIP = RISE + .75, DONE = TRIP + 3.7;
  function drawField() {
    const W = field.clientWidth, cols = W < 700 ? 24 : 45, cell = W / cols, rows = Math.ceil(268 / cols), rowH = W < 700 ? 34 : 46, H = rows * rowH;
    if (fw !== W) { fw = W; field.style.height = H + 'px'; field.width = W * DPR; field.height = H * DPR; }
    fc.setTransform(DPR, 0, 0, DPR, 0, 0); fc.clearRect(0, 0, W, H); fc.fillStyle = '#0d2350';
    let up = 0;
    for (let i = 0; i < 268; i++) {
      const c = i % cols, r = Math.floor(i / cols), x = c * cell + cell / 2, b = r * rowH + rowH - 5, u = clamp((wave - i / 268 * RISE) / .42);
      if (wave >= i / 268 * RISE) up++;
      const g = u <= 0 ? 0 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2), h = (rowH - 11) * g;
      fc.globalAlpha = u > 0 ? 1 : .28; fc.fillRect(x - 3.2, b - 1.6, 6.4, 1.6); fc.globalAlpha = 1; if (h < 3) continue;
      const k = clamp((wave - TRIP - (c / cols * .9 + r * .1)) / 1.5), dn = Math.sin(k * Math.PI), y = b - h + 3 + dn * (h - 9);
      fc.fillRect(x - .8, b - h, 1.6, h); fc.fillRect(x - 2.2, b - h - 1, 4.4, 3.4);
      if (dn > .02) fc.fillStyle = '#d8400a'; fc.fillRect(x - cell * .33, y, cell * .66, 2.6); fc.fillRect(x - cell * .33, y + 2.6, 2.6, 2.4); fc.fillRect(x + cell * .33 - 2.6, y + 2.6, 2.6, 2.4); fc.fillStyle = '#0d2350';
    }
    say(num, String(up));
  }
  drawField();
  new IntersectionObserver(([e]) => { if (e.isIntersecting && wave === -1) wave = 0; }, { threshold: .3 }).observe(field);
  field.addEventListener('click', () => { if (wave > DONE && !still) wave = TRIP; });

  /* ------------------------------------------------ 7. back up */
  const finale = $('.finale'), finP = glide(), wEnd = slot($('.finale h2'));
  function drawFinale(t, dt) {
    const p = finP(progress(finale), dt), f = still ? 1 : ss(.04, .78, p), r = finale.getBoundingClientRect();
    /* the question arrives once the arm has cleared the space for it */
    slide(wEnd, i => still || !mast ? 0 : 1 - ss(.68 + i * .011, .76 + i * .011, p)); if (!mast) return;
    mast.hero(0, t, still, 1, still ? 1 : f); const [x, y] = mast.tag(-1.02);
    tagB.textContent = f < .02 ? 'Eye level' : Math.max(2, Math.round(f * 12)) + ' m';
    place(x, y, y > r.top + 20 && y < r.bottom - 20 && y > 40 ? 1 : 0);
  }

  /* ------------------------------------------------ contact */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText('sales1@ison.world'); }
    catch (e) {
      const f = document.createElement('textarea'); f.value = 'sales1@ison.world'; f.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(f); f.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; } f.remove(); copy.focus({ preventScroll: true });
    }
    copy.textContent = ok ? 'Copied' : 'Hold to copy'; setTimeout(() => { copy.textContent = 'Copy'; }, 2200);
  });

  /* ------------------------------------------------ header leaves the stage while you go down */
  let lastY = scrollY, run = 0, away = false;
  function bar() {
    const y = Math.max(0, scrollY), d = y - lastY; lastY = y;
    if (d) run = (d > 0) === (run > 0) ? run + d : d;
    if (y < 50 || run < -18) away = false; else if (run > 10) away = true;
    header.classList.toggle('away', away && !header.querySelector(':focus-visible')); header.classList.toggle('solid', y >= 50);
  }

  /* ------------------------------------------------ loop */
  let prev = performance.now();
  const brake = $('#brake'); let rigLive = false;
  function frame(now) {
    const dt = Math.min(.1, (now - prev) / 1000), t = now / 1000;
    const inHero = inView(descent), inRemote = !inHero && inView(artpole), inEnd = !inHero && !inRemote && inView(finale);
    if (inHero || inRemote || inEnd) pace(now - prev); prev = now;
    stage.style.visibility = inHero || inRemote || inEnd ? '' : 'hidden';
    if (inHero) drawDescent(t, dt); else if (inRemote) drawRemote(t, dt); else if (inEnd) drawFinale(t, dt); else tag.style.opacity = 0;
    if (cut.on && inView(brake)) rigLive = stepRig(dt);
    if (inView(hive)) drawHive(t, dt);
    if (inView(robScrub)) drawTunnel(t, dt);
    if (wave >= 0 && wave < DONE) { wave += dt; drawField(); } else if (fw !== field.clientWidth) drawField();
    bar();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
