
  /* ------------------------------------------------------------------ Sprites (flache Bilder, die sich immer zu dir drehen) */
  function spr(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d');
    draw(g, w, h);
    return { w: w, h: h, px: new Uint32Array(g.getImageData(0, 0, w, h).data.buffer) };
  }
  function ell(g, x, y, rx, ry, fill, stroke, lw) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.lineWidth = lw || 1.5; g.strokeStyle = stroke; g.stroke(); }
  }

  /* Wespe von vorn. o: wing 0..1, atk (Angriff), type */
  function drawWasp(g, type, o) {
    var horn = type === 'hornisse' || type === 'aufseher';
    var body = type === 'feuer' ? '#FF7A1A' : horn ? '#E8962A' : '#FDC506', dark = '#141414', headC = horn ? '#A8401C' : body;
    var sc = o.big ? 1.12 : 1, ax = type === 'aufseher' ? 15 : 11, ay = type === 'aufseher' ? 13 : 12;
    g.save(); g.translate(32, 34); g.scale(sc, sc); g.translate(-32, -34);
    if (type === 'feuer') { /* Flammen-Aura */
      for (var i = 0; i < 9; i++) { var a = i / 9 * TAU + o.wing; ell(g, 32 + Math.cos(a) * 18, 34 + Math.sin(a) * 18, 7, 9, 'rgba(255,' + (90 + i * 12) + ',20,0.45)'); }
    }
    /* Flügel */
    var wf = 0.35 + 0.65 * o.wing;
    g.save(); g.globalAlpha = 0.75;
    [[-1, 13], [1, 51]].forEach(function (s) {
      g.save(); g.translate(s[1], 20); g.rotate(s[0] * -0.5); g.scale(1, wf);
      ell(g, 0, 0, 11, 15, 'rgba(210,235,255,0.7)', '#2A2A2A', 1.2); g.restore();
    });
    g.restore();
    /* Hinterleib mit Streifen und Stachel */
    ell(g, 32, 49, ax, ay, body, dark, 2);
    g.save(); g.beginPath(); g.ellipse(32, 49, ax, ay, 0, 0, TAU); g.clip();
    g.fillStyle = horn ? '#5A1E0C' : dark; g.fillRect(14, 44, 36, 3); g.fillRect(14, 51, 36, 3); g.restore();
    g.fillStyle = dark; g.beginPath(); g.moveTo(29, 59); g.lineTo(35, 59); g.lineTo(32, 64); g.fill();
    /* Brust und Beinchen */
    ell(g, 32, 35, 9, 7, horn ? '#6A2410' : '#2A2018', dark, 1.5);
    g.strokeStyle = dark; g.lineWidth = 1.5;
    [[-1], [1]].forEach(function (s) { for (var k = 0; k < 2; k++) { g.beginPath(); g.moveTo(32 + s[0] * 7, 37 + k * 3); g.lineTo(32 + s[0] * 14, 42 + k * 4); g.stroke(); } });
    /* Kopf */
    ell(g, 32, 21, 12, 11, headC, dark, 2);
    if (horn) { g.fillStyle = '#F2B23A'; g.beginPath(); g.ellipse(32, 25, 8, 4, 0, 0, PI); g.fill(); }
    /* Fühler */
    g.strokeStyle = dark; g.lineWidth = 1.6; g.beginPath(); g.moveTo(27, 12); g.quadraticCurveTo(22, 4, 17, 3); g.moveTo(37, 12); g.quadraticCurveTo(42, 4, 47, 3); g.stroke();
    /* Böse Augen */
    var eye = type === 'feuer' ? '#FFE680' : '#E5322D';
    ell(g, 26, 20, 5, 6, dark); ell(g, 38, 20, 5, 6, dark);
    ell(g, 27, 21, 2, 2.4, eye); ell(g, 37, 21, 2, 2.4, eye);
    g.strokeStyle = dark; g.lineWidth = 2.4; g.beginPath(); g.moveTo(20, 13); g.lineTo(30, 17); g.moveTo(44, 13); g.lineTo(34, 17); g.stroke();
    /* Mundwerkzeuge */
    if (o.atk || type === 'kami') { ell(g, 32, 29, 4.5, 3.5, '#5A0A08', dark, 1.2); g.fillStyle = '#FFF'; g.fillRect(29, 26, 2, 2); g.fillRect(33, 26, 2, 2); }
    else { g.strokeStyle = dark; g.lineWidth = 1.8; g.beginPath(); g.moveTo(28, 28); g.lineTo(31, 31); g.moveTo(36, 28); g.lineTo(33, 31); g.stroke(); }
    /* Ausrüstung */
    if (type === 'wach') {
      g.fillStyle = '#26406B'; g.beginPath(); g.ellipse(32, 11, 12, 5, 0, PI, TAU); g.fill(); g.fillRect(20, 10, 24, 3); g.fillStyle = '#1A2A48'; g.fillRect(30, 11, 14, 2);
      g.fillStyle = '#FDC506'; g.fillRect(30, 7, 4, 3);
      /* Stachler zeigt auf dich */
      g.fillStyle = '#C98A1A'; g.fillRect(40, 38, 10, 8); g.fillStyle = '#7A4A10'; g.fillRect(42, 44, 4, 6);
      ell(g, 45, 41, 3, 3, '#111');
    } else if (type === 'flinte') {
      g.fillStyle = '#B3261E'; g.fillRect(20, 13, 24, 3); g.fillRect(43, 13, 5, 2); g.fillRect(45, 15, 3, 5);
      g.fillStyle = '#6B4A26'; g.fillRect(36, 40, 18, 7); g.fillStyle = '#3A3F46'; g.fillRect(36, 37, 18, 5);
      ell(g, 41, 39, 3, 3, '#0A0A0A', '#5E656E', 1); ell(g, 49, 39, 3, 3, '#0A0A0A', '#5E656E', 1);
    } else if (type === 'kami') {
      g.fillStyle = '#5E656E'; g.beginPath(); g.ellipse(32, 12, 12, 6, 0, PI, TAU); g.fill();
      ell(g, 32, 6, 3.2, 3.2, o.blink ? '#FF3B2F' : '#5A1410', o.blink ? '#FFD0C8' : '#111', 1);
      for (var d = 0; d < 3; d++) { g.fillStyle = '#C0281E'; g.fillRect(24 + d * 6, 31, 5, 10); g.fillStyle = '#F2D7A0'; g.fillRect(24 + d * 6, 31, 5, 2); }
      g.strokeStyle = '#E9E2D0'; g.lineWidth = 1; g.beginPath(); g.moveTo(26, 31); g.quadraticCurveTo(30, 26, 36, 29); g.stroke();
    } else if (type === 'aufseher') {
      /* weißer Aufseher-Helm mit gelbem Streifen */
      g.fillStyle = '#F2F2F2'; g.beginPath(); g.ellipse(32, 12, 14, 7, 0, PI, TAU); g.fill(); g.fillRect(16, 11, 32, 3);
      g.fillStyle = '#FDC506'; g.fillRect(30, 5, 4, 7); g.strokeStyle = '#555'; g.lineWidth = 1; g.strokeRect(16, 11, 32, 3);
      /* Brummer von vorn: sechs Läufe als Wabe, dreht sich (o.gunA) */
      var gx = 32, gy = 47, ga = o.gunA || 0;
      g.strokeStyle = dark; g.lineWidth = 3; g.beginPath(); g.moveTo(22, 38); g.lineTo(gx - 9, gy - 2); g.moveTo(42, 38); g.lineTo(gx + 9, gy - 2); g.stroke();
      if (o.glow) ell(g, gx, gy, 14, 14, 'rgba(255,120,30,' + (0.25 + 0.35 * o.glow) + ')');
      art.hex(g, gx, gy, 11, '#3A3F46', '#111', 1.5);
      art.hex(g, gx, gy, 7, '#5E656E', null);
      for (var b = 0; b < 6; b++) { var ab = ga + b * PI / 3; ell(g, gx + Math.cos(ab) * 5.6, gy + Math.sin(ab) * 5.6, 2, 2, o.glow ? '#FF8A3A' : '#0A0A0A'); }
      ell(g, gx, gy, 1.6, 1.6, '#FDC506');
    }
    /* Mündungsfeuer */
    if (o.atk && (type === 'wach' || type === 'flinte')) {
      var mx = type === 'wach' ? 45 : 45, my = type === 'wach' ? 41 : 39, rr2 = type === 'flinte' ? 11 : 8;
      ell(g, mx, my, rr2, rr2, 'rgba(255,230,120,0.95)'); ell(g, mx, my, rr2 * 0.5, rr2 * 0.5, '#FFFFFF');
    }
    if (o.atk && type === 'aufseher') { ell(g, 32, 47, 15, 13, 'rgba(255,220,100,0.9)'); ell(g, 32, 47, 7, 6, '#FFFFFF'); }
    if (o.atk && type === 'feuer') { ell(g, 32, 30, 8, 8, 'rgba(255,200,60,0.9)'); ell(g, 32, 30, 4, 4, '#FFF6C0'); }
    g.restore();
  }
  /* Zerplatzen in Wachssplitter und Honig (Wassertiere: Wasserspritzer, Spinne: lila Wölkchen) */
  var SPLAT = { feuer: ['#FF7A1A', 'rgba(240,170,20,0.9)'], hornisse: ['#E8962A', 'rgba(240,170,20,0.9)'], aufseher: ['#E8962A', 'rgba(240,170,20,0.9)'],
    spinne: ['#6A3A7A', 'rgba(170,120,200,0.85)'], frosch: ['#4E9A34', 'rgba(150,220,235,0.85)'], gelbrand: ['#E9C21E', 'rgba(150,220,235,0.85)'] };
  function drawSplat(g, k, type) {
    var sc = SPLAT[type] || ['#FDC506', 'rgba(240,170,20,0.9)'], body = sc[0], rg = art.rng(7 + k);
    if (k < 2) {
      var s = k === 0 ? 1 : 1.6;
      ell(g, 32, 40, 14 * s, 11 * s, sc[1]);
      for (var i = 0; i < 14; i++) { var a = rg() * TAU, d = (6 + rg() * 16) * s; g.fillStyle = i % 3 ? body : '#141414'; g.fillRect(32 + Math.cos(a) * d, 40 + Math.sin(a) * d * 0.8, 3 + rg() * 3, 2 + rg() * 3); }
      ell(g, 32, 40, 6 * s, 5 * s, '#FFF2B0');
    } else {
      ell(g, 32, 58, 18, 5, sc[1] === 'rgba(240,170,20,0.9)' ? 'rgba(220,150,20,0.95)' : sc[1], 'rgba(0,0,0,0.4)', 1);
      g.fillStyle = '#141414'; g.fillRect(24, 56, 4, 2); g.fillRect(37, 57, 5, 2);
      g.fillStyle = 'rgba(210,235,255,0.8)'; g.beginPath(); g.ellipse(40, 55, 5, 2, 0.3, 0, TAU); g.fill();
      g.fillStyle = body; g.fillRect(29, 55, 4, 3);
    }
  }
  function drawMite(g, o) {
    var leg = o.wing > 0.5 ? 2 : -2;
    g.strokeStyle = '#2A0E08'; g.lineWidth = 2;
    for (var i = 0; i < 4; i++) { var y = 50 + i * 3; g.beginPath(); g.moveTo(22, y); g.lineTo(10, y + 4 + (i % 2 ? leg : -leg)); g.moveTo(42, y); g.lineTo(54, y + 4 + (i % 2 ? -leg : leg)); g.stroke(); }
    ell(g, 32, 52, o.atk ? 15 : 14, o.atk ? 11 : 9, '#8A2E18', '#2A0E08', 2);
    ell(g, 28, 48, 6, 3, 'rgba(255,170,130,0.45)');
    ell(g, 32, 60, 6, 3, '#5A1A0C', '#2A0E08', 1);
    ell(g, 29, 60, 1.4, 1.4, '#FF5A3A'); ell(g, 35, 60, 1.4, 1.4, '#FF5A3A');
  }

  /* Spinne: rund und pelzig, große Kulleraugen (frech statt gruselig). o.wing = Beine wackeln, o.atk = Maul auf */
  function drawSpider(g, o) {
    var lg = o.wing > 0.5 ? 2 : -2;
    g.strokeStyle = '#24142C'; g.lineWidth = 3; g.lineCap = 'round';
    for (var i = 0; i < 4; i++) {
      var y = 40 + i * 4, w = 10 + i * 2;
      [-1, 1].forEach(function (sd) {
        g.beginPath(); g.moveTo(32 + sd * 10, y); g.quadraticCurveTo(32 + sd * (16 + w * 0.5), y - 10 + (i % 2 ? lg : -lg), 32 + sd * (20 + w), y + 10 + i * 2); g.stroke();
      });
    }
    ell(g, 32, 36, 17, 14, '#6A3A7A', '#24142C', 2);
    g.fillStyle = '#8E5AA0'; for (var k = 0; k < 5; k++) { g.beginPath(); g.arc(24 + k * 4, 28 + (k % 2) * 3, 2.2, 0, TAU); g.fill(); }
    ell(g, 32, 49, 13, 10, '#4A2A58', '#24142C', 2);
    /* Augen: zwei große, zwei kleine */
    ell(g, 26.5, 47, 5, 5.5, '#FFF', '#24142C', 1.2); ell(g, 37.5, 47, 5, 5.5, '#FFF', '#24142C', 1.2);
    ell(g, 27.5, 48, 2.2, 2.6, '#C0281E'); ell(g, 36.5, 48, 2.2, 2.6, '#C0281E'); ell(g, 27, 47, 0.9, 0.9, '#FFF'); ell(g, 36, 47, 0.9, 0.9, '#FFF');
    ell(g, 29, 41.5, 1.6, 1.6, '#FFF', '#24142C', 0.8); ell(g, 35, 41.5, 1.6, 1.6, '#FFF', '#24142C', 0.8);
    g.strokeStyle = '#24142C'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(22, 41); g.lineTo(29, 43.5); g.moveTo(42, 41); g.lineTo(35, 43.5); g.stroke();
    if (o.atk) { ell(g, 32, 55, 4, 3, '#2A0A10'); g.fillStyle = '#FFF'; g.beginPath(); g.moveTo(29, 53); g.lineTo(31, 53); g.lineTo(30, 56); g.fill(); g.beginPath(); g.moveTo(33, 53); g.lineTo(35, 53); g.lineTo(34, 56); g.fill(); }
    else { g.strokeStyle = '#24142C'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(28.5, 54); g.quadraticCurveTo(32, 56, 35.5, 54); g.stroke(); g.fillStyle = '#FFF'; g.fillRect(29.5, 54, 1.4, 2); g.fillRect(33.2, 54, 1.4, 2); }
  }
  /* Frosch: sitzt (wing 1) oder springt (wing 0), o.atk = Maul auf, Zunge kommt */
  function drawFrog(g, o) {
    var jump = o.wing < 0.5 && !o.atk, by = jump ? 44 : 50;
    var C = ['#4E9A34', '#2A5A1A', '#D9E08A'];
    g.strokeStyle = C[1]; g.lineWidth = 1.6;
    if (jump) { [-1, 1].forEach(function (sd) { g.fillStyle = C[0]; g.beginPath(); g.moveTo(32 + sd * 10, by + 6); g.lineTo(32 + sd * 16, 62); g.lineTo(32 + sd * 20, 63); g.lineTo(32 + sd * 13, by + 2); g.closePath(); g.fill(); g.stroke(); }); }
    else { ell(g, 15, 56, 8, 6, C[0], C[1], 1.6); ell(g, 49, 56, 8, 6, C[0], C[1], 1.6); }
    ell(g, 32, by, 16, jump ? 13 : 11, C[0], C[1], 2);
    ell(g, 32, by + 5, 10, 5, C[2]);
    g.fillStyle = 'rgba(30,70,20,0.6)'; [[22, by - 4], [41, by - 3], [27, by + 2], [38, by + 3]].forEach(function (pt) { g.beginPath(); g.arc(pt[0], pt[1], 1.8, 0, TAU); g.fill(); });
    /* Füße vorn */
    ell(g, 24, 61, 4, 2, C[0], C[1], 1.2); ell(g, 40, 61, 4, 2, C[0], C[1], 1.2);
    /* Augen oben drauf: gelbe Iris, schwarzer Querschlitz */
    [-1, 1].forEach(function (sd) {
      var ex = 32 + sd * 8, ey = by - 10;
      ell(g, ex, ey, 6, 6, C[0], C[1], 1.6); ell(g, ex, ey - 0.5, 4.2, 4.2, '#F2D04A', '#3A2A08', 1);
      g.fillStyle = '#111'; g.fillRect(ex - 3, ey - 1.5, 6, 2);
      g.strokeStyle = C[1]; g.lineWidth = 2; g.beginPath(); g.moveTo(ex - 5 * sd, ey - 6); g.lineTo(ex + 3 * sd, ey - 3.5); g.stroke();
    });
    if (o.atk) { ell(g, 32, by + 2, 9, 5, '#5A0A14', C[1], 1.4); ell(g, 32, by + 3, 5, 3.5, '#FF7AA8'); }
    else { g.strokeStyle = C[1]; g.lineWidth = 1.6; g.beginPath(); g.moveTo(22, by - 1); g.quadraticCurveTo(32, by + 3, 42, by - 1); g.stroke(); }
  }
  /* Gelbrandkäfer: dunkler Panzer mit gelbem Rand, Ruderbeine, freche Glubschaugen. o.sub = abgetaucht (nur der Rücken) */
  function drawBeetle(g, o) {
    if (o.sub) {
      ell(g, 32, 58, 22, 5, 'rgba(150,220,235,0.35)', 'rgba(200,240,245,0.6)', 1);
      ell(g, 32, 57, 15, 4.5, '#2E3A1E', '#E9C21E', 2);
      ell(g, 28, 55.5, 4, 1.2, 'rgba(255,255,255,0.35)');
      ell(g, 20 + o.wing * 4, 52, 1.6, 1.6, 'rgba(220,245,250,0.8)'); ell(g, 44 - o.wing * 3, 50, 1.2, 1.2, 'rgba(220,245,250,0.8)');
      return;
    }
    var lw = o.wing > 0.5 ? 3 : -3;
    g.strokeStyle = '#7A5A10'; g.lineWidth = 3; g.lineCap = 'round';
    [-1, 1].forEach(function (sd) {
      g.beginPath(); g.moveTo(32 + sd * 14, 50); g.lineTo(32 + sd * 26, 46 + lw); g.stroke();
      g.fillStyle = '#C99A2A'; g.beginPath(); g.ellipse(32 + sd * 27, 46 + lw, 5, 2.4, sd * 0.4, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(32 + sd * 12, 56); g.lineTo(32 + sd * 20, 62); g.stroke();
    });
    ell(g, 32, 46, 19, 13, '#2E3A1E', '#E9C21E', 3);
    g.strokeStyle = '#1A2010'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 34); g.lineTo(32, 58); g.stroke();
    ell(g, 25, 40, 5, 2.4, 'rgba(255,255,255,0.3)');
    ell(g, 32, 56, 10, 6.5, '#26301A', '#E9C21E', 2);
    ell(g, 27.5, 55, 3.6, 4, '#FFF', '#111', 1); ell(g, 36.5, 55, 3.6, 4, '#FFF', '#111', 1);
    ell(g, 28.2, 56, 1.6, 2, '#111'); ell(g, 35.8, 56, 1.6, 2, '#111');
    g.strokeStyle = '#111'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(24, 50.5); g.lineTo(30, 52.5); g.moveTo(40, 50.5); g.lineTo(34, 52.5); g.stroke();
    g.strokeStyle = '#7A5A10'; g.lineWidth = 2;
    var op = o.atk ? 4 : 1.5;
    g.beginPath(); g.moveTo(29, 61); g.quadraticCurveTo(28 - op, 64, 31, 64); g.moveTo(35, 61); g.quadraticCurveTo(36 + op, 64, 33, 64); g.stroke();
  }
  /* Riesenkröte (Zwischenboss) 96 × 80: ph 0 grün, 1 gelb, 2 rot. o.sac = Kehlsack 0..1, o.jump, o.atk = Maul auf mit Zunge */
  var TOAD_COL = [['#5A8A2E', '#24401A', '#C9D98A', '#3E6A20'], ['#D9B21E', '#6A4A08', '#F2E6A0', '#B08A10'], ['#D2462E', '#5A1408', '#F2C0A8', '#A02A18']];
  function drawToad(g, o) {
    var C = TOAD_COL[o.ph || 0], by = o.jump ? 44 : 50;
    g.lineJoin = 'round';
    /* Hinterbeine */
    if (o.jump) { [-1, 1].forEach(function (sd) { g.fillStyle = C[0]; g.beginPath(); g.moveTo(48 + sd * 22, by + 10); g.lineTo(48 + sd * 30, 78); g.lineTo(48 + sd * 40, 79); g.lineTo(48 + sd * 34, by + 2); g.closePath(); g.fill(); g.strokeStyle = C[1]; g.lineWidth = 2; g.stroke(); }); }
    else { ell(g, 14, 66, 14, 10, C[3], C[1], 2); ell(g, 82, 66, 14, 10, C[3], C[1], 2); }
    /* Körper */
    ell(g, 48, by + 4, 38, o.jump ? 26 : 22, C[0], C[1], 2.5);
    g.fillStyle = C[3]; var rg = art.rng(31);
    for (var i = 0; i < 16; i++) { var a = rg() * TAU, rr = rg() * 0.85; g.beginPath(); g.arc(48 + Math.cos(a) * 32 * rr, by + 2 + Math.sin(a) * 16 * rr, 1.8 + rg() * 2.4, 0, TAU); g.fill(); }
    ell(g, 48, by + 14, 24, 10, C[2]);
    /* Kehlsack */
    if (o.sac) { var sr = 6 + o.sac * 13; ell(g, 48, by + 16 - o.sac * 2, sr * 1.15, sr, C[2], C[1], 1.5); ell(g, 44, by + 12 - o.sac * 4, sr * 0.35, sr * 0.22, 'rgba(255,255,255,0.55)'); }
    /* Vorderbeine */
    ell(g, 26, 74, 8, 4, C[0], C[1], 1.8); ell(g, 70, 74, 8, 4, C[0], C[1], 1.8);
    g.strokeStyle = C[1]; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 62); g.lineTo(26, 72); g.moveTo(66, 62); g.lineTo(70, 72); g.stroke();
    /* Augen oben: dicke Lider, goldene Iris mit Querschlitz */
    [-1, 1].forEach(function (sd) {
      var ex = 48 + sd * 19, ey = by - 18;
      ell(g, ex, ey, 11, 10, C[0], C[1], 2.2);
      ell(g, ex, ey + 1, 7.5, 7, '#F2B83A', '#3A2008', 1.4);
      g.fillStyle = '#111'; g.fillRect(ex - 5, ey - 0.5, 10, 3);
      g.fillStyle = C[3]; g.beginPath(); g.moveTo(ex - 9, ey - 2); g.quadraticCurveTo(ex, ey - 12, ex + 9, ey - 2); g.lineTo(ex + 8 * sd, ey - 1); g.closePath(); g.fill();
      g.strokeStyle = C[1]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ex - 10 * sd, ey - 9); g.lineTo(ex + 6 * sd, ey - 3); g.stroke();
    });
    /* Maul */
    if (o.atk) { ell(g, 48, by + 4, 20, 8, '#4A0A10', C[1], 2); ell(g, 48, by + 6, 10, 6, '#FF7AA8', '#C04070', 1.2); }
    else { g.strokeStyle = C[1]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(16, by - 2); g.quadraticCurveTo(48, by + 8, 80, by - 2); g.stroke(); }
  }

  function makeSprites() {
    var S = {};
    ['wespe', 'wach', 'flinte', 'feuer', 'kami'].forEach(function (t) {
      S[t] = {
        fly: [spr(64, 64, function (g) { drawWasp(g, t, { wing: 1 }); }), spr(64, 64, function (g) { drawWasp(g, t, { wing: 0, blink: true }); })],
        atk: spr(64, 64, function (g) { drawWasp(g, t, { wing: 0.6, atk: true, big: t === 'wespe' || t === 'kami', blink: true }); }),
        die: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { drawSplat(g, k, t); }); })
      };
    });
    S.hornisse = {
      fly: [spr(64, 64, function (g) { drawWasp(g, 'hornisse', { wing: 1 }); }), spr(64, 64, function (g) { drawWasp(g, 'hornisse', { wing: 0 }); })],
      atk: spr(64, 64, function (g) { drawWasp(g, 'hornisse', { wing: 0.6, atk: true, big: true }); }),
      die: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { drawSplat(g, k, 'hornisse'); }); })
    };
    S.aufseher = {
      fly: [spr(64, 64, function (g) { drawWasp(g, 'aufseher', { wing: 1 }); }), spr(64, 64, function (g) { drawWasp(g, 'aufseher', { wing: 0 }); })],
      /* Hochdrehen: Läufe drehen sich und glühen */
      spin: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { drawWasp(g, 'aufseher', { wing: k % 2, gunA: k * PI / 9, glow: 0.5 + k * 0.25 }); }); }),
      atk: spr(64, 64, function (g) { drawWasp(g, 'aufseher', { wing: 0.6, atk: true, gunA: 0.3, glow: 1 }); }),
      fire: spr(64, 64, function (g) { drawWasp(g, 'aufseher', { wing: 0.3, gunA: 0.7, glow: 1 }); }),
      die: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { drawSplat(g, k, 'aufseher'); }); })
    };
    S.milbe = {
      fly: [spr(64, 64, function (g) { drawMite(g, { wing: 1 }); }), spr(64, 64, function (g) { drawMite(g, { wing: 0 }); })],
      atk: spr(64, 64, function (g) { drawMite(g, { wing: 1, atk: true }); }),
      die: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { if (k < 2) { ell(g, 32, 52, 16 + k * 5, 8, 'rgba(120,30,10,0.9)'); } ell(g, 32, 60, 14, 4, '#5A1A0C'); }); })
    };
    /* 2. Sohle */
    S.spinne = {
      fly: [spr(64, 64, function (g) { drawSpider(g, { wing: 1 }); }), spr(64, 64, function (g) { drawSpider(g, { wing: 0 }); })],
      atk: spr(64, 64, function (g) { drawSpider(g, { wing: 1, atk: true }); }),
      die: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { drawSplat(g, k, 'spinne'); }); })
    };
    S.faden = spr(4, 64, function (g) { g.fillStyle = 'rgba(230,230,240,0.9)'; g.fillRect(1, 0, 2, 64); });
    S.frosch = {
      fly: [spr(64, 64, function (g) { drawFrog(g, { wing: 1 }); }), spr(64, 64, function (g) { drawFrog(g, { wing: 0 }); })],
      atk: spr(64, 64, function (g) { drawFrog(g, { wing: 1, atk: true }); }),
      die: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { drawSplat(g, k, 'frosch'); }); })
    };
    S.gelbrand = {
      fly: [spr(64, 64, function (g) { drawBeetle(g, { wing: 1 }); }), spr(64, 64, function (g) { drawBeetle(g, { wing: 0 }); })],
      sub: [spr(64, 64, function (g) { drawBeetle(g, { sub: true, wing: 1 }); }), spr(64, 64, function (g) { drawBeetle(g, { sub: true, wing: 0 }); })],
      atk: spr(64, 64, function (g) { drawBeetle(g, { wing: 1, atk: true }); }),
      die: [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { drawSplat(g, k, 'gelbrand'); }); })
    };
    /* Kröte: je Farbphase Sitzen (2 Atemzüge), Sprung, Kehlsack (3 Stufen), Zunge */
    S.kroete = { ph: [0, 1, 2].map(function (ph) {
      return {
        fly: [spr(96, 80, function (g) { drawToad(g, { ph: ph }); }), spr(96, 80, function (g) { drawToad(g, { ph: ph, sac: 0.15 }); })],
        jump: spr(96, 80, function (g) { drawToad(g, { ph: ph, jump: true }); }),
        sac: [0.35, 0.7, 1].map(function (k) { return spr(96, 80, function (g) { drawToad(g, { ph: ph, sac: k }); }); }),
        atk: spr(96, 80, function (g) { drawToad(g, { ph: ph, atk: true }); })
      };
    }) };
    S.kroete.fly = S.kroete.ph[0].fly;
    /* Besiegte Kröte: kippt um und bleibt auf dem Rücken liegen (Bauch oben, Beine in der Luft, Kreuzaugen, Zunge hängt raus). Kein Platzen */
    S.kroete.die = [0, 1, 2].map(function (k) { return spr(96, 80, function (g) {
      var C = TOAD_COL[0], up = k === 0 ? -10 : 0, leg = k === 0 ? 0.5 : 1;
      g.lineJoin = 'round'; g.lineCap = 'round';
      if (k > 0) ell(g, 48, 77, 40, 4, 'rgba(0,0,0,0.35)');
      /* Beine in die Luft (hinten lang und geknickt, vorne kurz) */
      [-1, 1].forEach(function (sd) {
        g.strokeStyle = C[1]; g.lineWidth = 9; g.beginPath(); g.moveTo(48 + sd * 26, 62 + up); g.lineTo(48 + sd * 36, 50 + up - 10 * leg); g.lineTo(48 + sd * 30, 38 + up - 14 * leg); g.stroke();
        g.strokeStyle = C[0]; g.lineWidth = 6; g.stroke();
        ell(g, 48 + sd * 30, 36 + up - 14 * leg, 6, 3, C[3], C[1], 1.5);
        g.strokeStyle = C[1]; g.lineWidth = 6; g.beginPath(); g.moveTo(48 + sd * 12, 56 + up); g.lineTo(48 + sd * 14, 44 + up - 6 * leg); g.stroke();
        g.strokeStyle = C[0]; g.lineWidth = 3.5; g.stroke();
        ell(g, 48 + sd * 14, 43 + up - 6 * leg, 4, 2.2, C[3], C[1], 1.2);
      });
      /* Bauch nach oben */
      ell(g, 48, 64 + up, 38, 14, C[0], C[1], 2.5);
      ell(g, 48, 60 + up, 30, 10, C[2], C[1], 1.5);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(34, 55 + up, 12, 2);
      /* Kopf liegt vorne: Kreuzaugen, Zunge hängt raus */
      [-1, 1].forEach(function (sd) {
        var ex = 48 + sd * 15, ey = 72 + up;
        ell(g, ex, ey, 7, 5, C[0], C[1], 1.8);
        g.strokeStyle = '#1A1A1A'; g.lineWidth = 2; g.beginPath(); g.moveTo(ex - 3, ey - 2.5); g.lineTo(ex + 3, ey + 2.5); g.moveTo(ex + 3, ey - 2.5); g.lineTo(ex - 3, ey + 2.5); g.stroke();
      });
      ell(g, 50, 77 + up, 5, 3, '#FF7AA8', '#C04070', 1.2);
    }); });
    /* Zunge (rosa Kugelkette), Spritzer, Funken, Rakete */
    S.zunge = spr(16, 16, function (g) { ell(g, 8, 8, 7, 7, '#FF7AA8', '#C04070', 1.2); ell(g, 6, 6, 2, 1.5, 'rgba(255,255,255,0.7)'); });
    S.splash = [0, 1, 2].map(function (k) { return spr(16, 16, function (g) { for (var i = 0; i < 6; i++) { var a = PI + i / 5 * PI; g.fillStyle = 'rgba(190,235,245,' + (0.9 - k * 0.25) + ')'; g.fillRect(8 + Math.cos(a) * (2 + k * 3), 12 + Math.sin(a) * (2 + k * 3), 2, 2); } }); });
    S.funke = [0, 1].map(function (k) { return spr(16, 16, function (g) { g.strokeStyle = k ? '#FFFFFF' : '#7FD3FF'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(8, 1); g.lineTo(5, 7); g.lineTo(10, 8); g.lineTo(6, 15); g.stroke(); ell(g, 8, 8, 3, 3, 'rgba(127,211,255,0.6)'); }); });
    S.rakete = [0, 1].map(function (k) { return spr(32, 32, function (g) { ell(g, 16, 16, 12 - k * 2, 12 - k * 2, 'rgba(255,150,40,0.7)'); art.hex(g, 16, 16, 8, '#FDC506', '#5A3008', 1.5); art.hex(g, 16, 16, 4, '#E9A800', null); ell(g, 16, 16, 2, 2, '#1A1A1A'); }); });
    S.kabel = [0, 1].map(function (k) { return spr(32, 32, function (g) {
      g.strokeStyle = '#1A1A1A'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(10, 24, 16, 26); g.stroke();
      g.fillStyle = '#C98A48'; g.fillRect(15, 24, 3, 3);
      g.strokeStyle = k ? '#FFFFFF' : '#7FD3FF'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(17, 25); g.lineTo(22, 16 + k * 3); g.lineTo(19, 14); g.lineTo(26, 4 + k * 4); g.moveTo(17, 25); g.lineTo(10, 15); g.lineTo(13, 10 - k * 2); g.stroke();
      ell(g, 17, 25, 6, 5, 'rgba(127,211,255,0.55)');
    }); });
    S.kabelAus = spr(32, 32, function (g) { g.strokeStyle = '#1A1A1A'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(10, 24, 16, 26); g.stroke(); g.fillStyle = '#C98A48'; g.fillRect(15, 24, 3, 3); });
    /* Käfig über der Currywurst (Stäbe, dazwischen durchsichtig) */
    S.kaefig = spr(64, 64, function (g) {
      g.fillStyle = '#4A5058'; g.fillRect(14, 4, 36, 4); g.fillRect(14, 60, 36, 3);
      for (var x = 15; x < 50; x += 5) { g.fillStyle = '#9AA3AD'; g.fillRect(x, 6, 2, 56); g.fillStyle = '#3C4148'; g.fillRect(x + 2, 6, 1, 56); }
      for (var k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#141414' : '#FDC506'; g.fillRect(14 + k * 9, 4, 9, 2); }
    });
    /* Gegenstände (unten im Bild) */
    function item(draw) { return spr(64, 64, draw); }
    S.sta10 = item(function (g) { for (var i = 0; i < 6; i++) { g.save(); g.translate(26 + i * 3, 58); g.rotate(-0.15 + i * 0.06); g.fillStyle = '#C98A1A'; g.fillRect(-1.5, -20, 3, 20); g.fillStyle = '#1A1A1A'; g.beginPath(); g.moveTo(-1.5, -20); g.lineTo(1.5, -20); g.lineTo(0, -26); g.fill(); g.restore(); } g.fillStyle = '#B3261E'; g.fillRect(24, 48, 18, 4); });
    S.sta50 = item(function (g) { g.fillStyle = '#6B4A26'; g.fillRect(14, 40, 36, 22); g.fillStyle = '#8A6232'; g.fillRect(14, 40, 36, 4); g.strokeStyle = '#3E2810'; g.lineWidth = 2; g.strokeRect(14, 40, 36, 22); pixText(g, 'STACHEL', 32, 50, 1, '#FDC506', 'center'); });
    S.pol4 = item(function (g) { for (var i = 0; i < 4; i++) { ell(g, 22 + i * 7, 56, 4, 4, '#FDC506', '#8A5A00', 1); ell(g, 21 + i * 7, 55, 1.4, 1.4, '#FFF6C0'); } });
    S.pol20 = item(function (g) { g.fillStyle = '#B3261E'; g.fillRect(16, 42, 32, 20); g.fillStyle = '#E5322D'; g.fillRect(16, 42, 32, 4); for (var i = 0; i < 4; i++) ell(g, 22 + i * 7, 52, 3, 3, '#FDC506', '#8A5A00', 1); pixText(g, 'POLLEN', 32, 56, 1, '#FFF', 'center'); });
    function gunFlinte(g) { g.fillStyle = '#3A3F46'; g.fillRect(8, 50, 40, 4); g.fillRect(8, 55, 40, 3); g.fillStyle = '#6B4A26'; g.beginPath(); g.moveTo(46, 49); g.lineTo(60, 50); g.lineTo(60, 60); g.lineTo(46, 58); g.fill(); g.fillStyle = '#FDC506'; g.fillRect(30, 49, 4, 10); }
    S.flinteItem = item(gunFlinte);
    S.stachler = item(function (g) { g.fillStyle = '#C98A1A'; g.fillRect(18, 48, 26, 8); g.fillStyle = '#7A4A10'; g.fillRect(34, 54, 8, 9); g.fillStyle = '#1A1A1A'; g.fillRect(16, 50, 3, 4); art.hex(g, 26, 52, 2.5, '#FDC506', null, 1); });
    S.tropfen = item(function (g) { g.fillStyle = '#F2A900'; g.beginPath(); g.moveTo(32, 40); g.quadraticCurveTo(42, 54, 32, 60); g.quadraticCurveTo(22, 54, 32, 40); g.fill(); ell(g, 29, 53, 2, 3, 'rgba(255,255,255,0.6)'); });
    S.glas = item(function (g) { g.fillStyle = '#E9A800'; g.fillRect(22, 42, 20, 20); g.fillStyle = '#C9A100'; g.fillRect(22, 52, 20, 10); g.fillStyle = '#B3261E'; g.fillRect(20, 38, 24, 5); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(25, 44, 3, 14); });
    S.topf = item(function (g) { ell(g, 32, 50, 16, 13, '#C47A1A', '#5A3008', 2); g.fillStyle = '#FDC506'; g.beginPath(); g.ellipse(32, 40, 14, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#FDC506'; g.fillRect(24, 40, 4, 10); pixText(g, 'HONIG', 32, 50, 1, '#3A2008', 'center'); });
    S.plaett = item(function (g) { art.hex(g, 32, 54, 7, '#F2D27A', '#8A6A1A', 1.5); art.hex(g, 32, 54, 3, '#FFF0B8'); });
    S.panzer = item(function (g) { g.fillStyle = '#E9C25A'; g.beginPath(); g.moveTo(18, 36); g.lineTo(46, 36); g.lineTo(50, 46); g.lineTo(44, 62); g.lineTo(20, 62); g.lineTo(14, 46); g.fill(); g.strokeStyle = '#7A5A10'; g.lineWidth = 2; g.stroke(); for (var y = 0; y < 3; y++) for (var x = 0; x < 3; x++) art.hex(g, 24 + x * 8 + (y % 2) * 4, 44 + y * 6, 3.5, null, '#9A7A20', 1); });
    S.berserk = item(function (g) { g.fillStyle = '#B3261E'; g.fillRect(20, 40, 24, 22); g.fillStyle = '#E5322D'; g.fillRect(18, 36, 28, 5); pixText(g, '!', 32, 46, 2, '#FFF', 'center'); });
    S.lampe = item(function (g) { ell(g, 32, 52, 15, 9, '#FDC506', '#7A5800', 2); g.fillStyle = '#FDC506'; g.fillRect(17, 52, 30, 6); ell(g, 32, 50, 5, 4, '#FFF6C0', '#555', 1.5); g.fillStyle = 'rgba(255,246,192,0.35)'; g.beginPath(); g.moveTo(32, 50); g.lineTo(10, 30); g.lineTo(54, 30); g.fill(); });
    S.marke = item(function (g) { ell(g, 32, 50, 10, 10, '#C99A3A', '#5A3A08', 2); ell(g, 32, 50, 6, 6, '#E5322D'); g.fillStyle = '#111'; g.fillRect(31, 40, 2, 3); pixText(g, '1', 32, 48, 1, '#FFF', 'center'); });
    S.markeGelb = item(function (g) { ell(g, 32, 50, 10, 10, '#C99A3A', '#5A3A08', 2); ell(g, 32, 50, 6, 6, '#FDC506'); g.fillStyle = '#111'; g.fillRect(31, 40, 2, 3); pixText(g, '2', 32, 48, 1, '#111', 'center'); });
    S.markeBlau = item(function (g) { ell(g, 32, 50, 10, 10, '#C99A3A', '#5A3A08', 2); ell(g, 32, 50, 6, 6, '#2F7BFF'); g.fillStyle = '#111'; g.fillRect(31, 40, 2, 3); pixText(g, '3', 32, 48, 1, '#FFF', 'center'); });
    S.werferItem = item(function (g) {
      g.save(); g.translate(32, 52); g.rotate(-0.12);
      art.rrect(g, -24, -7, 44, 14, 3); g.fillStyle = '#E9A800'; g.fill(); g.strokeStyle = '#3A2008'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#141414'; g.fillRect(-14, -7, 5, 14); g.fillRect(2, -7, 5, 14);
      art.hex(g, 22, 0, 8, '#2A2D32', '#FDC506', 1.5); art.hex(g, 22, 0, 4, '#FDC506', '#3A2008', 1);
      g.fillStyle = '#3A3F46'; g.fillRect(-6, 7, 5, 7); g.fillRect(-20, 6, 4, 5);
      g.restore(); ell(g, 32, 36, 12, 6, 'rgba(253,197,6,0.25)');
    });
    S.waben = item(function (g) { [[25, 54], [39, 54], [32, 46]].forEach(function (pt) { art.hex(g, pt[0], pt[1], 7, '#FDC506', '#7A4A10', 1.5); art.hex(g, pt[0], pt[1], 3, '#E9A800', null); }); g.fillStyle = '#1A1A1A'; g.beginPath(); g.moveTo(30, 40); g.lineTo(34, 40); g.lineTo(32, 34); g.fill(); });
    S.brummerItem = item(function (g) {
      g.fillStyle = '#2A2D32'; for (var i = 0; i < 3; i++) g.fillRect(8, 46 + i * 4, 30, 3);
      g.fillStyle = '#5E656E'; g.fillRect(8, 46, 30, 1);
      g.fillStyle = '#FDC506'; g.fillRect(20, 44, 3, 14);
      art.rrect(g, 34, 42, 20, 18, 4); g.fillStyle = '#E9A800'; g.fill(); g.strokeStyle = '#3A2008'; g.lineWidth = 1.5; g.stroke();
      art.hex(g, 44, 51, 5, '#FDC506', '#3A2008', 1);
      g.fillStyle = '#3A3F46'; g.fillRect(40, 60, 6, 3); g.fillStyle = '#111'; g.fillRect(54, 48, 4, 8);
      ell(g, 32, 34, 9, 6, 'rgba(253,197,6,0.25)');
    });
    S.hammerItem = item(function (g) {
      g.save(); g.translate(32, 50); g.rotate(-1.2);
      g.fillStyle = '#9AA3AD'; g.beginPath(); g.moveTo(-3, 8); g.lineTo(3, 8); g.lineTo(0.5, 24); g.lineTo(-0.5, 24); g.closePath(); g.fill();
      art.rrect(g, -7, -14, 14, 23, 3); g.fillStyle = '#E9A800'; g.fill(); g.strokeStyle = '#3A2008'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#141414'; g.fillRect(-7, -8, 14, 3); g.fillRect(-7, 0, 14, 3); g.fillStyle = '#2A2D32'; g.fillRect(-13, -18, 26, 4);
      g.restore();
      g.strokeStyle = '#111'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(20, 46); g.quadraticCurveTo(10, 58, 4, 60); g.stroke();
    });
    S.curry = item(function (g) { g.fillStyle = '#F2F2F2'; g.beginPath(); g.moveTo(14, 52); g.lineTo(50, 52); g.lineTo(46, 62); g.lineTo(18, 62); g.fill(); ell(g, 26, 52, 10, 3.5, '#8A3A10'); g.fillStyle = '#B3261E'; g.fillRect(17, 50, 18, 2); for (var i = 0; i < 6; i++) { g.fillStyle = '#F2C94C'; g.fillRect(38 + (i % 3) * 3, 42 + Math.floor(i / 3) * 3, 2, 10); } g.fillStyle = '#FFF'; g.fillRect(36, 50, 10, 2); });
    /* Deko */
    S.stempel = spr(32, 64, function (g) { g.fillStyle = '#6B4A26'; g.fillRect(11, 0, 10, 64); g.fillStyle = '#8A6232'; g.fillRect(12, 0, 2, 64); g.fillStyle = '#4A3218'; g.fillRect(19, 0, 2, 64); g.fillStyle = '#5A3E1E'; g.fillRect(2, 0, 28, 6); g.fillStyle = '#3E2810'; g.fillRect(2, 6, 28, 1); for (var y = 10; y < 64; y += 12) { g.fillStyle = '#3E2810'; g.fillRect(13, y, 6, 1); } });
    S.lore = spr(64, 48, function (g) { g.fillStyle = '#16120F'; ell(g, 32, 14, 26, 6, '#16120F'); for (var i = 0; i < 9; i++) ell(g, 12 + i * 5, 12 + (i % 3), 4, 3, '#26262C'); g.fillStyle = '#5E646C'; g.beginPath(); g.moveTo(4, 14); g.lineTo(60, 14); g.lineTo(54, 40); g.lineTo(10, 40); g.fill(); g.fillStyle = '#7A5030'; g.fillRect(6, 18, 52, 3); g.fillRect(8, 30, 48, 3); g.fillStyle = '#3C4148'; g.fillRect(4, 14, 56, 2); ell(g, 16, 42, 5, 5, '#222', '#555', 1.5); ell(g, 48, 42, 5, 5, '#222', '#555', 1.5); pixText(g, 'GLÜCK AUF', 32, 23, 1, '#FDC506', 'center'); });
    S.fass = spr(48, 64, function (g) { g.fillStyle = '#C9A100'; g.fillRect(8, 14, 32, 48); for (var y = 18; y < 60; y += 10) { g.fillStyle = '#1A1A1A'; g.fillRect(8, y, 32, 4); } g.fillStyle = '#E9C200'; g.fillRect(10, 14, 4, 48); g.fillStyle = '#5A4800'; g.fillRect(36, 14, 4, 48); ell(g, 24, 14, 16, 4, '#8A7000', '#3A3000', 1); g.fillStyle = '#F2F2F2'; g.fillRect(14, 34, 20, 9); pixText(g, 'CH4', 24, 36, 1, '#B3261E', 'center'); });
    S.fassBoom = [0, 1, 2].map(function (k) { return spr(64, 64, function (g) { var r = 12 + k * 9; ell(g, 32, 34, r + 6, r + 4, 'rgba(255,80,20,' + (0.8 - k * 0.2) + ')'); ell(g, 32, 34, r, r * 0.8, 'rgba(255,200,60,' + (0.95 - k * 0.25) + ')'); ell(g, 32, 34, r * 0.45, r * 0.4, 'rgba(255,255,220,' + (1 - k * 0.3) + ')'); }); });
    S.licht = spr(32, 64, function (g) { g.strokeStyle = '#222'; g.lineWidth = 1; g.beginPath(); g.moveTo(16, 0); g.lineTo(16, 18); g.stroke(); g.fillStyle = '#3A3F46'; g.beginPath(); g.moveTo(8, 22); g.lineTo(24, 22); g.lineTo(20, 18); g.lineTo(12, 18); g.fill(); ell(g, 16, 25, 5, 4, '#FFF6C0'); g.strokeStyle = '#3A3F46'; g.beginPath(); g.moveTo(11, 23); g.lineTo(13, 29); g.moveTo(21, 23); g.lineTo(19, 29); g.moveTo(16, 23); g.lineTo(16, 30); g.stroke(); });
    /* Feuerball, Treffer, Explosion */
    S.ball = [0, 1].map(function (k) { return spr(32, 32, function (g) { ell(g, 16, 16, 12 - k, 12 - k, 'rgba(255,90,20,0.85)'); ell(g, 16 + k, 16, 7, 7, '#FFC23A'); ell(g, 15, 15, 3, 3, '#FFF6C0'); }); });
    S.puff = [0, 1, 2].map(function (k) { return spr(16, 16, function (g) { ell(g, 8, 8, 2 + k * 2, 2 + k * 2, 'rgba(200,190,170,' + (0.9 - k * 0.25) + ')'); if (!k) ell(g, 8, 8, 2, 2, '#FFE680'); }); });
    S.spritz = [0, 1, 2].map(function (k) { return spr(16, 16, function (g) { for (var i = 0; i < 5; i++) { var a = i / 5 * TAU; g.fillStyle = '#F2A900'; g.fillRect(8 + Math.cos(a) * (2 + k * 2.5), 8 + Math.sin(a) * (2 + k * 2.5), 2, 2); } }); });
    return S;
  }
