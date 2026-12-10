
      /* ---------------------------------------------------------------- Spiel starten: erst das Intro, dann die Sohle */
      /* Neues Spiel: Intro der 4. Sohle, dann Sohle für Sohle nach oben (Rangliste) */
      function startGame(diff) { startRun(diff, 0, null, true); }
      /* Lauf starten: n = Sohle (Index), kit = mitgebrachte Ausrüstung, ranked = zählt für die Rangliste */
      function startRun(diff, n, kit, ranked) {
        st.diff = diff; st.score = 0; st.ranked = ranked; st.runTime = st.runKills = st.runKillsT = st.runSec = st.runSecT = 0;
        ctx.setScore(0);
        showIntro(n, kit);
      }
      function showIntro(n, kit) {
        st.lvl = n; st.kit = kit; st.phase = 'intro'; st.introT = 0; st.introDone = -1;
        showCodeInput(false); releaseMouse();
        au.select(); au.music('level', n); au.setIntensity(0);
      }
      function curStory() { return LEVELS[st.lvl || 0].story || STORY; }
      function introTotal() { return curStory().reduce(function (a, p) { return a + p.t.length + INTRO_PAUSE; }, 0); }
      var INTRO_RATE = 70, INTRO_PAUSE = 30;
      function introSkipOrGo() {
        if (st.introT * INTRO_RATE < introTotal()) { st.introT = introTotal() / INTRO_RATE + 0.01; au.menu(); }
        else beginLevel(st.diff, st.lvl, st.kit);
      }
      /* Nach der Auswertung: nächste Sohle mit Ausrüstung, sonst Ende */
      function tallyNext() {
        if (st.tallyT <= 2.9) { st.tallyT = 3; return; }
        if (L.n + 1 < LEVELS.length) showIntro(L.n + 1, kitOf(P));
        else endRound();
      }
      function beginLevel(diff, n, kit) {
        n = n || 0;
        lastStart = { diff: diff, lvl: n, kit: kit ? JSON.parse(JSON.stringify(kit)) : null };
        st.diff = diff; st.lvl = n; st.ended = false; st.msg = []; st.t = 0; st.lockMsgT = 0; st.killWin = 0; st.killWinT = 0; st.lightFlash = 0; st.exitT = 0; st.respT = 0; st.respSaid = false; st.combo = 0; st.comboT = 0; st.comboPop = 0;
        if (st.ranked === undefined) st.ranked = true;
        loadLevel(n);
        /* Level-Akte: der Eintrag zur Sohle kommt gleich am Anfang dazu (wer von vorn durchspielt, sammelt alle) */
        var newLv = !seenLv[n]; seenLv[n] = true;
        applyKit(kit);
        applyMinKit(LEVELS[n].minKit);
        /* ab der 3. Sohle hat man die Helmlampe sowieso */
        if (n > 0) P.lamp = true;
        ctx.setScore(Math.round((st.score || 0) * DIFFS[diff].mult));
        showCodeInput(false);
        st.phase = 'play';
        au.select(); au.music('level', n);
        ctx.fx.banner(LEVELS[n].name.toUpperCase(), '#FDC506');
        msg(LEVELS[n].start || 'Glück auf, Kumpel!', '#FDC506');
        if (newLv) msg('Neu in der Level-Akte: ' + sohleName(n) + ' (Tab)', '#7FD3FF');
        lockMouse();
      }
      function lockMouse() {
        if (touchMode || !cv.requestPointerLock || locked) return;
        /* unadjustedMovement = rohe Mausdaten ohne Beschleunigung (weniger Sprünge in Chrome); sonst normal */
        try {
          var pr = cv.requestPointerLock({ unadjustedMovement: true });
          if (pr && pr.catch) pr.catch(function () { try { var p2 = cv.requestPointerLock(); if (p2 && p2.catch) p2.catch(function () {}); } catch (e2) {} });
        } catch (e) { try { cv.requestPointerLock(); } catch (e3) {} }
      }
      function releaseMouse() {
        held.mouse = false;
        if (document.pointerLockElement === cv) { selfUnlock = true; try { document.exitPointerLock(); } catch (e) {} }
      }
      function onLockChange() {
        locked = document.pointerLockElement === cv;
        mouseF.t = performance.now(); mouseF.avg = 6;
        if (!locked) {
          held.mouse = false;
          /* Esc gibt die Maus frei (der Browser schluckt dabei die Taste) → eigenes Pausenmenü */
          if (!selfUnlock && st.on && !st.paused && st.phase === 'play') openPause();
          selfUnlock = false;
        }
      }
      document.addEventListener('pointerlockchange', onLockChange);
      /* Maus-Filter: Chrome liefert im Pointer-Lock manchmal riesige Fantasie-Sprünge (Sicht dreht sich „von allein“ weg).
         Kurz nach dem Fangen alles ignorieren, danach einzelne Ausreißer weit über dem gleitenden Mittel verwerfen. */
      var mouseF = { t: 0, avg: 6 };
      function mouseOk(mx, my) {
        if (performance.now() - mouseF.t < 60) return false;
        var m = Math.max(Math.abs(mx), Math.abs(my));
        if (m > 180 && m > mouseF.avg * 8) { mouseF.avg = Math.min(60, mouseF.avg * 1.5); return false; }
        mouseF.avg += (m - mouseF.avg) * 0.15;
        return true;
      }

      /* ---------------------------------------------------------------- Schleife */
      function update(dt) {
        st.titleT += dt;
        au.update();
        if (st.phase === 'play' && !st.menuOpen) updatePlay(dt);
        else if (st.phase === 'dead') { P.deadT += dt; updatePlay(dt); if (P.deadT > 3.4) endRound(); }
        else if (st.phase === 'tally') { st.tallyT += dt; st.t += dt; }
        else if (st.phase === 'intro') {
          var before = Math.floor(st.introT * INTRO_RATE);
          st.introT += dt; st.t += dt;
          var now = Math.floor(st.introT * INTRO_RATE);
          if (now > before && now < introTotal() && now % 2 === 0) au.type();
          /* Geräusche, wenn ein Absatz fertig erscheint */
          var acc = 0;
          var SY = curStory();
          for (var i = 0; i < SY.length; i++) {
            acc += SY[i].t.length;
            if (before < acc && now >= acc && SY[i].sfx) { if (SY[i].sfx === 'buzz') au.buzz('wespe', 0, 1); else if (SY[i].sfx === 'croak') au.croak(0, 1, 0); else au.weapon(); }
            acc += INTRO_PAUSE;
          }
        }
      }
      function draw() {
        if (!cssW) return;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (st.phase === 'play' || st.phase === 'dead') { drawPlay(); if (st.menuOpen) drawPauseOverlay(); }
        else if (st.phase === 'tally') drawTally();
        else if (st.phase === 'intro') drawIntro();
        else drawMenu();
      }
      function frame(now) {
        if (!st.on) return;
        var dt = Math.min(0.05, (now - st.last) / 1000);
        st.last = now;
        var turn = needTurn();
        if (!st.paused && !turn) update(dt);
        /* Waffen-Motor still, sobald nicht gespielt wird (Pause, Menü, Tod, Auswertung) */
        if (st.paused || turn || st.phase !== 'play' || st.menuOpen || (P && P.dead)) au.motor(null, 0);
        draw();
        if (turn) drawTurn();
        raf = requestAnimationFrame(frame);
      }
      /* Handy hochkant: Spiel steht still, bis man es quer dreht */
      function needTurn() { return touchMode && ctx.touch() && window.innerHeight > window.innerWidth * 1.05 && st.phase !== 'tally'; }
      function drawTurn() {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.fillStyle = 'rgba(8,6,6,0.92)'; g.fillRect(0, 0, cssW, cssH);
        var cx = cssW / 2, cy = cssH * 0.42, w = Math.min(70, cssW * 0.18), h = w * 1.7, a = Math.sin(st.titleT * 2.2) * 0.5 - 0.5;
        st.titleT += 0.016;
        g.save(); g.translate(cx, cy); g.rotate(a * Math.PI / 2);
        art.rrect(g, -w / 2, -h / 2, w, h, w * 0.16); g.fillStyle = '#1A1A1A'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#FDC506'; g.stroke();
        g.fillStyle = '#3A2410'; g.fillRect(-w / 2 + 6, -h / 2 + 10, w - 12, h - 20);
        g.restore();
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 ' + Math.round(Math.min(26, cssW / 14)) + 'px Poppins, sans-serif'; g.fillStyle = '#FDC506';
        g.fillText('Bitte quer drehen ↻', cx, cy + h * 0.75 + 20, cssW - 30);
        g.font = '600 14px Poppins, sans-serif'; g.fillStyle = 'rgba(242,233,208,0.75)';
        g.fillText('BOOM 2026 spielt sich nur im Querformat.', cx, cy + h * 0.75 + 52, cssW - 30);
      }
      function stopLoop() { st.on = false; cancelAnimationFrame(raf); held = {}; joy = null; look = null; releaseMouse(); au.stop(); }

      /* ---------------------------------------------------------------- Eingabe */
      function local(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      function activate(i, dir) {
        var items = menuItems(), it = items[i];
        if (!it) return;
        st.sel = i;
        if (it.adj && dir) { it.adj(dir); au.menu(); return; }
        if (it.go) { au.select(); it.go(); }
        else if (it.adj) { it.adj(1); au.menu(); }
      }
      var touches = {};
      cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      cv.addEventListener('pointerdown', function (e) {
        if (!st.on || st.paused) return;
        e.preventDefault();
        if (e.pointerType === 'touch') touchMode = true;
        if (needTurn()) return;
        if (e.pointerType === 'touch' || e.pointerType === 'pen') touchMode = true; else if (e.pointerType === 'mouse' && !ctx.touch()) touchMode = false;
        var p = local(e);
        if (st.phase === 'title' || st.menuOpen) {
          var hit = (st.hits || []).filter(function (h) { return p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h; })[0];
          if (hit) { var items = menuItems(), it = items[hit.i]; activate(hit.i, it && it.adj ? (p.x < hit.x + hit.w / 2 ? -1 : 1) : 0); }
          return;
        }
        if (st.phase === 'intro') { introSkipOrGo(); return; }
        if (st.phase === 'tally') { tallyNext(); return; }
        if (st.phase === 'dead') { if (P.deadT > 1.2) endRound(); return; }
        if (touchMode) {
          touchLayout();
          try { cv.setPointerCapture(e.pointerId); } catch (err) {}
          var vh = cssH - hudH;
          if (Math.hypot(p.x - btn.pause.x, p.y - btn.pause.y) < btn.pause.r * 1.5) { touches[e.pointerId] = 'tap'; openPause(); return; }
          if (Math.hypot(p.x - btn.map.x, p.y - btn.map.y) < btn.map.r * 1.4) { touches[e.pointerId] = 'tap'; toggleMap(); return; }
          if (Math.hypot(p.x - btn.fire.x, p.y - btn.fire.y) < btn.fire.r * 1.3) { touches[e.pointerId] = 'fire'; held.touchFire = true; return; }
          if (Math.hypot(p.x - btn.use.x, p.y - btn.use.y) < btn.use.r * 1.35) { touches[e.pointerId] = 'tap'; useAction(); return; }
          if (Math.hypot(p.x - btn.swap.x, p.y - btn.swap.y) < btn.swap.r * 1.35) { touches[e.pointerId] = 'tap'; cycleWeapon(1); return; }
          if (p.y > vh) { touches[e.pointerId] = 'tap'; var hw = st.hudWeapons; if (hw && p.x >= hw.x && p.x <= hw.x + hw.w) cycleWeapon(1); return; }
          var joySide = set.joyLeft ? p.x < cssW * 0.45 : p.x > cssW * 0.55;
          if (joySide && !joy) { var r = clamp(Math.min(cssW, vh) * 0.13, 36, 70); joy = { id: e.pointerId, cx: p.x, cy: p.y, r: r, dx: 0, dy: 0 }; touches[e.pointerId] = 'joy'; return; }
          look = { id: e.pointerId, x: p.x, y: p.y }; touches[e.pointerId] = 'look';
          return;
        }
        if (!locked) { lockMouse(); return; }
        if (e.button === 0) held.mouse = true;
        else if (e.button === 2) useAction();
      });
      cv.addEventListener('pointermove', function (e) {
        if (!st.on) return;
        if ((st.phase === 'title' || st.menuOpen) && e.pointerType === 'mouse') {
          var p0 = local(e), h = (st.hits || []).filter(function (h2) { return p0.x >= h2.x && p0.x <= h2.x + h2.w && p0.y >= h2.y && p0.y <= h2.y + h2.h; })[0];
          if (h && h.i !== st.sel) { st.sel = h.i; au.menu(); }
          cv.style.cursor = h ? 'pointer' : 'default';
          return;
        }
        if (st.paused || st.phase !== 'play') return;
        if (locked && e.pointerType === 'mouse') {
          if (!mouseOk(e.movementX || 0, e.movementY || 0)) return;
          P.a += (e.movementX || 0) * 0.0012 * set.sens;
          P.pitch = clamp(P.pitch - (e.movementY || 0) * 0.18 * set.sens * (set.invert ? -1 : 1) * (Hv / 200), -Hv * 0.42, Hv * 0.42);
          return;
        }
        var kind = touches[e.pointerId], p = local(e);
        if (kind === 'joy' && joy) {
          var dx = (p.x - joy.cx) / joy.r, dy = (p.y - joy.cy) / joy.r, l = Math.hypot(dx, dy);
          if (l > 1) { dx /= l; dy /= l; }
          joy.dx = Math.abs(dx) < 0.12 ? 0 : dx; joy.dy = Math.abs(dy) < 0.12 ? 0 : dy;
        } else if (kind === 'look' && look) {
          P.a += (p.x - look.x) * 0.0065 * set.sens; look.x = p.x;
          P.pitch = clamp(P.pitch - (p.y - look.y) * 0.45 * set.sens * (set.invert ? -1 : 1) * (Hv / (cssH - hudH)), -Hv * 0.42, Hv * 0.42); look.y = p.y;
        }
      });
      function pUp(e) {
        var kind = touches[e.pointerId];
        if (kind === 'fire') held.touchFire = false;
        if (kind === 'joy') joy = null;
        if (kind === 'look') look = null;
        delete touches[e.pointerId];
        if (e.pointerType === 'mouse' && e.button === 0) held.mouse = false;
      }
      cv.addEventListener('pointerup', pUp);
      cv.addEventListener('pointercancel', pUp);
      cv.addEventListener('wheel', function (e) { if (st.on && !st.paused && st.phase === 'play') { e.preventDefault(); cycleWeapon(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
      /* Strg kommt beim Kern nicht an, also selbst lauschen. Losgelassene Tasten ebenso */
      function onKeyDown(e) { if ((e.code === 'ControlLeft' || e.code === 'ControlRight') && st.on && !st.paused && st.phase === 'play') { held[e.code] = true; e.preventDefault(); } }
      function onKeyUp(e) { delete held[e.code]; if (e.key === 'Control') { delete held.ControlLeft; delete held.ControlRight; } }
      document.addEventListener('keydown', onKeyDown);
      document.addEventListener('keyup', onKeyUp);

      function key(e) {
        var c = e.code, k = e.key;
        if (st.menuOpen && (k === 'Escape' || k === 'Backspace' || c === 'Tab')) { if (e.repeat) return true; if ((st.stack || []).length) back(); else resume(); return true; }
        if (st.phase === 'title' || st.menuOpen) {
          var n = menuItems().length;
          if (c === 'ArrowUp' || c === 'KeyW') { st.sel = (st.sel - 1 + n) % n; au.menu(); return true; }
          if (c === 'ArrowDown' || c === 'KeyS') { st.sel = (st.sel + 1) % n; au.menu(); return true; }
          /* Im Look-Menü ändern ◀ ▶ immer die Hautfarbe, die Auswahl bleibt auf „Einfahren!“ */
          if (st.menu === 'look' && (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowRight' || c === 'KeyD')) { var s0 = st.sel; activate(0, c === 'ArrowLeft' || c === 'KeyA' ? -1 : 1); st.sel = s0; return true; }
          if (c === 'ArrowLeft' || c === 'KeyA') { activate(st.sel, -1); return true; }
          if (c === 'ArrowRight' || c === 'KeyD') { activate(st.sel, 1); return true; }
          if (k === 'Enter' || c === 'Space') { if (!e.repeat) activate(st.sel, 0); return true; }
          if (k === 'Backspace' || c === 'Tab') { if (!e.repeat && (st.stack || []).length) back(); return true; }
          return false;
        }
        if (st.phase === 'intro') { if ((k === 'Enter' || c === 'Space' || k === 'Escape') && !e.repeat) introSkipOrGo(); return true; }
        if (st.phase === 'tally') { if ((k === 'Enter' || c === 'Space') && !e.repeat) tallyNext(); return true; }
        if (st.phase === 'dead') { if ((k === 'Enter' || c === 'Space') && P.deadT > 1.2) endRound(); return true; }
        if (st.phase !== 'play') return false;
        /* Tab = Pause (Esc beendet im Vollbild den Vollbildmodus), M = Karte; Esc und P gehen auch */
        if (c === 'Tab' || k === 'Escape' || c === 'KeyP') { if (!e.repeat) { st.mapOpen = false; openPause(); } return true; }
        if (c === 'KeyM') { if (!e.repeat) toggleMap(); return true; }
        if (/^(KeyW|KeyA|KeyS|KeyD|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|ShiftLeft|ShiftRight)$/.test(c)) { held[c] = true; return true; }
        if (c === 'Digit1' || c === 'Numpad1') { if (!e.repeat) selectSlot1(); return true; }
        if (c === 'Digit2' || c === 'Numpad2') { selectWeapon(1); return true; }
        if (c === 'Digit3' || c === 'Numpad3') { selectWeapon(2); return true; }
        if (c === 'Digit4' || c === 'Numpad4') { selectWeapon(3); return true; }
        if (c === 'Digit5' || c === 'Numpad5') { selectWeapon(5); return true; }
        if (c === 'KeyQ') { cycleWeapon(1); return true; }
        if ((c === 'KeyE' || c === 'Space') && !e.repeat) { useAction(); return true; }
        if (c === 'KeyF') { held.KeyF = true; return true; }
        /* Maus-Tempo direkt im Spiel: + schneller, − langsamer */
        if (c === 'Equal' || c === 'NumpadAdd' || c === 'BracketRight' || k === '+') { set.sens = clamp(Math.round((set.sens + 0.1) * 10) / 10, 0.2, 3); msg('Maus-Tempo: ' + set.sens.toFixed(1).replace('.', ',')); return true; }
        if (c === 'Minus' || c === 'NumpadSubtract' || c === 'Slash' || k === '-') { set.sens = clamp(Math.round((set.sens - 0.1) * 10) / 10, 0.2, 3); msg('Maus-Tempo: ' + set.sens.toFixed(1).replace('.', ',')); return true; }
        return false;
      }

      layout();
      draw();

      return {
        start: function (arg) {
          cancelAnimationFrame(raf);
          st = fresh(); st.on = true; st.last = performance.now();
          held = {}; touches = {}; joy = null; look = null; touchMode = ctx.touch();
          layout(); ensureArt();
          ctx.setScore(0);
          ctx.stage.focus({ preventScroll: true });
          /* „Sohle neu starten“ aus dem Endbildschirm: gleiche Schwierigkeit, ohne Intro */
          if (arg === 'restart' && lastStart) {
            /* 4. Sohle neu = wie ein neues Spiel (Rangliste); spätere Sohle = Übung ohne Rangliste */
            st.diff = lastStart.diff; st.score = 0; st.ranked = lastStart.lvl === 0; st.runTime = st.runKills = st.runKillsT = st.runSec = st.runSecT = 0;
            /* Neustart nach dem Tod = Stand vom Anfang der Sohle (Wunsch des Nutzers: gefundene Waffen NICHT behalten) */
            beginLevel(lastStart.diff, lastStart.lvl, lastStart.kit);
          } else au.music('title');
          raf = requestAnimationFrame(frame);
        },
        setPaused: function (on) {
          st.paused = on; held = {}; touches = {}; joy = null; look = null;
          if (on) releaseMouse();
          else { st.last = performance.now(); ctx.stage.focus({ preventScroll: true }); if (st.phase === 'play' && !st.menuOpen) lockMouse(); }
        },
        abort: function () { stopLoop(); showCodeInput(false); st = fresh(); L = null; draw(); },
        unmount: function () {
          stopLoop(); showCodeInput(false);
          document.removeEventListener('pointerlockchange', onLockChange);
          document.removeEventListener('keydown', onKeyDown);
          document.removeEventListener('keyup', onKeyUp);
          if (codeInput.parentNode) codeInput.parentNode.removeChild(codeInput);
        },
        resize: function () { layout(); if (st.phase === 'title' && st.menu === 'code') showCodeInput(true); draw(); },
        key: key,
        _debug: function () {
          return {
            st: st, P: function () { return P; }, L: function () { return L; }, startGame: function (diff, n, kit) { st.score = 0; st.ranked = true; beginLevel(diff, n || 0, kit || null); }, intro: startGame, showIntro: showIntro, tallyNext: tallyNext, kitOf: function () { return kitOf(P); }, fire: fire, useAction: useAction, finishLevel: finishLevel, set: set, unlocked: unlocked,
            tp: function (x, y, a) { P.x = x; P.y = y; if (a !== undefined) P.a = a; }, hold: held,
            give: function () { P.has = [true, true, true, true, true, true]; P.ammo.sta = 200; P.ammo.pol = 50; P.ammo.wab = 20; P.keys.red = true; P.keys.yellow = true; P.keys.blue = true; P.lamp = true; },
            god: function () { P.hp = 999999; }, drawFace: drawFace, au: au,
            aim: function (f, frac) { var d = Math.hypot(f.x - P.x, f.y - P.y); P.a = Math.atan2(f.y - P.y, f.x - P.x); P.pitch = ((f.z + f.d.h * frac) - 0.5) / d * proj; }
          };
        }
      };
    }
  });
