
      /* ---------------------------------------------------------------- Waffen */
      function aimSlope() { return P.pitch / proj; }
      /* Treffer entlang eines Strahls: nächster Gegner oder Fass vor der Wand */
      function hitscan(ang, slope, maxD) {
        var dx = Math.cos(ang), dy = Math.sin(ang);
        var w = ray(P.x, P.y, dx, dy);
        var wallD = Math.min(w.dist, maxD || 99), best = null, bestT = wallD, bestHead = false;
        function test(o, r, z0, h) {
          var ox = o.x - P.x, oy = o.y - P.y, t = ox * dx + oy * dy;
          if (t <= 0.05 || t >= bestT) return;
          var off = Math.abs(ox * dy - oy * dx);
          if (off > r) return;
          var head = false;
          if (slope !== null) {
            /* am Handy großzügigere Zielhilfe in der Höhe */
            var zs = 0.5 + slope * t, tol = touchMode ? 0.24 + 0.06 * t : 0.1 + 0.04 * t;
            if (zs < z0 - tol || zs > z0 + h + tol) return;
            /* Kopftreffer: oberer Teil des Körpers, nahe der Mitte (nicht bei Milben und Fässern) */
            head = !!o.type && o.key !== 'milbe' && zs >= z0 + h * 0.58 && zs <= z0 + h + 0.06 && off <= r * 0.7;
          }
          best = o; bestT = t; bestHead = head;
        }
        for (var i = 0; i < L.foes.length; i++) { var f = L.foes[i]; if (f.dead || f.state === 'dying') continue; test(f, f.d.r + 0.06, f.z, f.d.h); }
        for (var k = 0; k < L.decor.length; k++) { var o = L.decor[k]; if (o.d.barrel && !o.gone && o.boom < 0) test(o, 0.3, 0, 0.5); }
        return { obj: best, head: bestHead, t: bestT, wall: !best && wallD < (maxD || 99), wx: P.x + dx * (bestT - 0.05), wy: P.y + dy * (bestT - 0.05), z: slope === null ? 0.5 : clamp(0.5 + slope * bestT, 0.05, 0.95) };
      }
      function hurt(o, n, src) {
        if (o.d && o.d.barrel !== undefined && o.boom !== undefined && !o.type) { if (o.gone) return; o.hp -= n; if (o.hp <= 0 && o.boom < 0) o.boom = 0.12; return; }
        hurtFoe(o, n, src);
      }
      function fire() {
        var wp = P.wp, W0 = WEAPONS[wp];
        if (P.cool > 0 || P.lower > 0.05) return;
        /* Brummer schießt erst, wenn er hochgedreht ist (P.spin, siehe updatePlay) */
        if (wp === 3 && P.spin < 1) return;
        if (W0.ammo) {
          var need = 1;
          if (P.ammo[W0.ammo] < need) { au.empty(); P.cool = 0.25; autoSwitch(); return; }
          P.ammo[W0.ammo] -= need;
        }
        P.cool = W0.rate; P.anim = 0.0001; P.shots++;
        if (wp === 0) { au.fist(); P.punchAt = 0.12; return; }
        if (wp === 4) { hammerHit(); return; }
        if (W0.rocket) { fireRocket(W0.rocket); return; }
        P.flash = 0.07; st.lightFlash = wp === 3 ? 0.07 : 0.12;
        if (wp === 1) au.pistol();
        else if (wp === 3) { au.brummerShot(); if (!ctx.reduce && Math.random() < 0.3) ctx.fx.shake(0.06, 2); }
        else { au.shotgun(); P.reload = 0; P.reloadAt = 0.35; if (!ctx.reduce) ctx.fx.shake(0.12, 4); }
        P.kick = wp === 2 ? 1 : wp === 3 ? 0.3 : 0.4;
        noiseAlert(wp === 2 ? 14 : wp === 3 ? 13 : 11);
        var slope = aimSlope(), sp = W0.spread * (wp === 1 && P.spreadT > 0 ? 1.8 : (wp === 1 ? 0.3 : 1));
        var any = false, heads = 0;
        for (var k = 0; k < W0.pellets; k++) {
          var a = P.a + (W0.pellets > 1 ? rnd(-sp, sp) : rnd(-sp, sp));
          var sl = slope === null ? null : slope + rnd(-0.02, 0.02) * (wp === 2 ? 1.5 : 0.5);
          var h = hitscan(a, sl);
          if (h.obj) {
            var dmg = irnd(W0.dmin, W0.dmax);
            if (h.head) { dmg = Math.round(dmg * 2.5); heads++; }
            hurt(h.obj, dmg, P); addFx('spritz', h.wx, h.wy, h.z, 0.24); any = true;
          }
          else if (h.t < 40) addFx('puff', h.wx, h.wy, h.z, 0.3);
        }
        if (any) P.hits++;
        if (heads) { au.headshot(); st.headT = 0.6; P.heads = (P.heads || 0) + 1; }
        P.spreadT = 0.5;
        if (wp === 2) { /* nachladen sichtbar */ }
      }
      /* Wabenwerfer: Riesenwabe mit Stachelspitze fliegt los und explodiert beim Aufprall (auch neben dir!) */
      function fireRocket(R) {
        P.flash = 0.1; st.lightFlash = 0.18; P.kick = 1; au.rocket();
        if (!ctx.reduce) ctx.fx.shake(0.15, 5);
        noiseAlert(14);
        var slope = aimSlope();
        if (slope === null || touchMode) {
          /* Handy: in der Höhe auf das Ziel unter dem Fadenkreuz lenken */
          var h = hitscan(P.a, null);
          slope = h.obj && h.obj.type ? ((h.obj.z + h.obj.d.h * 0.5) - 0.42) / Math.max(0.5, h.t) : 0;
        }
        var ca = Math.cos(P.a), sa = Math.sin(P.a);
        L.rockets.push({ x: P.x + ca * 0.3, y: P.y + sa * 0.3, z: 0.42, vx: ca * R.speed, vy: sa * R.speed, vz: slope * R.speed, t: 0, smokeT: 0, R: R });
      }
      function updateRockets(dt) {
        for (var i = L.rockets.length - 1; i >= 0; i--) {
          var r = L.rockets[i], boom = false, n = 3, sdt = dt / n;
          r.t += dt; r.smokeT -= dt;
          if (r.smokeT <= 0) { r.smokeT = 0.035; addFx('puff', r.x - r.vx * 0.02, r.y - r.vy * 0.02, r.z - 0.04, 0.45); }
          for (var k = 0; k < n && !boom; k++) {
            r.x += r.vx * sdt; r.y += r.vy * sdt; r.z += r.vz * sdt;
            var cx = Math.floor(r.x), cy = Math.floor(r.y);
            if ((cellSolid(cx, cy) && !L.grate[cy * L.MW + cx] && !(L.water[cy * L.MW + cx] === 2 && !L.solid[cy * L.MW + cx])) || r.z < 0.02 || r.z > 0.98 || r.t > 5) boom = true;
            for (var j = 0; j < L.foes.length && !boom; j++) {
              var f = L.foes[j]; if (f.dead || f.state === 'dying') continue;
              if (Math.hypot(f.x - r.x, f.y - r.y) < f.d.r + 0.14 && r.z > f.z - 0.08 && r.z < f.z + f.d.h + 0.08) { hurtFoe(f, r.R.hit, P); boom = true; }
            }
            for (var b = 0; b < L.decor.length && !boom; b++) { var o = L.decor[b]; if (o.d.barrel && !o.gone && o.boom < 0 && Math.hypot(o.x - r.x, o.y - r.y) < 0.35 && r.z < 0.6) { o.boom = 0.05; boom = true; } }
          }
          if (boom) { L.rockets.splice(i, 1); explode(r.x - r.vx * 0.012, r.y - r.vy * 0.012, r.R.power, P, 0.6); }
        }
      }
      function punch() {
        /* Berserker: ×10 nur solange die Boxhandschuhe an sind (P.rageT, 20 s) */
        var rage = P.rageT > 0;
        var best = null, bd = 99, dmg = irnd(2, 20) * (rage ? 10 : 1);
        L.foes.forEach(function (f) {
          if (f.dead || f.state === 'dying') return;
          var dx = f.x - P.x, dy = f.y - P.y, d = Math.hypot(dx, dy);
          var rel = Math.abs(angNorm(Math.atan2(dy, dx) - P.a));
          if (d < WEAPONS[0].range + f.d.r && rel < 0.5 && d < bd && los(P.x, P.y, f.x, f.y)) { best = f; bd = d; }
        });
        L.decor.forEach(function (o) { if (o.d.barrel && !o.gone && o.boom < 0) { var d = Math.hypot(o.x - P.x, o.y - P.y), rel = Math.abs(angNorm(Math.atan2(o.y - P.y, o.x - P.x) - P.a)); if (d < 1.3 && rel < 0.5 && d < bd) { best = o; bd = d; } } });
        if (best) {
          au.punchHit(); hurt(best, dmg, P);
          addFx('spritz', best.x - Math.cos(P.a) * 0.2, best.y - Math.sin(P.a) * 0.2, 0.45, 0.24);
          if (!ctx.reduce) ctx.fx.shake(rage ? 0.15 : 0.08, rage ? 6 : 3);
          if (best.type) { var push = rage ? 0.5 : 0.15; move(best, Math.cos(P.a) * push, Math.sin(P.a) * push, best.d.r); }
        }
      }
      /* Abbauhammer: Dauer-Nahkampf, solange gedrückt wird (rattert, hält Gegner fest) */
      function hammerHit() {
        var W4 = WEAPONS[4], best = null, bd = 99;
        L.foes.forEach(function (f) {
          if (f.dead || f.state === 'dying') return;
          var dx = f.x - P.x, dy = f.y - P.y, d = Math.hypot(dx, dy);
          var rel = Math.abs(angNorm(Math.atan2(dy, dx) - P.a));
          if (d < W4.range + f.d.r && rel < 0.45 && d < bd && los(P.x, P.y, f.x, f.y)) { best = f; bd = d; }
        });
        L.decor.forEach(function (o) { if (o.d.barrel && !o.gone && o.boom < 0) { var d = Math.hypot(o.x - P.x, o.y - P.y), rel = Math.abs(angNorm(Math.atan2(o.y - P.y, o.x - P.x) - P.a)); if (d < 1.4 && rel < 0.45 && d < bd) { best = o; bd = d; } } });
        if (!best) return;
        au.hammerHit(); hurt(best, irnd(W4.dmin, W4.dmax), P);
        if (best.type && !best.dead && best.state !== 'dying') best.painT = Math.max(best.painT || 0, 0.12);
        if (Math.random() < 0.5) addFx('spritz', best.x - Math.cos(P.a) * 0.25, best.y - Math.sin(P.a) * 0.25, 0.42, 0.2);
        if (!ctx.reduce && Math.random() < 0.4) ctx.fx.shake(0.06, 3);
        P.hits++;
      }
      /* Ohne Munition: nie automatisch zum Wabenwerfer (Explosion trifft auch dich) */
      function autoSwitch() {
        if (P.has[3] && P.ammo.sta > 0) P.want = 3;
        else if (P.has[2] && P.ammo.pol > 0) P.want = 2;
        else if (P.ammo.sta > 0) P.want = 1;
        else P.want = P.has[4] ? 4 : 0;
      }
      function selectWeapon(n) {
        if (n < 0 || n >= WEAPONS.length || !P.has[n] || P.dead) return;
        if (n === P.want) return;
        P.want = n; au.menu();
      }
      /* Taste 1: Faust und Abbauhammer im Wechsel. Mit Hammer kommt zuerst der Hammer, im Berserker zuerst die Boxhandschuhe */
      function selectSlot1() {
        if (!P.has[4]) { selectWeapon(0); return; }
        if (P.want === 4) selectWeapon(0);
        else if (P.want === 0) selectWeapon(4);
        else selectWeapon(P.rageT > 0 ? 0 : 4);
      }
      /* Auto-Feuer (Handy): liegt das Fadenkreuz auf einem wachen Gegner in Reichweite? */
      function autoTarget() {
        st.autoT = 0.08;
        var h = hitscan(P.a, aimSlope(), P.wp === 0 ? 1.4 : 16);
        /* Wabenwerfer feuert am Handy nicht automatisch, wenn das Ziel zu nah ist */
        if (P.wp === 5 && h.t < 3) return false;
        return !!(h.obj && h.obj.type && h.obj.state !== 'idle');
      }
      function cycleWeapon(dir) {
        st.wbarT = 2.2; /* Waffenleiste zeigen (nur beim Mausrad bzw. Wechsel-Knopf) */
        var O = WEAPON_ORDER, pos = O.indexOf(P.want), m = O.length;
        for (var k = 1; k <= m; k++) { var n = O[(pos + dir * k + m * 2) % m]; if (P.has[n] && (!WEAPONS[n].ammo || P.ammo[WEAPONS[n].ammo] > 0)) { selectWeapon(n); return; } }
      }
      /* Lärm weckt Gegner in der Nähe (über die Wegekarte, also nicht durch Wände) */
      function noiseAlert(range) {
        for (var i = 0; i < L.foes.length; i++) {
          var f = L.foes[i];
          if (f.dead || f.state !== 'idle' || f.d.boss) continue;
          var c = L.flow[Math.floor(f.y) * L.MW + Math.floor(f.x)];
          if (c >= 0 && c <= range) wake(f, rnd(0.05, 0.4));
        }
      }
      function isBoss(key) { var a = AKTE.filter(function (x) { return x.key === key; })[0]; return !!(a && a.boss); }
      function spot(f) {
        if (seen[f.key]) return;
        seen[f.key] = true;
        var a = AKTE.filter(function (x) { return x.key === f.key; })[0];
        if (a) msg('Neu in der Gegner-Akte: ' + a.name + ' (Tab)', '#7FD3FF');
      }
      /* Malocher: alle D.respawn Sekunden stehen bis zu 2 erledigte Wespen wieder auf */
      function respawnFoes(dt) {
        var D = DIFFS[st.diff];
        if (!D.respawn || P.dead) return;
        st.respT = (st.respT || 0) + dt;
        if (st.respT < D.respawn) return;
        st.respT = 0;
        var cand = L.foes.filter(function (f) {
          return f.dead && f.key !== 'kami' && !f.d.gun && !isBoss(f.key) && L.time - (f.deadAt || 0) > 6 && Math.hypot(f.x - P.x, f.y - P.y) > 5;
        });
        for (var n = 0; n < 2 && cand.length; n++) {
          var f = cand.splice(Math.floor(Math.random() * cand.length), 1)[0], nf = newFoe(f.type, f.x, f.y);
          for (var key in nf) f[key] = nf[key];
          f.revived = true;
          addFx('boomS', f.x, f.y, f.z + 0.1, 0.4); addFx('puff', f.x, f.y, f.z, 0.5);
          wake(f, 0.5);
          if (!st.respSaid) { st.respSaid = true; msg('Malocher: Erledigte Wespen stehen wieder auf!', '#FF5A4C'); }
        }
      }
      function wake(f, delay) {
        if (f.state !== 'idle') return;
        if (isBoss(f.key)) spot(f);
        f.state = 'chase'; f.wake = delay || 0; f.cool = rnd(0.6, 1.4) * DIFFS[st.diff].cool;
        var sp = spatial(f.x, f.y); au.buzz(f.key, sp.pan, sp.vol);
        if (f.key === 'kami' && !f.screamed) { f.screamed = true; au.scream(sp.pan, sp.vol); }
      }

      /* ---------------------------------------------------------------- Effekte in der Welt */
      function addFx(kind, x, y, z, life) { L.fx.push({ kind: kind, x: x, y: y, z: z, t: 0, life: life }); }
      /* selfK: Anteil des Schadens, der dich selbst trifft (Wabenwerfer etwas weniger als ein Fass) */
      function explode(x, y, power, src, selfK) {
        addFx('boom', x, y, 0.15, 0.5);
        st.lightFlash = 0.35;
        var sp = spatial(x, y); au.boom(sp.pan, sp.vol);
        if (!ctx.reduce) ctx.fx.shake(clamp(0.5 - sp.d * 0.04, 0.1, 0.45), clamp(14 - sp.d, 3, 12));
        var R = 2.6;
        if (!P.dead) { var dp = Math.hypot(P.x - x, P.y - y); if (dp < R && los(x, y, P.x, P.y)) damagePlayer((power * (1 - dp / R) + 4) * (selfK || 1), x, y); }
        L.foes.forEach(function (f) { if (f.dead || f.state === 'dying') return; var d = Math.hypot(f.x - x, f.y - y); if (d < R && los(x, y, f.x, f.y)) hurtFoe(f, power * 1.4 * (1 - d / R) + 6, src || 'boom'); });
        L.decor.forEach(function (o) { if (o.d.barrel && !o.gone && o.boom < 0) { var d = Math.hypot(o.x - x, o.y - y); if (d < R && d > 0.05) o.boom = 0.18 + d * 0.06; } });
        noiseAlert(16);
      }

      /* ---------------------------------------------------------------- Gegner */
      function hurtFoe(f, n, src) {
        if (f.dead || f.state === 'dying') return;
        /* die Kröte ist erst im Bosskampf verwundbar */
        if (f.d.boss && !(L.boss && L.boss.state === 'fight')) return;
        f.hp -= n; f.flashT = 0.08;
        if (f.state === 'idle') wake(f, 0);
        if (f.hp <= 0) { killFoe(f, src); return; }
        if (f.hang) { f.dropV = f.dropV || 0.1; }
        if (f.d.boss) { toadHurt(f); return; }
        var painChance = { wespe: 0.45, wach: 0.7, flinte: 0.6, feuer: 0.3, kami: 0.15, milbe: 0.5, spinne: 0.5, frosch: 0.5, gelbrand: 0.35 }[f.key];
        /* Kamikaze-Wespe: bleibt bei JEDEM Treffer kurz stehen (Feedback: so kann man rückwärts Abstand gewinnen) */
        if (f.key === 'kami') { f.painT = Math.max(f.painT || 0, 0.45); f.atkT = 0; var spk = spatial(f.x, f.y); au.pain(spk.pan, spk.vol); return; }
        if (Math.random() < painChance) { f.painT = 0.22; f.atkT = 0; var sp = spatial(f.x, f.y); au.pain(sp.pan, sp.vol); }
      }
      function killFoe(f, src) {
        f.state = 'dying'; f.dieT = 0;
        var sp = spatial(f.x, f.y); if (f.d.boss) { au.croak(sp.pan, sp.vol, 0); au.thud(sp.pan, 1); } else { au.splat(sp.pan, sp.vol); au.gibs(sp.pan, sp.vol * 0.6); }
        f.deadAt = L.time;
        /* Wiederbelebte Wespen (Malocher) zählen nicht und geben weder Punkte noch Beute */
        if (!f.revived) L.kills++;
        spot(f);
        if (src !== 'self' && !f.revived) addScore(f.d.pts);
        if (f.revived) { /* nichts fallen lassen */ }
        else if (f.d.drop === 'sta') L.items.push({ k: 'G', x: f.x, y: f.y, t: 0, dropped: true });
        if (f.d.drop === 'pol') L.items.push({ k: P.has[2] ? 'c' : 'F', x: f.x, y: f.y, t: 0, dropped: true });
        if (f.key === 'kami') explode(f.x, f.y, f.d.boom, f);
        if (f.d.boss) bossDone(f);
        /* Kombo: weitere Abschüsse innerhalb von 1,5 s zählen hoch, Anzeige oben in der Mitte (keine Sprüche mehr) */
        st.killWin = (st.killWinT > 0 ? st.killWin : 0) + 1; st.killWinT = 1.5;
        if (st.killWin >= 2) { st.combo = st.killWin; st.comboT = 2; st.comboPop = 1; }
      }
      function foeShoot(f) {
        var d = Math.hypot(P.x - f.x, P.y - f.y), sp = spatial(f.x, f.y);
        f.atkT = 0.35;
        if (f.key === 'feuer') {
          var a = Math.atan2(P.y - f.y, P.x - f.x);
          L.balls.push({ x: f.x + Math.cos(a) * 0.4, y: f.y + Math.sin(a) * 0.4, z: f.z + 0.15, vx: Math.cos(a) * 5.2 * (DIFFS[st.diff].ball || 1), vy: Math.sin(a) * 5.2 * (DIFFS[st.diff].ball || 1), t: 0, src: f });
          au.fireball(sp.pan, sp.vol);
          return;
        }
        au.enemyShot(f.key, sp.pan, sp.vol);
        var moving = Math.hypot(P.vx, P.vy) > 1 ? 0.15 : 0;
        for (var k = 0; k < f.d.pellets; k++) {
          var chance = clamp(0.82 - d * 0.045 - moving + (DIFFS[st.diff].aim || 0), 0.12, 0.92);
          if (Math.random() < chance) damagePlayer(irnd(f.d.shot[0], f.d.shot[1]), f.x, f.y);
        }
      }
      /* Aufseher: hochdrehen (hörbar) → Dauerfeuer → verschnaufen. Stehen auf ihrer Plattform und schieben sich nur seitlich */
      function updateGunner(f, dt, dist) {
        var G = f.d.gun, D = DIFFS[st.diff], sp = spatial(f.x, f.y);
        if (f.painT > 0) f.painT -= dt;
        if (f.atkT > 0) f.atkT -= dt;
        f.sightT -= dt;
        if (f.sightT <= 0) { f.sightT = 0.2; f.see = dist < 24 && los(f.x, f.y, P.x, P.y); if (f.see) { f.lx = P.x; f.ly = P.y; } }
        if (!f.gunPh) f.gunPh = 'idle';
        if (f.gunPh === 'idle') {
          if (f.see) { f.gunPh = 'spin'; f.gunT0 = f.gunT = rnd(G.spin[0], G.spin[1]) / Math.max(1, D.speed * 0.9); au.foeSpin(sp.pan, Math.max(0.5, sp.vol), f.gunT); }
        } else if (f.gunPh === 'spin') {
          f.gunT -= dt;
          if (f.gunT <= 0) { f.gunPh = 'fire'; f.gunT = G.fire; f.shotT = 0; }
        } else if (f.gunPh === 'fire') {
          f.gunT -= dt; f.shotT -= dt;
          while (f.shotT <= 0) {
            f.shotT += G.rate;
            au.enemyShot('aufseher', sp.pan, sp.vol);
            if (f.see && !P.dead) {
              var moving = Math.hypot(P.vx, P.vy) > 1 ? 0.14 : 0;
              var chance = clamp(0.38 - dist * 0.022 - moving + (D.aim || 0), 0.08, 0.8);
              if (Math.random() < chance) damagePlayer(irnd(G.dmg[0], G.dmg[1]), f.x, f.y);
              else if (Math.random() < 0.35) { var ma = Math.random() * TAU, mr = rnd(0.3, 0.9); addFx('puff', P.x + Math.cos(ma) * mr, P.y + Math.sin(ma) * mr, rnd(0.05, 0.5), 0.35); }
            }
          }
          if (f.gunT <= 0) { f.gunPh = 'rest'; f.gunT = rnd(G.rest[0], G.rest[1]) * D.cool; }
        } else if (f.gunPh === 'rest') {
          f.gunT -= dt;
          if (f.gunT <= 0) f.gunPh = 'idle';
        }
        /* langsam auf der Plattform hin und her (nicht beim Feuern) */
        if (f.gunPh !== 'fire') {
          f.strafeT -= dt;
          if (f.strafeT <= 0) { f.strafe = -f.strafe; f.strafeT = rnd(1.2, 2.6); }
          var ax = -(P.y - f.y) / (dist || 1), ay = (P.x - f.x) / (dist || 1);
          if (!move(f, ax * f.strafe * f.d.speed * dt, ay * f.strafe * f.d.speed * dt, f.d.r)) f.strafe = -f.strafe;
        }
      }
      function updateFoe(f, dt) {
        f.t += dt;
        if (f.flashT > 0) f.flashT -= dt;
        if (f.state === 'dying') { f.dieT += dt; if (f.dieT > 0.5) { f.state = 'dead'; f.dead = true; } return; }
        if (f.dead) return;
        /* Krabbler auf dem Förderband fahren mit */
        if (!f.d.fly) { var fb = BELT_DIR[L.belt[Math.floor(f.y) * L.MW + Math.floor(f.x)]]; if (fb) move(f, fb[0] * BELT_SPEED * dt, fb[1] * BELT_SPEED * dt, f.d.r); }
        var dx = P.x - f.x, dy = P.y - f.y, dist = Math.hypot(dx, dy);
        if (f.d.boss) { if (f.state !== 'idle') updateToad(f, dt, dist); return; }
        /* Spinne an der Decke: wartet, fällt nach dem Wecken herunter */
        if (f.hang) {
          if (f.state !== 'idle' || f.dropV) {
            f.dropV = (f.dropV || 0.1) + dt * 9; f.z -= f.dropV * dt;
            if (f.z <= 0) { f.z = 0; f.hang = false; var sp9 = spatial(f.x, f.y); au.thud(sp9.pan, sp9.vol * 0.7); if (f.state === 'idle') wake(f, 0); }
            return;
          }
        } else if (f.d.hop) f.z = f.hopZ || 0;
        else f.z = f.d.z + (f.d.fly ? Math.sin(f.t * 3 + f.phase) * 0.05 : 0);
        /* Gelbrandkäfer: abgetaucht, bis du in der Nähe bist */
        if (f.d.swim) { var nearW = f.state !== 'idle' && dist < 6.5; if (nearW && f.sub !== false) { var spb = spatial(f.x, f.y); au.splash(spb.pan, spb.vol); addFx('splash', f.x, f.y, 0.02, 0.4); } f.sub = !nearW; }
        if (f.state === 'idle') {
          f.sightT -= dt;
          if (f.sightT <= 0) { f.sightT = 0.25; if (dist < 17 && !P.dead && los(f.x, f.y, P.x, P.y)) wake(f, rnd(0.1, 0.5)); }
          return;
        }
        if (f.wake > 0) { f.wake -= dt; return; }
        if (P.dead) { f.state = 'idle'; f.gunPh = null; return; }
        if (f.d.gun) { updateGunner(f, dt, dist); return; }
        if (f.painT > 0) { f.painT -= dt; return; }
        if (f.atkT > 0) { f.atkT -= dt; return; }
        var D = DIFFS[st.diff], spd = f.d.speed * D.speed;
        f.cool -= dt;
        f.sightT -= dt;
        if (f.sightT <= 0) { f.sightT = 0.2; f.see = los(f.x, f.y, P.x, P.y); }
        /* Angriffe */
        if (f.d.melee && dist < f.d.r + 0.28 + 0.35) {
          if (f.cool <= 0) { f.cool = (f.key === 'milbe' ? 0.6 : 0.85) * D.cool; f.atkT = 0.2; damagePlayer(irnd(f.d.melee[0], f.d.melee[1]), f.x, f.y); var sp0 = spatial(f.x, f.y); if (f.key === 'milbe') au.bite(sp0.pan, sp0.vol); else au.pain(sp0.pan, sp0.vol * 0.5); }
          return;
        }
        if (f.key === 'kami') {
          f.beepT -= dt;
          if (f.beepT <= 0) { f.beepT = clamp(dist * 0.08, 0.08, 0.6); var sp1 = spatial(f.x, f.y); au.beep(sp1.pan, sp1.vol); }
          if (dist < f.d.r + 0.28 + 0.25) { killFoe(f, 'self'); return; }
        }
        /* Frosch: Zunge raus (zieht dich heran) */
        if (f.d.tongue && f.see && dist < f.d.tongue.range && dist > 0.9 && f.cool <= 0) {
          f.cool = rnd(1.6, 2.6) * D.cool; f.atkT = 0.6; f.hopZ = 0;
          launchTongue(f, f.d.tongue, 15, 0.08);
          return;
        }
        if ((f.d.shot || f.d.ball) && f.see && dist < 18 && f.cool <= 0) {
          f.cool = rnd(1.3, 2.4) * D.cool * (f.key === 'feuer' ? 1.2 : 1);
          foeShoot(f); return;
        }
        /* Bewegung: direkt auf dich zu, sonst der Wegekarte nach */
        var tx = P.x, ty = P.y;
        if (!f.see) {
          var cx = Math.floor(f.x), cy = Math.floor(f.y), here = L.flow[cy * L.MW + cx], best = here, bx = cx, by = cy;
          for (var k = 0; k < 4; k++) {
            var nx = cx + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = cy + (k === 2 ? 1 : k === 3 ? -1 : 0);
            var v = L.flow[ny * L.MW + nx];
            if (v >= 0 && (best < 0 || v < best)) { best = v; bx = nx; by = ny; }
          }
          tx = bx + 0.5; ty = by + 0.5;
        }
        var mdx = tx - f.x, mdy = ty - f.y, md = Math.hypot(mdx, mdy) || 1;
        var keep = (f.d.shot || f.d.ball) && f.see ? 3.2 : 0;
        var dirx = mdx / md, diry = mdy / md;
        if (keep && dist < keep) { dirx = -dirx * 0.5; diry = -diry * 0.5; }
        /* seitlich ausweichen, damit sie nicht wie Zinnsoldaten ankommen */
        f.strafeT -= dt;
        if (f.strafeT <= 0) { f.strafe = -f.strafe; f.strafeT = rnd(0.8, 2.2); }
        var sw = f.see && f.key !== 'kami' && f.key !== 'milbe' ? 0.45 : f.key === 'milbe' ? 0.25 : 0;
        var vx = (dirx - diry * f.strafe * sw) * spd, vy = (diry + dirx * f.strafe * sw) * spd;
        var moved = move(f, vx * dt, vy * dt, f.d.r);
        /* Frosch hüpft beim Laufen */
        if (f.d.hop) { f.hopT = (f.hopT || 0) + dt * 2.4; f.hopZ = moved ? Math.abs(Math.sin(f.hopT * PI)) * 0.22 : 0; if (moved && Math.floor(f.hopT) !== Math.floor(f.hopT - dt * 2.4) && L.water[Math.floor(f.y) * L.MW + Math.floor(f.x)]) addFx('splash', f.x, f.y, 0.02, 0.35); }
        /* Türen öffnen, wenn sie davor stehen */
        var fi = Math.floor(f.y + diry * 0.6) * L.MW + Math.floor(f.x + dirx * 0.6);
        if (L.door[fi] && L.door[fi].kind === 'D') openDoor(L.door[fi], true);
        if (!moved) f.strafe = -f.strafe;
      }

      /* ---------------------------------------------------------------- Zunge (Frosch und Kröte): schnellt geradeaus, trifft nur, wenn nichts im Weg ist */
      function launchTongue(f, T, speed, w) {
        var a = Math.atan2(P.y - f.y, P.x - f.x), wall = ray(f.x, f.y, Math.cos(a), Math.sin(a)).dist;
        L.tongues.push({ src: f, a: a, len: 0, max: Math.min(T.range, wall - 0.1), speed: speed, T: T, out: true, w: w, z: f.z + f.d.h * 0.42 });
        var sp = spatial(f.x, f.y); au.tongue(sp.pan, sp.vol);
      }
      function updateTongues(dt) {
        for (var i = L.tongues.length - 1; i >= 0; i--) {
          var tg = L.tongues[i], f = tg.src;
          if (f.dead || f.state === 'dying') { L.tongues.splice(i, 1); continue; }
          if (tg.out) {
            tg.len += tg.speed * dt;
            var ca = Math.cos(tg.a), sa = Math.sin(tg.a), px = P.x - f.x, py = P.y - f.y, along = px * ca + py * sa, off = Math.abs(px * sa - py * ca);
            if (!P.dead && along > 0 && along <= tg.len + 0.2 && off < 0.3 + tg.w * 2) {
              tg.out = false; tg.hold = 0.12;
              damagePlayer(irnd(tg.T.dmg[0], tg.T.dmg[1]), f.x, f.y);
              var pl = tg.T.pull / 0.28; P.pull = { vx: -ca * pl, vy: -sa * pl, t: 0.28 };
              var sp = spatial(f.x, f.y); au.slurp(sp.pan, Math.max(0.6, sp.vol));
            } else if (tg.len >= tg.max) { tg.len = tg.max; tg.out = false; tg.hold = 0.08; }
          } else if (tg.hold > 0) tg.hold -= dt;
          else { tg.len -= tg.speed * 1.4 * dt; if (tg.len <= 0) L.tongues.splice(i, 1); }
        }
      }
      /* ---------------------------------------------------------------- Riesenkröte (geheimer Zwischenboss) */
      function toadPh(f) { var k = f.hp / f.hp0; return k > 0.5 ? 0 : k > 0.25 ? 1 : 2; }
      function toadHurt(f) {
        if (f.hp <= 0) { killFoe(f, P); return; }
        var ph = toadPh(f);
        if (ph > (f.ph || 0)) {
          f.ph = ph; var sp = spatial(f.x, f.y); au.croak(sp.pan, 1, ph);
          quip(ph === 1 ? 'DIE KRÖTE WIRD GELB VOR WUT!' : 'JETZT SIEHT SIE ROT!', ph === 1 ? '#FDC506' : '#FF5A4C');
          if (!ctx.reduce) ctx.fx.flash(ph === 1 ? '253,197,6' : '229,50,45', 0.35);
        }
      }
      function toadFree(f, x, y) {
        var r = f.d.r * 0.85, x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
        for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) if (cellSolid(cx, cy, f)) {
          var nx = clamp(x, cx, cx + 1), ny = clamp(y, cy, cy + 1);
          if ((x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r) return false;
        }
        return true;
      }
      function toadStartHop(f, dist) {
        var sk = [1, 1.35, 1.75][f.ph || 0], dx = (P.x - f.x) / (dist || 1), dy = (P.y - f.y) / (dist || 1), cand = [];
        /* rot: ab und zu ein Satz auf dich zu */
        if ((f.ph || 0) === 2 && Math.random() < 0.4) { var dd = Math.min(2.4, dist - 0.4); if (dd > 0.6) cand.push([f.x + dx * dd, f.y + dy * dd]); }
        /* weit weg (z. B. noch in der Höhle): erst Richtung Raummitte bzw. auf die Mittelachse springen */
        if (dist > 5.5 && L.bossDef) {
          var ex = L.bossDef.x - f.x, ey = L.bossDef.y - f.y, el = Math.hypot(ex, ey) || 1;
          if (Math.abs(ex) > 0.25) cand.push([L.bossDef.x, f.y]);
          [2.4, 1.4].forEach(function (l) { if (el > 1) cand.push([f.x + ex / el * Math.min(l, el), f.y + ey / el * Math.min(l, el)]); });
        }
        var sd = Math.random() < 0.5 ? 1 : -1;
        [sd, -sd].forEach(function (s0) { [rnd(1.6, 2.6), 1.1].forEach(function (l) { cand.push([f.x - dy * s0 * l, f.y + dx * s0 * l]); }); });
        for (var i = 0; i < cand.length; i++) {
          var c = cand[i];
          if (toadFree(f, c[0], c[1]) && toadFree(f, (f.x + c[0]) / 2, (f.y + c[1]) / 2)) {
            f.bp = 'hop'; f.bpT = 0; f.hopDur = 0.62 / sk; f.hx0 = f.x; f.hy0 = f.y; f.hx1 = c[0]; f.hy1 = c[1];
            var sp = spatial(f.x, f.y); au.hopUp(sp.pan, sp.vol); return;
          }
        }
        f.hops = 0; toadInflate(f);
      }
      function toadInflate(f) { var sk = [1, 1.35, 1.75][f.ph || 0]; f.bp = 'inflate'; f.bpT = 0; f.bpDur = 0.85 / sk; var sp = spatial(f.x, f.y); au.croak(sp.pan, sp.vol, f.ph || 0); }
      function updateToad(f, dt, dist) {
        var sk = [1, 1.35, 1.75][f.ph || 0];
        if (f.crushT > 0) f.crushT -= dt;
        if (P.dead) return;
        f.bpT += dt;
        if (f.bp === 'wait' || f.bp === 'pause' || f.bp === 'rest') {
          f.z = 0;
          if (f.bpT >= (f.bp === 'wait' ? 1.3 : f.bp === 'pause' ? 0.28 / sk : 0.7 / sk)) { if (!f.hops) f.hops = irnd(1, 2); toadStartHop(f, dist); }
        } else if (f.bp === 'hop') {
          var k = Math.min(1, f.bpT / f.hopDur);
          f.x = f.hx0 + (f.hx1 - f.hx0) * k; f.y = f.hy0 + (f.hy1 - f.hy0) * k; f.z = Math.sin(k * PI) * 0.32;
          if (k >= 1) {
            f.z = 0; f.hops--;
            var sp = spatial(f.x, f.y); au.thud(sp.pan, sp.vol); if (!ctx.reduce) ctx.fx.shake(0.2, clamp(9 - sp.d, 2, 7));
            if (f.hops > 0 || Math.hypot(P.x - f.x, P.y - f.y) > 5.5) { f.bp = 'pause'; f.bpT = 0; } else toadInflate(f);
          }
        } else if (f.bp === 'inflate') {
          if (f.bpT >= f.bpDur) { f.bp = 'tongue'; f.bpT = 0; launchTongue(f, { range: 9.5, dmg: [14, 22], pull: 1.7 }, 13 * Math.sqrt(sk), 0.16); }
        } else if (f.bp === 'tongue') {
          if (!L.tongues.some(function (tg) { return tg.src === f; }) || f.bpT > 2) { f.bp = 'rest'; f.bpT = 0; }
        }
        /* Berührung: schwer = zerquetscht, leicht = zurückgeschleudert und viel Schaden */
        if (f.z < 0.15 && dist < f.d.r + 0.32 && !(f.crushT > 0)) crushPlayer(f, dist);
      }
      function crushPlayer(f, dist) {
        f.crushT = 1.2;
        var sp = spatial(f.x, f.y); au.thud(sp.pan, 1);
        if (st.diff >= 2) { P.squash = true; P.hp = 0; P.hurtT = 1; P.painFace = 0.5; die(); return; }
        var dx = (P.x - f.x) / (dist || 1), dy = (P.y - f.y) / (dist || 1);
        P.pull = { vx: dx * 2.2 / 0.3, vy: dy * 2.2 / 0.3, t: 0.3 };
        P.squashHit = true; damagePlayer(50, f.x, f.y); P.squashHit = false;
        if (!ctx.reduce) ctx.fx.shake(0.35, 9);
      }
      /* Bosskampf: Gitter fällt zu, Käfig über die Wurst, Krötentor auf, Musik */
      function startBoss(f) {
        L.boss = { state: 'fight', toad: f, barT: 0 };
        for (var k in L.door) { var d = L.door[k]; if (!d) continue; if (d.kind === '!') d.state = 0; if (d.kind === 'Q') openDoor(d, false, true); }
        L.items.forEach(function (it) { if (it.boss) { it.cage = 1; it.cageZ = 1; } });
        f.state = 'chase'; f.wake = 0; f.bp = 'wait'; f.bpT = 0; f.ph = 0; spot(f);
        au.gate(); au.croak(0, 1, 0); au.music('boss');
        ctx.fx.banner('RIESENKRÖTE!', '#7CFF8A');
        msg('Eine Falle! Die Currywurst ist eingesperrt …', '#FF7A6B');
        if (!ctx.reduce) ctx.fx.shake(0.5, 6);
      }
      function bossDone(f) {
        L.boss.state = 'done';
        for (var k in L.door) { var d = L.door[k]; if (d && d.kind === '!') { d.state = 1; d.timer = 0; } }
        L.items.forEach(function (it) { if (it.boss) it.cage = 0; });
        [[-0.5, 0], [0.5, 0]].forEach(function (o) { L.items.push({ k: 'k', x: f.x + o[0], y: f.y + o[1], t: 0, dropped: true }); });
        au.music('level', L.n); au.gate();
        quip('RIESENKRÖTE ERLEDIGT!', '#7CFF8A');
        msg('Das Gitter ist offen. Guten Appetit!', '#7CFF8A');
        if (!ctx.reduce) ctx.fx.flash('124,255,138', 0.4);
      }

      /* ---------------------------------------------------------------- Ablauf im Spiel */
      function updatePlay(dt) {
        L.time += dt;
        st.t += dt;
        if (st.lockMsgT > 0) st.lockMsgT -= dt;
        if (st.killWinT > 0) st.killWinT -= dt;
        if (st.comboT > 0) st.comboT -= dt;
        if (st.headT > 0) st.headT -= dt;
        if (st.comboPop > 0) st.comboPop = Math.max(0, st.comboPop - dt * 5);
        if (st.lightFlash > 0) st.lightFlash -= dt;
        /* Spieler bewegen */
        var fwd = 0, side = 0, turn = 0;
        if (held.KeyW || held.ArrowUp) fwd += 1;
        if (held.KeyS || held.ArrowDown) fwd -= 1;
        if (held.KeyA) side -= 1;
        if (held.KeyD) side += 1;
        if (held.ArrowLeft) turn -= 1;
        if (held.ArrowRight) turn += 1;
        if (joy) { fwd += clamp(-joy.dy, -1, 1); side += clamp(joy.dx, -1, 1); }
        var shift = held.ShiftLeft || held.ShiftRight;
        var spd = set.sprint ? (shift ? 3.9 : 2.6) : (shift ? 2.1 : 3.9);
        /* Waten im knietiefen Wasser macht langsam */
        var pci = Math.floor(P.y) * L.MW + Math.floor(P.x), pw = L.water[pci];
        if (pw === 1 || pw === 3) spd *= 0.62;
        var len = Math.hypot(fwd, side); if (len > 1) { fwd /= len; side /= len; }
        P.a += turn * 2.6 * dt * set.sens;
        var ca = Math.cos(P.a), sa = Math.sin(P.a);
        var tvx = (ca * fwd - sa * side) * spd, tvy = (sa * fwd + ca * side) * spd;
        P.vx += (tvx - P.vx) * Math.min(1, dt * 12); P.vy += (tvy - P.vy) * Math.min(1, dt * 12);
        if (!P.dead) {
          move(P, P.vx * dt, P.vy * dt, 0.27);
          /* Zunge zieht heran, Kröte schleudert weg */
          if (P.pull && P.pull.t > 0) { var pdt = Math.min(dt, P.pull.t); move(P, P.pull.vx * pdt, P.pull.vy * pdt, 0.27); P.pull.t -= dt; }
          /* Platschen beim Waten, Strom im Wasser */
          if ((pw === 1 || pw === 3) && Math.hypot(P.vx, P.vy) > 0.6) { st.splashT = (st.splashT || 0) - dt; if (st.splashT <= 0) { st.splashT = 0.36; au.splash(rnd(-0.3, 0.3), 0.7); addFx('splash', P.x + Math.cos(P.a) * 0.5, P.y + Math.sin(P.a) * 0.5, 0.02, 0.4); } }
          if (pw === 3 && L.elecOn) {
            st.zapT = (st.zapT || 0) - dt;
            if (st.zapT <= 0) { st.zapT = 0.3; damagePlayer(7); au.zap(); st.zapFx = 0.18; if (!st.zapSaid) { st.zapSaid = true; msg('Strom im Wasser! Such den Sicherungskasten.', '#7FD3FF'); } }
          } else st.zapT = 0;
          /* Förderband unter den Füßen zieht mit */
          var bdir = BELT_DIR[L.belt[Math.floor(P.y) * L.MW + Math.floor(P.x)]];
          if (bdir) { move(P, bdir[0] * BELT_SPEED * dt, bdir[1] * BELT_SPEED * dt, 0.27); P.onBelt = true; } else P.onBelt = false;
          /* gegen eine Tür laufen öffnet sie (praktisch am Handy) */
          if (len > 0.3) { var di = Math.floor(P.y + sa * 0.55 * Math.sign(fwd || 1)) * L.MW + Math.floor(P.x + ca * 0.55 * Math.sign(fwd || 1)); var dd = L.door[di]; if (dd && dd.kind !== 'S' && dd.kind !== 'Q' && dd.kind !== '!' && dd.state === 0) openDoor(dd); }
        }
        var sp = Math.hypot(P.vx, P.vy);
        P.bobAmt += ((sp > 0.5 ? 1 : 0) - P.bobAmt) * Math.min(1, dt * 6);
        P.bob += dt * sp * 2.2;
        /* Waffe wechseln (runter, wechseln, hoch) */
        if (st.wbarT > 0) st.wbarT -= dt;
        if (P.want !== P.wp) { P.lower = Math.min(1, P.lower + dt * 5); if (P.lower >= 1) { P.wp = P.want; } }
        else if (P.lower > 0) P.lower = Math.max(0, P.lower - dt * 5);
        if (P.cool > 0) P.cool -= dt;
        if (P.anim > 0) { P.anim += dt / WEAPONS[P.wp].rate; if (P.anim >= 1) P.anim = 0; }
        if (P.punchAt > 0) { P.punchAt -= dt; if (P.punchAt <= 0) punch(); }
        if (P.reloadAt > 0) { P.reloadAt -= dt; if (P.reloadAt <= 0) P.reloadT = 0.5; }
        if (P.reloadT > 0) { P.reloadT -= dt; P.reload = Math.sin((1 - P.reloadT / 0.5) * PI); if (P.reloadT <= 0) P.reload = 0; }
        if (P.flash > 0) P.flash -= dt;
        if (P.kick > 0) P.kick = Math.max(0, P.kick - dt * 5);
        if (P.spreadT > 0) P.spreadT -= dt;
        if (P.hurtT > 0) P.hurtT -= dt * 1.4;
        if (P.painFace > 0) P.painFace -= dt;
        if (P.grin > 0) P.grin -= dt;
        if (P.pickT > 0) P.pickT -= dt;
        if (P.rageT > 0) P.rageT -= dt;
        /* Feuern (Maus, Strg oder Touch-Knopf gedrückt halten) */
        var auto = touchMode && set.autoFire && !P.dead && P.cool <= 0 && P.lower === 0 && (st.autoT = (st.autoT || 0) - dt) <= 0 && autoTarget();
        var trig = (held.mouse || held.ControlLeft || held.ControlRight || held.KeyF || held.touchFire || auto) && !P.dead;
        /* Brummer: hochdrehen (0,4 s), nach dem Loslassen kurz nachdrehen */
        if (P.wp === 3 && P.want === 3 && P.lower === 0 && trig && P.ammo.sta > 0) P.spin = Math.min(1, (P.spin || 0) + dt / WEAPONS[3].spin);
        else P.spin = Math.max(0, (P.spin || 0) - dt / 0.7);
        P.spinA = (P.spinA || 0) + dt * P.spin * 26;
        au.motor(P.wp === 3 && !P.dead ? 'brummer' : P.wp === 4 && !P.dead && P.lower < 1 ? 'hammer' : null, P.wp === 3 ? P.spin : trig ? 1 : 0.22);
        if (trig) { fire(); P.holdT = (P.holdT || 0) + dt; }
        else P.holdT = 0;
        /* Gesicht schaut ab und zu herum */
        P.lookT -= dt;
        if (P.lookT <= 0) { P.lookT = rnd(0.8, 2.2); P.look = pick([-1, 0, 0, 1]); if (Math.random() < 0.12) P.smirk = 1.2; }
        if (P.smirk > 0) P.smirk -= dt;
        /* Herzklopfen bei wenig Leben */
        if (P.hp < 25 && !P.dead) { P.heartT -= dt; if (P.heartT <= 0) { P.heartT = 1.1; au.heart(); } }
        /* Gegenstände */
        for (var i = L.items.length - 1; i >= 0; i--) {
          var it = L.items[i]; it.t += dt;
          if (!P.dead && (it.x - P.x) * (it.x - P.x) + (it.y - P.y) * (it.y - P.y) < 0.45 && giveItem(it)) L.items.splice(i, 1);
        }
        /* Türen */
        for (var k in L.door) {
          var d = L.door[k]; if (!d) continue;
          if (d.state === 1) { d.open = Math.min(1, d.open + dt * 1.6); if (d.open >= 1 && d.kind !== 'S' && d.kind !== 'Q' && d.kind !== '!' && d.kind !== 'F') { d.timer -= dt; if (d.timer <= 0 && !occupied(d)) { d.state = 0; var s2 = spatial(d.x + 0.5, d.y + 0.5); au.door(s2.pan, s2.vol * 0.7); } } }
          else if (d.open > 0) { d.open = Math.max(0, d.open - dt * 1.6); if (occupied(d)) d.state = 1; }
        }
        /* Türen, die der Bosskampf zuhält */
        if (L.boss && L.boss.state === 'fight') for (var kd in L.door) { var dg = L.door[kd]; if (dg && dg.kind === '!' && dg.state === 1 && !occupied(dg)) dg.state = 0; }
        /* Bosskampf startet, wenn man der Currywurst zu nahe kommt */
        if (L.bossDef && !L.boss && !P.dead && Math.hypot(P.x - L.bossDef.x, P.y - L.bossDef.y) < L.bossDef.r) {
          var toad = L.foes.filter(function (f) { return f.d.boss && !f.dead; })[0];
          if (toad) startBoss(toad);
        }
        if (L.boss) L.boss.barT = Math.min(1, L.boss.barT + dt * (L.boss.state === 'fight' ? 2 : -1));
        L.items.forEach(function (it) { if (it.cageZ > 0) it.cageZ = Math.max(0, it.cageZ - dt * 4); });
        /* Pumpen: Wasser sinkt langsam, dann ist es knietief */
        L.lowK = L.lowK || {};
        for (var lw = L.lowering.length - 1; lw >= 0; lw--) {
          var lo = L.lowering[lw]; lo.t += dt; L.lowK[lo.group] = Math.min(1, lo.t / 3);
          lo.gT = (lo.gT || 0) - dt; if (lo.gT <= 0) { lo.gT = 0.5; au.gurgle(); }
          if (lo.t >= 3) {
            for (var wi = 0; wi < L.water.length; wi++) if (L.water[wi] === 2 && L.wgrp[wi] === lo.group) L.water[wi] = 1;
            var opened = false;
            for (var fk in L.door) { var fd = L.door[fk]; if (fd && fd.kind === 'F' && fd.group === lo.group && fd.state === 0) { fd.state = 1; opened = true; } }
            if (opened) { au.gate(); if (!ctx.reduce) ctx.fx.shake(0.3, 2); }
            L.lowering.splice(lw, 1); L.lowK[lo.group] = 0; computeFlow();
            msg(opened ? 'Abgepumpt! Die Flutschotte gehen auf.' : 'Das Wasser ist abgepumpt. Jetzt kann man durchwaten.', '#7FD3FF');
          }
        }
        /* Kabel im Wasser sprühen Funken, solange Strom drauf ist */
        if (L.elecOn) L.decor.forEach(function (o) {
          if (!o.d.cable) return;
          if (Math.random() < dt * 7) addFx('funke', o.x + rnd(-0.3, 0.3), o.y + rnd(-0.3, 0.3), rnd(0.02, 0.35), 0.14);
          o.snd = (o.snd || 0) - dt; if (o.snd <= 0) { o.snd = rnd(0.4, 0.9); var spc = spatial(o.x, o.y); if (spc.d < 9) au.crackle(spc.pan, spc.vol); }
        });
        if (st.zapFx > 0) st.zapFx -= dt;
        updateRockets(dt);
        updateTongues(dt);
        /* Gegner, Feuerbälle, Fässer, Effekte */
        L.flowT -= dt; if (L.flowT <= 0) { L.flowT = 0.35; computeFlow(); }
        respawnFoes(dt);
        var alerted = 0;
        for (var j = 0; j < L.foes.length; j++) { var f = L.foes[j]; updateFoe(f, dt); if (!f.dead && f.state !== 'idle' && f.state !== 'dying' && Math.hypot(f.x - P.x, f.y - P.y) < 16) alerted++; }
        au.setIntensity(alerted > 0 ? 1 : 0);
        for (var b = L.balls.length - 1; b >= 0; b--) {
          var bl = L.balls[b]; bl.t += dt;
          bl.x += bl.vx * dt; bl.y += bl.vy * dt;
          var hitP = !P.dead && Math.hypot(bl.x - P.x, bl.y - P.y) < 0.38;
          var bci = Math.floor(bl.y) * L.MW + Math.floor(bl.x);
          if (hitP || (cellSolid(Math.floor(bl.x), Math.floor(bl.y)) && !L.grate[bci]) || bl.t > 6) {
            if (hitP) damagePlayer(irnd(8, 20), bl.x - bl.vx, bl.y - bl.vy);
            addFx('boomS', bl.x - bl.vx * 0.02, bl.y - bl.vy * 0.02, bl.z - 0.1, 0.3);
            var s3 = spatial(bl.x, bl.y); au.splat(s3.pan, s3.vol * 0.5);
            L.balls.splice(b, 1);
          }
        }
        L.decor.forEach(function (o) { if (o.boom > 0) { o.boom -= dt; if (o.boom <= 0) { o.boom = -2; o.gone = true; explode(o.x, o.y, 80, 'boom'); } } });
        for (var e = L.fx.length - 1; e >= 0; e--) { L.fx[e].t += dt; if (L.fx[e].t >= L.fx[e].life) L.fx.splice(e, 1); }
        for (var m = st.msg.length - 1; m >= 0; m--) { st.msg[m].t += dt; if (st.msg[m].t > 3) st.msg.splice(m, 1); }
        if (st.exitT > 0) { st.exitT -= dt; if (st.exitT <= 0) finishLevel(); }
      }
      function occupied(d) {
        var cx = d.x + 0.5, cy = d.y + 0.5;
        if (Math.abs(P.x - cx) < 0.8 && Math.abs(P.y - cy) < 0.8) return true;
        return L.foes.some(function (f) { return !f.dead && f.state !== 'dying' && Math.abs(f.x - cx) < 0.8 && Math.abs(f.y - cy) < 0.8; });
      }
