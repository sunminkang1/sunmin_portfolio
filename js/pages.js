/* 각 섹션의 동작 (Claude Design 페이지의 Component 코드 그대로) */
window.SITE_PAGES = {
"top": { defaults: {"flowSpeed": 1, "scrollBoost": 1, "depth": 1, "deckSpeed": 1, "deckBoost": 1, "deckTilt": 14}, make: function (DCLogic) {
class Component extends DCLogic {
  startSpace(canvas, src, opts) {
  opts = opts || {};
  var base = 0.05 * (opts.speed == null ? 1 : opts.speed);
  var boost = 0.0005 * (opts.boost == null ? 1 : opts.boost);
  var depth = opts.depth == null ? 1 : opts.depth;
  var N = 8;
  var gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false });
  if (!gl) return function () {};
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;',
    '#define N ' + N,
    'uniform sampler2D u_tex;uniform float u_asp;uniform vec2 u_bg;',
    'uniform vec4 u_a[N];uniform vec4 u_b[N];uniform vec4 u_c[N];',
    'varying vec2 v;',
    'float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}',
    'void main(){',
    '  vec2 p=vec2(v.x*u_asp,v.y);',
    '  vec2 bt=vec2((v.x-.5)/1.12+.5+u_bg.x,(v.y-.5)/1.12+.5+u_bg.y);',
    '  vec3 c=texture2D(u_tex,vec2(fract(bt.x),clamp(bt.y,0.,1.))).rgb;',
    '  for(int i=0;i<N;i++){',
    '    vec4 A=u_a[i];vec4 B=u_b[i];vec4 C=u_c[i];',
    '    if(B.w<.002) continue;',
    '    float cy=A.y+B.x*sin(B.y*(p.x-A.x)+B.z);',
    '    float dx=(p.x-A.x)/A.z, dy=(p.y-cy)/A.w;',
    '    float d=sqrt(dx*dx+dy*dy);',
    '    float soft=mix(.8,.5,C.w);',
    '    float a=(1.-smoothstep(1.-soft,1.,d))*B.w;',
    '    vec3 ec=C.rgb*(1.-.1*clamp(dy,-1.2,1.2)*(.4+.6*C.w))+.05*(1.-min(d,1.))*C.w;',
    '    ec=mix(ec,vec3(.82,.89,.91),(1.-C.w)*.18);',
    '    c=mix(c,ec,clamp(a,0.,1.));',
    '  }',
    '  c*=1.-.05*pow(length(v-vec2(.5,.35)),2.);',
    '  c+=(hash(mod(gl_FragCoord.xy,509.))-.5)*.032;',
    '  gl_FragColor=vec4(c,1.);',
    '}'
  ].join('\n');
  function sh(type, s) { var o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); return o; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return function () {};
  gl.useProgram(pr);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['u_asp', 'u_bg', 'u_a', 'u_b', 'u_c'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
  gl.uniform1i(gl.getUniformLocation(pr, 'u_tex'), 0);

  /* 원본 이미지에서 뽑은 색과, 원본에서 그 색이 있던 높이대 */
  var PAL = [
    ['#50A8EE', .05, .40], ['#78B4EE', .12, .45], ['#F1E9DC', .00, .35], ['#98DEED', .22, .60],
    ['#96CDC5', .40, .70], ['#B2E59A', .55, .85], ['#C3DD8B', .62, .95], ['#B6C97C', .65, .95], ['#6DAEA5', .78, 1.0]
  ].map(function (p) {
    var h = p[0]; return { c: [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255], y0: p[1], y1: p[2] };
  });
  function R(a, b) { return a + Math.random() * (b - a); }
  var asp = 1.6, els = [];
  function spawn(e, where) {
    var p = PAL[(Math.random() * PAL.length) | 0];
    e.col = p.c;
    e.z = R(.3, 1);
    e.rx = R(.35, .75) * (.55 + .65 * e.z);
    e.ry = e.rx * R(.28, .55);
    e.freq = R(1.8, 3.2) / e.rx;
    e.amp = Math.min(e.ry * R(0, .9), 1.0 / e.freq);   /* 완만한 곡선만 (뾰족한 모양 방지) */
    e.ph = R(0, 6.283);
    e.alpha = R(.55, .85);
    e.cy = R(p.y0, p.y1);
    e.seed = R(0, 100);
    e.bs = R(.25, .6);   /* 숨쉬듯 커졌다 작아지는 속도 */
    e.fs = R(.15, .35);  /* 둥실 떠다니는 속도 */
    if (where === 'right') { e.cx = asp + e.rx * R(1, 1.4); e.life = 1; e.lv = 0; }
    else if (where === 'left') { e.cx = -e.rx * R(1, 1.4); e.life = 1; e.lv = 0; }
    else if (where === 'pop') { e.cx = R(0, asp); e.life = 0; e.lv = 1 / 2.2; }
    else { e.cx = R(-.2, asp + .2); e.life = 1; e.lv = 0; }
  }
  for (var i = 0; i < N; i++) { var e = {}; spawn(e, 'init'); els.push(e); }
  var A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4);

  var tex = gl.createTexture();
  var ready = false, raf = 0, dead = false, t = 0, nextPop = R(3.5, 6);
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var vel = base, vv = 0, target = base, tilt = 0, lastY = window.scrollY, lastT = 0, bgx = 0;
  function size() {
    var r = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    asp = canvas.height ? canvas.width / canvas.height : 1.6;
  }
  function draw() {
    if (!ready || dead) return;
    size();
    var order = els.slice().sort(function (a, b) { return a.z - b.z; });
    for (var i = 0; i < N; i++) {
      var e = order[i];
      var s = 1 + .05 * depth * Math.sin(t * e.bs + e.seed);
      var zz = .5 + .5 * e.z;
      var cy = e.cy + .025 * Math.sin(t * e.fs + e.seed * 1.7) * zz * (0.5 + depth) - tilt * .06 * e.z * depth;
      var a = e.alpha * (e.life * e.life * (3 - 2 * e.life));
      A[i * 4] = e.cx; A[i * 4 + 1] = cy; A[i * 4 + 2] = e.rx * s; A[i * 4 + 3] = e.ry * s;
      B[i * 4] = e.amp * s; B[i * 4 + 1] = e.freq; B[i * 4 + 2] = e.ph; B[i * 4 + 3] = a;
      C[i * 4] = e.col[0]; C[i * 4 + 1] = e.col[1]; C[i * 4 + 2] = e.col[2];
      C[i * 4 + 3] = Math.max(0, Math.min(1, 1 - (1 - e.z) * depth));
    }
    gl.uniform1f(U.u_asp, asp);
    gl.uniform2f(U.u_bg, bgx, .02 * Math.sin(t * .15) - tilt * .02 * depth);
    gl.uniform4fv(U.u_a, A); gl.uniform4fv(U.u_b, B); gl.uniform4fv(U.u_c, C);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function step(now) {
    var dt = (now - lastT) / 1000;
    if (!lastT || !(dt > 0.0005)) dt = 0.016;
    dt = Math.min(dt, 0.05);
    lastT = now; t += dt;
    var y = window.scrollY, raw = (y - lastY) / dt; lastY = y;
    var want = Math.max(-1.5, Math.min(1.5, base + raw * boost));
    target += (want - target) * (1 - Math.exp(-dt * 10));
    vv += ((target - vel) * 22 - vv * 6.5) * dt;          /* 살짝 넘쳤다 돌아오는 스프링 */
    vel += vv * dt;
    tilt += ((vel - base) - tilt) * (1 - Math.exp(-dt * 4));
    if (!isFinite(vel) || !isFinite(vv)) { vel = base; vv = 0; target = base; tilt = 0; }
    bgx += vel * .2 * dt / asp; bgx = bgx % 1;
    for (var i = 0; i < N; i++) {
      var e = els[i];
      e.cx -= vel * (.35 + .9 * e.z * depth) * dt;
      e.ph += dt * .35 * e.z;                                  /* 파도 모양이 조금씩 출렁 */
      if (e.lv) { e.life += e.lv * dt; if (e.life >= 1) { e.life = 1; e.lv = 0; } }
      if (e.life <= 0 && e.lv < 0) spawn(e, 'pop');
      if (e.cx + e.rx * 1.5 < 0 && vel > 0) spawn(e, 'right');
      else if (e.cx - e.rx * 1.5 > asp && vel < 0) spawn(e, 'left');
    }
    nextPop -= dt;
    if (nextPop <= 0) {                                         /* 몇 초마다 하나가 사라지고 새 자리에서 나타남 */
      var k = (Math.random() * N) | 0;
      if (!els[k].lv) els[k].lv = -1 / 1.8;
      nextPop = R(3.5, 6.5);
    }
    draw();
    if (!dead && !mq.matches) raf = requestAnimationFrame(step);
  }
  function restart() { cancelAnimationFrame(raf); lastT = 0; lastY = window.scrollY; if (mq.matches) draw(); else raf = requestAnimationFrame(step); }
  var img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = function () {
    if (dead) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch (e) { return; }
    ready = true;
    canvas.style.opacity = '1';
    restart();
  };
  img.src = src;
  if (mq.addEventListener) mq.addEventListener('change', restart);
  window.addEventListener('resize', restart);
  return function stop() {
    dead = true; cancelAnimationFrame(raf);
    if (mq.removeEventListener) mq.removeEventListener('change', restart);
    window.removeEventListener('resize', restart);
  };
}
  startDeck(root, opts) {
  opts = opts || {};
  var orig = Array.prototype.slice.call(root.querySelectorAll('[data-folder]'));
  var N0 = orig.length;
  if (!N0) return function () {};
  /* 레퍼런스처럼 촘촘한 스택이 되도록, 화면에서만 서류철을 한 번 더 복제해 10장 안팎으로 채움 (디자인 파일에는 추가되지 않음) */
  var clones = [];
  var reps = Math.max(2, Math.ceil(10 / N0));
  for (var r = 1; r < reps; r++) orig.forEach(function (el) {
    var c = el.cloneNode(true);
    c.removeAttribute('data-folder'); c.setAttribute('data-clone', '1');
    c.setAttribute('aria-hidden', 'true'); c.setAttribute('tabindex', '-1');
    root.appendChild(c); clones.push(c);
  });
  var els = orig.concat(clones);
  var N = els.length;
  var GAP = opts.gap == null ? 3 : opts.gap;     /* 한 세트(작업물 전체)가 끝나고 반복될 때 비워 두는 칸 수 — 반복이 눈에 보이도록 */
  var VIS = 10;                                  /* 화면에 펼쳐지는 칸 수 */
  var L = reps * (N0 + GAP);                     /* 한 바퀴 길이 (빈 칸 포함) */
  var base_ = els.map(function (el, i) { var r = Math.floor(i / N0), j = i % N0; return r * (N0 + GAP) + j; });
  var P = 1200;                                  /* .deck 의 perspective 와 같은 값 */
  var H = 345;                                   /* 서류철 높이 (탭 포함) */
  var tiltK = (opts.tilt == null ? 14 : opts.tilt) / 14;
  var base = 0.22 * (opts.speed == null ? 1 : opts.speed);        /* 슬롯/초, 양수 = 뒤(위)에서 앞(아래)으로 흘러내림 */
  var boost = 0.0042 * (opts.boost == null ? 1 : opts.boost);     /* 스크롤 속도(px/초)에 비례해 가속 */
  var onHover = opts.onHover || function () {};
  var onCenter = opts.onCenter || function () {};
  var lastCenter = -1;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pos = (VIS - 1.4) - (L - 1) + L, vel = base, vv = 0, target = base, lastY = window.scrollY, lastT = 0, raf = 0, dead = false;
  var hover = -1, leaveTimer = 0;
  var st = els.map(function () { return { y: 0, z: 0, r: 0, o: 1, vy: 0, vz: 0, vr: 0 }; });
  els.forEach(function (el) { el.style.transformOrigin = '50% 0'; });
  /* 인덱스 0(꾹꾹)이 맨 앞(아래), 1(삼삼호호)이 그 위 … 흐르면 위의 카드가 차례로 앞으로 내려옴 */
  function slotOf(i) { var s = (pos + (L - 1 - base_[i])) % L; return s < 0 ? s + L : s; }
  function lay(s) {
    var u = Math.min(s, VIS + 1.5) / VIS;
    return { S: 0.72 + 0.5 * u, Y: 84 + 790 * Math.pow(u, 1.08), r: (-6 + 14 * u) * tiltK };
  }
  function goal(i) {
    var s = slotOf(i), L = lay(s);
    var S = L.S, Y = L.Y, rot = L.r;
    var o = s > VIS ? 0 : Math.max(0, Math.min(1, s / 0.5, (VIS - s) / 0.35));
    if (hover >= 0) {
      var hs = slotOf(hover), Lh = lay(hs);
      var Sh = Lh.S * 1.06, Yh = Lh.Y;
      var over = Math.max(0, Yh + H * Sh - 870);              /* 펼친 카드가 화면 아래로 넘치면 전체를 위로 올림 */
      if (i === hover) { S = Sh; Y = Yh - over; rot = 0; o = 1; }
      else if (s > hs) { Y += H * Sh - (lay(Math.min(VIS, hs + 1)).Y - Yh) * 0.35 - over; rot += 18 * tiltK + 10; }
      else { Y -= over + 10; }
    }
    return { y: Y / S, z: P - P / S, r: rot, o: o };
  }
  function spring(c, key, vkey, to, dt, k, d) { c[vkey] += ((to - c[key]) * k - c[vkey] * d) * dt; c[key] += c[vkey] * dt; }
  function apply() {
    for (var i = 0; i < N; i++) {
      var c = st[i], el = els[i];
      el.style.transform = 'translate3d(0,' + c.y.toFixed(1) + 'px,' + c.z.toFixed(1) + 'px) rotateX(' + c.r.toFixed(2) + 'deg)';
      el.style.opacity = c.o.toFixed(3);
      el.style.zIndex = String(Math.round(slotOf(i) * 10) + 1);
      el.style.pointerEvents = c.o < 0.3 ? 'none' : 'auto'; if (i === hover) el.setAttribute('data-hover', ''); else el.removeAttribute('data-hover');
    }
  }
  /* 화면 가운데에 온 서류철 → 왼쪽 번호 · 소제목 · 작업명 */
  function pickCenter() {
    if (hover >= 0) return;
    var best = -1, bd = 1e9;
    for (var i = 0; i < N; i++) {
      var s = slotOf(i);
      if (s > VIS || st[i].o < 0.5) continue;
      var d = Math.abs(lay(s).Y - 430);
      if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0 && best % N0 !== lastCenter) { lastCenter = best % N0; onCenter(lastCenter); }
  }
  function snap() { for (var i = 0; i < N; i++) { var g = goal(i), c = st[i]; c.y = g.y; c.z = g.z; c.r = g.r; c.o = g.o; c.vy = c.vz = c.vr = 0; } apply(); }
  function step(now) {
    var dt = (now - lastT) / 1000;
    if (!lastT || !(dt > 0.0005)) dt = 0.016;
    dt = Math.min(dt, 0.05); lastT = now;
    var y = window.scrollY, raw = (y - lastY) / dt; lastY = y;
    var want = hover >= 0 ? 0 : Math.max(-8, Math.min(8, base + raw * boost));
    target += (want - target) * (1 - Math.exp(-dt * 10));
    vv += ((target - vel) * 20 - vv * 6) * dt;               /* 살짝 넘쳤다 돌아오는 스프링 = 쫀득한 가속·감속 */
    vel += vv * dt;
    if (!isFinite(vel) || !isFinite(vv)) { vel = base; vv = 0; target = base; }
    var prev = pos; pos += vel * dt;
    if (pos > 1e6 || pos < -1e6) pos = pos % L;
    for (var i = 0; i < N; i++) {
      var c = st[i], g = goal(i);
      var sNow = slotOf(i), sPrev = (((prev + (L - 1 - base_[i])) % L) + L) % L;
      if (Math.abs(sNow - sPrev) > L / 2) { c.y = g.y; c.z = g.z; c.r = g.r; c.vy = c.vz = c.vr = 0; }   /* 맨 앞에서 빠진 카드는 투명한 채로 맨 뒤로 */
      spring(c, 'y', 'vy', g.y, dt, 150, 20);
      spring(c, 'z', 'vz', g.z, dt, 150, 20);
      spring(c, 'r', 'vr', g.r, dt, 150, 19);
      c.o += (g.o - c.o) * (1 - Math.exp(-dt * 12));
    }
    apply();
    pickCenter();
    if (!dead) raf = requestAnimationFrame(step);
  }
  function idx(el) { var k = els.indexOf(el); return k < 0 ? -1 : k; }
  function enter(i) { return function () { clearTimeout(leaveTimer); if (hover !== i) { hover = i; onHover(i % N0); if (mq.matches) snap(); } }; }
  function leave() { clearTimeout(leaveTimer); leaveTimer = setTimeout(function () { hover = -1; lastCenter = -1; onHover(-1); pickCenter(); if (mq.matches) snap(); }, 140); }
  var handlers = els.map(function (el, i) { var e = enter(i); el.addEventListener('pointerenter', e); el.addEventListener('pointerleave', leave); el.addEventListener('focus', e); el.addEventListener('blur', leave); return e; });
  function restart() { cancelAnimationFrame(raf); lastT = 0; lastY = window.scrollY; snap(); pickCenter(); if (!mq.matches) raf = requestAnimationFrame(step); }
  if (mq.addEventListener) mq.addEventListener('change', restart);
  restart();
  return function stop() {
    dead = true; cancelAnimationFrame(raf); clearTimeout(leaveTimer);
    els.forEach(function (el, i) { el.removeEventListener('pointerenter', handlers[i]); el.removeEventListener('pointerleave', leave); el.removeEventListener('focus', handlers[i]); el.removeEventListener('blur', leave); });
    clones.forEach(function (c) { if (c.parentNode) c.parentNode.removeChild(c); });
    if (mq.removeEventListener) mq.removeEventListener('change', restart);
  };
}
  opts() { return { speed: this.props.flowSpeed ?? 1, boost: this.props.scrollBoost ?? 1, depth: this.props.depth ?? 1 }; }
  bootWave() {
    const el = this.waveEl || (this.root || document).querySelector('canvas[data-wave]');
    if (!el || this.waveStop) return;
    this.waveStop = this.startSpace(el, 'assets/img/4c62ce58b9dd4c58a21491a1a4363052.webp', this.opts());
  }
  bootDeck() {
    const root = (this.root || document).querySelector('.deck');
    if (!root || this.deckStop) return;
    this.deckStop = this.startDeck(root, { speed: this.props.deckSpeed ?? 1, boost: this.props.deckBoost ?? 1, tilt: this.props.deckTilt ?? 14, onHover: (i) => { if (typeof this.setState === 'function') this.setState({ hover: i }); }, onCenter: (i) => { if (typeof this.setState === 'function') this.setState({ center: i }); } });
  }
  componentDidMount() { this.bootWave(); this.bootDeck(); }
  componentDidUpdate(prev) {
    if (prev.flowSpeed !== this.props.flowSpeed || prev.scrollBoost !== this.props.scrollBoost || prev.depth !== this.props.depth) {
      if (this.waveStop) { this.waveStop(); this.waveStop = null; }
      this.bootWave();
    }
    if (prev.deckSpeed !== this.props.deckSpeed || prev.deckBoost !== this.props.deckBoost || prev.deckTilt !== this.props.deckTilt) {
      if (this.deckStop) { this.deckStop(); this.deckStop = null; }
      this.bootDeck();
    }
  }
  componentWillUnmount() { if (this.waveStop) { this.waveStop(); this.waveStop = null; } if (this.deckStop) { this.deckStop(); this.deckStop = null; } }
  renderVals() {
    if (!this.setWaveFn) this.setWaveFn = (el) => { if (el) { this.waveEl = el; this.bootWave(); } };
    const P = [['Works', '꾹꾹'], ['Works', '삼삼호호'], ['Design Lab', 'Flawless'], ['Design Lab', 'LIVE EVIL']];
    const st = this.state || {};
    const h = st.hover >= 0 ? st.hover : (st.center >= 0 ? st.center : 0);
    return { setWave: this.setWaveFn, curNum: String(h + 1).padStart(2, '0'), curGroup: P[h][0], curName: P[h][1] };
  }
}
return Component;
} },
"works": { defaults: {}, make: function (DCLogic) {
class Component extends DCLogic {
slides() {
return ['735919214df55f552ff48969df4e5662','3e524cadfc0c9017e735b64e85b1800d','dca2704015190c12c1fe4979e4d115d8','b45d94075efbd64f5c8168c3f12de4e3','67f5f590b58e0094b9ada7da90ca4721','a742f21fdfb09f90da58ac00aa687712','60bf52c92d20e5450115dd663f8a6156','a86b50416b47db219f8c36ef7c14fc24','fceb9a3c29583ebb3f4da52e1dab710a','e13d25bef777b29b1276682012afa8d7','d57236e661b56adb9a1559870771c265','eb9644cdcc7bbf6da6c3215f560c9be9','cc0ba6a2bb29c777be89f1ecf05ce93b','81cf5312dbaa51c7f469149400c0d628','3805f4950969db4d7170b47c564d9b1d','96e90402172c0776ff9aee2cdc60fb70','5d2943ad4de393e5317ab87802679e4b','c4212c25389ddc418b26a174b27948de','404f27709f533d48aba2d1725e8f3cda','ce68a7c79ffab2f9653627650d3c6fe4','d86c2887e7cadaf93f8239eeb0d1ab9f','8b88399a76b97f4c2503ac23fdd2568d','a87b5f3f1e3d4e8fece9c8f202ad58b0'].map(function (id) { return ((window.SITE_IMG || {})[id] || ('assets/img/' + id + '.webp')); });
}
cur() {
var n = this.slides().length;
return Math.min(Math.max((this.state && this.state.slide) || 0, 0), n - 1);
}
componentDidMount() {

this.startReveal();
}
startReveal() {
  var R = this.root || document;
  if (this.revealIO) return;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (mq.matches || !('IntersectionObserver' in window)) return;
  var items = [];
  Array.prototype.forEach.call(R.querySelectorAll('section'), function (sec, k) {
    if (k === 0) Array.prototype.forEach.call(sec.children, function (el) { el.setAttribute('data-rv-type', 'fade'); items.push(el); });
  });
  Array.prototype.forEach.call(R.querySelectorAll('.reveal:not(.card), [data-slide], article.card'), function (el) { items.push(el); });
  /* 같은 줄(위치가 비슷한) 박스끼리 왼쪽부터 차례로 열리도록 지연 시간 계산 */
  var rows = [];
  items.forEach(function (el) {
    var r = el.getBoundingClientRect(), y = r.top + (window.scrollY || 0);
    var row = rows.filter(function (q) { return Math.abs(q.y - y) < 60; })[0];
    if (!row) { row = { y: y, els: [] }; rows.push(row); }
    row.els.push({ el: el, x: r.left });
  });
  rows.forEach(function (row) {
    row.els.sort(function (a, b) { return a.x - b.x; });
    row.els.forEach(function (it, j) { it.el.style.setProperty('--rv', (j * 0.09).toFixed(2) + 's'); });
  });
  items.forEach(function (el) { el.setAttribute('data-rv', 'wait'); });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      requestAnimationFrame(function () { el.setAttribute('data-rv', 'in'); });
      io.unobserve(el);
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  items.forEach(function (el) { io.observe(el); });
  this.revealIO = io;
}

componentWillUnmount() {
if (this._t) { clearInterval(this._t); this._t = null; }
if (this.revealIO) { this.revealIO.disconnect(); this.revealIO = null; }
}
startPlay() {
var self = this;
if (this._t) clearInterval(this._t);
this._t = setInterval(function () {
var n = self.slides().length;
self.setState({ slide: (self.cur() + 1) % n });
}, 3000);
if (!(this.state && this.state.playing)) this.setState({ playing: true });
}
stopPlay() {
if (this._t) { clearInterval(this._t); this._t = null; }
if (this.state && this.state.playing) this.setState({ playing: false });
}
go(i) {
var n = this.slides().length;
this.setState({ slide: Math.min(Math.max(i, 0), n - 1) });
if (this._t) this.startPlay();
}
renderVals() {
var S = this.slides();
var i = this.cur();
var playing = !!(this.state && this.state.playing);
var self = this;
return {
slideSrc: S[i],
slideNum: i + 1,
slideAlt: '꾹꾹 발표 자료 ' + (i + 1) + '페이지',
atStart: i === 0,
atEnd: i === S.length - 1,
prevSlide: function () { self.go(i - 1); },
nextSlide: function () { self.go(i + 1); },
playStart: function () { self.startPlay(); },
playStop: function () { self.stopPlay(); },
barOpacity: playing ? 1 : 0,
hintOpacity: playing ? 0 : 1,
barWidth: ((i + 1) / S.length * 100).toFixed(2) + '%',
barTransition: i === 0 ? 'none' : (playing ? 'width 3s linear' : 'width 0.3s ease')
};
}
}
return Component;
} },
"works-2": { defaults: {}, make: function (DCLogic) {
class Component extends DCLogic {
slides() {
return ['3e5875667a585f762b11e3776b6fdc9b','91a05b7e2fbb8778139b3548f220f7f6','f0764d0e17bf594dc29aa935eaede290','03c11c35739d3f0b3bdedc6c313867c6','a989bcd64d5d19b5d4516a767d655a25','15eae88fa7f8ae8592126e83af1f6ec7','0c787589f58d9f3ca76fa17a7110052c','604c5ac0a7eab9ef128c320e35599996','5775240a2a471e1deed40e09335affa9','370b7eabb2783755d7c1bcdf7bb3ec81','3fb7a233f3575ff11388cb24716a26f6','bd5ea73225aed11705324e63acac0a92','99f1edb47c8eb0d7d7dc760ff17bcd2a','29996cdeb81269a282cd87f279caba9b','a89c9081adcfdbd193c75bb8e497c93e','bc90964dddd0d438d16aa761dc606467','7c9f77154fd0022b0b9df98b348255e3','1160dfed0a244bbbf93cc7369cb1bbc0','f61c3b934c4239976bf9c1f9b8a1e083','d7dcbf94f84504665829709f9becce30','380f7fe85e0b1770c1dd87017cba2729','e42b7315db23235bab226ec4c484ad6b','cacf4c7c90bb3391ce41d1410cc76780','4d19a9a293b0214c7d939deefdcf315d','6c2b60653de2ea6b2101965c1691bd2a','2223fe758436e5b1dc94dad6213aab12','b624bb7a8c8a082de264a6a43b950d99','5e806f0540a79c7bee56ff4e5de14003','70bc0b083a7075e9c07f09bb82fa1869'].map(function (id) { return ((window.SITE_IMG || {})[id] || ('assets/img/' + id + '.webp')); });
}
cur() {
var n = this.slides().length;
return Math.min(Math.max((this.state && this.state.slide) || 0, 0), n - 1);
}
componentDidMount() {

this.startReveal();
}
startReveal() {
  var R = this.root || document;
  if (this.revealIO) return;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (mq.matches || !('IntersectionObserver' in window)) return;
  var items = [];
  Array.prototype.forEach.call(R.querySelectorAll('section'), function (sec, k) {
    if (k === 0) Array.prototype.forEach.call(sec.children, function (el) { el.setAttribute('data-rv-type', 'fade'); items.push(el); });
  });
  Array.prototype.forEach.call(R.querySelectorAll('.reveal:not(.card), [data-slide], article.card'), function (el) { items.push(el); });
  /* 같은 줄(위치가 비슷한) 박스끼리 왼쪽부터 차례로 열리도록 지연 시간 계산 */
  var rows = [];
  items.forEach(function (el) {
    var r = el.getBoundingClientRect(), y = r.top + (window.scrollY || 0);
    var row = rows.filter(function (q) { return Math.abs(q.y - y) < 60; })[0];
    if (!row) { row = { y: y, els: [] }; rows.push(row); }
    row.els.push({ el: el, x: r.left });
  });
  rows.forEach(function (row) {
    row.els.sort(function (a, b) { return a.x - b.x; });
    row.els.forEach(function (it, j) { it.el.style.setProperty('--rv', (j * 0.09).toFixed(2) + 's'); });
  });
  items.forEach(function (el) { el.setAttribute('data-rv', 'wait'); });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      requestAnimationFrame(function () { el.setAttribute('data-rv', 'in'); });
      io.unobserve(el);
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  items.forEach(function (el) { io.observe(el); });
  this.revealIO = io;
}

componentWillUnmount() {
if (this._t) { clearInterval(this._t); this._t = null; }
if (this.revealIO) { this.revealIO.disconnect(); this.revealIO = null; }
}
startPlay() {
var self = this;
if (this._t) clearInterval(this._t);
this._t = setInterval(function () {
var n = self.slides().length;
self.setState({ slide: (self.cur() + 1) % n });
}, 3000);
if (!(this.state && this.state.playing)) this.setState({ playing: true });
}
stopPlay() {
if (this._t) { clearInterval(this._t); this._t = null; }
if (this.state && this.state.playing) this.setState({ playing: false });
}
go(i) {
var n = this.slides().length;
this.setState({ slide: Math.min(Math.max(i, 0), n - 1) });
if (this._t) this.startPlay();
}
renderVals() {
var S = this.slides();
var i = this.cur();
var playing = !!(this.state && this.state.playing);
var self = this;
return {
slideSrc: S[i],
slideNum: i + 1,
slideAlt: '삼삼호호 발표 자료 ' + (i + 1) + '페이지',
atStart: i === 0,
atEnd: i === S.length - 1,
prevSlide: function () { self.go(i - 1); },
nextSlide: function () { self.go(i + 1); },
playStart: function () { self.startPlay(); },
playStop: function () { self.stopPlay(); },
barOpacity: playing ? 1 : 0,
hintOpacity: playing ? 0 : 1,
barWidth: ((i + 1) / S.length * 100).toFixed(2) + '%',
barTransition: i === 0 ? 'none' : (playing ? 'width 3s linear' : 'width 0.3s ease')
};
}
}
return Component;
} },
"design-lab": { defaults: {}, make: function (DCLogic) {
class Component extends DCLogic {
renderVals() {
return {};
}
}
return Component;
} },
"flawless": { defaults: {}, make: function (DCLogic) {
class Component extends DCLogic {
devs() {
return [
{ name: '스타일 가이드', src: 'assets/img/a0dfa9af307a42dbcd150892911c076d.webp', w: 520 },
{ name: '모바일 와이어프레임', src: 'assets/img/a61d60f3e2bca33d98a509342c4a32ee.webp', w: 210 },
{ name: 'PC 와이어프레임', src: 'assets/img/d0295e30c456cd153d14bd522029ab1d.webp', w: 676 },
{ name: '모바일', src: 'assets/img/23aa2cb8a9b3e7d2772a9e2327759997.webp', w: 210 },
{ name: 'PC', src: 'assets/img/0da7fb70c9913e70e4ade60cdeaadca4.webp', w: 676 }
];
}
cur() {
var n = this.devs().length;
return Math.min(Math.max((this.state && this.state.dev) || 0, 0), n - 1);
}
componentDidMount() {
this.devs().forEach(function (d) { var im = new Image(); im.src = d.src; });
}
componentDidUpdate(pp, ps) {
if (this._view && ps && ps.dev !== (this.state && this.state.dev)) this._view.scrollTop = 0;
}
go(i) {
var n = this.devs().length;
this.setState({ dev: Math.min(Math.max(i, 0), n - 1) });
}
side(e) {
var el = e.currentTarget, r = el.getBoundingClientRect();
return (e.clientX - r.left) < r.width / 2 ? 'L' : 'R';
}
renderVals() {
var D = this.devs(), i = this.cur(), d = D[i], self = this;
var hs = (this.state && this.state.hover) || '';
var can = hs === 'L' ? i > 0 : hs === 'R' ? i < D.length - 1 : false;
return {
devSrc: d.src,
devW: d.w,
devAlt: 'Flawless ' + d.name + ' 화면',
devName: d.name,
devNum: i + 1,
atStart: i === 0,
atEnd: i === D.length - 1,
prevDev: function () { self.go(i - 1); },
nextDev: function () { self.go(i + 1); },
setView: function (el) { self._view = el; },
sideClick: function (e) { self.go(self.side(e) === 'L' ? i - 1 : i + 1); },
sideMove: function (e) { var s = self.side(e); if (s !== hs) self.setState({ hover: s }); },
sideLeave: function () { if (hs) self.setState({ hover: '' }); },
shadeLeft: hs === 'R' ? 720 : 348,
shadeOpacity: can ? 1 : 0,
cursor: can ? 'pointer' : 'default'
};
}
}
return Component;
} },
"live-evil": { defaults: {}, make: function (DCLogic) {
class Component extends DCLogic {
devs() {
return [
{ name: '스타일 가이드', src: 'assets/img/db5a938c00d7ee693c03bf66677d10c5.webp', w: 420 },
{ name: '와이어프레임', src: 'assets/img/73e6412162e51ed12c03d62709c163ce.webp', w: 210 },
{ name: '모바일', src: 'assets/img/015719eb46576841cb476fb042071412.webp', w: 210 },
{ name: '패드', src: 'assets/img/aa93c287982e67502f67ae5cdd0df929.webp', w: 420 },
{ name: '데스크탑', src: 'assets/img/a2f2014c05b9783cb6d18f826e2badc9.webp', w: 676 }
];
}
cur() {
var n = this.devs().length;
return Math.min(Math.max((this.state && this.state.dev) || 0, 0), n - 1);
}
componentDidMount() {
this.devs().forEach(function (d) { var im = new Image(); im.src = d.src; });
}
componentDidUpdate(pp, ps) {
if (this._view && ps && ps.dev !== (this.state && this.state.dev)) this._view.scrollTop = 0;
}
go(i) {
var n = this.devs().length;
this.setState({ dev: Math.min(Math.max(i, 0), n - 1) });
}
side(e) {
var el = e.currentTarget, r = el.getBoundingClientRect();
return (e.clientX - r.left) < r.width / 2 ? 'L' : 'R';
}
renderVals() {
var D = this.devs(), i = this.cur(), d = D[i], self = this;
var hs = (this.state && this.state.hover) || '';
var can = hs === 'L' ? i > 0 : hs === 'R' ? i < D.length - 1 : false;
return {
devSrc: d.src,
devW: d.w,
devAlt: 'LIVE EVIL ' + d.name + ' 화면',
devName: d.name,
devNum: i + 1,
atStart: i === 0,
atEnd: i === D.length - 1,
prevDev: function () { self.go(i - 1); },
nextDev: function () { self.go(i + 1); },
setView: function (el) { self._view = el; },
sideClick: function (e) { self.go(self.side(e) === 'L' ? i - 1 : i + 1); },
sideMove: function (e) { var s = self.side(e); if (s !== hs) self.setState({ hover: s }); },
sideLeave: function () { if (hs) self.setState({ hover: '' }); },
shadeLeft: hs === 'R' ? 720 : 348,
shadeOpacity: can ? 1 : 0,
cursor: can ? 'pointer' : 'default'
};
}
}
return Component;
} },
"about": { defaults: {}, make: function (DCLogic) {
class Component extends DCLogic {
renderVals() {
return {};
}
}
return Component;
} },
"about-2": { defaults: {}, make: function (DCLogic) {
class Component extends DCLogic {
componentDidMount() {
  var track = (this.root || document).querySelector('.track');
  if (!track || this.stopFlow) return;
  var PERIOD = 1872;                         /* 카드 6장(312px 간격) 한 바퀴 */
  var copy = track.cloneNode(true);          /* 끊김 없이 이어지도록 화면에서만 한 벌 더 붙임 */
  copy.setAttribute('aria-hidden', 'true'); copy.style.left = PERIOD + 'px';
  Array.prototype.slice.call(copy.querySelectorAll('a')).forEach(function (a) { a.setAttribute('tabindex', '-1'); });
  track.parentNode.insertBefore(copy, track.nextSibling);
  var host = track.parentNode;
  host.style.touchAction = 'pan-y'; host.style.cursor = 'grab'; host.style.userSelect = 'none';
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var BASE = mq.matches ? 0 : 70;            /* 가만히 두면 천천히 흐르는 속도 (px/초, 왼쪽) */
  var x = 0, vel = BASE, dragging = false, lastX = 0, lastT = 0, dragVel = 0, moved = 0, last = 0, raf = 0, dead = false, idleT = 0;
  function scale() { var r = host.getBoundingClientRect(); return r.width / (host.offsetWidth || r.width) || 1; }
  function down(e) {
    if (e.button !== undefined && e.button !== 0) return;
    dragging = true; moved = 0; dragVel = 0; vel = 0;
    lastX = e.clientX; lastT = performance.now(); idleT = lastT;
    host.style.cursor = 'grabbing';
    if (host.setPointerCapture) try { host.setPointerCapture(e.pointerId); } catch (_) {}
  }
  function move(e) {
    if (!dragging) return;
    var now = performance.now(), dt = Math.max(0.008, (now - lastT) / 1000);
    var dx = (e.clientX - lastX) / scale();
    x += dx; moved += Math.abs(dx);
    dragVel = dragVel * 0.6 + (-dx / dt) * 0.4;         /* 왼쪽으로 던지면 양수 */
    lastX = e.clientX; lastT = now; idleT = now;
  }
  function up() {
    if (!dragging) return;
    dragging = false; host.style.cursor = 'grab';
    if (performance.now() - idleT > 90) dragVel = 0;     /* 잡고 멈췄다 놓으면 던지기 없음 */
    vel = Math.max(-5000, Math.min(5000, dragVel));
  }
  function click(e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }
  function nodrag(e) { e.preventDefault(); }
  host.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  host.addEventListener('click', click, true);
  host.addEventListener('dragstart', nodrag);
  function step(now) {
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    if (!dragging) {
      vel += (BASE - vel) * (1 - Math.exp(-dt * 1.4));  /* 던진 속도가 천천히 줄어 기본 흐름으로 */
      x -= vel * dt;
    }
    x = ((x % PERIOD) + PERIOD) % PERIOD - PERIOD;
    var tf = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
    track.style.transform = tf; copy.style.transform = tf;
    if (!dead) raf = requestAnimationFrame(step);
  }
  raf = requestAnimationFrame(step);
  this.stopFlow = function () {
    dead = true; cancelAnimationFrame(raf);
    host.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    host.removeEventListener('click', click, true); host.removeEventListener('dragstart', nodrag);
    if (copy.parentNode) copy.parentNode.removeChild(copy);
  };
}
componentWillUnmount() { if (this.stopFlow) { this.stopFlow(); this.stopFlow = null; } }
renderVals() {
return {};
}
}
return Component;
} }
};
