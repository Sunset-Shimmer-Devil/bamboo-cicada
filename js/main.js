/* =========================================================
   竹知了 · 夏鸣  —  game loop, input, HUD ring & UI
   ========================================================= */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var angDiff = function (a, b) {
    var d = (a - b + Math.PI) % (Math.PI * 2);
    if (d < 0) d += Math.PI * 2;
    return d - Math.PI;
  };

  var MAX_SPIN = 7.2;
  var DURATION = 60;
  var NEEDLE = -Math.PI / 2;

  var stage = document.getElementById('stage');
  var fxc = document.getElementById('fx');
  var ctx = fxc.getContext('2d');

  var ui = {
    hud: $('#hud'), speed: $('#speedHud'), callout: $('#callout'),
    score: $('#score'), combo: $('#combo'), comboNum: $('#comboNum'),
    timeWrap: $('#timeWrap'), timeBar: $('#timeBar'), timeNum: $('#timeNum'),
    rpm: $('#rpm'), stateName: $('#stateName'), stateDot: $('#stateDot'),
    start: $('#screenStart'), pause: $('#screenPause'), result: $('#screenResult'),
    startBtn: $('#startBtn'), resumeBtn: $('#resumeBtn'), restartBtn: $('#restartBtn'),
    homeBtn: $('#homeBtn'), endBtn: $('#endBtn'), againBtn: $('#againBtn'), resultHomeBtn: $('#resultHomeBtn'),
    soundBtn: $('#soundBtn'), pauseBtn: $('#pauseBtn'),
    boot: $('#boot'), fallback: $('#webglFallback'), fade: $('#boot'),
    rank: $('#rank'), rankWord: $('#rankWord'), finalScore: $('#finalScore'),
    newRecord: $('#newRecord'), resultFoot: $('#resultFoot'),
    stCombo: $('#stCombo'), stRpm: $('#stRpm'), stPerfect: $('#stPerfect'), stHits: $('#stHits'),
    mode: $('.mode'), modeBtns: $$('.mode-btn'), glider: $('#modeGlider')
  };

  /* ---------------- safe storage ---------------- */
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------------- scene & audio ---------------- */
  var scene = null;
  var audio = new SummerAudio();

  function showFallback() {
    ui.boot.classList.add('done');
    ui.start.classList.remove('active');
    ui.fallback.classList.remove('hidden');
    ui.fallback.classList.add('active');
  }

  try {
    if (!window.THREE) throw new Error('three missing');
    scene = new BambooCicadaScene(stage);
    if (!scene || scene.failed) throw new Error('webgl unavailable');
  } catch (e) {
    showFallback();
    return;
  }

  /* ---------------- game state ---------------- */
  var G = {
    state: 'idle',           // idle | playing | paused | over
    mode: 'challenge',
    spin: 0.32,
    zoneHalf: 0.7,
    ringAngle: NEEDLE,
    windows: [{ inside: false, struck: false }, { inside: false, struck: false }],
    score: 0,
    displayScore: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    perfect: 0,
    maxSpin: 0,
    timeLeft: DURATION,
    elapsed: 0,
    gauge: 0,
    ringFade: 0,
    lastStrike: 0,
    resultShown: false,
    roundId: 0,
    warned: false,
    flashes: [],
    sparks: [],
    floaters: [],
    demo: false,
    demoNext: 0
  };

  var W = 1, H = 1, DPR = 1;
  var isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  var qs = new URLSearchParams(window.location.search);
  G.demo = qs.get('demo') === '1';
  var AUTOSTART = qs.get('autostart') === '1';
  if (qs.get('mode') === 'free') G.mode = 'free';
  else if (!qs.get('mode') && store.get('bc-mode', 'challenge') === 'free') G.mode = 'free';

  var muted = store.get('bc-muted', '0') === '1';
  audio.muted = muted;

  /* ---------------- layout ---------------- */
  function resizeAll() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    fxc.width = Math.round(W * DPR);
    fxc.height = Math.round(H * DPR);
    fxc.style.width = W + 'px';
    fxc.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (scene) scene.resize();
  }
  window.addEventListener('resize', resizeAll);
  window.addEventListener('orientationchange', function () { setTimeout(resizeAll, 120); });

  function ringRadius() {
    var top = scene && scene.toyTop ? scene.toyTop.y : (scene ? scene.anchor.y - 200 : 200);
    var span = Math.max(96, scene.anchor.y - top);
    var topLimit = scene.short ? 68 : (scene.portrait ? 104 : 92);
    var maxR = Math.min(W * 0.44, H * 0.42, 360, scene.anchor.y - topLimit);
    return clamp(span + 24, 108, maxR);
  }

  /* ---------------- text helpers ---------------- */
  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }
  var fmt = function (n) { return Math.round(n).toLocaleString('zh-CN'); };

  /* ---------------- screens ---------------- */
  function showScreen(el) {
    if (!el) return;
    el.classList.add('active');
  }
  function hideScreen(el) {
    if (!el) return;
    el.classList.remove('active');
  }
  function hideHud() {
    ui.hud.classList.remove('on');
    ui.speed.classList.remove('on');
    ui.hud.classList.add('hidden');
    ui.speed.classList.add('hidden');
  }
  function showHud() {
    ui.hud.classList.remove('hidden');
    ui.speed.classList.remove('hidden');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        ui.hud.classList.add('on');
        ui.speed.classList.add('on');
      });
    });
  }

  function setMode(mode) {
    G.mode = mode === 'free' ? 'free' : 'challenge';
    ui.mode.setAttribute('data-active', G.mode);
    ui.modeBtns.forEach(function (b) {
      var on = b.getAttribute('data-mode') === G.mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { store.set('bc-mode', G.mode); } catch (e) {}
  }

  var lastCalloutAt = 0;
  function showCallout(text, cls, force) {
    var now = performance.now();
    if (!force && now - lastCalloutAt < 420) return;
    lastCalloutAt = now;
    ui.callout.textContent = text;
    ui.callout.className = 'callout' + (cls ? ' ' + cls : '');
    void ui.callout.offsetWidth;
    ui.callout.classList.add('show');
  }

  /* ---------------- round lifecycle ---------------- */
  function resetRound() {
    G.score = 0;
    G.displayScore = 0;
    G.combo = 0;
    G.maxCombo = 0;
    G.hits = 0;
    G.perfect = 0;
    G.maxSpin = 1.9;
    G.spin = 1.9;
    G.timeLeft = DURATION;
    G.elapsed = 0;
    G.gauge = 0;
    G.zoneHalf = 0.7;
    G.ringAngle = NEEDLE - 2.35;
    G.windows = [{ inside: false, struck: false }, { inside: false, struck: false }];
    G.lastStrike = 0;
    G.resultShown = false;
    G.warned = false;
    G.flashes.length = 0;
    G.sparks.length = 0;
    G.floaters.length = 0;
    setText(ui.score, '0');
    setText(ui.comboNum, '0');
    ui.combo.classList.remove('on', 'pop');
    ui.timeWrap.classList.toggle('hidden', G.mode === 'free');
    ui.hud.classList.toggle('free-mode', G.mode === 'free');
    ui.timeBar.style.transform = 'scaleX(1)';
    ui.timeWrap.classList.remove('urgent');
    setText(ui.rpm, '0');
    setText(ui.stateName, '静');
    ui.speed.classList.remove('hot');
    ui.endBtn.classList.toggle('hidden', G.mode !== 'free');
    lastScoreText = '';
    lastCombo = -1;
    lastRpm = -1;
    lastState = '';
    lastTime = '';
  }

  function startGame(mode) {
    if (mode) setMode(mode);
    G.roundId++;
    resetRound();
    G.state = 'playing';
    G.ringFade = 0;
    hideScreen(ui.start);
    hideScreen(ui.pause);
    hideScreen(ui.result);
    hideHud();
    setTimeout(showHud, 30);
    scene.setFraming('play');
    scene.pulse(0.5);
    audio.unlock();
    audio.resume();
    audio.setMuted(muted);
    audio.startAmbient();
    audio.ui();
    requestWakeLock();
    if (ui.startBtn) ui.startBtn.blur();
    ui.callout.classList.remove('show');
    showCallout('起风', 'small');
    if (isCoarse) setText(ui.hintText, '轻触屏幕拨弦');
  }

  function endRound(reason) {
    if (G.state !== 'playing' && G.state !== 'paused') return;
    showCallout(reason === 'time' ? '时间到' : '收弦', 'small', true);
    G.state = 'over';
    G.endedAt = performance.now();
    var round = G.roundId;
    releaseWakeLock();
    audio.setSpin(0, 0);
    setTimeout(function () {
      if (G.state === 'over' && G.roundId === round && !G.resultShown) showResult(reason);
    }, 950);
  }

  function rankOf(rawScore) {
    var sc = rawScore;
    if (G.mode === 'free') {
      var mins = Math.max(1 / 6, G.elapsed / 60);
      sc = rawScore / mins;
    }
    if (sc >= 20000) return { r: 'S', w: '一鸣惊人' };
    if (sc >= 13500) return { r: 'A', w: '清越悠长' };
    if (sc >= 8500) return { r: 'B', w: '风过竹林' };
    if (sc >= 4500) return { r: 'C', w: '渐入佳境' };
    return { r: 'D', w: '静待风起' };
  }

  function showResult() {
    G.resultShown = true;
    ui.result.classList.add('active');
    hideHud();
    ui.callout.classList.remove('show');
    var rk = rankOf(G.score);
    ui.rank.textContent = rk.r;
    ui.rankWord.textContent = rk.w;
    setText(ui.stCombo, fmt(G.maxCombo));
    setText(ui.stRpm, fmt(G.maxSpin * 60));
    setText(ui.stPerfect, fmt(G.perfect));
    setText(ui.stHits, fmt(G.hits));
    setText(ui.finalScore, '0');

    var bestKey = 'bc-best-' + G.mode;
    var best = parseInt(store.get(bestKey, '0'), 10) || 0;
    var isRecord = G.score > best && G.score > 0;
    if (isRecord) store.set(bestKey, String(G.score));
    ui.newRecord.classList.toggle('hidden', !isRecord);
    ui.resultFoot.textContent = '历史最佳 ' + fmt(Math.max(best, G.score)) + ' · 按 R 再来一局';

    animateNumber(ui.finalScore, 0, G.score, 900);
    audio.ui();
  }

  var animToken = 0;
  function animateNumber(el, from, to, dur) {
    animToken++;
    var token = animToken;
    var t0 = performance.now();
    function step(now) {
      if (token !== animToken) return;
      var k = clamp((now - t0) / dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 3);
      setText(el, fmt(from + (to - from) * e));
      if (k < 1) requestAnimationFrame(step);
      else setText(el, fmt(to));
    }
    requestAnimationFrame(step);
  }

  function pauseGame() {
    if (G.state !== 'playing') return;
    G.state = 'paused';
    ui.pause.classList.add('active');
    audio.suspend();
    ui.endBtn.classList.toggle('hidden', G.mode !== 'free');
  }

  function resumeGame() {
    if (G.state !== 'paused') return;
    G.state = 'playing';
    ui.pause.classList.remove('active');
    audio.resume();
    audio.unlock();
    requestWakeLock();
  }

  function goHome() {
    G.state = 'idle';
    G.roundId++;
    G.spin = 0.32;
    G.ringFade = 0;
    releaseWakeLock();
    hideScreen(ui.pause);
    hideScreen(ui.result);
    hideHud();
    ui.callout.classList.remove('show');
    scene.setFraming('idle');
    showScreen(ui.start);
    audio.setSpin(0, 0);
    setTimeout(function () { if (G.state === 'idle') audio.suspend(); }, 320);
  }

  /* ---------------- scoring ---------------- */
  function multiplier() {
    return 1 + Math.min(G.combo, 20) * 0.05;
  }

  function strike() {
    if (G.state !== 'playing') return;
    var now = performance.now();
    if (now - G.lastStrike < 92) return;
    G.lastStrike = now;

    var half = G.zoneHalf;
    var best = -1;
    var bestD = 99;
    for (var i = 0; i < 2; i++) {
      var center = G.ringAngle + i * Math.PI;
      var d = Math.abs(angDiff(center, NEEDLE));
      if (d <= half && !G.windows[i].struck && d < bestD) {
        bestD = d;
        best = i;
      }
    }

    if (best < 0) {
      G.spin = Math.min(MAX_SPIN, G.spin + 0.035);
      audio.ui();
      return;
    }

    G.windows[best].struck = true;
    var q = bestD <= half * 0.30 ? 'perfect' : (bestD <= half * 0.68 ? 'good' : 'ok');
    var base = q === 'perfect' ? 120 : (q === 'good' ? 85 : 50);
    G.combo++;
    var gain = Math.round(base * multiplier());
    G.score += gain;
    G.hits++;
    if (q === 'perfect') G.perfect++;
    if (G.combo > G.maxCombo) G.maxCombo = G.combo;
    var impulse = q === 'perfect' ? 0.86 : (q === 'good' ? 0.5 : 0.22);
    G.spin = Math.min(MAX_SPIN, G.spin + impulse);
    if (G.spin > G.maxSpin) G.maxSpin = G.spin;

    audio.hit(q, G.combo);
    scene.tug();
    scene.pulse(q === 'perfect' ? 1.2 : (q === 'good' ? 0.7 : 0.35));
    if (q === 'perfect') {
      scene.burstAt(new THREE.Color(0xffd89a), 20);
      scene.shock(1.05, 0xffe0a8);
    } else if (q === 'good') {
      scene.burstAt(new THREE.Color(0xd8e6a8), 11);
      scene.shock(0.7, 0xd7e6a0);
    } else {
      scene.burstAt(new THREE.Color(0xc9c09a), 6);
    }

    spawnHitFx(q, gain, bestD / half);

    if (G.combo === 10 || G.combo === 20 || G.combo === 30 || G.combo === 50) {
      var cw = { 10: '十连', 20: '二十连', 30: '三十连', 50: '五十连' };
      showCallout(cw[G.combo], '', true);
    } else if (q === 'perfect') {
      showCallout('完美', '');
    }

    updateCombo(true);
    if (navigator.vibrate && q === 'perfect') {
      try { navigator.vibrate(9); } catch (e) {}
    }
  }

  function onMiss() {
    if (G.state !== 'playing') return;
    var had = G.combo;
    G.combo = 0;
    G.spin *= 0.965;
    audio.miss();
    scene.pulse(0.16);
    updateCombo(false);
    G.flashes.push({ life: 1, kind: 'miss' });
    if (had >= 5) showCallout('断', 'miss small', true);
  }

  function updateCombo(pop) {
    var on = G.combo >= 2;
    ui.combo.classList.toggle('on', on);
    setText(ui.comboNum, String(G.combo));
    if (pop && on) {
      ui.combo.classList.remove('pop');
      void ui.combo.offsetWidth;
      ui.combo.classList.add('pop');
    }
  }

  /* ---------------- ring fx data ---------------- */
  function spawnHitFx(q, gain, accuracy) {
    var perfect = q === 'perfect';
    G.flashes.push({ life: 1, kind: perfect ? 'perfect' : 'good' });
    var n = perfect ? 16 : 8;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      var sp = 70 + Math.random() * (perfect ? 240 : 120);
      G.sparks.push({
        x: Math.cos(a) * 8, y: -ringRadius() + Math.sin(a) * 8,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.5 + Math.random() * 0.45,
        max: 0.95,
        c: perfect ? '255,224,164' : '210,228,164'
      });
    }
    G.floaters.push({
      text: '+' + gain,
      y: -ringRadius() + 30,
      life: 1,
      c: perfect ? '255,232,186' : '230,236,200',
      size: perfect ? 21 : 17
    });
    if (G.floaters.length > 8) G.floaters.shift();
    if (G.sparks.length > 90) G.sparks.splice(0, G.sparks.length - 90);
    if (G.flashes.length > 6) G.flashes.shift();
  }

  /* ---------------- per-frame update ---------------- */
  function update(dt) {
    /* visual spin */
    var visualSpin = 0.32;
    var visualLevel = 0.02;
    if (G.state === 'playing') {
      visualSpin = G.spin;
      visualLevel = clamp(G.spin / MAX_SPIN, 0, 1);
    } else if (G.state === 'over') {
      visualSpin = G.spin;
      visualLevel = clamp(G.spin / MAX_SPIN, 0, 1);
    } else if (G.state === 'paused') {
      visualSpin = 0.06;
      visualLevel = 0.01;
    }

    if (G.state === 'playing') {
      G.elapsed += dt;
      var diff = clamp(G.elapsed / (G.mode === 'free' ? 90 : DURATION), 0, 1);
      G.zoneHalf = 0.70 - 0.245 * diff;
      var level = clamp(G.spin / MAX_SPIN, 0, 1);
      var revs = 0.55 + level * 0.5 + diff * 0.12;
      G.ringAngle += revs * Math.PI * 2 * dt;

      G.spin -= G.spin * 0.115 * dt;
      if (G.spin < 0) G.spin = 0;

      var need = 1;
      for (var i = 0; i < 2; i++) {
        var center = G.ringAngle + i * Math.PI;
        var inside = Math.abs(angDiff(center, NEEDLE)) <= G.zoneHalf;
        var win = G.windows[i];
        if (inside && !win.inside) {
          win.inside = true;
          win.struck = false;
        } else if (!inside && win.inside) {
          if (!win.struck) onMiss();
          win.inside = false;
        }
      }

      if (G.mode === 'challenge') {
        G.timeLeft -= dt;
        if (G.timeLeft <= 0) {
          G.timeLeft = 0;
          endRound('time');
        } else if (G.timeLeft <= 10 && !G.warned) {
          G.warned = true;
          showCallout('最后十秒', 'small', true);
        }
      }
    } else if (G.state === 'over') {
      G.spin = Math.max(0.22, G.spin - dt * 2.4);
      G.ringFade = Math.max(0, G.ringFade - dt * 1.5);
    } else if (G.state === 'idle') {
      G.spin = lerp(G.spin, 0.32, Math.min(1, dt * 2));
      G.ringFade = Math.max(0, G.ringFade - dt * 3);
    }

    if (G.state === 'playing') {
      G.ringFade = Math.min(1, G.ringFade + dt * 1.8);
    }
    G.gauge = lerp(G.gauge, clamp(G.spin / MAX_SPIN, 0, 1), Math.min(1, dt * 5));

    if (G.state === 'playing' || G.state === 'over' || G.state === 'paused') {
      updateHud(dt);
    }
    audio.setSpin(G.state === 'playing' ? G.spin : (G.state === 'over' ? G.spin * 0.6 : 0),
      G.state === 'playing' ? visualLevel : (G.state === 'over' ? visualLevel * 0.6 : 0));

    scene.update(dt, { spin: visualSpin, level: visualLevel });

    if (G.state === 'playing') {
      var top = scene.anchor.y + ringRadius() * 0.42;
      top = clamp(top, 130, H - 130);
      ui.callout.style.top = top + 'px';
    }
  }

  var lastScoreText = '', lastCombo = -1, lastRpm = -1, lastState = '', lastTime = '';
  function updateHud(dt) {
    G.displayScore += (G.score - G.displayScore) * Math.min(1, dt * 11);
    if (Math.abs(G.score - G.displayScore) < 0.6) G.displayScore = G.score;
    var scText = fmt(G.displayScore);
    if (scText !== lastScoreText) { lastScoreText = scText; setText(ui.score, scText); }

    if (G.combo !== lastCombo) { lastCombo = G.combo; updateCombo(false); }

    var rpm = Math.round(G.spin * 60);
    if (rpm !== lastRpm) { lastRpm = rpm; setText(ui.rpm, fmt(rpm)); }

    var lv = clamp(G.spin / MAX_SPIN, 0, 1);
    var nm = lv < 0.08 ? '静' : lv < 0.28 ? '初鸣' : lv < 0.5 ? '轻鸣' : lv < 0.72 ? '长鸣' : '破空';
    if (nm !== lastState) { lastState = nm; setText(ui.stateName, nm); }
    ui.speed.classList.toggle('hot', lv >= 0.66);

    if (G.mode === 'challenge') {
      var t = Math.max(0, G.timeLeft).toFixed(1);
      if (t !== lastTime) {
        lastTime = t;
        setText(ui.timeNum, t);
        ui.timeBar.style.transform = 'scaleX(' + (G.timeLeft / DURATION).toFixed(4) + ')';
        ui.timeWrap.classList.toggle('urgent', G.timeLeft <= 10.05);
      }
    }
  }

  /* ---------------- ring rendering ---------------- */
  var gaugeGradient = null;
  function drawRing(dt) {
    ctx.clearRect(0, 0, W, H);

    if (G.state === 'idle' || (G.state === 'over' && G.resultShown)) return;
    if (G.ringFade <= 0.01) return;

    var R = ringRadius();
    var cx = scene.anchor.x;
    var cy = scene.anchor.y;
    var alpha = G.ringFade * (G.state === 'paused' ? 0.4 : 1);
    var t = performance.now() / 1000;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;

    /* ---- soft contrast halo behind the ring ---- */
    var bgGrad = ctx.createRadialGradient(0, 0, R * 0.55, 0, 0, R + 36);
    bgGrad.addColorStop(0, 'rgba(10,8,4,0)');
    bgGrad.addColorStop(0.72, 'rgba(10,8,4,.06)');
    bgGrad.addColorStop(1, 'rgba(10,8,4,0)');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(0, 0, R + 36, 0, Math.PI * 2);
    ctx.fill();

    /* ---- tick ring ---- */
    ctx.save();
    for (var i = 0; i < 72; i++) {
      var a = (i / 72) * Math.PI * 2 - Math.PI / 2;
      var major = i % 6 === 0;
      var r0 = R - (major ? 8 : 4);
      var r1 = R;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.strokeStyle = major ? 'rgba(244,230,200,.30)' : 'rgba(244,230,200,.13)';
      ctx.lineWidth = major ? 1.6 : 1;
      ctx.stroke();
    }
    ctx.restore();

    /* ---- base circle ---- */
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(244,234,210,.26)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* ---- rpm gauge ---- */
    var gs = Math.PI * 0.75;
    var gsw = Math.PI * 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, R + 17, gs, gs + gsw);
    ctx.strokeStyle = 'rgba(240,220,180,.20)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (G.gauge > 0.004) {
      if (!gaugeGradient) {
        gaugeGradient = ctx.createLinearGradient(-R, -R, R, R);
        gaugeGradient.addColorStop(0, '#adc98a');
        gaugeGradient.addColorStop(0.55, '#ecd092');
        gaugeGradient.addColorStop(1, '#e0955a');
      }
      ctx.beginPath();
      ctx.arc(0, 0, R + 17, gs, gs + gsw * G.gauge);
      ctx.strokeStyle = gaugeGradient;
      ctx.shadowColor = 'rgba(240,190,110,.9)';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    /* ---- timing arcs ---- */
    var activeAny = false;
    var zw = clamp(R * 0.048, 8, 16);
    for (var z = 0; z < 2; z++) {
      var c = G.ringAngle + z * Math.PI;
      var d = Math.abs(angDiff(c, NEEDLE));
      var active = d <= G.zoneHalf;
      if (active) activeAny = true;
      var dim = G.state === 'paused' ? 0.5 : 1;

      ctx.save();
      /* dark underlay for readability on any background */
      ctx.beginPath();
      ctx.arc(0, 0, R, c - G.zoneHalf, c + G.zoneHalf);
      ctx.lineWidth = active ? zw * 1.55 : zw * 1.4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(18,13,7,.42)';
      ctx.shadowBlur = 0;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, R, c - G.zoneHalf, c + G.zoneHalf);
      ctx.lineWidth = active ? zw : zw * 0.75;
      ctx.lineCap = 'round';
      ctx.strokeStyle = active
        ? 'rgba(255,249,228,' + (0.94 * dim) + ')'
        : 'rgba(247,192,102,' + (0.92 * dim) + ')';
      ctx.shadowColor = 'rgba(255,184,84,' + (active ? 1 : 0.7) + ')';
      ctx.shadowBlur = active ? 34 : 20;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, R - 18, c - G.zoneHalf * 0.94, c + G.zoneHalf * 0.94);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(255,240,205,.5)';
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.restore();
    }

    /* ---- moving inner sparks ---- */
    ctx.save();
    for (var sp = 0; sp < 5; sp++) {
      var sa = t * 0.07 + (sp * Math.PI * 2) / 5;
      var sr = R - 26 - (sp % 2) * 7;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 1.6, 0, 6.3);
      ctx.fillStyle = 'rgba(255,228,170,' + (0.12 + G.gauge * 0.25) + ')';
      ctx.fill();
    }
    ctx.restore();

    /* ---- wind streaks while spinning ---- */
    if (G.gauge > 0.18) {
      ctx.save();
      var lv = (G.gauge - 0.18) / 0.82;
      for (var wr = 0; wr < 3; wr++) {
        var wrad = R - 40 - wr * 26;
        var wstart = t * (1.2 + lv * 5) + wr * 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, wrad, wstart, wstart + 0.5 + lv * 0.5);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(255,224,168,' + (0.08 + lv * 0.22) + ')';
        ctx.stroke();
      }
      ctx.restore();
    }

    /* ---- needle ---- */
    ctx.save();
    ctx.translate(0, -R);
    var pulse = activeAny ? 1 : 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, 6.3);
    ctx.fillStyle = activeAny ? '#fffaf0' : 'rgba(255,236,196,.95)';
    ctx.shadowColor = 'rgba(255,205,120,1)';
    ctx.shadowBlur = 24 * pulse;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.lineTo(-9.5, -10);
    ctx.lineTo(9.5, -10);
    ctx.closePath();
    ctx.fillStyle = activeAny ? '#fff6dc' : 'rgba(244,202,126,.98)';
    ctx.shadowBlur = 12;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -34);
    ctx.strokeStyle = 'rgba(244,214,160,.55)';
    ctx.lineWidth = 1.2;
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.restore();

    /* ---- hit flashes ---- */
    for (var f = 0; f < G.flashes.length; f++) {
      var fl = G.flashes[f];
      var p = 1 - fl.life;
      ctx.save();
      if (fl.kind === 'miss') {
        ctx.globalAlpha = alpha * fl.life * 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, R + 2, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(220,120,90,.8)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.globalAlpha = alpha * fl.life * (fl.kind === 'perfect' ? 0.85 : 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, R, NEEDLE - 0.55, NEEDLE + 0.55);
        ctx.strokeStyle = fl.kind === 'perfect' ? 'rgba(255,246,218,1)' : 'rgba(226,238,190,.9)';
        ctx.lineWidth = 3 + p * 10;
        ctx.shadowColor = fl.kind === 'perfect' ? 'rgba(255,210,130,.9)' : 'rgba(190,220,150,.8)';
        ctx.shadowBlur = 24;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, R * (1 + p * 0.12), 0, Math.PI * 2);
        ctx.strokeStyle = fl.kind === 'perfect' ? 'rgba(255,232,180,.7)' : 'rgba(200,225,160,.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
      fl.life -= dt * 2.1;
    }
    while (G.flashes.length && G.flashes[0].life <= 0) G.flashes.shift();

    /* ---- sparks ---- */
    ctx.save();
    for (var s2 = 0; s2 < G.sparks.length; s2++) {
      var sk = G.sparks[s2];
      sk.x += sk.vx * dt;
      sk.y += sk.vy * dt;
      sk.vy += 260 * dt;
      sk.vx *= (1 - 1.2 * dt);
      sk.life -= dt * 1.5;
      if (sk.life <= 0) continue;
      ctx.globalAlpha = alpha * Math.min(1, sk.life * 2);
      ctx.beginPath();
      ctx.arc(sk.x, sk.y, 1.4, 0, 6.3);
      ctx.fillStyle = 'rgba(' + sk.c + ',.95)';
      ctx.fill();
    }
    ctx.restore();
    G.sparks = G.sparks.filter(function (s) { return s.life > 0; });

    /* ---- floaters ---- */
    ctx.save();
    ctx.textAlign = 'center';
    for (var ff = 0; ff < G.floaters.length; ff++) {
      var fo = G.floaters[ff];
      fo.life -= dt * 1.1;
      fo.y -= dt * 26;
      if (fo.life <= 0) continue;
      ctx.globalAlpha = alpha * Math.min(1, fo.life * 1.6);
      ctx.font = '500 ' + fo.size + 'px "Songti SC","STSong",serif';
      ctx.fillStyle = 'rgba(' + fo.c + ',.95)';
      ctx.shadowColor = 'rgba(255,200,120,.55)';
      ctx.shadowBlur = 10;
      ctx.fillText(fo.text, 0, fo.y);
    }
    ctx.restore();
    G.floaters = G.floaters.filter(function (f) { return f.life > 0; });

    ctx.restore();
  }

  /* ---------------- input ---------------- */
  function canUsePointer(ev) {
    if (G.state !== 'playing') return false;
    if (ev.target && ev.target.closest && ev.target.closest('button,a,input,textarea')) return false;
    return true;
  }

  window.addEventListener('pointerdown', function (ev) {
    if (!canUsePointer(ev)) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.cancelable) ev.preventDefault();
    strike();
  }, { passive: false });

  document.addEventListener('contextmenu', function (e) {
    if (e.target && e.target.closest && e.target.closest('#app')) e.preventDefault();
  });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  window.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    var onButton = tag === 'BUTTON' || tag === 'INPUT';
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      if (G.state === 'playing') {
        e.preventDefault();
        strike();
        return;
      }
      if (onButton) return;
      if (G.state === 'idle') {
        e.preventDefault();
        startGame();
      } else if (G.state === 'over' && G.resultShown) {
        e.preventDefault();
        startGame();
      }
      return;
    }
    if (e.code === 'Enter') {
      if (onButton) return;
      if (G.state === 'idle') { e.preventDefault(); startGame(); }
      else if (G.state === 'over' && G.resultShown) { e.preventDefault(); startGame(); }
      return;
    }
    var k = (e.key || '').toLowerCase();
    if (k === 'p' || k === 'escape') {
      if (G.state === 'playing') pauseGame();
      else if (G.state === 'paused') resumeGame();
      return;
    }
    if (k === 'm') { toggleMute(); return; }
    if (k === 'r') {
      if (G.state === 'over') startGame();
      else if (G.state === 'paused') startGame();
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (G.state === 'playing') pauseGame();
    }
  });
  window.addEventListener('pagehide', function () { releaseWakeLock(); });

  /* ---------------- mute ---------------- */
  function applyMuteUi() {
    ui.soundBtn.classList.toggle('is-muted', muted);
    ui.soundBtn.setAttribute('aria-label', muted ? '打开声音' : '关闭声音');
    ui.soundBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    ui.soundBtn.title = muted ? '声音已关 (M)' : '声音 (M)';
  }
  function toggleMute() {
    muted = !muted;
    audio.setMuted(muted);
    store.set('bc-muted', muted ? '1' : '0');
    applyMuteUi();
    if (!muted) {
      audio.unlock();
      audio.resume();
      if (G.state === 'playing') audio.startAmbient();
    }
    audio.ui();
  }

  /* ---------------- wake lock ---------------- */
  var wakeLock = null;
  function requestWakeLock() {
    try {
      if (!wakeLock && 'wakeLock' in navigator && navigator.wakeLock.request) {
        navigator.wakeLock.request('screen').then(function (wl) {
          wakeLock = wl;
          wl.addEventListener('release', function () { wakeLock = null; });
        }).catch(function () {});
      }
    } catch (e) {}
  }
  function releaseWakeLock() {
    try { if (wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) {}
  }

  /* ---------------- FPS adaptation ---------------- */
  var frames = 0, fpsT0 = performance.now();
  function adaptFps(now) {
    frames++;
    if (now - fpsT0 > 2200) {
      var fps = frames * 1000 / (now - fpsT0);
      frames = 0;
      fpsT0 = now;
      if (fps < 45 && scene && scene.setQuality) scene.setQuality(fps);
    }
  }

  /* ---------------- loop ---------------- */
  var last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (dt <= 0) return;
    update(dt);
    drawRing(dt);
    adaptFps(now);
    if (G.demo && G.state === 'playing') demoStrike(now);
  }

  function demoStrike(now) {
    if (now < G.demoNext) return;
    for (var i = 0; i < 2; i++) {
      var c = G.ringAngle + i * Math.PI;
      var d = Math.abs(angDiff(c, NEEDLE));
      if (d <= G.zoneHalf * 0.16 && !G.windows[i].struck) {
        strike();
        G.demoNext = now + 120;
        return;
      }
    }
  }

  /* ---------------- resize + boot ---------------- */
  resizeAll();
  applyMuteUi();
  ui.mode.setAttribute('data-active', G.mode);
  ui.modeBtns.forEach(function (b) {
    var on = b.getAttribute('data-mode') === G.mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  ui.timeWrap.classList.toggle('hidden', G.mode === 'free');
  showScreen(ui.start);
  scene.setFraming('idle');

  setTimeout(function () {
    ui.boot.classList.add('done');
    setTimeout(function () { ui.boot.style.display = 'none'; }, 1100);
  }, 620);

  if (AUTOSTART) {
    setTimeout(function () { startGame(G.mode); }, 900);
  }

  /* ---------------- UI events ---------------- */
  ui.startBtn.addEventListener('click', function () { startGame(); });
  ui.modeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      setMode(b.getAttribute('data-mode'));
      audio.ui();
    });
  });
  ui.pauseBtn.addEventListener('click', function () {
    if (G.state === 'playing') pauseGame();
    else if (G.state === 'paused') resumeGame();
  });
  ui.soundBtn.addEventListener('click', toggleMute);
  ui.resumeBtn.addEventListener('click', resumeGame);
  ui.restartBtn.addEventListener('click', function () { startGame(); });
  ui.homeBtn.addEventListener('click', goHome);
  ui.resultHomeBtn.addEventListener('click', goHome);
  ui.againBtn.addEventListener('click', function () { startGame(); });
  ui.endBtn.addEventListener('click', function () {
    if (G.state === 'paused') {
      ui.pause.classList.remove('active');
      endRound('manual');
    }
  });

  /* start button also unlocks audio as early as possible on touch */
  ui.startBtn.addEventListener('pointerdown', function () {
    audio.unlock();
  }, { passive: true });

  /* expose for automated checks / debugging */
  window.__BC = {
    G: G,
    scene: scene,
    audio: audio,
    startGame: startGame,
    endRound: endRound,
    pauseGame: pauseGame,
    resumeGame: resumeGame,
    strike: strike,
    goHome: goHome,
    showResult: showResult,
    setSpin: function (v) { G.spin = clamp(v, 0, MAX_SPIN); }
  };

  requestAnimationFrame(loop);
})();
