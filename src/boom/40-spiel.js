
  /* ------------------------------------------------------------------ Gesicht in der Statusleiste */
  /* Hautfarben zur Auswahl (Kopf der Biene). Standard steht in FACE_SKIN */
  var SKINS = { braun: ['#3A2410', '#2A1C10', '#F7B500'], honig: ['#E9A23B', '#B87A20', '#5A2A08'], hell: ['#F2C9A0', '#D9A980', '#7A3A1A'] };
  var FACE_SKIN = 'braun';
  /* f: { look -1..1, hurt 0..4, pain, grin, rage, dead, ouch, smirk, skin } – Grundausdruck grimmig wie die Helden der 90er */
  function drawFace(g, cx, cy, s, f) {
    var sk = SKINS[f.skin || FACE_SKIN] || SKINS.braun, line = sk[2];
    g.save(); g.translate(cx, cy); g.scale(s, s);
    if (f.dead) g.rotate(0.25);
    /* Fühler */
    g.strokeStyle = '#111'; g.lineWidth = 2.2; g.lineCap = 'round';
    var bent = f.hurt >= 3;
    g.beginPath(); g.moveTo(-6, -14); g.quadraticCurveTo(-11, -24, -15, -25); g.moveTo(6, -14); g.quadraticCurveTo(bent ? 14 : 11, bent ? -18 : -24, bent ? 19 : 15, bent ? -17 : -25); g.stroke();
    g.fillStyle = '#111'; g.beginPath(); g.arc(-15, -25, 2.4, 0, TAU); g.arc(bent ? 19 : 15, bent ? -17 : -25, 2.4, 0, TAU); g.fill();
    /* Kopf */
    g.beginPath(); g.arc(0, 2, 17, 0, TAU);
    g.fillStyle = f.rage ? '#9A2A18' : f.dead ? sk[1] : sk[0]; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#111'; g.stroke();
    /* Bartstoppeln / Schatten unten (hart wie ein Kumpel) */
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.ellipse(0, 12, 11, 6, 0, 0, TAU); g.fill();
    /* Grubenhelm mit Lampe */
    g.save(); if (f.dead) g.rotate(-0.4);
    g.beginPath(); g.ellipse(0, -8, 19, 13, 0, PI, TAU); g.fillStyle = '#F2C200'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#C99A00'; g.fillRect(-21, -9, 42, 4); g.strokeRect(-21, -9, 42, 4);
    g.fillStyle = '#5E646C'; g.fillRect(-5, -20, 10, 7); g.fillStyle = f.dead ? '#555' : '#FFF6C0'; g.beginPath(); g.arc(0, -16.5, 3, 0, TAU); g.fill();
    if (f.hurt >= 2) { g.strokeStyle = '#7A5A00'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(9, -16); g.lineTo(12, -11); g.lineTo(10, -8); g.stroke(); }
    g.restore();
    var lx = clamp(f.look, -1, 1) * 2.4;
    if (f.dead) {
      g.strokeStyle = '#FFF'; g.lineWidth = 2;
      [[-6, 3], [6, 3]].forEach(function (e) { g.beginPath(); g.moveTo(e[0] - 3, e[1] - 3); g.lineTo(e[0] + 3, e[1] + 3); g.moveTo(e[0] + 3, e[1] - 3); g.lineTo(e[0] - 3, e[1] + 3); g.stroke(); });
      g.fillStyle = '#E86A8A'; g.beginPath(); g.ellipse(3, 13, 3, 4, 0.3, 0, TAU); g.fill();
      g.strokeStyle = line; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, 11); g.lineTo(6, 11); g.stroke();
    } else if (f.pain) {
      g.strokeStyle = '#FFF'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-9, 1); g.lineTo(-4, 3); g.lineTo(-9, 5); g.moveTo(9, 1); g.lineTo(4, 3); g.lineTo(9, 5); g.stroke();
      g.fillStyle = '#5A0A08'; g.beginPath(); g.ellipse(0, 12, f.ouch ? 4 : 5, f.ouch ? 4.5 : 2.5, 0, 0, TAU); g.fill();
      if (!f.ouch) { g.fillStyle = '#FFF'; g.fillRect(-4, 11, 8, 1.4); }
    } else {
      /* Augen: leicht zusammengekniffen, entschlossen */
      var half = f.hurt >= 4 ? 0.5 : f.rampage ? 0.7 : f.grin ? 1 : 0.82;
      [-6, 6].forEach(function (ex, i) {
        var sd = i ? -1 : 1;
        g.fillStyle = '#FFF'; g.beginPath(); g.ellipse(ex, 3.4, 4.2, 4.6 * half, 0, 0, TAU); g.fill();
        g.fillStyle = '#111'; g.beginPath(); g.arc(ex + lx, 3.8, 2, 0, TAU); g.fill();
        /* Augenbrauen: immer schräg nach innen (grimmig), beim fiesen Grinsen noch steiler */
        var hard = f.rage || f.rampage || f.grin;
        g.strokeStyle = '#111'; g.lineWidth = hard ? 2.4 : 2.1;
        g.beginPath(); g.moveTo(ex - 5 * sd, hard ? -3.2 : -2.4); g.lineTo(ex + 4 * sd, hard ? -0.4 : -1.2); g.stroke();
      });
      if (f.hurt >= 3) { g.fillStyle = 'rgba(120,60,140,0.8)'; g.beginPath(); g.ellipse(6, 3.4, 6, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#FFF'; g.beginPath(); g.ellipse(6, 3.4, 3.5, 2.2, 0, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(6 + lx, 3.6, 1.6, 0, TAU); g.fill(); }
      /* Mund */
      if (f.rampage) {
        /* Dauerfeuer: Comic-Kampfschrei (offener Mund, oben eine Zahnreihe) – wütend, aber kindgerecht */
        g.fillStyle = '#5A1A10'; g.beginPath(); g.ellipse(0, 12.5, 5.5, 4.2, 0, 0, TAU); g.fill();
        g.fillStyle = '#FFF'; g.fillRect(-4, 9.2, 8, 1.8);
        g.fillStyle = '#E86A8A'; g.beginPath(); g.ellipse(0, 15, 3, 1.4, 0, 0, TAU); g.fill();
      } else if (f.grin) {
        /* breites, fröhliches Lächeln mit Zähnen */
        g.save(); g.beginPath(); g.moveTo(-9.5, 8.5); g.quadraticCurveTo(0, 21, 9.5, 8.5); g.quadraticCurveTo(0, 11, -9.5, 8.5); g.closePath();
        g.fillStyle = '#5A1A10'; g.fill(); g.clip();
        g.fillStyle = '#FFF'; g.fillRect(-10, 8, 20, 4.6);
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; for (var t = -6; t <= 6; t += 3) { g.beginPath(); g.moveTo(t, 8.5); g.lineTo(t, 12.6); g.stroke(); }
        g.fillStyle = '#E86A8A'; g.beginPath(); g.ellipse(0, 17, 4, 2.4, 0, 0, TAU); g.fill();
        g.restore();
        g.strokeStyle = '#111'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-9.5, 8.5); g.quadraticCurveTo(0, 21, 9.5, 8.5); g.quadraticCurveTo(0, 11, -9.5, 8.5); g.stroke();
      } else if (f.rage || f.hurt >= 2) {
        /* zusammengebissene Zähne (weich gezeichnet) */
        g.fillStyle = '#FFF'; art.rrect(g, -6, 10, 12, 4, 2); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.2; g.stroke();
        g.beginPath(); g.moveTo(-6, 12); g.lineTo(6, 12); g.moveTo(-2, 10); g.lineTo(-2, 14); g.moveTo(2, 10); g.lineTo(2, 14); g.stroke();
      } else if (f.smirk) {
        g.strokeStyle = line; g.lineWidth = 1.9; g.beginPath(); g.moveTo(-5, 11.5); g.lineTo(2, 11.5); g.quadraticCurveTo(5, 11.2, 6.5, 9); g.stroke();
      } else {
        g.strokeStyle = line; g.lineWidth = 1.9; g.beginPath(); g.moveTo(-5.5, 12.2); g.quadraticCurveTo(0, 10.6, 5.5, 12.2); g.stroke();
      }
    }
    /* Pflaster und Kratzer */
    if (f.hurt >= 1 && !f.dead) { g.save(); g.translate(-11, -2); g.rotate(-0.6); g.fillStyle = '#F2D7B0'; g.fillRect(-5, -2, 10, 4); g.fillStyle = '#C9A880'; g.fillRect(-1, -2, 2, 4); g.restore(); }
    if (f.hurt >= 2 && !f.dead) { g.strokeStyle = '#B3261E'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(10, 9); g.lineTo(14, 13); g.stroke(); }
    g.restore();
  }

  /* ------------------------------------------------------------------ Waffen in der Hand (auf den kleinen Puffer gezeichnet = Pixel-Look) */
  function glove(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a || 0); g.fillStyle = '#8A5A2A'; g.beginPath(); g.ellipse(0, 0, r, r * 0.85, 0, 0, TAU); g.fill(); g.strokeStyle = '#3A2410'; g.lineWidth = Math.max(1, r * 0.12); g.stroke(); g.fillStyle = '#A8763E'; for (var i = 0; i < 3; i++) g.fillRect(-r * 0.6 + i * r * 0.42, -r * 0.7, r * 0.3, r * 0.5); g.restore(); }
  /* Roter Boxhandschuh mit weißer Manschette (solange der Berserker-Honig wirkt) */
  function boxGlove(g, x, y, r, a) {
    g.save(); g.translate(x, y); g.rotate(a || 0);
    var lw = Math.max(1, r * 0.08);
    g.fillStyle = '#F2F2F2'; g.beginPath(); g.moveTo(-r * 0.7, r * 0.55); g.lineTo(r * 0.7, r * 0.55); g.lineTo(r * 0.6, r * 1.2); g.lineTo(-r * 0.6, r * 1.2); g.closePath(); g.fill(); g.strokeStyle = '#1A1008'; g.lineWidth = lw; g.stroke();
    g.fillStyle = '#FDC506'; g.fillRect(-r * 0.62, r * 0.78, r * 1.24, r * 0.18);
    var gr = g.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.25); gr.addColorStop(0, '#FF9A8A'); gr.addColorStop(0.45, '#E5322D'); gr.addColorStop(1, '#7A120E');
    g.beginPath(); g.ellipse(0, 0, r, r * 0.9, 0, 0, TAU); g.fillStyle = gr; g.fill(); g.lineWidth = lw * 1.2; g.stroke();
    g.beginPath(); g.ellipse(-r * 0.78, r * 0.15, r * 0.32, r * 0.5, -0.35, 0, TAU); g.fillStyle = '#C42A24'; g.fill(); g.lineWidth = lw; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.28, r * 0.16, -0.5, 0, TAU); g.fill();
    g.save(); g.translate(r * 0.25, r * 0.05); g.scale(r / 90, r / 90); art.bee(g, 0.3); g.restore();
    g.restore();
  }
  function sleeve(g, x0, y0, x1, y1, w) {
    g.save(); g.lineCap = 'butt';
    var n = 6;
    for (var i = 0; i < n; i++) { var t0 = i / n, t1 = (i + 1) / n; g.strokeStyle = i % 2 ? '#141414' : '#FDC506'; g.lineWidth = w; g.beginPath(); g.moveTo(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0); g.lineTo(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1); g.stroke(); }
    g.restore();
  }
  function drawWeapon(g, W, H, wp, o) {
    var u = Math.min(W / 320, H / 170), bx = o.bobX * u, by = o.bobY * u + o.lower * 70 * u;
    g.save(); g.translate(bx, by);
    if (wp === 0) {
      var p = o.anim; /* 0..1 Schlag */
      var k = p > 0 ? Math.sin(Math.min(1, p / 0.6) * PI) : 0;
      var fx = W * 0.66 - k * W * 0.16, fy = H - 22 * u - k * 34 * u, fr = (17 + k * 7) * u;
      sleeve(g, W * 0.95, H + 10 * u, fx + 10 * u, fy + 12 * u, 20 * u);
      if (o.box) boxGlove(g, fx, fy, fr * 1.25, -0.25 - k * 0.2); else glove(g, fx, fy, fr, -0.3 - k * 0.2);
      if (o.rage && !o.box) { g.globalAlpha = 0.35; g.fillStyle = '#E5322D'; g.beginPath(); g.arc(fx, fy, fr * 1.2, 0, TAU); g.fill(); g.globalAlpha = 1; }
      /* zweite Faust links, ruhend */
      sleeve(g, W * 0.05, H + 10 * u, W * 0.22, H - 8 * u, 18 * u); if (o.box) boxGlove(g, W * 0.24, H - 12 * u, 18 * u, 0.35); else glove(g, W * 0.24, H - 10 * u, 14 * u, 0.4);
    } else if (wp === 1) {
      var r1 = o.anim > 0 ? Math.max(0, 1 - o.anim * 2.5) : 0, cx = W * 0.56, cy = H - 30 * u + r1 * 10 * u;
      if (o.flash) { g.fillStyle = 'rgba(255,230,120,0.95)'; g.beginPath(); g.arc(cx, cy - 34 * u, 13 * u, 0, TAU); g.fill(); g.fillStyle = '#FFF'; g.beginPath(); g.arc(cx, cy - 34 * u, 6 * u, 0, TAU); g.fill(); }
      sleeve(g, W * 0.78, H + 12 * u, cx + 8 * u, cy + 18 * u, 18 * u);
      g.fillStyle = '#C98A1A'; g.beginPath(); g.moveTo(cx - 9 * u, cy - 26 * u); g.lineTo(cx + 9 * u, cy - 26 * u); g.lineTo(cx + 13 * u, cy + 6 * u); g.lineTo(cx - 13 * u, cy + 6 * u); g.fill();
      g.strokeStyle = '#5A3008'; g.lineWidth = Math.max(1, 1.4 * u); g.stroke();
      g.fillStyle = '#E9A800'; g.fillRect(cx - 7 * u, cy - 24 * u, 3 * u, 26 * u);
      art.hex(g, cx + 2 * u, cy - 10 * u, 4 * u, '#FDC506', '#7A4A10', Math.max(1, u));
      g.fillStyle = '#1A1A1A'; g.fillRect(cx - 2 * u, cy - 30 * u, 4 * u, 5 * u);
      glove(g, cx + 2 * u, cy + 10 * u, 13 * u, 0.1);
    } else if (wp === 3) {
      /* Brummer: liegt waagerecht nach vorn, du siehst ihn von hinten oben. Sechs Läufe im Kreis (von hinten eine Wabe),
         drehen sich mit o.spinA. Sechsecke sind flach gestaucht (Draufsicht), Mündungen sieht man von hinten nicht. */
      var kb = o.flash ? 3 * u : 0, bx3 = W * 0.52, by3 = H - 14 * u + kb, fy3 = by3 - 50 * u, R1 = 34 * u, R2 = 15 * u, sa = o.spinA || 0, SQ = 0.42;
      var hexF = function (cx, cy, r, fill, line, lw) { g.save(); g.translate(cx, cy); g.scale(1, SQ); art.hex(g, 0, 0, r, fill, line, lw / SQ * 0.6); g.restore(); };
      sleeve(g, W * 0.02, H + 14 * u, bx3 - 44 * u, by3 - 16 * u, 18 * u);
      sleeve(g, W * 0.96, H + 16 * u, bx3 + 40 * u, by3 + 6 * u, 20 * u);
      var bars = [];
      for (var i3 = 0; i3 < 6; i3++) { var a3 = sa + i3 * PI / 3; bars.push({ a: a3, z: Math.sin(a3) }); }
      bars.sort(function (p1, p2) { return p1.z - p2.z; });
      /* vorderer Haltering (hinter den oberen Läufen) */
      hexF(bx3, fy3, R2, '#2A2D32', '#FDC506', Math.max(1, 2 * u));
      bars.forEach(function (bb) {
        var rx0 = bx3 + Math.cos(bb.a) * R1 * 0.62, ry0 = by3 - 6 * u + Math.sin(bb.a) * R1 * 0.62 * SQ, rx1 = bx3 + Math.cos(bb.a) * R2 * 0.62, ry1 = fy3 + Math.sin(bb.a) * R2 * 0.62 * SQ;
        var sh = 0.55 + 0.45 * (bb.z + 1) / 2;
        g.lineCap = 'round';
        g.strokeStyle = 'rgb(' + Math.round(40 * sh) + ',' + Math.round(44 * sh) + ',' + Math.round(50 * sh) + ')'; g.lineWidth = (4 + 5 * sh) * u; g.beginPath(); g.moveTo(rx0, ry0); g.lineTo(rx1, ry1); g.stroke();
        g.strokeStyle = 'rgba(170,180,190,' + (0.2 + 0.45 * sh) + ')'; g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(rx0 - 1.5 * u, ry0 - 1 * u); g.lineTo(rx1 - 0.8 * u, ry1 - 0.5 * u); g.stroke();
      });
      /* Klammer in der Mitte (flach, gelb) */
      hexF(bx3, (by3 + fy3) / 2 - 2 * u, (R1 + R2) * 0.36, null, '#FDC506', Math.max(1.5, 2.4 * u));
      if (o.flash) { g.fillStyle = 'rgba(255,225,110,0.95)'; g.beginPath(); for (var f3 = 0; f3 < 10; f3++) { var af = f3 / 10 * TAU + sa, rr3 = (f3 % 2 ? 7 : 17) * u; g.lineTo(bx3 + Math.cos(af) * rr3, fy3 - 6 * u + Math.sin(af) * rr3 * 0.6); } g.closePath(); g.fill(); g.fillStyle = '#FFF'; g.beginPath(); g.arc(bx3, fy3 - 6 * u, 4 * u, 0, TAU); g.fill(); }
      /* Gehäuse hinten (gelb, mit Wabe von hinten und Tragegriff), unten aus dem Bild */
      hexF(bx3, by3, R1, '#C98A1A', '#3A2008', Math.max(1, 1.6 * u));
      hexF(bx3, by3 - 2 * u, R1 * 0.62, '#E9A800', '#5A3008', Math.max(1, u));
      g.fillStyle = '#2A2D32'; for (var j3 = 0; j3 < 6; j3++) { var aj = sa + j3 * PI / 3; g.beginPath(); g.ellipse(bx3 + Math.cos(aj) * R1 * 0.4, by3 - 2 * u + Math.sin(aj) * R1 * 0.4 * SQ, 3 * u, 1.6 * u, 0, 0, TAU); g.fill(); }
      g.strokeStyle = '#141414'; g.lineWidth = 4 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx3 - 16 * u, by3 - 8 * u); g.lineTo(bx3 - 10 * u, by3 - 22 * u); g.lineTo(bx3 + 10 * u, by3 - 22 * u); g.lineTo(bx3 + 16 * u, by3 - 8 * u); g.stroke();
      /* Griffe: links vorn an der Seite, rechts hinten */
      glove(g, bx3 - 44 * u, by3 - 16 * u, 14 * u, 0.5);
      glove(g, bx3 + 40 * u, by3 + 6 * u, 15 * u, -0.3);
    } else if (wp === 4) {
      /* Abbauhammer (Presslufthammer): gelber Körper, Spitzeisen nach vorn, Schlauch nach hinten. o.vib = rattert */
      var vx = o.vib ? (Math.random() - 0.5) * 4 * u : 0, vy = o.vib ? (Math.random() - 0.5) * 5 * u : 0;
      g.save(); g.translate(vx, vy);
      var hx0 = W * 0.6, hy0 = H - 12 * u, hx1 = W * 0.535, hy1 = H - 84 * u, tipX = W * 0.51, tipY = H - (o.vib ? 118 + Math.random() * 7 : 122) * u, bw0 = 25, bw1 = 15;
      /* Schlauch */
      g.strokeStyle = '#111'; g.lineWidth = 7 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx0 + 14 * u, hy0 + 8 * u); g.quadraticCurveTo(W * 0.85, H + 4 * u, W * 1.02, H - 40 * u); g.stroke();
      g.strokeStyle = '#3A3F46'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(hx0 + 14 * u, hy0 + 6 * u); g.quadraticCurveTo(W * 0.85, H + 2 * u, W * 1.02, H - 42 * u); g.stroke();
      /* Spitzeisen */
      g.fillStyle = '#9AA3AD'; g.beginPath(); g.moveTo(hx1 - 4 * u, hy1); g.lineTo(hx1 + 4 * u, hy1); g.lineTo(tipX + 1 * u, tipY); g.lineTo(tipX - 1 * u, tipY); g.closePath(); g.fill();
      g.fillStyle = '#C9CED6'; g.beginPath(); g.moveTo(hx1 - 3 * u, hy1); g.lineTo(hx1 - 1 * u, hy1); g.lineTo(tipX, tipY); g.closePath(); g.fill();
      /* Körper mit schwarzen Bändern */
      g.fillStyle = '#E9A800'; g.beginPath(); g.moveTo(hx0 - bw0 * u, hy0); g.lineTo(hx0 + bw0 * u, hy0); g.lineTo(hx1 + bw1 * u, hy1); g.lineTo(hx1 - bw1 * u, hy1); g.closePath(); g.fill();
      g.strokeStyle = '#3A2008'; g.lineWidth = Math.max(1, 1.4 * u); g.stroke();
      g.fillStyle = '#FDC506'; g.beginPath(); g.moveTo(hx0 - 19 * u, hy0); g.lineTo(hx0 - 9 * u, hy0); g.lineTo(hx1 - 6 * u, hy1); g.lineTo(hx1 - 12 * u, hy1); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(hx0 + 12 * u, hy0); g.lineTo(hx0 + bw0 * u, hy0); g.lineTo(hx1 + bw1 * u, hy1); g.lineTo(hx1 + 7 * u, hy1); g.closePath(); g.fill();
      [0.3, 0.62].forEach(function (k4) { var bx4 = hx0 + (hx1 - hx0) * k4, by4 = hy0 + (hy1 - hy0) * k4, w4 = bw0 - (bw0 - bw1) * k4; g.fillStyle = '#141414'; g.fillRect(bx4 - w4 * u, by4 - 4 * u, w4 * 2 * u, 7 * u); });
      g.fillStyle = '#2A2D32'; g.fillRect(hx1 - 10 * u, hy1 - 4 * u, 20 * u, 7 * u);
      g.fillStyle = '#9AA3AD'; g.beginPath(); g.moveTo(hx1 - 5 * u, hy1 - 4 * u); g.lineTo(hx1 + 5 * u, hy1 - 4 * u); g.lineTo(tipX + 1.5 * u, tipY); g.lineTo(tipX - 1.5 * u, tipY); g.closePath(); g.fill();
      if (o.vib) { g.fillStyle = 'rgba(255,230,150,0.8)'; for (var s4 = 0; s4 < 4; s4++) g.fillRect(tipX + (Math.random() - 0.5) * 14 * u, tipY + (Math.random() - 0.5) * 8 * u, 2 * u, 2 * u); }
      g.restore();
      /* Hände am T-Griff */
      sleeve(g, W * 0.98, H + 14 * u, hx0 + 36 * u + vx, hy0 + vy, 20 * u);
      sleeve(g, W * 0.12, H + 16 * u, hx0 - 36 * u + vx, hy0 + vy, 18 * u);
      g.fillStyle = '#2A2D32'; g.fillRect(hx0 - 40 * u + vx, hy0 - 4 * u + vy, 80 * u, 9 * u);
      glove(g, hx0 + 36 * u + vx, hy0 + vy, 14 * u, -0.2);
      glove(g, hx0 - 36 * u + vx, hy0 + vy, 14 * u, 0.3);
    } else if (wp === 5) {
      /* Wabenwerfer: sechseckiges Rohr auf der Schulter (rechts unten → Bildmitte), gelb-schwarze Warnstreifen, vorn steckt die Riesenwabe */
      var rk = o.anim > 0 ? Math.max(0, 1 - o.anim * 1.6) : 0, ox5 = rk * 10 * u, oy5 = rk * 16 * u;
      var nx = W * 0.7 + ox5, ny = H + 12 * u + oy5, fx5 = W * 0.59 + ox5 * 0.5, fy5 = H - 60 * u + oy5 * 0.6, RN = 30 * u, RF = 13 * u;
      var lhx = nx + (fx5 - nx) * 0.5 - 8 * u, lhy = ny + (fy5 - ny) * 0.5 + RN * 0.55;
      sleeve(g, W * 0.18, H + 16 * u, lhx, lhy, 17 * u);
      /* Rohr: Mantel aus sechs Flächen (nur die sichtbaren drei), von hinten nach vorn */
      var pN = [], pF = [];
      for (var k5 = 0; k5 < 6; k5++) { var a5 = k5 * PI / 3 + PI / 6; pN.push([nx + Math.cos(a5) * RN, ny + Math.sin(a5) * RN * 0.8]); pF.push([fx5 + Math.cos(a5) * RF, fy5 + Math.sin(a5) * RF * 0.8]); }
      var faceCol = ['#B88A00', '#E9A800', '#FDC506', '#D99A00', '#9A7000', '#7A5800'];
      [3, 4, 2, 5, 1, 0].forEach(function (fi) {
        var a0 = pN[fi], a1 = pN[(fi + 1) % 6], b1 = pF[(fi + 1) % 6], b0 = pF[fi];
        g.fillStyle = faceCol[fi]; g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.lineTo(b0[0], b0[1]); g.closePath(); g.fill();
        g.strokeStyle = '#3A2008'; g.lineWidth = Math.max(1, 1.2 * u); g.stroke();
        /* zwei schwarze Warnstreifen-Bänder */
        [0.3, 0.62].forEach(function (k6) {
          var q0 = [a0[0] + (b0[0] - a0[0]) * k6, a0[1] + (b0[1] - a0[1]) * k6], q1 = [a1[0] + (b1[0] - a1[0]) * k6, a1[1] + (b1[1] - a1[1]) * k6], k7 = k6 + 0.09;
          var q2 = [a1[0] + (b1[0] - a1[0]) * k7, a1[1] + (b1[1] - a1[1]) * k7], q3 = [a0[0] + (b0[0] - a0[0]) * k7, a0[1] + (b0[1] - a0[1]) * k7];
          g.fillStyle = 'rgba(20,20,20,0.92)'; g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.lineTo(q3[0], q3[1]); g.closePath(); g.fill();
        });
      });
      /* vordere Öffnung mit Riesenwabe (Spitze = Stachel) */
      g.fillStyle = '#1A1208'; g.beginPath(); pF.forEach(function (pp, i5) { if (i5) g.lineTo(pp[0], pp[1]); else g.moveTo(pp[0], pp[1]); }); g.closePath(); g.fill();
      if (!o.flash && rk < 0.4) {
        art.hex(g, fx5, fy5, RF * 0.72, '#FDC506', '#7A4A10', Math.max(1, u));
        art.hex(g, fx5 - RF * 0.22, fy5 - RF * 0.12, RF * 0.26, '#FFE27A', '#B07A10', Math.max(1, 0.7 * u));
        art.hex(g, fx5 + RF * 0.24, fy5 + RF * 0.08, RF * 0.26, '#FFE27A', '#B07A10', Math.max(1, 0.7 * u));
      }
      if (o.flash) {
        /* Rückstrahl hinten rechts und Mündungsfeuer vorn */
        g.fillStyle = 'rgba(255,200,90,0.75)'; g.beginPath(); g.ellipse(W * 0.9, H, 34 * u, 20 * u, -0.6, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,230,120,0.95)'; g.beginPath(); for (var f5 = 0; f5 < 12; f5++) { var af5 = f5 / 12 * TAU, rr5 = (f5 % 2 ? 10 : 24) * u; g.lineTo(fx5 + Math.cos(af5) * rr5, fy5 - 4 * u + Math.sin(af5) * rr5 * 0.7); } g.closePath(); g.fill();
        g.fillStyle = '#FFF'; g.beginPath(); g.arc(fx5, fy5 - 4 * u, 7 * u, 0, TAU); g.fill();
      }
      /* Griff und Hände: links vorn am Rohr, rechts am Abzug unten */
      glove(g, lhx, lhy, 12 * u, 0.5);
      g.fillStyle = '#2A2D32'; g.fillRect(nx - 6 * u, ny - 16 * u, 8 * u, 16 * u);
      sleeve(g, W * 0.98, H + 16 * u, nx - 2 * u, ny - 2 * u, 18 * u);
      glove(g, nx - 2 * u, ny - 4 * u, 12 * u, -0.2);
    } else {
      var r2 = o.anim > 0 ? Math.max(0, 1 - o.anim * 3) : 0, rl = o.reload, cy2 = H - 18 * u + r2 * 14 * u + rl * 30 * u, cx2 = W * 0.5;
      g.save(); g.translate(cx2, cy2); g.rotate(rl * 0.35);
      if (o.flash) { g.fillStyle = 'rgba(255,220,110,0.95)'; g.beginPath(); g.ellipse(0, -66 * u, 30 * u, 20 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#FFF6C0'; g.beginPath(); g.ellipse(0, -64 * u, 14 * u, 10 * u, 0, 0, TAU); g.fill(); }
      /* zwei Läufe in Perspektive */
      g.fillStyle = '#2E3238'; g.beginPath(); g.moveTo(-15 * u, 8 * u); g.lineTo(15 * u, 8 * u); g.lineTo(7 * u, -58 * u); g.lineTo(-7 * u, -58 * u); g.fill();
      g.fillStyle = '#4A5058'; g.beginPath(); g.moveTo(-13 * u, 8 * u); g.lineTo(-1 * u, 8 * u); g.lineTo(-1 * u, -58 * u); g.lineTo(-6 * u, -58 * u); g.fill();
      g.fillStyle = '#0A0A0A'; g.beginPath(); g.arc(-3.5 * u, -58 * u, 3 * u, 0, TAU); g.arc(3.5 * u, -58 * u, 3 * u, 0, TAU); g.fill();
      g.fillStyle = '#FDC506'; g.fillRect(-1 * u, -40 * u, 2 * u, 34 * u);
      /* Vorderschaft aus Holz */
      g.fillStyle = '#7A5030'; g.beginPath(); g.moveTo(-20 * u, -6 * u); g.lineTo(20 * u, -6 * u); g.lineTo(16 * u, -28 * u); g.lineTo(-16 * u, -28 * u); g.fill();
      g.fillStyle = '#5A3818'; for (var i2 = 0; i2 < 4; i2++) g.fillRect(-14 * u, (-24 + i2 * 5) * u, 28 * u, Math.max(1, u));
      sleeve(g, -W * 0.46, 64 * u, -26 * u, -12 * u, 18 * u);
      glove(g, -22 * u, -16 * u, 13 * u, 0.5);
      g.restore();
      sleeve(g, W * 0.88, H + 14 * u, cx2 + 18 * u, cy2 + 8 * u, 20 * u);
      glove(g, cx2 + 16 * u, cy2 + 6 * u, 14 * u, -0.2);
    }
    g.restore();
  }

  /* ------------------------------------------------------------------ Sprüche */
  var QUIPS_HURT = ['Aua!', 'Das gibt ’nen Stich.', 'Nicht ins Gesicht!'];
  var QUIPS_DEAD = ['SCHICHT IM SCHACHT!', 'Kumpel, das war nix.', 'DU BIST TOT! (peinlich)'];
  var QUIPS_SQUASH = ['PLATT WIE ’NE FLUNDER!', 'ZERQUETSCHT! (Kröte 1, Kumpel 0)'];
