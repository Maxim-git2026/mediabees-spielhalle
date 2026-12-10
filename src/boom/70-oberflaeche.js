
      /* ---------------------------------------------------------------- Bild zusammensetzen */
      function drawPlay() {
        updateLight();
        render3D();
        lg.putImageData(img, 0, 0);
        /* Fadenkreuz und Waffe auf den kleinen Puffer (Pixel-Look) */
        if (!P.dead) {
          var bx = ctx.reduce ? 0 : Math.cos(P.bob) * 6 * P.bobAmt, by = ctx.reduce ? 0 : Math.abs(Math.sin(P.bob)) * 5 * P.bobAmt + P.kick * 6;
          drawWeapon(lg, W, Hv, P.wp, { anim: P.anim, flash: P.flash > 0, bobX: bx, bobY: by, lower: P.lower, rage: P.rageT > 0, box: P.rageT > 0 && (P.rageT > 2 || Math.sin(st.t * 18) > 0), reload: P.reload || 0, spinA: P.spinA || 0, vib: P.wp === 4 && P.holdT > 0 });
          lg.fillStyle = 'rgba(255,255,255,0.75)';
          var cx = Math.round(W / 2), cy = Math.round(Hv / 2);
          lg.fillRect(cx - 3, cy, 2, 1); lg.fillRect(cx + 2, cy, 2, 1); lg.fillRect(cx, cy - 3, 1, 2); lg.fillRect(cx, cy + 2, 1, 2);
          /* Kopftreffer: kurzes rotes X ums Fadenkreuz (statt Text) */
          if (st.headT > 0) {
            lg.fillStyle = 'rgba(255,70,50,' + Math.min(1, st.headT / 0.3) + ')';
            for (var hk = 3; hk <= 5; hk++) { lg.fillRect(cx - hk, cy - hk, 1, 1); lg.fillRect(cx + hk, cy - hk, 1, 1); lg.fillRect(cx - hk, cy + hk, 1, 1); lg.fillRect(cx + hk, cy + hk, 1, 1); }
          }
        }
        var vh = cssH - hudH;
        g.imageSmoothingEnabled = false;
        g.drawImage(lc, 0, 0, cssW, vh);
        /* Farbschleier: Schaden rot, Aufheben gelb, Berserker rot, Tod */
        if (P.hurtT > 0) { g.fillStyle = 'rgba(200,20,10,' + Math.min(0.55, P.hurtT * 0.5) + ')'; g.fillRect(0, 0, cssW, vh); }
        if (P.pickT > 0) { g.fillStyle = 'rgba(253,197,6,' + P.pickT * 0.6 + ')'; g.fillRect(0, 0, cssW, vh); }
        if (P.rageT > 0) { g.fillStyle = 'rgba(229,50,45,' + Math.min(0.22, P.rageT * 0.03) + ')'; g.fillRect(0, 0, cssW, vh); }
        if (st.zapFx > 0) { g.fillStyle = 'rgba(120,200,255,' + Math.min(0.4, st.zapFx * 2.2) + ')'; g.fillRect(0, 0, cssW, vh); }
        if (P.hp < 25 && !P.dead) { var pulse = 0.18 + Math.sin(st.t * 6) * 0.08; var vg = g.createRadialGradient(cssW / 2, vh / 2, vh * 0.3, cssW / 2, vh / 2, cssW * 0.7); vg.addColorStop(0, 'rgba(120,0,0,0)'); vg.addColorStop(1, 'rgba(160,0,0,' + pulse + ')'); g.fillStyle = vg; g.fillRect(0, 0, cssW, vh); }
        if (P.dead) { g.fillStyle = 'rgba(120,0,0,' + Math.min(0.6, P.deadT * 0.4) + ')'; g.fillRect(0, 0, cssW, vh); }
        if (st.mapOpen && !P.dead) drawMap(vh);
        drawHud();
        /* Meldungen oben links (Pixel-Schrift wie früher) */
        var s = Math.max(2, Math.round(cssW / 400));
        var maxC = Math.max(12, Math.floor((cssW * (st.wbarT > 0 ? 0.48 : 0.9) - 20) / (4 * s))), line = L.boss && L.boss.barT > 0 && !st.mapOpen ? Math.ceil((30 + clamp(cssH / 40, 10, 16) + 8) / (8 * s)) : 0;
        st.msg.forEach(function (m) {
          g.globalAlpha = clamp(3 - m.t, 0, 1);
          var words = String(m.text).split(' '), rows = [], cur = '';
          words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (t.length > maxC && cur) { rows.push(cur); cur = w; } else cur = t; });
          rows.push(cur);
          rows.forEach(function (r) { pixText(g, r, 10 + s, 10 + line * 8 * s + s, s, 'rgba(0,0,0,0.7)'); pixText(g, r, 10, 10 + line * 8 * s, s, m.c); line++; });
        });
        g.globalAlpha = 1;
        if (touchMode && cssH > cssW && st.t < 7 && !P.dead) {
          g.font = '800 14px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillStyle = 'rgba(0,0,0,0.6)'; art.rrect(g, cssW / 2 - 120, vh * 0.16, 240, 30, 15); g.fill();
          g.fillStyle = '#FDC506'; g.fillText('Tipp: Handy quer halten! ↻', cssW / 2, vh * 0.16 + 15);
        }
        if (touchMode && !P.dead) drawTouch();
        else if (!locked && !P.dead && st.phase === 'play' && st.t < 600) {
          var hint = 'Klick ins Bild: Maus fangen';
          g.font = '700 ' + Math.round(clamp(cssW / 50, 11, 15)) + 'px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          var tw = g.measureText(hint).width + 24;
          g.fillStyle = 'rgba(0,0,0,0.6)'; art.rrect(g, cssW / 2 - tw / 2, vh - 44, tw, 28, 14); g.fill();
          g.fillStyle = '#FDC506'; g.fillText(hint, cssW / 2, vh - 30);
        }
        if (st.wbarT > 0 && !P.dead) drawWeaponBar();
        if (st.comboT > 0 && !P.dead) drawCombo(vh);
        if (L.boss && L.boss.barT > 0 && !st.mapOpen && !st.menuOpen) drawBossBar();
        if (P.dead) drawDeadText();
      }
      /* Bossleiste oben in der Mitte: Name, Leben, Farbe je nach Wut (grün, gelb, rot) */
      function drawBossBar() {
        var f = L.boss.toad, k = f ? clamp(f.hp / f.hp0, 0, 1) : 0, a = L.boss.barT, ph = f ? (f.ph || 0) : 0;
        var bw = Math.min(cssW * 0.56, 520), bh = clamp(cssH / 40, 10, 16), x = (cssW - bw) / 2, y = 30 + (1 - a) * -40;
        var col = ['#5DD35A', '#FDC506', '#FF4A3C'][ph];
        g.save(); g.globalAlpha = a;
        g.font = '900 ' + Math.round(bh * 1.05) + 'px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillText('RIESENKRÖTE', cssW / 2 + 2, y - 3); g.fillStyle = col; g.fillText('RIESENKRÖTE', cssW / 2, y - 5);
        g.fillStyle = 'rgba(10,8,6,0.8)'; art.rrect(g, x - 4, y - 2, bw + 8, bh + 4, (bh + 4) / 2); g.fill();
        g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.stroke();
        if (k > 0) {
          var gr = g.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, col); gr.addColorStop(1, ph === 0 ? '#2E8A2C' : ph === 1 ? '#B88A00' : '#A81E14');
          g.fillStyle = gr; art.rrect(g, x, y, Math.max(bh, bw * k), bh, bh / 2); g.fill();
          if (f && f.flashT > 0) { g.fillStyle = 'rgba(255,255,255,0.5)'; art.rrect(g, x, y, Math.max(bh, bw * k), bh, bh / 2); g.fill(); }
        }
        /* Striche bei 50 % und 25 % */
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x + bw * 0.5 - 1, y, 2, bh); g.fillRect(x + bw * 0.25 - 1, y, 2, bh);
        g.restore();
      }
      /* Kombo-Anzeige oben in der Mitte: „KOMBO ×n“, springt bei jedem weiteren Abschuss kurz auf */
      function drawCombo(vh) {
        var sz = clamp(cssW / 26, 16, 30), sc = 1 + (st.comboPop || 0) * 0.35, y = Math.max(64, vh * 0.17);
        g.save(); g.globalAlpha = Math.min(1, st.comboT / 0.4);
        g.translate(cssW / 2, y); g.scale(sc, sc);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        g.font = '900 ' + Math.round(sz) + 'px Poppins, sans-serif';
        var txt = 'KOMBO ×' + st.combo, col = st.combo >= 4 ? '#FF9F1A' : '#FDC506';
        g.lineWidth = sz * 0.22; g.strokeStyle = 'rgba(10,6,4,0.85)'; g.strokeText(txt, 0, 0);
        g.fillStyle = col; g.fillText(txt, 0, 0);
        g.restore();
      }
      /* Waffenleiste oben: erscheint beim Wechseln, zeigt alle Plätze (es kommen weitere Waffen dazu) */
      function weaponIcon(i, cx, cy, s, on) {
        g.save(); g.translate(cx, cy); g.scale(s, s);
        g.fillStyle = on ? '#FDC506' : '#C9CED6'; g.strokeStyle = '#111'; g.lineWidth = 1.5;
        if (i === 0) { g.beginPath(); g.ellipse(0, 0, 9, 7.5, -0.3, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.25)'; for (var k = 0; k < 3; k++) g.fillRect(-6 + k * 4, -6, 2.5, 4); }
        else if (i === 1) { art.rrect(g, -11, -6, 20, 7, 2); g.fill(); g.stroke(); art.rrect(g, 2, -1, 6, 10, 2); g.fill(); g.stroke(); g.fillStyle = '#111'; g.fillRect(-13, -4, 3, 3); }
        else if (i === 3) { art.rrect(g, -15, -6, 20, 12, 3); g.fill(); g.stroke(); g.fillStyle = '#2A2D32'; for (var b3 = 0; b3 < 3; b3++) art.rrect(g, 4, -5 + b3 * 3.6, 13, 2.6, 1), g.fill(); art.hex(g, -5, 0, 4, on ? '#E9A800' : '#9AA3AD', '#111', 1); }
        else if (i === 4) { art.rrect(g, -5, -13, 10, 18, 2); g.fill(); g.stroke(); g.fillStyle = '#111'; g.fillRect(-5, -8, 10, 2.5); g.fillRect(-5, -2, 10, 2.5); g.fillRect(-10, -15, 20, 3); g.fillStyle = '#9AA3AD'; g.beginPath(); g.moveTo(-2, 5); g.lineTo(2, 5); g.lineTo(0.5, 15); g.lineTo(-0.5, 15); g.closePath(); g.fill(); g.stroke(); }
        else if (i === 5) {
          /* Wabenwerfer: sechseckiges Rohr mit Warnstreifen, Wabe vorne */
          art.rrect(g, -16, -5, 28, 10, 2); g.fill(); g.stroke();
          g.fillStyle = '#111'; for (var w5 = 0; w5 < 3; w5++) { g.beginPath(); g.moveTo(-12 + w5 * 7, -5); g.lineTo(-9 + w5 * 7, -5); g.lineTo(-12 + w5 * 7, 5); g.lineTo(-15 + w5 * 7, 5); g.closePath(); g.fill(); }
          art.rrect(g, -6, 4, 5, 8, 1.5); g.fillStyle = on ? '#FDC506' : '#C9CED6'; g.fill(); g.stroke();
          art.hex(g, 13, 0, 6, on ? '#E9A800' : '#9AA3AD', '#111', 1.2);
        }
        else { art.rrect(g, -16, -5, 22, 3.6, 1.5); g.fill(); g.stroke(); art.rrect(g, -16, -1.4, 22, 3.6, 1.5); g.fill(); g.stroke(); g.fillStyle = on ? '#B87A20' : '#8A7A6A'; g.beginPath(); g.moveTo(5, -5); g.lineTo(16, -3); g.lineTo(16, 6); g.lineTo(5, 3); g.closePath(); g.fill(); g.stroke(); }
        g.restore();
      }
      function drawWeaponBar() {
        var n = SLOTS.length, a = Math.min(1, st.wbarT / 0.4), sw = Math.min(100, (cssW * 0.5) / n), sh = Math.min(58, Math.max(44, sw * 0.6)), x0 = cssW - n * sw - (touchMode ? 52 : 8), y0 = 8;
        g.save(); g.globalAlpha = a;
        SLOTS.forEach(function (slot, si) {
          /* Platz 1: Faust oder Abbauhammer – gezeigt wird die gewählte bzw. sonst die beste vorhandene */
          var i = slot.indexOf(P.want) >= 0 ? P.want : (slot.length > 1 && P.has[slot[1]] ? slot[1] : slot[0]);
          var wp = WEAPONS[i], x = x0 + si * sw, has = P.has[i], cur = P.want === i;
          g.fillStyle = cur ? 'rgba(253,197,6,0.22)' : 'rgba(10,8,6,0.7)'; art.rrect(g, x + 3, y0, sw - 6, sh, 8); g.fill();
          g.lineWidth = cur ? 2.5 : 1.2; g.strokeStyle = cur ? '#FDC506' : 'rgba(255,255,255,0.18)'; g.stroke();
          g.textAlign = 'left'; g.textBaseline = 'top'; g.font = '800 11px Poppins, sans-serif'; g.fillStyle = cur ? '#FDC506' : 'rgba(233,223,200,0.6)'; g.fillText(String(si + 1), x + 9, y0 + 5);
          if (has) {
            weaponIcon(i, x + sw / 2, y0 + sh * 0.42, sh / 34, cur);
            g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = (cur ? '800 ' : '600 ') + Math.round(Math.min(12, sw / 9)) + 'px Poppins, sans-serif';
            g.fillStyle = cur ? '#FFFFFF' : 'rgba(233,223,200,0.75)';
            var am = wp.ammo ? ' · ' + P.ammo[wp.ammo] : '';
            g.fillText(wp.name + am, x + sw / 2, y0 + sh - 7, sw - 10);
          } else {
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 18px Poppins, sans-serif'; g.fillStyle = 'rgba(233,223,200,0.25)'; g.fillText('?', x + sw / 2, y0 + sh / 2);
          }
        });
        g.restore();
      }

      /* ---------------------------------------------------------------- Statusleiste */
      function panel(x, y, w, h) {
        var gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#3A3F46'); gr.addColorStop(1, '#22262B');
        g.fillStyle = gr; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, w, 1); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h);
      }
      function drawHud() {
        var y = cssH - hudH, h = hudH;
        g.fillStyle = '#141619'; g.fillRect(0, y, cssW, h);
        g.fillStyle = '#FDC506'; g.fillRect(0, y, cssW, 2);
        var narrow = cssW < 560;
        var cols = narrow ? [['muni', 0.22], ['leben', 0.24], ['face', 0.2], ['panzer', 0.22], ['marken', 0.12]] : [['muni', 0.16], ['leben', 0.18], ['face', 0.14], ['panzer', 0.18], ['marken', 0.1], ['vorrat', 0.24]];
        var x = 0, big = Math.max(2, Math.floor(h * 0.48 / 5)), sm = Math.max(1, Math.floor(h * 0.16 / 5));
        st.hudWeapons = null;
        cols.forEach(function (c) {
          var w = cssW * c[1], cx = x + w / 2, k = c[0];
          panel(x + 2, y + 4, w - 4, h - 7);
          var labY = y + h - 6 - 5 * sm, numY = y + 8 + (h - 18 - 5 * sm - 5 * big) / 2;
          if (k === 'muni') {
            var am = WEAPONS[P.wp].ammo ? P.ammo[WEAPONS[P.wp].ammo] : '∞';
            if (am === '∞') pixText(g, '--', cx, numY, big, '#E5322D', 'center'); else pixText(g, am, cx, numY, big, '#E5322D', 'center');
            pixText(g, 'MUNI', cx, labY, sm, '#C9CED6', 'center');
          } else if (k === 'leben') {
            pixText(g, Math.max(0, Math.ceil(P.hp)) + '%', cx, numY, big, P.hp < 25 && Math.floor(st.t * 4) % 2 ? '#FFFFFF' : '#E5322D', 'center');
            pixText(g, 'LEBEN', cx, labY, sm, '#C9CED6', 'center');
          } else if (k === 'panzer') {
            pixText(g, Math.ceil(P.ar) + '%', cx, numY, big, '#E5322D', 'center');
            pixText(g, 'PANZER', cx, labY, sm, '#C9CED6', 'center');
          } else if (k === 'waffen') {
            var s2 = Math.max(2, Math.floor(h * 0.26 / 5));
            [1, 2, 3].forEach(function (n, i) { pixText(g, n, x + w * (0.25 + i * 0.25), numY + 2, s2, P.has[n - 1] ? (P.wp === n - 1 ? '#FDC506' : '#F2F2F2') : '#4A4E54', 'center'); });
            pixText(g, 'WAFFEN', cx, labY, sm, '#C9CED6', 'center');
            st.hudWeapons = { x: x, y: y, w: w, h: h };
          } else if (k === 'face') {
            g.fillStyle = '#0D0E10'; g.fillRect(x + 6, y + 7, w - 12, h - 13);
            var hurt = P.hp > 80 ? 0 : P.hp > 60 ? 1 : P.hp > 40 ? 2 : P.hp > 20 ? 3 : 4;
            drawFace(g, cx, y + h * 0.56, Math.min((w - 14) / 42, (h - 10) / 46), { look: P.painFace > 0 ? clamp(P.hurtDir * 1.5, -1, 1) : P.look, hurt: hurt, pain: P.painFace > 0, ouch: P.ouch, grin: P.grin > 0, rage: P.rageT > 0 && P.painFace <= 0 && P.grin <= 0, dead: P.dead, smirk: P.smirk > 0, skin: set.skin, rampage: P.holdT > 2 && P.painFace <= 0 && P.grin <= 0 });
          } else if (k === 'marken') {
            /* nur die Grubenmarken, die es auf dieser Sohle gibt (L.lv.keys, Standard rot) */
            var KC = { red: ['red', '#E5322D', '#FFD7D2'], yellow: ['yellow', '#FDC506', '#FFF6C0'], blue: ['blue', '#2F7BFF', '#CFE0FF'] }, ks = (L.lv.keys || ['red']).map(function (q) { return KC[q]; });
            var two = ks.length > 1, r = Math.min(w * (two ? 0.17 : 0.22), h * 0.17);
            ks.forEach(function (kk, ki) {
              var mx2 = two ? cx + (ki ? 1 : -1) * r * 1.25 : cx;
              g.beginPath(); g.arc(mx2, y + h * 0.42, r, 0, TAU); g.fillStyle = P.keys[kk[0]] ? kk[1] : '#2A2E33'; g.fill(); g.lineWidth = 2; g.strokeStyle = P.keys[kk[0]] ? kk[2] : '#4A4E54'; g.stroke();
            });
            pixText(g, 'MARKE', cx, labY, sm, '#C9CED6', 'center');
          } else if (k === 'vorrat') {
            var s3 = Math.max(1, Math.floor(h * 0.15 / 5)), ly = y + 12;
            var rows3 = [['STACHEL', 'sta'], ['POLLEN', 'pol']]; if (P.has[5]) rows3.push(['WABEN', 'wab']);
            rows3.forEach(function (row, i) {
              var yy = ly + i * (h * (rows3.length > 2 ? 0.24 : 0.3));
              pixText(g, row[0], x + 10, yy, s3, '#C9CED6');
              pixText(g, P.ammo[row[1]] + '/' + MAXAMMO[row[1]], x + w - 10, yy, s3, '#FDC506', 'right');
            });
          }
          x += w;
        });
      }

      /* ---------------------------------------------------------------- Touch-Steuerung */
      var joy = null, look = null, btn = { fire: null, use: null, swap: null, pause: null };
      function touchLayout() {
        var vh = cssH - hudH, r = clamp(Math.min(cssW, vh) * 0.11, 30, 56);
        var right = set.joyLeft;
        btn.fire = { x: right ? cssW - r * 1.5 : r * 1.5, y: vh - r * 1.4, r: r };
        btn.use = { x: right ? cssW - r * 3.4 : r * 3.4, y: vh - r * 0.9, r: r * 0.62 };
        btn.swap = { x: right ? cssW - r * 1.5 : r * 1.5, y: vh - r * 3.6, r: r * 0.55 };
        btn.pause = { x: cssW - 26, y: Math.max(26, vh * 0.12), r: 18 };
        btn.map = { x: cssW - 72, y: btn.pause.y, r: 18 };
      }
      function drawTouch() {
        touchLayout();
        var mb = btn.map; g.globalAlpha = st.mapOpen ? 0.9 : 0.6; g.beginPath(); g.arc(mb.x, mb.y, mb.r, 0, TAU); g.fillStyle = '#3A3F46'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#FDC506'; g.stroke(); g.globalAlpha = 1; mapIcon(mb.x, mb.y, mb.r * 0.5);
        var pb = btn.pause; g.globalAlpha = 0.6; g.beginPath(); g.arc(pb.x, pb.y, pb.r, 0, TAU); g.fillStyle = '#3A3F46'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#FDC506'; g.stroke(); g.globalAlpha = 1; g.fillStyle = '#FFF'; g.fillRect(pb.x - pb.r * 0.35, pb.y - pb.r * 0.4, pb.r * 0.25, pb.r * 0.8); g.fillRect(pb.x + pb.r * 0.1, pb.y - pb.r * 0.4, pb.r * 0.25, pb.r * 0.8);
        [['fire', '#E5322D'], ['use', '#3A3F46'], ['swap', '#3A3F46']].forEach(function (b) {
          var o = btn[b[0]];
          g.globalAlpha = held.touchFire && b[0] === 'fire' ? 0.9 : 0.55;
          g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.fillStyle = b[1]; g.fill(); g.lineWidth = 3; g.strokeStyle = '#FDC506'; g.stroke();
          g.globalAlpha = 1;
          g.fillStyle = '#FFF'; g.font = '800 ' + Math.round(o.r * (b[0] === 'fire' ? 0.42 : 0.5)) + 'px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(b[0] === 'fire' ? 'FEUER' : b[0] === 'use' ? '✋' : '⇄', o.x, o.y + 1);
        });
        if (joy) {
          g.globalAlpha = 0.5; g.beginPath(); g.arc(joy.cx, joy.cy, joy.r, 0, TAU); g.lineWidth = 3; g.strokeStyle = '#FDC506'; g.stroke();
          g.beginPath(); g.arc(joy.cx + joy.dx * joy.r, joy.cy + joy.dy * joy.r, joy.r * 0.45, 0, TAU); g.fillStyle = '#FDC506'; g.fill(); g.globalAlpha = 1;
        } else if (st.t < 8) {
          var vh = cssH - hudH; g.globalAlpha = 0.6; g.fillStyle = '#FFF'; g.font = '700 13px Poppins, sans-serif'; g.textAlign = 'center';
          g.fillText('Daumen hier: laufen', set.joyLeft ? cssW * 0.22 : cssW * 0.78, vh * 0.72); g.fillText('Wischen: umsehen', cssW * 0.5, vh * 0.3); g.globalAlpha = 1;
        }
      }


      /* ---------------------------------------------------------------- Grubenplan (Karte): nur gesehene Felder, Geheimwände bleiben Wände bis zum Fund */
      function mapIcon(x, y, s) {
        g.save(); g.lineWidth = Math.max(1.2, s * 0.18); g.strokeStyle = '#FFF'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(x - s, y - s * 0.7); g.lineTo(x - s * 0.33, y - s); g.lineTo(x + s * 0.33, y - s * 0.7); g.lineTo(x + s, y - s); g.lineTo(x + s, y + s * 0.7); g.lineTo(x + s * 0.33, y + s); g.lineTo(x - s * 0.33, y + s * 0.7); g.lineTo(x - s, y + s); g.closePath(); g.stroke();
        g.beginPath(); g.moveTo(x - s * 0.33, y - s); g.lineTo(x - s * 0.33, y + s * 0.7); g.moveTo(x + s * 0.33, y - s * 0.7); g.lineTo(x + s * 0.33, y + s); g.stroke();
        g.restore();
      }
      function toggleMap() {
        if (st.phase !== 'play' || P.dead) return;
        st.mapOpen = !st.mapOpen; au.menu();
      }
      function mapWall(i) { if (L.solid[i]) return true; if (L.grate[i]) return false; var d = L.door[i]; return !!(d && d.kind === 'S' && !d.found); }
      function drawMap(vh) {
        var MW = L.MW, MH = L.MH, u = clamp(cssH / 560, 0.62, 1.15);
        g.fillStyle = 'rgba(6,8,10,0.86)'; g.fillRect(0, 0, cssW, vh);
        /* Kopfzeile: Name links, Zahlen darunter bzw. rechts */
        var top = 12 * u, small = cssW < 620;
        g.textBaseline = 'top'; g.textAlign = 'left';
        g.font = '900 ' + Math.round(15 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#FDC506';
        g.fillText('GRUBENPLAN · ' + L.lv.name.toUpperCase(), 14, top, cssW * (small ? 0.9 : 0.45));
        var stats = [['Gegner', L.kills + '/' + L.killsTotal], ['Gegenstände', L.itemsGot + '/' + L.itemsTotal], ['Geheimnisse', L.secrets + '/' + L.secretsTotal], ['Zeit', fmtT(L.time)]];
        g.font = '700 ' + Math.round(12.5 * u) + 'px Poppins, sans-serif';
        var parts = stats.map(function (s) { return s[0] + ' ' + s[1]; }), line = parts.join('   ·   ');
        if (small) { g.fillStyle = '#F2E9D0'; g.fillText(line, 14, top + 22 * u, cssW - 28); }
        else { g.textAlign = 'right'; g.fillStyle = '#F2E9D0'; g.fillText(line, cssW - (touchMode ? 100 : 14), top + 2 * u, cssW * 0.52); }
        var head = top + (small ? 44 : 28) * u, foot = 22 * u;
        /* Maßstab: ganze Sohle passt ins Bild */
        var cs = Math.min((cssW - 28) / MW, (vh - head - foot - 8) / MH), ox = (cssW - cs * MW) / 2, oy = head + (vh - head - foot - cs * MH) / 2;
        cs = Math.max(2, cs);
        /* Boden gesehener Felder (Wasser blau, tiefes dunkler, Strom hellblau) */
        for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
          var i = y * MW + x; if (!L.seen[i] || mapWall(i)) continue;
          var wv = L.water ? L.water[i] : 0;
          g.fillStyle = !wv ? 'rgba(253,197,6,0.09)' : wv === 2 ? 'rgba(30,80,170,0.55)' : wv === 3 && L.elecOn ? 'rgba(120,200,255,0.4)' : 'rgba(60,130,220,0.3)';
          g.fillRect(ox + x * cs, oy + y * cs, cs + 0.5, cs + 0.5);
        }
        /* Wände als Linien zwischen begehbar und fest */
        var lw = Math.max(1.5, cs * 0.16);
        g.lineCap = 'round';
        function edges(color, test) {
          g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
          for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
            var i = y * MW + x; if (!L.seen[i] || mapWall(i)) continue;
            var X = ox + x * cs, Y = oy + y * cs;
            if (y > 0 && test(i - MW)) { g.moveTo(X, Y); g.lineTo(X + cs, Y); }
            if (y < MH - 1 && test(i + MW)) { g.moveTo(X, Y + cs); g.lineTo(X + cs, Y + cs); }
            if (x > 0 && test(i - 1)) { g.moveTo(X, Y); g.lineTo(X, Y + cs); }
            if (x < MW - 1 && test(i + 1)) { g.moveTo(X + cs, Y); g.lineTo(X + cs, Y + cs); }
          }
          g.stroke();
        }
        edges('#FDC506', function (j) { return mapWall(j) && j !== L.exitCell; });
        if (L.exitCell >= 0) edges('#7CFF8A', function (j) { return j === L.exitCell; });
        /* Türen: Strich quer durchs Feld */
        for (var k = 0; k < MW * MH; k++) {
          var d = L.door[k]; if (!d || !L.seen[k] || (d.kind === 'S' && !d.found)) continue;
          var dx = ox + d.x * cs, dy = oy + d.y * cs;
          g.strokeStyle = d.kind === 'R' ? '#FF5A4C' : d.kind === 'Y' ? '#FDC506' : d.kind === '+' ? '#4A90FF' : d.kind === 'S' ? '#7CFF8A' : d.kind === 'F' ? '#7FD3FF' : d.kind === '!' || d.kind === 'Q' ? '#9AA3AD' : '#C98A48'; g.lineWidth = lw * (d.kind === 'Y' || d.kind === '+' ? 2 : 1.4); g.beginPath();
          if (d.hz) { g.moveTo(dx, dy + cs / 2); g.lineTo(dx + cs, dy + cs / 2); } else { g.moveTo(dx + cs / 2, dy); g.lineTo(dx + cs / 2, dy + cs); }
          g.stroke();
        }
        /* Gitter (grau gestrichelt) und Förderbänder (Pfeile) */
        g.save(); g.setLineDash([Math.max(2, cs * 0.18), Math.max(2, cs * 0.14)]); g.strokeStyle = '#9AA3AD'; g.lineWidth = lw; g.beginPath();
        for (var gi = 0; gi < MW * MH; gi++) {
          var gr = L.grate[gi]; if (!gr || !L.seen[gi]) continue;
          var gx = ox + (gi % MW) * cs, gy = oy + Math.floor(gi / MW) * cs;
          if (gr.hz) { g.moveTo(gx, gy + cs / 2); g.lineTo(gx + cs, gy + cs / 2); } else { g.moveTo(gx + cs / 2, gy); g.lineTo(gx + cs / 2, gy + cs); }
        }
        g.stroke(); g.restore();
        g.fillStyle = 'rgba(200,205,214,0.55)';
        for (var bi = 0; bi < MW * MH; bi++) {
          var bd = BELT_DIR[L.belt[bi]]; if (!bd || !L.seen[bi]) continue;
          var bx = ox + (bi % MW + 0.5) * cs, by = oy + (Math.floor(bi / MW) + 0.5) * cs, a = Math.atan2(bd[1], bd[0]), r = cs * 0.32;
          g.beginPath(); g.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); g.lineTo(bx + Math.cos(a + 2.4) * r, by + Math.sin(a + 2.4) * r); g.lineTo(bx + Math.cos(a - 2.4) * r, by + Math.sin(a - 2.4) * r); g.fill();
        }
        /* Gesehene Grubenmarken */
        L.items.forEach(function (it) {
          if (it.taken || (it.k !== 'r' && it.k !== 'e' && it.k !== 'd') || !L.seen[Math.floor(it.y) * MW + Math.floor(it.x)]) return;
          g.fillStyle = it.k === 'e' ? '#FDC506' : it.k === 'd' ? '#4A90FF' : '#FF5A4C'; g.beginPath(); g.arc(ox + it.x * cs, oy + it.y * cs, Math.max(3, cs * 0.3), 0, TAU); g.fill();
        });
        /* Du: Pfeil in Blickrichtung, blinkt leicht */
        var px = ox + P.x * cs, py = oy + P.y * cs, s = Math.max(6, cs * 0.75);
        g.save(); g.translate(px, py); g.rotate(P.a);
        g.globalAlpha = 0.75 + 0.25 * Math.sin(st.t * 8);
        g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.7, -s * 0.6); g.lineTo(-s * 0.35, 0); g.lineTo(-s * 0.7, s * 0.6); g.closePath();
        g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#111'; g.stroke();
        g.restore(); g.globalAlpha = 1;
        /* Legende unten */
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 ' + Math.round(11 * u) + 'px Poppins, sans-serif'; g.fillStyle = 'rgba(242,233,208,0.65)';
        g.fillText((touchMode ? 'Karten-Knopf: schließen' : 'M: schließen') + '  ·  Grün = Förderkorb  ·  Rot = Grubenmarke/Tür  ·  Nur was du gesehen hast', cssW / 2, vh - foot / 2 - 2, cssW - 20);
      }

      /* ---------------------------------------------------------------- Titel, Menüs, Auswertung (gestochen scharf auf der großen Leinwand) */
      var FW = 120, FH = 70, fireBuf = new Uint8Array(FW * FH), fc = document.createElement('canvas'), fg = fc.getContext('2d'), fimg = null, PAL = [];
      fc.width = FW; fc.height = FH;
      (function () { for (var i = 0; i < 37; i++) { var t = i / 36; PAL.push(rgb(Math.round(clamp(t * 3, 0, 1) * 255), Math.round(clamp(t * 3 - 1, 0, 1) * 220), Math.round(clamp(t * 3 - 2, 0, 1) * 160))); } PAL[0] = rgb(8, 6, 6); })();
      function fireStep() {
        if (!fimg) fimg = fg.createImageData(FW, FH);
        for (var x = 0; x < FW; x++) fireBuf[(FH - 1) * FW + x] = 36;
        for (var x2 = 0; x2 < FW; x2++) for (var y = 1; y < FH; y++) {
          var src = y * FW + x2, p = fireBuf[src];
          if (!p) { fireBuf[src - FW] = 0; continue; }
          var r = (Math.random() * 3.3) | 0, dst = src - r + 1;
          fireBuf[Math.max(0, dst - FW)] = Math.max(0, p - (r & 1) - (Math.random() < 0.38 ? 1 : 0));
        }
        var b32 = new Uint32Array(fimg.data.buffer);
        for (var i = 0; i < FW * FH; i++) b32[i] = PAL[fireBuf[i]];
        fg.putImageData(fimg, 0, 0);
      }
      function logo(cx, cy, size) {
        g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 ' + Math.round(size) + 'px Poppins, sans-serif';
        g.lineJoin = 'round';
        var gr = g.createLinearGradient(0, -size * 0.42, 0, size * 0.42); /* gezeichnet wird verschoben um (cx, cy) */
        gr.addColorStop(0, '#FFF3A0'); gr.addColorStop(0.1, '#FFFFFF'); gr.addColorStop(0.16, '#FFE97A'); gr.addColorStop(0.35, '#FDC506'); gr.addColorStop(0.7, '#FF7A1A'); gr.addColorStop(1, '#B3261E');
        g.save(); g.translate(cx, cy); g.scale(1.12, 1); g.transform(1, 0, -0.12, 1, 0, 0);
        g.lineWidth = size * 0.16; g.strokeStyle = '#120806'; g.strokeText('BOOM', 0, 0);
        g.lineWidth = size * 0.06; g.strokeStyle = '#5A1A08'; g.strokeText('BOOM', 0, 0);
        g.fillStyle = gr; g.fillText('BOOM', 0, 0);
        g.restore();
        g.font = '900 ' + Math.round(size * 0.34) + 'px Poppins, sans-serif';
        g.lineWidth = size * 0.06; g.strokeStyle = '#120806'; g.strokeText('2026', cx + size * 1.2, cy + size * 0.5);
        g.fillStyle = '#E5322D'; g.fillText('2026', cx + size * 1.2, cy + size * 0.5);
        g.restore();
      }
      /* Menü-Navigation mit Untermenüs: go() merkt sich, woher man kommt, back() geht zurück */
      function go(m, sel) { (st.stack = st.stack || []).push({ m: st.menu, sel: st.sel }); st.menu = m; st.sel = sel || 0; }
      function menuItems() {
        var m = st.menu;
        if (m === 'main') return [
          { t: 'Neues Spiel', go: function () { go('diff', 1); } },
          { t: 'Level-Code eingeben', go: function () { go('code'); st.codeMsg = ''; showCodeInput(true); } },
          { t: 'Einstellungen', go: function () { go('settings'); } },
          { t: 'Gegner-Akte', go: function () { go('akte'); } },
          { t: 'Level-Akte', go: function () { go('sakte'); } },
          { t: 'Mitwirkende', go: function () { go('credits'); } }
        ];
        if (m === 'diff') {
          /* „Malocher!“ ist gleich wählbar, fragt aber vorher nach (außer nach einem Code von Sohle 1 auf Steiger) */
          var l = DIFFS.map(function (d, i) { return { t: d.name, sub: d.sub, go: function () { st.pendDiff = i; if (i === 3 && !unlocked.malocher) go('warn', 1); else go('look', 1); } }; });
          l.push({ t: 'Zurück', go: back });
          return l;
        }
        if (m === 'pause') return [{ t: 'Weiter', go: resume }, { t: 'Einstellungen', go: function () { go('settings'); } }, { t: 'Gegner-Akte', go: function () { go('akte'); } }, { t: 'Level-Akte', go: function () { st.sakteI = Math.max(0, sakteList().indexOf(L.n)); go('sakte'); } }, { t: 'Hauptmenü (Runde abbrechen)', go: toTitle }];
        if (m === 'settings') return [
          { t: touchMode ? 'Steuerung' : 'Maus und Tastatur', sub: touchMode ? 'Wisch-Tempo, Knöpfe, Laufen' : 'Maus-Tempo, Laufen, Kopfwippen', go: function () { go('ctrl'); } },
          { t: 'Audio', sub: 'Musik und Effekte', go: function () { go('audio'); } },
          { t: 'Kumpel-Look', sub: 'Hautfarbe der Biene', go: function () { go('skin'); } },
          { t: 'Tastenbelegung', sub: 'Welche Taste macht was', go: function () { go('controls'); } },
          { t: 'Zurück', go: back }
        ];
        if (m === 'ctrl') return ctrlRows().concat([{ t: 'Zurück', go: back }]);
        if (m === 'audio') return audioRows().concat([{ t: 'Zurück', go: back }]);
        if (m === 'skin') return [skinRow(), { t: 'Zurück', go: back }];
        if (m === 'warn') return [{ t: 'Ja, ich bin sicher!', go: function () { go('look', 1); } }, { t: 'Lieber nicht', go: back }];
        if (m === 'look') return [skinRow(), { t: 'Einfahren!', sub: DIFFS[st.pendDiff || 0].name, go: function () { startGame(st.pendDiff || 0); } }, { t: 'Zurück', go: back }];
        if (m === 'akte') {
          var list = akteList();
          if (!list.length) return [{ t: 'Zurück', go: back }];
          st.akteI = clamp(st.akteI || 0, 0, list.length - 1);
          var step = function (d) { st.akteI = (st.akteI + d + list.length) % list.length; };
          return [{ t: list[st.akteI].name + ' (' + (st.akteI + 1) + '/' + list.length + ')', go: function () { step(1); }, adj: step }, { t: 'Zurück', go: back }];
        }
        if (m === 'sakte') {
          var sl = sakteList();
          if (!sl.length) return [{ t: 'Zurück', go: back }];
          st.sakteI = clamp(st.sakteI || 0, 0, sl.length - 1);
          var sstep = function (d) { st.sakteI = (st.sakteI + d + sl.length) % sl.length; };
          return [{ t: sohleName(sl[st.sakteI]) + ' (' + (st.sakteI + 1) + '/' + sl.length + ')', go: function () { sstep(1); }, adj: sstep }, { t: 'Zurück', go: back }];
        }
        if (m === 'code') return [{ t: 'Code prüfen', go: checkCode }, { t: 'Zurück', go: function () { showCodeInput(false); back(); } }];
        return [{ t: 'Zurück', go: back }];
      }
      function sakteList() { var l = []; for (var i = 0; i < LEVELS.length; i++) if (seenLv[i]) l.push(i); return l; }
      function akteList() { return AKTE.filter(function (a) { return seen[a.key]; }); }
      function skinRow() {
        var keys = Object.keys(SKINS), names = { braun: 'Braun', honig: 'Honig', hell: 'Hell' };
        var step = function (d) { set.skin = keys[(keys.indexOf(set.skin) + d + keys.length) % keys.length]; };
        return { t: 'Hautfarbe: ' + names[set.skin], go: function () { step(1); }, adj: step };
      }
      function ctrlRows() {
        return [
          { t: (touchMode ? 'Wisch-Tempo: ' : 'Maus-Tempo: ') + set.sens.toFixed(1).replace('.', ','), adj: function (d) { set.sens = clamp(Math.round((set.sens + d * 0.1) * 10) / 10, 0.2, 3); } },
          { t: 'Maus umkehren: ' + (set.invert ? 'An' : 'Aus'), go: function () { set.invert = !set.invert; }, adj: function () { set.invert = !set.invert; } },
          { t: 'Shift: ' + (set.sprint ? 'Sprinten' : 'Langsam gehen'), go: function () { set.sprint = !set.sprint; }, adj: function () { set.sprint = !set.sprint; } },
          { t: 'Kopf wippt beim Laufen: ' + (set.bob ? 'An' : 'Aus'), go: function () { set.bob = !set.bob; }, adj: function () { set.bob = !set.bob; } },
          { t: 'Auto-Feuer am Handy: ' + (set.autoFire ? 'An' : 'Aus'), go: function () { set.autoFire = !set.autoFire; }, adj: function () { set.autoFire = !set.autoFire; } },
          { t: 'Handy-Knöpfe: ' + (set.joyLeft ? 'Stick links' : 'Stick rechts'), go: function () { set.joyLeft = !set.joyLeft; }, adj: function () { set.joyLeft = !set.joyLeft; } }
        ];
      }
      function audioRows() {
        return [
          { t: 'Musik: ' + bar(set.music), adj: function (d) { set.music = clamp(Math.round((set.music + d * 0.1) * 10) / 10, 0, 1); au.settings(); } },
          { t: 'Effekte: ' + bar(set.sfx), adj: function (d) { set.sfx = clamp(Math.round((set.sfx + d * 0.1) * 10) / 10, 0, 1); au.settings(); au.pickup(); } }
        ];
      }
      function openPause() {
        if (st.phase !== 'play' || P.dead || st.menuOpen) return;
        st.menuOpen = true; st.menu = 'pause'; st.sel = 0; st.stack = [];
        held = {}; joy = null; look = null;
        releaseMouse(); au.menu();
      }
      function resume() {
        st.menuOpen = false; st.menu = 'main'; st.sel = 0; st.last = performance.now();
        lockMouse();
      }
      function toTitle() {
        st.menuOpen = false; st.phase = 'title'; st.menu = 'main'; st.sel = 0; st.stack = [];
        releaseMouse(); au.music('title'); ctx.setScore(0);
      }
      function bar(v) { var n = Math.round(v * 10), s = ''; for (var i = 0; i < 10; i++) s += i < n ? '▮' : '▯'; return s; }
      function back() {
        showCodeInput(false);
        var p = (st.stack || []).pop();
        if (p) { st.menu = p.m; st.sel = p.sel; } else { st.menu = st.menuOpen ? 'pause' : 'main'; st.sel = 0; }
        au.menu();
      }
      var PAGES = {
        controls: [['PC (Maus und Tastatur)', 'W A S D laufen · Maus umsehen und zielen (ins Bild klicken)', 'Klick oder Strg schießen · E oder Leertaste benutzen', '1 bis 4, Q oder Mausrad: Waffe wechseln (1 noch mal: Faust oder Hammer) · Shift: langsam gehen (oder sprinten, siehe Einstellungen)', 'Tab: Pause · M: Grubenplan (Karte) · Ohne Maus: Pfeiltasten drehen · + und − : Maus-Tempo'], ['Handy (quer halten!)', 'Linker Daumen: Stick zum Laufen', 'Rechts wischen: umsehen und zielen (auch nach oben/unten) · Auto-Feuer schießt, wenn das Fadenkreuz auf einer Wespe liegt', 'FEUER halten: schießen · ✋ benutzen · ⇄ Waffe wechseln · Karten-Knopf oben rechts: Grubenplan'], ['Tipps', 'Verdächtige Wände mit Riss? Benutzen! Dahinter liegen Geheimnisse.', 'Auf den Kopf zielen: Kopftreffer machen deutlich mehr Schaden.']],
        warn: [['Achtung, Malocher!', 'Die Gegner haben hier unfaire Vorteile.', 'Diese Stufe wird nur empfohlen, wenn du das Spiel mindestens einmal durchgespielt hast.', 'Bist du sicher?']],
        credits: [['BOOM 2026', 'Eine MediaBees-Produktion. Glück auf!'], ['Crew', 'Sprücheklopfer · Die Maschine · Allesmacher', 'und der Rest vom Bienenstock'], ['Sound', 'Alle Riffs selbst gebaut, live im Browser erzeugt'], ['Danke', 'an alle Kumpel, die sich in die Zeche trauen']]
      };
      function drawMenu() {
        fireStep();
        g.fillStyle = '#080606'; g.fillRect(0, 0, cssW, cssH);
        g.imageSmoothingEnabled = false;
        g.globalAlpha = 0.85; g.drawImage(fc, 0, cssH * 0.45, cssW, cssH * 0.55); g.globalAlpha = 1;
        var vg = g.createLinearGradient(0, 0, 0, cssH); vg.addColorStop(0, 'rgba(8,6,6,1)'); vg.addColorStop(0.45, 'rgba(8,6,6,0.6)'); vg.addColorStop(1, 'rgba(8,6,6,0)'); g.fillStyle = vg; g.fillRect(0, 0, cssW, cssH);
        var small = cssH < 420, ls = Math.min(cssW / 6.2, cssH * (small ? 0.16 : 0.2));
        logo(cssW / 2 - ls * 0.15, cssH * (small ? 0.14 : 0.17), ls);
        var m = st.menu, items = menuItems(), u = clamp(cssH / 560, 0.62, 1.15), y0 = cssH * (small ? 0.31 : 0.36);
        drawBody(m, items, y0, u, m === 'main' || m === 'diff');
        if (m === 'main') { g.font = '600 ' + Math.round(11.5 * u) + 'px Poppins, sans-serif'; g.fillStyle = 'rgba(242,233,208,0.55)'; g.fillText(ctx.touch() ? 'Antippen zum Auswählen · Handy quer halten' : 'Pfeiltasten + Enter oder Maus · Ton an für die volle Dröhnung', cssW / 2, cssH - 16); }
      }
      var MENU_NAMES = { settings: 'Einstellungen', ctrl: 'Steuerung', audio: 'Audio', skin: 'Kumpel-Look', controls: 'Tastenbelegung', akte: 'Gegner-Akte', sakte: 'Level-Akte', credits: 'Mitwirkende', diff: 'Schwierigkeit', code: 'Level-Code', look: 'Wie siehst du aus?', warn: 'Schwierigkeit' };
      function drawBody(m, items, y0, u, big) {
        g.textAlign = 'center'; g.textBaseline = 'middle';
        if (m === 'akte') y0 = drawAkte(y0, u);
        if (m === 'sakte') y0 = drawSakte(y0, u);
        if (PAGES[m]) {
          var y = y0;
          PAGES[m].forEach(function (sec) {
            g.font = '900 ' + Math.round(16 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#FDC506'; g.fillText(sec[0].toUpperCase(), cssW / 2, y); y += 22 * u;
            g.font = '600 ' + Math.round(13.5 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#F2E9D0';
            sec.slice(1).forEach(function (line) { g.fillText(line, cssW / 2, y, cssW - 30); y += 19 * u; });
            y += 10 * u;
          });
          y0 = st.menuOpen ? y + 6 * u : Math.max(y, cssH * 0.82);
        }
        if (m === 'skin' || m === 'look') {
          /* Große Vorschau, wechselt durch die Gesichtsausdrücke */
          var ex = [{}, { smirk: true }, { grin: true }, { hurt: 2, look: -1 }, { pain: true, hurt: 1 }][Math.floor(st.titleT / 1.2) % 5];
          var fs = Math.min(cssH * 0.16, 90) / 24;
          g.fillStyle = '#0D0E10'; art.rrect(g, cssW / 2 - fs * 26, y0 - 6, fs * 52, fs * 54, 12); g.fill();
          drawFace(g, cssW / 2, y0 + fs * 28, fs, Object.assign({ look: Math.sin(st.titleT * 1.5), hurt: 0, skin: set.skin }, ex));
          g.font = '600 ' + Math.round(12 * u) + 'px Poppins, sans-serif'; g.fillStyle = 'rgba(242,233,208,0.7)';
          g.fillText('So siehst du unten in der Statusleiste aus. ◀ ▶ oder antippen zum Wechseln.', cssW / 2, y0 + fs * 54 + 14 * u, cssW - 30);
          y0 += fs * 54 + 44 * u;
        }
        if (m === 'code') {
          g.font = '700 ' + Math.round(14 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#F2E9D0';
          g.fillText('Code von der Auswertung eintippen, z. B. KOHLE-ABCDE-FGHJK', cssW / 2, y0, cssW - 30);
          if (st.codeMsg) { g.fillStyle = st.codeOk ? '#7CFF8A' : '#FF7A6B'; g.font = '800 ' + Math.round(14 * u) + 'px Poppins, sans-serif'; wrap(st.codeMsg, cssW / 2, y0 + 92 * u, cssW - 40, 19 * u); }
          y0 += 130 * u;
        }
        drawItems(items, y0, u, big);
      }
      /* Gegner-Akte: Bild, Gefahr, Punkte, Beschreibung, Tipp */
      var sprCanvas = {};
      function sprToCanvas(key, sp) {
        if (sprCanvas[key]) return sprCanvas[key];
        var c = document.createElement('canvas'); c.width = sp.w; c.height = sp.h;
        var x = c.getContext('2d'), id = x.createImageData(sp.w, sp.h); new Uint32Array(id.data.buffer).set(sp.px); x.putImageData(id, 0, 0);
        return (sprCanvas[key] = c);
      }
      function drawAkte(y0, u) {
        ensureArt();
        var list = akteList();
        if (!list.length) {
          g.font = '700 ' + Math.round(15 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#F2E9D0';
          wrap('Noch keine Einträge. Sobald du einen Gegner erledigt hast, landet er hier, mit Tipps, wie man ihn am besten erwischt.', cssW / 2, y0 + 10 * u, Math.min(cssW - 40, 520), 21 * u);
          return y0 + 80 * u;
        }
        var a = list[clamp(st.akteI || 0, 0, list.length - 1)], d = FOES[a.type];
        var bw = Math.min(cssW - 30, 640 * u), bh = Math.min(cssH * 0.5, 210 * u), bx = cssW / 2 - bw / 2, by = y0 - 8 * u;
        g.fillStyle = 'rgba(10,12,16,0.85)'; art.rrect(g, bx, by, bw, bh, 12); g.fill(); g.lineWidth = 2; g.strokeStyle = '#7FD3FF'; g.stroke();
        /* Bild mit Scanlinien wie ein alter Bildschirm */
        var pic = Math.min(bh - 24 * u, bw * 0.32), px = bx + 14 * u, py = by + (bh - pic) / 2;
        g.fillStyle = '#05070A'; g.fillRect(px, py, pic, pic);
        var frames = SP[a.key].fly, fr = frames[Math.floor(st.titleT * 8) % frames.length];
        g.imageSmoothingEnabled = false; g.drawImage(sprToCanvas(a.key + Math.floor(st.titleT * 8) % frames.length, fr), px, py, pic, pic);
        g.fillStyle = 'rgba(127,211,255,0.08)'; for (var ly = py; ly < py + pic; ly += 3) g.fillRect(px, ly, pic, 1);
        g.strokeStyle = '#7FD3FF'; g.lineWidth = 1.5; g.strokeRect(px, py, pic, pic);
        /* Text rechts */
        var tx = px + pic + 16 * u, tw = bx + bw - tx - 14 * u, ty = by + 18 * u;
        g.textAlign = 'left'; g.textBaseline = 'top';
        g.font = '900 ' + Math.round(20 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#FDC506'; g.fillText(a.name.toUpperCase(), tx, ty, tw); ty += 26 * u;
        g.font = '700 ' + Math.round(12 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#7FD3FF';
        var dots = ''; for (var i = 0; i < 5; i++) dots += i < a.threat ? '●' : '○';
        g.fillText('Gefahr ' + dots + '   ·   ' + d.hp + ' Leben   ·   ' + d.pts + ' Punkte', tx, ty, tw); ty += 20 * u;
        g.font = '500 ' + Math.round(12.5 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#E9DFC8';
        ty = wrapLeft(a.text, tx, ty, tw, 17 * u) + 6 * u;
        g.font = '700 ' + Math.round(12.5 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#7CFF8A';
        wrapLeft('Tipp: ' + a.tip, tx, ty, tw, 17 * u);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        return by + bh + 30 * u;
      }
      /* Sohlen-Akte: links ein Schnitt durch die Zeche (welche Sohle wo liegt), rechts Ort, Lage und Ziel */
      function drawSakte(y0, u) {
        var list = sakteList();
        if (!list.length) {
          g.font = '700 ' + Math.round(15 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#F2E9D0';
          wrap('Noch keine Einträge. Fahr erst mal ein! Jede Sohle, die du betrittst, landet hier: was das für ein Ort ist, was passiert ist und was du tun musst.', cssW / 2, y0 + 10 * u, Math.min(cssW - 40, 520), 21 * u);
          return y0 + 80 * u;
        }
        var n = list[clamp(st.sakteI || 0, 0, list.length - 1)], lv = LEVELS[n], ak = lv.akte || {};
        var bw = Math.min(cssW - 30, 700 * u), bh = Math.min(cssH * (st.menuOpen ? 0.6 : 0.52), 280 * u), bx = cssW / 2 - bw / 2, by = y0 - 8 * u;
        g.fillStyle = 'rgba(10,12,16,0.88)'; art.rrect(g, bx, by, bw, bh, 12); g.fill(); g.lineWidth = 2; g.strokeStyle = '#FDC506'; g.stroke();
        /* Schnitt durch die Zeche: oben Übertage mit Förderturm, darunter die Sohlen */
        var sw = Math.min(bw * 0.24, 150 * u), sx = bx + 12 * u, sy = by + 12 * u, sh = bh - 24 * u;
        g.fillStyle = '#05070A'; g.fillRect(sx, sy, sw, sh);
        var gy = sy + sh * 0.14;
        g.fillStyle = '#1B2A3A'; g.fillRect(sx, sy, sw, gy - sy);
        g.fillStyle = '#2A1E14'; g.fillRect(sx, gy, sw, sh - (gy - sy));
        g.fillStyle = 'rgba(0,0,0,0.25)'; for (var ly = gy; ly < sy + sh; ly += 9 * u) g.fillRect(sx, ly, sw, 3 * u);
        var shx = sx + sw * 0.3;
        /* Förderturm */
        g.strokeStyle = '#9AA3AD'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(shx - 9 * u, gy); g.lineTo(shx, gy - (gy - sy) * 0.8); g.lineTo(shx + 9 * u, gy); g.moveTo(shx - 5 * u, gy - (gy - sy) * 0.4); g.lineTo(shx + 5 * u, gy - (gy - sy) * 0.4); g.stroke();
        g.fillStyle = '#9AA3AD'; g.beginPath(); g.arc(shx, gy - (gy - sy) * 0.8, 3 * u, 0, TAU); g.fill();
        g.fillStyle = '#111'; g.fillRect(shx - 3 * u, gy, 6 * u, sh - (gy - sy) - 6 * u);
        g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '700 ' + Math.round(10 * u) + 'px Poppins, sans-serif';
        for (var i = 3; i >= 0; i--) {
          var yy = gy + (sh - (gy - sy)) * (0.16 + (3 - i) * 0.22), cur = i === n, known = !!seenLv[i], built = i < LEVELS.length;
          g.strokeStyle = cur ? '#FDC506' : known ? 'rgba(253,197,6,0.5)' : 'rgba(255,255,255,0.15)'; g.lineWidth = cur ? 4 * u : 2.5 * u;
          g.beginPath(); g.moveTo(shx, yy); g.lineTo(sx + sw - 6 * u, yy); g.stroke();
          if (i === 2 && known) { g.fillStyle = 'rgba(60,130,220,0.55)'; g.fillRect(shx + 10 * u, yy - 1, sw * 0.45, 4 * u); }
          g.fillStyle = cur ? '#FDC506' : known ? '#E9DFC8' : 'rgba(233,223,200,0.35)';
          g.fillText((4 - i) + '.' + (built ? '' : ' ?'), shx + 6 * u, yy - 8 * u);
          if (cur) { g.beginPath(); g.arc(shx, yy, 4.5 * u + Math.sin(st.titleT * 6) * 1.2 * u, 0, TAU); g.fill(); }
        }
        g.fillStyle = 'rgba(233,223,200,0.7)'; g.textAlign = 'right'; g.fillText('Übertage', sx + sw - 5 * u, sy + 9 * u); g.textAlign = 'left';
        g.strokeStyle = 'rgba(253,197,6,0.5)'; g.lineWidth = 1.5; g.strokeRect(sx, sy, sw, sh);
        /* Text */
        var tx = sx + sw + 16 * u, tw = bx + bw - tx - 14 * u, ty = by + 16 * u;
        g.textAlign = 'left'; g.textBaseline = 'top';
        g.font = '900 ' + Math.round(19 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#FDC506'; g.fillText(lv.name.toUpperCase(), tx, ty, tw); ty += 24 * u;
        g.font = '700 ' + Math.round(11.5 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#7FD3FF';
        var meta = ak.tiefe || '';
        if (st.menuOpen && n === L.n) meta += (meta ? '   ·   ' : '') + 'Gegner ' + L.kills + '/' + L.killsTotal + '   ·   Geheimnisse ' + L.secrets + '/' + L.secretsTotal + '   ·   ' + fmtT(L.time);
        g.fillText(meta, tx, ty, tw); ty += 20 * u;
        [['ORT', ak.ort, '#E9DFC8'], ['WAS IST PASSIERT', ak.lage, '#E9DFC8'], ['ZIEL', ak.ziel, '#7CFF8A']].forEach(function (sec) {
          if (!sec[1]) return;
          g.font = '800 ' + Math.round(11 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#FDC506'; g.fillText(sec[0], tx, ty); ty += 15 * u;
          g.font = (sec[0] === 'ZIEL' ? '700 ' : '500 ') + Math.round(12 * u) + 'px Poppins, sans-serif'; g.fillStyle = sec[2];
          ty = wrapLeft(sec[1], tx, ty, tw, 16 * u) + 5 * u;
        });
        g.textAlign = 'center'; g.textBaseline = 'middle';
        return by + bh + 30 * u;
      }
      function wrapLeft(text, x, y, maxW, lh) {
        var words = text.split(' '), line = '';
        words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; });
        g.fillText(line, x, y);
        return y + lh;
      }
      function drawItems(items, y0, u, big) {
        g.textAlign = 'center'; g.textBaseline = 'middle';
        st.hits = [];
        var ih = 40 * u;
        var yy = y0;
        items.forEach(function (it, i) {
          var y = yy, on = i === st.sel;
          yy += it.sub ? ih * 1.25 : ih;
          g.font = (on ? '900 ' : '800 ') + Math.round((big ? 22 : 17) * u) + 'px Poppins, sans-serif';
          var tw = g.measureText(it.t).width;
          if (on) {
            g.fillStyle = 'rgba(253,197,6,0.14)'; art.rrect(g, cssW / 2 - tw / 2 - 40, y - ih * 0.42, tw + 80, ih * (it.sub ? 1.1 : 0.84), 10); g.fill();
            drawFace(g, cssW / 2 - tw / 2 - (it.adj ? 52 : 22), y + 1, 0.42 * u, { look: Math.sin(st.titleT * 2), hurt: 0, smirk: true, skin: set.skin });
          }
          g.lineWidth = 5; g.strokeStyle = '#120806'; g.strokeText(it.t, cssW / 2, y);
          g.fillStyle = on ? '#FDC506' : '#E9DFC8'; g.fillText(it.t, cssW / 2, y);
          if (it.sub) { g.font = '600 ' + Math.round(12 * u) + 'px Poppins, sans-serif'; g.fillStyle = 'rgba(242,233,208,0.7)'; g.fillText(it.sub, cssW / 2, y + 18 * u); }
          if (it.adj && on) { g.fillStyle = '#FDC506'; g.font = '900 ' + Math.round(18 * u) + 'px Poppins, sans-serif'; g.fillText('◀', cssW / 2 - tw / 2 - 26, y); g.fillText('▶', cssW / 2 + tw / 2 + 26, y); }
          st.hits.push({ x: cssW / 2 - Math.max(tw, 160) / 2 - 40, y: y - ih * 0.45, w: Math.max(tw, 160) + 80, h: ih * (it.sub ? 1.15 : 0.9), i: i, tw: tw, cy: y });
        });
      }
      /* Pausenmenü halb durchsichtig über dem Spiel */
      function drawPauseOverlay() {
        g.fillStyle = 'rgba(8,6,6,0.66)'; g.fillRect(0, 0, cssW, cssH);
        var items = menuItems(), u = clamp(Math.min(cssH / (items.length * 46 + 120), cssH / 560), 0.55, 1.1);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 ' + Math.round(34 * u) + 'px Poppins, sans-serif'; g.lineWidth = 7; g.strokeStyle = '#120806';
        var ty = Math.max(30, cssH * 0.08);
        g.strokeText('PAUSE', cssW / 2, ty); g.fillStyle = '#FDC506'; g.fillText('PAUSE', cssW / 2, ty);
        g.font = '600 ' + Math.round(12 * u) + 'px Poppins, sans-serif'; g.fillStyle = 'rgba(242,233,208,0.7)';
        g.fillText(touchMode ? 'Antippen: wählen · ◀ ▶ links/rechts tippen' : '↑ ↓ wählen · ← → ändern · Enter · Tab: zurück', cssW / 2, ty + 26 * u);
        if (st.menu !== 'pause' && MENU_NAMES[st.menu]) { g.font = '800 ' + Math.round(15 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#7FD3FF'; g.fillText(MENU_NAMES[st.menu].toUpperCase(), cssW / 2, ty + 50 * u); }
        drawBody(st.menu, items, ty + (st.menu === 'pause' ? 64 : 84) * u, u, false);
      }
      function wrap(text, x, y, maxW, lh) {
        var words = text.split(' '), line = '', lines = [];
        words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
        lines.push(line);
        lines.forEach(function (l, i) { g.fillText(l, x, y + i * lh); });
      }

      /* ---------------------------------------------------------------- Code-Eingabe (echtes Eingabefeld, damit das Handy eine Tastatur zeigt) */
      var codeInput = document.createElement('input');
      codeInput.type = 'text'; codeInput.maxLength = 24; codeInput.autocomplete = 'off'; codeInput.spellcheck = false;
      codeInput.setAttribute('aria-label', 'Level-Code');
      codeInput.placeholder = 'KOHLE-ABCDE-FGHJK';
      codeInput.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);width:min(340px,80%);padding:10px 14px;border-radius:10px;border:3px solid #FDC506;background:#120806;color:#FDC506;font:800 18px Poppins,monospace;text-align:center;letter-spacing:2px;text-transform:uppercase;z-index:5;display:none';
      ctx.stage.appendChild(codeInput);
      codeInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); checkCode(); } else if (e.key === 'Escape') { showCodeInput(false); back(); } e.stopPropagation(); });
      function showCodeInput(on) {
        codeInput.style.display = on ? 'block' : 'none';
        if (on) { var u = clamp(cssH / 560, 0.62, 1.15); codeInput.style.top = Math.round(cssH * (cssH < 420 ? 0.31 : 0.36) + 22 * u) + 'px'; codeInput.value = ''; setTimeout(function () { try { codeInput.focus({ preventScroll: true }); } catch (e) {} }, 30); }
      }
      function checkCode() {
        var d = readCode(codeInput.value);
        if (!d) { st.codeOk = false; st.codeMsg = 'Der Code stimmt nicht. Genau abschreiben: Die Buchstaben I und O und die Ziffern 0 und 1 kommen darin nicht vor.'; au.locked(); return; }
        st.codeOk = true;
        if (d.unlock && !unlocked.malocher) { unlocked.malocher = true; st.codeMsg = 'Code gilt! Respekt, Steiger: „Malocher!“ fragt jetzt nicht mehr nach. '; }
        else st.codeMsg = 'Code gilt! ';
        if (d.level > LEVELS.length) { st.codeMsg += 'Die ' + sohleName(d.level - 1) + ' wird gerade noch gegraben, kommt bald. Heb dir den Code auf!'; au.select(); return; }
        /* Code startet die Sohle mit der Ausrüstung aus dem Code (ohne Rangliste) */
        showCodeInput(false);
        var n = Math.max(0, d.level - 1);
        startRun(unlocked.malocher || d.diff < 3 ? d.diff : 2, n, {
          has: [true, true, !!(d.weapons & 2), !!(d.weapons & 4), !!d.hammer, !!d.werfer], sta: d.sta, pol: d.pol, wab: d.werfer ? 5 : 0, hp: d.hp, ar: d.ar, lamp: n > 0
        }, false);
      }

      /* ---------------------------------------------------------------- Auswertung */
      function finishLevel() {
        st.phase = 'tally'; st.tallyT = 0;
        releaseMouse();
        var t = L.time, par = L.lv.par;
        var bonus = { level: 3000, time: Math.max(0, Math.round((par - t) * 10)), kills: L.kills >= L.killsTotal ? 2000 : 0, secrets: L.secrets >= L.secretsTotal ? 2000 : 0, nodmg: P.dmgTaken === 0 ? 3000 : 0 };
        st.bonus = bonus;
        addScore(bonus.level + bonus.time + bonus.kills + bonus.secrets + bonus.nodmg);
        st.code = makeCode({ level: L.n + 2, diff: st.diff, weapons: 1 | (P.has[2] ? 2 : 0) | (P.has[3] ? 4 : 0), hammer: P.has[4], werfer: P.has[5], hp: Math.max(1, Math.round(P.hp)), ar: Math.round(P.ar), sta: P.ammo.sta, pol: P.ammo.pol, unlock: st.diff >= 2 });
        st.runTime = (st.runTime || 0) + L.time; st.runKills = (st.runKills || 0) + L.kills; st.runKillsT = (st.runKillsT || 0) + L.killsTotal; st.runSec = (st.runSec || 0) + L.secrets; st.runSecT = (st.runSecT || 0) + L.secretsTotal;
        au.music('win');
        quip('SOHLE GESCHAFFT!', '#FDC506');
      }
      function drawTally() {
        fireStep();
        g.fillStyle = '#0A0808'; g.fillRect(0, 0, cssW, cssH);
        g.imageSmoothingEnabled = false; g.globalAlpha = 0.5; g.drawImage(fc, 0, cssH * 0.6, cssW, cssH * 0.4); g.globalAlpha = 1;
        var u = clamp(cssH / 560, 0.62, 1.15), t = st.tallyT, y = cssH * 0.1;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 ' + Math.round(30 * u) + 'px Poppins, sans-serif'; g.lineWidth = 6; g.strokeStyle = '#120806'; g.strokeText(L.lv.name.toUpperCase(), cssW / 2, y, cssW - 20); g.fillStyle = '#FDC506'; g.fillText(L.lv.name.toUpperCase(), cssW / 2, y, cssW - 20);
        g.font = '700 ' + Math.round(14 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#F2E9D0'; g.fillText('Geschafft auf „' + DIFFS[st.diff].name + '“', cssW / 2, y + 30 * u);
        var pct = function (a, b) { return b ? Math.round(a / b * 100) : 100; };
        var rows = [['Gegner', pct(L.kills, L.killsTotal) + '%'], ['Gegenstände', pct(L.itemsGot, L.itemsTotal) + '%'], ['Geheimnisse', pct(L.secrets, L.secretsTotal) + '%'], ['Zeit', fmtT(L.time)], ['Vorgabe', fmtT(L.lv.par)]];
        var s = Math.max(2, Math.round(3 * u)), ry = y + 64 * u;
        rows.forEach(function (r, i) {
          if (t < 0.4 + i * 0.35) return;
          pixText(g, r[0], cssW / 2 - 12, ry + i * 9 * s, s, '#E9DFC8', 'right');
          pixText(g, r[1], cssW / 2 + 12, ry + i * 9 * s, s, '#E5322D');
        });
        var by = ry + rows.length * 9 * s + 14 * u;
        if (t > 2.3) {
          var b = st.bonus, parts = [];
          if (b.time) parts.push('Tempo +' + b.time); if (b.kills) parts.push('Alle Wespen +2000'); if (b.secrets) parts.push('Alle Geheimnisse +2000'); if (b.nodmg) parts.push('Ohne Kratzer +3000');
          g.font = '700 ' + Math.round(13 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#7CFF8A'; g.fillText(parts.join(' · ') || 'Sohle geschafft +3000', cssW / 2, by, cssW - 20);
          g.font = '900 ' + Math.round(26 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#FDC506'; g.fillText(Math.round(st.score * DIFFS[st.diff].mult).toLocaleString('de-DE') + ' Punkte', cssW / 2, by + 34 * u);
        }
        if (t > 2.9) {
          g.font = '700 ' + Math.round(12.5 * u) + 'px Poppins, sans-serif'; g.fillStyle = '#F2E9D0'; g.fillText('Dein Code für die ' + sohleName(L.n + 1) + (L.n + 1 < LEVELS.length ? ':' : ' (kommt bald):'), cssW / 2, by + 70 * u);
          g.font = '900 ' + Math.round(22 * u) + 'px Poppins, monospace'; g.fillStyle = '#FFFFFF'; g.fillText(st.code, cssW / 2, by + 96 * u);
          g.font = '800 ' + Math.round(15 * u) + 'px Poppins, sans-serif'; g.fillStyle = Math.floor(st.t * 3) % 2 ? '#FDC506' : '#E9DFC8';
          var nx = L.n + 1 < LEVELS.length ? 'weiter zur ' + sohleName(L.n + 1) : 'weiter zur Rangliste';
          g.fillText((ctx.touch() ? 'Antippen: ' : 'Enter oder Klick: ') + nx, cssW / 2, cssH - 24 * u);
        }
      }
      /* Intro: Schreibmaschine vor dunklem Hintergrund */
      function drawIntro() {
        fireStep();
        g.fillStyle = '#050404'; g.fillRect(0, 0, cssW, cssH);
        g.imageSmoothingEnabled = false; g.globalAlpha = 0.22; g.drawImage(fc, 0, cssH * 0.7, cssW, cssH * 0.3); g.globalAlpha = 1;
        /* flackerndes Grubenlicht und Staub */
        var fl = Math.sin(st.t * 23) > 0.92 ? 0.02 : 0.07, lg2 = g.createRadialGradient(cssW / 2, 0, 10, cssW / 2, 0, cssH * 0.9);
        lg2.addColorStop(0, 'rgba(255,240,200,' + fl + ')'); lg2.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = lg2; g.fillRect(0, 0, cssW, cssH);
        g.fillStyle = 'rgba(220,210,190,0.25)';
        for (var d = 0; d < 40; d++) { var dx = (d * 97.3 + st.t * (8 + d % 5)) % cssW, dy = (d * 53.1 + st.t * (14 + d % 7)) % cssH; g.fillRect(dx, dy, 1.5, 1.5); }
        var u = clamp(Math.min(cssW / 760, cssH / 520), 0.55, 1.2), maxW = Math.min(cssW - 40, 720 * u);
        var shown = Math.floor(st.introT * INTRO_RATE), acc = 0, blocks = [];
        curStory().forEach(function (p) {
          var n = clamp(shown - acc, 0, p.t.length); acc += p.t.length + INTRO_PAUSE;
          if (n <= 0) return;
          var size = p.s === 'big' ? 34 : p.s === 'em' ? 19 : p.s === 'head' ? 15 : 16.5;
          g.font = (p.s ? '800 ' : '500 ') + Math.round(size * u) + 'px Poppins, sans-serif';
          var words = p.t.slice(0, n).split(' '), lines = [], cur = '';
          words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
          lines.push(cur);
          blocks.push({ p: p, lines: lines, size: size * u, lh: size * u * 1.42, typing: n < p.t.length });
        });
        var total = blocks.reduce(function (a, b) { return a + b.lines.length * b.lh + 14 * u; }, 0), y = Math.max(24 * u, (cssH - total) / 2);
        g.textAlign = 'center'; g.textBaseline = 'top';
        blocks.forEach(function (b) {
          var p = b.p;
          g.font = (p.s ? '800 ' : '500 ') + Math.round(b.size) + 'px Poppins, sans-serif';
          b.lines.forEach(function (ln, i) {
            var last = i === b.lines.length - 1, txt = ln + (last && b.typing && Math.floor(st.t * 4) % 2 ? '▌' : '');
            if (p.s === 'big') { g.lineWidth = 7; g.strokeStyle = '#120806'; g.strokeText(txt, cssW / 2, y); g.shadowColor = 'rgba(253,197,6,0.6)'; g.shadowBlur = 18; }
            g.fillStyle = p.s === 'head' ? '#E5322D' : p.s ? '#FDC506' : '#E9DFC8';
            g.fillText(txt, cssW / 2, y);
            g.shadowBlur = 0;
            y += b.lh;
          });
          y += 14 * u;
        });
        var done = shown >= introTotal();
        g.font = '700 ' + Math.round(13 * u) + 'px Poppins, sans-serif'; g.textBaseline = 'middle';
        g.fillStyle = done ? (Math.floor(st.t * 2.5) % 2 ? '#FDC506' : '#E9DFC8') : 'rgba(233,223,200,0.5)';
        var go2 = st.lvl ? 'weiter!' : 'einfahren!';
        g.fillText(done ? (touchMode ? 'Antippen: ' + go2 : 'Klick oder Enter: ' + go2) : (touchMode ? 'Antippen: überspringen' : 'Klick oder Enter: überspringen'), cssW / 2, cssH - 20 * u);
      }
      function fmtT(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
      function drawDeadText() {
        var vh = cssH - hudH, u = clamp(cssH / 560, 0.62, 1.15);
        if (P.deadT < 0.6) return;
        g.globalAlpha = Math.min(1, (P.deadT - 0.6) * 2);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 ' + Math.round(40 * u) + 'px Poppins, sans-serif'; g.lineWidth = 8; g.strokeStyle = '#120806';
        g.strokeText(st.deadLine, cssW / 2, vh * 0.4, cssW - 30); g.fillStyle = '#FDC506'; g.fillText(st.deadLine, cssW / 2, vh * 0.4, cssW - 30);
        g.globalAlpha = 1;
      }

      function endRound() {
        if (st.ended) return;
        st.ended = true;
        var won = st.phase === 'tally';
        stopLoop();
        var tot = won ? 0 : L.time, s = {
          won: won, diff: st.diff, lvl: L.n, kills: (st.runKills || 0) + (won ? 0 : L.kills), killsTotal: (st.runKillsT || 0) + (won ? 0 : L.killsTotal),
          secrets: (st.runSec || 0) + (won ? 0 : L.secrets), secretsTotal: (st.runSecT || 0) + (won ? 0 : L.secretsTotal), time: (st.runTime || 0) + tot, code: won ? st.code : ''
        };
        var pts = Math.round(st.score * DIFFS[st.diff].mult);
        /* ohne Rangliste (Einstieg per Code oder spätere Sohle neu gestartet) */
        if (!st.ranked) {
          s.headline = won ? sohleName(L.n).toUpperCase() + ' GESCHAFFT!' : 'UNTER TAGE GEBLIEBEN';
          s.line = pts.toLocaleString('de-DE') + ' Punkte auf der ' + sohleName(L.n) + ' („' + DIFFS[st.diff].name + '“). Ohne Rangliste, weil per Code oder mitten in der Kampagne gestartet. Für die Rangliste: Neues Spiel.';
          ctx.finish(0, s); return;
        }
        ctx.finish(pts, s);
      }
