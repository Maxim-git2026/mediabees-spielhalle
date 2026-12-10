
  /* ------------------------------------------------------------------ Texturen (64 × 64, im Code gezeichnet) */
  var TS = 64;
  function texCanvas(draw) {
    var c = document.createElement('canvas'); c.width = TS; c.height = TS;
    var g = c.getContext('2d');
    draw(g, art.rng(Math.floor(Math.random() * 1e6)));
    return new Uint32Array(g.getImageData(0, 0, TS, TS).data.buffer);
  }
  function noise(g, rg, n, cols, a) {
    for (var i = 0; i < n; i++) { g.globalAlpha = (a || 0.25) * rg(); g.fillStyle = cols[Math.floor(rg() * cols.length)]; g.fillRect(Math.floor(rg() * TS), Math.floor(rg() * TS), 1 + Math.floor(rg() * 2), 1 + Math.floor(rg() * 2)); }
    g.globalAlpha = 1;
  }
  function rivet(g, x, y) { g.fillStyle = '#2A2A2A'; g.fillRect(x, y, 3, 3); g.fillStyle = '#B8BCC4'; g.fillRect(x, y, 2, 2); }

  function makeTextures() {
    var T = {};
    /* Fels mit Kohleflöz und Holzverbau */
    T['#'] = texCanvas(function (g, rg) {
      g.fillStyle = '#4A4038'; g.fillRect(0, 0, TS, TS);
      noise(g, rg, 900, ['#2E2722', '#5C5046', '#6B5E52', '#3A322C'], 0.8);
      g.fillStyle = '#16120F'; g.fillRect(0, 26, TS, 7); noise(g, rg, 60, ['#000', '#2B2B33', '#55555F'], 0.9);
      g.fillStyle = 'rgba(120,120,140,0.35)'; for (var i = 0; i < 8; i++) g.fillRect(Math.floor(rg() * TS), 27 + Math.floor(rg() * 5), 2, 1);
      /* Stempel links und rechts, Kappe oben */
      g.fillStyle = '#6B4A26'; g.fillRect(0, 0, 7, TS); g.fillRect(57, 0, 7, TS); g.fillRect(0, 0, TS, 6);
      g.fillStyle = '#4A3218'; g.fillRect(6, 0, 1, TS); g.fillRect(57, 0, 1, TS); g.fillRect(0, 6, TS, 1);
      g.fillStyle = '#8A6232'; g.fillRect(1, 0, 1, TS); g.fillRect(59, 0, 1, TS); g.fillRect(0, 1, TS, 1);
    });
    /* Fliesen der Waschkaue */
    T.T = texCanvas(function (g, rg) {
      g.fillStyle = '#7C8A86'; g.fillRect(0, 0, TS, TS);
      for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
        var low = y >= 5, base = low ? [74, 110, 98] : [206, 214, 206], d = Math.floor(rg() * 18) - 9;
        g.fillStyle = 'rgb(' + (base[0] + d) + ',' + (base[1] + d) + ',' + (base[2] + d) + ')';
        g.fillRect(x * 8 + 1, y * 8 + 1, 7, 7);
        if (rg() < 0.06) { g.fillStyle = '#5A625E'; g.fillRect(x * 8 + 2, y * 8 + 3, 5, 1); g.fillRect(x * 8 + 4, y * 8 + 1, 1, 6); }
      }
      g.fillStyle = 'rgba(70,50,20,0.35)'; for (var i = 0; i < 6; i++) g.fillRect(Math.floor(rg() * TS), 40 + Math.floor(rg() * 8), 1, 8 + Math.floor(rg() * 16));
    });
    /* Spinde */
    T.L = texCanvas(function (g, rg) {
      for (var i = 0; i < 2; i++) {
        var x = i * 32;
        g.fillStyle = i ? '#5B7186' : '#4F6578'; g.fillRect(x, 0, 32, TS);
        g.fillStyle = '#2B3846'; g.fillRect(x, 0, 1, TS); g.fillRect(x + 31, 0, 1, TS); g.fillRect(x, 0, 32, 2); g.fillRect(x, 62, 32, 2);
        g.fillStyle = '#7F95A8'; g.fillRect(x + 1, 2, 1, 60);
        for (var k = 0; k < 4; k++) { g.fillStyle = '#26323E'; g.fillRect(x + 8, 6 + k * 3, 16, 1); }
        g.fillStyle = '#D9DDE2'; g.fillRect(x + 11, 22, 10, 5); g.fillStyle = '#333'; g.fillRect(x + 13, 24, 6, 1);
        g.fillStyle = '#C9CED6'; g.fillRect(x + 25, 30, 2, 8); g.fillStyle = '#2B3846'; g.fillRect(x + 27, 30, 1, 8);
        if (rg() < 0.7) { g.fillStyle = 'rgba(60,40,20,0.5)'; g.fillRect(x + 4 + Math.floor(rg() * 20), 44 + Math.floor(rg() * 10), 4, 3); }
      }
      noise(g, rg, 200, ['#1E2830', '#8FA3B3'], 0.3);
    });
    /* Holzverschalung */
    T.W = texCanvas(function (g, rg) {
      for (var i = 0; i < 4; i++) {
        var d = Math.floor(rg() * 24) - 12;
        g.fillStyle = 'rgb(' + (118 + d) + ',' + (80 + d) + ',' + (44 + d) + ')'; g.fillRect(i * 16, 0, 16, TS);
        g.fillStyle = '#3E2810'; g.fillRect(i * 16, 0, 1, TS);
        for (var k = 0; k < 7; k++) { g.fillStyle = 'rgba(70,44,18,0.6)'; g.fillRect(i * 16 + 2 + Math.floor(rg() * 12), Math.floor(rg() * TS), 1, 6 + Math.floor(rg() * 14)); }
        g.fillStyle = '#9DA3AA'; g.fillRect(i * 16 + 3, 4, 1, 1); g.fillRect(i * 16 + 12, 4, 1, 1); g.fillRect(i * 16 + 3, 58, 1, 1); g.fillRect(i * 16 + 12, 58, 1, 1);
      }
      g.fillStyle = '#4A3016'; g.fillRect(0, 30, TS, 4); g.fillStyle = '#6E4A22'; g.fillRect(0, 30, TS, 1);
    });
    /* Backstein */
    T.B = texCanvas(function (g, rg) {
      g.fillStyle = '#5A4A40'; g.fillRect(0, 0, TS, TS);
      for (var y = 0; y < 8; y++) for (var x = -1; x < 4; x++) {
        var off = y % 2 ? 8 : 0, d = Math.floor(rg() * 30) - 15;
        g.fillStyle = 'rgb(' + (150 + d) + ',' + (62 + d / 2) + ',' + (44 + d / 3) + ')';
        g.fillRect(x * 16 + off + 1, y * 8 + 1, 15, 7);
        g.fillStyle = 'rgba(255,200,170,0.15)'; g.fillRect(x * 16 + off + 1, y * 8 + 1, 15, 1);
      }
      noise(g, rg, 400, ['#2A1A14', '#B0705A'], 0.35);
    });
    /* Metallplatten mit Nieten und Warnstreifen */
    T.M = texCanvas(function (g, rg) {
      g.fillStyle = '#5E646C'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#6C737C'; g.fillRect(1, 1, 30, 46); g.fillRect(33, 1, 30, 46);
      g.fillStyle = '#3C4148'; g.fillRect(31, 0, 2, 48); g.fillRect(0, 47, TS, 2);
      [[3, 3], [26, 3], [3, 41], [26, 41], [35, 3], [58, 3], [35, 41], [58, 41]].forEach(function (p) { rivet(g, p[0], p[1]); });
      for (var x = -16; x < TS; x += 10) { g.fillStyle = '#FDC506'; g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 5, 64); g.lineTo(x + 20, 49); g.lineTo(x + 15, 49); g.fill(); }
      g.fillStyle = '#1A1A1A'; g.fillRect(0, 49, TS, 1);
      noise(g, rg, 250, ['#3A2A1A', '#8A5A30', '#2A2E33'], 0.45);
    });
    /* Förderkorb-Gitter */
    T.K = texCanvas(function (g) {
      g.fillStyle = '#0D0D10'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#3A3F46'; for (var x = 2; x < TS; x += 8) g.fillRect(x, 0, 2, TS);
      for (var y = 4; y < TS; y += 12) g.fillRect(0, y, TS, 2);
      g.fillStyle = '#E9A800'; g.fillRect(0, 0, TS, 4); g.fillRect(0, 60, TS, 4); g.fillRect(0, 0, 3, TS); g.fillRect(61, 0, 3, TS);
      g.fillStyle = '#7A5800'; g.fillRect(0, 3, TS, 1); g.fillRect(0, 60, TS, 1);
    });
    /* 3. Sohle: Kohleflöz (schwarz glänzend, mit Bergestreifen) */
    T.H = texCanvas(function (g, rg) {
      g.fillStyle = '#121216'; g.fillRect(0, 0, TS, TS);
      for (var i = 0; i < 70; i++) {
        var x = Math.floor(rg() * TS), y = Math.floor(rg() * TS), w = 4 + Math.floor(rg() * 9), h = 3 + Math.floor(rg() * 6), c = Math.floor(14 + rg() * 26);
        g.fillStyle = 'rgb(' + c + ',' + c + ',' + (c + 6) + ')'; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(150,150,175,' + (0.15 + rg() * 0.35) + ')'; g.fillRect(x, y, w, 1);
      }
      g.fillStyle = '#4A4038'; g.fillRect(0, 18, TS, 3); g.fillRect(0, 44, TS, 2);
      noise(g, rg, 120, ['#2E2722', '#5C5046'], 0.7);
      g.fillStyle = 'rgba(200,200,230,0.5)'; for (var k = 0; k < 14; k++) g.fillRect(Math.floor(rg() * TS), Math.floor(rg() * TS), 1, 1);
    });
    /* Schildausbau: Stahlkappen mit gelben Hydraulik-Stempeln */
    T.Z = texCanvas(function (g, rg) {
      g.fillStyle = '#2A2D32'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#4A5058'; g.fillRect(0, 0, TS, 12); g.fillStyle = '#5E656E'; g.fillRect(0, 0, TS, 3); g.fillStyle = '#1A1C20'; g.fillRect(0, 11, TS, 2);
      [12, 44].forEach(function (x) {
        g.fillStyle = '#E9A800'; g.fillRect(x, 13, 9, 32); g.fillStyle = '#FDC506'; g.fillRect(x + 1, 13, 3, 32); g.fillStyle = '#8A6200'; g.fillRect(x + 7, 13, 2, 32);
        g.fillStyle = '#C9CED6'; g.fillRect(x + 2, 45, 5, 13); g.fillStyle = '#FFFFFF'; g.fillRect(x + 3, 45, 1, 13);
        g.fillStyle = '#3C4148'; g.fillRect(x - 2, 57, 13, 4);
      });
      g.fillStyle = '#3C4148'; g.fillRect(0, 58, TS, 6); g.fillStyle = '#1A1C20'; g.fillRect(0, 58, TS, 1);
      g.fillStyle = '#E5322D'; g.fillRect(28, 20, 8, 5); pixText(g, '!', 32, 20, 1, '#FFF', 'center');
      noise(g, rg, 220, ['#1A1A1A', '#7A5030', '#141414'], 0.5);
    });
    /* Stahlbogen-Ausbau mit Verzugsmatten (typische Strecke) */
    T.V = texCanvas(function (g, rg) {
      g.fillStyle = '#3E362F'; g.fillRect(0, 0, TS, TS);
      noise(g, rg, 700, ['#2A241F', '#56493E', '#1E1A16'], 0.8);
      g.strokeStyle = 'rgba(150,150,140,0.55)'; g.lineWidth = 1;
      for (var x = 0; x < TS; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, TS); g.stroke(); }
      for (var y = 0; y < TS; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(TS, y); g.stroke(); }
      g.fillStyle = '#26292E'; g.fillRect(26, 0, 12, TS); g.fillStyle = '#4A5058'; g.fillRect(27, 0, 3, TS); g.fillStyle = '#16181B'; g.fillRect(36, 0, 2, TS);
      [8, 30, 52].forEach(function (yy) { rivet(g, 30, yy); });
      noise(g, rg, 80, ['#7A4A20'], 0.6);
    });
    /* Schaltschrank im Leitstand */
    T.E = texCanvas(function (g, rg) {
      g.fillStyle = '#3E4A44'; g.fillRect(0, 0, TS, TS);
      [0, 32].forEach(function (x) {
        g.fillStyle = '#56645C'; g.fillRect(x + 2, 2, 28, 60); g.fillStyle = '#2A332E'; g.fillRect(x + 2, 2, 28, 1); g.fillRect(x + 29, 2, 1, 60);
        g.fillStyle = '#1A1E1C'; g.fillRect(x + 6, 8, 20, 10);
        for (var k = 0; k < 4; k++) { g.fillStyle = ['#3BE06A', '#FDC506', '#E5322D', '#7FD3FF'][(k + x / 32) % 4]; g.fillRect(x + 8 + k * 5, 12, 2, 2); }
        for (var r = 0; r < 3; r++) { g.fillStyle = '#C9CED6'; g.fillRect(x + 8 + r * 6, 26, 3, 3); g.fillStyle = '#E5322D'; g.fillRect(x + 8 + r * 6, 33, 3, 3); }
        for (var v = 0; v < 6; v++) { g.fillStyle = '#2A332E'; g.fillRect(x + 7, 42 + v * 3, 18, 1); }
        g.fillStyle = '#C9CED6'; g.fillRect(x + 25, 28, 2, 8);
      });
      noise(g, rg, 140, ['#2A2E33', '#7A5030'], 0.4);
    });
    /* Gitterzaun (durchsichtig): Stäbe, Handlauf gelb-schwarz, Fußblech */
    T.I = texCanvas(function (g) {
      g.clearRect(0, 0, TS, TS);
      g.fillStyle = '#5E646C'; for (var x = 3; x < TS; x += 7) g.fillRect(x, 0, 2, TS);
      g.fillStyle = '#3C4148'; for (var x2 = 4; x2 < TS; x2 += 7) g.fillRect(x2, 0, 1, TS);
      g.fillStyle = '#4A5058'; g.fillRect(0, 0, TS, 3); g.fillRect(0, 38, TS, 2);
      for (var k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#141414' : '#FDC506'; g.fillRect(k * 8, 26, 8, 5); }
      g.fillStyle = '#2A2D32'; g.fillRect(0, 54, TS, 10); g.fillStyle = '#5E646C'; g.fillRect(0, 54, TS, 1);
      for (var s = -8; s < TS; s += 10) { g.fillStyle = '#C99A00'; g.beginPath(); g.moveTo(s, 64); g.lineTo(s + 4, 64); g.lineTo(s + 12, 56); g.lineTo(s + 8, 56); g.fill(); }
    });
    /* Tür mit Warnstreifen und Sichtfenster */
    function door(kind) {
      var red = kind === 'red', yel = kind === 'yellow', blu = kind === 'blue';
      return texCanvas(function (g, rg) {
        g.fillStyle = '#4E545C'; g.fillRect(0, 0, TS, TS);
        g.fillStyle = '#5E656E'; g.fillRect(3, 3, 58, 58);
        g.fillStyle = '#23272C'; g.fillRect(22, 10, 20, 12); g.fillStyle = red ? '#5A1410' : yel ? '#4A3A08' : blu ? '#0A1E4A' : '#14202A'; g.fillRect(24, 12, 16, 8);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(25, 13, 6, 2);
        for (var x = -16; x < TS; x += 12) { g.fillStyle = red ? '#E5322D' : blu ? '#2F7BFF' : '#FDC506'; g.beginPath(); g.moveTo(x, 54); g.lineTo(x + 6, 54); g.lineTo(x + 14, 44); g.lineTo(x + 8, 44); g.fill(); }
        g.fillStyle = '#1A1A1A'; g.fillRect(3, 43, 58, 1); g.fillRect(3, 54, 58, 1);
        if (red || yel || blu) { g.beginPath(); g.arc(32, 32, 6, 0, TAU); g.fillStyle = red ? '#E5322D' : blu ? '#2F7BFF' : '#FDC506'; g.fill(); g.lineWidth = 2; g.strokeStyle = red ? '#3A0A08' : blu ? '#0A1E4A' : '#5A4200'; g.stroke(); g.fillStyle = '#FFF6D2'; g.fillRect(30, 30, 2, 2); }
        else { g.fillStyle = '#2A2E33'; g.fillRect(48, 28, 6, 10); g.fillStyle = '#C9CED6'; g.fillRect(49, 29, 4, 3); }
        [[5, 5], [56, 5], [5, 56], [56, 56]].forEach(function (p) { rivet(g, p[0], p[1]); });
        noise(g, rg, 180, ['#2A2E33', '#7A5030'], 0.4);
      });
    }
    T.D = door(null); T.R = door('red'); T.Y = door('yellow'); T['+'] = door('blue');
    /* 2. Sohle: Gittertor (fällt beim Bosskampf zu) – Stäbe vor dunklem Gang */
    T['!'] = texCanvas(function (g) {
      g.fillStyle = '#0B0D0C'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = 'rgba(80,120,70,0.25)'; g.fillRect(0, 40, TS, 24);
      for (var x = 2; x < TS; x += 8) { g.fillStyle = '#5E646C'; g.fillRect(x, 0, 3, TS); g.fillStyle = '#9AA3AD'; g.fillRect(x, 0, 1, TS); g.fillStyle = '#2A2D32'; g.fillRect(x + 3, 0, 1, TS); }
      g.fillStyle = '#4A5058'; g.fillRect(0, 6, TS, 4); g.fillRect(0, 50, TS, 4);
      for (var k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#141414' : '#FDC506'; g.fillRect(k * 8, 0, 8, 4); }
      for (var s = 2; s < TS; s += 8) { g.fillStyle = '#C9CED6'; g.beginPath(); g.moveTo(s, 64); g.lineTo(s + 3, 64); g.lineTo(s + 1.5, 58); g.fill(); }
    });
    /* 2. Sohle: Tübbing (gusseiserne Ringe im abgesoffenen Füllort) – rostig, Flansche mit Schrauben, unten Wasserlinie und Algen */
    T.tub = texCanvas(function (g, rg) {
      g.fillStyle = '#4A3A30'; g.fillRect(0, 0, TS, TS);
      for (var py = 0; py < 2; py++) for (var px = 0; px < 2; px++) {
        var ox = px * 32, oy = py * 32;
        g.fillStyle = '#5E4636'; g.fillRect(ox + 3, oy + 3, 26, 26);
        g.fillStyle = '#6E5442'; g.fillRect(ox + 6, oy + 6, 20, 20);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(ox + 6, oy + 24, 20, 2); g.fillRect(ox + 24, oy + 6, 2, 20);
        g.fillStyle = '#2E241E'; g.fillRect(ox, oy, 32, 3); g.fillRect(ox, oy, 3, 32);
        for (var b = 0; b < 3; b++) { rivet(g, ox + 7 + b * 9, oy); rivet(g, ox, oy + 7 + b * 9); }
      }
      noise(g, rg, 500, ['#8A4A22', '#A0582A', '#3A2A22', '#6A3A1E'], 0.5);
      /* Roststreifen nach unten */
      for (var s = 0; s < 7; s++) { var sx = Math.floor(rg() * TS), sl = 8 + rg() * 26; g.fillStyle = 'rgba(160,80,30,0.45)'; g.fillRect(sx, 4 + rg() * 10, 1 + (rg() < 0.4 ? 1 : 0), sl); }
      /* Wasserlinie: unten nass und dunkler, Algen am Rand */
      g.fillStyle = 'rgba(10,30,35,0.45)'; g.fillRect(0, 46, TS, 18);
      g.fillStyle = 'rgba(140,200,190,0.5)'; g.fillRect(0, 45, TS, 1);
      for (var a = 0; a < 40; a++) { g.fillStyle = rg() < 0.5 ? '#3E6A3A' : '#5A8A3E'; g.fillRect(Math.floor(rg() * TS), 44 + Math.floor(rg() * 6), 2, 1 + Math.floor(rg() * 3)); }
    });
    /* 2. Sohle: Flutschott – Stahltür mit Bullauge, dahinter steht das Wasser bis oben. Geht erst auf, wenn abgepumpt ist */
    T.F = texCanvas(function (g, rg) {
      g.fillStyle = '#3E454C'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#525A63'; g.fillRect(3, 3, 58, 58);
      g.fillStyle = '#2E3439'; g.fillRect(3, 30, 58, 2);
      /* Bullauge: Wasser bis zum Rand, Luftblasen, Wellenlinie ganz oben */
      g.beginPath(); g.arc(32, 17, 11, 0, TAU); g.fillStyle = '#20262B'; g.fill();
      g.save(); g.beginPath(); g.arc(32, 17, 8.5, 0, TAU); g.clip();
      g.fillStyle = '#0E4A66'; g.fillRect(20, 6, 24, 24); g.fillStyle = '#1C6E8E'; g.fillRect(20, 6, 24, 4);
      g.fillStyle = '#5FC4E6'; for (var wx = 20; wx < 44; wx += 4) g.fillRect(wx, 9 + ((wx / 4) % 2), 3, 1);
      g.fillStyle = 'rgba(190,240,255,0.8)'; [[28, 22, 1.6], [34, 18, 1.2], [30, 14, 1], [36, 24, 1.8]].forEach(function (b) { g.beginPath(); g.arc(b[0], b[1], b[2], 0, TAU); g.fill(); });
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(26, 11, 3, 6);
      g.restore();
      g.beginPath(); g.arc(32, 17, 10, 0, TAU); g.lineWidth = 2; g.strokeStyle = '#9AA3AD'; g.stroke();
      for (var a = 0; a < 8; a++) rivet(g, 32 + Math.cos(a / 8 * TAU) * 12.5, 17 + Math.sin(a / 8 * TAU) * 12.5);
      /* Schild */
      g.fillStyle = '#FDC506'; g.fillRect(9, 35, 46, 15); g.fillStyle = '#1A1A1A'; g.fillRect(9, 35, 46, 1); g.fillRect(9, 49, 46, 1);
      pixText(g, 'HOCHWASSER', 32, 37, 1, '#1A1A1A', 'center');
      pixText(g, 'GESPERRT', 32, 43, 1, '#B3261E', 'center');
      /* Riegel mit Kette */
      g.fillStyle = '#B3261E'; g.fillRect(48, 24, 10, 4); g.fillStyle = '#2A2E33'; g.fillRect(56, 22, 3, 8);
      for (var k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#141414' : '#FDC506'; g.fillRect(k * 8, 54, 8, 7); }
      [[5, 5], [56, 5], [5, 56], [56, 56]].forEach(function (p) { rivet(g, p[0], p[1]); });
      noise(g, rg, 160, ['#2A2E33', '#5A6A70', '#3A5A50'], 0.35);
      g.fillStyle = 'rgba(70,110,90,0.35)'; for (var d = 0; d < 6; d++) g.fillRect(4 + d * 10 + rg() * 4, 61, 3, 3);
    });
    /* Krötentor: bemooster Fels mit Schleim, öffnet sich nur, wenn die Kröte kommt */
    T.Q = texCanvas(function (g, rg) {
      g.fillStyle = '#3A3A2A'; g.fillRect(0, 0, TS, TS);
      noise(g, rg, 900, ['#24241A', '#4E5236', '#2E3A1E', '#5A5A40'], 0.85);
      g.fillStyle = 'rgba(90,150,50,0.55)'; for (var i = 0; i < 26; i++) { var mx = Math.floor(rg() * TS), my = Math.floor(rg() * 20); g.fillRect(mx, my, 3 + Math.floor(rg() * 5), 2 + Math.floor(rg() * 3)); }
      g.fillStyle = 'rgba(160,220,90,0.55)'; for (var d = 0; d < 9; d++) { var dx = Math.floor(rg() * TS), dl = 8 + Math.floor(rg() * 26); g.fillRect(dx, 10, 2, dl); g.fillRect(dx - 1, 10 + dl, 4, 3); }
      g.fillStyle = '#1A1C12'; g.fillRect(0, 60, TS, 4);
    });
    /* Pumpenschalter: Schalttafel mit großem Handrad und Anzeige (aus = rot, an = grün) */
    function pumpTex(on) {
      return texCanvas(function (g, rg) {
        g.drawImage(texToCanvas(T.M), 0, 0);
        g.fillStyle = '#2E4A5A'; g.fillRect(8, 6, 48, 52); g.fillStyle = '#3E6274'; g.fillRect(10, 8, 44, 48);
        pixText(g, 'PUMPE', 32, 10, 1, '#FDC506', 'center');
        g.beginPath(); g.arc(32, 36, 12, 0, TAU); g.lineWidth = 3; g.strokeStyle = on ? '#3BE06A' : '#E5322D'; g.stroke();
        for (var k = 0; k < 6; k++) { var a = k / 6 * TAU + (on ? 0.5 : 0); g.beginPath(); g.moveTo(32, 36); g.lineTo(32 + Math.cos(a) * 12, 36 + Math.sin(a) * 12); g.lineWidth = 2; g.stroke(); }
        g.fillStyle = '#C9CED6'; g.beginPath(); g.arc(32, 36, 3, 0, TAU); g.fill();
        g.fillStyle = '#111'; g.fillRect(14, 18, 12, 6); g.fillStyle = on ? '#3BE06A' : '#E5322D'; g.fillRect(15, 19, on ? 10 : 3, 4);
        g.fillStyle = on ? '#3BE06A' : '#5A1410'; g.beginPath(); g.arc(47, 21, 3, 0, TAU); g.fill();
        pixText(g, on ? 'AN' : 'AUS', 32, 51, 1, on ? '#3BE06A' : '#FF7A6B', 'center');
        noise(g, rg, 80, ['#1A2A30', '#7A5030'], 0.4);
      });
    }
    T.N = pumpTex(false); T.N2 = pumpTex(true);
    /* Sicherungskasten: grauer Kasten mit Blitz und Hebel (an = Strom im Wasser) */
    function fuseTex(on) {
      return texCanvas(function (g, rg) {
        g.drawImage(texToCanvas(T.W), 0, 0);
        g.fillStyle = '#5E646C'; g.fillRect(12, 6, 40, 52); g.fillStyle = '#7A828C'; g.fillRect(14, 8, 36, 48);
        g.fillStyle = '#FDC506'; g.beginPath(); g.moveTo(14, 8); g.lineTo(30, 8); g.lineTo(26, 16); g.lineTo(14, 16); g.fill();
        g.fillStyle = '#111'; g.beginPath(); g.moveTo(22, 9); g.lineTo(18, 13); g.lineTo(21, 13); g.lineTo(19, 16); g.lineTo(24, 11); g.lineTo(21, 11); g.closePath(); g.fill();
        for (var k = 0; k < 4; k++) { g.fillStyle = '#2A2D32'; g.fillRect(17 + k * 8, 20, 5, 10); g.fillStyle = on ? '#E9A800' : '#555'; g.fillRect(18 + k * 8, on ? 21 : 25, 3, 4); }
        g.fillStyle = '#1A1A1A'; g.fillRect(29, 34, 6, 18);
        g.save(); g.translate(32, 48); g.rotate(on ? -0.6 : 0.6); g.fillStyle = '#C9CED6'; g.fillRect(-2, -16, 4, 16); g.fillStyle = on ? '#E5322D' : '#3BE06A'; g.beginPath(); g.arc(0, -17, 4, 0, TAU); g.fill(); g.restore();
        g.fillStyle = on ? '#7FD3FF' : '#333'; g.beginPath(); g.arc(44, 40, 3, 0, TAU); g.fill();
        noise(g, rg, 80, ['#2A2E33', '#7A5030'], 0.4);
      });
    }
    T.O = fuseTex(true); T.O2 = fuseTex(false);
    /* Türrahmen (Seitenwand neben Türen) */
    T.J = texCanvas(function (g, rg) {
      g.fillStyle = '#3C4148'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#545B63'; g.fillRect(8, 0, 48, TS);
      for (var y = 4; y < TS; y += 14) rivet(g, 30, y);
      noise(g, rg, 120, ['#22262B', '#6E757E'], 0.4);
    });
    /* Ausgangsschalter: aus / an */
    function lever(on) {
      return texCanvas(function (g) {
        g.drawImage(texToCanvas(T.K), 0, 0);
        g.fillStyle = '#3C4148'; g.fillRect(14, 10, 36, 44); g.fillStyle = '#5E656E'; g.fillRect(16, 12, 32, 40);
        g.fillStyle = on ? '#3BE06A' : '#E5322D'; g.beginPath(); g.arc(32, 18, 4, 0, TAU); g.fill();
        g.fillStyle = '#1A1A1A'; g.fillRect(29, 26, 6, 22);
        g.save(); g.translate(32, 44); g.rotate(on ? 0.7 : -0.7); g.fillStyle = '#C9CED6'; g.fillRect(-2, -18, 4, 18); g.fillStyle = '#E5322D'; g.beginPath(); g.arc(0, -19, 4, 0, TAU); g.fill(); g.restore();
        pixText(g, on ? 'AUF' : 'AB', 32, 55, 1, '#FDC506', 'center');
      });
    }
    T.X = lever(false); T.X2 = lever(true);
    /* Poster (Insider) auf Backstein */
    var POSTERS = [
      function (g) { g.fillStyle = '#F1E9D2'; g.fillRect(10, 6, 44, 50); pixText(g, 'MITARB.', 32, 9, 1, '#222', 'center'); pixText(g, 'D.MONATS', 32, 15, 1, '#222', 'center'); g.fillStyle = '#FDC506'; g.beginPath(); g.arc(32, 32, 9, 0, TAU); g.fill(); g.fillStyle = '#3A2410'; g.fillRect(28, 30, 2, 2); g.fillRect(34, 30, 2, 2); g.fillRect(29, 35, 6, 1); pixText(g, 'SPRÜCHE-', 32, 44, 1, '#B3261E', 'center'); pixText(g, 'KLOPFER', 32, 50, 1, '#B3261E', 'center'); },
      function (g) { g.fillStyle = '#1A1A1A'; g.fillRect(8, 10, 48, 40); g.fillStyle = '#FDC506'; g.fillRect(10, 12, 44, 36); pixText(g, 'GLÜCK', 32, 18, 2, '#1A1A1A', 'center'); pixText(g, 'AUF!', 32, 32, 2, '#1A1A1A', 'center'); },
      function (g) { pixText(g, 'DIE', 32, 14, 2, '#F2F2F2', 'center'); pixText(g, 'MASCHINE', 32, 27, 1, '#3BE06A', 'center'); pixText(g, 'WAR HIER', 32, 36, 1, '#F2F2F2', 'center'); g.strokeStyle = '#FF8AD8'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 48); g.lineTo(54, 44); g.stroke(); },
      function (g) { g.fillStyle = '#F1E9D2'; g.fillRect(9, 8, 46, 48); g.fillStyle = '#E5322D'; g.fillRect(9, 8, 46, 10); pixText(g, 'ACHTUNG', 32, 11, 1, '#FFF', 'center'); art.wasp && (function () { g.save(); g.translate(32, 33); g.scale(0.35, 0.35); art.wasp(g, 0.3); g.restore(); })(); pixText(g, 'HELM AUF!', 32, 47, 1, '#222', 'center'); },
      function (g) { g.fillStyle = '#F1E9D2'; g.fillRect(10, 6, 44, 50); pixText(g, 'GESUCHT', 32, 9, 1, '#222', 'center'); g.fillStyle = '#FDC506'; g.beginPath(); g.arc(32, 28, 9, 0, TAU); g.fill();
        /* müdes Gesicht: schwere Lider, Augenringe, Gähnen, Zzz */
        g.fillStyle = '#FFF'; g.fillRect(26, 25, 4, 3); g.fillRect(34, 25, 4, 3);
        g.fillStyle = '#111'; g.fillRect(27, 27, 2, 1); g.fillRect(35, 27, 2, 1);
        g.fillStyle = '#C99400'; g.fillRect(25, 24, 6, 2); g.fillRect(33, 24, 6, 2);
        g.fillStyle = '#9A6FA0'; g.fillRect(26, 29, 4, 1); g.fillRect(34, 29, 4, 1);
        g.fillStyle = '#5A1A10'; g.beginPath(); g.ellipse(32, 33.5, 2.2, 2.6, 0, 0, TAU); g.fill();
        pixText(g, 'Z', 44, 22, 1, '#2F7BFF'); pixText(g, 'Z', 48, 17, 1, '#2F7BFF');
        pixText(g, 'ALLES-', 32, 42, 1, '#222', 'center'); pixText(g, 'MACHER', 32, 48, 1, '#222', 'center'); },
      /* 2. Sohle: Schild „Baden verboten!“ und Gummienten-Rennen */
      function (g) { g.fillStyle = '#F2F2F2'; g.fillRect(8, 10, 48, 42); g.strokeStyle = '#E5322D'; g.lineWidth = 3; g.strokeRect(9.5, 11.5, 45, 39); pixText(g, 'BADEN', 32, 15, 2, '#E5322D', 'center'); pixText(g, 'VERBOTEN!', 32, 30, 1, '#E5322D', 'center'); g.strokeStyle = '#2F7BFF'; g.lineWidth = 2; g.beginPath(); for (var w = 0; w < 4; w++) { g.moveTo(14 + w * 9, 44); g.quadraticCurveTo(18 + w * 9, 40, 22 + w * 9, 44); } g.stroke(); },
      function (g) { g.fillStyle = '#F1E9D2'; g.fillRect(9, 6, 46, 50); pixText(g, 'ENTEN-', 32, 9, 1, '#222', 'center'); pixText(g, 'RENNEN', 32, 15, 1, '#222', 'center'); g.fillStyle = '#FDC506'; g.beginPath(); g.ellipse(30, 34, 10, 6, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(37, 27, 5, 0, TAU); g.fill(); g.fillStyle = '#FF7A1A'; g.fillRect(41, 27, 5, 2); g.fillStyle = '#111'; g.fillRect(38, 25, 1, 1); pixText(g, 'SIEGER:', 32, 43, 1, '#222', 'center'); pixText(g, 'SPRÜCHEKL.', 32, 49, 1, '#B3261E', 'center'); }
    ];
    T.posters = POSTERS.map(function (draw) { return texCanvas(function (g) { g.drawImage(texToCanvas(T.B), 0, 0); draw(g); }); });
    /* Geheimwände: gleiche Wand, aber mit feinem Riss */
    T.secret = {};
    ['W', 'B', 'M', '#', 'T', 'H', 'Z', 'V', 'E', 'N', 'O'].forEach(function (k) {
      T.secret[k] = texCanvas(function (g) {
        g.drawImage(texToCanvas(T[k]), 0, 0);
        g.strokeStyle = 'rgba(10,8,6,0.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(30, 6); g.lineTo(33, 18); g.lineTo(29, 30); g.lineTo(34, 41); g.lineTo(31, 56); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(31, 6); g.lineTo(34, 18); g.lineTo(30, 30); g.stroke();
      });
    });

    /* Böden und Decken */
    var F = {};
    F.erde = texCanvas(function (g, rg) { g.fillStyle = '#3A3028'; g.fillRect(0, 0, TS, TS); noise(g, rg, 1100, ['#241D18', '#4E4236', '#1A1612', '#5A4C3E'], 0.8); });
    F.fels = texCanvas(function (g, rg) { g.fillStyle = '#2C2622'; g.fillRect(0, 0, TS, TS); noise(g, rg, 900, ['#1A1613', '#3A322C', '#45392F'], 0.8); g.fillStyle = '#4A3218'; g.fillRect(0, 28, TS, 8); g.fillStyle = '#6B4A26'; g.fillRect(0, 29, TS, 2); });
    F.fliese = texCanvas(function (g, rg) { g.fillStyle = '#5E6A66'; g.fillRect(0, 0, TS, TS); for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var d = Math.floor(rg() * 14); g.fillStyle = (x + y) % 2 ? 'rgb(' + (150 + d) + ',' + (160 + d) + ',' + (154 + d) + ')' : 'rgb(' + (120 + d) + ',' + (130 + d) + ',' + (126 + d) + ')'; g.fillRect(x * 4, y * 4, 3, 3); } noise(g, rg, 120, ['#3A3020'], 0.4); });
    F.beton = texCanvas(function (g, rg) { g.fillStyle = '#5A5856'; g.fillRect(0, 0, TS, TS); noise(g, rg, 1200, ['#4A4846', '#6A6866', '#3E3C3A'], 0.6); g.fillStyle = '#44423F'; g.fillRect(0, 0, TS, 1); g.fillRect(0, 0, 1, TS); });
    F.dielen = texCanvas(function (g, rg) { for (var i = 0; i < 8; i++) { var d = Math.floor(rg() * 20) - 10; g.fillStyle = 'rgb(' + (96 + d) + ',' + (64 + d) + ',' + (36 + d) + ')'; g.fillRect(0, i * 8, TS, 8); g.fillStyle = '#2E1C0A'; g.fillRect(0, i * 8, TS, 1); g.fillRect(Math.floor(rg() * 60), i * 8, 1, 8); } });
    F.balken = texCanvas(function (g, rg) { g.fillStyle = '#2A1E12'; g.fillRect(0, 0, TS, TS); g.fillStyle = '#6B4A26'; g.fillRect(0, 0, 14, TS); g.fillRect(32, 0, 14, TS); g.fillStyle = '#4A3218'; g.fillRect(13, 0, 1, TS); g.fillRect(45, 0, 1, TS); noise(g, rg, 200, ['#1A1208'], 0.5); });
    F.gitter = texCanvas(function (g) { g.fillStyle = '#16181B'; g.fillRect(0, 0, TS, TS); g.fillStyle = '#4A5058'; for (var i = 0; i < TS; i += 8) { g.fillRect(i, 0, 2, TS); g.fillRect(0, i, TS, 2); } });
    F.streifen = texCanvas(function (g, rg) { g.drawImage(texToCanvas(F.beton), 0, 0); g.fillStyle = '#C9A100'; g.fillRect(28, 0, 8, TS); noise(g, rg, 80, ['#3A3020'], 0.6); });
    F.platte = texCanvas(function (g, rg) { g.fillStyle = '#4A4E54'; g.fillRect(0, 0, TS, TS); g.fillStyle = '#565B62'; g.fillRect(1, 1, 30, 30); g.fillRect(33, 33, 30, 30); g.fillStyle = '#3E4247'; g.fillRect(33, 1, 30, 30); g.fillRect(1, 33, 30, 30); for (var i = 0; i < 30; i++) { g.fillStyle = '#6A7078'; g.fillRect(4 + (i % 6) * 4, 4 + Math.floor(i / 6) * 5, 2, 1); } noise(g, rg, 200, ['#2A2E33', '#7A5030'], 0.4); });
    F.traeger = texCanvas(function (g) { g.fillStyle = '#141619'; g.fillRect(0, 0, TS, TS); g.fillStyle = '#3C4148'; g.fillRect(0, 26, TS, 12); g.fillStyle = '#2A2E33'; g.fillRect(0, 31, TS, 2); g.fillStyle = '#E9A800'; g.fillRect(26, 0, 12, TS); g.fillStyle = '#7A5800'; g.fillRect(31, 0, 2, TS); });
    /* 3. Sohle: Kohlegrus, Gummiband des Förderers (Querleisten laufen entlang v), Schildkappen an der Decke */
    F.kohle = texCanvas(function (g, rg) { g.fillStyle = '#16151A'; g.fillRect(0, 0, TS, TS); noise(g, rg, 1300, ['#0A0A0C', '#2A2A30', '#3A3A44', '#26201A'], 0.85); g.fillStyle = 'rgba(180,180,210,0.35)'; for (var i = 0; i < 30; i++) g.fillRect(Math.floor(rg() * TS), Math.floor(rg() * TS), 1, 1); });
    F.band = texCanvas(function (g, rg) {
      g.fillStyle = '#1C1C1F'; g.fillRect(0, 0, TS, TS);
      for (var y = 0; y < TS; y += 8) { g.fillStyle = '#3A3B40'; g.fillRect(6, y, 52, 3); g.fillStyle = '#0C0C0E'; g.fillRect(6, y + 3, 52, 1); }
      g.fillStyle = '#5E646C'; g.fillRect(0, 0, 5, TS); g.fillRect(59, 0, 5, TS);
      g.fillStyle = '#FDC506'; for (var k = 0; k < TS; k += 16) { g.fillRect(1, k, 3, 8); g.fillRect(60, k, 3, 8); }
      noise(g, rg, 200, ['#2A2A30', '#26201A'], 0.6);
    });
    F.schild = texCanvas(function (g, rg) { g.fillStyle = '#2A2D32'; g.fillRect(0, 0, TS, TS); g.fillStyle = '#3E434A'; g.fillRect(2, 0, 28, TS); g.fillRect(34, 0, 28, TS); g.fillStyle = '#141619'; g.fillRect(30, 0, 4, TS); [8, 40].forEach(function (y) { rivet(g, 6, y); rivet(g, 24, y); rivet(g, 38, y); rivet(g, 56, y); }); noise(g, rg, 260, ['#1A1A1A', '#6A4A2A'], 0.5); });
    /* 2. Sohle: Grubenwasser (knietief, hell genug um den Boden zu ahnen), tiefes Wasser (dunkel), Schlamm */
    F.wasser = texCanvas(function (g, rg) { g.fillStyle = '#1E4A50'; g.fillRect(0, 0, TS, TS); noise(g, rg, 500, ['#163A40', '#2A6066', '#3E5A44'], 0.7); g.strokeStyle = 'rgba(170,230,235,0.35)'; g.lineWidth = 1; for (var i = 0; i < 7; i++) { var y = Math.floor(rg() * TS), x = Math.floor(rg() * 40); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 2, x + 12 + rg() * 10, y); g.stroke(); } });
    F.tief = texCanvas(function (g, rg) { g.fillStyle = '#0A1E2A'; g.fillRect(0, 0, TS, TS); noise(g, rg, 400, ['#06141C', '#123040'], 0.7); g.strokeStyle = 'rgba(120,190,210,0.3)'; g.lineWidth = 1; for (var i = 0; i < 6; i++) { var y = Math.floor(rg() * TS), x = Math.floor(rg() * 40); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 7, y - 2, x + 14 + rg() * 10, y); g.stroke(); } });
    F.schlamm = texCanvas(function (g, rg) { g.fillStyle = '#2E3020'; g.fillRect(0, 0, TS, TS); noise(g, rg, 1100, ['#1E2014', '#3E4428', '#4A5230', '#24281A'], 0.8); g.fillStyle = 'rgba(120,170,70,0.3)'; for (var i = 0; i < 12; i++) g.fillRect(Math.floor(rg() * TS), Math.floor(rg() * TS), 4, 2); });
    T.flats = F;
    return T;
  }
  /* Textur zurück in eine Leinwand (zum Weiterzeichnen) */
  function texToCanvas(tex) {
    var c = document.createElement('canvas'); c.width = TS; c.height = TS;
    var g = c.getContext('2d'), id = g.createImageData(TS, TS);
    new Uint32Array(id.data.buffer).set(tex);
    g.putImageData(id, 0, 0);
    return c;
  }
