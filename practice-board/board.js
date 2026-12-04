// Play Squillion practice board (https://playsquillion.com/)
// Client script for the daily rare-answer board on the home page.
// It runs inside the page markup of playsquillion.com and uses the hosting engine's
// window.GFS helper (GFS.data, GFS.load, GFS.save, GFS.pick, GFS.score, GFS.today) when present.
// MIT License, see ../LICENSE.

(function () {
  var root = document.getElementById('sq');
  if (!root) return;
  var GAME = 'squillion', READ_MS = 1000, ROUND_MS = 25000, LOCK_MS = 400;
  var MIN_PLAYERS = 20; // hide answer shares and rankings until this many players have answered
  var TIER = { 100: 'Ultra-rare', 85: 'Very rare', 60: 'Rare', 30: 'Familiar', 10: 'Common' };
  var POSE = { cheer: '/_a/squirrel-cheer.2e4ba48ca8.svg', splash: '/_a/squirrel-splash.e296114f33.svg', idle: '/_a/squirrel-idle.734ec48bb8.svg' };
  var ICON = { 100: '/_a/tier-squillion.78e1e8bd81.svg', 85: '/_a/tier-limb.2518384390.svg', 60: '/_a/tier-rare.1a315e2709.svg', 30: '/_a/tier-scurry.b33285ea02.svg', 10: '/_a/tier-litter.c0248f5a9e.svg' };
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  // Nodes the game cannot run without; everything else is optional and skipped when missing.
  var REQUIRED = ['[data-start]', '[data-in]', '[data-go]', '[data-form]', '[data-pass]', '[data-next]', '[data-prompt]', '[data-screen="round"]', '[data-screen="reveal"]', '[data-screen="end"]'];

  function q(s) { return root.querySelector(s); }
  function txt(s, v) { var el = q(s); if (el) el.textContent = v; return el; }
  function on(s, type, fn) { var el = q(s); if (el) el.addEventListener(type, fn); return el; }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  var startBtn = q('[data-start]'), inp = q('[data-in]'), go = q('[data-go]'), nextBtn = q('[data-next]');
  var puz = null, lib = [], i = 0, score = 0, picks = [], got = [], practice = false, saved = null;
  var t0 = 0, timer = 0, readTimer = 0, live = false, tries = 0, lockUntil = 0, state = 'start', revealAt = 0, shareText = '';

  function copyText(t) {
    function legacy() {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta);
      return ok ? Promise.resolve() : Promise.reject(new Error('copy'));
    }
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(legacy);
    return legacy();
  }
  function flash(btn, label) {
    if (!btn) return;
    var orig = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', orig); btn.textContent = label;
    clearTimeout(btn._t); btn._t = setTimeout(function () { btn.textContent = orig; }, 2000);
  }
  function shareClimb() {
    if (state !== 'end' || !shareText) return;
    var btn = q('[data-end-share]'), url = location.origin + '/';
    function viaCopy() {
      copyText(shareText + ' ' + url).then(function () { flash(btn, 'Copied'); ev('sq_share', { via: 'copy' }); }, function () { flash(btn, 'Copy failed'); });
    }
    if (navigator.share && window.matchMedia && matchMedia('(pointer:coarse)').matches) {
      navigator.share({ title: 'Play Squillion', text: shareText, url: url }).then(function () { ev('sq_share', { via: 'native' }); }, function (e) { if (!e || e.name !== 'AbortError') viaCopy(); });
      return;
    }
    viaCopy();
  }

  function fail(msg) {
    state = 'broken'; live = false; clearInterval(timer); clearTimeout(readTimer);
    var box = q('[data-problem]');
    if (!box) {
      box = document.createElement('p'); box.className = 'board-problem'; box.setAttribute('role', 'alert'); box.setAttribute('data-problem', '');
      (q('.board') || root).appendChild(box);
    }
    box.textContent = msg || 'There is a problem loading this board. Please refresh the page.';
    if (startBtn) startBtn.disabled = true;
    ev('sq_problem', { msg: String(msg || '').slice(0, 80) });
  }
  var missing = REQUIRED.filter(function (s) { return !q(s); });
  if (missing.length) { fail('There is a problem loading this board. Please refresh the page.'); return; }

  function show(name) { state = name; root.querySelectorAll('.screen').forEach(function (el) { el.hidden = el.getAttribute('data-screen') !== name; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() {
    if (window.GFS && GFS.today) { try { return GFS.today(); } catch (e) {} }
    var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fmt(iso) { var p = String(iso).split('-'); return MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; }
  function ev(name, props) { try { window.pvuv && window.pvuv('event', name, props || {}); } catch (e) {} }
  function setHeight(pts) {
    txt('[data-h]', (pts / 10).toFixed(1) + 'm');
    var c = q('[data-climber]'); if (c) c.style.bottom = Math.min(100, pts / 700 * 100) + '%';
  }

  // Normalisation: case, accents, punctuation, plurals, common UK/US spellings.
  function norm(s) {
    s = String(s).toLowerCase();
    if (s.normalize) s = s.normalize('NFKD').replace(/[̀-ͯ]/g, '');
    s = s.replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '');
    return s.split(' ').map(function (t) {
      if (t.length > 5 && /our$/.test(t)) t = t.slice(0, -3) + 'or';
      if (t.length > 5 && /ise$/.test(t)) t = t.slice(0, -3) + 'ize';
      t = t.replace(/ae/g, 'e');
      if (t.length > 4 && /ies$/.test(t)) t = t.slice(0, -3) + 'y';
      else if (t.length > 4 && /(ch|sh|x|ss|o)es$/.test(t)) t = t.slice(0, -2);
      else if (t.length > 3 && /s$/.test(t) && !/(ss|us|is)$/.test(t)) t = t.slice(0, -1);
      return t;
    }).join('');
  }
  // Optimal string alignment distance, stopping early when the length gap already exceeds max.
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], x, y;
    for (x = 0; x <= a.length; x++) { d[x] = [x]; }
    for (y = 0; y <= b.length; y++) d[0][y] = y;
    for (x = 1; x <= a.length; x++) {
      for (y = 1; y <= b.length; y++) {
        var c = a[x - 1] === b[y - 1] ? 0 : 1;
        d[x][y] = Math.min(d[x - 1][y] + 1, d[x][y - 1] + 1, d[x - 1][y - 1] + c);
        if (x > 1 && y > 1 && a[x - 1] === b[y - 2] && a[x - 2] === b[y - 1]) d[x][y] = Math.min(d[x][y], d[x - 2][y - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  function match(text) {
    var k = norm(text);
    if (!k) return null;
    for (var j = 0; j < lib.length; j++) if (lib[j].k === k) return lib[j];
    if (k.length < 4) return null;
    var max = k.length >= 7 ? 2 : 1, best = null, bd = max + 1;
    for (j = 0; j < lib.length; j++) {
      var dd = dist(k, lib[j].k, max);
      if (dd < bd || (dd === bd && best && lib[j].p < best.p)) { bd = dd; best = lib[j]; }
    }
    return bd <= max ? best : null;
  }
  function buildLib(r) {
    var out = [];
    if (!r || !r.a) return out;
    Object.keys(r.a).forEach(function (p) {
      String(r.a[p] || '').split('|').forEach(function (w) { if (w) out.push({ w: w, k: norm(w), p: +p }); });
    });
    return out;
  }

  function unwrap(x) { return x && x.value && x.value.rounds ? x.value : x; }
  function valid(x) {
    return x && Array.isArray(x.rounds) && x.rounds.length === 7 && x.rounds.every(function (r) { return r && r.p && r.a && Object.keys(r.a).length; });
  }

  function fetchJSON(url) { return fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  function getDay(d) {
    var p = (window.GFS && GFS.data) ? GFS.data('daily', d) : fetchJSON('/_d/daily/' + d);
    return Promise.resolve(p).then(function (x) { x = unwrap(x); if (!valid(x)) throw new Error('missing'); return x; });
  }
  function getLatest() {
    var p = (window.GFS && GFS.data) ? GFS.data('daily') : fetchJSON('/_d/daily');
    return Promise.resolve(p).then(function (list) {
      var arr = Array.isArray(list) ? list : (list && (list.keys || list.items)) || [];
      var keys = arr.map(function (k) { return typeof k === 'string' ? k : k && k.key; }).filter(Boolean).sort();
      var t = today(), past = keys.filter(function (k) { return k <= t; });
      var k = (past.length ? past : keys).pop();
      if (!k) throw new Error('empty');
      return getDay(k);
    });
  }

  function ready(p) {
    puz = p;
    txt('[data-n]', '#' + p.n);
    txt('[data-date]', fmt(p.date));
    startBtn.disabled = false;
    if (window.GFS && GFS.load) {
      GFS.load(GAME).then(function (v) {
        v = v && v.value !== undefined && v.date === undefined ? v.value : v;
        if (v && v.date === p.date) {
          saved = v;
          var note = q('[data-played]');
          if (note) {
            note.hidden = false;
            note.textContent = 'You already climbed board #' + p.n + ' to ' + (v.total / 10).toFixed(1) + ' m. Another run is practice and will not change your saved height.';
          }
          startBtn.textContent = 'Practice climb';
        }
      }).catch(function () {});
    }
  }

  function begin() {
    if (!puz || state === 'round' || state === 'broken') return;
    practice = !!saved; i = 0; score = 0; picks = []; got = [];
    setHeight(0);
    ev('sq_start', { practice: practice });
    round();
  }

  function setBusy(b) {
    go.disabled = b; go.setAttribute('aria-busy', b ? 'true' : 'false');
  }

  function round() {
    var r = puz.rounds[i];
    if (!r) { finish(); return; }
    lib = buildLib(r); tries = 0; lockUntil = 0;
    show('round');
    txt('[data-r]', i + 1);
    txt('[data-prompt]', r.p);
    txt('[data-fb]', '');
    txt('[data-secs]', '25');
    var bar = q('[data-bar]'); if (bar) bar.style.width = '100%';
    inp.value = ''; inp.disabled = true; setBusy(true); inp.placeholder = 'Get ready…';
    live = false;
    clearTimeout(readTimer);
    readTimer = setTimeout(function () {
      if (state !== 'round') return;
      inp.disabled = false; setBusy(false); inp.placeholder = 'Type an answer';
      inp.focus();
      live = true; t0 = now();
      clearInterval(timer); timer = setInterval(tick, 100);
    }, READ_MS);
  }

  function tick() {
    if (!live) return;
    var left = Math.max(0, ROUND_MS - (now() - t0));
    var bar = q('[data-bar]'); if (bar) bar.style.width = (left / ROUND_MS * 100) + '%';
    txt('[data-secs]', Math.ceil(left / 1000));
    if (left <= 0) end(null, 'timeout');
  }

  function nudge() {
    inp.classList.remove('shake');
    void inp.offsetWidth; // restart the animation
    inp.classList.add('shake');
  }

  function submit(e) {
    if (e) e.preventDefault();
    if (!live) return;
    var t = now();
    if (t < lockUntil) return; // ignore repeat clicks / held Enter for 400 ms
    var text = inp.value.trim();
    if (!text) {
      txt('[data-fb]', 'Type an answer first, then press Climb.');
      nudge(); inp.focus();
      return;
    }
    lockUntil = t + LOCK_MS;
    var m = match(text);
    if (m) { end(m, 'ok'); return; }
    tries++;
    setBusy(true);
    setTimeout(function () { if (live) setBusy(false); }, LOCK_MS);
    var msg = '“' + text + '” is not on our list (try ' + tries + '). Keep going.';
    if (tries >= 3) msg += ' Our list uses everyday English names, so try a more common name or a different kind of answer.';
    txt('[data-fb]', msg);
    nudge();
    inp.select();
  }

  function end(m, how) {
    if (state !== 'round') return;
    live = false; clearInterval(timer); clearTimeout(readTimer);
    inp.disabled = true; setBusy(true);
    var r = puz.rounds[i];
    var pts = m ? m.p : 0;
    score += pts;
    picks.push(m ? m.k : null);
    got.push(pts);
    setHeight(score);
    var ic = q('[data-tier-ic]');
    if (ic) { if (m && ICON[pts]) { ic.src = ICON[pts]; ic.hidden = false; } else ic.hidden = true; }
    var pose = q('[data-pose]');
    if (pose) {
      if (pts >= 85) { pose.src = POSE.cheer; pose.hidden = false; }
      else if (pts <= 10) { pose.src = POSE.splash; pose.hidden = false; }
      else pose.hidden = true;
    }
    var all = buildLib(r);
    var top = all.filter(function (x) { return x.p === 100; });
    if (!top.length) top = all.filter(function (x) { return x.p === 85; });
    var example = top.length ? top[Math.floor(Math.random() * top.length)].w : '';
    txt('[data-tier]', m ? TIER[m.p] + ': ' + m.w : (how === 'pass' ? 'Passed' : 'Out of time'));
    txt('[data-pts]', '+' + pts);
    txt('[data-up]', '▲ ' + (pts / 10).toFixed(1) + ' m');
    txt('[data-reveal]', (example && (!m || m.p < 100) ? 'A rarer answer here: ' + example + '.' : (m ? 'That is as rare as it gets on this board.' : '')));
    var line = txt('[data-share-line]', '');
    if (!practice && window.GFS && GFS.pick) {
      GFS.pick(GAME, puz.date, 'q' + (i + 1), m ? m.k.slice(0, 40) : null).then(function (res) {
        if (line && m && res && res.total >= MIN_PLAYERS) {
          var c = (res.counts && res.counts[m.k.slice(0, 40)]) || 0;
          line.textContent = Math.round(c / res.total * 100) + '% of ' + res.total + ' players so far gave this answer.';
        }
      }).catch(function () {});
    }

    nextBtn.textContent = i < puz.rounds.length - 1 ? 'Next prompt' : 'See my climb';
    nextBtn.disabled = false;
    show('reveal');
    revealAt = now();
    nextBtn.focus();
  }

  function next() {
    // One step per reveal: ignore double clicks and the Enter that just submitted the answer.
    if (state !== 'reveal' || now() - revealAt < LOCK_MS) return;
    nextBtn.disabled = true;
    i++;
    if (i < puz.rounds.length) round(); else finish();
  }

  function finish() {
    if (state === 'end') return;
    live = false; clearInterval(timer); clearTimeout(readTimer);
    show('end');
    txt('[data-end-n]', '#' + puz.n);
    txt('[data-total]', score);
    txt('[data-total-m]', (score / 10).toFixed(1));
    var ep = q('[data-end-pose]'); if (ep) ep.src = score >= 450 ? POSE.cheer : (score < 200 ? POSE.splash : POSE.idle);
    var row = q('[data-tier-row]');
    if (row) {
      row.innerHTML = '';
      got.forEach(function (p, k) {
        var el;
        if (p && ICON[p]) { el = document.createElement('img'); el.src = ICON[p]; el.width = 36; el.height = 36; el.alt = 'Prompt ' + (k + 1) + ': ' + TIER[p] + ', ' + p + ' points'; }
        else { el = document.createElement('span'); el.className = 'miss'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Prompt ' + (k + 1) + ': no points'); }
        el.title = p ? TIER[p] + ' +' + p : 'No points';
        row.appendChild(el);
      });
    }
    var rank = txt('[data-rank]', practice ? 'Practice run. Your first climb on this board still counts.' : 'The best possible on this board is ' + puz.max + ' points.');
    shareText = 'Climbed ' + (score / 10).toFixed(1) + ' m on Play Squillion practice board #' + puz.n + ' (' + score + '/700 points). Daily Squillion answers, hints and a free practice board:';
    ev('sq_finish', { score: score, practice: practice });
    if (practice || !window.GFS) return;
    saved = { date: puz.date, n: puz.n, total: score, picks: picks };
    if (GFS.save) GFS.save(GAME, saved).catch(function () {});
    if (GFS.score) GFS.score(GAME, score, puz.date).then(function (res) {
      if (rank && res && res.rank && res.players >= MIN_PLAYERS) rank.textContent = 'You are #' + res.rank + ' of ' + res.players + ' players on this board. Best possible: ' + puz.max + '.';
    }).catch(function () {});
  }

  startBtn.addEventListener('click', begin);
  on('[data-form]', 'submit', submit);
  on('[data-pass]', 'click', function () { if (live) end(null, 'pass'); });
  nextBtn.addEventListener('click', next);
  on('[data-again]', 'click', function () { if (state !== 'end' || !puz) return; saved = saved || { date: puz.date }; begin(); });
  inp.addEventListener('animationend', function () { inp.classList.remove('shake'); });
  on('[data-end-share]', 'click', shareClimb);

  function boot() {
    getDay(today()).catch(getLatest).then(ready).catch(function () {
      txt('[data-date]', 'Board unavailable');
      fail('There is a problem loading this board. Please refresh the page.');
    });
  }
  if (window.GFS) boot(); else window.addEventListener('load', boot);
})();
