/* MediaBees Arcade – 404-Spielhalle. Speichert nichts auf dem Gerät. */
(function () {
  'use strict';

  var tiles = [], full = {}, waiters = {};
  var TAU = Math.PI * 2;

  /* ---------- Gemeinsame Zeichnungen (lokale Koordinaten, Blick nach rechts) ---------- */
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function feelers(g, x1, y1, x2, y2, c) {
    g.strokeStyle = c || '#111'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(x1 + 1, y1 - 10, x1 + 7, y1 - 12); g.stroke();
    g.beginPath(); g.moveTo(x2, y2); g.quadraticCurveTo(x2 + 5, y2 - 7, x2 + 10, y2 - 7); g.stroke();
    g.fillStyle = c || '#111';
    g.beginPath(); g.arc(x1 + 7, y1 - 12, 2.2, 0, TAU); g.fill();
    g.beginPath(); g.arc(x2 + 10, y2 - 7, 2.2, 0, TAU); g.fill();
  }
  function beeWings(g, wing, big) {
    var f = 0.45 + 0.55 * Math.abs(wing), s = big || 1;
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.strokeStyle = 'rgba(17,17,17,0.55)'; g.lineWidth = 1.5;
    ell(g, -4, -15 * s, 9 * s, 15 * s * f + 2, -0.35); g.fill(); g.stroke();
    ell(g, 6, -14 * s, 7 * s, 12 * s * f + 2, 0.25); g.fill(); g.stroke();
  }

  var art = {
    bee: function (g, wing) {
      g.lineJoin = 'round';
      beeWings(g, wing);
      g.save();
      ell(g, -10, 3, 17, 14); g.fillStyle = '#F7B500'; g.fill(); g.clip();
      g.fillStyle = '#3A2410';
      g.fillRect(-17, -14, 5, 30); g.fillRect(-8, -14, 5, 30); g.fillRect(-30, -14, 6, 30);
      g.restore();
      ell(g, -10, 3, 17, 14); g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.moveTo(-26, 3); g.lineTo(-33, 5); g.lineTo(-26, 7); g.closePath(); g.fillStyle = '#111'; g.fill();
      g.beginPath(); g.arc(11, 2, 10, 0, TAU); g.fillStyle = '#3A2410'; g.fill(); g.stroke();
      g.beginPath(); g.arc(15, 0, 3.4, 0, TAU); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.arc(16, 0, 1.7, 0, TAU); g.fillStyle = '#111'; g.fill();
      g.beginPath(); g.arc(14, 5, 3.2, 0.3, Math.PI - 0.5); g.strokeStyle = '#F7B500'; g.lineWidth = 1.6; g.stroke();
      feelers(g, 10, -7, 15, -6);
    },
    bumble: function (g, wing) {
      g.lineJoin = 'round';
      var f = 0.45 + 0.55 * Math.abs(wing);
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.strokeStyle = 'rgba(17,17,17,0.55)'; g.lineWidth = 1.5;
      ell(g, -2, -18, 7, 11 * f + 2, -0.3); g.fill(); g.stroke();
      ell(g, 6, -17, 6, 9 * f + 2, 0.25); g.fill(); g.stroke();
      g.strokeStyle = '#2A2A2A'; g.lineWidth = 2.5;
      for (var a = 0; a < TAU; a += 0.42) {
        var cx = -9 + Math.cos(a) * 20, cy = 3 + Math.sin(a) * 17;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 3.5, cy + Math.sin(a) * 3.5); g.stroke();
      }
      g.save();
      ell(g, -9, 3, 20, 17); g.fillStyle = '#1C1C1C'; g.fill(); g.clip();
      g.fillStyle = '#F7C21B'; g.fillRect(-8, -16, 9, 40);
      g.fillStyle = '#F4F4F4'; g.fillRect(-32, -16, 8, 40);
      g.restore();
      ell(g, -9, 3, 20, 17); g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.arc(11, 1, 10, 0, TAU); g.fillStyle = '#F7C21B'; g.fill(); g.stroke();
      g.beginPath(); g.arc(19, 3, 7, 0, TAU); g.fillStyle = '#1C1C1C'; g.fill(); g.stroke();
      g.beginPath(); g.arc(21, 1.5, 2.4, 0, TAU); g.fillStyle = '#fff'; g.fill();
      feelers(g, 18, -3, 22, -1);
    },
    queen: function (g, wing) {
      g.lineJoin = 'round';
      beeWings(g, wing, 1.1);
      g.save();
      ell(g, -17, 3, 25, 12); g.fillStyle = '#EBA800'; g.fill(); g.clip();
      g.fillStyle = '#5A3510';
      g.fillRect(-14, -14, 5, 30); g.fillRect(-24, -14, 5, 30); g.fillRect(-34, -14, 5, 30); g.fillRect(-44, -14, 6, 30);
      g.restore();
      ell(g, -17, 3, 25, 12); g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.moveTo(-41, 3); g.lineTo(-48, 5); g.lineTo(-41, 7); g.closePath(); g.fillStyle = '#111'; g.fill();
      g.beginPath(); g.arc(12, 2, 10, 0, TAU); g.fillStyle = '#5A3510'; g.fill(); g.stroke();
      g.beginPath(); g.arc(16, 0, 3.4, 0, TAU); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.arc(17, 0, 1.7, 0, TAU); g.fillStyle = '#111'; g.fill();
      g.beginPath();
      g.moveTo(3, -6); g.lineTo(4, -18); g.lineTo(8.5, -11); g.lineTo(12, -20); g.lineTo(15.5, -11); g.lineTo(20, -18); g.lineTo(21, -6); g.closePath();
      g.fillStyle = '#FFD84D'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(12, -9.5, 2, 0, TAU); g.fillStyle = '#D3272F'; g.fill();
    },
    wasp: function (g, wing, body, stripe) {
      body = body || '#FFD400'; stripe = stripe || '#111';
      var f = 0.4 + 0.6 * Math.abs(wing);
      g.lineJoin = 'round';
      g.fillStyle = 'rgba(205,220,240,0.6)'; g.strokeStyle = 'rgba(17,17,17,0.5)'; g.lineWidth = 1.2;
      ell(g, -8, -11, 16, 4 * f + 1.5, -0.4); g.fill(); g.stroke();
      ell(g, 0, -11, 12, 3.5 * f + 1.5, -0.15); g.fill(); g.stroke();
      g.strokeStyle = '#111'; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(0, 6); g.lineTo(-5, 15); g.moveTo(4, 7); g.lineTo(5, 17); g.moveTo(8, 6); g.lineTo(13, 15); g.stroke();
      function abd() { g.beginPath(); g.moveTo(-5, -1); g.bezierCurveTo(-12, -11, -30, -8, -38, 3); g.bezierCurveTo(-30, 13, -12, 12, -5, 3); g.closePath(); }
      g.save(); abd(); g.fillStyle = body; g.fill(); g.clip();
      g.fillStyle = stripe;
      g.fillRect(-15, -12, 4.5, 26); g.fillRect(-24, -12, 4.5, 26); g.fillRect(-33, -12, 6, 26);
      g.beginPath(); g.moveTo(-11, -8); g.lineTo(-8, -3); g.lineTo(-11, 1); g.fill();
      g.restore();
      abd(); g.strokeStyle = '#111'; g.lineWidth = 2.2; g.stroke();
      g.beginPath(); g.moveTo(-37, 2); g.lineTo(-45, 5); g.lineTo(-37, 6); g.closePath(); g.fillStyle = '#111'; g.fill();
      ell(g, 3, 1, 8.5, 7); g.fillStyle = '#151515'; g.fill();
      ell(g, 3, -2.5, 3.2, 1.6); g.fillStyle = body; g.fill();
      ell(g, 13.5, 2, 6.5, 7); g.fillStyle = body; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.ellipse(13, -2, 6, 3.5, 0, Math.PI, TAU); g.fillStyle = '#111'; g.fill();
      ell(g, 15.5, 1, 2.2, 3.4, 0.35); g.fillStyle = '#111'; g.fill();
      g.beginPath(); g.moveTo(11.5, -3.5); g.lineTo(18, -1); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.moveTo(12, -4); g.lineTo(17, -12); g.lineTo(23, -13); g.moveTo(15, -3); g.lineTo(21, -9); g.lineTo(26, -8); g.lineWidth = 1.8; g.stroke();
    },
    goldwasp: function (g, wing) {
      art.wasp(g, wing, '#FFE680', '#A87400');
      g.fillStyle = '#FFFFFF';
      [[-20, -16, 4], [6, 14, 3], [-34, 12, 3]].forEach(function (s) {
        var x = s[0], y = s[1], r = s[2];
        g.beginPath(); g.moveTo(x, y - r * 2); g.lineTo(x + r * 0.6, y - r * 0.6); g.lineTo(x + r * 2, y); g.lineTo(x + r * 0.6, y + r * 0.6);
        g.lineTo(x, y + r * 2); g.lineTo(x - r * 0.6, y + r * 0.6); g.lineTo(x - r * 2, y); g.lineTo(x - r * 0.6, y - r * 0.6); g.closePath(); g.fill();
      });
    },
    hornet: function (g, wing) {
      var f = 0.4 + 0.6 * Math.abs(wing);
      g.lineJoin = 'round';
      g.fillStyle = 'rgba(150,110,70,0.5)'; g.strokeStyle = 'rgba(17,17,17,0.55)'; g.lineWidth = 1.2;
      ell(g, -9, -12, 17, 5 * f + 1.5, -0.4); g.fill(); g.stroke();
      ell(g, 0, -12, 13, 4 * f + 1.5, -0.15); g.fill(); g.stroke();
      g.strokeStyle = '#E8B42A'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(0, 7); g.lineTo(-5, 16); g.moveTo(4, 8); g.lineTo(5, 18); g.moveTo(9, 7); g.lineTo(14, 16); g.stroke();
      g.save();
      ell(g, -18, 3, 19, 11); g.fillStyle = '#2A1A10'; g.fill(); g.clip();
      g.fillStyle = '#E8902A'; g.fillRect(-34, -12, 9, 30);
      g.fillStyle = '#C9A227'; g.fillRect(-13, -12, 2, 30); g.fillRect(-21, -12, 2, 30);
      g.restore();
      ell(g, -18, 3, 19, 11); g.strokeStyle = '#111'; g.lineWidth = 2.2; g.stroke();
      g.beginPath(); g.moveTo(-36, 2); g.lineTo(-43, 5); g.lineTo(-36, 6); g.closePath(); g.fillStyle = '#111'; g.fill();
      ell(g, 4, 1, 10, 9); g.fillStyle = '#1A100A'; g.fill(); g.stroke();
      ell(g, 16, 2, 7.5, 8); g.fillStyle = '#E8902A'; g.fill(); g.stroke();
      ell(g, 18, 0, 2.6, 4, 0.3); g.fillStyle = '#111'; g.fill();
      g.beginPath(); g.moveTo(14, -5); g.lineTo(19, -14); g.lineTo(26, -15); g.moveTo(17, -4); g.lineTo(24, -10); g.lineTo(29, -9); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
    },
    /* Ruhrpott-Silhouette: Häuser, Fördertürme, Gasometer, Schlote */
    skyline: function (g, x0, width, baseY, color, rng, win) {
      var x = x0, end = x0 + width - 40;
      while (x < end) {
        var r = rng();
        g.fillStyle = color; g.strokeStyle = color;
        if (r < 0.13) {
          var w = 46, h = 110 + rng() * 40, cx = x + w / 2;
          g.beginPath();
          g.moveTo(x, baseY); g.lineTo(cx - 7, baseY - h); g.lineTo(cx + 7, baseY - h); g.lineTo(x + w, baseY);
          g.lineTo(x + w - 7, baseY); g.lineTo(cx + 3, baseY - h + 14); g.lineTo(cx - 3, baseY - h + 14); g.lineTo(x + 7, baseY); g.closePath(); g.fill();
          g.lineWidth = 2.5; g.beginPath();
          for (var yy = baseY - 20; yy > baseY - h + 20; yy -= 22) { var sp = (baseY - yy) / h; g.moveTo(x + 7 + sp * (w / 2 - 10), yy); g.lineTo(x + w - 7 - sp * (w / 2 - 10), yy - 18); }
          g.stroke();
          g.lineWidth = 4; g.beginPath(); g.arc(cx, baseY - h - 8, 13, 0, TAU); g.stroke();
          g.fillRect(cx - 3, baseY - h - 4, 6, 6);
          g.fillRect(x + w - 4, baseY - 38, 42, 38);
          x += w + 46;
        } else if (r < 0.23) {
          var w2 = 64 + rng() * 20, h2 = 120 + rng() * 50;
          g.fillRect(x, baseY - h2, w2, h2);
          g.beginPath(); g.ellipse(x + w2 / 2, baseY - h2, w2 / 2, 9, 0, Math.PI, TAU); g.fill();
          if (win) { g.fillStyle = 'rgba(0,0,0,0.18)'; for (var k = 8; k < w2; k += 10) g.fillRect(x + k, baseY - h2, 2, h2); }
          x += w2 + 10;
        } else if (r < 0.40) {
          var h3 = 100 + rng() * 90;
          g.fillRect(x, baseY - h3, 10, h3); g.fillRect(x - 2, baseY - h3, 14, 6);
          if (win) { g.fillStyle = '#FF5A4A'; g.fillRect(x + 3, baseY - h3 - 4, 4, 4); }
          x += 22;
        } else {
          var w4 = 24 + rng() * 46, h4 = 28 + rng() * 74;
          g.fillRect(x, baseY - h4, w4, h4);
          if (win) {
            for (var wy = baseY - h4 + 8; wy < baseY - 8; wy += 11) {
              for (var wx = x + 5; wx < x + w4 - 6; wx += 9) {
                if (rng() < 0.22) { g.fillStyle = win; g.globalAlpha = 0.45 + rng() * 0.45; g.fillRect(wx, wy, 4, 5); g.globalAlpha = 1; }
              }
            }
          }
          x += w4 + 2;
        }
      }
      g.fillStyle = color; g.fillRect(x0, baseY, width, 600);
    },
    /* Halde mit Tetraeder */
    halde: function (g, cx, baseY, w, h, color) {
      g.fillStyle = color; g.strokeStyle = color;
      g.beginPath(); g.moveTo(cx - w / 2, baseY);
      g.quadraticCurveTo(cx - w * 0.22, baseY - h * 1.08, cx, baseY - h);
      g.quadraticCurveTo(cx + w * 0.22, baseY - h * 1.08, cx + w / 2, baseY);
      g.closePath(); g.fill();
      var ty = baseY - h + 2, s = Math.min(64, w * 0.16);
      g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath();
      g.moveTo(cx - s / 2, ty); g.lineTo(cx, ty - s * 0.95); g.lineTo(cx + s / 2, ty); g.closePath();
      g.moveTo(cx, ty - s * 0.95); g.lineTo(cx + s * 0.12, ty - 4);
      g.moveTo(cx - s / 4, ty - s * 0.47); g.lineTo(cx + s / 4, ty - s * 0.47);
      g.stroke();
    },
    /* Autos von oben, Bug zeigt nach oben, Mitte = 0,0 (40 × 72) */
    car: function (g, body, roof) {
      g.lineJoin = 'round';
      g.fillStyle = body; g.strokeStyle = '#111'; g.lineWidth = 2;
      g.fillRect(-24, -15, 5, 7); g.strokeRect(-24, -15, 5, 7); g.fillRect(19, -15, 5, 7); g.strokeRect(19, -15, 5, 7);
      rrect(g, -20, -36, 40, 72, 10); g.fillStyle = body; g.fill(); g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#1B2230';
      g.beginPath(); g.moveTo(-15, -17); g.lineTo(15, -17); g.lineTo(12, -6); g.lineTo(-12, -6); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-12, 20); g.lineTo(12, 20); g.lineTo(14, 27); g.lineTo(-14, 27); g.closePath(); g.fill();
      rrect(g, -13, -6, 26, 26, 4); g.fillStyle = roof || 'rgba(0,0,0,0.18)'; g.fill();
      g.fillStyle = '#FFF6D6'; g.fillRect(-16, -35, 8, 4); g.fillRect(8, -35, 8, 4);
      g.fillStyle = '#E5322D'; g.fillRect(-17, 32, 8, 3); g.fillRect(9, 32, 8, 3);
    },
    /* Der Bienenflitzer: gelb-braun gestreift, Flügel auf dem Dach, Fühler vorn */
    flitzer: function (g, wing) {
      var f = 0.45 + 0.55 * Math.abs(wing);
      g.lineJoin = 'round';
      g.strokeStyle = '#111'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-7, -35); g.quadraticCurveTo(-9, -45, -15, -49); g.moveTo(7, -35); g.quadraticCurveTo(9, -45, 15, -49); g.stroke();
      g.fillStyle = '#111';
      g.beginPath(); g.arc(-15, -49, 2.8, 0, TAU); g.arc(15, -49, 2.8, 0, TAU); g.fill();
      g.save();
      rrect(g, -21, -37, 42, 74, 12); g.fillStyle = '#FDC506'; g.fill(); g.clip();
      g.fillStyle = '#3A2410'; g.fillRect(-21, -27, 42, 6); g.fillRect(-21, 21, 42, 6); g.fillRect(-21, 30, 42, 4);
      g.restore();
      rrect(g, -21, -37, 42, 74, 12); g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#1B2230';
      g.beginPath(); g.moveTo(-16, -18); g.lineTo(16, -18); g.lineTo(13, -7); g.lineTo(-13, -7); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-12, 13); g.lineTo(12, 13); g.lineTo(14, 19); g.lineTo(-14, 19); g.closePath(); g.fill();
      rrect(g, -13, -7, 26, 20, 5); g.fillStyle = '#3A2410'; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.strokeStyle = 'rgba(17,17,17,0.55)'; g.lineWidth = 1.5;
      ell(g, -16, 2, 13, 4 * f + 2, 0.45); g.fill(); g.stroke();
      ell(g, 16, 2, 13, 4 * f + 2, -0.45); g.fill(); g.stroke();
      g.fillStyle = '#FFF6D6'; g.fillRect(-17, -36, 9, 4); g.fillRect(8, -36, 9, 4);
      g.fillStyle = '#E5322D'; g.fillRect(-17, 33, 8, 3); g.fillRect(9, 33, 8, 3);
    },
    hex: function (g, cx, cy, r, fill, stroke, lw) {
      g.beginPath();
      for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
    },
    rrect: rrect,
    rng: function (seed) {
      var s = seed >>> 0;
      return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }
  };

  /* ---------- Icons für die Anleitung und die Werkzeugleiste ---------- */
  var MOUSE = '<rect x="2" y="2" width="28" height="40" rx="14" fill="#fff" stroke="#111" stroke-width="2.5"/>';
  var ICONS = {
    'mouse-left': '<svg viewBox="0 0 32 44" aria-hidden="true">' + MOUSE + '<path d="M16 3.25V16.75H3.25V16A12.75 12.75 0 0 1 16 3.25Z" fill="#E5322D"/><path d="M16 2v16M2 18h28" stroke="#111" stroke-width="2.5"/></svg>',
    'mouse-right': '<svg viewBox="0 0 32 44" aria-hidden="true">' + MOUSE + '<path d="M16 3.25V16.75H28.75V16A12.75 12.75 0 0 0 16 3.25Z" fill="#E5322D"/><path d="M16 2v16M2 18h28" stroke="#111" stroke-width="2.5"/></svg>',
    'swipe': '<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M5 7h28M5 7l4.5-4.5M5 7l4.5 4.5M33 7l-4.5-4.5M33 7l-4.5 4.5" fill="none" stroke="#FDC506" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 15.5v14.5l-3.6-3.4c-1.9-1.8-4.8.6-3.2 2.8L14.5 43h13c2.2 0 4-1.8 4-4V24.5c0-2.6-4-2.6-4 0v-1.8c0-2.6-4-2.6-4 0v-1.2c0-2.6-4-2.6-4 0V15.5c0-2.6-4-2.6-4 0z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>',
    'tap': '<svg viewBox="0 0 40 46" aria-hidden="true"><circle cx="15" cy="11" r="9" fill="none" stroke="#FDC506" stroke-width="2.5"/><path d="M12 11.5v18.5l-3.6-3.4c-1.9-1.8-4.8.6-3.2 2.8L14.5 43h13c2.2 0 4-1.8 4-4V24.5c0-2.6-4-2.6-4 0v-1.8c0-2.6-4-2.6-4 0v-1.2c0-2.6-4-2.6-4 0V11.5c0-2.6-4-2.6-4 0z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>'
  };
  var TOOL = {
    pause: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><rect x="4" y="3" width="4" height="14" rx="1"/><rect x="12" y="3" width="4" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="M5 3l12 7-12 7z"/></svg>',
    soundOff: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 8h3l4-4v12l-4-4H3z" fill="currentColor"/><path d="M13 8l4 4M17 8l-4 4"/></svg>',
    soundOn: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 8h3l4-4v12l-4-4H3z" fill="currentColor"/><path d="M13.5 7a4 4 0 0 1 0 6M15.5 4.5a7.5 7.5 0 0 1 0 11"/></svg>',
    fs: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5"/></svg>',
    fsExit: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3v5H3M17 8h-5V3M12 17v-5h5M3 12h5v5"/></svg>'
  };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  window.MBArcade = {
    tile: function (t) { tiles.push(t); },
    tiles: function () { return tiles.slice(); }, /* für das Backend (Vorschaubilder, Ranglisten-Titel) */
    register: function (g) {
      full[g.id] = g;
      (waiters[g.id] || []).forEach(function (fn) { fn(g); });
      delete waiters[g.id];
    },
    art: art
  };

  function boot() {
    var root = document.getElementById('mb404');
    if (!root || root.getAttribute('data-ready') || !tiles.length) return;
    root.setAttribute('data-ready', '1');

    var REST = root.getAttribute('data-rest') || '';
    var HOME = (root.getAttribute('data-home') || '/').replace(/\/?$/, '/');
    var ASSETS = root.getAttribute('data-assets') || '';
    var VER = root.getAttribute('data-ver') || '';
    var TOP = 10;
    function $(s) { return root.querySelector(s); }
    function $$(s) { return Array.prototype.slice.call(root.querySelectorAll(s)); }

    var arcade = $('.mb4-arcade'), tilesEl = $('[data-tiles]'), player = $('[data-player]');
    var stage = $('[data-stage]'), screen = $('[data-screen]'), overlay = $('[data-overlay]');
    var elTitle = $('[data-game-title]');
    var elScore = $('[data-score]'), elTime = $('[data-time]'), elBest = $('[data-best]'), elBar = $('[data-bar]');
    var timeBox = $('[data-time-box]'), barBox = $('[data-bar-box]');
    var elMsg = $('[data-msg]'), elLive = $('[data-live]');
    var startTitle = $('[data-start-title]'), startText = $('[data-start-text]'), helpBoxes = $$('[data-help]');
    var rankEl = $('[data-rank]'), resultEl = $('[data-result]'), statsEl = $('[data-stats]'), ctaEl = $('[data-cta]');
    var btnStart = $('[data-start]'), btnResume = $('[data-resume]'), btnRestart = $('[data-restart]'), btnAgain = $('[data-again]');
    /* Endbildschirm: Eintragen nur auf Knopfdruck (sonst tippt man beim Weiterspielen aus Versehen ins Namensfeld),
       dazu eigene Knöpfe des Spiels (z. B. BOOM: Sohle neu starten) */
    var btnEnter = document.createElement('button'), endExtras = [];
    btnEnter.type = 'button'; btnEnter.className = 'mb4-btn mb4-btn--main mb4-btn--sm mb4-enter'; btnEnter.hidden = true;
    btnAgain.parentNode.insertBefore(btnEnter, btnAgain);
    function againMain(on) { btnAgain.classList.toggle('mb4-btn--main', on); btnAgain.classList.toggle('mb4-btn--line', !on); }
    btnEnter.addEventListener('click', function () {
      btnEnter.hidden = true; againMain(true);
      entryBlocked(false); form.hidden = false;
      inName.focus({ preventScroll: true });
    });
    var btnHelp = $('[data-help-btn]'), btnPause = $('[data-pause]'), btnSound = $('[data-sound]'), btnFs = $('[data-fs]');
    var topGame = $('[data-top-game]'), form = $('[data-entry]'), entryText = $('[data-entry-text]');
    var inName = $('#mb4-name'), inHp = $('#mb4-website'), btnSubmit = $('[data-submit]');
    var feedback = $('[data-feedback]'), list = $('[data-list]'), empty = $('[data-empty]');
    var podium = $('[data-podium]'), podiumBox = $('[data-podium-box]');
    var allBtn = $('[data-all-btn]'), allBox = $('[data-all]'), allGrid = $('[data-all-grid]');
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    arcade.hidden = false;

    function fmt(n) { try { return Number(n).toLocaleString('de-DE'); } catch (e) { return String(n); } }
    function setTool(btn, icon, text, pressed) {
      btn.innerHTML = icon + '<span class="mb4-tool-txt">' + text + '</span>';
      btn.setAttribute('aria-label', text);
      if (pressed !== undefined) btn.setAttribute('aria-pressed', String(pressed));
    }

    /* Ton, standardmäßig aus */
    var ac = null, soundOn = false;
    function tone(f1, f2, dur, type, vol, delay) {
      if (!soundOn || !ac) return;
      try {
        var t = ac.currentTime + (delay || 0);
        var o = ac.createOscillator(), gn = ac.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(f1, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
        gn.gain.setValueAtTime(vol || 0.05, t);
        gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(gn); gn.connect(ac.destination);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    }
    function renderSound() { setTool(btnSound, soundOn ? TOOL.soundOn : TOOL.soundOff, soundOn ? 'Ton aus' : 'Ton an', soundOn); }
    btnSound.addEventListener('click', function () {
      soundOn = !soundOn;
      if (soundOn && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
      if (ac && ac.state === 'suspended') ac.resume();
      renderSound();
    });
    renderSound();

    var msgTimer = 0;
    /* Letzten Spruch merken (ohne Zahlen), damit er im Endbildschirm nochmal steht */
    var lastQuote = null;
    function quote(text) { if (S.running && text && text.length >= 6 && !/[0-9×+−]/.test(text)) lastQuote = { text: text, at: Date.now() }; }
    function say(text) {
      quote(text);
      elMsg.textContent = text;
      elMsg.classList.add('is-on');
      clearTimeout(msgTimer);
      msgTimer = setTimeout(function () { elMsg.classList.remove('is-on'); }, 2400);
    }
    function announce(text) { elLive.textContent = ''; setTimeout(function () { elLive.textContent = text; }, 50); }

    /* Zustand: nur im Arbeitsspeicher, nichts auf dem Gerät */
    var S = { sel: null, game: null, inst: null, running: false, paused: false, round: null, best: {}, tops: {}, topErr: {}, ownIds: {}, lastName: '' };
    window.MBArcade.current = function () { return S.inst; };

    function setScore(n) { elScore.textContent = fmt(n); }
    function setTime(left, total) {
      left = Math.max(0, left);
      elTime.textContent = Math.ceil(left / 1000);
      elBar.style.transform = 'scaleX(' + (total ? left / total : 0) + ')';
    }

    /* Effekt-Baukasten für alle Spiele: Aufleuchten, Wackeln, Druckwellen, Glitzer, große Schrift.
       Liegt als eigene Ebene über dem Spielfeld, Koordinaten in CSS-Pixeln relativ zur Bühne.
       Bei „weniger Bewegung“: kein Wackeln, gedämpftes Aufleuchten, weniger Teilchen. */
    var fxCv = document.createElement('canvas');
    fxCv.className = 'mb4-fx'; fxCv.setAttribute('aria-hidden', 'true');
    stage.insertBefore(fxCv, screen.nextSibling);
    var fxG = fxCv.getContext('2d');
    var FX = { rings: [], parts: [], texts: [], flash: 0, flashC: '255,255,255', shake: 0, mag: 0, raf: 0, last: 0, w: 0, h: 0, dpr: 1 };
    function fxKick() {
      if (FX.raf) return;
      var r = stage.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      if (Math.round(r.width * d) !== fxCv.width || Math.round(r.height * d) !== fxCv.height) { fxCv.width = Math.round(r.width * d); fxCv.height = Math.round(r.height * d); }
      FX.w = r.width; FX.h = r.height; FX.dpr = d;
      FX.last = performance.now();
      FX.raf = requestAnimationFrame(fxFrame);
    }
    function fxFrame(now) {
      var dt = Math.min(0.05, (now - FX.last) / 1000); FX.last = now;
      var g = fxG;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, fxCv.width, fxCv.height);
      g.setTransform(FX.dpr, 0, 0, FX.dpr, 0, 0);
      FX.rings = FX.rings.filter(function (r) { r.t += dt; return r.t < r.life; });
      FX.rings.forEach(function (r) {
        var a = r.t / r.life, e = 1 - Math.pow(1 - a, 3);
        g.globalAlpha = 1 - a; g.lineWidth = Math.max(0.5, r.w * (1 - a)); g.strokeStyle = r.c;
        g.beginPath(); g.arc(r.x, r.y, Math.max(1, r.max * e), 0, Math.PI * 2); g.stroke();
      });
      FX.parts = FX.parts.filter(function (p) { p.t += dt; return p.t < p.life; });
      FX.parts.forEach(function (p) {
        p.vy += p.g * dt; p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx * dt; p.y += p.vy * dt; p.spin += dt * 6;
        g.globalAlpha = Math.max(0, 1 - p.t / p.life); g.fillStyle = p.c;
        if (p.star) {
          g.save(); g.translate(p.x, p.y); g.rotate(p.spin); g.beginPath();
          for (var k = 0; k < 8; k++) { var rr = k % 2 ? p.size * 0.5 : p.size * 1.6, an = k / 8 * Math.PI * 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
          g.closePath(); g.fill(); g.restore();
        } else { g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill(); }
      });
      FX.texts = FX.texts.filter(function (t) { t.t += dt; return t.t < t.life; });
      FX.texts.forEach(function (t) {
        var a = t.t / t.life, s = a < 0.12 ? 0.4 + a / 0.12 * 0.8 : 1.2 - Math.min(0.2, (a - 0.12) * 0.6);
        g.save();
        /* Einmal umbrechen: passt nie über den Rand, notfalls kleinere Schrift */
        if (!t.lines || t.fw !== FX.w) {
          var maxW = Math.max(80, (FX.w - 24) / 1.2), fs = t.size, lines;
          for (var tries = 0; tries < 8; tries++) {
            g.font = '900 ' + fs + 'px Poppins, sans-serif';
            lines = []; var cur = '', tooWide = false;
            t.text.split(' ').forEach(function (w) { var test = cur ? cur + ' ' + w : w; if (g.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; if (g.measureText(w).width > maxW) tooWide = true; });
            lines.push(cur);
            if (!tooWide && lines.length <= 3) break;
            fs = Math.max(11, Math.round(fs * 0.85));
          }
          t.lines = lines; t.fs = fs; t.fw = FX.w;
          g.font = '900 ' + fs + 'px Poppins, sans-serif';
          t.lw = Math.max.apply(null, lines.map(function (l) { return g.measureText(l).width; }));
        }
        g.font = '900 ' + t.fs + 'px Poppins, sans-serif';
        var half = t.lw * 0.62 + 8, lh = t.fs * 1.12, hh = (t.lines.length * lh) * 0.62 + 6;
        var ty = Math.max(hh, Math.min(FX.h - hh, t.y - a * t.rise));
        g.translate(Math.max(half, Math.min(FX.w - half, t.x)), ty); g.scale(s, s); g.rotate(t.tilt * (1 - a));
        g.globalAlpha = a > 0.75 ? Math.max(0, 1 - (a - 0.75) / 0.25) : 1;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        g.lineWidth = Math.max(4, t.fs / 5); g.strokeStyle = 'rgba(17,17,17,0.92)';
        t.lines.forEach(function (l, i) { var ly = (i - (t.lines.length - 1) / 2) * lh; g.strokeText(l, 0, ly); g.fillStyle = t.c; g.fillText(l, 0, ly); });
        g.restore();
      });
      g.globalAlpha = 1;
      if (FX.flash > 0) {
        FX.flash = Math.max(0, FX.flash - dt * 2.6);
        g.fillStyle = 'rgba(' + FX.flashC + ',' + FX.flash * 0.45 + ')'; g.fillRect(0, 0, FX.w, FX.h);
      }
      if (FX.shake > 0) {
        FX.shake = Math.max(0, FX.shake - dt);
        var m = FX.mag * Math.min(1, FX.shake / 0.15);
        screen.style.transform = FX.shake > 0 ? 'translate(' + ((Math.random() * 2 - 1) * m).toFixed(1) + 'px,' + ((Math.random() * 2 - 1) * m).toFixed(1) + 'px)' : '';
      }
      if (FX.rings.length || FX.parts.length || FX.texts.length || FX.flash > 0 || FX.shake > 0) FX.raf = requestAnimationFrame(fxFrame);
      else { FX.raf = 0; screen.style.transform = ''; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, fxCv.width, fxCv.height); }
    }
    var fx = {
      flash: function (color, v) { FX.flash = Math.max(FX.flash, (v || 1) * (reduce ? 0.5 : 1)); FX.flashC = color || '255,255,255'; fxKick(); },
      shake: function (time, mag) { if (reduce) return; if (FX.shake <= 0 || mag >= FX.mag) FX.mag = mag || 8; FX.shake = Math.max(FX.shake, time || 0.2); fxKick(); },
      ring: function (x, y, color, max, w, life) { FX.rings.push({ x: x, y: y, c: color || '#FDC506', max: max || 60, w: w || 5, life: (life || 500) / 1000, t: 0 }); fxKick(); },
      sparkle: function (x, y, colors, n, speed, star) {
        colors = colors || ['#FDC506', '#FFE680', '#FFFFFF']; n = reduce ? Math.ceil((n || 12) / 2) : (n || 12);
        for (var i = 0; i < n; i++) {
          var a = Math.random() * Math.PI * 2, v = (speed || 180) * (0.35 + Math.random() * 0.8);
          FX.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (speed || 180) * 0.2, g: 260, t: 0, life: 0.5 + Math.random() * 0.45, size: 2 + Math.random() * 3, c: colors[i % colors.length], star: star !== false && i % 2 === 0, spin: Math.random() * 6 });
        }
        fxKick();
      },
      /* Längere Sprüche bleiben länger stehen, damit man sie lesen kann */
      text: function (x, y, text, color, size) { text = String(text); quote(text); FX.texts.push({ x: x, y: y, text: text, c: color || '#FDC506', size: size || 20, life: 0.9 + Math.min(1.3, Math.max(0, text.length - 10) * 0.05), rise: 34, tilt: 0, t: 0 }); fxKick(); },
      banner: function (text, color, size) { text = String(text); quote(text); FX.texts.push({ x: FX.w / 2 || stage.clientWidth / 2, y: (FX.h || stage.clientHeight) * 0.42, text: text, c: color || '#FDC506', size: size || Math.min(38, (stage.clientWidth || 400) / 11), life: 1.4 + Math.min(1.2, Math.max(0, text.length - 14) * 0.04), rise: 18, tilt: -0.08, t: 0 }); fxKick(); },
      /* Großer Moment: alles auf einmal */
      boom: function (x, y, color, rgb, strength) {
        var k2 = strength || 1;
        fx.ring(x, y, color, 70 * k2, 6, 600); fx.ring(x, y, '#FFFFFF', 40 * k2, 3, 400);
        fx.sparkle(x, y, [color, '#FFFFFF', '#FFE680'], Math.round(16 * k2), 200 * k2);
        fx.flash(rgb, 0.7 * k2); fx.shake(0.22 * k2, 7 * k2);
      },
      /* Hilfe: Position eines Elements relativ zur Bühne */
      at: function (el) { var a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 }; }
    };

    var ctx = {
      screen: screen, stage: stage, reduce: reduce,
      fx: fx,
      setScore: setScore, setTime: setTime,
      finish: function (score, stats) { endRound(score, stats); },
      say: say, tone: tone, announce: announce,
      /* Für größere Spiele (BOOM): Pause von innen auslösen und eigenes Audio, nur wenn der Ton an ist */
      pause: function () { pause(true); },
      audio: function () { return soundOn && ac ? ac : null; },
      touch: function () { return !!(window.matchMedia && window.matchMedia('(hover: none)').matches); }
    };

    function showView(name) {
      overlay.hidden = !name;
      $$('.mb4-view').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== name; });
      if (name) overlay.scrollTop = 0;
    }

    /* Anleitung mit Icons */
    function iconHTML(k) {
      if (k.indexOf('kbd:') === 0) return '<kbd class="mb4-kbd">' + esc(k.slice(4)) + '</kbd>';
      return '<span class="mb4-ico">' + (ICONS[k] || '') + '</span>';
    }
    function renderHelp(g) {
      var h = g.help || {};
      var html = '<div><p class="mb4-help-h">Steuerung</p><ul class="mb4-help-list">';
      (h.controls || []).forEach(function (c) {
        var sep = '<span class="mb4-or">' + (c.sep || 'oder') + '</span>';
        var desk = c.icons.filter(function (k) { return k !== 'tap'; });
        var touch = c.icons.filter(function (k) { return k === 'tap'; });
        if (c.touch) { desk = []; touch = c.icons; }
        if (c.kb) touch = [];
        var cls = (!touch.length ? 'is-kb' : '') + (!desk.length ? ' is-touch' : '');
        var icons = (desk.length ? '<span class="mb4-help-icons is-desk">' + desk.map(iconHTML).join(sep) + '</span>' : '') +
          (touch.length ? '<span class="mb4-help-icons is-tap">' + touch.map(iconHTML).join(sep) + '</span>' : '');
        html += '<li class="' + cls + '">' + icons + '<span class="mb4-help-txt">' + esc(c.text) + '</span></li>';
      });
      if ((h.legend || []).length) html += '</ul></div><div><p class="mb4-help-h">' + esc(h.legendTitle || 'Punkte') + '</p><ul class="mb4-help-list">';
      (h.legend || []).forEach(function (l, i) {
        html += '<li><span class="mb4-help-icons" data-sprite="' + i + '"></span><span class="mb4-help-txt">' + esc(l.text) + '</span>' + (l.val ? '<span class="mb4-help-val' + (l.minus ? ' is-minus' : '') + '">' + esc(l.val) + '</span>' : '') + '</li>';
      });
      html += '</ul></div>';
      helpBoxes.forEach(function (box) {
        box.innerHTML = html;
        box.classList.toggle('is-single', !(h.legend || []).length);
        Array.prototype.forEach.call(box.querySelectorAll('[data-sprite]'), function (span) {
          var l = h.legend[+span.getAttribute('data-sprite')];
          if (l.svg) { span.innerHTML = '<span class="mb4-sprite">' + l.svg + '</span>'; return; }
          var c = document.createElement('canvas'), d = 2;
          c.className = 'mb4-sprite'; c.width = 46 * d; c.height = 46 * d;
          var x = c.getContext('2d'); x.scale(d, d);
          if (l.draw) l.draw(x, 46);
          span.appendChild(c);
        });
      });
    }

    /* Vollbild, mit Ersatz für Geräte ohne Vollbild-Schnittstelle (iPhone) */
    function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
    function isFs() { return fsEl() === player || player.classList.contains('is-fakefs'); }
    function renderFs() { setTool(btnFs, isFs() ? TOOL.fsExit : TOOL.fs, isFs() ? 'Vollbild beenden' : 'Vollbild'); }
    /* Spiele mit eigenem Pausenmenü (BOOM): im echten Vollbild Esc ans Spiel geben.
       Geht nur in Chrome/Edge (Keyboard Lock), Esc lange drücken beendet dort das Vollbild. */
    function fsKeyLock() {
      var kb = navigator.keyboard;
      if (!kb || !kb.lock) return;
      try {
        if (fsEl() === player && S.game && S.game.ownPause) { var p = kb.lock(['Escape']); if (p && p.catch) p.catch(function () {}); }
        else kb.unlock();
      } catch (e) {}
    }
    function afterFs() {
      fsKeyLock();
      player.classList.toggle('is-fs', fsEl() === player);
      renderFs();
      setTimeout(function () { if (S.inst && S.inst.resize) S.inst.resize(); }, 60);
    }
    function fakeFs(on) {
      player.classList.toggle('is-fakefs', on);
      document.documentElement.classList.toggle('mb4-noscroll', on);
      afterFs();
    }
    function enterFs() {
      var req = player.requestFullscreen || player.webkitRequestFullscreen;
      if (req) {
        try {
          var p = req.call(player);
          if (p && p.catch) p.catch(function () { fakeFs(true); });
          return;
        } catch (e) {}
      }
      fakeFs(true);
    }
    function exitFs() {
      if (player.classList.contains('is-fakefs')) { fakeFs(false); return; }
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) { try { ex.call(document); } catch (e) {} }
    }
    btnFs.addEventListener('click', function () { if (isFs()) exitFs(); else enterFs(); stage.focus({ preventScroll: true }); });
    document.addEventListener('fullscreenchange', function () { afterFs(); if (!fsEl()) pause(true); });
    document.addEventListener('webkitfullscreenchange', function () { afterFs(); if (!fsEl()) pause(true); });
    renderFs();

    /* Fremde Schwebe-Knöpfe (z. B. der Chat „Kann ich dir helfen?“) ausblenden, solange das Spiel im Bild ist,
       damit sie nichts vom Spielfeld verdecken. Welche Knöpfe das sind, steht im CSS bei „mb4-game-near“. */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        document.documentElement.classList.toggle('mb4-game-near', en[0].isIntersecting);
      }, { threshold: 0.15 }).observe(player);
    }

    /* Höhe von festen oder klebenden Kopfleisten der Website messen (Elementor-Header usw.) */
    function headerOffset() {
      var best = 0, seen = [];
      [0.25, 0.5, 0.75].forEach(function (fx) {
        var list = document.elementsFromPoint ? document.elementsFromPoint(window.innerWidth * fx, 2) : [];
        list.forEach(function (el) {
          for (var n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
            if (seen.indexOf(n) >= 0 || root.contains(n) || n.contains(root)) continue;
            seen.push(n);
            var cs = window.getComputedStyle(n);
            if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
            var r = n.getBoundingClientRect();
            if (r.top <= 2 && r.bottom > 0 && r.bottom < window.innerHeight * 0.45) best = Math.max(best, r.bottom);
          }
        });
      });
      return best + 12;
    }
    /* Zum Spielfeld scrollen und kurz danach nachkorrigieren, falls sich die Seite verschoben hat
       (Spiel lädt nach, Auswahl klappt zu, Kopfleiste taucht beim Scrollen auf) */
    var scrollFix = [];
    /* Scrollt jemand selbst, keine Nachkorrektur mehr */
    ['wheel', 'touchmove', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (ev !== 'keydown' || /^(Arrow|Page|Home|End| )/.test(e.key)) { scrollFix.forEach(clearTimeout); scrollFix = []; } }, { passive: true }); });
    function scrollToPlayer(smooth) {
      var top = window.pageYOffset + player.getBoundingClientRect().top - headerOffset();
      window.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduce ? 'smooth' : 'auto' });
    }
    function ensureVisible(force) {
      if (isFs()) return;
      var r = player.getBoundingClientRect(), off = headerOffset();
      if (!force && r.top >= off - 4 && r.bottom <= window.innerHeight) return;
      if (force && Math.abs(r.top - off) < 6) return;
      scrollFix.forEach(clearTimeout);
      requestAnimationFrame(function () { scrollToPlayer(true); });
      scrollFix = [500, 1000].map(function (ms) {
        return setTimeout(function () {
          var d = player.getBoundingClientRect().top - headerOffset();
          if (Math.abs(d) > 8 && !isFs()) scrollToPlayer(false);
        }, ms);
      });
    }

    /* Ranglisten */
    function api(path, opts) {
      if (!REST) return Promise.resolve({ ok: false });
      opts = opts || {};
      opts.credentials = 'omit';
      opts.headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
      return fetch(REST + path, opts)
        .then(function (r) { return r.json(); })
        .catch(function () { return { ok: false, message: 'Keine Verbindung. Versuch es gleich nochmal.' }; });
    }

    /* Rangstufen stehen in der Kachel, damit sie für alle Spiele bekannt sind */
    function tileOf(gid) { return tiles.filter(function (t) { return t.id === gid; })[0]; }
    function rankFor(gid, score) {
      var t = tileOf(gid), ranks = (t && t.ranks) || [[0, '', '']];
      return ranks.filter(function (r) { return score >= r[0]; })[0] || ranks[ranks.length - 1];
    }
    function row(pos, name, score, cls, gid) {
      var li = document.createElement('li');
      li.className = (cls || '') + (pos <= 3 ? ' is-top' : '');
      var p = document.createElement('span'); p.className = 'mb4-pos'; p.textContent = pos + '.';
      var n = document.createElement('span'); n.className = 'mb4-name';
      var nn = document.createElement('span'); nn.className = 'mb4-name-n'; nn.textContent = name; n.appendChild(nn);
      var title = gid ? rankFor(gid, score)[1] : '';
      if (title) { var nt = document.createElement('span'); nt.className = 'mb4-name-t'; nt.textContent = title; n.appendChild(nt); }
      var s = document.createElement('span'); s.className = 'mb4-pts'; s.textContent = fmt(score);
      li.appendChild(p); li.appendChild(n); li.appendChild(s);
      return li;
    }

    function renderTop(gid) {
      updateTile(gid);
      renderAll();
      if (S.sel !== gid) return;
      var top = S.tops[gid];
      list.innerHTML = '';
      if (!top) {
        empty.textContent = S.topErr[gid] ? 'Die Rangliste ist gerade nicht erreichbar.' : 'Rangliste lädt …';
        empty.hidden = false;
        return;
      }
      top.forEach(function (e, i) { list.appendChild(row(i + 1, e.name, e.score, e.id && e.id === S.ownIds[gid] ? 'is-me' : '', gid)); });
      empty.textContent = 'Noch alles frei. Hol dir Platz 1.';
      empty.hidden = top.length > 0;
    }

    /* Übersicht: alle Spiele mit ihren besten Plätzen */
    function renderAll() {
      if (!allBox || allBox.hidden) return;
      allGrid.innerHTML = '';
      var ALL_N = window.innerWidth <= 640 ? 3 : 5;
      tiles.forEach(function (t) {
        var card = document.createElement('div'); card.className = 'mb4-all-card' + (t.id === S.sel ? ' is-sel' : '');
        var h = document.createElement('p'); h.className = 'mb4-all-h'; h.textContent = t.title; card.appendChild(h);
        var top = S.tops[t.id], ol = document.createElement('ol'); ol.className = 'mb4-list';
        if (top && top.length) top.slice(0, ALL_N).forEach(function (e, i) { ol.appendChild(row(i + 1, e.name, e.score, e.id && e.id === S.ownIds[t.id] ? 'is-me' : '', t.id)); });
        if (top && top.length) card.appendChild(ol);
        else {
          var em = document.createElement('p'); em.className = 'mb4-empty';
          em.textContent = top ? 'Noch alles frei. Hol dir Platz 1.' : (S.topErr[t.id] ? 'Gerade nicht erreichbar.' : 'Lädt …');
          card.appendChild(em);
        }
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mb4-all-go';
        b.textContent = t.id === S.sel ? 'Wird gerade gespielt' : (top && top.length > ALL_N ? 'Top 10 und spielen' : 'Spielen');
        b.disabled = t.id === S.sel;
        b.addEventListener('click', function () { select(t.id, true); });
        card.appendChild(b);
        allGrid.appendChild(card);
      });
    }
    function toggleAll(open) {
      allBox.hidden = !open;
      allBtn.setAttribute('aria-expanded', String(open));
      allBtn.textContent = open ? 'Übersicht schließen' : 'Ranglisten aller Spiele';
      if (open) { renderAll(); tiles.forEach(function (t) { loadTop(t.id); }); }
    }

    function loadTop(gid) {
      return api('top?game=' + encodeURIComponent(gid)).then(function (d) {
        if (d && d.ok) { S.tops[gid] = d.top || []; S.topErr[gid] = false; }
        else if (!S.tops[gid]) { S.topErr[gid] = true; }
        renderTop(gid);
      });
    }

    function qualifies(gid, score) {
      var top = S.tops[gid];
      if (!top || score <= 0) return false;
      return top.length < TOP || score > top[top.length - 1].score;
    }
    function place(gid, score) {
      var p = 1;
      (S.tops[gid] || []).forEach(function (e) { if (e.score >= score) p++; });
      return p;
    }

    /* Top 3 im Endscreen, auf Wunsch mit „Du“ an der erreichten Stelle */
    function renderPodium(gid, mine) {
      var top = S.tops[gid];
      podium.innerHTML = '';
      if (!top) { podiumBox.hidden = true; return; }
      podiumBox.hidden = false;
      var rows = top.map(function (e) { return { name: e.name, score: e.score, me: e.id && e.id === S.ownIds[gid] }; });
      var myPos = 0;
      if (mine) { myPos = place(gid, mine); rows.splice(myPos - 1, 0, { name: 'Du', score: mine, me: true }); }
      if (!rows.length) {
        var li = document.createElement('li'); li.className = 'is-gap'; li.textContent = 'Noch frei. Platz 1 wartet.';
        podium.appendChild(li);
        return;
      }
      rows.slice(0, 3).forEach(function (r, i) { podium.appendChild(row(i + 1, r.name, r.score, r.me ? 'is-me' : '', gid)); });
      if (myPos > 3) {
        var gap = document.createElement('li'); gap.className = 'is-gap'; gap.textContent = '…';
        podium.appendChild(gap);
        podium.appendChild(row(myPos, 'Du', mine, 'is-me', gid));
      }
    }

    function setFeedback(text) { feedback.textContent = text || ''; }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var round = S.round;
      if (!round || !round.done) return;
      var name = inName.value.replace(/\s+/g, ' ').trim();
      if (name.length < 2 || name.length > 16) { setFeedback('Der Spitzname braucht 2 bis 16 Zeichen.'); inName.focus(); return; }
      if (!round.token) { setFeedback('Diese Runde lässt sich nicht mehr eintragen. Spiel einfach nochmal.'); return; }
      btnSubmit.disabled = true;
      setFeedback('');
      api('score', { method: 'POST', body: JSON.stringify({ game: round.gid, token: round.token, name: name, score: round.score, website: inHp.value }) })
        .then(function (d) {
          btnSubmit.disabled = false;
          if (d && d.ok) {
            round.token = null;
            S.lastName = name;
            if (d.top) S.tops[round.gid] = d.top;
            if (d.rank) S.ownIds[round.gid] = d.id;
            form.hidden = true; btnEnter.hidden = true; againMain(true);
            renderTop(round.gid);
            renderPodium(round.gid, 0);
            var txt = d.rank ? 'Eingetragen! Du bist auf Platz ' + d.rank + '.' : (d.message || 'Knapp vorbei, die Top 10 haben sich gerade geändert.');
            resultEl.textContent = txt;
            say(txt);
            announce(txt);
            btnAgain.focus({ preventScroll: true });
          } else {
            setFeedback((d && d.message) || 'Das hat nicht geklappt. Versuch es nochmal.');
          }
        });
    });

    /* Runden */
    function startRound(arg) {
      if (typeof arg !== 'string') arg = undefined;
      var g = S.game;
      if (!g || !S.inst) return;
      if (S.running && S.inst.abort) S.inst.abort();
      var round = { gid: g.id, token: null, score: 0, done: false, tries: 0, err: '' };
      /* Ticket holen. Klappt es nicht, während der Runde bis zu 3-mal neu versuchen */
      function ticket() {
        round.tries++;
        return api('start', { method: 'POST', body: JSON.stringify({ game: g.id }) }).then(function (d) {
          if (d && d.ok) { round.token = d.token; round.err = ''; return; }
          round.err = (d && d.message) || 'Der Server hat nicht geantwortet.';
          if (round.tries < 4 && !round.done && S.round === round) {
            return new Promise(function (res) { setTimeout(res, 4000); }).then(function () { if (!round.done && S.round === round) return ticket(); });
          }
        });
      }
      round.p = ticket();
      S.round = round;
      S.running = true; S.paused = false;
      form.hidden = true; btnEnter.hidden = true; setFeedback('');
      btnPause.disabled = false; renderPause();
      elMsg.classList.remove('is-on');
      showView(null);
      setScore(0);
      if (g.duration) setTime(g.duration, g.duration);
      stage.classList.add('is-running');
      ensureVisible();
      S.inst.start(arg);
      announce(g.title + ' läuft.');
    }

    function renderPause() { setTool(btnPause, S.paused ? TOOL.play : TOOL.pause, S.paused ? 'Fortsetzen' : 'Pause'); }

    function pause(on) {
      if (!S.running || S.paused === on) return;
      S.paused = on;
      S.inst.setPaused(on);
      renderPause();
      if (on) { showView('pause'); btnResume.focus({ preventScroll: true }); announce('Pausiert.'); }
      else { showView(null); }
    }

    function endRound(score, stats) {
      if (!S.running) return;
      var g = S.game, gid = g.id, round = S.round;
      S.running = false; S.paused = false;
      stage.classList.remove('is-running');
      btnPause.disabled = true; renderPause();
      setScore(score);
      if (g.duration) setTime(0, g.duration);
      round.score = score; round.done = true;

      var isNew = score > (S.best[gid] || 0);
      if (isNew) { S.best[gid] = score; elBest.textContent = fmt(score); }
      var rank = rankFor(gid, score);
      rankEl.textContent = rank[1];
      resultEl.textContent = fmt(score) + ' Punkte. ' + (isNew && score > 0 ? 'Neuer Rekord!' : rank[2]);
      statsEl.textContent = (g.stats && stats) ? g.stats(stats) : '';
      if (lastQuote && Date.now() - lastQuote.at < 4000 && !(stats && stats.headline) && statsEl.textContent.indexOf(lastQuote.text) < 0) statsEl.textContent = '„' + lastQuote.text + '“  ' + statsEl.textContent;
      lastQuote = null;
      statsEl.hidden = !statsEl.textContent;
      /* Spiele ohne Rangliste (z. B. zu zweit) liefern eine eigene Überschrift */
      if (stats && stats.headline) { rankEl.textContent = stats.headline; resultEl.textContent = stats.line || ''; }
      ctaEl.textContent = g.cta.text;
      ctaEl.href = HOME + g.cta.path;
      form.hidden = true; btnEnter.hidden = true; againMain(true);
      btnAgain.textContent = g.againLabel || 'Nochmal spielen';
      endExtras.forEach(function (b) { b.parentNode.removeChild(b); });
      endExtras = (g.endActions || []).map(function (a) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'mb4-btn mb4-btn--line mb4-btn--sm'; b.textContent = a.label;
        b.addEventListener('click', function () { startRound(a.arg); });
        btnAgain.parentNode.insertBefore(b, btnAgain);
        return b;
      });
      renderPodium(gid, 0);
      showView('end');
      tone(440, 660, 0.15, 'triangle', 0.07); tone(660, 880, 0.25, 'triangle', 0.07, 0.15);
      /* Kein Knopf im Fokus: Wer noch Enter/Leertaste drückt, löst sonst aus Versehen etwas aus */
      rankEl.setAttribute('tabindex', '-1'); rankEl.focus({ preventScroll: true });

      var base = 'Runde vorbei. ' + score + ' Punkte, ' + rank[1] + '.';
      /* Rangliste frisch holen, falls andere gerade nachgelegt haben */
      Promise.all([round.p, loadTop(gid)]).then(function () {
        if (S.round !== round || S.running) return;
        if (round.token && qualifies(gid, score)) {
          var pl = place(gid, score);
          entryText.textContent = 'Das reicht für Platz ' + pl + '! Trag dich ein.';
          if (S.lastName && !inName.value) inName.value = S.lastName;
          renderPodium(gid, score);
          btnEnter.textContent = '🏆 In die Rangliste (Platz ' + pl + ')';
          btnEnter.hidden = false; againMain(false);
          announce(base + ' Das reicht für Platz ' + pl + ' der Rangliste.');
        } else if (!round.token && qualifies(gid, score)) {
          /* Kein Ticket vom Server: Grund zeigen statt das Feld still wegzulassen */
          entryText.textContent = 'Das hätte für die Rangliste gereicht, aber Eintragen klappt gerade nicht: ' + round.err + ' Lade die Seite neu und versuch es nochmal.';
          entryBlocked(true);
          form.hidden = false;
          renderPodium(gid, 0);
          announce(base + ' Eintragen gerade nicht möglich.');
        } else {
          renderPodium(gid, 0);
          announce(base);
        }
      });
    }
    function entryBlocked(on) {
      Array.prototype.forEach.call(form.querySelectorAll('.mb4-label, .mb4-entry-row, .mb4-note'), function (el) { el.style.display = on ? 'none' : ''; });
      setFeedback('');
    }

    if (allBtn) allBtn.addEventListener('click', function () { toggleAll(allBox.hidden); });
    btnStart.addEventListener('click', startRound);
    btnAgain.addEventListener('click', startRound);
    btnRestart.addEventListener('click', startRound);
    btnResume.addEventListener('click', function () { pause(false); });
    btnPause.addEventListener('click', function () { pause(!S.paused); });
    btnHelp.addEventListener('click', function () {
      if (S.running) { pause(true); return; }
      showView('start');
      btnStart.focus({ preventScroll: true });
    });

    /* Fair wie am PC: Während einer Runde zählt nur ein Finger. Weitere gleichzeitige
       Berührungen werden abgefangen, bevor sie das Spiel erreichen. */
    stage.addEventListener('pointerdown', function (e) {
      /* Ausnahme: Spiele mit Steuerkreuz + Knopf (multiTouch: true) brauchen zwei Finger gleichzeitig */
      if (S.running && !S.paused && e.isPrimary === false && !(S.game && S.game.multiTouch)) { e.stopPropagation(); e.preventDefault(); }
    }, true);

    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(true); });
    window.addEventListener('blur', function () { pause(true); });

    document.addEventListener('keydown', function (e) {
      if (!S.running) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        /* Spiele mit eigenem Pausenmenü (BOOM) bekommen Esc selbst */
        if (!S.paused && S.game && S.game.ownPause && S.inst && S.inst.key && S.inst.key(e)) return;
        pause(!S.paused); return;
      }
      if (S.paused || e.ctrlKey || e.metaKey || e.altKey) return;
      if (S.inst && S.inst.key && S.inst.key(e)) e.preventDefault();
    });

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (S.inst && S.inst.resize) S.inst.resize();
        tiles.forEach(drawThumb);
      }, 150);
    });

    /* Spielauswahl als Kacheln */
    function drawThumb(g) {
      var c = g._thumb;
      var r = c.getBoundingClientRect();
      if (!r.width || !r.height || !g.thumb) return;
      var d = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
      var x = c.getContext('2d');
      x.setTransform(d, 0, 0, d, 0, 0);
      g.thumb(x, r.width, r.height);
    }
    function updateTile(gid) {
      tiles.forEach(function (g) {
        if (g.id !== gid) return;
        var top = S.tops[gid];
        g._rec.textContent = top && top.length ? 'Rekord: ' + fmt(top[0].score) + ' von ' + top[0].name : (top ? 'Noch kein Rekord' : ' ');
      });
    }

    /* Spiel-Code wird erst geladen, wenn jemand die Kachel wählt */
    var loading = {};
    function loadGame(id, cb) {
      if (full[id]) { if (cb) cb(full[id]); return; }
      if (cb) (waiters[id] = waiters[id] || []).push(cb);
      if (loading[id] || !ASSETS) return;
      loading[id] = true;
      var sc = document.createElement('script');
      sc.src = ASSETS + 'games/' + id + '.js' + (VER ? '?ver=' + encodeURIComponent(VER) : '');
      sc.async = true;
      sc.onerror = function () {
        loading[id] = false;
        var w = waiters[id] || []; delete waiters[id];
        w.forEach(function (fn) { fn(null); });
        if (sc.parentNode) sc.parentNode.removeChild(sc);
      };
      document.head.appendChild(sc);
    }

    function teardown() {
      if (S.inst) {
        if (S.running && S.inst.abort) S.inst.abort();
        if (S.inst.unmount) S.inst.unmount();
      }
      S.inst = null; S.game = null;
      fsKeyLock();
      S.running = false; S.paused = false; S.round = null;
      screen.innerHTML = '';
      stage.classList.remove('is-running');
    }

    function select(id, scroll) {
      var t = null;
      tiles.forEach(function (x) { if (x.id === id) t = x; });
      if (!t || id === S.sel) { if (scroll) ensureVisible(true); return; }
      teardown();
      S.sel = id;
      tiles.forEach(function (x) { x._tile.setAttribute('aria-pressed', String(x === t)); });
      stage.setAttribute('data-game', id);
      stage.setAttribute('aria-label', 'Spielfeld ' + t.title);
      elTitle.textContent = t.title;
      topGame.textContent = t.title;
      startTitle.textContent = t.title;
      startText.textContent = 'Spiel lädt …';
      helpBoxes.forEach(function (box) { box.innerHTML = ''; });
      btnStart.disabled = true;
      btnPause.disabled = true; renderPause();
      form.hidden = true; setFeedback(''); elMsg.classList.remove('is-on');
      elBest.textContent = fmt(S.best[id] || 0);
      setScore(0);
      renderTop(id);
      renderAll();
      if (S.booted) loadTop(id);
      showView('start');
      if (scroll) ensureVisible(true);
      loadGame(id, function (g) {
        if (S.sel !== id) return;
        if (!g) { startText.textContent = 'Das Spiel ließ sich nicht laden. Lade die Seite bitte neu.'; return; }
        setup(g);
      });
    }

    function setup(g) {
      S.game = g;
      fsKeyLock();
      var timed = !!g.duration;
      timeBox.hidden = !timed; barBox.hidden = !timed;
      if (timed) setTime(g.duration, g.duration);
      startText.textContent = g.startText;
      renderHelp(g);
      btnStart.disabled = false;
      S.inst = g.mount(ctx);
    }

    tiles.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mb4-tile';
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<span class="mb4-tile-pic" aria-hidden="true"><canvas></canvas></span><span class="mb4-tile-name"></span><span class="mb4-tile-rec"> </span>';
      b.querySelector('.mb4-tile-name').textContent = g.title;
      b.addEventListener('click', function () { if (mobile()) setCollapsed(true); select(g.id, true); updPick(); });
      ['pointerenter', 'focus', 'touchstart'].forEach(function (ev) { b.addEventListener(ev, function () { loadGame(g.id); }, { passive: true }); });
      tilesEl.appendChild(b);
      g._tile = b;
      g._thumb = b.querySelector('canvas');
      g._rec = b.querySelector('.mb4-tile-rec');
    });

    /* Handy: Kacheln als Karussell mit Pfeilen und Punkten */
    var car = document.createElement('div'); car.className = 'mb4-carousel';
    tilesEl.parentNode.insertBefore(car, tilesEl); car.appendChild(tilesEl);
    function arrow(dir) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'mb4-car-btn is-' + (dir < 0 ? 'prev' : 'next');
      b.setAttribute('aria-label', dir < 0 ? 'Vorherige Spiele' : 'Weitere Spiele');
      b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + (dir < 0 ? 'M12.5 4l-6 6 6 6' : 'M7.5 4l6 6-6 6') + '"/></svg>';
      b.addEventListener('click', function () { tilesEl.scrollBy({ left: dir * tilesEl.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); });
      car.appendChild(b);
      return b;
    }
    var carPrev = arrow(-1), carNext = arrow(1);
    /* Handy: Raster mit allen Spielen, nach der Wahl auf eine Zeile eingeklappt */
    function mobile() { return window.matchMedia && window.matchMedia('(max-width: 640px)').matches; }
    var pick = document.createElement('button'); pick.type = 'button'; pick.className = 'mb4-pick';
    pick.innerHTML = '<span class="mb4-pick-cur"></span><span class="mb4-pick-all"></span>';
    car.parentNode.insertBefore(pick, car);
    var pickCur = pick.querySelector('.mb4-pick-cur'), pickAll = pick.querySelector('.mb4-pick-all');
    function setCollapsed(on) {
      car.classList.toggle('is-collapsed', on);
      pick.setAttribute('aria-expanded', String(!on));
      pickAll.textContent = on ? 'Alle ' + tiles.length + ' Spiele ▾' : 'Zuklappen ▴';
      /* Vorschaubilder neu zeichnen, eingeklappt hatten sie keine Größe */
      if (!on && S.booted) requestAnimationFrame(function () { tiles.forEach(function (g) { drawThumb(g); }); });
    }
    function updPick() { var t = tiles.filter(function (x) { return x.id === S.sel; })[0]; pickCur.textContent = t ? '▶ ' + t.title : ''; }
    pick.addEventListener('click', function () { setCollapsed(!car.classList.contains('is-collapsed')); });
    setCollapsed(false);
    var dots = document.createElement('div'); dots.className = 'mb4-car-dots'; dots.setAttribute('aria-hidden', 'true');
    car.parentNode.insertBefore(dots, car.nextSibling);
    function carState() {
      var max = tilesEl.scrollWidth - tilesEl.clientWidth, x = tilesEl.scrollLeft, on = max > 4;
      car.classList.toggle('is-scroll', on);
      carPrev.hidden = !on || x < 4; carNext.hidden = !on || x > max - 4;
      var pages = on ? Math.ceil(tilesEl.scrollWidth / tilesEl.clientWidth - 0.05) : 0;
      if (dots.children.length !== pages) { dots.innerHTML = ''; for (var i = 0; i < pages; i++) dots.appendChild(document.createElement('span')); }
      var cur = Math.round(x / (tilesEl.clientWidth || 1));
      Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('is-on', i === Math.min(cur, pages - 1)); });
    }
    tilesEl.addEventListener('scroll', carState, { passive: true });
    window.addEventListener('resize', carState);
    setTimeout(carState, 50);

    var first = root.getAttribute('data-start-game');
    if (!first || !tiles.some(function (t) { return t.id === first; })) first = tiles[0].id;
    select(first, false);
    updPick();
    if (root.getAttribute('data-start-game') && mobile()) setCollapsed(true);
    if (first !== tiles[0].id) setTimeout(function () { var el = tiles.filter(function (t) { return t.id === first; })[0]._tile; tilesEl.scrollLeft = el.offsetLeft - (tilesEl.clientWidth - el.offsetWidth) / 2; }, 300);
    tiles.forEach(function (g) { drawThumb(g); loadTop(g.id); });
    S.booted = true;
    /* Solange niemand spielt: alle 30 Sekunden die aktuelle Rangliste nachladen */
    setInterval(function () {
      if (S.running || document.hidden || !S.sel) return;
      if (!form.hidden && document.activeElement === inName) return;
      loadTop(S.sel);
    }, 30000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
})();
/* Kachel: Käfer-Jagd */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'bugjagd',
    title: 'Käfer-Jagd',
    ranks: [
      [50, 'Kammerjäger!', 'Kein Käfer hat eine Chance.'],
      [40, 'Boss-Biene', 'Das ist ja großartig!'],
      [32, 'Senior-Biene', 'Routiniert gejagt.'],
      [25, 'Webdesigner', 'Sauberer Code, saubere Waben.'],
      [18, 'Azubiene', 'Schick gejagt.'],
      [12, 'Praktikant', 'Ordentlich gejagt.'],
      [6, 'Kindergarten', 'Da geht noch was.'],
      [0, 'Frisch geschlüpft', 'Erstmal warm werden. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var art = MBArcade.art, TAU = Math.PI * 2;
      g.fillStyle = '#111'; g.fillRect(0, 0, w, h);
      var r = h * 0.2, dx = r * Math.sqrt(3), cx0 = w / 2 - dx, cy0 = h / 2 - r * 1.5;
      for (var row = 0; row < 3; row++) for (var col = -1; col < 4; col++) {
        art.hex(g, cx0 + col * dx + (row % 2 ? dx / 2 : 0), cy0 + row * r * 1.5, r - 3, '#1A1A1A', '#363636', 3);
      }
      function bug(x, y, s, body) {
        g.save(); g.translate(x, y); g.scale(s, s);
        g.strokeStyle = '#111'; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-10, -4); g.lineTo(-18, -9); g.moveTo(-10, 5); g.lineTo(-19, 5); g.moveTo(-9, 13); g.lineTo(-16, 19);
        g.moveTo(10, -4); g.lineTo(18, -9); g.moveTo(10, 5); g.lineTo(19, 5); g.moveTo(9, 13); g.lineTo(16, 19); g.stroke();
        g.beginPath(); g.arc(0, -14, 7, 0, TAU); g.fillStyle = '#111'; g.fill();
        g.beginPath(); g.ellipse(0, 4, 13, 16, 0, 0, TAU); g.fillStyle = body; g.fill(); g.lineWidth = 2.5; g.stroke();
        g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 20); g.stroke();
        g.restore();
      }
      art.hex(g, cx0 + dx, cy0 + r * 1.5 + 0, r - 3, '#1A1A1A', '#FDC506', 3);
      bug(cx0 + dx, cy0 + r * 1.5, h / 110, '#D3272F');
      bug(cx0 + 2 * dx + dx / 2 + dx / 2, cy0, h / 150, '#FDC506');
    }
  });
})();
/* Kachel: Bienenstich */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'wespen',
    title: 'Bienenstich',
    ranks: [
      [2200, 'General', 'Die Wespen erzählen sich Geschichten über dich.'],
      [1600, 'Scharfschütze', 'Ein Schuss, ein Treffer.'],
      [1200, 'Artillerie', 'Schweres Geschütz aufgefahren.'],
      [900, 'Feldwebel', 'Der Stock steht stramm.'],
      [600, 'Unteroffizier', 'Die Truppe hört auf dich.'],
      [350, 'Gefreiter', 'Die ersten Treffer sitzen.'],
      [150, 'Flieger', 'Zum Dienst gemeldet.'],
      [0, 'Rekrut', 'Grundausbildung läuft noch. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#1E1630'); gr.addColorStop(0.5, '#6E2E3A'); gr.addColorStop(0.85, '#D9731F'); gr.addColorStop(1, '#FDC506');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.beginPath(); g.arc(w * 0.72, h * 0.78, h * 0.16, 0, TAU); g.fillStyle = '#FFF1B8'; g.fill();
      g.save(); g.scale(h / 600, h / 600);
      art.halde(g, 0.22 * w * 600 / h, 600, 420, 190, '#2B1622');
      g.restore();
      g.fillStyle = '#151515'; g.fillRect(0, h * 0.9, w, h * 0.1);
      g.save(); g.translate(w * 0.42, h * 0.42); g.scale(h / 75, h / 75); art.wasp(g, 0.7); g.restore();
      g.save(); g.translate(w * 0.8, h * 0.28); g.scale(-h / 160, h / 160); art.bee(g, 0.5); g.restore();
      var cx = w * 0.42 - h * 0.08, cy = h * 0.43, r = h * 0.14;
      g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, r, 0, TAU);
      g.moveTo(cx - r - 6, cy); g.lineTo(cx - 4, cy); g.moveTo(cx + 4, cy); g.lineTo(cx + r + 6, cy);
      g.moveTo(cx, cy - r - 6); g.lineTo(cx, cy - 4); g.moveTo(cx, cy + 4); g.lineTo(cx, cy + r + 6); g.stroke();
    }
  });
})();
/* Kachel: Revierflug */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'revier',
    title: 'Revierflug',
    ranks: [
      [100, 'Ruhrpott-Maverick', 'Einmal ums ganze Revier!'],
      [60, 'Top Gun', 'Einmal quer durchs Revier!'],
      [45, 'Fliegerass', 'Glück auf und Hals- und Beinbruch!'],
      [30, 'Kampfpilot', 'Die A40 von oben? Easy.'],
      [20, 'Pilot', 'Zwei Städte, null Kratzer.'],
      [10, 'Co-Pilot', 'Darf schon mal ans Steuer.'],
      [4, 'Flugschüler', 'Aus Herne raus ist schwer.'],
      [0, 'Bruchpilot', 'Mayday, Mayday! Nochmal.']
    ],
    thumb: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#0B0E1F'); gr.addColorStop(0.7, '#1B1F3A'); gr.addColorStop(1, '#3A2A3F');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var r = art.rng(5);
      g.fillStyle = '#fff';
      for (var i = 0; i < 30; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.6, 1.5, 1.5); }
      g.globalAlpha = 1;
      g.beginPath(); g.arc(w * 0.85, h * 0.2, h * 0.09, 0, TAU); g.fillStyle = '#F4EBC9'; g.fill();
      g.save(); g.scale(h / 600, h / 600);
      art.skyline(g, 0, w * 600 / h, 540, '#1E2340', art.rng(21), '#FDC506');
      g.restore();
      g.fillStyle = '#0F1016'; g.fillRect(0, h * 0.9, w, h * 0.1);
      function tower(x, top) {
        g.strokeStyle = '#4A5161'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(x - 14, h * 0.9); g.lineTo(x - 4, top + 10); g.moveTo(x + 14, h * 0.9); g.lineTo(x + 4, top + 10); g.stroke();
        g.strokeStyle = '#A3ABBF'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, top + 6, 8, 0, TAU); g.stroke();
      }
      tower(w * 0.55, h * 0.55); tower(w * 0.82, h * 0.45);
      g.fillStyle = '#2B303B'; g.fillRect(w * 0.55 - 14, 0, 28, h * 0.22); g.fillStyle = '#FDC506'; g.fillRect(w * 0.55 - 16, h * 0.22, 32, 5);
      g.save(); g.translate(w * 0.3, h * 0.42); g.rotate(-0.25); g.scale(h / 90, h / 90); art.bee(g, 0.6); g.restore();
    }
  });
})();
/* Kachel: Bienentanz */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'polonaise',
    title: 'Bienentanz',
    ranks: [
      [1500, 'Polonaise-Legende', 'Ganz Herne tanzt mit!'],
      [1000, 'Schwarmkönigin', 'Die ganze Wiese tanzt mit!'],
      [700, 'Partybiene', 'Rave im Bienenstock!'],
      [500, 'Tanzprofi', 'Die Tanzfläche gehört dir.'],
      [300, 'Tanzbiene', 'Schöner Schwarm.'],
      [150, 'Taktgefühl', 'Der Rhythmus stimmt.'],
      [50, 'Schunkelbiene', 'Ein paar tanzen schon mit.'],
      [0, 'Mauerblümchen', 'Allein tanzt es sich schlecht. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var c = h / 3.6, ox = (w - Math.ceil(w / c) * c) / 2;
      g.fillStyle = '#0F120E'; g.fillRect(0, 0, w, h);
      for (var y = 0; y * c < h; y++) for (var x = 0; x * c < w + c; x++) {
        g.fillStyle = (x + y) % 2 ? '#1A2416' : '#1E2A19';
        g.fillRect(ox + x * c, y * c, c + 1, c + 1);
      }
      function at(cx, cy) { return [ox + (cx + 0.5) * c, (cy + 0.5) * c]; }
      var f = at(Math.floor(w / c) - 0.6, 0.75);
      var gl = g.createRadialGradient(f[0], f[1], 2, f[0], f[1], c * 0.8);
      gl.addColorStop(0, 'rgba(253,197,6,0.6)'); gl.addColorStop(1, 'rgba(253,197,6,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(f[0], f[1], c * 0.8, 0, TAU); g.fill();
      g.beginPath(); g.arc(f[0], f[1], c * 0.24, 0, TAU); g.fillStyle = '#FDC506'; g.fill();
      g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke();
      /* Kopf rechts oben, Schlange knickt nach unten links ab */
      var pts = [[2.9, 0.75, 0], [1.9, 0.75, 0], [0.9, 0.75, 0], [0.9, 1.75, -1.57], [0.9, 2.75, -1.57], [-0.1, 2.75, 0]];
      var shift = Math.max(0, Math.floor(w / c / 2) - 2);
      for (var i = pts.length - 1; i >= 0; i--) {
        var q = at(pts[i][0] + shift, pts[i][1]);
        g.save(); g.translate(q[0], q[1]);
        if (i === 0) {
          var hg = g.createRadialGradient(0, 0, 2, 0, 0, c * 0.7);
          hg.addColorStop(0, 'rgba(253,197,6,0.4)'); hg.addColorStop(1, 'rgba(253,197,6,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(0, 0, c * 0.7, 0, TAU); g.fill();
        }
        g.rotate(pts[i][2]);
        if (pts[i][2] < -1) g.scale(1, -1);
        var s = c / (i === 0 ? 46 : 46);
        g.scale(s, s);
        if (i === 0) art.queen(g, 0.6); else art.bee(g, (i % 2) ? 0.2 : 0.8);
        g.restore();
      }
    }
  });
})();
/* Kachel: A40-Flitzer */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'flitzer',
    title: 'A40-Flitzer',
    ranks: [
      [8000, 'Venlo-Rakete', 'Mehr Punkte als in Flensburg!'],
      [5000, 'Ruhrschnellweg-Profi', 'Der Feierabendverkehr hat keine Chance.'],
      [3500, 'Spurwechsel-Profi', 'Blinker? Braucht man nicht.'],
      [2500, 'Probezeit', 'Jetzt bloß nix riskieren.'],
      [1600, 'Führerschein bestanden', 'Lappen in der Tasche!'],
      [1000, 'Erste Fahrstunde', 'Der Fahrlehrer schwitzt noch.'],
      [400, 'Fahrschüler', 'Spiegel, Schulterblick, los!'],
      [0, 'Durchgefallen', 'Nochmal in die Theorie.']
    ],
    thumb: function (g, w, h) {
      g.fillStyle = '#132219'; g.fillRect(0, 0, w, h);
      var r = art.rng(9);
      for (var i = 0; i < 14; i++) {
        var tx = r() < 0.5 ? r() * w * 0.16 : w - r() * w * 0.16, ty = r() * h, tr = h * (0.05 + r() * 0.05);
        g.fillStyle = '#1C3A25'; g.beginPath(); g.arc(tx, ty, tr, 0, TAU); g.fill();
        g.fillStyle = '#28502F'; g.beginPath(); g.arc(tx - tr * 0.25, ty - tr * 0.25, tr * 0.55, 0, TAU); g.fill();
      }
      var lw = Math.min(w * 0.17, h * 0.3), L = w / 2 - lw * 2, R = w / 2 + lw * 2, s = lw / 84;
      g.fillStyle = '#2A2D35'; g.fillRect(L - 6, 0, R - L + 12, h);
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(L, 0, 2, h); g.fillRect(R - 2, 0, 2, h);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      for (var b = 1; b < 4; b++) for (var y = -10; y < h; y += h * 0.22) g.fillRect(L + b * lw - 1, y, 2, h * 0.11);
      function lane(i) { return L + (i + 0.5) * lw; }
      function car(i, y, body, roof) { g.save(); g.translate(lane(i), y); g.scale(s, s); art.car(g, body, roof); g.restore(); }
      car(0, h * 0.25, '#2F6FD0', '#4C86E0');
      car(2, h * 0.12, '#D3272F', '#E04A50');
      car(3, h * 0.48, '#C8CDD6', '#E3E6EC');
      var px = lane(1) + lw * 0.3, py = h * 0.74;
      var cone = g.createLinearGradient(0, py - 37 * s, 0, py - 200 * s);
      cone.addColorStop(0, 'rgba(255,240,190,0.35)'); cone.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = cone; g.beginPath();
      g.moveTo(px - 16 * s, py - 37 * s); g.lineTo(px + 16 * s, py - 37 * s); g.lineTo(px + 50 * s, py - 200 * s); g.lineTo(px - 50 * s, py - 200 * s); g.closePath(); g.fill();
      g.save(); g.translate(px, py); g.rotate(0.2); g.scale(s, s); art.flitzer(g, 0.7); g.restore();
      g.fillStyle = 'rgba(255,255,255,0.3)';
      for (var k = 0; k < 5; k++) g.fillRect(L + 6 + k * 9, (k * 37) % h, 2, h * 0.18);
    }
  });
})();
/* Kachel: Website-Abriss */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'abriss',
    title: 'Website-Abriss',
    ranks: [
      [3000, 'Abrissbirne', 'Da steht kein Stein mehr.'],
      [2000, 'Presslufthammer', 'Die Nachbarn sind begeistert.'],
      [1500, 'Bauleiter', 'Das kriegen wir bis Freitag hin.'],
      [1000, 'Polier', 'Wird schon halten.'],
      [700, 'Maurer', 'Pi mal Daumen. Passt.'],
      [400, 'Handlanger', 'Drei gucken, einer arbeitet.'],
      [150, 'Bau-Azubi', 'Holt erstmal Brötchen für alle.'],
      [0, 'Kaffeepause', 'Die alte Seite steht noch. Erstmal \'n Bütterken. Nochmal!']
    ],
    thumb: function (g, w, h) {
      g.fillStyle = '#0E0E10'; g.fillRect(0, 0, w, h);
      var x = w * 0.06, y = h * 0.08, ww = w * 0.88, hh = h * 0.84;
      g.fillStyle = '#C0C0C0'; g.fillRect(x, y, ww, hh);
      var tb = g.createLinearGradient(x, 0, x + ww, 0); tb.addColorStop(0, '#000080'); tb.addColorStop(1, '#1084D0');
      g.fillStyle = tb; g.fillRect(x + 3, y + 3, ww - 6, h * 0.08);
      g.fillStyle = '#D3E6C3'; g.fillRect(x + 6, y + h * 0.14, ww - 12, hh - h * 0.17);
      var gr = g.createLinearGradient(x, 0, x + ww, 0);
      ['#E5322D', '#FF8C1A', '#FDC506', '#2E9E4A', '#2F6FD0'].forEach(function (c, i) { gr.addColorStop(i / 4, c); });
      g.font = '700 ' + h * 0.12 + 'px "Comic Sans MS", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = gr; g.fillText('Willkommen!!!', w * 0.47, y + h * 0.26);
      g.fillStyle = '#FFFF00'; g.fillRect(x + 10, y + h * 0.36, ww - 20, h * 0.08);
      g.fillStyle = '#FFFFFF'; g.fillRect(x + 10, y + h * 0.48, ww * 0.28, h * 0.36);
      g.fillStyle = '#0000EE'; for (var i = 0; i < 4; i++) g.fillRect(x + 16, y + h * (0.53 + i * 0.075), ww * 0.18, 2);
      g.fillStyle = '#FDC506'; g.fillRect(x + ww * 0.34, y + h * 0.48, ww * 0.6, h * 0.16);
      g.save(); g.translate(x + ww * 0.34, y + h * 0.48); g.rotate(0.12); g.fillStyle = '#C0C0C0'; g.fillRect(10, h * 0.22, ww * 0.25, h * 0.12); g.restore();
      g.save(); g.translate(x + ww * 0.78, y + h * 0.78); g.rotate(-0.4); g.fillStyle = '#111'; g.fillRect(-ww * 0.12, -h * 0.06, ww * 0.22, h * 0.12); g.restore();
      function crack(cx, cy, s) {
        g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath();
        for (var a = 0; a < TAU; a += 0.8) { g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a + 0.3) * s); g.lineTo(cx + Math.cos(a + 0.2) * s * 1.7, cy + Math.sin(a) * s * 1.7); }
        g.stroke();
      }
      crack(w * 0.62, h * 0.32, h * 0.11); crack(w * 0.3, h * 0.66, h * 0.08);
      var sc = h / 120;
      g.save(); g.translate(w * 0.66, h * 0.32); g.scale(sc, sc); g.rotate(-1.1);
      g.fillStyle = '#9A6332'; g.fillRect(-4, -6, 8, 34); g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(-4, -6, 8, 34);
      g.fillStyle = '#A3ABBF'; g.fillRect(-15, -18, 30, 13); g.strokeRect(-15, -18, 30, 13);
      g.restore();
      for (var p = 0; p < 10; p++) { g.fillStyle = ['#E5322D', '#FDC506', '#C0C0C0'][p % 3]; g.fillRect(w * 0.55 + Math.cos(p) * h * 0.18, h * 0.3 + Math.sin(p * 1.7) * h * 0.12, 4, 4); }
      g.save(); g.translate(w * 0.2, h * 0.3); g.scale(h / 260, h / 260); art.bee(g, 0.6); g.restore();
    }
  });
})();
/* Kachel: Wespennest */
(function () {
  'use strict';
  var TAU = Math.PI * 2, SQ3 = Math.sqrt(3), art = MBArcade.art;
  MBArcade.tile({
    id: 'nester',
    title: 'Wespennest',
    ranks: [
      [4000, 'Nest-Orakel', 'Du siehst durch Wachs.'],
      [2500, 'Wespenflüsterer', 'Die Nester verraten sich von selbst.'],
      [1600, 'Wespenradar', 'Du riechst die Nester.'],
      [1000, 'Wespen-Entschärfer', 'Kein Nest geht hoch.'],
      [600, 'Fingerspitzengefühl', 'Wabe für Wabe.'],
      [300, 'Auf Zehenspitzen', 'Bloß keine Wespe aufwecken.'],
      [100, 'Angsthase', 'Nur ganz vorsichtig angetippt.'],
      [0, 'Ins Wespennest gestochen', 'Autsch. Nochmal!']
    ],
    thumb: function (g, w, h) {
      g.fillStyle = '#14120E'; g.fillRect(0, 0, w, h);
      var r = h / 6.2, nums = { '2,1': 1, '3,1': 2, '1,2': 1, '4,2': 3, '2,3': 2, '3,3': 1 };
      function hex(x, y, rr) { g.beginPath(); for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
      var cols = Math.ceil(w / (SQ3 * r)) + 1;
      for (var y = 0; y < 5; y++) for (var x = 0; x < cols; x++) {
        var cx = SQ3 * r * (x + (y % 2 ? 0.5 : 0)) - r * 0.4, cy = r * 0.7 + 1.5 * r * y, key = x + ',' + y;
        var open = (x >= 1 && x <= 4 && y >= 1 && y <= 3);
        hex(cx, cy, r * 0.93);
        g.fillStyle = open ? '#6A5012' : '#2C2822'; g.fill();
        g.lineWidth = 2; g.strokeStyle = open ? '#4A380C' : '#6B5A2A'; g.stroke();
        if (nums[key]) {
          g.fillStyle = ['', '#5FA8E8', '#5CC46A', '#FF7A6B'][nums[key]]; g.font = '800 ' + r * 0.9 + 'px Poppins, sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(nums[key]), cx, cy + 1);
        }
        if (key === '5,2') {
          g.fillStyle = '#E5322D'; g.beginPath(); g.moveTo(cx - r * 0.2, cy - r * 0.45); g.lineTo(cx + r * 0.4, cy - r * 0.25); g.lineTo(cx - r * 0.2, cy - r * 0.05); g.fill();
          g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - r * 0.2, cy - r * 0.5); g.lineTo(cx - r * 0.2, cy + r * 0.45); g.stroke();
        }
      }
      var nx = w * 0.8, ny = h * 0.55;
      g.beginPath(); g.ellipse(nx, ny, r * 0.75, r * 0.9, 0, 0, TAU); g.fillStyle = '#B8AE9C'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(nx, ny + r * 0.55, r * 0.2, r * 0.14, 0, 0, TAU); g.fill();
      g.save(); g.translate(w * 0.86, h * 0.22); g.scale(-h / 150, h / 150); art.wasp(g, 0.6); g.restore();
      g.save(); g.translate(w * 0.66, h * 0.86); g.scale(h / 190, h / 190); art.wasp(g, 0.2); g.restore();
    }
  });
})();
/* Kachel: Wabenwacht */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'wacht',
    title: 'Wespen-Invasion',
    ranks: [
      [9000, 'Retter des Universums', 'Möge der Stachel mit dir sein.'],
      [6000, 'Invasions-Stopper', 'Widerstand ist zwecklos? Nicht hier.'],
      [4500, 'Galaxie-Wächter', 'Treffsicher bis zur letzten Welle.'],
      [3000, 'Abfangjäger', 'Keine Wespe kommt durch.'],
      [2000, 'Stachel-Kanonier', 'Die erste Welle hat keine Chance.'],
      [1000, 'Raumkadett', 'Die ersten Treffer sitzen.'],
      [400, 'Sternengucker', 'Wespen, unendliche Weiten …'],
      [0, 'Entführt', 'Die Wespen haben dich mitgenommen. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#07091A'); gr.addColorStop(1, '#2A1E33');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var r = art.rng(3);
      g.fillStyle = '#fff';
      for (var i = 0; i < 30; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.8, 1.5, 1.5); }
      g.globalAlpha = 1;
      var s = h / 150, cols = Math.max(4, Math.floor(w / (h * 0.24)));
      for (var row = 0; row < 3; row++) for (var c = 0; c < cols; c++) {
        var x = w * (c + 0.5) / cols + (row % 2 ? 4 : -4), y = h * (0.14 + row * 0.15);
        g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.scale(s, s);
        if (row === 0) art.hornet(g, 0.5); else art.wasp(g, (c % 2) ? 0.2 : 0.8, row === 2 ? '#FF8A3D' : undefined, row === 2 ? '#2A1408' : undefined);
        g.restore();
      }
      [0.25, 0.5, 0.75].forEach(function (fx) {
        for (var k = 0; k < 5; k++) art.hex(g, w * fx - 12 + k * 6, h * 0.72 + (k % 2) * 4, 4, '#F2B705', 'rgba(0,0,0,0.5)', 1);
      });
      var bx = w * 0.42, by = h * 0.88;
      g.fillStyle = '#FDC506';
      [[bx, by - h * 0.2], [bx, by - h * 0.42]].forEach(function (p) { g.beginPath(); g.moveTo(p[0], p[1] - 6); g.lineTo(p[0] + 2.5, p[1] + 2); g.lineTo(p[0] - 2.5, p[1] + 2); g.closePath(); g.fill(); });
      g.save(); g.translate(bx, by); g.rotate(-Math.PI / 2); g.scale(h / 140, h / 140); art.bee(g, 0.6); g.restore();
    }
  });
})();
/* Kachel: Pollenpfad */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'pfad',
    title: 'Pollenrausch',
    ranks: [
      [40000, 'Spielhallen-Legende', 'Du kennst jeden Gang.'],
      [30000, 'Highscore-Jäger', 'Kein Pollen bleibt liegen.'],
      [20000, 'Wespen-Jäger', 'Jetzt rennen die Wespen.'],
      [12000, 'Vielfraß', 'Futtern wie bei Muttern.'],
      [7000, 'Labyrinth-Läufer', 'Zwei Labyrinthe gemeistert.'],
      [4000, 'Pollenschlucker', 'Der Magen knurrt noch.'],
      [1500, 'Naschkatze', 'Nur mal kurz probiert.'],
      [0, 'Insert Coin', 'Die Wespen waren schneller. Nochmal!']
    ],
    thumb: function (g, w, h) {
      g.fillStyle = '#100E09'; g.fillRect(0, 0, w, h);
      var t = h / 6, cols = Math.ceil(w / t);
      var M = ['#########################', '#.......#.......#.......#', '#.##.##.#.##.##...##.##.#', '#.......o.......#.......#', '#.##.#####.###.##.###.#.#', '#########################'];
      for (var y = 0; y < 6; y++) for (var x = 0; x < cols; x++) {
        var c = M[y][x % 24];
        if (c === '#') {
          g.fillStyle = '#2B2412'; g.fillRect(x * t, y * t, t + 0.5, t + 0.5);
          g.strokeStyle = '#FDC506'; g.lineWidth = 1.6;
          if (y < 5 && M[y + 1][x % 24] !== '#') { g.beginPath(); g.moveTo(x * t, y * t + t - 1); g.lineTo(x * t + t, y * t + t - 1); g.stroke(); }
          if (y > 0 && M[y - 1][x % 24] !== '#') { g.beginPath(); g.moveTo(x * t, y * t + 1); g.lineTo(x * t + t, y * t + 1); g.stroke(); }
        } else if (c === '.' && !(y === 3 && x < 4)) { g.beginPath(); g.arc(x * t + t / 2, y * t + t / 2, t * 0.1, 0, TAU); g.fillStyle = '#FDC506'; g.fill(); }
        else if (c === 'o') {
          var jx = x * t + t / 2, jy = y * t + t / 2, j = t * 0.32;
          g.fillStyle = '#E9A800'; g.strokeStyle = '#111'; g.lineWidth = 1.2;
          g.fillRect(jx - j * 0.8, jy - j * 0.5, j * 1.6, j * 1.4); g.strokeRect(jx - j * 0.8, jy - j * 0.5, j * 1.6, j * 1.4);
          g.fillStyle = '#7A4A1A'; g.fillRect(jx - j * 0.9, jy - j * 0.95, j * 1.8, j * 0.5);
        }
      }
      g.save(); g.translate(t * 3.5, t * 3.5); g.scale(t / 40, t / 40); art.bee(g, 0.6); g.restore();
      g.save(); g.translate(t * 11.5, t * 3.5); g.scale(-t / 52, t / 52); art.wasp(g, 0.5, '#FF5A4A', '#2A0E0A'); g.restore();
      g.save(); g.translate(t * 14.5, t * 1.5); g.scale(-t / 52, t / 52); art.wasp(g, 0.2, '#7FA7D9', '#203050'); g.restore();
    }
  });
})();
/* Kachel: Wabenbau */
(function () {
  'use strict';
  var SQ3 = Math.sqrt(3);
  MBArcade.tile({
    id: 'wabenbau',
    title: 'Wabenbau',
    ranks: [
      [40000, 'Wabenwunder', 'Du siehst jetzt überall Waben, oder?'],
      [25000, 'Lückenlos', 'Nicht mal ein Pollen passt dazwischen.'],
      [15000, 'Ordnungsamt', 'Hier liegt nix schief.'],
      [8000, 'Umzugs-Held', 'Drei Zimmer in einen Transporter.'],
      [4000, 'Spülmaschinen-Profi', 'Alles hat seinen Platz.'],
      [2000, 'Kofferraum-Packer', 'Urlaubsgepäck? Passt.'],
      [700, 'Lückenfüller', 'Irgendwo passt\'s schon rein.'],
      [0, 'Chaos-Biene', 'Das lange Teil kam nie. Nochmal!']
    ],
    thumb: function (g, w, h) {
      g.fillStyle = '#14100A'; g.fillRect(0, 0, w, h);
      var r = h / 9.5, cols = Math.ceil(w / (1.5 * r)) + 1;
      function hex(x, y, rr) { g.beginPath(); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
      var fill = { '0,4': '#FDC506', '1,4': '#FF9F1A', '2,4': '#FDC506', '3,4': '#5CC46A', '4,4': '#7FD3FF', '5,4': '#FDC506', '6,4': '#FF8AD8', '7,4': '#E9A800', '8,4': '#FDC506', '9,4': '#FF9F1A',
        '0,3': '#E9A800', '1,3': '#5CC46A', '3,3': '#FF8AD8', '4,3': '#FDC506', '6,3': '#7FD3FF', '7,3': '#FDC506', '9,3': '#5CC46A', '2,3': '#FF9F1A',
        '4,1': '#FF8AD8', '4,0': '#FF8AD8', '5,1': '#FF8AD8', '5,0': '#FF8AD8' };
      for (var c = 0; c < cols; c++) for (var rw = 0; rw < 5; rw++) {
        var x = r + c * 1.5 * r - r * 0.5, y = SQ3 * r * (rw + 0.5) + (c & 1 ? SQ3 * r / 2 : 0) - r * 0.2, f = fill[c + ',' + rw];
        hex(x, y, r * 0.93);
        g.fillStyle = f || '#221C0E'; g.fill();
        g.lineWidth = f ? 1.6 : 1; g.strokeStyle = f ? '#111' : 'rgba(253,197,6,0.15)'; g.stroke();
        if (f) { g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.4, r * 0.2, r * 0.1, -0.4, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill(); }
      }
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, SQ3 * r * 4.5 + r * 0.6); g.lineTo(w, SQ3 * r * 4.5 + r * 0.6); g.stroke();
    }
  });
})();
/* Kachel: Bienen-Solitär */
(function () {
  'use strict';
  var art = MBArcade.art, rr = art.rrect;
  MBArcade.tile({
    id: 'solitaer',
    title: 'Bienen-Solitär',
    ranks: [
      [3000, 'Abteilungsleiter', 'Jetzt spielt der Chef selber.'],
      [2500, 'Solitär-Ass', 'Blitzsauber sortiert!'],
      [2000, 'Stapelprofi', 'Alles an seinem Platz.'],
      [1500, 'Überstunden-Biene', 'Offiziell am Arbeiten.'],
      [900, 'Schnell-Wegklicker', 'Keiner hat was gesehen.'],
      [500, 'Bürobiene', 'Der Chef guckt grad nicht.'],
      [200, 'Mittagspause', 'Nur eine Runde, versprochen.'],
      [0, 'Mischmasch', 'Die Karten waren gemein. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var bg = g.createRadialGradient(w / 2, h * 0.4, 5, w / 2, h * 0.4, w * 0.7);
      bg.addColorStop(0, '#1F4A2C'); bg.addColorStop(1, '#0F2617');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      var cw = h * 0.42, ch = cw * 1.4;
      function face(x, y, rank, red, rot) {
        g.save(); g.translate(x, y); g.rotate(rot);
        rr(g, -cw / 2, -ch / 2, cw, ch, cw * 0.1); g.fillStyle = '#FFF8E6'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#111'; g.stroke();
        g.font = '800 ' + cw * 0.32 + 'px Poppins, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = red ? '#C0262F' : '#1A1A1A';
        g.fillText(rank, -cw / 2 + cw * 0.08, -ch / 2 + cw * 0.05);
        if (rank === 'K') { g.translate(0, ch * 0.1); g.scale(cw / 80, cw / 80); art.queen(g, 0.5); }
        else if (red) art.hex(g, 0, ch * 0.08, cw * 0.22, '#E8702A', null);
        else { g.beginPath(); g.ellipse(0, ch * 0.1, cw * 0.15, cw * 0.19, 0, 0, Math.PI * 2); g.fillStyle = '#1E1E1E'; g.fill(); }
        g.restore();
      }
      function back(x, y, rot) {
        g.save(); g.translate(x, y); g.rotate(rot);
        rr(g, -cw / 2, -ch / 2, cw, ch, cw * 0.1); g.fillStyle = '#A8650F'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#111'; g.stroke();
        rr(g, -cw / 2 + 3, -ch / 2 + 3, cw - 6, ch - 6, cw * 0.07); g.strokeStyle = '#FDC506'; g.stroke();
        g.font = '900 ' + cw * 0.28 + 'px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FDC506'; g.fillText('MB', 0, 0);
        g.restore();
      }
      back(w * 0.2, h * 0.52, -0.2);
      face(w * 0.38, h * 0.48, '7', true, -0.08);
      face(w * 0.56, h * 0.5, 'A', false, 0.06);
      face(w * 0.76, h * 0.47, 'K', true, 0.18);
    }
  });
})();
/* Kachel: Hummelhopser */
(function () {
  'use strict';
  var art = MBArcade.art, rr = art.rrect;
  MBArcade.tile({
    id: 'hopser',
    title: 'Hummelhopser',
    ranks: [
      [200, 'Unplattbar', 'Kein Auto kriegt dich.'],
      [140, 'Ruhrpott-Hopser', 'Quer durchs halbe Revier.'],
      [100, 'Rush-Hour-Hummel', 'Feierabendverkehr? Kein Problem.'],
      [70, 'Emscher-Springer', 'Trockene Füße bewahrt.'],
      [45, 'Ampelflitzer', 'Bei Gelb noch rüber.'],
      [25, 'Schülerlotse', 'Die ersten Straßen geschafft.'],
      [10, 'Bordsteinhummel', 'Der Bordstein ist dein Freund.'],
      [0, 'Plattgefahren', 'Erst links, dann rechts schauen. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var t = h / 5;
      var rows = ['#67B954', '#3A3D46', '#3A3D46', '#3B7FB8', '#5DAE4B'];
      rows.forEach(function (c, i) { g.fillStyle = c; g.fillRect(0, i * t, w, t + 1); });
      g.fillStyle = 'rgba(255,255,255,0.5)'; for (var x = 0; x < w; x += t) g.fillRect(x + t * 0.15, 2 * t - 1, t * 0.5, 2);
      function car(x, y, c1, c2, dir) { g.save(); g.translate(x, y); g.rotate(dir * Math.PI / 2); g.scale(t / 84, t / 84); art.car(g, c1, c2); g.restore(); }
      car(w * 0.25, t * 1.5, '#D3272F', '#E04A50', 1); car(w * 0.8, t * 1.5, '#2F6FD0', '#4C86E0', 1); car(w * 0.55, t * 2.5, '#F2F2F2', '#FFFFFF', -1);
      rr(g, w * 0.1, t * 3.2, w * 0.3, t * 0.6, t * 0.25); g.fillStyle = '#7A5532'; g.fill(); g.strokeStyle = '#3A2814'; g.lineWidth = 2; g.stroke();
      rr(g, w * 0.6, t * 3.2, w * 0.35, t * 0.6, t * 0.25); g.fillStyle = '#7A5532'; g.fill(); g.stroke();
      [[0.15, 0.5], [0.85, 0.5], [0.9, 4.5]].forEach(function (p) { g.fillStyle = '#2E6B33'; g.beginPath(); g.arc(w * p[0], t * p[1], t * 0.38, 0, Math.PI * 2); g.fill(); });
      g.save(); g.translate(w * 0.5, t * 4.4); g.scale(t / 52, t / 52); art.bumble(g, 0.6); g.restore();
    }
  });
})();
/* Kachel: Honigdieb */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art, rr = art.rrect;
  MBArcade.tile({
    id: 'honigdieb',
    title: 'Honigdieb',
    ranks: [
      [2200, 'Meistgesucht', 'Dein Steckbrief hängt in jeder Imkerei.'],
      [1600, 'Meisterdieb', 'Quer durchs ganze Revier.'],
      [1150, 'Phantom der Halde', 'Nur noch ein Summen in der Nacht.'],
      [800, 'Ganove', 'Klebrige Finger, weiße Weste.'],
      [520, 'Hakenschläger', 'Dem Spray immer einen Schritt voraus.'],
      [300, 'Gelegenheitsdieb', 'Gelegenheit macht Diebe.'],
      [120, 'Taschendieb', 'Nur ein Löffelchen Honig.'],
      [0, 'Ertappt', 'Auf frischer Tat. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0B0E1F'); gr.addColorStop(1, '#4A2E45');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.save(); g.scale(h / 600, h / 600); art.skyline(g, 0, w * 600 / h, 470, '#1C2140', art.rng(31), '#FDC506'); g.restore();
      g.fillStyle = '#16171F'; g.fillRect(0, h * 0.82, w, h * 0.18);
      g.beginPath(); g.arc(w * 0.82, h * 0.18, h * 0.08, 0, TAU); g.fillStyle = '#F4EBC9'; g.fill();
      rr(g, w * 0.78, h * 0.66, h * 0.1, h * 0.16, 3); g.fillStyle = '#3F4655'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.stroke();
      g.save(); g.translate(w * 0.5, h * 0.58); g.rotate(-0.3); g.scale(h / 120, h / 120); art.bee(g, 0.6);
      rr(g, -12, 10, 18, 18, 4); g.fillStyle = '#E9A800'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke(); g.restore();
      g.save(); g.translate(w * 0.16, h * 0.82); g.scale(h / 260, h / 260);
      g.strokeStyle = '#1E2A3A'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -40); g.lineTo(14, -2); g.moveTo(0, -40); g.lineTo(-14, -2); g.stroke();
      rr(g, -14, -88, 28, 52, 9); g.fillStyle = '#3F6E9E'; g.fill(); g.beginPath(); g.arc(0, -100, 13, 0, TAU); g.fillStyle = '#F1C9A5'; g.fill();
      rr(g, -24, -84, 12, 34, 5); g.fillStyle = '#FDC506'; g.fill(); g.restore();
    }
  });
})();
/* Kachel: Honigknaller */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art, rr = art.rrect;
  MBArcade.tile({
    id: 'knaller',
    title: 'Bombenstimmung',
    ranks: [
      [12000, 'Bombenerfolg', 'Der Stock gehört dir.'],
      [8000, 'Granate', 'Du bist echt \'ne Granate.'],
      [5000, 'Bombig', 'Läuft bei dir.'],
      [3000, 'Kawumm-Biene', 'Da wackeln die Waben.'],
      [1500, 'Zündstoff', 'Langsam wird\'s explosiv.'],
      [800, 'Knallkopf', 'Erst zünden, dann denken.'],
      [300, 'Rohrkrepierer', 'Selbst hochgegangen? Passiert.'],
      [0, 'Blindgänger', 'Ist nicht hochgegangen. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var c = h / 5, cols = Math.ceil(w / c);
      for (var y = 0; y < 5; y++) for (var x = 0; x < cols; x++) {
        var X = x * c, Y = y * c, hard = y === 0 || y === 4 || (x % 2 === 0 && y % 2 === 0), soft = !hard && (x * 7 + y * 3) % 5 === 0 && x > 2;
        g.fillStyle = hard ? '#3A3226' : (x + y) % 2 ? '#2A2312' : '#2E2614'; g.fillRect(X, Y, c + 0.5, c + 0.5);
        if (hard) art.hex(g, X + c / 2, Y + c / 2, c * 0.4, '#4A4030', null);
        if (soft) { rr(g, X + 2, Y + 2, c - 4, c - 4, 4); g.fillStyle = '#E9A800'; g.fill(); }
      }
      var fx = c * 4.5, fy = c * 2.5;
      [[0, 0], [1, 0], [2, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var X = fx + d[0] * c, Y = fy + d[1] * c, gr = g.createRadialGradient(X, Y, 1, X, Y, c * 0.65);
        gr.addColorStop(0, 'rgba(255,246,214,1)'); gr.addColorStop(0.5, 'rgba(255,210,74,0.95)'); gr.addColorStop(1, 'rgba(255,90,26,0)');
        g.fillStyle = gr; g.fillRect(X - c, Y - c, c * 2, c * 2);
      });
      g.save(); g.translate(c * 1.5, c * 1.5); g.scale(c / 55, c / 55); art.bee(g, 0.5); g.restore();
      g.save(); g.translate(c * 6.5, c * 1.5); g.scale(-c / 70, c / 70); art.wasp(g, 0.5); g.restore();
      g.beginPath(); g.arc(c * 2.5, c * 3.55, c * 0.32, 0, TAU); g.fillStyle = '#2A2018'; g.fill(); g.fillStyle = '#FDC506'; g.fillRect(c * 2.18, c * 3.5, c * 0.64, c * 0.1);
    }
  });
})();
/* Kachel: Honigflipper */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'flipper',
    title: 'Honigflipper',
    ranks: [
      [150000, 'Flipperkönig', 'Der Tisch gehört dir. Tilt? Nie gehört.'],
      [80000, 'Bumper-Baron', 'Die Honigtöpfe glühen noch.'],
      [40000, 'Kugelflüsterer', 'Die Kugel macht, was du willst.'],
      [20000, 'Stammgast', 'Der Wirt kennt deinen Namen.'],
      [10000, 'Freispiel', 'Die nächste Runde geht aufs Haus.'],
      [5000, 'Kugelschubser', 'Bisschen rütteln ist erlaubt.'],
      [1500, 'Groschengrab', 'Wirf noch \'nen Euro ein.'],
      [0, 'Abflussbiene', 'Die Kugel war schneller. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3A2608'); gr.addColorStop(1, '#22160A');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h + 20; y += 18) for (var x = (y / 18) % 2 ? 10 : 0; x < w + 20; x += 20) art.hex(g, x, y, 9, null, 'rgba(253,197,6,0.08)', 1);
      var u = h / 10;
      [[w * 0.32, u * 3.2], [w * 0.68, u * 3.2], [w * 0.5, u * 5.4]].forEach(function (p, i) {
        var gl = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], u * 2.2);
        gl.addColorStop(0, i === 2 ? 'rgba(255,230,128,0.7)' : 'rgba(253,197,6,0.35)'); gl.addColorStop(1, 'rgba(253,197,6,0)');
        g.fillStyle = gl; g.fillRect(p[0] - u * 2.2, p[1] - u * 2.2, u * 4.4, u * 4.4);
        g.beginPath(); g.arc(p[0], p[1], u * 1.1, 0, TAU); g.fillStyle = i === 2 ? '#FFE680' : '#E9A800'; g.fill();
        g.lineWidth = 3; g.strokeStyle = '#FDC506'; g.stroke();
        g.beginPath(); g.arc(p[0], p[1], u * 0.55, 0, TAU); g.fillStyle = '#7A4A1A'; g.fill();
      });
      g.lineCap = 'round';
      [[w * 0.5 - u * 3.4, u * 8.6, 0.45], [w * 0.5 + u * 3.4, u * 8.6, Math.PI + 0.1]].forEach(function (f) {
        var ex = f[0] + Math.cos(f[2]) * u * 2.8, ey = f[1] + Math.sin(f[2]) * u * 2.8;
        g.beginPath(); g.moveTo(f[0], f[1]); g.lineTo(ex, ey); g.strokeStyle = '#111'; g.lineWidth = u * 0.9; g.stroke();
        g.beginPath(); g.moveTo(f[0], f[1]); g.lineTo(ex, ey); g.strokeStyle = '#FDC506'; g.lineWidth = u * 0.65; g.stroke();
      });
      var bx = w * 0.58, by = u * 7.2, bgr = g.createRadialGradient(bx - 2, by - 2, 1, bx, by, u * 0.5);
      bgr.addColorStop(0, '#FFFFFF'); bgr.addColorStop(0.4, '#D8DCE4'); bgr.addColorStop(1, '#6B7385');
      g.beginPath(); g.arc(bx, by, u * 0.5, 0, TAU); g.fillStyle = bgr; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(bx - u * 0.9, by + u * 0.9); g.lineTo(bx - u * 1.8, by + u * 1.8); g.stroke();
    }
  });
})();
/* Kachel: Wurfduell */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art, rr = art.rrect;
  MBArcade.tile({
    id: 'wurf',
    title: 'Haldenduell',
    ranks: [
      [12000, 'Haldenkönig', 'Keine Wespe traut sich mehr auf den Berg.'],
      [8000, 'Windflüsterer', 'Du liest den Wind wie die Zeitung.'],
      [5000, 'Augenwerfer', 'Ein Blick geworfen, Wespe getroffen.'],
      [3000, 'Honigkanone', 'Die Wespen ducken sich schon.'],
      [1800, 'Parabel-Profi', 'Dein Mathelehrer wäre stolz.'],
      [900, 'Kamelle-Werfer', 'Wie beim Rosenmontagszug.'],
      [300, 'Dosenwerfer', 'Dose auf Dose klappert.'],
      [0, 'Handtuchwerfer', 'Nicht gleich das Handtuch werfen. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1B1838'); gr.addColorStop(0.6, '#5A2E48'); gr.addColorStop(1, '#C2603A');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(70,140,170,0.9)'; g.fillRect(0, h * 0.88, w, h * 0.12);
      g.beginPath(); g.moveTo(0, h);
      for (var x = 0; x <= w; x += 4) { var u = x / w; g.lineTo(x, h * 0.66 - Math.exp(-Math.pow((u - 0.5) / 0.14, 2)) * h * 0.22 + Math.sin(u * 9) * 4 + (u < 0.05 || u > 0.95 ? h * 0.3 : 0)); }
      g.lineTo(w, h); g.closePath(); g.fillStyle = '#4A3420'; g.fill(); g.strokeStyle = '#8DB04A'; g.lineWidth = 3; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (var t = 0; t <= 1; t += 0.08) { var px = w * 0.2 + t * w * 0.6, py = h * 0.5 - Math.sin(t * Math.PI) * h * 0.38; g.beginPath(); g.arc(px, py, 1.8, 0, TAU); g.fill(); }
      g.save(); g.translate(w * 0.62, h * 0.18); g.rotate(0.5); rr(g, -6, -5, 12, 12, 3); g.fillStyle = '#E9A800'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.stroke(); g.restore();
      g.save(); g.translate(w * 0.16, h * 0.5); g.scale(0.55, 0.55); art.bee(g, 0.4); g.restore();
      g.save(); g.translate(w * 0.84, h * 0.5); g.scale(-0.5, 0.5); art.wasp(g, 0.4); g.restore();
    }
  });
})();
/* Kachel: Bienen-Blitz */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'blitz',
    title: 'Bienen-Blitz',
    ranks: [
      [9000, 'Überlebenskünstler', 'Keine dumme Idee hat dich erwischt.'],
      [6000, 'Reflex-Rakete', 'Du denkst nicht, du machst.'],
      [4000, 'Turbo-Biene', 'Auch auf Stufe fünf noch locker.'],
      [2500, 'Sicherheitsbeauftragter', 'Helm auf, Finger weg.'],
      [1500, 'Warnschild-Leser', 'Hast doch mal reingeguckt.'],
      [800, 'Anleitungs-Überspringer', 'Wer liest schon Anleitungen?'],
      [300, 'Knopfdrücker', 'Konntest es nicht lassen, oder?'],
      [0, 'Kaboom-Biene', 'Den roten Knopf drückt man nicht. Nochmal!']
    ],
    thumb: function (g, w, h) {
      g.fillStyle = '#2E1A1A'; g.fillRect(0, 0, w, h);
      g.save(); g.globalAlpha = 0.08; for (var y = 0; y < h + 20; y += 18) for (var x = (y / 18) % 2 ? 10 : 0; x < w + 20; x += 20) art.hex(g, x, y, 9, null, '#FDC506', 1); g.restore();
      var bx = w * 0.5, by = h * 0.62, r = h * 0.26;
      g.beginPath(); g.ellipse(bx, by + r * 0.3, r * 1.1, r * 0.48, 0, 0, TAU); g.fillStyle = '#5A5A5A'; g.fill();
      g.fillStyle = '#9E1B17'; g.fillRect(bx - r * 0.8, by - r * 0.25, r * 1.6, r * 0.3);
      var gr = g.createRadialGradient(bx - r * 0.25, by - r * 0.35, 2, bx, by - r * 0.25, r * 0.85); gr.addColorStop(0, '#FF7A6B'); gr.addColorStop(1, '#E5322D');
      g.beginPath(); g.ellipse(bx, by - r * 0.25, r * 0.8, r * 0.36, 0, 0, TAU); g.fillStyle = gr; g.fill();
      g.font = '900 ' + Math.round(h * 0.13) + 'px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText('NICHT DRÜCKEN!', w / 2, h * 0.2); g.fillStyle = '#FDC506'; g.fillText('NICHT DRÜCKEN!', w / 2, h * 0.2);
      g.save(); g.translate(w * 0.82, h * 0.42); g.scale(0.45, 0.45); g.rotate(-0.3); art.bee(g, 0.4); g.restore();
    }
  });
})();
/* Kachel: Wimmelpott */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'wimmel',
    title: 'Wimmelpott',
    ranks: [
      [18000, 'Adlerauge', 'Dir entgeht nichts im ganzen Pott.'],
      [12000, 'Spürnase', 'Gefunden, bevor es gesucht wurde.'],
      [8000, 'Detektiv', 'Kombiniert wie im Krimi.'],
      [5000, 'Scharfer Blick', 'Gut hingeschaut.'],
      [3000, 'Heuhaufen-Sucher', 'Die Nadel ist irgendwo hier.'],
      [1500, 'Kühlschrank-Blick', 'Die Butter steht direkt vor dir.'],
      [500, 'Brille vergessen', 'Mit Brille ginge noch mehr.'],
      [0, 'Blindschleiche', 'Tomaten auf den Augen? Nochmal!']
    ],
    thumb: function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1B1838'); gr.addColorStop(0.5, '#3A2450'); gr.addColorStop(0.5, '#2A2238'); gr.addColorStop(1, '#2A2238');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (var l = 0; l < w; l += 18) { g.beginPath(); g.arc(l + 9, 7 + Math.sin(l / 30) * 4, 2.2, 0, TAU); g.fillStyle = ['#FDC506', '#FF8AD8', '#7FD3FF'][(l / 18) % 3]; g.fill(); }
      var cols = ['#E5322D', '#2F6FD0', '#FDC506', '#9B59D0', '#FF8AD8'], rg = art.rng(5);
      for (var i = 0; i < 26; i++) {
        var x = rg() * w, y = h * 0.2 + rg() * h * 0.75, k = i % 3;
        g.save(); g.translate(x, y); g.scale(0.32, 0.32);
        if (k === 0) art.bee(g, 0.4); else if (k === 1) art.wasp(g, 0.4); else { g.beginPath(); g.ellipse(0, -6, 14, 18, 0, 0, TAU); g.fillStyle = cols[i % 5]; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke(); }
        g.restore();
      }
      /* Lupe */
      var lx = w * 0.62, ly = h * 0.52, lr = h * 0.2;
      g.beginPath(); g.arc(lx, ly, lr, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#FDC506'; g.stroke();
      g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(lx + lr * 0.72, ly + lr * 0.72); g.lineTo(lx + lr * 1.5, ly + lr * 1.5); g.stroke();
      g.save(); g.translate(lx, ly); g.scale(0.6, 0.6); art.bee(g, 0.4); g.fillStyle = '#111'; g.fillRect(6, -3, 6.5, 5); g.fillRect(13.5, -3, 6.5, 5); g.restore();
    }
  });
})();
/* Kachel: BOOM 2026 */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'boom',
    title: 'BOOM 2026',
    ranks: [
      [60000, 'Schichtführer der Hölle', 'Die Wespen haben Feierabend. Für immer.'],
      [40000, 'Steiger', 'Unter Tage hast du das Sagen.'],
      [25000, 'Hauer', 'Du haust alles weg, was summt.'],
      [15000, 'Kumpel', 'Auf dich ist da unten Verlass.'],
      [8000, 'Knappe', 'Die Ausbildung läuft.'],
      [4000, 'Lehrling', 'Erste Schicht überlebt. Fast.'],
      [1500, 'Grubenpony', 'Du schleppst dich so durch.'],
      [0, 'Frischling', 'Glück auf! Nochmal einfahren?']
    ],
    thumb: function (g, w, h) {
      /* Feuer-Hintergrund */
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0A0606'); gr.addColorStop(0.5, '#2A0A04'); gr.addColorStop(0.82, '#B3261E'); gr.addColorStop(1, '#FDC506');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var rg = art.rng(26);
      for (var i = 0; i < 40; i++) { var fx = rg() * w, fh = h * (0.15 + rg() * 0.35); g.fillStyle = 'rgba(255,' + Math.floor(90 + rg() * 120) + ',20,' + (0.15 + rg() * 0.25) + ')'; g.beginPath(); g.moveTo(fx - 6, h); g.quadraticCurveTo(fx + (rg() - 0.5) * 14, h - fh * 0.6, fx, h - fh); g.quadraticCurveTo(fx + 4, h - fh * 0.5, fx + 6, h); g.fill(); }
      /* Grimmiger Kumpel mit Grubenhelm */
      var s = h / 70, cx = w / 2, cy = h * 0.53;
      g.save(); g.translate(cx, cy); g.scale(s, s);
      g.strokeStyle = '#111'; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-6, -14); g.quadraticCurveTo(-11, -24, -15, -25); g.moveTo(6, -14); g.quadraticCurveTo(11, -24, 15, -25); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.arc(-15, -25, 2.4, 0, TAU); g.arc(15, -25, 2.4, 0, TAU); g.fill();
      g.beginPath(); g.arc(0, 2, 17, 0, TAU); g.fillStyle = '#3A2410'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#111'; g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(0, 12, 11, 6, 0, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(0, -8, 19, 13, 0, Math.PI, TAU); g.fillStyle = '#F2C200'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#C99A00'; g.fillRect(-21, -9, 42, 4); g.strokeRect(-21, -9, 42, 4);
      g.fillStyle = '#5E646C'; g.fillRect(-5, -20, 10, 7);
      var lg = g.createRadialGradient(0, -16.5, 1, 0, -16.5, 14); lg.addColorStop(0, 'rgba(255,246,192,0.9)'); lg.addColorStop(1, 'rgba(255,246,192,0)'); g.fillStyle = lg; g.beginPath(); g.arc(0, -16.5, 14, 0, TAU); g.fill();
      g.fillStyle = '#FFF6C0'; g.beginPath(); g.arc(0, -16.5, 3, 0, TAU); g.fill();
      [-6, 6].forEach(function (ex, k) {
        var sd = k ? -1 : 1;
        g.fillStyle = '#FFF'; g.beginPath(); g.ellipse(ex, 3.4, 4.2, 4.6, 0, 0, TAU); g.fill();
        g.fillStyle = '#111'; g.beginPath(); g.arc(ex, 3.8, 1.8, 0, TAU); g.fill();
        g.strokeStyle = '#111'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(ex - 5 * sd, -3.2); g.lineTo(ex + 4 * sd, -0.4); g.stroke();
      });
      /* breites Grinsen mit Zähnen (wie bei einer neuen Waffe im Spiel) */
      g.save(); g.beginPath(); g.moveTo(-9.5, 8.5); g.quadraticCurveTo(0, 21, 9.5, 8.5); g.quadraticCurveTo(0, 11, -9.5, 8.5); g.closePath();
      g.fillStyle = '#5A1A10'; g.fill(); g.clip();
      g.fillStyle = '#FFF'; g.fillRect(-10, 8, 20, 4.6);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; for (var t = -6; t <= 6; t += 3) { g.beginPath(); g.moveTo(t, 8.5); g.lineTo(t, 12.6); g.stroke(); }
      g.fillStyle = '#E86A8A'; g.beginPath(); g.ellipse(0, 17, 4, 2.4, 0, 0, TAU); g.fill();
      g.restore();
      g.strokeStyle = '#111'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-9.5, 8.5); g.quadraticCurveTo(0, 21, 9.5, 8.5); g.quadraticCurveTo(0, 11, -9.5, 8.5); g.stroke();
      g.restore();
      /* Logo */
      var fs = Math.round(h * 0.27);
      g.font = '900 ' + fs + 'px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      var tg = g.createLinearGradient(0, h * 0.04, 0, h * 0.04 + fs); tg.addColorStop(0, '#FFF3A0'); tg.addColorStop(0.5, '#FDC506'); tg.addColorStop(1, '#FF7A1A');
      g.save(); g.translate(w / 2, h * 0.16); g.transform(1, 0, -0.12, 1, 0, 0);
      g.lineWidth = fs * 0.16; g.strokeStyle = '#120806'; g.strokeText('BOOM', 0, 0); g.fillStyle = tg; g.fillText('BOOM', 0, 0);
      g.restore();
      g.font = '900 ' + Math.round(fs * 0.38) + 'px Poppins, sans-serif'; g.lineWidth = 3; g.strokeStyle = '#120806';
      g.strokeText('2026', w * 0.5, h * 0.9); g.fillStyle = '#FFFFFF'; g.fillText('2026', w * 0.5, h * 0.9);
    }
  });
})();
/* Kachel: Beetflug */
(function () {
  'use strict';
  var TAU = Math.PI * 2, art = MBArcade.art;
  MBArcade.tile({
    id: 'beetflug',
    title: 'Beetflug',
    ranks: [
      [6500, 'Ehrenmitglied', 'Dein Name kommt aufs Vereinsschild.'],
      [4500, 'Vereinsvorsitzender', 'Du bestimmst jetzt die Heckenhöhe.'],
      [3000, 'Gartenfreund des Jahres', 'Der ganze Verein ist stolz auf dich.'],
      [2000, 'Kassenwart', 'Jeder Tropfen ist sauber verbucht.'],
      [1200, 'Beetwart', 'Ordnung im Beet, Honig im Glas.'],
      [700, 'Laubenpieper', 'Du kennst den Weg zum Stock.'],
      [300, 'Gießkannenträger', 'Die Tomaten sagen danke.'],
      [0, 'Unkrautzupfer', 'Jeder fängt mal im Beet an. Nochmal!']
    ],
    thumb: function (g, w, h) {
      var sw = h / 4;
      for (var i = 0; i * sw < w; i++) { g.fillStyle = i % 2 ? '#5FA845' : '#67B24B'; g.fillRect(i * sw, 0, sw + 1, h); }
      g.fillStyle = '#3F8A33'; g.fillRect(0, h * 0.36, w, h * 0.24);
      function flower(x, y, r, c) {
        g.fillStyle = c; g.strokeStyle = '#111'; g.lineWidth = 1.5;
        for (var k = 0; k < 5; k++) { var a = k / 5 * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.32, a, 0, TAU); g.fill(); g.stroke(); }
        g.beginPath(); g.arc(x, y, r * 0.32, 0, TAU); g.fillStyle = '#FDC506'; g.fill(); g.stroke();
      }
      flower(w * 0.18, h * 0.2, h * 0.1, '#FF7EB6');
      flower(w * 0.82, h * 0.76, h * 0.09, '#B98CFF');
      var bx = w * 0.42, by = h * 0.68;
      g.lineWidth = 3; g.strokeStyle = 'rgba(17,17,17,0.35)'; g.beginPath(); g.arc(bx, by, h * 0.2, 0, TAU); g.stroke();
      g.strokeStyle = '#FDC506'; g.lineCap = 'round'; g.beginPath(); g.arc(bx, by, h * 0.2, -Math.PI / 2, Math.PI * 0.9); g.stroke(); g.lineCap = 'butt';
      g.save(); g.translate(bx, by); g.scale(h / 90, h / 90); art.bee(g, 0.6); g.restore();
      g.save(); g.translate(w * 0.72, h * 0.22); g.scale(-h / 100, h / 100); art.wasp(g, 0.3); g.restore();
    }
  });
})();
