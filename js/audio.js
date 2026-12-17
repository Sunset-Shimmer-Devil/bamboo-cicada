/* =========================================================
   竹知了 · 夏鸣  —  procedural summer / bamboo-cicada audio
   WebAudio only, no external assets
   ========================================================= */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;

  var SCALE = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99, 880.00];
  var PENTA_LOW = [146.83, 164.81, 220.00, 246.94, 293.66, 329.63, 369.99, 440.00];

  function SummerAudio() {
    this.ctx = null;
    this.ready = false;
    this.muted = false;
    this.started = false;
    this.level = 0;
    this.spin = 0;
    this.lastParam = 0;
    this.scheduler = null;
    this.failed = false;
  }

  SummerAudio.prototype.unlock = function () {
    var self = this;
    if (!AC) { this.failed = true; return Promise.resolve(false); }
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return Promise.resolve(true);
    }
    try {
      this.ctx = new AC();
      this.build();
      this.ready = true;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return Promise.resolve(true);
    } catch (e) {
      this.failed = true;
      return Promise.resolve(false);
    }
  };

  SummerAudio.prototype.noiseBuffer = function (seconds) {
    var ctx = this.ctx;
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return buf;
  };

  SummerAudio.prototype.impulse = function (seconds, decay) {
    var ctx = this.ctx;
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < 60 ? 0 : 1);
      }
    }
    return buf;
  };

  SummerAudio.prototype.build = function () {
    var ctx = this.ctx;
    var self = this;

    this.master = ctx.createGain();
    this.master.gain.value = 0.92;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -16;
    this.comp.knee.value = 22;
    this.comp.ratio.value = 3;
    this.comp.attack.value = 0.004;
    this.comp.release.value = 0.26;
    this.master.connect(this.comp);
    this.comp.connect(ctx.destination);

    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.9;
    this.sfx.connect(this.master);

    /* reverb */
    this.verb = ctx.createConvolver();
    this.verb.buffer = this.impulse(2.6, 3.0);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.32;
    this.verb.connect(this.wet);
    this.wet.connect(this.master);
    this.verbIn = ctx.createGain();
    this.verbIn.gain.value = 1;
    this.verbIn.connect(this.verb);

    /* delay for plucks */
    this.delay = ctx.createDelay(1.0);
    this.delay.delayTime.value = 0.34;
    this.delayGain = ctx.createGain();
    this.delayGain.gain.value = 0.24;
    this.delay.connect(this.delayGain);
    this.delayGain.connect(this.delay);
    this.delayGain.connect(this.wet);

    this.noise = this.noiseBuffer(2.4);

    /* ---------- ambient bed ---------- */
    this.amb = ctx.createGain();
    this.amb.gain.value = 0.0001;
    this.amb.connect(this.master);

    var wind = ctx.createBufferSource();
    wind.buffer = this.noise;
    wind.loop = true;
    var windLP = ctx.createBiquadFilter();
    windLP.type = 'lowpass';
    windLP.frequency.value = 380;
    windLP.Q.value = 0.4;
    var windGain = ctx.createGain();
    windGain.gain.value = 0.05;
    wind.connect(windLP); windLP.connect(windGain); windGain.connect(this.amb);

    var windLFO = ctx.createOscillator();
    windLFO.frequency.value = 0.06;
    var windLFOGain = ctx.createGain();
    windLFOGain.gain.value = 180;
    windLFO.connect(windLFOGain); windLFOGain.connect(windLP.frequency);
    windLFO.start();

    var leaves = ctx.createBufferSource();
    leaves.buffer = this.noise;
    leaves.loop = true;
    var leafBP = ctx.createBiquadFilter();
    leafBP.type = 'bandpass';
    leafBP.frequency.value = 2700;
    leafBP.Q.value = 0.7;
    var leafGain = ctx.createGain();
    leafGain.gain.value = 0.010;
    leaves.connect(leafBP); leafBP.connect(leafGain); leafGain.connect(this.amb);
    var leafLFO = ctx.createOscillator();
    leafLFO.frequency.value = 0.13;
    var leafLFOGain = ctx.createGain();
    leafLFOGain.gain.value = 0.006;
    leafLFO.connect(leafLFOGain); leafLFOGain.connect(leafGain.gain);
    leafLFO.start();
    leaves.start();

    /* distant cicada chorus */
    this.chorus = [];
    for (var v = 0; v < 3; v++) {
      var osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 4200 + v * 480;
      osc.detune.value = (v - 1) * 7;
      var am = ctx.createGain();
      am.gain.value = 0.45;
      var lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 40 + v * 6;
      var lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.45;
      lfo.connect(lfoGain); lfoGain.connect(am.gain);
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3900 + v * 260;
      bp.Q.value = 5;
      var g = ctx.createGain();
      g.gain.value = 0.0055;
      osc.connect(am); am.connect(bp); bp.connect(g); g.connect(this.amb);
      osc.start(); lfo.start();
      this.chorus.push({ osc: osc, lfo: lfo, gain: g, am: am });
    }

    /* ---------- toy buzz ---------- */
    this.buzz = ctx.createGain();
    this.buzz.gain.value = 0.0001;
    this.buzz.connect(this.master);

    var shaper = ctx.createWaveShaper();
    var curve = new Float32Array(2048);
    for (var i = 0; i < 2048; i++) {
      var x = (i / 1023.5) - 1;
      curve[i] = Math.tanh(x * 2.1) * 0.85;
    }
    shaper.curve = curve;
    shaper.oversample = '2x';
    shaper.connect(this.buzz);

    this.buzzFilter = ctx.createBiquadFilter();
    this.buzzFilter.type = 'bandpass';
    this.buzzFilter.frequency.value = 800;
    this.buzzFilter.Q.value = 1.15;
    this.buzzFilter.connect(shaper);

    this.buzzAM = ctx.createGain();
    this.buzzAM.gain.value = 0.6;
    this.buzzAM.connect(this.buzzFilter);

    var saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = 58;
    var sawG = ctx.createGain();
    sawG.gain.value = 0.42;
    saw.connect(sawG); sawG.connect(this.buzzAM);
    saw.start();
    this.saw = saw;

    var sq = ctx.createOscillator();
    sq.type = 'square';
    sq.frequency.value = 87;
    sq.detune.value = 6;
    var sqG = ctx.createGain();
    sqG.gain.value = 0.22;
    sq.connect(sqG); sqG.connect(this.buzzAM);
    sq.start();
    this.square = sq;

    var sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = 44;
    var subG = ctx.createGain();
    subG.gain.value = 0.20;
    sub.connect(subG); subG.connect(this.buzzFilter);
    sub.start();
    this.sub = sub;

    var amLFO = ctx.createOscillator();
    amLFO.type = 'sine';
    amLFO.frequency.value = 8;
    var amGain = ctx.createGain();
    amGain.gain.value = 0.42;
    amLFO.connect(amGain); amGain.connect(this.buzzAM.gain);
    amLFO.start();
    this.amLFO = amLFO;

    /* air noise layer */
    var air = ctx.createBufferSource();
    air.buffer = this.noise;
    air.loop = true;
    this.airFilter = ctx.createBiquadFilter();
    this.airFilter.type = 'bandpass';
    this.airFilter.frequency.value = 2200;
    this.airFilter.Q.value = 0.9;
    this.airGain = ctx.createGain();
    this.airGain.gain.value = 0.0001;
    air.connect(this.airFilter); this.airFilter.connect(this.airGain); this.airGain.connect(this.master);
    air.start();

    /* sub drone for the musical bed */
    this.drone = ctx.createGain();
    this.drone.gain.value = 0.0001;
    this.drone.connect(this.master);
    [146.83, 220.0].forEach(function (f, idx) {
      var o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      var g = ctx.createGain();
      g.gain.value = idx ? 0.28 : 0.4;
      o.connect(g); g.connect(self.drone);
      o.start();
    });
  };

  /* ---------------- spin loop ---------------- */
  SummerAudio.prototype.setSpin = function (spin, level) {
    this.spin = spin;
    this.level = level;
    if (!this.ready) return;
    var now = this.ctx.currentTime;
    if (now - this.lastParam < 0.045) return;
    this.lastParam = now;
    var lv = Math.max(0, Math.min(1, level));
    var tc = 0.06;
    var base = 48 + lv * 52;
    this.saw.frequency.setTargetAtTime(base, now, tc);
    this.square.frequency.setTargetAtTime(base * 1.505, now, tc);
    this.sub.frequency.setTargetAtTime(base * 0.5, now, tc);
    this.amLFO.frequency.setTargetAtTime(Math.max(3.5, spin * 4), now, tc);
    this.buzzFilter.frequency.setTargetAtTime(480 + lv * 1450, now, tc);
    this.buzzFilter.Q.setTargetAtTime(1.1 + lv * 1.4, now, tc);
    var bg = Math.pow(lv, 1.35) * 0.215 + (lv > 0.02 ? 0.004 : 0);
    this.buzz.gain.setTargetAtTime(bg, now, 0.08);
    this.airGain.gain.setTargetAtTime(Math.pow(lv, 2.0) * 0.055, now, 0.1);
    this.airFilter.frequency.setTargetAtTime(1400 + lv * 2400, now, 0.1);
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.92, now, 0.08);
  };

  /* ---------------- one-shots ---------------- */
  SummerAudio.prototype.noiseHit = function (dur, freq, q, gain, type) {
    if (!this.ready) return;
    var ctx = this.ctx, now = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    var f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(f); f.connect(g); g.connect(this.sfx); g.connect(this.verbIn);
    src.start(now, Math.random() * 0.5);
    src.stop(now + dur + 0.02);
  };

  SummerAudio.prototype.tone = function (freq, dur, gain, type, when) {
    if (!this.ready) return;
    var ctx = this.ctx, t0 = (when || ctx.currentTime);
    var o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.sfx);
    g.connect(this.verbIn);
    o.start(t0); o.stop(t0 + dur + 0.03);
  };

  SummerAudio.prototype.bell = function (freq, gain) {
    if (!this.ready) return;
    var ctx = this.ctx, now = ctx.currentTime;
    var partials = [[1, 1], [2.01, 0.32], [2.98, 0.12]];
    for (var i = 0; i < partials.length; i++) {
      var o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * partials[i][0];
      var g = ctx.createGain();
      var amp = gain * partials[i][1];
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(amp, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (1.3 + i * 0.15));
      o.connect(g);
      g.connect(this.sfx);
      var send = ctx.createGain();
      send.gain.value = 0.9;
      g.connect(send); send.connect(this.verbIn);
      o.start(now); o.stop(now + 1.6);
    }
  };

  SummerAudio.prototype.pluck = function (freq, gain) {
    if (!this.ready) return;
    var ctx = this.ctx, now = ctx.currentTime;
    var o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    var f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2600, now);
    f.frequency.exponentialRampToValueAtTime(700, now + 1.1);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    o.connect(f); f.connect(g); g.connect(this.sfx);
    g.connect(this.verbIn);
    var d = ctx.createGain(); d.gain.value = 0.5; g.connect(d); d.connect(this.delay);
    o.start(now); o.stop(now + 1.7);
  };

  SummerAudio.prototype.hit = function (quality, combo) {
    if (!this.ready) return;
    var idx = Math.min(SCALE.length - 1, Math.floor((combo || 0) * 0.7) % SCALE.length);
    var note = SCALE[idx];
    this.noiseHit(0.09, 2100 + Math.random() * 900, 1.2, 0.10);
    this.tone(140 + Math.random() * 40, 0.1, 0.06, 'triangle');
    if (quality === 'perfect') {
      this.bell(note, 0.10);
      this.bell(note * 1.5, 0.035);
    } else if (quality === 'good') {
      this.pluck(note, 0.085);
      this.tone(note * 2, 0.18, 0.02, 'sine');
    } else {
      this.pluck(note * 0.75, 0.055);
    }
  };

  SummerAudio.prototype.miss = function () {
    if (!this.ready) return;
    this.tone(104, 0.26, 0.075, 'sine');
    this.noiseHit(0.14, 320, 0.8, 0.05, 'lowpass');
  };

  SummerAudio.prototype.ui = function () {
    if (!this.ready) return;
    this.tone(1180, 0.05, 0.03, 'triangle');
  };

  SummerAudio.prototype.startAmbient = function () {
    if (!this.ready || this.started) return;
    this.started = true;
    var now = this.ctx.currentTime;
    this.amb.gain.cancelScheduledValues(now);
    this.amb.gain.setValueAtTime(Math.max(0.0001, this.amb.gain.value), now);
    this.amb.gain.exponentialRampToValueAtTime(0.5, now + 2.4);
    this.drone.gain.setTargetAtTime(0.022, now, 1.4);
    var self = this;
    function schedule() {
      if (!self.ready) return;
      if (self.muted) return;
      if (self.ctx.state !== 'running') return;
      var now2 = self.ctx.currentTime;
      var p = Math.random();
      if (p < 0.78) {
        var note = PENTA_LOW[Math.floor(Math.random() * PENTA_LOW.length)];
        self.pluck(note, 0.022 + Math.random() * 0.014);
      }
      if (Math.random() < 0.25) {
        self.tone(PENTA_LOW[Math.floor(Math.random() * 3)] / 2, 3.4, 0.006, 'sine');
      }
    }
    this.scheduler = setInterval(schedule, 1700);
    setTimeout(schedule, 600);
  };

  SummerAudio.prototype.setMuted = function (muted) {
    this.muted = muted;
    if (!this.ready) return;
    var now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(muted ? 0 : 0.92, now, 0.06);
  };

  SummerAudio.prototype.suspend = function () {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
  };
  SummerAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  };

  window.SummerAudio = SummerAudio;
})();
