/* 사이트 공통: 반응형 배치 · 공통 헤더 · 부드러운 스크롤(가속·감속) · 메인 스크롤 색 전환 */
(function () {
  'use strict';
  var root = document.documentElement;
  var MOBILE = root.classList.contains('is-mobile');
  var main = document.getElementById('site');
  var gnb = document.getElementById('gnb');
  var stages = Array.prototype.slice.call(document.querySelectorAll('.stage'));
  var hero = document.getElementById('top');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DESIGN_W = 1440;

  /* ---------------- 1. 배치 ---------------- */
  function desktopFit() {
    var z = window.innerWidth / DESIGN_W;
    main.style.zoom = z;
    gnb.style.zoom = z;
    stages.forEach(function (st) { st.style.height = st.dataset.h + 'px'; });
  }

  function mobileHero() {
    var sc = hero.querySelector('.scroller');
    var stick = sc && sc.firstElementChild;
    if (!sc || !stick) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    sc.style.width = '100%';
    sc.style.height = Math.round(vh * 2.6) + 'px';
    stick.style.width = '100%';
    stick.style.height = vh + 'px';
    var deck = hero.querySelector('.deck');
    var k = Math.min(vw / 660, (vh - 250) / 900);
    deck.style.left = '50%';
    deck.style.marginLeft = (-DESIGN_W / 2) + 'px';
    deck.style.top = '62px';
    deck.style.transformOrigin = '50% 0';
    deck.style.transform = 'scale(' + k.toFixed(4) + ')';
    deck.style.height = '900px';
    deck.style.overflow = 'hidden';
    deck.style.webkitMaskImage = deck.style.maskImage = 'linear-gradient(#000 80%, transparent)';
    var ink = hero.querySelectorAll('.ink');
    var pos = [{ left: '20px', bottom: '118px' }, { left: '20px', bottom: '96px' }, { left: '20px', bottom: '68px' }, { right: '20px', bottom: '96px' }];
    Array.prototype.forEach.call(ink, function (el, i) {
      var p = pos[i]; if (!p) return;
      el.style.top = 'auto'; el.style.left = p.left || 'auto'; el.style.right = p.right || 'auto'; el.style.bottom = p.bottom;
    });
  }

  function mobileBand(st) {
    var inner = st.querySelector('.stage-inner');
    var z = Math.min(0.8, Math.max(0.6, window.innerWidth / 560));
    inner.style.width = DESIGN_W + 'px';
    inner.style.zoom = z;
    st.style.height = Math.round(st.dataset.h * z) + 'px';
  }

  /* ---- 모바일: 절대 위치 디자인을 위→아래, 왼→오른 순서의 흐름 배치로 자동 변환 ---- */
  function mobileFlow(st) {
    var inner = st.querySelector('.stage-inner');
    var M = new Map(), CS = new Map();
    var all = [inner].concat(Array.prototype.slice.call(inner.querySelectorAll('*')));
    all.forEach(function (el) {
      var r = el.getBoundingClientRect();
      M.set(el, { x: r.left, y: r.top, w: r.width, h: r.height });
      var c = getComputedStyle(el);
      CS.set(el, { pos: c.position, disp: c.display, pe: c.pointerEvents, bg: c.backgroundColor, bgi: c.backgroundImage, bw: parseFloat(c.borderTopWidth) || 0, fs: parseFloat(c.fontSize) || 16, ov: c.overflowY });
    });
    var T = new Map(), E = new Map();
    all.forEach(function (el) {
      if (el.firstElementChild && Array.prototype.some.call(el.children, function (k) { return !/^(SPAN|B|STRONG|EM|I|BR|FONT|A|SMALL|SUP|SUB|U)$/.test(k.tagName); })) return;
      if (!el.textContent.trim()) return;
      var rg = document.createRange(); rg.selectNodeContents(el);
      var r = rg.getBoundingClientRect();
      if (r.width && r.height) T.set(el, { x: r.left, y: r.top, w: r.width, h: r.height });
    });
    function ext(el) {
      if (E.has(el)) return E.get(el);
      var a = M.get(el) || { x: 0, y: 0, w: 0, h: 0 };
      var x0 = a.x, y0 = a.y, x1 = a.x + a.w, y1 = a.y + a.h, any = a.w > 0 && a.h > 0;
      Array.prototype.forEach.call(el.querySelectorAll('*'), function (d) {
        var r = M.get(d); if (!r || !r.w || !r.h) return;
        if (!any) { x0 = r.x; y0 = r.y; x1 = r.x + r.w; y1 = r.y + r.h; any = true; return; }
        x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h);
      });
      var out = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      E.set(el, out); return out;
    }
    function box(el, rel, mode) {
      var a = mode === 'tight' ? (T.get(el) || M.get(el)) : mode === 'ext' ? ext(el) : M.get(el);
      a = a || { x: 0, y: 0, w: 0, h: 0 };
      var b = M.get(rel) || { x: 0, y: 0 };
      return { x: a.x - b.x, y: a.y - b.y, w: a.w, h: a.h };
    }
    function hasBg(el) { var c = CS.get(el); if (!c) return false; return (c.bg && c.bg !== 'rgba(0, 0, 0, 0)' && c.bg !== 'transparent') || c.bw > 0 || (c.bgi && c.bgi !== 'none'); }
    function kids(c) {
      var out = [];
      Array.prototype.forEach.call(c.children, function (el) {
        if (/^(SCRIPT|STYLE|BR|LINK)$/.test(el.tagName)) return;
        var s = CS.get(el);
        if (!s) return;
        if (s.disp === 'contents') { if (el.firstElementChild) out.push({ el: el, m: el.firstElementChild }); }
        else out.push({ el: el, m: el });
      });
      return out;
    }
    var BLOCK = /^(SECTION|ARTICLE|DIV|P|H1|H2|H3|H4|H5|H6|IMG|BUTTON|UL|OL|FIGURE|HEADER|NAV|CANVAS|VIDEO)$/;
    function positionedKids(el) {
      return kids(el).some(function (it) {
        var s = CS.get(it.m); if (!s) return false;
        if (s.pos === 'absolute' || s.pos === 'sticky' || s.pos === 'fixed') return true;
        return BLOCK.test(it.m.tagName) && s.disp !== 'inline' && s.disp !== 'inline-block';
      });
    }
    function isText(el) { return !positionedKids(el); }
    function area(b) { return b.w * b.h; }

    function group(c) {
      var items = kids(c).filter(function (it) { var b = M.get(it.m); return b && (b.w > 0 || b.h > 0); });
      var boxes = new Map(), tight = new Map();
      items.forEach(function (it) {
        boxes.set(it, box(it.m, c, it.m.firstElementChild && !T.has(it.m) ? 'ext' : null));
        tight.set(it, box(it.m, c, T.has(it.m) ? 'tight' : (it.m.firstElementChild ? 'ext' : null)));
      });
      var targets = items.filter(function (it) {
        var b = boxes.get(it);
        if (it.m.tagName === 'IMG') return true;
        return !it.m.firstElementChild && hasBg(it.m) && b.w >= 40 && b.h >= 22;
      });
      var parent = new Map();
      items.forEach(function (B) {
        var bb = tight.get(B), best = null;
        targets.forEach(function (A) {
          if (A === B) return;
          var ab = boxes.get(A);
          if (A.m.tagName === 'IMG' && B.m.tagName !== 'IMG' ? area(ab) < area(bb) * 0.98 : area(ab) <= area(bb) * 1.02) return;
          if (bb.x >= ab.x - 6 && bb.y >= ab.y - 6 && bb.x + bb.w <= ab.x + ab.w + 6 && bb.y + bb.h <= ab.y + ab.h + 6) {
            if (!best || area(boxes.get(A)) < area(boxes.get(best))) best = A;
          }
        });
        if (best) parent.set(B, best);
      });
      var hosts = new Map();
      targets.forEach(function (A) {
        var members = items.filter(function (B) { return parent.get(B) === A; });
        if (!members.length) return;
        var ab = boxes.get(A), host;
        if (A.m.tagName === 'IMG') {
          host = document.createElement('div');
          host.setAttribute('data-m', 'scale');
          host.style.cssText = 'position:absolute;left:' + ab.x + 'px;top:' + ab.y + 'px;width:' + ab.w + 'px;height:' + ab.h + 'px';
          A.el.parentNode.insertBefore(host, A.el);
          host.appendChild(A.el);
          A.m.style.position = 'absolute'; A.m.style.left = '0'; A.m.style.top = '0'; A.m.style.width = '100%'; A.m.style.height = '100%';
          M.set(host, M.get(A.m)); CS.set(host, { pos: 'absolute', disp: 'block', pe: 'auto', bg: 'rgba(0, 0, 0, 0)', bw: 0, fs: 16 });
        } else {
          host = A.m;
          host.setAttribute('data-m', ab.h <= 48 ? 'chip' : 'box');
        }
        hosts.set(A, host);
        members.forEach(function (B) { host.appendChild(B.el); });
      });
    }

    function scaleGroup(w) {
      var W = M.get(w).w, Hh = M.get(w).h;
      w.style.aspectRatio = (W / Hh).toFixed(4);
      place(w, W, Hh);
    }
    function place(p, W, Hh) {
      Array.prototype.forEach.call(p.children, function (ch) {
        if (ch.tagName === 'IMG' && ch.style.width === '100%') return;
        var cs = CS.get(ch); if (!cs || cs.pos !== 'absolute') return;
        var b = box(ch, p);
        if (b.w > W * 0.4) {
          ch.style.left = (b.x / W * 100).toFixed(3) + '%'; ch.style.top = (b.y / Hh * 100).toFixed(3) + '%';
          ch.style.width = (b.w / W * 100).toFixed(3) + '%';
          if (b.h > Hh * 0.2) ch.style.height = (b.h / Hh * 100).toFixed(3) + '%';
          place(ch, b.w, b.h);
        } else {
          ch.style.left = ((b.x + b.w / 2) / W * 100).toFixed(3) + '%'; ch.style.top = ((b.y + b.h / 2) / Hh * 100).toFixed(3) + '%';
          ch.style.transform = 'translate(-50%,-50%)';
        }
      });
    }

    function scaleFonts(el) {
      [el].concat(Array.prototype.slice.call(el.querySelectorAll('*'))).forEach(function (n) {
        var c = CS.get(n); if (!c) return;
        var fs = c.fs;
        if (fs >= 40) n.style.fontSize = Math.max(30, fs * 0.6).toFixed(1) + 'px';
        else if (fs >= 24) n.style.fontSize = (fs * 0.8).toFixed(1) + 'px';
      });
    }

    function flow(c, isRoot) {
      group(c);
      var cb = M.get(c) || { w: DESIGN_W };
      var cw = cb.w || DESIGN_W;
      var items = kids(c);
      var live = [];
      items.forEach(function (it) {
        var s = CS.get(it.m) || {};
        var b = box(it.m, c, it.m.tagName !== 'IMG' && it.m.firstElementChild && !it.m.getAttribute('data-m') ? 'ext' : null);
        if (s.pe === 'none' && c.getAttribute('data-m') !== 'scale') { it.el.style.display = 'none'; return; }
        if (!it.m.firstElementChild && !it.m.textContent.trim() && !hasBg(it.m) && it.m.tagName !== 'IMG' && !/^(svg|BUTTON|CANVAS|VIDEO)$/i.test(it.m.tagName)) { it.el.style.display = 'none'; return; }
        live.push({ it: it, b: b });
      });
      /* 카드 오른쪽 위 번호(01, 02 …)는 그 자리에 고정 */
      live = live.filter(function (o) {
        var t = o.it.m;
        if (isText(t) && o.b.w < 44 && o.b.x > cw * 0.72 && o.b.y < 40 && t.textContent.trim().length <= 3) {
          t.style.position = 'absolute'; t.style.left = 'auto'; t.style.right = '14px'; t.style.top = '12px';
          return false;
        }
        return true;
      });
      live.sort(function (a, b) { return a.b.y - b.b.y || a.b.x - b.b.x; });
      var imgs = live.filter(function (o) { return o.it.m.tagName === 'IMG' || (o.it.m.getAttribute && o.it.m.getAttribute('data-m') === 'scale'); });
      live.forEach(function (o) {
        if (!isText(o.it.m) || o.b.h > 60) return;
        if (live.some(function (q) { return q !== o && /^(BUTTON)$/.test(q.it.m.tagName) && Math.abs(q.b.y - o.b.y) < 30; })) return;
        imgs.forEach(function (im) {
          if (o.capOf) return;
          var ib = im.b;
          if (o.b.x >= ib.x - 12 && o.b.x <= ib.x + ib.w * 0.6 && o.b.y >= ib.y + ib.h - 6 && o.b.y <= ib.y + ib.h + 44) { o.capOf = im; (im.caps = im.caps || []).push(o); }
        });
      });
      live = live.filter(function (o) { return !o.capOf; });
      var rows = [];
      live.forEach(function (o) {
        var r = rows.filter(function (q) {
          var ov = Math.min(q.y1, o.b.y + o.b.h) - Math.max(q.y0, o.b.y);
          return ov > Math.min(q.h, o.b.h) * 0.5;
        })[0];
        if (r) { r.items.push(o); r.y0 = Math.min(r.y0, o.b.y); r.y1 = Math.max(r.y1, o.b.y + o.b.h); r.h = Math.min(r.h, o.b.h); }
        else rows.push({ y0: o.b.y, y1: o.b.y + o.b.h, h: o.b.h, items: [o] });
      });
      c.style.display = 'flex';
      c.style.flexDirection = 'column';
      c.style.alignItems = 'stretch';
      c.style.gap = '14px';
      c.style.height = 'auto';
      c.style.minHeight = '0';
      c.style.maxWidth = '100%';
      c.style.boxSizing = 'border-box';
      c.style.overflow = 'visible';
      if (!isRoot) {
        c.style.position = 'relative'; c.style.left = 'auto'; c.style.top = 'auto'; c.style.margin = '0';
        var mode = c.getAttribute('data-m');
        if (mode === 'chip') { c.style.display = 'inline-flex'; c.style.flexDirection = 'row'; c.style.alignSelf = 'flex-start'; c.style.width = 'auto'; c.style.padding = '6px 12px'; c.style.gap = '8px'; c.style.alignItems = 'center'; }
        else { c.style.width = '100%'; if (mode === 'box' || hasBg(c) || c.tagName === 'ARTICLE') c.style.padding = '16px 16px 18px'; }
      }
      var order = 0;
      rows.forEach(function (row) {
        row.items.sort(function (a, b) { return a.b.x - b.b.x; });
        var control = row.items.some(function (o) { return /^(BUTTON|svg)$/i.test(o.it.m.tagName) || (o.it.m.classList && o.it.m.classList.contains('chev')); });
        var small = row.items.length > 1 && (control || row.items.every(function (o) { return o.b.w <= cw * 0.3; }) || row.items.every(function (o) { return o.b.w <= 140; }));
        var parentForRow = c;
        if (small) {
          var wrap = document.createElement('div');
          var span = row.items[row.items.length - 1].b.x + row.items[row.items.length - 1].b.w - row.items[0].b.x;
          wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;width:100%;position:relative;justify-content:' + (span > cw * 0.6 ? 'space-between' : 'flex-start');
          c.appendChild(wrap);
          wrap.style.order = String(order++);
          parentForRow = wrap;
        }
        row.items.forEach(function (o) {
          var el = o.it.el, m = o.it.m;
          parentForRow.appendChild(el);
          el.style.order = String(order++);
          if (el !== m) { el.style.display = 'block'; m.style.position = 'static'; m.style.left = m.style.top = 'auto'; }
          el.style.position = 'relative'; el.style.left = 'auto'; el.style.top = 'auto'; el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.margin = '0'; el.style.maxWidth = '100%';
          var target = el !== m ? el : m;
          var mode = m.getAttribute && m.getAttribute('data-m');
          if (m.tagName === 'IMG' || mode === 'scale') {
            var pct = Math.max(30, Math.min(100, o.b.w / Math.min(cw, 560) * 100));
            if (small) { target.style.flex = row.items.length >= 3 ? '1 1 calc(50% - 10px)' : '1 1 0'; target.style.minWidth = '0'; target.style.width = 'auto'; }
            else { target.style.width = pct.toFixed(2) + '%'; target.style.alignSelf = pct < 99 ? 'center' : 'stretch'; }
            if (m.tagName === 'IMG') { m.style.height = 'auto'; if (el !== m) m.style.width = '100%'; if (!small && el === m) m.style.width = pct.toFixed(2) + '%'; }
            if (mode === 'scale') { m.style.height = 'auto'; scaleGroup(m); }
            if (o.caps && !small) {
              o.caps.forEach(function (cp) {
                var ce = cp.it.el, cm = cp.it.m;
                parentForRow.appendChild(ce);
                ce.style.order = String(order++);
                if (ce !== cm) { ce.style.display = 'block'; cm.style.position = 'static'; }
                ce.style.position = 'relative'; ce.style.left = ce.style.top = 'auto'; ce.style.margin = '-6px 0 6px';
                ce.style.width = target.style.width || '100%'; ce.style.alignSelf = target.style.alignSelf || 'stretch';
                cm.style.height = 'auto'; scaleFonts(cm);
              });
            }
          } else if ((CS.get(m) || {}).ov === 'auto' || (CS.get(m) || {}).ov === 'scroll') {
            m.style.width = '100%'; m.style.height = 'auto'; m.style.aspectRatio = (o.b.w / o.b.h).toFixed(4);
          } else if (!isText(m) || mode === 'box' || mode === 'chip') {
            if (!isText(m) && o.b.h <= 40 && !mode && !m.querySelector('p,img,h1,h2,h3,article,section')) { m.style.width = '100%'; m.style.height = o.b.h + 'px'; }
            else flow(m, false);
          } else {
            target.style.width = 'auto';
            m.style.height = 'auto';
            if (small && control) { m.style.textAlign = 'center'; target.style.flex = '1 1 auto'; }
            if (hasBg(m)) target.style.alignSelf = 'flex-start';
            if (m.tagName === 'BUTTON' || m.tagName === 'svg') { m.style.width = o.b.w + 'px'; m.style.height = o.b.h + 'px'; m.style.flex = '0 0 auto'; }
            scaleFonts(m);
          }
        });
      });
    }

    inner.style.width = '100%';
    flow(inner, true);
    inner.style.padding = '76px 20px 44px';
    st.style.height = 'auto';
  }

  /* ---------------- 2. 섹션 동작 연결 ---------------- */
  var mounted = [];
  stages.forEach(function (st) {
    var def = window.SITE_PAGES && window.SITE_PAGES[st.dataset.dc];
    if (!def) return;
    mounted.push(window.DCRuntime.bind(st, def));
  });
  if (MOBILE) {
    root.classList.add('is-measuring');
    mobileHero();
    stages.forEach(function (st) {
      if (st.dataset.mode === 'flow') { try { mobileFlow(st); } catch (e) { console.error(st.id, e); } }
      else if (st.dataset.mode === 'band') mobileBand(st);
    });
    root.classList.remove('is-measuring');
  } else {
    desktopFit();
  }
  if (MOBILE) {
    Array.prototype.forEach.call(document.querySelectorAll('.stage span'), function (sp) { if (sp.textContent.trim() === '마우스 호버 시 재생') sp.textContent = '탭하면 재생'; });
  }
  mounted.forEach(function (m) { m.mount(); });
  root.classList.add('is-ready');
  /* PDF 페이지 이미지 묶음은 뒤에서 불러오고, 도착하면 다시 그림 */
  window.onSiteImg = function () { mounted.forEach(function (m) { try { m.comp.forceUpdate(); } catch (e) {} }); };
  (function () { var sc = document.createElement('script'); sc.src = 'assets/slides.js'; sc.async = true; document.body.appendChild(sc); })();

  var lastMobile = MOBILE, rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      var m = window.innerWidth < 900;
      if (m !== lastMobile) { location.reload(); return; }
      if (!m) desktopFit(); else mobileHero();
    }, 120);
  });

  /* 메인 서류철: 터치에서는 첫 탭에 펼치고, 펼쳐진 카드를 다시 탭하면 이동 */
  (function () {
    var deck = hero && hero.querySelector('.deck');
    if (!deck) return;
    var touch = false, wasOpen = false;
    deck.addEventListener('pointerdown', function (e) {
      touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      var f = e.target.closest('a'); wasOpen = !!(f && f.hasAttribute('data-hover'));
    }, true);
    deck.addEventListener('click', function (e) {
      if (touch && !wasOpen) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  })();

  /* 아직 화면에 들어오지 않은 섹션의 CSS 등장 모션은 대기 */
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } });
    }, { threshold: 0.12 });
    stages.forEach(function (st) { if (st === hero) st.classList.add('seen'); else seen.observe(st); });
  } else stages.forEach(function (st) { st.classList.add('seen'); });

  /* ---------------- 3. 메인 스크롤 색 전환 + 헤더 색 ---------------- */
  var bgBlack = hero.querySelector('.bg-black'), bgWhite = hero.querySelector('.bg-white');
  var inks = Array.prototype.slice.call(hero.querySelectorAll('.ink')).map(function (el) {
    var c = getComputedStyle(el).color.match(/\d+(\.\d+)?/g).map(Number);
    return { el: el, c: c };
  });
  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function heroProgress() {
    var r = hero.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    return { p: span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0, inView: r.bottom > 80 };
  }
  var lastP = -1;
  function onScroll() {
    var hp = heroProgress(), p = hp.p;
    if (Math.abs(p - lastP) > 0.0005) {
      lastP = p;
      var k = smooth(p / 0.25);
      if (bgBlack) bgBlack.style.opacity = (1 - k).toFixed(3);
      if (bgWhite) bgWhite.style.opacity = smooth((p - 0.7) / 0.3).toFixed(3);
      inks.forEach(function (o) {
        var c = o.c, t = [17, 17, 17];
        o.el.style.color = 'rgb(' + c.slice(0, 3).map(function (v, i) { return Math.round(v + (t[i] - v) * k); }).join(',') + ')';
      });
    }
    var light = hp.inView && p < 0.22;
    gnb.classList.toggle('is-light', light);
    gnb.classList.toggle('is-solid', !hp.inView);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- 4. 부드러운 스크롤 (가속·감속) ---------------- */
  var target = window.scrollY, cur = window.scrollY, animating = false, tween = null;
  function maxScroll() { return document.documentElement.scrollHeight - window.innerHeight; }
  function scrollable(el) {
    while (el && el !== document.body) {
      var c = getComputedStyle(el);
      if ((c.overflowY === 'auto' || c.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
      el = el.parentElement;
    }
    return null;
  }
  function loop() {
    if (tween) {
      var t = Math.min(1, (performance.now() - tween.t0) / tween.d);
      var e = t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;   /* easeInOutQuart */
      cur = tween.from + (tween.to - tween.from) * e;
      target = cur;
      if (t >= 1) tween = null;
    } else {
      cur += (target - cur) * 0.11;
      if (Math.abs(target - cur) < 0.4) cur = target;
    }
    window.scrollTo(0, cur);
    if (tween || cur !== target) requestAnimationFrame(loop); else animating = false;
  }
  function kick() { if (!animating) { animating = true; requestAnimationFrame(loop); } }
  if (!reduce && !MOBILE) {
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented) return;
      var sc = scrollable(e.target);
      if (sc) {
        var down = e.deltaY > 0;
        if ((down && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 1) || (!down && sc.scrollTop > 0)) return;
      }
      e.preventDefault();
      tween = null;
      if (!animating) { cur = window.scrollY; target = cur; }
      var dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      target = Math.max(0, Math.min(maxScroll(), target + dy));
      kick();
    }, { passive: false });
    window.addEventListener('scroll', function () { if (!animating) { cur = target = window.scrollY; } }, { passive: true });
  }
  function scrollToY(y) {
    y = Math.max(0, Math.min(maxScroll(), y));
    if (reduce) { window.scrollTo(0, y); return; }
    var from = window.scrollY, dist = Math.abs(y - from);
    tween = { from: from, to: y, t0: performance.now(), d: Math.min(1800, Math.max(700, dist * 0.35)) };
    cur = from;
    kick();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    e.preventDefault();
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    scrollToY(el.getBoundingClientRect().top + window.scrollY);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });
  if (location.hash.length > 1) {
    var start = document.getElementById(location.hash.slice(1));
    if (start) setTimeout(function () { window.scrollTo(0, start.getBoundingClientRect().top + window.scrollY); }, 60);
  }
})();
