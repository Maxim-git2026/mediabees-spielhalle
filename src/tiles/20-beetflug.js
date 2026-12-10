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
