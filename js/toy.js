/* =========================================================
   竹知了 · 夏鸣  —  3D scene
   Three.js r152 (UMD) / hand-built bamboo cicada toy
   ========================================================= */
(function () {
  'use strict';
  var T = window.THREE;
  if (!T) return;

  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smoothstep = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------------- PRNG (stable scene) ---------------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- canvas textures ---------------- */
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function finishTex(canvas, renderer, repeat, srgb) {
    var tex = new T.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    if (repeat) tex.repeat.set(repeat[0], repeat[1]);
    if (srgb !== false) {
      if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
      else if ('encoding' in tex) tex.encoding = T.sRGBEncoding;
    }
    tex.anisotropy = Math.min(4, (renderer && renderer.capabilities.getMaxAnisotropy()) || 1);
    tex.needsUpdate = true;
    return tex;
  }

  function bambooTexture(renderer, light) {
    var c = makeCanvas(256, 512), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 256, 0);
    if (light) {
      g.addColorStop(0, '#b79a63'); g.addColorStop(.16, '#e2c992');
      g.addColorStop(.42, '#f1dcaa'); g.addColorStop(.7, '#d9bd85'); g.addColorStop(1, '#a98b56');
    } else {
      g.addColorStop(0, '#7f8c4d'); g.addColorStop(.18, '#a8b374');
      g.addColorStop(.5, '#bcc788'); g.addColorStop(.8, '#94a163'); g.addColorStop(1, '#697744');
    }
    x.fillStyle = g; x.fillRect(0, 0, 256, 512);

    /* fibres */
    var rnd = mulberry32(light ? 7 : 21);
    for (var i = 0; i < 130; i++) {
      var px = rnd() * 256;
      x.strokeStyle = 'rgba(' + (light ? '120,88,42' : '63,78,36') + ',' + (0.03 + rnd() * 0.07) + ')';
      x.lineWidth = 0.5 + rnd() * 1.3;
      x.beginPath();
      var yy = -10 + rnd() * 60;
      x.moveTo(px, yy);
      x.bezierCurveTo(px + (rnd() - .5) * 8, yy + 160, px + (rnd() - .5) * 10, yy + 320, px + (rnd() - .5) * 6, yy + 520);
      x.stroke();
    }
    /* node bands */
    [0.24, 0.55, 0.83].forEach(function (f) {
      var y = f * 512;
      var gg = x.createLinearGradient(0, y - 8, 0, y + 10);
      gg.addColorStop(0, 'rgba(80,58,26,0)');
      gg.addColorStop(.4, 'rgba(80,58,26,.28)');
      gg.addColorStop(.55, 'rgba(255,240,200,.20)');
      gg.addColorStop(1, 'rgba(80,58,26,0)');
      x.fillStyle = gg; x.fillRect(0, y - 8, 256, 18);
    });
    /* speckles */
    for (i = 0; i < 90; i++) {
      x.fillStyle = 'rgba(70,50,25,' + (0.02 + rnd() * 0.05) + ')';
      x.beginPath(); x.ellipse(rnd() * 256, rnd() * 512, 0.6 + rnd() * 2.2, 0.8 + rnd() * 3.5, 0, 0, 6.3); x.fill();
    }
    return finishTex(c, renderer, [1, 1]);
  }

  function groundTexture(renderer) {
    var c = makeCanvas(512, 512), x = c.getContext('2d');
    var rnd = mulberry32(99);
    x.fillStyle = '#4a452b'; x.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 2600; i++) {
      var r = 1 + rnd() * 16;
      var hue = 60 + rnd() * 30;
      var l = 16 + rnd() * 20;
      x.fillStyle = 'hsla(' + hue + ',20%,' + l + '%,' + (0.12 + rnd() * 0.28) + ')';
      x.beginPath(); x.ellipse(rnd() * 512, rnd() * 512, r, r * (0.4 + rnd()), rnd() * 3, 0, 6.3); x.fill();
    }
    for (i = 0; i < 900; i++) {
      x.strokeStyle = 'hsla(' + (65 + rnd() * 25) + ',30%,' + (26 + rnd() * 22) + '%,' + (0.12 + rnd() * 0.25) + ')';
      x.lineWidth = 0.6 + rnd() * 1.2;
      var px = rnd() * 512, py = rnd() * 512;
      x.beginPath(); x.moveTo(px, py);
      x.quadraticCurveTo(px + (rnd() - .5) * 16, py - 6 - rnd() * 16, px + (rnd() - .5) * 26, py - 10 - rnd() * 26);
      x.stroke();
    }
    return finishTex(c, renderer, [34, 34]);
  }

  function matTexture(renderer) {
    var c = makeCanvas(512, 512), x = c.getContext('2d');
    var rnd = mulberry32(41);
    x.fillStyle = '#a98a58'; x.fillRect(0, 0, 512, 512);
    /* woven bamboo mat */
    for (var i = 0; i < 512; i += 16) {
      x.fillStyle = (i / 16) % 2 ? 'rgba(70,48,22,.09)' : 'rgba(255,226,170,.06)';
      x.fillRect(0, i, 512, 8);
      x.fillRect(i, 0, 8, 512);
    }
    for (i = 0; i < 700; i++) {
      x.fillStyle = 'rgba(60,40,16,' + (0.02 + rnd() * 0.07) + ')';
      x.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    var rad = x.createRadialGradient(256, 256, 40, 256, 256, 250);
    rad.addColorStop(0, 'rgba(255,220,160,.18)');
    rad.addColorStop(1, 'rgba(40,26,10,.28)');
    x.fillStyle = rad; x.fillRect(0, 0, 512, 512);
    return finishTex(c, renderer, [3, 3]);
  }

  function wingTexture(renderer, warm) {
    var w = 512, h = 256;
    var c = makeCanvas(w, h), x = c.getContext('2d');
    x.clearRect(0, 0, w, h);
    x.save();
    /* blade silhouette */
    x.beginPath();
    x.moveTo(8, 128);
    x.bezierCurveTo(90, 54, 300, 30, 496, 96);
    x.bezierCurveTo(506, 100, 506, 122, 494, 132);
    x.bezierCurveTo(330, 232, 110, 218, 8, 138);
    x.closePath();
    var g = x.createLinearGradient(0, 0, w, 0);
    if (warm) {
      g.addColorStop(0, 'rgba(245,211,150,.96)');
      g.addColorStop(.35, 'rgba(231,184,112,.9)');
      g.addColorStop(.72, 'rgba(206,151,78,.82)');
      g.addColorStop(1, 'rgba(176,118,52,.6)');
    } else {
      g.addColorStop(0, 'rgba(238,216,174,.94)');
      g.addColorStop(.4, 'rgba(214,187,132,.86)');
      g.addColorStop(1, 'rgba(172,138,84,.56)');
    }
    x.fillStyle = g; x.fill();
    x.clip();

    /* membrane shimmer */
    for (var i = 0; i < 26; i++) {
      x.strokeStyle = 'rgba(255,250,232,' + (0.04 + Math.random() * 0.05) + ')';
      x.lineWidth = 1 + Math.random() * 2;
      x.beginPath();
      var yy = 40 + Math.random() * 180;
      x.moveTo(0, yy);
      x.bezierCurveTo(170, yy - 14, 330, yy + 10, 512, yy - 6);
      x.stroke();
    }
    /* veins */
    var veins = [
      [0, .92, .34], [0, .86, .46], [0, .9, .60], [0, .82, .72],
      [.12, .74, .30], [.12, .7, .42], [.12, .68, .56],
      [.24, .48, .34], [.24, .52, .46], [.24, .46, .58]
    ];
    x.lineWidth = 1.6;
    veins.forEach(function (v, idx) {
      var sx = 10 + v[0] * 470, sy = 128 + (v[1] - .78) * 260;
      var ex = 110 + v[2] * 380, ey = 128 + (v[2] - .5) * 120;
      x.strokeStyle = idx < 4 ? 'rgba(112,72,28,.5)' : 'rgba(112,72,28,.28)';
      x.beginPath(); x.moveTo(sx, sy);
      x.quadraticCurveTo(sx + (ex - sx) * .55, sy + (ey - sy) * .25, ex, ey);
      x.stroke();
    });
    /* leading edge */
    x.strokeStyle = 'rgba(104,64,24,.7)';
    x.lineWidth = 5;
    x.beginPath(); x.moveTo(8, 128);
    x.bezierCurveTo(90, 54, 300, 30, 496, 96);
    x.stroke();
    /* rim light */
    x.strokeStyle = 'rgba(255,244,214,.55)';
    x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(8, 128);
    x.bezierCurveTo(90, 54, 300, 30, 496, 96);
    x.stroke();

    /* cross veins */
    x.strokeStyle = 'rgba(112,70,26,.24)';
    x.lineWidth = 1;
    for (var cv = 0; cv < 11; cv++) {
      var cx2 = 40 + cv * 42;
      var cy2 = 128 + (cv % 2 ? -1 : 1) * 10;
      x.beginPath();
      x.moveTo(cx2, cy2);
      x.quadraticCurveTo(cx2 + 20, cy2 - 46, cx2 + 42, cy2 - 62);
      x.stroke();
    }
    x.restore();
    return finishTex(c, renderer, [1, 1]);
  }

  function foliageTexture(renderer) {
    var S = 512;
    var c = makeCanvas(S, S), x = c.getContext('2d');
    x.clearRect(0, 0, S, S);
    var rnd = mulberry32(4242);

    function branch(x0, y0, cx, cy, x1, y1) {
      x.strokeStyle = 'rgba(84,92,48,.75)';
      x.lineWidth = 2.2;
      x.beginPath(); x.moveTo(x0, y0);
      x.quadraticCurveTo(cx, cy, x1, y1);
      x.stroke();
    }
    function leaf(cx, cy, len, wid, rot, hue, light) {
      x.save();
      x.translate(cx, cy);
      x.rotate(rot);
      var g = x.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, 'hsla(' + hue + ',34%,' + (light - 10) + '%,.92)');
      g.addColorStop(1, 'hsla(' + (hue + 12) + ',38%,' + (light + 8) + '%,.8)');
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(0, 0);
      x.bezierCurveTo(len * .22, -wid, len * .72, -wid * .86, len, 0);
      x.bezierCurveTo(len * .72, wid * .86, len * .22, wid, 0, 0);
      x.fill();
      x.strokeStyle = 'rgba(230,240,190,.20)';
      x.lineWidth = 1;
      x.beginPath(); x.moveTo(len * .1, 0); x.lineTo(len * .92, 0); x.stroke();
      x.restore();
    }

    var stems = [
      [256, 500, 150, 300, 92, 112],
      [256, 500, 290, 260, 300, 44],
      [256, 500, 360, 340, 420, 152],
      [256, 500, 200, 390, 132, 292]
    ];
    for (var st = 0; st < stems.length; st++) {
      var q = stems[st];
      branch(q[0], q[1], q[2], q[3], q[4], q[5]);
      var steps = 3 + Math.floor(rnd() * 2);
      for (var lf = 0; lf < steps; lf++) {
        var t = lf / steps;
        var bx = (1 - t) * (1 - t) * q[0] + 2 * (1 - t) * t * q[2] + t * t * q[4];
        var by = (1 - t) * (1 - t) * q[1] + 2 * (1 - t) * t * q[3] + t * t * q[5];
        var side = lf % 2 ? 1 : -1;
        leaf(bx, by, 74 + rnd() * 46, 8 + rnd() * 5,
          Math.atan2(q[5] - q[1], q[4] - q[0]) + side * (0.5 + rnd() * 0.5),
          80 + rnd() * 14, 38 + rnd() * 14);
        leaf(bx, by, 58 + rnd() * 36, 7 + rnd() * 4,
          Math.atan2(q[5] - q[1], q[4] - q[0]) - side * (0.2 + rnd() * 0.4),
          82 + rnd() * 12, 42 + rnd() * 14);
      }
    }
    return finishTex(c, renderer, [1, 1]);
  }

  function grassTexture(renderer) {
    var S = 256;
    var c = makeCanvas(S, S), x = c.getContext('2d');
    x.clearRect(0, 0, S, S);
    var rnd = mulberry32(616);
    for (var i = 0; i < 13; i++) {
      var bx = 60 + rnd() * 136;
      var tipX = bx + (rnd() - 0.5) * 120;
      var tipY = 20 + rnd() * 110;
      var grad = x.createLinearGradient(bx, 250, tipX, tipY);
      var hue = 72 + rnd() * 22;
      grad.addColorStop(0, 'hsla(' + hue + ',32%,26%,.9)');
      grad.addColorStop(1, 'hsla(' + (hue + 10) + ',40%,52%,.75)');
      x.strokeStyle = grad;
      x.lineWidth = 2 + rnd() * 3;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(bx, 252);
      x.quadraticCurveTo(bx + (tipX - bx) * 0.3, 160, tipX, tipY);
      x.stroke();
    }
    return finishTex(c, renderer, [1, 1]);
  }

  function leafTexture(renderer) {
    var s = 256, c = makeCanvas(s, s), x = c.getContext('2d');
    x.clearRect(0, 0, s, s);
    function leaf(cx, cy, len, wid, rot, tone) {
      x.save(); x.translate(cx, cy); x.rotate(rot);
      var g = x.createLinearGradient(0, -wid, 0, wid);
      g.addColorStop(0, 'hsla(' + tone + ',34%,58%,.95)');
      g.addColorStop(1, 'hsla(' + (tone - 12) + ',32%,30%,.9)');
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(-len / 2, 0);
      x.quadraticCurveTo(-len * .1, -wid, len / 2, 0);
      x.quadraticCurveTo(-len * .1, wid, -len / 2, 0);
      x.fill();
      x.strokeStyle = 'rgba(210,224,160,.35)'; x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(-len / 2 + 4, 0); x.lineTo(len / 2 - 6, 0); x.stroke();
      x.restore();
    }
    leaf(128, 128, 190, 18, -0.55, 86);
    leaf(120, 118, 160, 15, 0.5, 80);
    leaf(146, 144, 150, 14, 1.9, 92);
    leaf(100, 150, 120, 12, 2.6, 74);
    return finishTex(c, renderer, [1, 1]);
  }

  function pollenTexture(renderer) {
    var s = 64, c = makeCanvas(s, s), x = c.getContext('2d');
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,248,214,1)');
    g.addColorStop(.25, 'rgba(255,226,158,.9)');
    g.addColorStop(.6, 'rgba(255,206,120,.25)');
    g.addColorStop(1, 'rgba(255,206,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    return finishTex(c, renderer, [1, 1]);
  }

  function glowTexture(renderer) {
    var s = 256, c = makeCanvas(s, s), x = c.getContext('2d');
    var g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,240,206,.95)');
    g.addColorStop(.22, 'rgba(255,214,146,.55)');
    g.addColorStop(.55, 'rgba(255,188,102,.14)');
    g.addColorStop(1, 'rgba(255,188,102,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    return finishTex(c, renderer, [1, 1]);
  }

  function streakTexture(renderer) {
    var s = 512, c = makeCanvas(s, s), x = c.getContext('2d');
    x.clearRect(0, 0, s, s);
    x.translate(256, 256);
    for (var i = 0; i < 84; i++) {
      var a0 = Math.random() * Math.PI * 2;
      var a1 = a0 + 0.02 + Math.random() * 0.09;
      var r0 = 60 + Math.random() * 90;
      var r1 = 150 + Math.random() * 100;
      var g = x.createLinearGradient(Math.cos(a0) * r0, Math.sin(a0) * r0, Math.cos(a0) * r1, Math.sin(a0) * r1);
      g.addColorStop(0, 'rgba(255,228,170,0)');
      g.addColorStop(.55, 'rgba(255,226,168,' + (0.1 + Math.random() * 0.2) + ')');
      g.addColorStop(1, 'rgba(255,210,140,0)');
      x.strokeStyle = g; x.lineWidth = 2 + Math.random() * 6;
      x.beginPath(); x.arc(0, 0, (r0 + r1) / 2, a0, a1); x.stroke();
    }
    var rg = x.createRadialGradient(0, 0, 10, 0, 0, 250);
    rg.addColorStop(0, 'rgba(255,236,190,0)');
    rg.addColorStop(.55, 'rgba(255,222,160,.05)');
    rg.addColorStop(1, 'rgba(255,200,120,0)');
    x.fillStyle = rg; x.beginPath(); x.arc(0, 0, 250, 0, 6.3); x.fill();
    return finishTex(c, renderer, [1, 1]);
  }

  function shadowTexture(renderer) {
    var s = 256, c = makeCanvas(s, s), x = c.getContext('2d');
    var g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,.62)');
    g.addColorStop(.45, 'rgba(0,0,0,.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    return finishTex(c, renderer, [1, 1], false);
  }

  function skyTexture(renderer) {
    var c = makeCanvas(32, 512), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#94a496');
    g.addColorStop(0.26, '#bcc0a7');
    g.addColorStop(0.43, '#e2d2ad');
    g.addColorStop(0.52, '#f7dfad');
    g.addColorStop(0.60, '#e3c795');
    g.addColorStop(0.74, '#a99a70');
    g.addColorStop(1.0, '#6c6344');
    x.fillStyle = g; x.fillRect(0, 0, 32, 512);
    var tex = new T.CanvasTexture(c);
    if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---------------- scene ---------------- */
  function BambooCicadaScene(canvas) {
    this.canvas = canvas;
    this.width = 1; this.height = 1;
    this.time = 0;
    this.rotorAngle = 0;
    this.spin = 0;
    this.level = 0;
    this.framing = 'idle';
    this.anchor = { x: 0, y: 0 };
    this.baseDpr = 1;
    this.dpr = 1;
    this._v = new T.Vector3();

    this.coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    this.reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lowPower = this.coarse || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

    this.camPos = new T.Vector3();
    this.camLook = new T.Vector3();
    this.camPosCur = new T.Vector3();
    this.camLookCur = new T.Vector3();
    this.fov = 34;
    this.fovCur = 34;
    this.fovKick = 0;
    this.shake = 0;
    this.pointer = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };
    this.shockRings = [];
    this.threadKick = 0;
    this._anchored = false;

    this.initRenderer();
    if (this.failed) return;
    this.initScene();
    this.buildSky();
    this.buildGround();
    this.buildBamboo();
    this.buildToy();
    this.buildParticles();
    this.updateFraming(true);
    this.resize();
    this.bindEvents();
  }

  BambooCicadaScene.prototype.initRenderer = function () {
    var renderer;
    try {
      renderer = this.renderer = new T.WebGLRenderer({
        canvas: this.canvas,
        antialias: !this.lowPower,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false
      });
    } catch (e) {
      this.failed = true;
      return;
    }
    this.baseDpr = Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.7 : 2);
    this.dpr = this.baseDpr;
    renderer.setPixelRatio(this.dpr);
    renderer.setClearColor(0x16130b, 1);
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
    else if ('outputEncoding' in renderer) renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
  };

  BambooCicadaScene.prototype.initScene = function () {
    this.scene = new T.Scene();
    this.scene.fog = new T.Fog(0xd6bd92, 12, 50);
    this.camera = new T.PerspectiveCamera(34, 1, 0.1, 160);
    this.camera.position.set(0, 2.4, 7.4);
    this.camLookCur.set(0, 1.4, 0);
    this.camera.lookAt(this.camLookCur);
    this.camera.updateProjectionMatrix();

    var hemi = new T.HemisphereLight(0xffeccb, 0x3c3f26, 0.86);
    this.scene.add(hemi);

    var sun = new T.DirectionalLight(0xffd49a, 2.0);
    sun.position.set(6.5, 9.5, 5.2);
    sun.target.position.set(0, 1.2, 0);
    sun.castShadow = true;
    var map = this.lowPower ? 1024 : 2048;
    sun.shadow.mapSize.set(map, map);
    sun.shadow.camera.left = -4.6;
    sun.shadow.camera.right = 4.6;
    sun.shadow.camera.top = 7;
    sun.shadow.camera.bottom = -2.4;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 30;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 4.5;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    var fill = new T.DirectionalLight(0xa8c28f, 0.55);
    fill.position.set(-7, 5, -6);
    this.scene.add(fill);

    var warm = new T.PointLight(0xffb86e, 0.95, 9, 2);
    warm.position.set(-1.6, 2.5, 2.6);
    this.scene.add(warm);

    var rim = new T.DirectionalLight(0xffc890, 0.9);
    rim.position.set(-4.5, 4.2, -6);
    this.scene.add(rim);
  };

  BambooCicadaScene.prototype.buildSky = function () {
    var tex = skyTexture(this.renderer);
    var geo = new T.SphereGeometry(90, 32, 20);
    var mat = new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false });
    var sky = new T.Mesh(geo, mat);
    sky.renderOrder = -2;
    this.scene.add(sky);

    var sunTex = glowTexture(this.renderer);
    var sunMat = new T.SpriteMaterial({
      map: sunTex, color: 0xffdca4, transparent: true,
      blending: T.AdditiveBlending, depthWrite: false, depthTest: true,
      opacity: 0.5, fog: false
    });
    var sun = new T.Sprite(sunMat);
    sun.position.set(26, 23, -46);
    sun.scale.set(28, 28, 1);
    sun.renderOrder = -1;
    this.scene.add(sun);
    this.sunSprite = sun;
  };

  BambooCicadaScene.prototype.buildGround = function () {
    var groundTex = groundTexture(this.renderer);
    var gGeo = new T.CircleGeometry(70, 64);
    var gMat = new T.MeshStandardMaterial({
      map: groundTex, color: 0x837a56, roughness: 1, metalness: 0
    });
    var ground = new T.Mesh(gGeo, gMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    this.scene.add(ground);

    /* round bamboo mat under the toy */
    var mTex = matTexture(this.renderer);
    var matGeo = new T.CircleGeometry(1.2, 64);
    var matMat = new T.MeshStandardMaterial({
      map: mTex, color: 0x876a45, roughness: 1, metalness: 0.01,
      side: T.DoubleSide
    });
    var mat = new T.Mesh(matGeo, matMat);
    mat.rotation.x = -Math.PI / 2;
    mat.position.y = 0.012;
    mat.receiveShadow = true;
    this.scene.add(mat);
    this.matMesh = mat;

    var rim = new T.Mesh(
      new T.TorusGeometry(1.2, 0.028, 6, 72),
      new T.MeshStandardMaterial({ color: 0x4e3720, roughness: 0.85, metalness: 0.03 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.035;
    rim.castShadow = false;
    this.scene.add(rim);

    /* soft contact shadow */
    var shTex = shadowTexture(this.renderer);
    var sh = new T.Mesh(
      new T.PlaneGeometry(2.3, 2.3),
      new T.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.55, depthWrite: false, color: 0x0b0803 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.026;
    this.scene.add(sh);

    /* a few fallen leaves on the mat */
    var leafTex = leafTexture(this.renderer);
    for (var i = 0; i < 5; i++) {
      var leaf = new T.Mesh(
        new T.PlaneGeometry(0.34, 0.34),
        new T.MeshStandardMaterial({
          map: leafTex, transparent: true, alphaTest: 0.3,
          side: T.DoubleSide, roughness: 0.9, color: 0xc9cf9a
        })
      );
      var a = (i / 5) * Math.PI * 2 + 0.4;
      leaf.position.set(Math.cos(a) * (0.8 + (i % 3) * 0.22), 0.035, Math.sin(a) * (0.8 + (i % 2) * 0.3));
      leaf.rotation.set(-Math.PI / 2, 0, a);
      leaf.receiveShadow = true;
      this.scene.add(leaf);
    }

    /* scattered fallen leaves on the ground for scale */
    var rnd = mulberry32(5150);
    var N = this.lowPower ? 90 : 170;
    var gl = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshStandardMaterial({
        map: leafTex, transparent: true, alphaTest: 0.32, side: T.DoubleSide,
        roughness: 1, metalness: 0, color: 0xd8d3a6
      }),
      N
    );
    var dummy = new T.Object3D();
    var col = new T.Color();
    for (var gl2 = 0; gl2 < N; gl2++) {
      var ang = rnd() * Math.PI * 2;
      var rad = 1.7 + Math.pow(rnd(), 0.7) * 9.5;
      dummy.position.set(Math.cos(ang) * rad, 0.022 + rnd() * 0.012, Math.sin(ang) * rad - 0.4);
      dummy.rotation.set(-Math.PI / 2 + (rnd() - 0.5) * 0.25, rnd() * Math.PI * 2, rnd() * 0.5);
      var sc = 0.16 + rnd() * 0.22;
      dummy.scale.set(sc * (0.7 + rnd() * 0.6), sc, 1);
      dummy.updateMatrix();
      gl.setMatrixAt(gl2, dummy.matrix);
      col.setHSL(0.16 + rnd() * 0.08, 0.25 + rnd() * 0.2, 0.4 + rnd() * 0.22);
      gl.setColorAt(gl2, col);
    }
    gl.instanceMatrix.needsUpdate = true;
    if (gl.instanceColor) gl.instanceColor.needsUpdate = true;
    gl.receiveShadow = true;
    this.scene.add(gl);

    /* grass tufts */
    var gTex = grassTexture(this.renderer);
    var gGeo = new T.PlaneGeometry(1, 1);
    var gMat = new T.MeshStandardMaterial({
      map: gTex, alphaTest: 0.25, side: T.DoubleSide,
      roughness: 1, metalness: 0, color: 0xc8cf9a,
      emissive: 0x101808, emissiveIntensity: 0.4
    });
    var GN = this.lowPower ? 190 : 360;
    var grass = new T.InstancedMesh(gGeo, gMat, GN);
    grass.frustumCulled = false;
    for (var gi = 0; gi < GN; gi++) {
      var ga = rnd() * Math.PI * 2;
      var gr = 1.9 + Math.pow(rnd(), 0.65) * 12;
      dummy.position.set(Math.cos(ga) * gr, 0.16 + rnd() * 0.14, Math.sin(ga) * gr - 0.4);
      dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
      var gsc = 0.22 + rnd() * 0.34;
      dummy.scale.set(gsc * (0.8 + rnd() * 0.5), gsc, gsc);
      dummy.updateMatrix();
      grass.setMatrixAt(gi, dummy.matrix);
      col.setHSL(0.18 + rnd() * 0.07, 0.22 + rnd() * 0.18, 0.34 + rnd() * 0.18);
      grass.setColorAt(gi, col);
    }
    grass.instanceMatrix.needsUpdate = true;
    if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    this.scene.add(grass);

    /* dappled light patches on the ground */
    var dapTex = shadowTexture(this.renderer);
    for (var dp = 0; dp < 16; dp++) {
      var dpl = new T.Mesh(
        new T.PlaneGeometry(3 + rnd() * 6, 3 + rnd() * 6),
        new T.MeshBasicMaterial({
          map: dapTex, transparent: true, opacity: 0.10 + rnd() * 0.10,
          depthWrite: false, color: 0x0b0904, side: T.DoubleSide
        })
      );
      var da = rnd() * Math.PI * 2;
      var dr = 3.2 + rnd() * 8.5;
      dpl.rotation.x = -Math.PI / 2;
      dpl.rotation.z = rnd() * Math.PI;
      dpl.position.set(Math.cos(da) * dr, 0.028, Math.sin(da) * dr - 1.2);
      dpl.renderOrder = 1;
      this.scene.add(dpl);
    }

    /* a few mossy stones */
    var stoneMat = new T.MeshStandardMaterial({ color: 0x303724, roughness: 1, metalness: 0 });
    var stoneGeo = new T.IcosahedronGeometry(0.32, 0);
    for (var si = 0; si < 5; si++) {
      var stone = new T.Mesh(stoneGeo, stoneMat);
      var sa = 0.6 + rnd() * 5.2;
      var sr = 2.0 + rnd() * 2.4;
      stone.position.set(Math.cos(sa) * sr, 0.08, Math.sin(sa) * sr - 0.6);
      stone.scale.set(0.6 + rnd() * 0.7, 0.3 + rnd() * 0.4, 0.6 + rnd() * 0.7);
      stone.rotation.set(rnd(), rnd() * 3, rnd());
      stone.castShadow = true;
      stone.receiveShadow = true;
      this.scene.add(stone);
    }
  };

  BambooCicadaScene.prototype.buildBamboo = function () {
    var rnd = mulberry32(20241106);
    var count = this.lowPower ? 64 : 104;
    var stTex = bambooTexture(this.renderer, false);
    stTex.repeat.set(1, 3);
    var stalkGeo = new T.CylinderGeometry(0.94, 1, 1, 7, 1, true);
    stalkGeo.translate(0, 0.5, 0);
    var stalkMat = new T.MeshStandardMaterial({
      map: stTex, color: 0xffffff, roughness: 0.92, metalness: 0
    });
    var stalks = new T.InstancedMesh(stalkGeo, stalkMat, count);
    stalks.frustumCulled = false;
    this.scene.add(stalks);

    var nodeGeo = new T.TorusGeometry(1, 0.055, 4, 12);
    nodeGeo.rotateX(Math.PI / 2);
    var nodeMat = new T.MeshStandardMaterial({ color: 0x8d955e, roughness: 0.95 });
    var nodeList = [];
    var leafSpots = [];
    var dummy = new T.Object3D();
    var q = new T.Quaternion();
    var e = new T.Euler();

    for (var i = 0; i < count; i++) {
      var ang = Math.PI + rnd() * Math.PI;
      var radius = 8.2 + Math.pow(rnd(), 0.58) * 22;
      var x = Math.cos(ang) * radius;
      var z = Math.sin(ang) * radius - 1.2;
      var h = 8.0 + rnd() * 9.0;
      var r = 0.042 + rnd() * 0.068;
      var leanX = (rnd() - 0.5) * 0.16;
      var leanZ = (rnd() - 0.5) * 0.16;
      var yaw = rnd() * Math.PI * 2;
      e.set(leanX, yaw, leanZ);
      q.setFromEuler(e);

      dummy.position.set(x, 0, z);
      dummy.quaternion.copy(q);
      dummy.scale.set(r, h, r);
      dummy.updateMatrix();
      stalks.setMatrixAt(i, dummy.matrix);
      stalks.setColorAt(i, new T.Color().setHSL(0.205 + rnd() * 0.05, 0.24 + rnd() * 0.14, 0.44 + rnd() * 0.16));

      var nodes = 4 + Math.floor(rnd() * 4);
      for (var n = 0; n < nodes; n++) {
        var f = 0.16 + (n / nodes) * 0.8 + rnd() * 0.015;
        var off = new T.Vector3(0, f * h, 0).applyQuaternion(q);
        nodeList.push({
          pos: new T.Vector3(x + off.x, off.y, z + off.z),
          quat: q.clone(),
          scale: r * 1.02
        });
      }
      leafSpots.push({
        h: h, r: r, q: q,
        base: new T.Vector3(x, 0, z),
        clusters: 2 + Math.floor(rnd() * 3)
      });
    }
    stalks.instanceMatrix.needsUpdate = true;
    if (stalks.instanceColor) stalks.instanceColor.needsUpdate = true;

    var nodesMesh = new T.InstancedMesh(nodeGeo, nodeMat, nodeList.length);
    for (var k = 0; k < nodeList.length; k++) {
      var nd = nodeList[k];
      dummy.position.copy(nd.pos);
      dummy.quaternion.copy(nd.quat);
      dummy.scale.setScalar(nd.scale);
      dummy.updateMatrix();
      nodesMesh.setMatrixAt(k, dummy.matrix);
    }
    nodesMesh.instanceMatrix.needsUpdate = true;
    nodesMesh.frustumCulled = false;
    this.scene.add(nodesMesh);

    /* bamboo foliage sprays */
    var foliageTex = foliageTexture(this.renderer);
    var sprayGeo = new T.PlaneGeometry(1, 1);
    var sprayMat = new T.MeshStandardMaterial({
      map: foliageTex, alphaTest: 0.28, side: T.DoubleSide,
      roughness: 0.92, metalness: 0, color: 0xdfe6b8,
      emissive: 0x1c2812, emissiveIntensity: 0.5
    });
    var sprayNum = this.lowPower ? 150 : 270;
    var sprays = new T.InstancedMesh(sprayGeo, sprayMat, sprayNum);
    sprays.frustumCulled = false;
    for (var j = 0; j < sprayNum; j++) {
      var sp = leafSpots[Math.floor(rnd() * leafSpots.length)];
      var hf = 0.28 + rnd() * 0.68;
      var p = new T.Vector3(0, sp.h * hf, 0).applyQuaternion(sp.q).add(sp.base);
      p.x += (rnd() - 0.5) * 1.6;
      p.z += (rnd() - 0.5) * 1.6;
      p.y += (rnd() - 0.5) * 0.8;
      dummy.position.copy(p);
      e.set((rnd() - 0.5) * 0.45, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5);
      dummy.quaternion.setFromEuler(e);
      var sc = 0.9 + rnd() * 0.9;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      sprays.setMatrixAt(j, dummy.matrix);
      sprays.setColorAt(j, new T.Color().setHSL(0.22 + rnd() * 0.04, 0.12 + rnd() * 0.12, 0.7 + rnd() * 0.18));
    }
    sprays.instanceMatrix.needsUpdate = true;
    if (sprays.instanceColor) sprays.instanceColor.needsUpdate = true;
    this.scene.add(sprays);

    /* low hedge / undergrowth behind the clearing */
    var hedgeN = this.lowPower ? 80 : 145;
    var hedgeMat = new T.MeshStandardMaterial({
      map: foliageTex, alphaTest: 0.3, side: T.DoubleSide,
      roughness: 0.96, metalness: 0, color: 0x8a9a62,
      emissive: 0x131d0d, emissiveIntensity: 0.55
    });
    var hedge = new T.InstancedMesh(sprayGeo, hedgeMat, hedgeN);
    hedge.frustumCulled = false;
    for (var hgi = 0; hgi < hedgeN; hgi++) {
      var ha = Math.PI * 1.04 + rnd() * Math.PI * 0.9;
      var hr = 9 + rnd() * 12;
      dummy.position.set(Math.cos(ha) * hr, 1.1 + rnd() * 3.4, Math.sin(ha) * hr - 1.5);
      e.set((rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.3);
      dummy.quaternion.setFromEuler(e);
      var hsc = 1.15 + rnd() * 1.25;
      dummy.scale.set(hsc, hsc, hsc);
      dummy.updateMatrix();
      hedge.setMatrixAt(hgi, dummy.matrix);
      hedge.setColorAt(hgi, new T.Color().setHSL(0.22 + rnd() * 0.05, 0.22 + rnd() * 0.16, 0.26 + rnd() * 0.14));
    }
    hedge.instanceMatrix.needsUpdate = true;
    if (hedge.instanceColor) hedge.instanceColor.needsUpdate = true;
    this.scene.add(hedge);

    /* a leafy thicket right behind the toy for contrast */
    var thickN = this.lowPower ? 26 : 42;
    var thickMat = new T.MeshStandardMaterial({
      map: foliageTex, alphaTest: 0.3, side: T.DoubleSide,
      roughness: 0.98, metalness: 0, color: 0x778a54,
      emissive: 0x0d1508, emissiveIntensity: 0.5
    });
    var thicket = new T.InstancedMesh(sprayGeo, thickMat, thickN);
    thicket.frustumCulled = false;
    for (var ti = 0; ti < thickN; ti++) {
      var tx = (rnd() - 0.5) * 9;
      var tz = -6.5 - rnd() * 8.5;
      var ty = 1.0 + rnd() * 4.6;
      dummy.position.set(tx, ty, tz);
      e.set((rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5);
      dummy.quaternion.setFromEuler(e);
      var tsc = 1.5 + rnd() * 1.8;
      dummy.scale.set(tsc, tsc, tsc);
      dummy.updateMatrix();
      thicket.setMatrixAt(ti, dummy.matrix);
      thicket.setColorAt(ti, new T.Color().setHSL(0.23 + rnd() * 0.05, 0.2 + rnd() * 0.14, 0.2 + rnd() * 0.12));
    }
    thicket.instanceMatrix.needsUpdate = true;
    if (thicket.instanceColor) thicket.instanceColor.needsUpdate = true;
    this.scene.add(thicket);
  };

  BambooCicadaScene.prototype.buildToy = function () {
    var rnd = mulberry32(88);
    var toy = this.toy = new T.Group();
    toy.position.set(0, 0, 0);
    toy.rotation.y = -Math.PI / 2 - 0.22;
    this.scene.add(toy);

    var bambooTex = bambooTexture(this.renderer, true);
    bambooTex.repeat.set(1, 2.6);
    var bambooMat = new T.MeshStandardMaterial({
      map: bambooTex, color: 0xf3e2b8, roughness: 0.58, metalness: 0.02
    });
    var lightBamboo = new T.MeshStandardMaterial({
      map: bambooTex, color: 0xdabd82, roughness: 0.62, metalness: 0.02
    });
    var darkWood = new T.MeshStandardMaterial({ color: 0x4f361c, roughness: 0.74, metalness: 0.04 });
    var eyeMat = new T.MeshStandardMaterial({ color: 0x14100a, roughness: 0.18, metalness: 0.3 });
    var legMat = new T.MeshStandardMaterial({ color: 0x4b3820, roughness: 0.8 });
    var redThread = new T.MeshStandardMaterial({ color: 0xa83426, roughness: 0.65, metalness: 0.02 });

    /* ---- base block ---- */
    var base = new T.Mesh(new T.CylinderGeometry(0.34, 0.38, 0.13, 24), darkWood);
    base.position.y = 0.085;
    base.castShadow = true; base.receiveShadow = true;
    toy.add(base);
    var baseTop = new T.Mesh(new T.CylinderGeometry(0.28, 0.34, 0.05, 24), new T.MeshStandardMaterial({ color: 0x7e5c31, roughness: 0.68 }));
    baseTop.position.y = 0.165;
    baseTop.castShadow = true;
    toy.add(baseTop);

    /* ---- handle ---- */
    var handle = new T.Mesh(new T.CylinderGeometry(0.042, 0.058, 2.14, 14, 1), bambooMat);
    handle.position.y = 1.23;
    handle.castShadow = false; handle.receiveShadow = true;
    toy.add(handle);
    this.handle = handle;

    for (var i = 0; i < 6; i++) {
      var y = 0.34 + i * 0.33;
      var rr = 0.057 - (y / 2.3) * 0.015;
      var ring = new T.Mesh(new T.TorusGeometry(rr, 0.0065, 5, 20), darkWood);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      ring.castShadow = true;
      toy.add(ring);
    }

    /* ---- collar + red thread ---- */
    var collar = new T.Mesh(new T.CylinderGeometry(0.078, 0.085, 0.15, 16), darkWood);
    collar.position.y = 2.33;
    collar.castShadow = true;
    toy.add(collar);
    for (var t = 0; t < 4; t++) {
      var wrap = new T.Mesh(new T.TorusGeometry(0.083, 0.0085, 5, 24), redThread);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = 2.275 + t * 0.016;
      toy.add(wrap);
    }
    this.threadGroup = new T.Group();
    toy.add(this.threadGroup);
    var threadPts = [];
    for (var s = 0; s <= 8; s++) {
      var f = s / 8;
      threadPts.push(new T.Vector3(
        0.09 + f * 0.12 + Math.sin(f * 6) * 0.03,
        2.31 - f * 0.44,
        0.02 + Math.sin(f * 4) * 0.05
      ));
    }
    var threadCurve = new T.CatmullRomCurve3(threadPts);
    var thread = new T.Mesh(new T.TubeGeometry(threadCurve, 24, 0.006, 4, false), redThread);
    this.threadGroup.add(thread);
    var tassel = new T.Mesh(new T.ConeGeometry(0.042, 0.15, 8), redThread);
    tassel.position.set(0.19, 1.83, 0.06);
    tassel.rotation.z = 0.08;
    this.threadGroup.add(tassel);

    /* ---- rotor ---- */
    var rotor = this.rotor = new T.Group();
    rotor.position.y = 2.47;
    toy.add(rotor);

    var hub = new T.Mesh(new T.CylinderGeometry(0.062, 0.07, 0.16, 14), darkWood);
    hub.position.y = -0.06;
    hub.castShadow = true;
    rotor.add(hub);
    var hubCap = new T.Mesh(new T.SphereGeometry(0.055, 14, 10), new T.MeshStandardMaterial({ color: 0xb08a4e, roughness: 0.4, metalness: 0.35 }));
    hubCap.position.y = 0.03;
    rotor.add(hubCap);

    /* body (a carved bamboo cicada) */
    var body = new T.Mesh(new T.SphereGeometry(1, 24, 16), lightBamboo);
    body.scale.set(0.34, 0.12, 0.16);
    body.position.set(-0.03, 0.02, 0);
    body.castShadow = true;
    rotor.add(body);
    var abdomen = new T.Mesh(new T.SphereGeometry(1, 20, 14), lightBamboo);
    abdomen.scale.set(0.23, 0.09, 0.125);
    abdomen.position.set(-0.29, 0.012, 0);
    abdomen.castShadow = true;
    rotor.add(abdomen);
    var tail = new T.Mesh(new T.ConeGeometry(0.095, 0.24, 12), darkWood);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-0.57, 0.005, 0);
    tail.castShadow = true;
    rotor.add(tail);

    /* segment rings on abdomen */
    for (var g = 0; g < 4; g++) {
      var sx = -0.13 - g * 0.1;
      var sr = 0.112 - g * 0.014;
      var seg = new T.Mesh(new T.TorusGeometry(sr, 0.0045, 4, 18), new T.MeshStandardMaterial({ color: 0xa98a58, roughness: 0.7 }));
      seg.rotation.y = Math.PI / 2;
      seg.position.set(sx, 0.012, 0);
      rotor.add(seg);
    }

    /* thorax + head */
    var thorax = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshStandardMaterial({ color: 0xbfa26a, roughness: 0.55 }));
    thorax.scale.set(0.155, 0.145, 0.16);
    thorax.position.set(0.18, 0.035, 0);
    thorax.castShadow = true;
    rotor.add(thorax);
    var head = new T.Mesh(new T.SphereGeometry(0.135, 20, 14), new T.MeshStandardMaterial({ color: 0x6f5c36, roughness: 0.4, metalness: 0.18 }));
    head.scale.set(1, 0.94, 0.92);
    head.position.set(0.38, 0.04, 0);
    head.castShadow = true;
    rotor.add(head);
    for (var e2 = 0; e2 < 2; e2++) {
      var eye = new T.Mesh(new T.SphereGeometry(0.052, 14, 12), eyeMat);
      eye.position.set(0.462, 0.07, e2 ? 0.095 : -0.095);
      eye.scale.set(1, 1, 0.8);
      rotor.add(eye);
    }
    var neck = new T.Mesh(new T.TorusGeometry(0.105, 0.009, 5, 20), new T.MeshStandardMaterial({ color: 0x8a6c3c, roughness: 0.6 }));
    neck.rotation.y = Math.PI / 2;
    neck.position.set(0.265, 0.035, 0);
    rotor.add(neck);

    /* antennae */
    for (var an = 0; an < 2; an++) {
      var ant = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0035, 0.075, 4), legMat);
      ant.position.set(0.475, 0.145, an ? 0.032 : -0.032);
      ant.rotation.z = an ? -0.55 : -0.7;
      ant.rotation.x = an ? 0.3 : -0.3;
      rotor.add(ant);
    }
    /* legs */
    for (var lg = 0; lg < 3; lg++) {
      for (var side = 0; side < 2; side++) {
        var zS = side ? 1 : -1;
        var hipX = 0.2 - lg * 0.13;
        var hip = new T.Mesh(new T.CylinderGeometry(0.0075, 0.006, 0.13, 5), legMat);
        hip.position.set(hipX, -0.035, zS * 0.105);
        hip.rotation.z = zS * -0.95;
        hip.rotation.x = 0.3;
        rotor.add(hip);
        var shin = new T.Mesh(new T.CylinderGeometry(0.0055, 0.0035, 0.14, 5), legMat);
        shin.position.set(hipX + 0.035, -0.135, zS * 0.155);
        shin.rotation.z = zS * -0.22;
        shin.rotation.x = -0.2;
        rotor.add(shin);
      }
    }

    /* wings */
    var wingTex = wingTexture(this.renderer, true);
    var wingTexCool = wingTexture(this.renderer, false);
    function makeWing(len, wid, texture, opacity, tone) {
      var geo = new T.PlaneGeometry(1, 1, 1, 1);
      geo.translate(0.5, 0, 0);
      var mat = new T.MeshStandardMaterial({
        map: texture, transparent: true, alphaTest: 0.02, depthWrite: false,
        side: T.DoubleSide, roughness: 0.28, metalness: 0.05,
        color: tone || 0xe2bd80, opacity: opacity, emissive: 0x5a3a12, emissiveIntensity: 0.22
      });
      var m = new T.Mesh(geo, mat);
      m.scale.set(len, wid, 1);
      return m;
    }
    this.wings = [];
    var wingSpecs = [
      { z: 1, len: 1.3, wid: 0.42, sweep: 0.18, y: 0.055, tex: wingTex, op: 0.92 },
      { z: -1, len: 1.3, wid: 0.42, sweep: 0.18, y: 0.055, tex: wingTex, op: 0.92 },
      { z: 1, len: 0.95, wid: 0.31, sweep: 0.34, y: 0.02, tex: wingTexCool, op: 0.8 },
      { z: -1, len: 0.95, wid: 0.31, sweep: 0.34, y: 0.02, tex: wingTexCool, op: 0.8 }
    ];
    for (var w = 0; w < wingSpecs.length; w++) {
      var spec = wingSpecs[w];
      var wing = makeWing(spec.len, spec.wid, spec.tex, spec.op);
      wing.position.set(w < 2 ? 0.02 : -0.09, spec.y, 0);
      wing.rotation.order = 'YXZ';
      wing.rotation.y = spec.z > 0 ? (-Math.PI / 2 - spec.sweep) : (Math.PI / 2 + spec.sweep);
      wing.rotation.x = w < 2 ? 0.12 : -0.02;
      wing.rotation.z = w < 2 ? 0.14 : 0.10;
      wing.castShadow = false;
      wing.userData.baseOpacity = spec.op;
      rotor.add(wing);
      this.wings.push(wing);
    }

    /* motion trail wings */
    this.trails = [];
    for (var tr = 0; tr < 2; tr++) {
      var tg = new T.Group();
      var tY = 2.47;
      tg.position.y = tY;
      for (var tw = 0; tw < wingSpecs.length; tw++) {
        var sp = wingSpecs[tw];
        var ghost = makeWing(sp.len, sp.wid, sp.tex, 0.12 - tr * 0.045);
        ghost.material.emissiveIntensity = 0.4;
        ghost.position.set(tw < 2 ? 0.02 : -0.09, sp.y, 0);
        ghost.rotation.order = 'YXZ';
        ghost.rotation.y = sp.z > 0 ? (-Math.PI / 2 - sp.sweep) : (Math.PI / 2 + sp.sweep);
        ghost.rotation.x = tw < 2 ? 0.12 : -0.02;
        ghost.rotation.z = tw < 2 ? 0.14 : 0.10;
        tg.add(ghost);
      }
      tg.visible = false;
      toy.add(tg);
      this.trails.push(tg);
    }

    /* spinning blur disc */
    var discTex = streakTexture(this.renderer);
    var disc = new T.Mesh(
      new T.CircleGeometry(1.32, 48),
      new T.MeshBasicMaterial({
        map: discTex, transparent: true, opacity: 0,
        blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
        color: 0xffd9a0
      })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 2.49;
    this.scene.add(disc);
    this.disc = disc;

    /* warm glow behind the rotor */
    var glow = new T.Sprite(new T.SpriteMaterial({
      map: glowTexture(this.renderer), color: 0xffc982,
      transparent: true, opacity: 0.08, blending: T.AdditiveBlending,
      depthWrite: false, depthTest: true, fog: false
    }));
    glow.position.set(0, 2.47, -0.35);
    glow.scale.set(2.2, 2.2, 1);
    this.scene.add(glow);
    this.glow = glow;

    /* camera-facing spin blur halo */
    var halo = new T.Sprite(new T.SpriteMaterial({
      map: streakTexture(this.renderer), color: 0xffd9a2,
      transparent: true, opacity: 0, blending: T.AdditiveBlending,
      depthWrite: false, depthTest: true, fog: false
    }));
    halo.position.set(0, 2.47, 0.02);
    halo.scale.set(2.2, 2.2, 1);
    this.scene.add(halo);
    this.spinHalo = halo;

    /* hovering dust around the toy */
    var moteGeo = new T.BufferGeometry();
    var moteN = this.lowPower ? 40 : 70;
    var mp = new Float32Array(moteN * 3);
    for (var mn = 0; mn < moteN; mn++) {
      var a2 = rnd() * Math.PI * 2, rad2 = 0.5 + rnd() * 1.8;
      mp[mn * 3] = Math.cos(a2) * rad2;
      mp[mn * 3 + 1] = 0.3 + rnd() * 2.5;
      mp[mn * 3 + 2] = Math.sin(a2) * rad2;
    }
    moteGeo.setAttribute('position', new T.BufferAttribute(mp, 3));
    var moteMat = new T.PointsMaterial({
      size: 0.035, map: pollenTexture(this.renderer), transparent: true,
      blending: T.AdditiveBlending, depthWrite: false, opacity: 0.7, color: 0xffdca8,
      sizeAttenuation: true
    });
    this.motes = new T.Points(moteGeo, moteMat);
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);
    this.moteBase = mp.slice();
    this.moteCount = moteN;
  };

  BambooCicadaScene.prototype.buildParticles = function () {
    var rnd = mulberry32(31415);
    var N = this.lowPower ? 120 : 240;
    var pos = new Float32Array(N * 3);
    var col = new Float32Array(N * 3);
    var basePos = [];
    var c = new T.Color();
    for (var i = 0; i < N; i++) {
      var r = 2.2 + Math.pow(rnd(), .65) * 9;
      var a = rnd() * Math.PI * 2;
      var x = Math.cos(a) * r;
      var z = Math.sin(a) * r - 2;
      var y = 0.25 + rnd() * 4.4;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      basePos.push({ x: x, y: y, z: z, sp: 0.05 + rnd() * 0.14, ph: rnd() * 6.3, amp: 0.1 + rnd() * 0.3 });
      c.setHSL(0.1 + rnd() * 0.05, 0.55, 0.62 + rnd() * 0.25);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    var mat = new T.PointsMaterial({
      size: this.lowPower ? 0.055 : 0.045,
      map: pollenTexture(this.renderer),
      transparent: true, opacity: 0.48, vertexColors: true,
      depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true
    });
    this.pollen = new T.Points(geo, mat);
    this.pollen.frustumCulled = false;
    this.scene.add(this.pollen);
    this.pollenData = basePos;

    /* spark burst pool */
    var M = 260;
    var bp = new Float32Array(M * 3);
    var bc = new Float32Array(M * 3);
    for (var j = 0; j < M; j++) { bp[j * 3 + 1] = -999; }
    var bgeo = new T.BufferGeometry();
    bgeo.setAttribute('position', new T.BufferAttribute(bp, 3));
    bgeo.setAttribute('color', new T.BufferAttribute(bc, 3));
    var bmat = new T.PointsMaterial({
      size: 0.062, map: pollenTexture(this.renderer), transparent: true,
      opacity: 0.95, vertexColors: true, depthWrite: false,
      blending: T.AdditiveBlending, sizeAttenuation: true
    });
    this.burst = new T.Points(bgeo, bmat);
    this.burst.frustumCulled = false;
    this.scene.add(this.burst);
    this.burstData = [];
    for (var k = 0; k < M; k++) this.burstData.push({ life: 0, vx: 0, vy: 0, vz: 0 });
    this.burstCount = M;

    /* shockwave rings */
    var ringMat = new T.MeshBasicMaterial({
      color: 0xffdda2, transparent: true, opacity: 0,
      blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false
    });
    for (var q = 0; q < 3; q++) {
      var ring = new T.Mesh(new T.RingGeometry(0.9, 1, 56), ringMat.clone());
      ring.visible = false;
      ring.renderOrder = 4;
      this.scene.add(ring);
      this.shockRings.push({ mesh: ring, life: 0, max: 1 });
    }
  };

  /* ---------------- framing ---------------- */
  BambooCicadaScene.prototype.updateFraming = function (instant) {
    var portrait = this.height > 0 && this.width / this.height < 0.92;
    var short = !portrait && this.height < 540;
    var f;
    var widePortrait = portrait && this.width >= 620;
    if (this.framing === 'play') {
      if (short) {
        f = { pos: [0, 2.6, 9.8], look: [0, 1.18, 0], fov: 34 };
      } else if (widePortrait) {
        f = { pos: [0, 3.0, 9.9], look: [0, 1.26, 0], fov: 34 };
      } else {
        f = portrait
          ? { pos: [0, 3.3, 14.2], look: [0, 1.24, 0], fov: 34 }
          : { pos: [0, 3.0, 7.4], look: [0, 1.28, 0], fov: 33 };
      }
    } else {
      if (short) {
        f = { pos: [0, 2.55, 9.2], look: [-1.9, 1.18, 0], fov: 33 };
      } else if (widePortrait) {
        f = { pos: [0, 2.3, 11.4], look: [0, 1.0, 0], fov: 34 };
      } else {
        f = portrait
          ? { pos: [0, 2.2, 15.5], look: [0, 0.5, 0], fov: 34 }
          : { pos: [0, 2.95, 7.5], look: [-1.42, 1.42, 0], fov: 33 };
      }
    }
    this._target = f;
    if (instant) {
      this.camPos.set(f.pos[0], f.pos[1], f.pos[2]);
      this.camLook.set(f.look[0], f.look[1], f.look[2]);
      this.camPosCur.copy(this.camPos);
      this.camLookCur.copy(this.camLook);
      this.fov = f.fov; this.fovCur = f.fov;
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
    this.portrait = portrait;
    this.short = short;
    if (this.renderer) {
      this.renderer.toneMappingExposure = portrait ? 0.94 : 0.98;
    }
  };

  BambooCicadaScene.prototype.setFraming = function (name) {
    if (this.framing === name) return;
    this.framing = name;
    this.updateFraming(false);
  };

  /* ---------------- events ---------------- */
  BambooCicadaScene.prototype.bindEvents = function () {
    var self = this;
    this._onResize = function () { self.resize(); };
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', function () { setTimeout(self._onResize, 120); });

    this._onPointer = function (ev) {
      if (ev.pointerType === 'touch') return;
      var w = window.innerWidth, h = window.innerHeight;
      self.pointer.x = (ev.clientX / w) * 2 - 1;
      self.pointer.y = (ev.clientY / h) * 2 - 1;
    };
    window.addEventListener('pointermove', this._onPointer, { passive: true });
    this.canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      self.contextLost = true;
    }, false);
  };

  BambooCicadaScene.prototype.resize = function () {
    if (!this.renderer) return;
    var w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    var h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.width = w; this.height = h;
    this.camera.aspect = w / h;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.updateFraming(this._anchored === false);
    this._anchored = true;
    if (this.camera) this.camera.updateProjectionMatrix();
  };

  BambooCicadaScene.prototype.setQuality = function (fps) {
    if (!this.renderer) return;
    /* gentle adaptive DPR: only downshift once, never below 1 */
    if (fps < 42 && this.dpr > 1.05) {
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.width, this.height, false);
    }
  };

  /* ---------------- effects ---------------- */
  BambooCicadaScene.prototype.tug = function () {
    this.threadKick = 1;
  };

  BambooCicadaScene.prototype.pulse = function (strength) {
    if (this.reduced) return;
    this.shake = Math.min(0.055, this.shake + 0.018 * strength);
    this.fovKick = Math.min(1.5, this.fovKick + 0.5 * strength);
  };

  BambooCicadaScene.prototype.burstAt = function (color, n) {
    var rnd = Math.random;
    var origin = { x: 0, y: 2.47, z: 0 };
    var used = 0;
    for (var i = 0; i < this.burstCount && used < n; i++) {
      var d = this.burstData[i];
      if (d.life > 0) continue;
      d.life = 0.7 + rnd() * 0.7;
      d.max = d.life;
      var a = rnd() * Math.PI * 2;
      var up = rnd() * 0.7 + 0.1;
      var sp = 0.8 + rnd() * 2.2;
      d.vx = Math.cos(a) * sp;
      d.vz = Math.sin(a) * sp;
      d.vy = up * sp * 0.8;
      var pos = this.burst.geometry.attributes.position.array;
      pos[i * 3] = origin.x + (rnd() - .5) * 0.12;
      pos[i * 3 + 1] = origin.y + (rnd() - .5) * 0.12;
      pos[i * 3 + 2] = origin.z + (rnd() - .5) * 0.12;
      var col = this.burst.geometry.attributes.color.array;
      col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b;
      used++;
    }
    this.burst.geometry.attributes.position.needsUpdate = true;
    this.burst.geometry.attributes.color.needsUpdate = true;
  };

  BambooCicadaScene.prototype.shock = function (size, color) {
    for (var i = 0; i < this.shockRings.length; i++) {
      var r = this.shockRings[i];
      if (r.life <= 0) {
        r.life = 1; r.max = 1; r.size = size || 1;
        r.mesh.position.set(0, 2.47, 0);
        r.mesh.material.color.set(color || 0xffdda2);
        r.mesh.visible = true;
        return;
      }
    }
  };

  /* ---------------- per-frame ---------------- */
  BambooCicadaScene.prototype.update = function (dt, params) {
    if (!this.renderer || this.failed) return;
    dt = Math.min(dt, 0.05);
    this.time += dt;

    var spin = params.spin || 0;
    var level = clamp(params.level || 0, 0, 1);
    this.spin = spin;
    this.level = level;

    /* rotor */
    this.rotorAngle += spin * Math.PI * 2 * dt;
    this.rotor.rotation.y = this.rotorAngle;
    var buzz = level * (this.spin > 0.4 ? 1 : 0);
    this.rotor.position.y = 2.47 + Math.sin(this.time * 31) * 0.0025 * buzz + Math.sin(this.time * 1.7) * 0.004;
    this.rotor.rotation.z = Math.sin(this.time * 43) * 0.004 * buzz;
    this.rotor.rotation.x = Math.cos(this.time * 37) * 0.003 * buzz;

    var trailAlpha = smoothstep((level - 0.22) / 0.6);
    for (var i = 0; i < this.trails.length; i++) {
      var tg = this.trails[i];
      var lag = (i + 1) * (0.18 + level * 0.45);
      tg.rotation.y = this.rotorAngle - lag;
      tg.visible = trailAlpha > 0.02;
      tg.children.forEach(function (ch, idx) {
        ch.material.opacity = (0.13 - i * 0.04) * trailAlpha;
      });
    }

    for (var wf = 0; wf < this.wings.length; wf++) {
      var wm = this.wings[wf].material;
      wm.opacity = this.wings[wf].userData.baseOpacity * (1 - level * 0.5);
    }
    this.disc.rotation.y = -this.rotorAngle * 0.9;
    this.disc.material.opacity = Math.pow(clamp((this.spin - 1.1) / 5.4, 0, 1), 1.1) * 0.18;
    this.glow.material.opacity = 0.05 + level * 0.12;
    if (this.spinHalo) {
      this.spinHalo.material.opacity = smoothstep((level - 0.16) / 0.55) * 0.12;
      this.spinHalo.material.rotation += dt * spin * 1.6;
      var hs = 2.0 + level * 1.0;
      this.spinHalo.scale.set(hs, hs, 1);
    }
    var gs = 2.0 + level * 1.1 + Math.sin(this.time * 2.2) * 0.06;
    this.glow.scale.set(gs, gs, 1);

    /* thread sway + tug reaction */
    this.threadKick *= Math.exp(-dt * 5.2);
    this.threadGroup.rotation.z = Math.sin(this.time * 1.4) * 0.04
      + level * Math.sin(this.time * 12) * 0.09
      + Math.sin(this.time * 26) * 0.28 * this.threadKick;
    this.threadGroup.rotation.x = Math.cos(this.time * 1.1) * 0.03
      + Math.cos(this.time * 22) * 0.14 * this.threadKick;

    /* motes */
    var mp = this.motes.geometry.attributes.position.array;
    for (var m = 0; m < this.moteCount; m++) {
      var bx = this.moteBase[m * 3], by = this.moteBase[m * 3 + 1], bz = this.moteBase[m * 3 + 2];
      var ph = m * 1.7;
      mp[m * 3] = bx + Math.sin(this.time * 0.45 + ph) * 0.22;
      mp[m * 3 + 1] = by + Math.sin(this.time * 0.8 + ph * 1.3) * 0.18;
      mp[m * 3 + 2] = bz + Math.cos(this.time * 0.38 + ph) * 0.22;
    }
    this.motes.geometry.attributes.position.needsUpdate = true;

    /* pollen */
    var pp = this.pollen.geometry.attributes.position.array;
    for (var p = 0; p < this.pollenData.length; p++) {
      var d = this.pollenData[p];
      var t = this.time * d.sp + d.ph;
      pp[p * 3] = d.x + Math.sin(t) * d.amp;
      pp[p * 3 + 1] = d.y + Math.sin(t * 0.7 + 1.2) * 0.35;
      pp[p * 3 + 2] = d.z + Math.cos(t * 0.8) * d.amp;
    }
    this.pollen.geometry.attributes.position.needsUpdate = true;

    /* bursts */
    var bpos = this.burst.geometry.attributes.position.array;
    var anyBurst = false;
    for (var b = 0; b < this.burstCount; b++) {
      var bd = this.burstData[b];
      if (bd.life > 0) {
        anyBurst = true;
        bd.life -= dt;
        bd.vy -= 1.5 * dt;
        bpos[b * 3] += bd.vx * dt;
        bpos[b * 3 + 1] += bd.vy * dt;
        bpos[b * 3 + 2] += bd.vz * dt;
        bd.vx *= (1 - 1.6 * dt); bd.vz *= (1 - 1.6 * dt);
        if (bd.life <= 0) bpos[b * 3 + 1] = -999;
      }
    }
    if (anyBurst) this.burst.geometry.attributes.position.needsUpdate = true;

    /* shock rings */
    for (var r = 0; r < this.shockRings.length; r++) {
      var sr = this.shockRings[r];
      if (sr.life > 0) {
        sr.life -= dt * 1.6;
        var k = 1 - sr.life;
        var sc = (0.3 + k * 1.8) * (sr.size || 1);
        sr.mesh.scale.set(sc, sc, sc);
        sr.mesh.material.opacity = Math.max(0, sr.life) * 0.55 * (sr.size || 1);
        sr.mesh.quaternion.copy(this.camera.quaternion);
        if (sr.life <= 0) sr.mesh.visible = false;
      }
    }

    /* camera */
    this.pointerSmooth.x += (this.pointer.x - this.pointerSmooth.x) * Math.min(1, dt * 2.4);
    this.pointerSmooth.y += (this.pointer.y - this.pointerSmooth.y) * Math.min(1, dt * 2.4);
    var f = this._target;
    var ease = 1 - Math.exp(-dt * 2.1);
    this.camPos.x = lerp(this.camPos.x, f.pos[0], ease);
    this.camPos.y = lerp(this.camPos.y, f.pos[1], ease);
    this.camPos.z = lerp(this.camPos.z, f.pos[2], ease);
    this.camLook.x = lerp(this.camLook.x, f.look[0], ease);
    this.camLook.y = lerp(this.camLook.y, f.look[1], ease);
    this.camLook.z = lerp(this.camLook.z, f.look[2], ease);
    this.fov = lerp(this.fov, f.fov, ease);

    var px = this.reduced ? 0 : this.pointerSmooth.x;
    var py = this.reduced ? 0 : this.pointerSmooth.y;
    var idx = Math.sin(this.time * 0.23) * (this.framing === 'idle' ? 0.06 : 0.02);
    this.shake *= Math.exp(-dt * 8.5);
    this.fovKick *= Math.exp(-dt * 5.2);
    var sh = this.shake;
    this.camera.position.set(
      this.camPos.x + px * 0.14 + idx + (Math.random() - .5) * sh,
      this.camPos.y - py * 0.07 + (Math.random() - .5) * sh * 0.7,
      this.camPos.z
    );
    this._v.set(
      this.camLook.x + px * 0.09 + idx * 0.6,
      this.camLook.y - py * 0.04,
      this.camLook.z
    );
    this.camera.lookAt(this._v);
    this.camera.fov = this.fov + this.fovKick;
    this.camera.updateProjectionMatrix();

    /* anchor (CSS px) for the HUD ring */
    this._v.set(0, 1.3, 0).project(this.camera);
    this.anchor.x = (this._v.x * 0.5 + 0.5) * this.width;
    this.anchor.y = (-this._v.y * 0.5 + 0.5) * this.height;
    this._v.set(0, 2.5, 0).project(this.camera);
    if (!this.rotorAnchor) this.rotorAnchor = { x: 0, y: 0 };
    this.rotorAnchor.x = (this._v.x * 0.5 + 0.5) * this.width;
    this.rotorAnchor.y = (-this._v.y * 0.5 + 0.5) * this.height;
    this._v.set(0, 2.82, 0).project(this.camera);
    if (!this.toyTop) this.toyTop = { x: 0, y: 0 };
    this.toyTop.x = (this._v.x * 0.5 + 0.5) * this.width;
    this.toyTop.y = (-this._v.y * 0.5 + 0.5) * this.height;

    this.renderer.render(this.scene, this.camera);
  };

  BambooCicadaScene.prototype.dispose = function () {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointer);
    this.renderer.dispose();
  };

  window.BambooCicadaScene = BambooCicadaScene;
})();
