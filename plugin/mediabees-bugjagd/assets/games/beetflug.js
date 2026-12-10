/* Spiel 20: Beetflug (Sammeln und Abliefern im Schrebergarten) */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  var art = MBArcade.art;
  var LIVES = 3, CAP = 12;
  var BEE_SPEED = 300, BEE_R = 17, WASP_R = 14;
  /* Ablauf in Sekunden: Sonntagmorgen, Grillnachmittag, Gewitter, dann Zugaben alle STEP Sekunden */
  var T_GRILL = 10, STEP = 20, T_STORM = 70, T_EXTRA = 130;
  var CHAIN_GAP = 1.6;
  /* Im Stock darf man nur kurz bleiben, dann schmeißen die Wächterinnen einen raus */
  var HIVE_MAX = 3, HIVE_BAN = 3;
  var SAY_KICK = ['Raus an die Arbeit!', 'Hier wird nicht gefaulenzt!', 'Der Stock ist kein Wartezimmer!', 'Feierabend gibt’s erst nach Schichtende!'];
  var FLOWER_COLORS = ['#FF7EB6', '#B98CFF', '#FFFFFF', '#FF9F5A', '#7EC8FF'];
  var ITEMS = {
    pollen: { val: 10, fill: 1, r: 13 },
    bluete: { val: 15, fill: 1, r: 17 },
    pracht: { val: 40, fill: 2, r: 22, life: 6.5 },
    tropfen: { val: 10, fill: 1, r: 12, life: 7 },
    gelee: { r: 16, life: 7 },
    herz: { r: 15, life: 5.5 }
  };
  var SAY_DELIVER = ['Ab ins Glas!', 'Sicher im Stock!', 'Honig gebunkert!', 'Der Stock sagt danke.', 'Wieder was fürs Frühstücksbrot.'];
  var SAY_WASP = ['Gestochen!', 'Die Gelb-Schwarz AG schlägt zu!', 'Wespen-Überfall!', 'Nektar geklaut!'];
  var SAY_MOWER = ['Rasenmäher!', 'Opa hat dich nicht gesehen!', 'Sonntagsruhe? Nicht bei Opa.'];
  var SAY_PRACHT = ['Preisverdächtig!', 'Prachtstück!', 'Erster Platz im Blumenkorso!'];
  var KEYMAP = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', W: 'u', s: 'd', S: 'd', a: 'l', A: 'l', d: 'r', D: 'r' };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function multFor(chain) { return chain >= 12 ? 5 : chain >= 8 ? 4 : chain >= 5 ? 3 : chain >= 3 ? 2 : 1; }
  function levelAt(t) {
    if (t < T_GRILL) return 0;
    if (t < T_STORM) return 1 + Math.floor((t - T_GRILL) / STEP);
    if (t < T_EXTRA) return 4 + Math.floor((t - T_STORM) / STEP);
    return 7 + Math.floor((t - T_EXTRA) / STEP);
  }
  function waspsFor(l) { return l <= 0 ? 0 : Math.min(7, Math.ceil(l * 0.6)); }
  function phaseName(l) { return l <= 0 ? 'Sonntagmorgen' : l < 4 ? 'Grillnachmittag' : l < 7 ? 'Gewitter' : 'Zugabe ' + (l - 6); }

  /* ---------- Zeichnungen (Mitte x, y; r = Größe) ---------- */
  function glow(g, x, y, r, rgb, a) {
    var gl = g.createRadialGradient(x, y, r * 0.15, x, y, r);
    gl.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gl.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function drawPollen(g, x, y, r, t) {
    r *= 1 + Math.sin(t / 170) * 0.08;
    glow(g, x, y, r * 2.2, '253,197,6', 0.45);
    g.fillStyle = '#E9A800';
    for (var i = 0; i < 9; i++) { var a = i / 9 * TAU + t / 900; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.3, 0, TAU); g.fill(); }
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#FDC506'; g.fill();
    g.lineWidth = r * 0.14; g.strokeStyle = '#111'; g.stroke();
    g.beginPath(); g.arc(x - r * 0.35, y - r * 0.38, r * 0.22, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill();
  }
  function drawBluete(g, x, y, r, rot, col) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.lineWidth = r * 0.1; g.strokeStyle = '#111';
    for (var i = 0; i < 5; i++) {
      g.save(); g.rotate(i / 5 * TAU);
      g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.5, r * 0.32, 0, 0, TAU);
      g.fillStyle = col; g.fill(); g.stroke(); g.restore();
    }
    g.beginPath(); g.arc(0, 0, r * 0.34, 0, TAU); g.fillStyle = '#FDC506'; g.fill(); g.stroke();
    g.beginPath(); g.arc(-r * 0.1, -r * 0.1, r * 0.1, 0, TAU); g.fillStyle = '#fff'; g.fill();
    g.restore();
  }
  function drawPracht(g, x, y, r, t) {
    glow(g, x, y, r * 2.3, '255,200,60', 0.5 + Math.sin(t / 140) * 0.15);
    g.save(); g.translate(x, y); g.rotate(t / 2400);
    g.lineWidth = r * 0.06; g.strokeStyle = '#111';
    for (var i = 0; i < 14; i++) {
      g.save(); g.rotate(i / 14 * TAU);
      g.beginPath(); g.moveTo(r * 0.3, -r * 0.13); g.quadraticCurveTo(r * 0.95, -r * 0.24, r * 1.08, 0); g.quadraticCurveTo(r * 0.95, r * 0.24, r * 0.3, r * 0.13); g.closePath();
      g.fillStyle = i % 2 ? '#FFB703' : '#FFD60A'; g.fill(); g.stroke(); g.restore();
    }
    g.beginPath(); g.arc(0, 0, r * 0.44, 0, TAU); g.fillStyle = '#5A3510'; g.fill(); g.stroke();
    g.fillStyle = '#8A5A22';
    for (var j = 0; j < 9; j++) { var a = j * 2.4, d = r * 0.12 * (1 + j % 3); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.05, 0, TAU); g.fill(); }
    g.restore();
  }
  function drawTropfen(g, x, y, r) {
    g.beginPath(); g.moveTo(x, y - r * 1.3);
    g.bezierCurveTo(x + r * 0.9, y - r * 0.2, x + r, y + r * 0.9, x, y + r);
    g.bezierCurveTo(x - r, y + r * 0.9, x - r * 0.9, y - r * 0.2, x, y - r * 1.3);
    g.fillStyle = '#F2A900'; g.fill(); g.lineWidth = r * 0.15; g.strokeStyle = '#111'; g.stroke();
    g.beginPath(); g.ellipse(x - r * 0.35, y + r * 0.1, r * 0.18, r * 0.35, 0.3, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
  }
  function drawGelee(g, x, y, r, t) {
    glow(g, x, y, r * 2.4, '255,255,255', 0.35 + Math.sin(t / 120) * 0.12);
    g.lineJoin = 'round';
    art.rrect(g, x - r * 0.75, y - r * 0.55, r * 1.5, r * 1.45, r * 0.3); g.fillStyle = '#FFF6D6'; g.fill(); g.lineWidth = r * 0.12; g.strokeStyle = '#111'; g.stroke();
    art.rrect(g, x - r * 0.88, y - r * 0.88, r * 1.76, r * 0.42, r * 0.12); g.fillStyle = '#FDC506'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - r * 0.45, y + r * 0.5); g.lineTo(x - r * 0.45, y + r * 0.02); g.lineTo(x - r * 0.2, y + r * 0.24);
    g.lineTo(x, y - r * 0.12); g.lineTo(x + r * 0.2, y + r * 0.24); g.lineTo(x + r * 0.45, y + r * 0.02); g.lineTo(x + r * 0.45, y + r * 0.5); g.closePath();
    g.fillStyle = '#E9A800'; g.fill(); g.lineWidth = r * 0.08; g.stroke();
  }
  function drawHeart(g, x, y, r) {
    g.beginPath(); g.moveTo(x, y + r * 0.9);
    g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.15, x, y - r * 0.4);
    g.bezierCurveTo(x + r * 0.6, y - r * 1.15, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
    g.fillStyle = '#FF5A4A'; g.fill(); g.lineWidth = Math.max(1, r * 0.14); g.strokeStyle = '#111'; g.stroke();
    g.beginPath(); g.arc(x - r * 0.45, y - r * 0.35, r * 0.17, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
  }
  function drawHive(g, x, y, bump) {
    g.save(); g.translate(x, y); g.scale(1 + bump * 0.14, 1 - bump * 0.08);
    g.lineJoin = 'round'; g.lineWidth = 2.5; g.strokeStyle = '#111';
    g.beginPath(); g.ellipse(0, 36, 42, 8, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fill();
    g.fillStyle = '#5A3A1E'; g.fillRect(-30, 24, 6, 12); g.fillRect(24, 24, 6, 12);
    art.rrect(g, -32, -2, 64, 28, 3); g.fillStyle = '#E9A83A'; g.fill(); g.stroke();
    art.rrect(g, -32, -28, 64, 27, 3); g.fillStyle = '#F2BE55'; g.fill(); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(-12, -18, 24, 4); g.fillRect(-12, 5, 24, 4);
    g.beginPath(); g.moveTo(-41, -27); g.lineTo(0, -47); g.lineTo(41, -27); g.closePath(); g.fillStyle = '#B5562B'; g.fill(); g.stroke();
    art.rrect(g, -14, 15, 28, 6, 2); g.fillStyle = '#2A1A0A'; g.fill();
    g.beginPath(); g.moveTo(-20, 24); g.lineTo(20, 24); g.lineTo(27, 30); g.lineTo(-27, 30); g.closePath(); g.fillStyle = '#C98A3A'; g.fill(); g.stroke();
    g.restore();
  }
  function drawMower(g, x, y, dir, h, t) {
    g.save(); g.translate(x, y); g.scale(dir * h / 70, h / 70);
    g.lineJoin = 'round';
    g.beginPath(); g.ellipse(-4, 8, 66, 36, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fill();
    g.save(); g.translate(34, 0); g.rotate(t / 35);
    g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fillStyle = '#6B7076'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#111'; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-21, 0); g.lineTo(21, 0); g.moveTo(0, -21); g.lineTo(0, 21); g.stroke();
    g.restore();
    g.fillStyle = '#1A1A1A';
    [[-36, -33], [-36, 24], [18, -33], [18, 24]].forEach(function (p) { art.rrect(g, p[0], p[1], 20, 10, 3); g.fill(); });
    art.rrect(g, -66, -21, 24, 42, 6); g.fillStyle = '#4C8A3A'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5;
    for (var i = -14; i <= 14; i += 7) { g.beginPath(); g.moveTo(-62, i); g.lineTo(-46, i); g.stroke(); }
    art.rrect(g, -46, -26, 84, 52, 12); g.fillStyle = '#D9332B'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke();
    art.rrect(g, 10, -19, 26, 38, 8); g.fillStyle = '#B8261F'; g.fill(); g.stroke();
    g.beginPath(); g.arc(-14, 0, 18, 0, TAU); g.fillStyle = '#E8C77A'; g.fill(); g.stroke();
    g.beginPath(); g.arc(-14, 0, 9.5, 0, TAU); g.fillStyle = '#D6B060'; g.fill(); g.strokeStyle = '#7A3B1C'; g.lineWidth = 3.5; g.stroke();
    g.restore();
  }
  function drawWarn(g, x, y, dir, on) {
    g.save(); g.translate(x, y); g.scale(dir, 1);
    g.globalAlpha = on ? 1 : 0.45;
    g.beginPath(); g.moveTo(-16, -24); g.lineTo(18, 0); g.lineTo(-16, 24); g.closePath();
    g.fillStyle = '#FF4A3D'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke();
    g.beginPath(); g.moveTo(-36, -24); g.lineTo(-2, 0); g.lineTo(-36, 24); g.closePath();
    g.fillStyle = '#FDC506'; g.fill(); g.stroke();
    g.restore();
  }
  function drawWeb(g, x, y, r) {
    g.save(); g.translate(x, y); g.strokeStyle = 'rgba(240,244,248,0.6)'; g.lineWidth = 1.4;
    for (var i = 0; i < 8; i++) { var a = i / 8 * TAU + 0.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    for (var k = 1; k <= 4; k++) {
      var rr = r * k / 4.4; g.beginPath();
      for (var j = 0; j <= 8; j++) { var b = j / 8 * TAU + 0.2, sag = j % 2 ? 0.9 : 1; g[j ? 'lineTo' : 'moveTo'](Math.cos(b) * rr * sag, Math.sin(b) * rr * sag); }
      g.stroke();
    }
    g.fillStyle = '#111';
    g.beginPath(); g.arc(r * 0.2, -r * 0.12, 4.2, 0, TAU); g.fill();
    g.beginPath(); g.arc(r * 0.2, -r * 0.12 - 5.5, 2.8, 0, TAU); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 1;
    for (var l = 0; l < 4; l++) { var la = -0.9 + l * 0.6; g.beginPath(); g.moveTo(r * 0.2, -r * 0.12); g.lineTo(r * 0.2 + Math.cos(la) * 9, -r * 0.12 + Math.sin(la) * 9); g.moveTo(r * 0.2, -r * 0.12); g.lineTo(r * 0.2 - Math.cos(la) * 9, -r * 0.12 + Math.sin(la) * 9); g.stroke(); }
    g.restore();
  }
  function drawObstacle(g, o, rr) {
    g.lineJoin = 'round';
    if (o.kind === 'laube') {
      g.fillStyle = 'rgba(0,0,0,0.25)'; art.rrect(g, o.x + 8, o.y + 10, o.w, o.h, 6); g.fill();
      art.rrect(g, o.x, o.y, o.w, o.h, 6); g.fillStyle = '#8C5A35'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
      for (var i = 1; i < 6; i++) { if (i === 3) continue; g.beginPath(); g.moveTo(o.x + 5, o.y + o.h * i / 6); g.lineTo(o.x + o.w - 5, o.y + o.h * i / 6); g.stroke(); }
      g.strokeStyle = '#5A3A1E'; g.lineWidth = 7; g.beginPath(); g.moveTo(o.x + 6, o.y + o.h / 2); g.lineTo(o.x + o.w - 6, o.y + o.h / 2); g.stroke();
      art.rrect(g, o.x + o.w * 0.7, o.y + o.h * 0.14, 18, 18, 3); g.fillStyle = '#A23A2A'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke();
    } else if (o.kind === 'hecke') {
      g.fillStyle = 'rgba(0,0,0,0.25)'; art.rrect(g, o.x + 6, o.y + 9, o.w, o.h, o.h / 2); g.fill();
      art.rrect(g, o.x, o.y, o.w, o.h, o.h / 2); g.fillStyle = '#2E6B2A'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke();
      for (var j = 0; j < o.w / 14; j++) {
        var bx = o.x + 10 + rr() * (o.w - 20), by = o.y + 8 + rr() * (o.h - 16);
        g.beginPath(); g.arc(bx, by, 6 + rr() * 6, 0, TAU); g.fillStyle = rr() < 0.5 ? '#3C8A35' : '#4FA043'; g.fill();
      }
    } else if (o.kind === 'tonne') {
      g.beginPath(); g.ellipse(o.x + 6, o.y + 8, o.r, o.r, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fill();
      g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.fillStyle = '#3F6E91'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke();
      g.beginPath(); g.arc(o.x, o.y, o.r * 0.78, 0, TAU); g.fillStyle = '#26516F'; g.fill();
      g.beginPath(); g.arc(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.3, 3.4, 4.6); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.stroke();
    } else if (o.kind === 'grill') {
      g.beginPath(); g.ellipse(o.x + 6, o.y + 8, o.r, o.r, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fill();
      g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.fillStyle = '#222'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke();
      glow(g, o.x, o.y, o.r * 0.9, '255,110,40', 0.55);
      g.strokeStyle = '#9A9A9A'; g.lineWidth = 2;
      for (var k = -3; k <= 3; k++) { var off = k * o.r * 0.24, hw = Math.sqrt(Math.max(0, o.r * o.r * 0.8 - off * off)); g.beginPath(); g.moveTo(o.x - hw, o.y + off); g.lineTo(o.x + hw, o.y + off); g.stroke(); }
      g.fillStyle = '#C0392B'; art.rrect(g, o.x - 12, o.y - 6, 24, 8, 4); g.fill();
      g.fillStyle = '#B5651D'; art.rrect(g, o.x - 8, o.y + 6, 18, 7, 3); g.fill();
    } else if (o.kind === 'zwerg') {
      g.beginPath(); g.ellipse(o.x + 4, o.y + 6, o.r, o.r * 0.8, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fill();
      g.beginPath(); g.arc(o.x, o.y + 3, o.r, 0, TAU); g.fillStyle = '#F3F3F3'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#111'; g.stroke();
      g.beginPath(); g.arc(o.x, o.y - 2, o.r * 0.78, 0, TAU); g.fillStyle = '#D9332B'; g.fill(); g.stroke();
      g.beginPath(); g.arc(o.x - o.r * 0.25, o.y - o.r * 0.35, o.r * 0.22, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill();
    }
  }

  MBArcade.register({
    id: 'beetflug',
    title: 'Beetflug',
    duration: 0,
    startText: 'Sammel Nektar im Schrebergarten und bring ihn zum Bienenstock. Erst im Stock zählt er! Erwischt dich vorher eine Wespe oder der Rasenmäher, ist alles im Honigmagen weg.',
    help: {
      controls: [
        { icons: ['kbd:Maus'], text: 'Maus bewegen, die Biene fliegt hinterher. Kein Klick nötig', kb: true },
        { icons: ['kbd:Pfeiltasten', 'kbd:WASD'], text: 'Fliegen', kb: true },
        { icons: ['tap'], text: 'Finger aufs Feld legen und halten, die Biene fliegt hin. Loslassen = schweben', touch: true },
        { icons: ['kbd:Esc'], text: 'Pause', kb: true }
      ],
      legend: [
        { draw: function (g) { drawPollen(g, 23, 23, 9, 0); }, text: 'Pollen', val: '+10' },
        { draw: function (g) { drawBluete(g, 23, 23, 15, 0.3, '#FF7EB6'); }, text: 'Blüte', val: '+15' },
        { draw: function (g) { drawPracht(g, 23, 23, 15, 0); }, text: 'Prachtblume, kurz offen', val: '+40' },
        { draw: function (g) {
          g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(23, 23, 18, 0, TAU); g.stroke();
          g.strokeStyle = '#FDC506'; g.lineCap = 'round'; g.beginPath(); g.arc(23, 23, 18, -Math.PI / 2, Math.PI * 0.8); g.stroke(); g.lineCap = 'butt';
          g.translate(24, 24); g.scale(0.42, 0.42); art.bee(g, 0.5);
        }, text: 'Ring = Honigmagen. Erst im Stock zählt er, volle Ladung doppelt', val: '×2' },
        { draw: function (g) {
          g.lineWidth = 3; g.setLineDash([5, 4]); g.strokeStyle = 'rgba(253,197,6,0.8)'; g.beginPath(); g.arc(23, 23, 16, 0, TAU); g.stroke(); g.setLineDash([]);
          g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = '#FF5A4A'; g.beginPath(); g.arc(23, 23, 20, -Math.PI / 2, Math.PI * 0.4); g.stroke(); g.lineCap = 'butt';
          art.rrect(g, 15, 15, 16, 15, 3); g.fillStyle = '#F2B233'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.stroke();
        }, text: 'Im Stock nur kurz verschnaufen, sonst schmeißen dich die Wächterinnen raus', val: 'max. ' + HIVE_MAX + ' s', minus: true },
        { draw: function (g) { drawGelee(g, 23, 25, 13, 0); }, text: 'Gelée Royale: Turbo', val: '5 s' },
        { draw: function (g) { g.font = '900 17px Poppins, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#FDC506'; g.fillText('×3', 23, 29); }, text: 'Schnell hintereinander sammeln = Kette', val: '×2–5' },
        { draw: function (g) { g.translate(25, 24); g.scale(0.5, 0.5); art.wasp(g, 0.3); }, text: 'Wespe oder Rasenmäher: Magen leer', val: '−1 ♥', minus: true },
        { draw: function (g) { drawHeart(g, 23, 24, 12); }, text: 'Extra-Leben, jede Minute, schnell weg', val: '+1 ♥' }
      ]
    },
    cta: { path: 'kontakt/', text: 'Soll eure Website auch so aufblühen? Sprich uns an.' },
    stats: function (s) {
      var m = Math.floor(s.time / 60), sec = s.time % 60;
      var t = s.loads + (s.loads === 1 ? ' Ladung' : ' Ladungen') + ' abgeliefert';
      if (s.full) t += ', davon ' + s.full + ' volle';
      return t + '. Beste Ladung: ' + s.best + '. Zeit im Garten: ' + m + ':' + (sec < 10 ? '0' : '') + sec + '.';
    },

    mount: function (ctx) {
      var cv = document.createElement('canvas');
      cv.className = 'mb4-canvas';
      cv.setAttribute('aria-hidden', 'true');
      ctx.screen.appendChild(cv);
      var g = cv.getContext('2d');
      var fog = document.createElement('canvas'), fg = fog.getContext('2d');
      var dpr = 1, cssW = 0, cssH = 0, k = 1, ox = 0, oy = 0, bg = null;
      var L = null, st = null, raf = 0, idleRaf = 0;
      var ptr = { active: false, id: null, x: 0, y: 0 };
      var keys = { u: false, d: false, l: false, r: false };

      /* ---------- Garten anlegen (Weltkoordinaten) ---------- */
      function layout(asp) {
        var W, H, por = asp < 0.95;
        if (por) { W = 600; H = Math.round(clamp(600 / asp, 820, 1080)); }
        else { H = 640; W = Math.round(clamp(640 * asp, 820, 1180)); }
        var o = { W: W, H: H, por: por, obs: [], webs: [], beds: [] };
        if (por) {
          o.lane = { y: Math.round(H * 0.42), h: 118 };
          o.hive = { x: W / 2, y: H - 84, r: 74 };
          o.obs.push({ k: 'rect', kind: 'laube', x: 24, y: 26, w: 150, h: 110 });
          o.obs.push({ k: 'rect', kind: 'hecke', x: W - 214, y: 40, w: 190, h: 42 });
          o.obs.push({ k: 'circ', kind: 'zwerg', x: 120, y: o.lane.y - 62, r: 14 });
          o.obs.push({ k: 'circ', kind: 'tonne', x: 62, y: H - 74, r: 32 });
          o.obs.push({ k: 'circ', kind: 'grill', x: W - 66, y: H - 96, r: 30 });
          o.webs.push({ x: 24 + 150 + 4, y: 26 + 110 + 4, r: 34 }, { x: W - 214 - 6, y: 61, r: 32 });
          o.beds.push({ x: 220, y: o.lane.y - 150, w: 300, h: 48 });
          var by = o.lane.y + o.lane.h + 56;
          o.beds.push({ x: 36, y: by, w: 170, h: 46 }, { x: W - 206, y: by, w: 170, h: 46 });
        } else {
          o.lane = { y: 256, h: 104 };
          o.hive = { x: W / 2, y: H - 80, r: 72 };
          o.obs.push({ k: 'rect', kind: 'laube', x: 30, y: 28, w: 190, h: 124 });
          o.obs.push({ k: 'rect', kind: 'hecke', x: W - 270, y: 36, w: 240, h: 46 });
          o.obs.push({ k: 'circ', kind: 'zwerg', x: W - 190, y: 160, r: 15 });
          o.obs.push({ k: 'circ', kind: 'tonne', x: 74, y: H - 76, r: 34 });
          o.obs.push({ k: 'circ', kind: 'grill', x: W - 82, y: H - 86, r: 32 });
          o.webs.push({ x: 30 + 190 + 4, y: 28 + 124 + 4, r: 38 }, { x: W - 270 - 6, y: 59, r: 34 });
          o.beds.push({ x: 290, y: 140, w: W - 640, h: 52 });
          var bw = Math.min(220, W / 2 - 250);
          o.beds.push({ x: 150, y: 430, w: bw, h: 50 }, { x: W - 150 - bw, y: 430, w: bw, h: 50 });
        }
        return o;
      }

      function blocked(x, y, m) {
        for (var i = 0; i < L.obs.length; i++) {
          var o = L.obs[i];
          if (o.k === 'rect') { if (x > o.x - m && x < o.x + o.w + m && y > o.y - m && y < o.y + o.h + m) return true; }
          else if (dist(x, y, o.x, o.y) < o.r + m) return true;
        }
        return false;
      }
      function inLane(y, m) { return y > L.lane.y - m && y < L.lane.y + L.lane.h + m; }

      function freeSpot(allowLane) {
        for (var tries = 0; tries < 80; tries++) {
          var x = rnd(34, L.W - 34), y = rnd(40, L.H - 30);
          if (!allowLane && inLane(y, 22)) continue;
          if (dist(x, y, L.hive.x, L.hive.y) < L.hive.r + 30) continue;
          if (blocked(x, y, 26)) continue;
          var bad = false;
          L.webs.forEach(function (w) { if (dist(x, y, w.x, w.y) < w.r + 24) bad = true; });
          st.items.forEach(function (it) { if (dist(x, y, it.x, it.y) < 46) bad = true; });
          if (bad || dist(x, y, st.bee.x, st.bee.y) < 110) continue;
          return { x: x, y: y };
        }
        return null;
      }

      function spawnItem(type, at) {
        var p = at || freeSpot(Math.random() < (st.lvl <= 0 ? 0.3 : 0.15));
        if (!p) return null;
        var it = { type: type, x: p.x, y: p.y, born: st.time, c: pick(FLOWER_COLORS), rot: rnd(0, TAU) };
        st.items.push(it);
        return it;
      }

      function fresh() {
        st = {
          on: false, paused: false, dead: false, deadT: 0, t: 0, time: 0, last: 0,
          score: 0, lives: LIVES, lvl: -1, moved: false,
          bee: { x: L.hive.x, y: L.hive.y - L.hive.r - 24, vx: 0, vy: 0, face: 1 },
          mag: { fill: 0, pts: 0 }, chain: 0, chainT: -99, inv: 0, stuck: 0, webCool: 0, turbo: 0,
          items: [], wasps: [], parts: [], pops: [], drops: [],
          mow: { state: 'idle', t: 2, dir: 1, x: 0, speed: 0, trail: 0, beep: 0 },
          rain: { on: false, t: 0, next: 99, amt: 0, bolt: 0, boltT: 2 },
          nextPracht: 9, nextGelee: 16, nextHeart: 60, respawn: 0, waspCool: 0, smoke: 0,
          loads: 0, full: 0, best: 0, lost: 0, fullSaid: -9, hiveBump: 0, hiveT: 0, hiveWarn: false, ban: 0
        };
        for (var i = 0; i < 7; i++) spawnItem(i % 3 === 0 ? 'bluete' : 'pollen');
      }

      /* ---------- Hintergrund einmal vorzeichnen ---------- */
      function paintBg() {
        bg = document.createElement('canvas');
        bg.width = Math.max(1, Math.round(L.W * k * dpr)); bg.height = Math.max(1, Math.round(L.H * k * dpr));
        var x = bg.getContext('2d');
        x.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        var r = art.rng(L.W * 7 + L.H);
        var sw = 60;
        for (var i = 0; i * sw < L.W; i++) { x.fillStyle = i % 2 ? '#5FA845' : '#67B24B'; x.fillRect(i * sw, 0, sw + 1, L.H); }
        for (var j = 0; j < L.W * L.H / 2600; j++) {
          var gx = r() * L.W, gy = r() * L.H;
          x.strokeStyle = r() < 0.5 ? 'rgba(40,90,30,0.35)' : 'rgba(150,210,110,0.35)'; x.lineWidth = 1.5; x.lineCap = 'round';
          x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx - 2, gy - 6); x.moveTo(gx + 2, gy); x.lineTo(gx + 4, gy - 7); x.stroke();
        }
        /* Kiesweg vom Stock zur Mähbahn und Plattenkreis um den Stock */
        var ln = L.lane, hv = L.hive;
        x.fillStyle = '#D8C7A0';
        x.fillRect(hv.x - 28, ln.y + ln.h, 56, hv.y - (ln.y + ln.h));
        x.beginPath(); x.arc(hv.x, hv.y, hv.r * 0.82, 0, TAU); x.fill();
        x.fillStyle = 'rgba(120,100,70,0.35)';
        for (var s = 0; s < 120; s++) {
          var px = hv.x - 26 + r() * 52, py = ln.y + ln.h + r() * (hv.y - ln.y - ln.h);
          x.beginPath(); x.arc(px, py, 1.5 + r() * 1.5, 0, TAU); x.fill();
        }
        x.strokeStyle = 'rgba(120,100,70,0.45)'; x.lineWidth = 2;
        x.beginPath(); x.arc(hv.x, hv.y, hv.r * 0.82, 0, TAU); x.stroke();
        x.beginPath(); x.arc(hv.x, hv.y, hv.r * 0.45, 0, TAU); x.stroke();
        /* Beete mit Salat und Kohl */
        L.beds.forEach(function (b) {
          if (b.w < 40) return;
          x.fillStyle = 'rgba(0,0,0,0.2)'; art.rrect(x, b.x + 4, b.y + 6, b.w, b.h, 8); x.fill();
          art.rrect(x, b.x, b.y, b.w, b.h, 8); x.fillStyle = '#7A4E2C'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#4A2E18'; x.stroke();
          for (var p = 22; p < b.w - 10; p += 30) {
            for (var q = 0; q < 2; q++) {
              var cx = b.x + p + (q ? 12 : 0), cy = b.y + b.h * (q ? 0.68 : 0.32);
              x.fillStyle = q ? '#7DC062' : '#5DA84A';
              for (var l = 0; l < 5; l++) { var a = l / 5 * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, 5.5, 0, TAU); x.fill(); }
              x.fillStyle = '#A9DB8C'; x.beginPath(); x.arc(cx, cy, 3.5, 0, TAU); x.fill();
            }
          }
        });
        /* Mähbahn: hohes Gras mit Rasenkante */
        x.fillStyle = '#3F8A33'; x.fillRect(0, ln.y, L.W, ln.h);
        for (var tf = 0; tf < L.W / 6; tf++) {
          var tx = r() * L.W, ty = ln.y + 10 + r() * (ln.h - 20);
          x.strokeStyle = r() < 0.5 ? '#2F6E26' : '#57A646'; x.lineWidth = 2; x.lineCap = 'round';
          x.beginPath(); x.moveTo(tx, ty + 6); x.lineTo(tx - 4, ty - 8); x.moveTo(tx + 2, ty + 6); x.lineTo(tx + 3, ty - 10); x.moveTo(tx + 4, ty + 6); x.lineTo(tx + 9, ty - 6); x.stroke();
        }
        for (var e = 0; e < L.W; e += 24) {
          x.fillStyle = '#E6E0D0'; x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1;
          art.rrect(x, e + 2, ln.y - 5, 20, 8, 2); x.fill(); x.stroke();
          art.rrect(x, e + 2, ln.y + ln.h - 3, 20, 8, 2); x.fill(); x.stroke();
        }
        L.obs.forEach(function (o) { drawObstacle(x, o, r); });
        L.webs.forEach(function (w) { drawWeb(x, w.x, w.y, w.r); });
      }

      function resize() {
        var rc = cv.getBoundingClientRect();
        if (!rc.width || !rc.height) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2, 2400 / rc.width);
        cssW = rc.width; cssH = rc.height;
        cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
        fog.width = Math.max(1, Math.ceil(cv.width / 2)); fog.height = Math.max(1, Math.ceil(cv.height / 2));
        if (!st || !st.on) { L = layout(cssW / cssH); fresh(); }
        k = Math.min(cssW / L.W, cssH / L.H);
        ox = (cssW - L.W * k) / 2; oy = (cssH - L.H * k) / 2;
        paintBg();
        render();
      }

      /* ---------- Effekte ---------- */
      function sx(x) { return ox + x * k; }
      function sy(y) { return oy + y * k; }
      function burst(x, y, colors, n, speed, grav) {
        if (ctx.reduce) n = Math.ceil(n / 2);
        for (var i = 0; i < n; i++) {
          var a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.8);
          st.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.35 + Math.random() * 0.45, size: 2.5 + Math.random() * 3.5, c: colors[i % colors.length], g: grav || 0 });
        }
      }
      function pop(x, y, text, color, big) { st.pops.push({ x: x, y: y, text: text, t0: st.t, color: color || '#FDC506', big: !!big }); }

      /* ---------- Sammeln, Abliefern, Treffer ---------- */
      function collect(it) {
        var def = ITEMS[it.type], b = st.bee;
        if (it.type === 'gelee') {
          st.turbo = 5;
          ctx.fx.text(sx(it.x), sy(it.y) - 20, 'Gelée Royale! Turbo!', '#FFFFFF', 22);
          ctx.fx.ring(sx(it.x), sy(it.y), '#FFFFFF', 70 * k, 5, 500);
          ctx.tone(300, 1200, 0.3, 'triangle', 0.05);
          return true;
        }
        if (it.type === 'herz') {
          st.lives = Math.min(LIVES, st.lives + 1);
          ctx.fx.text(sx(it.x), sy(it.y) - 20, '+1 Leben!', '#FF7A6B', 24);
          ctx.fx.ring(sx(it.x), sy(it.y), '#FF5A4A', 70 * k, 5, 500);
          ctx.tone(523, 1047, 0.2, 'sine', 0.06); ctx.tone(659, 1319, 0.2, 'sine', 0.05, 0.1);
          return true;
        }
        if (st.mag.fill >= CAP) {
          if (st.time - st.fullSaid > 1.6) { st.fullSaid = st.time; pop(b.x, b.y - 46, 'Voll!', '#FF9F1C'); ctx.say('Magen voll! Ab zum Stock, volle Ladung zählt doppelt.'); }
          return false;
        }
        st.chain = st.time - st.chainT < CHAIN_GAP ? st.chain + 1 : 1;
        st.chainT = st.time;
        var mult = multFor(st.chain), pts = def.val * mult;
        st.mag.fill = Math.min(CAP, st.mag.fill + def.fill);
        st.mag.pts += pts;
        pop(it.x, it.y - 10, '+' + pts, mult > 1 ? '#FFE680' : '#FDC506', mult > 2);
        burst(it.x, it.y, ['#FDC506', '#FFE680', '#FFFFFF'], 10, 160);
        var c = Math.min(st.chain, 12);
        ctx.tone(520 + c * 40, 780 + c * 40, 0.07, 'triangle', 0.045);
        if (st.chain === 3 || st.chain === 5 || st.chain === 8 || st.chain === 12) {
          ctx.fx.text(sx(b.x), sy(b.y) - 50 * k, 'Kette ×' + mult + '!', '#FFE680', 20 + mult * 2);
        }
        if (it.type === 'pracht') {
          ctx.fx.boom(sx(it.x), sy(it.y), '#FFD60A', '253,197,6', 0.8);
          ctx.fx.text(sx(it.x), sy(it.y) - 30, pick(SAY_PRACHT), '#FFE680', 24);
          ctx.tone(659, 1319, 0.18, 'triangle', 0.06); ctx.tone(988, 1568, 0.18, 'triangle', 0.05, 0.08);
        } else {
          ctx.fx.ring(sx(it.x), sy(it.y), '#FDC506', 30 * k, 3, 300);
        }
        if (st.mag.fill >= CAP) {
          ctx.fx.text(sx(b.x), sy(b.y) - 60 * k, 'Magen voll!', '#FF9F1C', 24);
          ctx.say('Ab zum Stock! Volle Ladung zählt doppelt.');
          st.fullSaid = st.time;
          ctx.tone(660, 990, 0.15, 'square', 0.03, 0.05);
        }
        return true;
      }

      function deliver() {
        var hv = L.hive, full = st.mag.fill >= CAP;
        var gain = st.mag.pts * (full ? 2 : 1);
        st.score += gain; st.loads++; if (full) st.full++;
        st.best = Math.max(st.best, gain);
        st.mag.fill = 0; st.mag.pts = 0;
        st.hiveBump = 1;
        ctx.setScore(st.score);
        ctx.fx.boom(sx(hv.x), sy(hv.y), '#FDC506', '253,197,6', full ? 1.2 : 0.7);
        ctx.fx.text(sx(hv.x), sy(hv.y) - 70 * k, '+' + gain, '#FFE680', full ? 34 : 28);
        if (full) { ctx.fx.banner('Volle Ladung! ×2', '#FDC506'); ctx.say(pick(SAY_DELIVER)); }
        else ctx.say(pick(SAY_DELIVER));
        burst(hv.x, hv.y - 10, ['#FDC506', '#FFE680', '#FFFFFF', '#F2A900'], full ? 30 : 18, 260, 300);
        ctx.tone(523, 1047, 0.12, 'triangle', 0.06); ctx.tone(659, 1319, 0.12, 'triangle', 0.05, 0.08); ctx.tone(784, 1568, 0.18, 'triangle', 0.05, 0.16);
        if (full) ctx.tone(1047, 2093, 0.25, 'triangle', 0.05, 0.26);
      }

      function stick(w) {
        st.stuck = 0.9; st.chain = 0;
        pop(st.bee.x, st.bee.y - 40, 'Klebt!', '#E6EEF5');
        ctx.say(pick(['Spinnennetz! Kurz festgeklebt.', 'Klebt! Die Spinne freut sich.']));
        ctx.fx.ring(sx(w.x), sy(w.y), '#E6EEF5', w.r * 1.6 * k, 3, 400);
        ctx.tone(220, 150, 0.25, 'sine', 0.06);
      }

      function hit(kind, fromX, fromY) {
        if (st.inv > 0 || st.dead) return;
        var b = st.bee;
        st.lives--;
        var lost = st.mag.pts, drops = Math.min(4, Math.ceil(st.mag.fill / 3));
        st.lost += lost;
        st.mag.fill = 0; st.mag.pts = 0; st.chain = 0;
        st.inv = 2.2;
        var ax = b.x - fromX, ay = b.y - fromY, al = Math.sqrt(ax * ax + ay * ay) || 1;
        if (kind === 'maeher') { ax = 0; ay = b.y < L.lane.y + L.lane.h / 2 ? -1 : 1; al = 1; }
        b.vx = ax / al * 460; b.vy = ay / al * 460;
        for (var i = 0; i < drops; i++) {
          var a = rnd(0, TAU), d = rnd(40, 80), px = clamp(b.x + Math.cos(a) * d, 30, L.W - 30), py = clamp(b.y + Math.sin(a) * d, 30, L.H - 30);
          if (!blocked(px, py, 14)) { var it = spawnItem('tropfen', { x: px, y: py }); if (it) it.born = st.time + i * 0.05; }
        }
        ctx.fx.boom(sx(b.x), sy(b.y), '#FF5A4A', '255,74,61', 1);
        ctx.fx.text(sx(b.x), sy(b.y) - 40 * k, kind === 'wespe' ? pick(SAY_WASP) : pick(SAY_MOWER), '#FF7A6B', 24);
        if (lost > 0) pop(b.x, b.y + 46, '−' + lost + ' weg', '#FF7A6B');
        burst(b.x, b.y, ['#FF5A4A', '#FFFFFF', '#FDC506'], 22, 260);
        ctx.tone(300, 70, 0.4, 'sawtooth', 0.07);
        if (st.lives <= 0) {
          st.dead = true; st.deadT = st.t;
          ctx.fx.banner('Feierabend!', '#FF7A6B');
          ctx.say('Alle Leben weg. Ab in die Laube.');
        } else if (st.lives === 1) {
          ctx.say('Nur noch 1 Leben!');
        } else {
          ctx.say('Noch ' + st.lives + ' Leben');
        }
      }

      /* ---------- Phasen ---------- */
      function announce(l) {
        if (l === 0) { ctx.fx.banner('Sonntagmorgen', '#FDC506'); ctx.say('Ganz in Ruhe warm werden. Sammeln, dann ab zum Stock!'); return; }
        if (l === 1) { ctx.fx.banner('Grillnachmittag!', '#FF9F5A'); ctx.say('Opa mäht, und die Wespen riechen den Nektar.'); }
        else if (l < 4) { ctx.fx.banner('Mehr Wespen!', '#FF9F5A'); ctx.say('Der Grill lockt die ganze Nachbarschaft an.'); }
        else if (l === 4) { ctx.fx.banner('Gewitter!', '#9FD3FF'); ctx.say('Platzregen: Nur in deiner Nähe siehst du noch was.'); st.rain.next = 1.2; }
        else if (l < 7) { ctx.fx.banner('Es schüttet!', '#9FD3FF'); ctx.say('Noch mehr Wespen suchen Schutz im Garten.'); }
        else { ctx.fx.banner('Zugabe ' + (l - 6) + '!', '#FDC506'); ctx.say(waspsFor(l) >= 7 ? 'Jetzt wird es richtig eng!' : 'Der ganze Verein ist im Garten!'); }
        ctx.fx.flash('253,197,6', 0.35);
        ctx.tone(392, 784, 0.2, 'triangle', 0.05);
      }

      /* ---------- Bewegung ---------- */
      function pushOut(e, r) {
        for (var i = 0; i < L.obs.length; i++) {
          var o = L.obs[i], dx, dy, d, vn;
          if (o.k === 'rect') {
            var cx = clamp(e.x, o.x, o.x + o.w), cy = clamp(e.y, o.y, o.y + o.h);
            dx = e.x - cx; dy = e.y - cy; d = Math.sqrt(dx * dx + dy * dy);
            if (d >= r) continue;
            if (d < 0.001) {
              var l = e.x - o.x, rr = o.x + o.w - e.x, t = e.y - o.y, bb = o.y + o.h - e.y, m = Math.min(l, rr, t, bb);
              if (m === l) e.x = o.x - r; else if (m === rr) e.x = o.x + o.w + r; else if (m === t) e.y = o.y - r; else e.y = o.y + o.h + r;
              continue;
            }
            e.x = cx + dx / d * r; e.y = cy + dy / d * r;
          } else {
            dx = e.x - o.x; dy = e.y - o.y; d = Math.sqrt(dx * dx + dy * dy) || 0.001;
            var rr2 = o.r + r;
            if (d >= rr2) continue;
            e.x = o.x + dx / d * rr2; e.y = o.y + dy / d * rr2;
            d = d / rr2 * rr2;
          }
          vn = (e.vx * dx + e.vy * dy) / (Math.sqrt(dx * dx + dy * dy) || 1);
          if (vn < 0) { var n = Math.sqrt(dx * dx + dy * dy) || 1; e.vx -= vn * dx / n; e.vy -= vn * dy / n; }
        }
        e.x = clamp(e.x, r, L.W - r); e.y = clamp(e.y, r, L.H - r);
      }

      function moveBee(dt) {
        var b = st.bee;
        var heavy = 1 - 0.18 * (st.mag.fill / CAP);
        var sp = BEE_SPEED * heavy * (st.turbo > 0 ? 1.45 : 1) * (1 - 0.15 * st.rain.amt);
        var dx = 0, dy = 0;
        var kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
        if (kx || ky) { var n = Math.sqrt(kx * kx + ky * ky); dx = kx / n * sp; dy = ky / n * sp; st.moved = true; }
        else if (ptr.active) {
          var vx = ptr.x - b.x, vy = ptr.y - b.y, len = Math.sqrt(vx * vx + vy * vy);
          if (len > 4) { var f = Math.min(1, len / 70); dx = vx / len * sp * f; dy = vy / len * sp * f; }
        }
        if (st.stuck > 0) { st.stuck -= dt; dx *= 0.06; dy *= 0.06; if (st.stuck <= 0) st.webCool = 1.8; }
        else st.webCool = Math.max(0, st.webCool - dt);
        var a = Math.min(1, dt * 10);
        b.vx += (dx - b.vx) * a; b.vy += (dy - b.vy) * a;
        b.x += b.vx * dt; b.y += b.vy * dt;
        pushOut(b, BEE_R);
        if (Math.abs(b.vx) > 25) b.face = b.vx > 0 ? 1 : -1;
        if (st.stuck <= 0 && st.webCool <= 0) {
          for (var i = 0; i < L.webs.length; i++) { var w = L.webs[i]; if (dist(b.x, b.y, w.x, w.y) < w.r * 0.8) { stick(w); break; } }
        }
        if (st.turbo > 0 && Math.random() < 0.6) st.parts.push({ x: b.x - b.face * 14, y: b.y + rnd(-6, 6), vx: -b.vx * 0.2, vy: -b.vy * 0.2, t: 0, life: 0.4, size: 3, c: 'rgba(255,255,255,0.8)', g: 0 });
      }

      function updItems(dt) {
        var b = st.bee;
        for (var i = st.items.length - 1; i >= 0; i--) {
          var it = st.items[i], def = ITEMS[it.type];
          if (def.life && st.time - it.born > def.life) {
            burst(it.x, it.y, ['rgba(255,255,255,0.7)', 'rgba(255,230,128,0.6)'], 8, 90);
            st.items.splice(i, 1); continue;
          }
          var d = dist(b.x, b.y, it.x, it.y);
          var canTake = !def.val || st.mag.fill < CAP;
          if (st.turbo > 0 && canTake && d < 110 && d > 1) { it.x += (b.x - it.x) * Math.min(1, dt * 6); it.y += (b.y - it.y) * Math.min(1, dt * 6); }
          if (!st.dead && d < BEE_R + def.r * 0.8 && st.time >= it.born) {
            if (collect(it)) st.items.splice(i, 1);
          }
        }
        var want = 7, have = 0;
        st.items.forEach(function (it) { if (it.type === 'pollen' || it.type === 'bluete') have++; });
        st.respawn -= dt;
        if (have < want && st.respawn <= 0) { spawnItem(Math.random() < 0.4 ? 'bluete' : 'pollen'); st.respawn = 0.5; }
        if (st.time >= st.nextPracht) {
          st.nextPracht = st.time + rnd(11, 15);
          var p = spawnItem('pracht');
          if (p) { ctx.fx.ring(sx(p.x), sy(p.y), '#FFD60A', 80 * k, 5, 600); ctx.fx.text(sx(p.x), sy(p.y) - 30, 'Prachtblume!', '#FFE680', 18); }
        }
        if (st.time >= st.nextGelee) {
          st.nextGelee = st.time + rnd(22, 30);
          if (!st.items.some(function (it) { return it.type === 'gelee'; })) spawnItem('gelee');
        }
        if (st.time >= st.nextHeart) {
          st.nextHeart += 60;
          if (st.lives < LIVES) {
            var h = spawnItem('herz');
            if (h) { ctx.say('Extra-Leben! Schnell, bevor es weg ist.'); ctx.fx.ring(sx(h.x), sy(h.y), '#FF5A4A', 80 * k, 5, 600); }
          }
        }
      }

      function spawnWasp() {
        var b = st.bee, best = null;
        for (var i = 0; i < 12; i++) {
          var side = Math.floor(Math.random() * 3), x, y;
          if (side === 0) { x = rnd(40, L.W - 40); y = WASP_R + 4; }
          else { x = side === 1 ? WASP_R + 4 : L.W - WASP_R - 4; y = rnd(30, L.H * 0.7); }
          if (blocked(x, y, WASP_R + 6)) continue;
          var d = dist(x, y, b.x, b.y);
          if (!best || d > best.d) best = { x: x, y: y, d: d };
          if (d > 300) break;
        }
        if (!best) return;
        st.wasps.push({ x: best.x, y: best.y, vx: 0, vy: 0, mode: 'wander', tx: L.W / 2, ty: L.H / 3, retarget: 0, cool: 1.5, chaseT: 0, alert: 0, ph: rnd(0, TAU) });
        ctx.fx.ring(sx(best.x), sy(best.y), '#FF4A3D', 60 * k, 4, 500);
        pop(best.x, best.y + 30, 'Wespe!', '#FF7A6B');
      }

      function updWasps(dt) {
        var b = st.bee, hv = L.hive, fr = st.mag.fill / CAP;
        st.waspCool -= dt;
        if (st.wasps.length < waspsFor(st.lvl) && st.waspCool <= 0) { spawnWasp(); st.waspCool = 2.5; }
        var beeSafe = st.ban <= 0 && dist(b.x, b.y, hv.x, hv.y) < hv.r;
        st.wasps.forEach(function (w, wi) {
          var d = dist(w.x, w.y, b.x, b.y);
          w.cool -= dt; w.alert = Math.max(0, w.alert - dt);
          if (w.mode === 'wander') {
            w.retarget -= dt;
            if (w.retarget <= 0 || dist(w.x, w.y, w.tx, w.ty) < 30) {
              for (var tr = 0; tr < 10; tr++) {
                w.tx = rnd(40, L.W - 40); w.ty = rnd(40, L.H - 40);
                if (dist(w.tx, w.ty, hv.x, hv.y) > hv.r + 70 && !blocked(w.tx, w.ty, 20)) break;
              }
              w.retarget = rnd(2, 4);
            }
            if (!st.dead && !beeSafe && st.inv <= 0 && w.cool <= 0 && d < 150 + fr * 230) {
              w.mode = 'chase'; w.chaseT = 2.4; w.alert = 0.7;
              ctx.tone(900, 1300, 0.08, 'square', 0.025);
            }
          } else {
            w.tx = b.x; w.ty = b.y; w.chaseT -= dt;
            if (w.chaseT <= 0 || beeSafe || st.inv > 0 || st.dead) { w.mode = 'wander'; w.cool = 3; w.retarget = 0; }
          }
          var sp = w.mode === 'chase' ? Math.min(265, 175 + st.lvl * 9) : 105 + st.lvl * 7;
          var vx = w.tx - w.x, vy = w.ty - w.y, len = Math.sqrt(vx * vx + vy * vy) || 1;
          var wob = Math.sin(st.time * 5 + w.ph) * 0.45;
          var ddx = (vx / len - vy / len * wob) * sp, ddy = (vy / len + vx / len * wob) * sp;
          var a = Math.min(1, dt * (w.mode === 'chase' ? 4 : 2.5));
          w.vx += (ddx - w.vx) * a; w.vy += (ddy - w.vy) * a;
          w.x += w.vx * dt; w.y += w.vy * dt;
          /* An den Stock trauen sich Wespen nicht */
          var hd = dist(w.x, w.y, hv.x, hv.y), keep = hv.r + 34;
          if (hd < keep) { var hx = (w.x - hv.x) / (hd || 1), hy = (w.y - hv.y) / (hd || 1); w.x = hv.x + hx * keep; w.y = hv.y + hy * keep; }
          for (var j = wi + 1; j < st.wasps.length; j++) {
            var o = st.wasps[j], od = dist(w.x, w.y, o.x, o.y);
            if (od < 34 && od > 0.01) { var px = (w.x - o.x) / od * (34 - od) / 2, py = (w.y - o.y) / od * (34 - od) / 2; w.x += px; w.y += py; o.x -= px; o.y -= py; }
          }
          pushOut(w, WASP_R);
          if (!st.dead && st.inv <= 0 && dist(w.x, w.y, b.x, b.y) < BEE_R + WASP_R - 4) { hit('wespe', w.x, w.y); w.mode = 'wander'; w.cool = 3; }
        });
      }

      function mowerLen() { return L.lane.h * 0.8 / 70 * 132; }
      function updMower(dt) {
        var m = st.mow, ln = L.lane;
        m.trail = Math.max(0, m.trail - dt * 0.4);
        if (st.lvl < 1) { m.state = 'idle'; m.t = 1.5; return; }
        var half = mowerLen() / 2;
        if (m.state === 'idle') {
          m.t -= dt;
          if (m.t <= 0) { m.state = 'warn'; m.t = 1.25; m.dir = Math.random() < 0.5 ? 1 : -1; m.beep = 0; }
        } else if (m.state === 'warn') {
          m.t -= dt; m.beep -= dt;
          if (m.beep <= 0) { m.beep = 0.3; ctx.tone(880, 880, 0.08, 'square', 0.03); }
          if (m.t <= 0) { m.state = 'drive'; m.x = m.dir > 0 ? -half : L.W + half; m.speed = Math.min(560, 250 + st.lvl * 28); ctx.tone(110, 90, 0.5, 'sawtooth', 0.04); }
        } else {
          m.x += m.dir * m.speed * dt;
          var front = m.x + m.dir * half * 0.5, cy = ln.y + ln.h / 2;
          for (var i = st.items.length - 1; i >= 0; i--) {
            var it = st.items[i];
            if (inLane(it.y, 0) && Math.abs(it.x - m.x) < half) {
              burst(it.x, it.y, ['#7DC062', '#A9DB8C', '#FFFFFF'], 8, 160);
              st.items.splice(i, 1);
            }
          }
          if (Math.random() < 0.9) st.parts.push({ x: m.x - m.dir * half * 0.9, y: cy + rnd(-20, 20), vx: -m.dir * rnd(60, 200), vy: rnd(-80, 80), t: 0, life: 0.6, size: rnd(2, 4), c: Math.random() < 0.5 ? '#7DC062' : '#4E9A3A', g: 0 });
          var b = st.bee;
          if (!st.dead && st.inv <= 0 && b.y > ln.y + ln.h * 0.1 - BEE_R * 0.6 && b.y < ln.y + ln.h * 0.9 + BEE_R * 0.6 && Math.abs(b.x - m.x) < half + BEE_R * 0.4) {
            hit('maeher', front, cy);
          }
          if ((m.dir > 0 && m.x - half > L.W) || (m.dir < 0 && m.x + half < 0)) {
            m.state = 'idle'; m.trail = 1;
            m.t = Math.max(1.2, 5.2 - st.lvl * 0.4) + rnd(0, 1.5);
          }
        }
      }

      function updRain(dt) {
        var r = st.rain;
        if (st.lvl >= 4 && !st.dead) {
          if (!r.on) {
            r.next -= dt;
            if (r.next <= 0) { r.on = true; r.t = 7 + Math.min(4, st.lvl - 4); ctx.say('Platzregen!'); ctx.tone(200, 80, 0.8, 'sawtooth', 0.03); }
          } else {
            r.t -= dt; r.boltT -= dt;
            if (r.boltT <= 0) { r.boltT = rnd(2.2, 4); r.bolt = 0.3; ctx.fx.flash('255,255,255', 0.6); ctx.tone(70, 40, 0.9, 'sawtooth', 0.05, 0.25); }
            if (r.t <= 0) { r.on = false; r.next = rnd(10, 14); ctx.say('Regen vorbei. Weiter geht’s!'); }
          }
        }
        r.amt += ((r.on && !st.dead ? 1 : 0) - r.amt) * Math.min(1, dt * 2.5);
        r.bolt = Math.max(0, r.bolt - dt);
        if (r.amt > 0.02) {
          while (st.drops.length < 140) st.drops.push({ x: rnd(-100, L.W), y: rnd(-40, L.H), s: rnd(0.7, 1.2) });
          st.drops.forEach(function (d) { d.y += 900 * d.s * dt; d.x += 220 * d.s * dt; if (d.y > L.H + 20) { d.y = rnd(-60, -10); d.x = rnd(-150, L.W); } });
        } else st.drops.length = 0;
      }

      /* Wer im Stock rumhängt, fliegt nach HIVE_MAX Sekunden raus und darf HIVE_BAN Sekunden nicht rein */
      function updHive(dt) {
        var b = st.bee, hv = L.hive, dx = b.x - hv.x, dy = b.y - hv.y, d = Math.sqrt(dx * dx + dy * dy);
        if (st.ban > 0) {
          st.ban -= dt;
          var wall = hv.r + BEE_R;
          if (d < wall) {
            if (d < 0.01) { dx = 0; dy = -1; d = 1; }
            b.x = hv.x + dx / d * wall; b.y = hv.y + dy / d * wall;
            var vn = (b.vx * dx + b.vy * dy) / d;
            if (vn < 0) { b.vx -= vn * dx / d; b.vy -= vn * dy / d; }
          }
          if (st.ban <= 0) { ctx.say('Der Stock ist wieder offen.'); ctx.tone(523, 784, 0.12, 'triangle', 0.04); }
          return;
        }
        if (d < hv.r) {
          st.hiveT += dt;
          if (!st.hiveWarn && st.hiveT > HIVE_MAX - 1.5) {
            st.hiveWarn = true;
            ctx.say('Die Wächterinnen gucken schon böse …');
            ctx.tone(440, 330, 0.15, 'square', 0.03);
          }
          if (st.hiveT >= HIVE_MAX) kickOut(dx, dy, d);
        } else {
          st.hiveT = Math.max(0, st.hiveT - dt * 1.5);
          if (st.hiveT <= 0) st.hiveWarn = false;
        }
      }
      function kickOut(dx, dy, d) {
        var b = st.bee, hv = L.hive;
        if (d < 8) { dx = 0; dy = -1; d = 1; }
        var nx = dx / d, ny = dy / d, wall = hv.r + BEE_R;
        b.x = hv.x + nx * wall; b.y = hv.y + ny * wall;
        b.vx = nx * 700; b.vy = ny * 700;
        st.ban = HIVE_BAN; st.hiveT = 0; st.hiveWarn = false; st.hiveBump = 1;
        st.chain = 0;
        ptr.active = false;
        ctx.fx.text(sx(hv.x), sy(hv.y) - 70 * k, pick(SAY_KICK), '#FF9F1C', 24);
        ctx.fx.shake(0.25, 6);
        ctx.fx.ring(sx(hv.x), sy(hv.y), '#FF9F1C', hv.r * 1.4 * k, 5, 450);
        ctx.say('Rausgeflogen! ' + HIVE_BAN + ' Sekunden Stock-Verbot.');
        burst(b.x, b.y, ['#FDC506', '#FFFFFF', '#FF9F1C'], 14, 220);
        ctx.tone(330, 110, 0.3, 'square', 0.05);
      }

      function update(dt) {
        st.t += dt * 1000;
        st.parts = st.parts.filter(function (p) {
          p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy = p.vy * 0.94 + (p.g || 0) * dt;
          if (p.grow) p.size += p.grow * dt;
          return p.t < p.life;
        });
        st.pops = st.pops.filter(function (p) { return st.t - p.t0 < 900; });
        st.hiveBump = Math.max(0, st.hiveBump - dt * 4);
        if (st.dead) { updRain(dt); return; }
        st.time += dt;
        var l = levelAt(st.time);
        if (l !== st.lvl) { st.lvl = l; announce(l); }
        st.inv = Math.max(0, st.inv - dt);
        st.turbo = Math.max(0, st.turbo - dt);
        if (st.chain && st.time - st.chainT > CHAIN_GAP) st.chain = 0;
        moveBee(dt);
        updItems(dt);
        updWasps(dt);
        updMower(dt);
        updRain(dt);
        var hv = L.hive;
        updHive(dt);
        if (st.ban <= 0 && st.mag.pts > 0 && dist(st.bee.x, st.bee.y, hv.x, hv.y) < hv.r * 0.9) deliver();
        /* Grillrauch ab dem Nachmittag */
        if (st.lvl >= 1) {
          st.smoke -= dt;
          var gr = null; L.obs.forEach(function (o) { if (o.kind === 'grill') gr = o; });
          if (gr && st.smoke <= 0) { st.smoke = 0.22; st.parts.push({ x: gr.x + rnd(-8, 8), y: gr.y - 4, vx: rnd(-10, 10), vy: -rnd(30, 50), t: 0, life: 1.6, size: 6, grow: 10, c: 'rgba(220,220,220,0.35)', g: 0 }); }
        }
      }

      /* ---------- Zeichnen ---------- */
      function world(ax, ay) { g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + ax), dpr * (oy + ay)); }
      function screenT() { g.setTransform(dpr, 0, 0, dpr, 0, 0); }

      function drawItem(it) {
        var def = ITEMS[it.type], t = st.t, age = st.time - it.born;
        if (age < 0) return;
        var p = Math.min(1, age * 5), sc = p < 1 ? 0.4 + 0.6 * p + Math.sin(p * Math.PI) * 0.25 : 1;
        var left = def.life ? 1 - age / def.life : 1;
        var blink = def.life && left < 0.3 && Math.floor(st.t / 110) % 2 === 0;
        var dim = def.val && st.mag.fill >= CAP;
        g.save(); g.translate(it.x, it.y + Math.sin(t / 300 + it.rot) * 1.5); g.scale(sc, sc);
        if (dim) g.globalAlpha = 0.5;
        if (!blink) {
          if (it.type === 'pollen') drawPollen(g, 0, 0, 9, t + it.rot * 300);
          else if (it.type === 'bluete') drawBluete(g, 0, 0, def.r, it.rot + Math.sin(t / 700 + it.rot) * 0.15, it.c);
          else if (it.type === 'pracht') drawPracht(g, 0, 0, def.r, t);
          else if (it.type === 'tropfen') drawTropfen(g, 0, 0, 10);
          else if (it.type === 'gelee') drawGelee(g, 0, 0, def.r, t);
          else if (it.type === 'herz') { var hp = 1 + Math.sin(t / 120) * 0.1; glow(g, 0, 0, 34, '255,90,74', 0.4); drawHeart(g, 0, 0, def.r * hp); }
        }
        g.restore();
        if (def.life) {
          g.beginPath(); g.arc(it.x, it.y, def.r + 11, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, left));
          g.strokeStyle = left < 0.3 ? '#FF7A6B' : 'rgba(255,240,180,0.9)'; g.lineWidth = 3.5; g.lineCap = 'round'; g.stroke(); g.lineCap = 'butt';
        }
      }

      function drawWasp(w) {
        var wing = Math.sin(st.t / 22 + w.ph);
        g.save(); g.translate(w.x, w.y + Math.sin(st.t / 200 + w.ph) * 3);
        if (w.mode === 'chase') glow(g, 0, 0, 36, '255,74,61', 0.35);
        g.scale((w.vx >= 0 ? 1 : -1) * 0.72, 0.72);
        art.wasp(g, wing);
        g.restore();
        if (w.alert > 0) {
          g.font = '900 26px Poppins, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
          g.lineWidth = 5; g.strokeStyle = '#111'; g.strokeText('!', w.x, w.y - 26); g.fillStyle = '#FF4A3D'; g.fillText('!', w.x, w.y - 26);
        }
      }

      function drawPlayer() {
        var b = st.bee, hv = L.hive, t = st.t;
        var fr = st.mag.fill / CAP, full = fr >= 1;
        if (st.dead) {
          var age = (st.t - st.deadT) / 1000;
          g.save(); g.globalAlpha = Math.max(0, 1 - age * 0.7);
          g.translate(b.x, b.y + age * 30); g.rotate(age * 5); g.scale(0.8, -0.8); art.bee(g, 0); g.restore();
          return;
        }
        g.beginPath(); g.ellipse(b.x + 4, b.y + 24, 14, 5, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fill();
        if (full) glow(g, b.x, b.y, 52, '255,159,28', 0.32 + Math.sin(t / 120) * 0.1);
        if (st.turbo > 0) glow(g, b.x, b.y, 46, '255,255,255', 0.35);
        g.lineWidth = 5; g.strokeStyle = 'rgba(17,17,17,0.35)'; g.beginPath(); g.arc(b.x, b.y, 31, 0, TAU); g.stroke();
        if (fr > 0) {
          g.strokeStyle = full ? (Math.floor(t / 160) % 2 ? '#FF9F1C' : '#FFE680') : '#FDC506';
          g.lineCap = 'round'; g.beginPath(); g.arc(b.x, b.y, 31, -Math.PI / 2, -Math.PI / 2 + TAU * fr); g.stroke(); g.lineCap = 'butt';
        }
        var blink = st.inv > 0 && Math.floor(t / 90) % 2 === 0;
        if (!blink) {
          g.save(); g.translate(b.x, b.y + Math.sin(t / 160) * 2);
          var ang = clamp(b.vy / 600, -0.35, 0.35);
          g.rotate(b.face > 0 ? ang : -ang);
          if (st.stuck > 0) g.rotate(Math.sin(t / 40) * 0.18);
          g.scale(b.face * 0.8, 0.8);
          art.bee(g, st.stuck > 0 ? 0.1 : Math.sin(t / 28));
          g.restore();
        }
        if (st.mag.pts > 0) {
          var txt = full ? st.mag.pts + ' ×2' : String(st.mag.pts);
          g.font = '800 15px Poppins, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
          g.lineWidth = 4; g.strokeStyle = 'rgba(17,17,17,0.85)'; g.strokeText(txt, b.x, b.y + 50);
          g.fillStyle = full ? '#FFB347' : '#FDC506'; g.fillText(txt, b.x, b.y + 50);
        }
        if (fr >= 0.75 && dist(b.x, b.y, hv.x, hv.y) > hv.r + 40) {
          var a = Math.atan2(hv.y - b.y, hv.x - b.x), pd = 44 + Math.sin(t / 120) * 4;
          g.save(); g.translate(b.x + Math.cos(a) * pd, b.y + Math.sin(a) * pd); g.rotate(a);
          g.beginPath(); g.moveTo(-6, -9); g.lineTo(6, 0); g.lineTo(-6, 9);
          g.lineWidth = 5; g.strokeStyle = '#111'; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
          g.lineWidth = 3; g.strokeStyle = full ? '#FF9F1C' : '#FDC506'; g.stroke(); g.lineCap = 'butt';
          g.restore();
        }
      }

      function pill(x, y, text, fs, color, align) {
        g.font = '800 ' + fs + 'px Poppins, sans-serif';
        var w = g.measureText(text).width + fs * 1.3, h = fs * 1.9;
        var x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
        art.rrect(g, x0, y, w, h, h / 2); g.fillStyle = 'rgba(17,17,17,0.72)'; g.fill();
        g.fillStyle = color || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(text, x0 + w / 2, y + h / 2 + 1); g.textBaseline = 'alphabetic';
        return h;
      }

      function render() {
        if (!st || !L) return;
        var t = st.t, ln = L.lane, hv = L.hive, m = st.mow;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = '#0F120E'; g.fillRect(0, 0, cv.width, cv.height);
        if (bg) g.drawImage(bg, Math.round(dpr * ox), Math.round(dpr * oy));
        world(0, 0);
        /* frisch gemähte Spur */
        if (m.state === 'drive') {
          var x0 = m.dir > 0 ? 0 : m.x, x1 = m.dir > 0 ? m.x : L.W;
          g.fillStyle = 'rgba(190,235,150,0.3)'; g.fillRect(x0, ln.y + 4, Math.max(0, x1 - x0), ln.h - 8);
        } else if (m.trail > 0) { g.fillStyle = 'rgba(190,235,150,' + (0.3 * m.trail) + ')'; g.fillRect(0, ln.y + 4, L.W, ln.h - 8); }
        if (m.state === 'warn') {
          var on = Math.floor(t / 150) % 2 === 0;
          if (on) { g.fillStyle = 'rgba(255,74,61,0.18)'; g.fillRect(0, ln.y, L.W, ln.h); }
          drawWarn(g, m.dir > 0 ? 40 : L.W - 40, ln.y + ln.h / 2, m.dir, on);
        }
        /* Abliefer-Zone */
        var pulse = st.mag.pts > 0 && st.ban <= 0 ? 0.5 + 0.5 * Math.sin(t / 180) : 0;
        if (pulse) glow(g, hv.x, hv.y, hv.r, '253,197,6', 0.15 + pulse * 0.15);
        g.save(); g.setLineDash([10, 9]); g.lineDashOffset = -t / 40; g.lineWidth = 3;
        if (st.ban > 0) {
          /* Stock-Verbot: roter Ring, der sich wieder schließt */
          glow(g, hv.x, hv.y, hv.r, '255,74,61', 0.18);
          g.strokeStyle = 'rgba(255,90,74,0.9)'; g.beginPath(); g.arc(hv.x, hv.y, hv.r, 0, TAU); g.stroke();
          g.setLineDash([]); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#FDC506';
          g.beginPath(); g.arc(hv.x, hv.y, hv.r + 8, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - st.ban / HIVE_BAN)); g.stroke();
        } else {
          g.strokeStyle = 'rgba(253,197,6,' + (0.5 + pulse * 0.45) + ')'; g.beginPath(); g.arc(hv.x, hv.y, hv.r, 0, TAU); g.stroke();
          if (st.hiveT > 0.4) {
            /* Wie lange man noch bleiben darf: Ring läuft ab, wird rot */
            var left = Math.max(0, 1 - st.hiveT / HIVE_MAX), warn = left < 0.5 && Math.floor(t / 120) % 2 === 0;
            g.setLineDash([]); g.lineWidth = 6; g.lineCap = 'round';
            g.strokeStyle = left < 0.5 ? (warn ? '#FFFFFF' : '#FF5A4A') : '#FF9F1C';
            g.beginPath(); g.arc(hv.x, hv.y, hv.r + 8, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.stroke();
          }
        }
        g.restore();
        st.items.forEach(drawItem);
        drawHive(g, hv.x, hv.y - 4, st.hiveBump);
        if (m.state === 'drive') drawMower(g, m.x, ln.y + ln.h / 2, m.dir, ln.h * 0.8, t);
        st.wasps.forEach(drawWasp);
        drawPlayer();
        st.parts.forEach(function (p) {
          g.globalAlpha = Math.max(0, 1 - p.t / p.life);
          g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill();
        });
        g.globalAlpha = 1;
        /* Punkte-Popups */
        g.textAlign = 'center'; g.lineJoin = 'round';
        st.pops.forEach(function (p) {
          var age = (st.t - p.t0) / 900, e = Math.min(1, age * 5);
          var sc = (p.big ? 1.3 : 1) * (e < 1 ? 0.5 + e * 0.7 : 1.2 - Math.min(0.2, (age - 0.2) * 0.4));
          g.save(); g.translate(p.x, p.y - age * 36); g.scale(sc, sc);
          g.globalAlpha = age > 0.6 ? Math.max(0, 1 - (age - 0.6) / 0.4) : 1;
          g.font = '800 20px Poppins, sans-serif';
          g.lineWidth = 4.5; g.strokeStyle = 'rgba(17,17,17,0.85)'; g.strokeText(p.text, 0, 0);
          g.fillStyle = p.color; g.fillText(p.text, 0, 0);
          g.restore();
        });
        g.globalAlpha = 1;
        /* Regen und Dunkelheit */
        var r = st.rain;
        if (r.amt > 0.02) {
          g.strokeStyle = 'rgba(190,215,255,' + (0.45 * r.amt) + ')'; g.lineWidth = 1.6; g.beginPath();
          st.drops.forEach(function (d) { g.moveTo(d.x, d.y); g.lineTo(d.x - 5 * d.s, d.y - 20 * d.s); });
          g.stroke();
          var dark = 0.86 * r.amt * (r.bolt > 0 ? 0.15 : 1);
          fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalCompositeOperation = 'source-over';
          fg.clearRect(0, 0, fog.width, fog.height);
          fg.fillStyle = 'rgba(6,10,20,' + dark + ')'; fg.fillRect(0, 0, fog.width, fog.height);
          fg.globalCompositeOperation = 'destination-out';
          var fs = dpr / 2;
          function hole(x, y, r0, r1) {
            var px = (ox + x * k) * fs, py = (oy + y * k) * fs, a0 = r0 * k * fs, a1 = r1 * k * fs;
            var gr = fg.createRadialGradient(px, py, a0, px, py, a1);
            gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
            fg.fillStyle = gr; fg.beginPath(); fg.arc(px, py, a1, 0, TAU); fg.fill();
          }
          hole(st.bee.x, st.bee.y, 90, 230);
          hole(hv.x, hv.y, 30, 120);
          fg.globalCompositeOperation = 'source-over';
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.drawImage(fog, 0, 0, cv.width, cv.height);
          world(0, 0);
          /* Wespenaugen leuchten im Dunkeln */
          g.fillStyle = 'rgba(255,90,60,' + (0.9 * r.amt) + ')';
          st.wasps.forEach(function (w) { var f = w.vx >= 0 ? 1 : -1; g.beginPath(); g.arc(w.x + f * 11, w.y - 1, 3, 0, TAU); g.arc(w.x + f * 6, w.y - 2, 2.4, 0, TAU); g.fill(); });
        }
        /* Anzeige im Spielfeld */
        screenT();
        var u = clamp(Math.min(cssW, cssH) / 560, 0.8, 1.25), fsz = Math.round(13 * u), top = oy + 8;
        var ph = pill(ox + 8, top, phaseName(Math.max(0, st.lvl)), fsz, st.lvl >= 4 && st.lvl < 7 ? '#9FD3FF' : '#FFFFFF', 'left');
        for (var i = 0; i < LIVES; i++) {
          g.globalAlpha = i < st.lives ? 1 : 0.22;
          drawHeart(g, ox + L.W * k - 18 * u - i * 26 * u, top + 13 * u, 9 * u);
        }
        g.globalAlpha = 1;
        if (st.chain >= 2) pill(ox + 8, top + ph + 6, 'Kette ' + st.chain + '  ×' + multFor(st.chain), fsz, '#FDC506', 'left');
        if (st.on && !st.moved && !st.paused && st.time < 6) {
          var hint = ctx.touch() ? 'Finger aufs Feld legen und halten' : 'Maus bewegen oder WASD';
          g.globalAlpha = 0.75 + Math.sin(performance.now() / 260) * 0.25;
          pill(ox + L.W * k / 2, sy(ln.y + ln.h / 2) - fsz, hint, Math.round(15 * u), '#FFFFFF');
          g.globalAlpha = 1;
        }
      }

      /* ---------- Ablauf ---------- */
      function frame(now) {
        if (!st.on) return;
        var dt = Math.min(0.033, (now - st.last) / 1000);
        st.last = now;
        if (!st.paused) update(dt);
        render();
        if (st.dead && st.t - st.deadT > 1600) { finish(); return; }
        raf = requestAnimationFrame(frame);
      }
      function idle(now) {
        if (st.on) return;
        st.t = now;
        render();
        idleRaf = requestAnimationFrame(idle);
      }
      function stop() {
        if (st) st.on = false;
        cancelAnimationFrame(raf); cancelAnimationFrame(idleRaf);
        clearKeys(); ptr.active = false;
      }
      function finish() {
        stop(); render();
        ctx.finish(st.score, { loads: st.loads, full: st.full, best: st.best, time: Math.round(st.time), lost: st.lost });
      }

      /* ---------- Eingabe ---------- */
      function toWorld(e) {
        var rc = cv.getBoundingClientRect();
        ptr.x = (e.clientX - rc.left - ox) / k; ptr.y = (e.clientY - rc.top - oy) / k;
      }
      function clearKeys() { keys.u = keys.d = keys.l = keys.r = false; }
      cv.addEventListener('pointerdown', function (e) {
        if (!st.on || st.paused) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        ptr.active = true; ptr.id = e.pointerId; toWorld(e); st.moved = true;
        if (e.pointerType !== 'mouse') { try { cv.setPointerCapture(e.pointerId); } catch (err) {} }
      });
      cv.addEventListener('pointermove', function (e) {
        if (!st.on || st.paused) return;
        if (e.pointerType === 'mouse') { ptr.active = true; toWorld(e); st.moved = true; }
        else if (ptr.active && e.pointerId === ptr.id) toWorld(e);
      });
      function release(e) { if (e.pointerType !== 'mouse' && e.pointerId === ptr.id) ptr.active = false; }
      cv.addEventListener('pointerup', release);
      cv.addEventListener('pointercancel', release);
      cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') ptr.active = false; });
      function onKeyUp(e) { var d = KEYMAP[e.key]; if (d) keys[d] = false; }
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', clearKeys);

      L = layout(16 / 9); fresh();
      resize();
      idleRaf = requestAnimationFrame(idle);

      return {
        start: function () {
          cancelAnimationFrame(idleRaf); cancelAnimationFrame(raf);
          var rc = cv.getBoundingClientRect();
          L = layout(rc.width && rc.height ? rc.width / rc.height : 16 / 9);
          fresh();
          resize();
          st.on = true; st.t = 0; st.time = 0; st.last = performance.now();
          ctx.setScore(0);
          ctx.stage.focus({ preventScroll: true });
          raf = requestAnimationFrame(frame);
        },
        setPaused: function (on) {
          st.paused = on; ptr.active = false; clearKeys();
          if (!on) { st.last = performance.now(); ctx.stage.focus({ preventScroll: true }); }
        },
        abort: function () { stop(); fresh(); render(); },
        unmount: function () { stop(); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', clearKeys); },
        resize: resize,
        key: function (e) {
          var d = KEYMAP[e.key];
          if (d) { keys[d] = true; ptr.active = false; return true; }
          return e.key === ' ';
        },
      };
    }
  });
})();
