// Climbing squirrel for the height gauge (own design). Seen from behind on the trunk, head up.
// Bounding gait: front paws reach (left a beat before right) while the hind feet grip, then the hind
// feet gather up while the front paws grip. Paws are pinned to the bark while they grip, so nothing slides.
// The tail trails the body on a spring; short pauses bring a head turn or a tail flick.
// Exposes window.SQClimb.mount(gaugeEl) -> { set(points, instant) }.
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var ORANGE = '#c84a1e', SHADE = '#a83c16', CREAM = '#f3efe6', INK = '#1a2226', TUFT = '#7a2e12';
  var VB = { x: -30, y: -74, w: 60, h: 128 };           // local units; hind paws sit at y = 0
  var REST = 30, REACH = 15, STRIDE_MS = 300, DOWN_MS = 230, TURN_MS = 360;

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  // closed Catmull-Rom spline through points -> SVG path
  function spline(pts, closed) {
    var n = pts.length, d = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
    var last = closed ? n : n - 1;
    for (var i = 0; i < last; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (!closed) { if (i === 0) p0 = p1; if (i + 2 >= n) p3 = p2; }
      d += ' C' + f1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        f1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return d + (closed ? ' Z' : '');
  }

  function mount(gauge) {
    if (!gauge || !document.createElementNS) return null;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var svg = el('svg', { 'class': 'climber-rig', viewBox: VB.x + ' ' + VB.y + ' ' + VB.w + ' ' + VB.h, 'aria-hidden': 'true', focusable: 'false' });
    var root = el('g', {}, svg);
    var S = { 'stroke': INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    function part(tag, fill, extra) { var a = { fill: fill }; for (var k in S) a[k] = S[k]; for (k in extra || {}) a[k] = extra[k]; return el(tag, a, root); }
    var tail = part('path', ORANGE), tailHi = el('path', { fill: 'none', stroke: CREAM, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, root);
    var hindL = { claw: null, leg: part('path', 'none', { 'stroke-width': 6.4 }), legC: el('path', { fill: 'none', stroke: ORANGE, 'stroke-width': 3.4, 'stroke-linecap': 'round' }, root), paw: part('ellipse', ORANGE) };
    var hindR = { claw: null, leg: part('path', 'none', { 'stroke-width': 6.4 }), legC: el('path', { fill: 'none', stroke: ORANGE, 'stroke-width': 3.4, 'stroke-linecap': 'round' }, root), paw: part('ellipse', ORANGE) };
    [hindL, hindR].forEach(function (L2) { L2.claw = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.1, 'stroke-linecap': 'round' }, root); });
    var thighL = part('ellipse', ORANGE), thighR = part('ellipse', ORANGE);
    var body = part('path', ORANGE), saddle = el('path', { fill: SHADE }, root);
    var frontL = { claw: null, leg: part('path', 'none', { 'stroke-width': 5.6 }), legC: el('path', { fill: 'none', stroke: ORANGE, 'stroke-width': 2.8, 'stroke-linecap': 'round' }, root), paw: part('ellipse', ORANGE) };
    var frontR = { claw: null, leg: part('path', 'none', { 'stroke-width': 5.6 }), legC: el('path', { fill: 'none', stroke: ORANGE, 'stroke-width': 2.8, 'stroke-linecap': 'round' }, root), paw: part('ellipse', ORANGE) };
    [frontL, frontR].forEach(function (L2) { L2.claw = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.1, 'stroke-linecap': 'round' }, root); });
    var head = el('g', {}, root);
    var earL = el('path', { fill: ORANGE, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, head);
    var earR = el('path', { fill: ORANGE, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, head);
    var tuftL = el('path', { fill: TUFT }, head), tuftR = el('path', { fill: TUFT }, head);
    var skull = el('path', { fill: ORANGE, stroke: INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, head);
    var eyeL = el('ellipse', { fill: INK, rx: 1.45, ry: 1.9 }, head), eyeR = el('ellipse', { fill: INK, rx: 1.45, ry: 1.9 }, head);
    var ringL = el('circle', { fill: CREAM, r: 0.55 }, head), ringR = el('circle', { fill: CREAM, r: 0.55 }, head);
    var nose = el('ellipse', { fill: INK, rx: 1.4, ry: 1.1 }, head);
    gauge.appendChild(svg);
    gauge.classList.add('has-rig');

    // ---- state: every paw's height above the 0 m line, in px ----
    var s = 1;                         // px per rig unit
    var y0 = 0, y70 = 0, laneX = 0, gw = 0, gh = 0;
    var W = { fL: 0, fR: 0, hL: 0, hR: 0 };
    var dir = 1, angle = 0;            // 1 = head up, -1 = head down (drawn rotated 180 degrees)
    var target = 0;
    var tailSide = 1, tailSwing = 0, tailVel = 0, flick = 0, flickT = -1, yaw = 0, yawTo = 0, crouch = 0, lift = { fL: 0, fR: 0, hL: 0, hR: 0 };
    var queue = [], act = null, raf = 0, lastT = 0, idleTimer = 0, visible = true;

    function measure() {
      var spans = gauge.querySelectorAll(':scope > span:not(.gauge-note)');
      if (spans.length < 2) return false;
      var top = spans[0], bot = spans[spans.length - 1];
      y70 = top.offsetTop + top.offsetHeight / 2;
      y0 = bot.offsetTop + bot.offsetHeight / 2;
      var lane = gauge.querySelector('.trunk');
      laneX = lane ? lane.offsetLeft + lane.offsetWidth / 2 : gauge.clientWidth / 2;
      var w = parseFloat(getComputedStyle(svg).width) || 40;
      s = w / VB.w; gw = gauge.clientWidth; gh = gauge.clientHeight;
      return true;
    }
    function worldOf(pts) { return (y0 - y70) * clamp(pts, 0, 700) / 700; }
    function mid() { return (W.fL + W.fR + W.hL + W.hR) / 4; }

    function render(dt) {
      // secondary motion: tail spring follows the body's sideways sway and settles
      var k = 90, damp = 11;
      tailVel += (-k * tailSwing - damp * tailVel) * dt;
      tailSwing += tailVel * dt;
      yaw += (yawTo - yaw) * Math.min(1, dt * 10);
      var ft = flickT >= 0 ? (now() - flickT) / 450 : 2;
      flick = ft < 1 ? Math.sin(ft * Math.PI * 6) * (1 - ft) * 0.9 : 0;

      // squirrel frame: along = units toward the head from the body centre; local y = -along
      var m = mid();
      var aFL = (W.fL - m) * dir / s, aFR = (W.fR - m) * dir / s, aHL = (W.hL - m) * dir / s, aHR = (W.hR - m) * dir / s;
      var fl = -aFL, fr = -aFR, hl = -aHL, hr = -aHR;
      var span = ((aFL + aFR) - (aHL + aHR)) / 2;
      var ys = (fl + fr) / 2 + 9 + crouch, yh = (hl + hr) / 2 - 6 + crouch * 0.4;
      var bend = clamp((aFL - aFR) * 0.35, -3, 3);             // spine leans toward the leading paw
      var xs = bend * 0.6, xh = -bend * 0.4, xm = bend * 0.25, ym = (ys + yh) / 2;
      var stretch = clamp((span - REST) / REACH, -1, 1);
      var chest = 8.2 - stretch * 0.8, waist = 7.4 - stretch * 1.2, haunch = 11.4 - stretch * 0.6;

      // tail: centreline hanging from the rump, bushy width profile
      var N = 12, L = 4.1, c = [[xh, yh + 7]], a = 0, i;
      for (i = 1; i <= N; i++) {
        var t = i / N;
        a = tailSide * (0.85 - 1.75 * t) + tailSwing * 0.9 * t + flick * t * t + yaw * 0.25 * t + bend * 0.04;
        var prev = c[i - 1];
        c.push([prev[0] + Math.sin(a) * L, prev[1] + Math.cos(a) * L]);
      }
      var left = [], right = [], hi = [];
      for (i = 0; i <= N; i++) {
        var p = c[i], q = c[Math.min(N, i + 1)], r = c[Math.max(0, i - 1)];
        var dx = q[0] - r[0], dy = q[1] - r[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = -dy / len, ny = dx / len, tt = i / N;
        var w = 1.8 + 11 * Math.pow(Math.sin(Math.PI * clamp(tt * 0.82 + 0.1, 0, 1)), 0.85);
        w *= 1 + 0.05 * Math.sin(i * 1.9 + 0.6);
        left.push([p[0] + nx * w, p[1] + ny * w]);
        right.unshift([p[0] - nx * w, p[1] - ny * w]);
        if (tt > 0.25 && tt < 0.8 && i % 2 === 0) hi.push([p[0] - nx * w * 0.45 * tailSide, p[1] - ny * w * 0.45 * tailSide]);
      }
      var tip = c[N], tdx = c[N][0] - c[N - 1][0], tdy = c[N][1] - c[N - 1][1];
      left.push([tip[0] + tdx * 1.1, tip[1] + tdy * 1.1]);
      tail.setAttribute('d', spline(left.concat(right), true));
      tailHi.setAttribute('d', hi.length > 1 ? spline(hi, false) : '');

      // limbs: paw x spreads a little and grows while lifted (coming off the bark toward us)
      function limb(L2, px, py, sx, sy, lifted, rx, ry) {
        var d = 'M' + f1(sx) + ' ' + f1(sy) + ' Q' + f1((sx + px) / 2 + (px > 0 ? 2.5 : -2.5)) + ' ' + f1((sy + py) / 2) + ' ' + f1(px) + ' ' + f1(py);
        L2.leg.setAttribute('d', d); L2.legC.setAttribute('d', d);
        var g = 1 + lifted * 0.22;
        L2.paw.setAttribute('cx', f1(px)); L2.paw.setAttribute('cy', f1(py));
        L2.paw.setAttribute('rx', f1(rx * g)); L2.paw.setAttribute('ry', f1(ry * g));
        var side = px > 0 ? 1 : -1, ty = py - ry * g * 0.95, cl = '';
        for (var c2 = -1; c2 <= 1; c2++) { var cx2 = px + c2 * rx * 0.55 * g + side * 0.6; cl += 'M' + f1(cx2) + ' ' + f1(ty + 0.8) + ' l' + f1(side * 0.5 + c2 * 0.5) + ' -2'; }
        L2.claw.setAttribute('d', cl);
      }
      limb(hindL, -14.5 - lift.hL * 2, hl, xh - 7, yh + 2, lift.hL, 3.4, 5.8);
      limb(hindR, 14.5 + lift.hR * 2, hr, xh + 7, yh + 2, lift.hR, 3.4, 5.8);
      thighL.setAttribute('cx', f1(xh - 7.6)); thighL.setAttribute('cy', f1(yh)); thighL.setAttribute('rx', 5.8); thighL.setAttribute('ry', 8.8);
      thighL.setAttribute('transform', 'rotate(18 ' + f1(xh - 7.6) + ' ' + f1(yh) + ')');
      thighR.setAttribute('cx', f1(xh + 7.6)); thighR.setAttribute('cy', f1(yh)); thighR.setAttribute('rx', 5.8); thighR.setAttribute('ry', 8.8);
      thighR.setAttribute('transform', 'rotate(-18 ' + f1(xh + 7.6) + ' ' + f1(yh) + ')');

      var bp = [[xs, ys - 7], [xs + chest, ys + 1], [xm + waist, ym], [xh + haunch, yh + 1], [xh + 4, yh + 8.5], [xh - 4, yh + 8.5], [xh - haunch, yh + 1], [xm - waist, ym], [xs - chest, ys + 1]];
      body.setAttribute('d', spline(bp, true));
      var sp = [[xs, ys - 3], [xs + 2.6, ys + 3], [xm + 2.4, ym], [xh + 3.4, yh], [xh, yh + 5], [xh - 3.4, yh], [xm - 2.4, ym], [xs - 2.6, ys + 3]];
      saddle.setAttribute('d', spline(sp, true));

      limb(frontL, -11.5 - lift.fL * 1.5, fl, xs - 5.8, ys + 1.5, lift.fL, 2.8, 3.5);
      limb(frontR, 11.5 + lift.fR * 1.5, fr, xs + 5.8, ys + 1.5, lift.fR, 2.8, 3.5);

      // head: egg shape pointing up, turns with yaw
      var hx = xs + yaw * 1.2, hy = ys - 13.5 - Math.max(0, stretch) * 1.5;
      var hp = [[hx + yaw * 2.5, hy - 10.5], [hx + 2.6 + yaw, hy - 8.4], [hx + 6.4, hy - 2.5], [hx + 6.6, hy + 3], [hx + 4, hy + 7.4], [hx, hy + 8.2], [hx - 4, hy + 7.4], [hx - 6.6, hy + 3], [hx - 6.4, hy - 2.5], [hx - 2.6 + yaw, hy - 8.4]];
      skull.setAttribute('d', spline(hp, true));
      earL.setAttribute('d', 'M' + f1(hx - 2.6) + ' ' + f1(hy + 4.6) + ' L' + f1(hx - 9.6) + ' ' + f1(hy - 1.2) + ' L' + f1(hx - 6.8) + ' ' + f1(hy + 6.4) + ' Z');
      earR.setAttribute('d', 'M' + f1(hx + 2.6) + ' ' + f1(hy + 4.6) + ' L' + f1(hx + 9.6) + ' ' + f1(hy - 1.2) + ' L' + f1(hx + 6.8) + ' ' + f1(hy + 6.4) + ' Z');
      tuftL.setAttribute('d', 'M' + f1(hx - 8.4) + ' ' + f1(hy + 0.2) + ' L' + f1(hx - 11.4) + ' ' + f1(hy - 3.4) + ' L' + f1(hx - 9.2) + ' ' + f1(hy + 1.8) + ' Z');
      tuftR.setAttribute('d', 'M' + f1(hx + 8.4) + ' ' + f1(hy + 0.2) + ' L' + f1(hx + 11.4) + ' ' + f1(hy - 3.4) + ' L' + f1(hx + 9.2) + ' ' + f1(hy + 1.8) + ' Z');
      var ex = 5.7;
      eyeL.setAttribute('cx', f1(hx - ex + yaw * 0.8)); eyeL.setAttribute('cy', f1(hy - 2.4));
      eyeR.setAttribute('cx', f1(hx + ex + yaw * 0.8)); eyeR.setAttribute('cy', f1(hy - 2.4));
      ringL.setAttribute('cx', f1(hx - ex + yaw * 0.8 + 0.3)); ringL.setAttribute('cy', f1(hy - 3.1));
      ringR.setAttribute('cx', f1(hx + ex + yaw * 0.8 + 0.3)); ringR.setAttribute('cy', f1(hy - 3.1));
      nose.setAttribute('cx', f1(hx + yaw * 2.5)); nose.setAttribute('cy', f1(hy - 9.8));
      head.setAttribute('transform', 'rotate(' + f1(yaw * 16) + ' ' + f1(xs) + ' ' + f1(ys - 6) + ')');

      // place: local origin = body centre; head-down is the same drawing rotated 180 degrees
      root.setAttribute('transform', angle ? 'rotate(' + f1(angle) + ')' : '');
      var w = VB.w * s, h = VB.h * s;
      svg.style.width = f1(w) + 'px';
      svg.style.height = f1(h) + 'px';
      svg.style.left = f1(laneX - w / 2) + 'px';
      svg.style.top = f1(y0 - m + VB.y * s) + 'px';
    }
    function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

    // ---- actions ----
    function strideAct(r, down) {
      var dur = down ? DOWN_MS : STRIDE_MS, t0 = null, base = null, d = 0;
      return function (t) {
        if (t0 === null) { t0 = t; d = r * s * dir; base = { fL: W.fL, fR: W.fR, hL: W.hL, hR: W.hR }; tailVel += (Math.random() - .5) * 1.4; }
        var p = (t - t0) / dur;
        // front reach (left leads, right follows), then the hind feet gather up (right a hair later)
        var aL = ease(seg(p, 0, .40)), aR = ease(seg(p, .08, .48)), bL = ease(seg(p, .48, .92)), bR = ease(seg(p, .52, .97));
        W.fL = base.fL + d * aL; W.fR = base.fR + d * aR;
        W.hL = base.hL + d * bL; W.hR = base.hR + d * bR;
        lift.fL = Math.sin(Math.PI * seg(p, 0, .40)); lift.fR = Math.sin(Math.PI * seg(p, .08, .48));
        lift.hL = Math.sin(Math.PI * seg(p, .48, .92)); lift.hR = Math.sin(Math.PI * seg(p, .52, .97));
        crouch = -Math.sin(Math.PI * seg(p, .45, .75)) * 1.6;     // spine arches as the hind feet come up
        if (p >= 1) { lift.fL = lift.fR = lift.hL = lift.hR = 0; crouch = 0; return true; }
        return false;
      };
    }
    function waitAct(ms, onStart) {
      var t0 = null;
      return function (t) { if (t0 === null) { t0 = t; if (onStart) onStart(); } return t - t0 >= ms; };
    }
    function crouchAct(depth, ms) {
      var t0 = null;
      return function (t) {
        if (t0 === null) t0 = t;
        var p = (t - t0) / ms;
        crouch = Math.sin(Math.PI * clamp(p, 0, 1)) * depth;
        return p >= 1;
      };
    }
    function turnAct(toDir) {
      var t0 = null, from = dir > 0 ? 0 : 180, to = toDir > 0 ? 0 : 180;
      if (from === 0 && to === 180 && Math.random() < .5) to = -180;   // turn either way
      return function (t) {
        if (t0 === null) { t0 = t; tailVel += 3; }
        var p = (t - t0) / TURN_MS;
        angle = from + (to - from) * ease(p);
        lift.fL = lift.fR = lift.hL = lift.hR = Math.sin(Math.PI * clamp(p, 0, 1)) * .8;
        if (p >= 1) {
          // the drawing is now upside down: mirror the paws about the centre so the state matches it
          var m = mid();
          W = { fL: 2 * m - W.fL, fR: 2 * m - W.fR, hL: 2 * m - W.hL, hR: 2 * m - W.hR };
          dir = toDir; angle = toDir > 0 ? 0 : 180;
          lift.fL = lift.fR = lift.hL = lift.hR = 0;
          return true;
        }
        return false;
      };
    }
    function flickNow() { flickT = now(); if (Math.random() < .3) { tailSide = -tailSide; tailVel += tailSide * 2.5; } }
    function lookNow() { yawTo = Math.random() < .5 ? -1 : 1; setTimeout(function () { yawTo = 0; kick(); }, 520 + Math.random() * 300); }

    function plan() {
      // turn the target into a list of actions
      queue = [];
      var gap = target - mid();
      if (Math.abs(gap) < 0.6) return;
      var down = gap < 0, want = down ? -1 : 1;
      if (dir !== want) queue.push(turnAct(want));
      else if (!down) queue.push(crouchAct(1.8, 120));             // anticipation before the first reach
      var units = Math.abs(gap) / s, reach = down ? REACH * 1.3 : REACH, n = 0;
      while (units > 0.2) {
        var r = Math.min(reach, units);
        queue.push(strideAct(r, down));
        units -= r; n++;
        if (!down && units > reach && n % (3 + (n % 2)) === 0) queue.push(waitAct(160 + Math.random() * 140, Math.random() < .5 ? flickNow : lookNow));
      }
      if (down) queue.push(turnAct(1));
      queue.push(waitAct(60, flickNow));                           // follow-through: a flick on arrival
    }

    function loop(t) {
      raf = 0;
      var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
      lastT = t;
      if (!act && queue.length) act = queue.shift();
      if (act && act(t)) act = null;
      render(dt);
      var settling = Math.abs(tailSwing) > 0.004 || Math.abs(tailVel) > 0.01 || Math.abs(yaw - yawTo) > 0.01 || (flickT >= 0 && t - flickT < 500);
      if (act || queue.length || settling) raf = requestAnimationFrame(loop);
      else { lastT = 0; scheduleIdle(); }
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(loop); }
    function scheduleIdle() {
      clearTimeout(idleTimer);
      if (reduce) return;
      idleTimer = setTimeout(function () {
        if (!act && !queue.length && visible) { if (Math.random() < .55) flickNow(); else lookNow(); tailVel += (Math.random() - .5) * 2; kick(); }
        scheduleIdle();
      }, 2600 + Math.random() * 3800);
    }

    function placeAt(world) {
      dir = 1; angle = 0;
      W = { fL: world + REST / 2 * s, fR: world + REST / 2 * s, hL: world - REST / 2 * s, hR: world - REST / 2 * s };
      target = world;
      render(0.016);
    }

    if (!measure()) { svg.remove(); gauge.classList.remove('has-rig'); return null; }
    var lastPts = 0;
    placeAt(0);
    scheduleIdle();
    var ro = window.ResizeObserver ? new ResizeObserver(function () {
      var ow = gw, oh = gh; if (!measure()) return;
      if (ow !== gw || oh !== gh) { queue = []; act = null; placeAt(worldOf(lastPts)); }
    }) : null;
    if (ro) ro.observe(gauge);
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(gauge);
    document.addEventListener('visibilitychange', function () { if (document.hidden) visible = false; else { visible = true; kick(); } });

    return {
      set: function (points, instant) {
        lastPts = points;
        measure();
        var w = worldOf(points);
        if (instant || reduce || !visible) { queue = []; act = null; placeAt(w); return; }
        if (act) { queue = []; }                 // let the current step finish, then re-plan from there
        target = w;
        var replan = function () { plan(); kick(); };
        if (act) { queue.push(function () { replan(); return true; }); kick(); } else replan();
      },
      el: svg
    };
  }
  window.SQClimb = { mount: mount };
})();
