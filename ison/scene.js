/* The 3D high mast. Modelled on ISON's AHM-12/20/30: a fixed blue head,
   a white arm that travels, two hooded cameras, a cabinet at the base.
   Units are metres. */
window.createMast = function (canvas) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(60, 1, 0.3, 400);
  const loader = new T.TextureLoader();
  let waiting = 0, allIn; const ready = new Promise(r => { allIn = r; });
  const tex = (src) => { waiting++; const t = loader.load(src, () => { if (!--waiting) allIn(); }); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

  /* Sky: matched to the footage used in the next section. */
  const skyMat = (hdr) => new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){
        vec3 v=normalize(d);float y=max(v.y,0.);
        vec3 lo=vec3(.845,.95,.99),mi=vec3(.56,.79,.955),hi=vec3(.22,.53,.83),ze=vec3(.12,.38,.70);
        vec3 c=mix(lo,mi,smoothstep(0.,.26,y));c=mix(c,hi,smoothstep(.2,.68,y));c=mix(c,ze,smoothstep(.62,1.,y));
        vec2 q=v.xz/(v.y+.22);
        float w=fb(q*vec2(.62,2.9)+fb(q*1.3)*.9);
        c=mix(c,vec3(1.),smoothstep(.46,.92,w)*.46*smoothstep(.03,.3,y));
        ${hdr ? 'float s=max(dot(v,normalize(vec3(.55,.62,.56))),0.);c=pow(c,vec3(2.2))*1.15+vec3(1.,.95,.86)*pow(s,60.)*22.;if(v.y<0.)c=vec3(.34,.36,.37);' : ''}
        gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/190.,1.);
      }`
  });
  const sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), skyMat(false));
  scene.add(sky);
  {
    const envScene = new T.Scene();
    envScene.add(new T.Mesh(new T.SphereGeometry(50, 32, 20), skyMat(true)));
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(envScene, 0.02).texture;
    scene.environmentIntensity = 0.62;
    pm.dispose();
  }

  const sun = new T.DirectionalLight(0xfff3dd, 2.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 2048);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, near: 1 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  /* Materials */
  const std = (color, roughness, metalness = 0, extra) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const grey = (v, a) => `rgba(${v},${v},${v},${a})`, any = (n) => Math.random() * n;
  const brushed = canvasTex(256, 256, (x) => { x.fillStyle = '#f1f3f4'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { x.fillStyle = grey(any(1) < .5 ? 255 : 150, .05 + any(.09)); x.fillRect(any(256) - 60, any(256), 60 + any(160), 1); } });
  const powder = canvasTex(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 2600; i++) { x.fillStyle = grey(any(1) < .5 ? 255 : 170, .28); x.fillRect(any(128), any(128), 1, 1); } }); powder.repeat.set(3, 3);
  const M = {
    blue: std(0x1f50c4, 0.44, 0.12, { map: powder }),
    alu: std(0xdfe3e6, 0.38, 0.42, { map: brushed }),
    white: std(0xf0f2f3, 0.42),
    grey: std(0xc3c9cd, 0.48, 0.15),
    dark: std(0x23292f, 0.6),
    black: std(0x0b0e11, 0.32),
    steel: std(0x9aa5ac, 0.44, 0.75, { flatShading: true }),
    rope: std(0x5b646b, 0.4, 0.8),
    glass: new T.MeshPhysicalMaterial({ color: 0x0a1526, roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }),
    iris: std(0x2a3f86, 0.25, 0.6),
    concrete: std(0xb4b5b0, 0.95)
  };
  const mark = tex(TEX.mark);
  const decal = (w, x, y, z, ry = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, w * 410 / 1060), new T.MeshBasicMaterial({ map: mark, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, z); m.rotation.y = ry; return m;
  };
  const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => {
    const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o;
  };
  const extrude = (pts, depth, bevel = 0.012) => {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    g.translate(0, 0, -depth / 2); return g;
  };
  const roundRect = (w, h, r, rb = r) => {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + rb, y); s.lineTo(x + w - rb, y); s.quadraticCurveTo(x + w, y, x + w, y + rb);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + rb); s.quadraticCurveTo(x, y, x + rb, y); return s;
  };
  const slab = (w, h, d, r, rb, m) => {
    const g = new T.ExtrudeGeometry(roundRect(w, h, r, rb), { depth: d, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
    g.translate(0, 0, -d / 2); return mesh(g, m);
  };

  /* Mast */
  const mast = new T.Group(); scene.add(mast);
  const poleGeo = extrude([[-.18, -.05], [-.12, -.11], [.12, -.11], [.18, -.05], [.18, .05], [.12, .11], [-.12, .11], [-.18, .05]], 1, 0);
  poleGeo.rotateX(-Math.PI / 2); poleGeo.translate(0, .5, 0);
  const pole = mesh(poleGeo, M.steel); mast.add(pole);
  mast.add(mesh(new T.BoxGeometry(.74, .16, .6), M.blue, 0, .2, 0));
  mast.add(mesh(new T.BoxGeometry(1.5, .12, 1.3), M.concrete, 0, .06, 0));

  /* Cabinet: blue wrap, grey door */
  const cab = new T.Group(); cab.position.set(-.02, .66, .28); mast.add(cab);
  cab.add(slab(.5, .72, .3, .03, .03, M.blue));
  cab.add(mesh(new T.BoxGeometry(.415, .615, .02), M.dark, .03, -.01, .162));
  cab.add(mesh(new T.BoxGeometry(.4, .6, .02), M.alu, .03, -.01, .168));
  const vents = canvasTex(256, 64, (x) => { x.clearRect(0, 0, 256, 64); x.fillStyle = '#1c2227'; for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) if (i % 8 !== 7) { x.beginPath(); x.arc(9 + i * 16, 8 + j * 16, 4.4, 0, 7); x.fill(); } });
  { const g = new T.Mesh(new T.PlaneGeometry(.3, .075), new T.MeshBasicMaterial({ map: vents, transparent: true })); g.position.set(.03, -.235, .1795); cab.add(g); }
  cab.add(mesh(new T.BoxGeometry(.022, .11, .022), M.dark, -.1, .02, .188)); cab.add(mesh(new T.CylinderGeometry(.009, .009, .02, 12).rotateX(Math.PI / 2), M.steel, -.1, -.065, .186));
  cab.add(mesh(new T.BoxGeometry(.58, .03, .46), M.blue, 0, .37, .06)); for (const k of [-1, 1]) { const w = mesh(extrude([[-.17, .36], [-.17, .1], [-.14, .1], [.29, .355]], .012, .003), M.blue, k * .283, 0, 0); w.rotation.y = -Math.PI / 2; cab.add(w); }

  /* Head: stays at the top */
  const head = new T.Group(); mast.add(head);
  const dots = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#2a3036'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#0c0f12';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 4, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  head.add(mesh(new T.BoxGeometry(.66, .34, .6), std(0xffffff, .7, 0, { map: dots }), 0, .16, 0));
  head.add(mesh(new T.BoxGeometry(.72, .03, .74), M.blue, 0, .345, 0));
  for (const s of [1, -1]) {
    const p = slab(.72, .8, .035, .03, .1, M.blue); p.position.set(0, -.04, s * .36); head.add(p);
  }
  head.add(decal(.5, 0, -.08, .3875));
  head.add(mesh(new T.CylinderGeometry(.018, .022, 1.15, 10), M.white, 0, .93, 0));
  head.add(mesh(new T.CylinderGeometry(.03, .03, .08, 10), M.grey, 0, 1.42, 0));
  for (let i = 0; i < 3; i++) {
    const r = mesh(new T.CylinderGeometry(.005, .005, .34, 5), M.steel); const a = i * 2.094;
    r.position.set(Math.cos(a) * .1, 1.57, Math.sin(a) * .1); r.rotation.set(Math.sin(a) * .75, 0, -Math.cos(a) * .75); head.add(r);
  }
  head.add(mesh(new T.CylinderGeometry(.012, .012, .5, 6), M.white, 0, 1.7, 0));

  /* Travelling arm. Origin is the arm's top surface. */
  const arm = new T.Group(); mast.add(arm);
  arm.add(mesh(extrude([[-.95, 0], [-.95, -.15], [-.78, -.2], [-.36, -.34], [.36, -.34], [.78, -.2], [.95, -.15], [.95, 0]], .44), M.alu));
  for (const s of [-1, 1]) {
    arm.add(mesh(new T.BoxGeometry(.005, .325, .003), M.dark, s * .37, -.17, .2325, false));
    arm.add(mesh(new T.BoxGeometry(.004, .17, .003), M.dark, s * .79, -.1, .2325, false));
    for (const [x, y] of [[.33, -.045], [.33, -.29], [.42, -.045], [.42, -.27], [.74, -.04], [.74, -.175], [.84, -.04], [.84, -.15]]) { const b = mesh(new T.CylinderGeometry(.0105, .0105, .008, 10), M.grey, s * x, y, .234, false); b.rotation.x = Math.PI / 2; arm.add(b); }
    arm.add(mesh(new T.BoxGeometry(.5, .012, .4), M.dark, s * .7, .004, 0));
  }
  arm.add(mesh(new T.CylinderGeometry(.27, .27, .03, 24), M.dark, 0, -.355, 0));
  arm.add(mesh(new T.BoxGeometry(.46, .05, .34), M.dark, 0, .02, 0));

  const units = [];
  for (const s of [-1, 1]) {
    const u = new T.Group(); u.position.set(s * .7, .02, .02); arm.add(u);
    u.add(mesh(new T.CylinderGeometry(.075, .085, .04, 20), M.grey, 0, .0, 0));
    const pan = new T.Group(); u.add(pan);
    const yoke = slab(.2, .24, .17, .05, .03, M.white); yoke.position.y = .145; pan.add(yoke);
    const knob = mesh(new T.CylinderGeometry(.045, .045, .25, 18), M.dark, 0, .16, 0); knob.rotation.z = Math.PI / 2; pan.add(knob);
    const tilt = new T.Group(); tilt.position.y = .35; pan.add(tilt);
    tilt.add(mesh(new T.BoxGeometry(.17, .16, .42), M.grey, 0, 0, .02));
    tilt.add(mesh(new T.BoxGeometry(.176, .166, .05), M.dark, 0, 0, .225));
    const ring = (r, d, m, z) => { const c = mesh(new T.CylinderGeometry(r, r, d, 36), m, 0, -.004, z); c.rotation.x = Math.PI / 2; tilt.add(c); };
    ring(.074, .05, M.black, .262); ring(.062, .052, M.dark, .264); ring(.052, .054, M.iris, .265); ring(.049, .056, M.glass, .266); ring(.02, .058, M.black, .2665);
    const glass = mesh(new T.SphereGeometry(.075, 28, 14, 0, 6.283, 0, .8), M.glass, 0, -.004, .238, false); glass.rotation.x = Math.PI / 2; tilt.add(glass);
    tilt.add(mesh(new T.BoxGeometry(.25, .016, .66), M.blue, 0, .115, .06));
    for (const k of [-1, 1]) {
      const side = mesh(extrude([[-.25, .115], [-.31, -.03], [-.02, -.075], [.2, -.045], [.3, .02], [.39, .115]], .01, .003), M.blue);
      side.castShadow = false; side.rotation.y = -Math.PI / 2; side.position.x = k * .12; tilt.add(side);
      tilt.add(decal(.24, k * .1275, .04, -.02, k * Math.PI / 2));
    }
    units.push({ pan, tilt, s });
  }

  const ropeGeo = new T.CylinderGeometry(.009, .009, 1, 6); ropeGeo.translate(0, .5, 0);
  const ropes = [-.265, .265].map(x => { const r = mesh(ropeGeo, M.rope, x, 0, .0, false); mast.add(r); return r; });

  /* Ground, guard rail, and ISON's toll-plaza footage as the backdrop */
  const groundTex = canvasTex(1024, 1024, (x) => {
    x.fillStyle = '#92989b'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 70; i++) { const r = 60 + any(200), a = any(1024), b = any(1024), v = any(1) < .55 ? 70 : 190; for (const [ox, oy] of [[0, 0], [1024, 0], [0, 1024], [-1024, 0], [0, -1024]]) { const g = x.createRadialGradient(a + ox, b + oy, 0, a + ox, b + oy, r); g.addColorStop(0, grey(v, .085)); g.addColorStop(1, grey(v, 0)); x.fillStyle = g; x.fillRect(a + ox - r, b + oy - r, r * 2, r * 2); } }
    for (let i = 0; i < 26000; i++) { x.fillStyle = grey(90 + any(120) | 0, .34); x.fillRect(any(1024), any(1024), 1.5, 1.5); }
    for (const k of [0, 512]) { x.fillStyle = 'rgba(48,55,60,.62)'; x.fillRect(k, 0, 3, 1024); x.fillRect(0, k, 1024, 3); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(k + 3, 0, 2, 1024); x.fillRect(0, k + 3, 1024, 2); }
  }); groundTex.repeat.set(40, 136 / 6);
  const ground = new T.Mesh(new T.PlaneGeometry(240, 136), new T.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 68 - 5.2); ground.receiveShadow = true; scene.add(ground);

  const railProfile = [[0, 0], [.05, .06], [0, .12], [.05, .18], [0, .24], [-.02, .24], [.02, .18], [-.03, .12], [.02, .06], [-.02, 0]];
  const railG = extrude(railProfile, 220, 0); railG.rotateY(Math.PI / 2);
  const rail = mesh(railG, std(0xb9c1c6, .4, .55), 0, .48, -4.6, false); scene.add(rail);
  for (let i = -20; i <= 20; i++) scene.add(mesh(new T.BoxGeometry(.1, .7, .08), M.grey, i * 3 + 1.2, .35, -4.75, false));

  const gate = tex(TEX.gate); gate.wrapS = T.MirroredRepeatWrapping; gate.repeat.x = 3; gate.offset.x = 1; /* the middle copy must read the right way round */
  const K = .052;
  const plate = new T.Mesh(new T.PlaneGeometry(1420 * K * 3, 885 * K), new T.MeshBasicMaterial({ map: gate, transparent: true, toneMapped: false, depthWrite: false }));
  plate.position.set(9, 1.55 + (655 - 442.5) * K, -46); scene.add(plate);

  const soft = tex(TEX.soft); soft.wrapS = T.MirroredRepeatWrapping; soft.repeat.x = 3; soft.offset.x = 1;
  const blur = new T.Mesh(plate.geometry, new T.MeshBasicMaterial({ map: soft, transparent: true, toneMapped: false, depthWrite: false, opacity: 0 })); blur.renderOrder = 1; scene.add(blur);

  /* Traffic keeps moving behind the rail. Positions are in backdrop pixels, along the lane in the picture. */
  const CW = 295, CH = 173; const car = new T.Mesh(new T.PlaneGeometry(CW * K, CH * K).translate(0, CH * K / 2, 0), new T.MeshBasicMaterial({ map: tex(TEX.car), transparent: true, toneMapped: false, depthWrite: false })); car.renderOrder = .5; car.position.z = .02; plate.add(car);
  function drive(sec, still, focus) {
    const u = still ? .62 : (sec % 9.5) / 7, w = 1 / lerp(1 / 58, 1 / 460, Math.min(u, 1)); car.visible = u < 1 && focus < .99;
    car.scale.setScalar(w / 271); car.position.x = (195 + (w - 65) / .414 - 710) * K; car.position.y = (442.5 - (716 + (w - 65) * .659)) * K; car.material.opacity = Math.min(1, u * 9) * (1 - focus);
  }

  /* The technician */
  const person = new T.Group(), feet = new T.Group(); scene.add(person, feet);
  const sprite = (src, w, h, foot) => {
    const H = 1.8, W = H * w / h;
    const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: tex(src), transparent: true, toneMapped: false, depthWrite: false }));
    m.position.set(W * (.5 - foot), H / 2 - .012, 0); m.renderOrder = 3; person.add(m);
    /* the same outline, laid on the ground away from the sun */
    const f = new T.Mesh(new T.PlaneGeometry(W, 2.15).translate(W * (.5 - foot), 1.06, 0), new T.MeshBasicMaterial({ color: 0x0b1622, map: m.material.map, transparent: true, depthWrite: false, opacity: .4 }));
    f.rotation.order = 'YXZ'; f.rotation.set(-Math.PI / 2, .652, 0); f.position.y = .012; f.renderOrder = 2; feet.add(f); m.userData.fall = f; return m;
  };
  const look = sprite(TEX.look, 194, 682, .62), hands = sprite(TEX.hands, 289, 682, .74);
  const blob = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(14,22,32,.62)'); g.addColorStop(1, 'rgba(14,22,32,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c);
    const m = new T.Mesh(new T.PlaneGeometry(1.1, .55), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .012; return m;
  })();
  person.add(blob);
  { const m = new T.Mesh(blob.geometry, blob.material.clone()); m.rotation.x = -Math.PI / 2; m.scale.set(2.3, 4.2, 1); m.position.set(0, .006, 0); m.material.opacity = .62; scene.add(m); } /* contact shadow under the footing */

  /* ---- state ---- */
  const S = { H: 12, y: 0, look: 0, t: 0 };
  let W = 1, Hh = 1;
  const v = new T.Vector3(), camP = new T.Vector3(), tgt = new T.Vector3();
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const DOCK = 1.2, topY = (H) => H - .3;

  let sunH = 0;
  function aimSun() {
    if (Math.abs(sunH - S.H) > .02) { const c = sun.shadow.camera, h = S.H * .383 + 1.5; sunH = S.H; c.top = h; c.bottom = -h; c.far = S.H * 1.7 + 26; c.updateProjectionMatrix(); }
    const k = 1 + S.H / 24; sun.target.position.set(0, S.H / 2, 0); sun.position.set(6.5 * k, S.H / 2 + 9 * k, 8.5 * k);
  }
  function place() {
    pole.scale.y = S.H - .1; head.position.y = S.H;
    arm.position.y = S.y;
    ropes.forEach(r => { r.position.y = S.y - .02; r.scale.y = Math.max(.01, S.H - .1 - S.y); });
    aimSun();
    for (const u of units) {
      const idle = Math.sin(S.t * .5 + u.s) * .5 + u.s * .35;
      u.pan.getWorldPosition(v);
      const aim = Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      u.pan.rotation.y = lerp(idle, aim, S.look);
      const up = Math.atan2(cam.position.y - (v.y + .33), Math.hypot(cam.position.x - v.x, cam.position.z - v.z));
      u.tilt.rotation.x = lerp(.16, -up, S.look);
    }
    feet.position.copy(person.position); for (const m of [look, hands]) { const o = m.material.opacity; m.visible = m.userData.fall.visible = o > .01; m.userData.fall.material.opacity = o * .4; }
    person.rotation.y = Math.atan2(cam.position.x - person.position.x, cam.position.z - person.position.z) * .9;
  }
  const seen = (sx) => { v.set(sx, -.3, .5).unproject(cam).sub(cam.position); return cam.position.x + v.x * (-46 - cam.position.z) / v.z; };
  function backdrop(wide, k, focus = 0) {
    /* grow and slide the picture so its own edges stay just off screen, on any screen shape */
    cam.updateMatrixWorld(); const a = seen(-1) - .7, b = seen(1) + .7, half = 710 * K; k = Math.max(k, (b - a) / (2 * half));
    const x = Math.max(b - half * k, Math.min((wide ? -16 : 9) * k, a + half * k));
    plate.scale.setScalar(k); plate.position.set(x, 1.55 + 212.5 * K * k, -46); blur.scale.copy(plate.scale); blur.position.copy(plate.position); blur.visible = focus > .01; blur.material.opacity = focus; drive(performance.now() / 1000, !S.t, focus); }
  function view(px, py, pz, tx, ty, tz, fov, ox, oy) {
    cam.fov = fov; cam.aspect = W / Hh;
    cam.position.set(px, py, pz); cam.lookAt(tx, ty, tz);
    cam.setViewOffset(W, Hh, ox * W, oy * Hh, W, Hh);
    cam.updateProjectionMatrix();
  }

  return {
    DOCK, topY,
    resize(w, h, dpr) { W = w; Hh = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); },
    /* p: 0 = arm at the top, 1 = arm in front of the technician */
    ready,
    /* intro: 0 looks at the technician, 1 has tilted up to the head. lift >= 0 replays the opening view with the arm going up. */
    hero(p, t, still, intro = 1, lift = -1) {
      const wide = W / Hh > .9, H = S.H = 12;
      const up = lift >= 0; S.y = up ? lerp(DOCK, topY(H), lift) : lerp(topY(H), DOCK, ss(0, .84, p)); const y = up ? topY(H) : S.y;
      S.t = still ? 0 : t; S.look = ss(.7, .92, p);
      person.position.set(lerp(1.02, 1.42, ss(.3, .8, p)), 0, .4);
      const near = ss(.3, .92, p), g = ss(.835, .86, p);
      look.material.opacity = 1 - g; hands.material.opacity = g;
      const fov = wide ? 46 : 62;
      const z0 = wide ? 18 : 11.6;
      const az = lerp(-.12, .2, ss(.1, .9, p)), r = lerp(z0, wide ? 4.5 : 3.75, near);
      const tx = lerp(0, wide ? .55 : .8, near);
      const eye = lerp(1.55, 1.5, near);
      /* hold the arm at a chosen height on screen, so it always sinks as you scroll */
      const half = Math.tan(fov * Math.PI / 360), n = lerp(wide ? .55 : .58, wide ? -.44 : -.38, ss(0, .9, p)) + (1 - intro) * 1.2;
      const ty = eye + r * Math.tan(Math.atan2(y - eye, r) - Math.atan(n * half));
      view(tx + Math.sin(az) * r, eye, Math.cos(az) * r, tx, ty, 0, fov, lerp(wide ? -.2 : -.215, wide ? -.12 : 0, near), 0);
      backdrop(wide, wide ? 1 : .86, ss(.45, .95, p) * .9); place(); renderer.render(scene, cam);
    },
    /* frac: 0 = arm down, 1 = arm up; H animates between 12, 20 and 30 */
    remote(H, frac, t, still, layout) {
      const wide = W / Hh > .9; S.H = H; S.t = still ? 0 : t; S.look = 0;
      S.y = lerp(DOCK, topY(H), frac);
      person.position.set(1.42, 0, .34); look.material.opacity = 1; hands.material.opacity = 0;
      const fov = wide ? 40 : 50, span = H + 2.6;
      const dist = span / (2 * Math.tan(fov * Math.PI / 360) * layout.h);
      const cy = H * .34;
      view(-dist * .1, cy, dist, 0, cy, 0, fov, .5 - layout.x, 0);
      /* put the base of the mast at layout.base (fraction of height from the top) */
      v.set(0, 0, 0).project(cam); const now = (1 - v.y) / 2;
      cam.setViewOffset(W, Hh, (.5 - layout.x) * W, (now - layout.base) * Hh, W, Hh); cam.updateProjectionMatrix();
      backdrop(wide, wide ? Math.max(1, (dist + 46) / 72) : 1); place(); renderer.render(scene, cam);
    },
    /* screen position of a point beside the arm, in CSS px */
    tag(dx = 1.0) { v.set(dx, S.y - .1, .2).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; },
    /* right edge of the pole at a given screen height, so a headline can stand beside it */
    edge(y) { v.set(.32, 2.2, .1).project(cam); const a = v.x, b = v.y; v.set(.32, 3.2, .1).project(cam); const k = (1 - 2 * y / Hh - b) / (v.y - b); return (a + (v.x - a) * k + 1) / 2 * W; }
  };
};
