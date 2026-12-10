
  /* ------------------------------------------------------------------ Sound und Musik (alles im Browser erzeugt, eigene Riffs) */
  function makeAudio(ctx, set) {
    var A = { ac: null, intensity: 0, target: 0, mode: 'off', next: 0, step: 0, bar: 0 };
    function get() {
      var ac = ctx.audio();
      if (!ac) return null;
      if (A.ac !== ac) init(ac);
      return A;
    }
    function init(ac) {
      A.ac = ac;
      A.master = ac.createGain(); A.master.gain.value = 0.9; A.master.connect(ac.destination);
      A.sfx = ac.createGain(); A.sfx.connect(A.master);
      A.mus = ac.createGain(); A.mus.connect(A.master);
      A.amb = ac.createGain(); A.amb.gain.value = 0; A.amb.connect(A.mus);
      A.metal = ac.createGain(); A.metal.gain.value = 0; A.metal.connect(A.mus);
      /* Echo für die ruhige Gitarre */
      A.echo = ac.createDelay(1); A.echo.delayTime.value = 0.3;
      var fb = ac.createGain(); fb.gain.value = 0.38; var ef = ac.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 1800;
      A.echo.connect(ef); ef.connect(fb); fb.connect(A.echo); ef.connect(A.amb);
      /* Rauschen */
      var len = ac.sampleRate * 1.5, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      A.noise = buf;
      /* Verzerrer für die Gitarre */
      var n = 1024, curve = new Float32Array(n);
      for (var k = 0; k < n; k++) { var x = k * 2 / n - 1; curve[k] = Math.tanh(x * 6) * 0.9; }
      A.curve = curve;
      A.next = ac.currentTime + 0.1; A.step = 0; A.bar = 0;
      vols();
    }
    function vols() { if (!A.ac) return; A.sfx.gain.value = set.sfx; A.mus.gain.value = set.music * 0.8; }
    function out(pan) {
      if (pan && A.ac.createStereoPanner) { var p = A.ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(A.sfx); return p; }
      return A.sfx;
    }
    function env(gn, t, vol, att, dur) {
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + att);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    function tone(type, f1, f2, dur, vol, delay, pan, dest) {
      var a = get(); if (!a) return;
      var ac = a.ac, t = ac.currentTime + (delay || 0), o = ac.createOscillator(), gn = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      env(gn, t, vol, 0.005, dur); o.connect(gn); gn.connect(dest || out(pan)); o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, ftype, f1, f2, vol, delay, pan, q, dest) {
      var a = get(); if (!a) return;
      var ac = a.ac, t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
      s.buffer = a.noise; s.loop = true;
      f.type = ftype; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur); f.Q.value = q || 0.8;
      env(gn, t, vol, 0.004, dur); s.connect(f); f.connect(gn); gn.connect(dest || out(pan));
      s.start(t, Math.random()); s.stop(t + dur + 0.05);
    }
    /* Verzerrte Gitarre: Powerchord aus Grundton, Quinte, Oktave */
    function guitar(t, f, dur, vol, mute, dest) {
      var ac = A.ac, sh = ac.createWaveShaper(), lp = ac.createBiquadFilter(), gn = ac.createGain();
      sh.curve = A.curve; lp.type = 'lowpass'; lp.frequency.value = mute ? 1100 : 2600;
      [1, 1.4983, 2].forEach(function (m, i) {
        [-6, 6].forEach(function (det) {
          var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * m; o.detune.value = det;
          var og = ac.createGain(); og.gain.value = i === 2 ? 0.18 : 0.28; o.connect(og); og.connect(sh);
          o.start(t); o.stop(t + dur + 0.05);
        });
      });
      gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      sh.connect(lp); lp.connect(gn); gn.connect(dest);
    }
    function kick(t, vol, dest) { var ac = A.ac, o = ac.createOscillator(), gn = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); env(gn, t, vol, 0.002, 0.16); o.connect(gn); gn.connect(dest); o.start(t); o.stop(t + 0.2); }
    function snare(t, vol, dest) { noiseAt(t, 'bandpass', 1800, 900, vol, 0.14, dest, 0.7); var ac = A.ac, o = ac.createOscillator(), gn = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08); env(gn, t, vol * 0.6, 0.002, 0.09); o.connect(gn); gn.connect(dest); o.start(t); o.stop(t + 0.12); }
    function hatAmb(t) { noiseAt(t, 'highpass', 6000, 5000, 0.03, 0.08, A.amb, 0.5); }
    function hat(t, vol, dest) { noiseAt(t, 'highpass', 8000, 7000, vol, 0.04, dest, 0.5); }
    function noiseAt(t, ftype, f1, f2, vol, dur, dest, q) {
      var ac = A.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
      s.buffer = A.noise; f.type = ftype; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur); f.Q.value = q || 0.8;
      env(gn, t, vol, 0.002, dur); s.connect(f); f.connect(gn); gn.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    }
    /* Ruhige Ebene: cleane Zupfgitarre mit Echo und warme Fläche */
    function pluck(t, f, vol) {
      var ac = A.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), gn = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.5);
      var g2 = ac.createGain(); g2.gain.value = 0.3; o2.connect(g2); g2.connect(lp);
      o.connect(lp); lp.connect(gn); env(gn, t, vol, 0.004, 0.9);
      gn.connect(A.amb); gn.connect(A.echo);
      o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1);
    }
    function pad(t, freqs, dur, vol) {
      var ac = A.ac, lp = ac.createBiquadFilter(), gn = ac.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 650;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      freqs.forEach(function (f) { [-8, 8].forEach(function (d) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); }); });
      lp.connect(gn); gn.connect(A.amb);
    }
    /* Comic-Stimme: Sägezahn mit Vibrato durch drei Formant-Filter (Vokale), Tonhöhe gleitet.
       parts: [{ d: Dauer, f0: [Start, Ende], v: [[F1, F2, F3] Start, ... Ende] }] – eigene Synthese, keine Aufnahme */
    var VOWEL = { u: [300, 870, 2240], o: [470, 840, 2400], uh: [640, 1190, 2390], a: [750, 1220, 2600], oo: [350, 700, 2300] };
    function voice(parts, vol, delay) {
      var a = get(); if (!a) return;
      var ac = a.ac, t = ac.currentTime + (delay || 0), dest = out(0);
      parts.forEach(function (pt) {
        var src = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), mix = ac.createGain();
        src.type = 'sawtooth'; src.frequency.setValueAtTime(pt.f0[0], t); src.frequency.exponentialRampToValueAtTime(pt.f0[1], t + pt.d);
        lfo.frequency.value = 6; lg.gain.value = pt.f0[0] * 0.025; lfo.connect(lg); lg.connect(src.frequency);
        mix.gain.setValueAtTime(0.0001, t); mix.gain.exponentialRampToValueAtTime(vol, t + 0.03); mix.gain.setValueAtTime(vol, t + pt.d * 0.7); mix.gain.exponentialRampToValueAtTime(0.0001, t + pt.d);
        [0, 1, 2].forEach(function (k) {
          var bp = ac.createBiquadFilter(), fg = ac.createGain();
          bp.type = 'bandpass'; bp.Q.value = k === 0 ? 7 : 10;
          bp.frequency.setValueAtTime(pt.v[0][k], t); bp.frequency.linearRampToValueAtTime(pt.v[1][k], t + pt.d);
          fg.gain.value = [1.6, 1, 0.45][k];
          src.connect(bp); bp.connect(fg); fg.connect(mix);
        });
        /* etwas Atem dazu */
        var ns = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain();
        ns.buffer = a.noise; nf.type = 'bandpass'; nf.frequency.value = pt.v[0][1]; nf.Q.value = 1.5;
        ng.gain.setValueAtTime(vol * 0.25, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + pt.d);
        ns.connect(nf); nf.connect(ng); ng.connect(dest);
        mix.connect(dest);
        src.start(t); lfo.start(t); ns.start(t, Math.random()); src.stop(t + pt.d + 0.05); lfo.stop(t + pt.d + 0.05); ns.stop(t + pt.d + 0.05);
        t += pt.d + (pt.gap || 0);
      });
    }
    function bass(t, f, dur, vol, dest) { var ac = A.ac, o = ac.createOscillator(), lp = ac.createBiquadFilter(), gn = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f / 2; lp.type = 'lowpass'; lp.frequency.value = 380; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(lp); lp.connect(gn); gn.connect(dest); o.start(t); o.stop(t + dur + 0.05); }

    /* Eigene Riffs (Tiefe E-Stimmung). e = gedämpftes E, Großbuchstaben = Powerchords */
    var NOTE = { e: 82.41, E: 82.41, F: 87.31, f: 92.5, G: 98, g: 103.83, A: 110, B: 116.54, C: 130.81, D: 73.42 };
    var RIFF = [
      'eeE-eeG-eeE-A-G-', 'eeE-eeG-eeB-A-F-',
      'eeE-eeG-eeE-A-G-', 'EEEEGGGGAAAABBBB',
      'e-e-E-e-e-G-e-f-', 'e-e-E-e-e-C-B-A-',
      'eeeeE---eeeeG---', 'eeF-eeE-eeD-E---'
    ];
    var KICK = ['x...x...x.x.x...', 'xxxxxxxxxxxxxxxx'], SNARE = '....x.......x...', HAT = 'x.x.x.x.x.x.x.x.';
    /* Ruhige Akkorde (Grundton, Terz, Quinte) – 8 Takte, eigene Folge */
    var CALM = [[164.81, 196, 246.94], [164.81, 196, 246.94], [130.81, 164.81, 196], [146.83, 185, 220], [164.81, 196, 246.94], [164.81, 196, 246.94], [123.47, 146.83, 185], [130.81, 164.81, 196]];
    var ARP = [0, 1, 2, 3, 2, 1, 2, 1];
    var TITLE = ['E-------E---F---', 'E-------D---C---', 'E-------E---F---', 'G-------F---E---'];

    /* Musik je Sohle: Riff (Metal-Ebene), ruhige Akkorde, Tempo, Schlagzeug und Hintergrund. Index = Sohle (LEVELS) */
    var SONGS = [
      /* 4. Sohle: Einfahrt (wie bisher) */
      { step: 0.1, riff: RIFF, notes: NOTE, mute: 'e', kick: KICK, snare: SNARE, hat: HAT, hatVol: 0.08, calm: CALM, arp: ARP, arpEvery: 2, pluckVol: [0.16, 0.11], amb: 'drops' },
      /* 3. Sohle: Streb – Drop-D, stampfend wie eine Maschine, ruhig in d-Moll mit tiefem Puls, Förderband-Rattern */
      {
        step: 0.088,
        riff: [
          'd-ddD-d-ddF-d-E-', 'd-ddD-d-ddF-G-F-',
          'd-ddD-d-ddF-d-E-', 'd-ddD-d-ddA-G-F-',
          'ddd-ddd-ddd-F-E-', 'ddd-ddd-ddd-G-A-',
          'D-------F---E---', 'D---C---E---F---'
        ],
        notes: { d: 73.42, D: 73.42, C: 65.41, E: 82.41, F: 87.31, G: 98, A: 110 }, mute: 'd',
        kick: ['x..xx...x..xx...', 'x.xxx.xxx.xxx.xx'], snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', hatVol: 0.05,
        clank: '..........x.....',
        calm: [[146.83, 174.61, 220], [146.83, 174.61, 220], [116.54, 146.83, 174.61], [116.54, 146.83, 174.61], [130.81, 164.81, 196], [130.81, 164.81, 196], [110, 138.59, 164.81], [110, 138.59, 164.81]],
        arp: [0, 2, 1, 3, 0, 2, 1, 2], arpEvery: 4, pluckVol: [0.12, 0.08], pulse: true, amb: 'machine'
      },
      /* 2. Sohle: abgesoffen – langsam und schwer (Doom), tiefes C, ruhig in c-Moll mit viel Hall, Tropfen und fernes Pumpen-Wummern */
      {
        step: 0.12,
        riff: [
          'C-----c-c-C---G-', 'C-----c-c-F---E-',
          'C-----c-c-C---G-', 'c-c-c-c-F-E-D-B-',
          'C-------G-------', 'F-------E---D---',
          'ccC-ccC-ccE-D-C-', 'ccC-ccC-ccG-F-E-'
        ],
        notes: { c: 65.41, C: 65.41, D: 69.3, E: 77.78, F: 87.31, G: 98, B: 61.74 }, mute: 'c',
        kick: ['x.......x.x.....', 'x.x.x.x.x.x.x.xx'], snare: '........x.......', hat: 'x...x...x...x...', hatVol: 0.06,
        calm: [[130.81, 155.56, 196], [130.81, 155.56, 196], [103.83, 130.81, 155.56], [103.83, 130.81, 155.56], [116.54, 146.83, 174.61], [116.54, 146.83, 174.61], [98, 123.47, 146.83], [98, 123.47, 146.83]],
        arp: [0, 1, 2, 3, 2, 1, 0, 2], arpEvery: 4, pluckVol: [0.15, 0.1], amb: 'water'
      }
    ];
    /* Boss-Musik (Riesenkröte): kurz, schnell, Doppelbass durchgehend, nur Metal */
    SONGS.boss = {
      step: 0.075,
      riff: ['eeeeE-eeG-eeF-E-', 'eeeeE-eeG-eeB-A-', 'eeeeE-eeG-eeF-E-', 'G-G-F-F-E-E-D-D-'],
      notes: NOTE, mute: 'e', kick: ['xxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxx'], snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', hatVol: 0.1,
      clank: 'x...............', boss: true
    };

    function schedule() {
      if (!A.ac || A.mode === 'off') return;
      var ac = A.ac, ahead = ac.currentTime + 0.25;
      /* Lautstärke zwischen ruhig und Metal überblenden */
      A.intensity += (A.target - A.intensity) * 0.04;
      if (A.song === 'boss' && A.mode === 'level') { A.target = 1; A.intensity = 1; }
      if (A.mode === 'level') { A.metal.gain.value = A.intensity; A.amb.gain.value = A.song === 'boss' ? 0 : 0.85 - A.intensity * 0.55; }
      else { A.metal.gain.value = 1; A.amb.gain.value = 0; }
      if (A.next < ac.currentTime - 0.3) A.next = ac.currentTime + 0.05;
      while (A.next < ahead) {
        var t = A.next, s = A.step % 16;
        if (A.mode === 'title') {
          var tn = TITLE[A.bar % 4][s];
          if (tn !== '-') { guitar(t, NOTE[tn], 1.3, 0.22, false, A.metal); bass(t, NOTE[tn], 1.3, 0.3, A.metal); }
          if (s === 0 || s === 8) kick(t, 0.5, A.metal);
          if (s === 12) snare(t, 0.25, A.metal);
          A.next += 0.13;
        } else if (A.mode === 'level' || A.mode === 'win') {
          var SG = A.mode === 'win' ? SONGS[0] : (SONGS[A.song] || SONGS[0]);
          var row = A.mode === 'win' ? 'EEGGAABB' + 'E-------' : SG.riff[A.bar % SG.riff.length], n = row[s];
          if (n && n !== '-') { var m = SG.mute.indexOf(n) >= 0; guitar(t, SG.notes[n], m ? 0.11 : 0.22, m ? 0.2 : 0.26, m, A.metal); bass(t, SG.notes[n], m ? 0.1 : 0.2, 0.32, A.metal); }
          var kp = SG.kick[A.intensity > 0.8 && A.bar % 4 === 3 ? 1 : 0];
          if (kp[s] === 'x') kick(t, 0.55, A.metal);
          if (SG.snare[s] === 'x') snare(t, 0.3, A.metal);
          if (SG.hat[s] === 'x') hat(t, SG.hatVol * (s % 4 === 0 ? 1.4 : 1), A.metal);
          /* Amboss-Schlag (Streb): metallisches Klonk im Metal */
          if (SG.clank && SG.clank[s] === 'x') { noiseAt(t, 'bandpass', 2600, 2200, 0.22, 0.18, A.metal, 9); var oc = ac.createOscillator(), gc = ac.createGain(); oc.type = 'square'; oc.frequency.value = 1240; env(gc, t, 0.05, 0.001, 0.16); oc.connect(gc); gc.connect(A.metal); oc.start(t); oc.stop(t + 0.2); }
          /* Ruhige Ebene (läuft immer): Zupfgitarre, Fläche, Brummen + Hintergrund der Sohle */
          if (A.mode === 'level' && !SG.boss) {
            var ch = SG.calm[A.bar % SG.calm.length], ae = SG.arpEvery;
            if (s % ae === 0) { var ti = SG.arp[(s / ae) % SG.arp.length], fq = ti === 3 ? ch[0] * 2 : ch[ti]; pluck(t, fq, s === 0 ? SG.pluckVol[0] : SG.pluckVol[1]); }
            if (s === 0) {
              pad(t, [ch[0] / 2, ch[1] / 2, ch[2] / 2], 16 * SG.step + 0.1, 0.05);
              var o = ac.createOscillator(), gn = ac.createGain(); o.type = 'sine'; o.frequency.value = ch[0] / 4; env(gn, t, 0.16, 0.3, 16 * SG.step + 0.1); o.connect(gn); gn.connect(A.amb); o.start(t); o.stop(t + 16 * SG.step + 0.2);
            }
            /* Maschinen-Puls: tiefes Doppel-Wummern wie ein Herzschlag der Anlage */
            if (SG.pulse && (s === 0 || s === 3)) { var op = ac.createOscillator(), gp = ac.createGain(); op.type = 'sine'; op.frequency.setValueAtTime(ch[0] / 2, t); op.frequency.exponentialRampToValueAtTime(ch[0] / 4, t + 0.25); env(gp, t, s ? 0.12 : 0.18, 0.004, 0.3); op.connect(gp); gp.connect(A.amb); op.start(t); op.stop(t + 0.35); }
            if (SG.amb === 'drops') {
              if (s === 8 && A.bar % 2) hatAmb(t);
              if (Math.random() < 0.06) { var o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = 'sine'; o2.frequency.setValueAtTime(1500 + Math.random() * 900, t); o2.frequency.exponentialRampToValueAtTime(500, t + 0.09); env(g2, t, 0.05, 0.003, 0.1); o2.connect(g2); g2.connect(A.amb); o2.start(t); o2.stop(t + 0.12); }
              if (s === 6 && A.bar % 3 === 1) noiseAt(t, 'lowpass', 500, 200, 0.06, 0.12, A.amb, 1);
            } else if (SG.amb === 'machine') {
              /* Förderband: leises gleichmäßiges Rattern, Rollen klacken auf jedem zweiten Schritt */
              if (s % 2 === 0) noiseAt(t, 'bandpass', 1400, 1100, s % 4 === 0 ? 0.035 : 0.022, 0.04, A.amb, 4);
              /* Hydraulik zischt ab und zu (Schildausbau rückt) */
              if (s === 4 && A.bar % 4 === 2) noiseAt(t, 'highpass', 3500, 1800, 0.05, 0.9, A.amb, 0.6);
              /* fernes Kettenklirren */
              if (s === 12 && A.bar % 3 === 0) for (var kc = 0; kc < 3; kc++) noiseAt(t + kc * 0.05, 'bandpass', 4200 - kc * 300, 3800, 0.025, 0.05, A.amb, 12);
            } else if (SG.amb === 'water') {
              /* Tropfen ins Wasser (mit Echo), leises Plätschern, fernes Pumpen-Wummern */
              if (Math.random() < 0.08) { var o3 = ac.createOscillator(), g3 = ac.createGain(), f3 = 900 + Math.random() * 1300; o3.type = 'sine'; o3.frequency.setValueAtTime(f3 * 0.6, t); o3.frequency.exponentialRampToValueAtTime(f3, t + 0.05); env(g3, t, 0.06, 0.002, 0.08); o3.connect(g3); g3.connect(A.amb); g3.connect(A.echo); o3.start(t); o3.stop(t + 0.1); }
              if (s === 10 && A.bar % 2 === 0) noiseAt(t, 'bandpass', 700, 400, 0.04, 0.5, A.amb, 2);
              if ((s === 0 || s === 2) && A.bar % 2 === 1) { var op2 = ac.createOscillator(), gp2 = ac.createGain(); op2.type = 'sine'; op2.frequency.setValueAtTime(55, t); op2.frequency.exponentialRampToValueAtTime(38, t + 0.3); env(gp2, t, 0.13, 0.01, 0.35); op2.connect(gp2); gp2.connect(A.amb); op2.start(t); op2.stop(t + 0.4); }
            }
          }
          A.next += SG.step;
          if (A.mode === 'win' && A.step >= 15) { A.mode = 'off'; }
        } else break;
        A.step++;
        if (A.step % 16 === 0) A.bar++;
      }
    }

    /* Dauer-Geräusch der eigenen Waffe: Brummer (Ton steigt beim Hochdrehen) oder Abbauhammer (Rattern) */
    var MOT = { kind: null };
    function motorNodes() {
      var ac = A.ac;
      if (MOT.ac === ac) return;
      MOT.ac = ac;
      /* Brummer: zwei Sägezähne durch Tiefpass */
      MOT.bo1 = ac.createOscillator(); MOT.bo1.type = 'sawtooth'; MOT.bo2 = ac.createOscillator(); MOT.bo2.type = 'square';
      MOT.bf = ac.createBiquadFilter(); MOT.bf.type = 'lowpass'; MOT.bf.Q.value = 3; MOT.bg = ac.createGain(); MOT.bg.gain.value = 0;
      MOT.bo1.connect(MOT.bf); MOT.bo2.connect(MOT.bf); MOT.bf.connect(MOT.bg); MOT.bg.connect(A.sfx);
      MOT.bo1.start(); MOT.bo2.start();
      /* Hammer: Rauschen, im Takt an- und ausgeschaltet (Rechteck als Taktgeber) */
      MOT.hs = ac.createBufferSource(); MOT.hs.buffer = A.noise; MOT.hs.loop = true;
      MOT.hf = ac.createBiquadFilter(); MOT.hf.type = 'bandpass'; MOT.hf.frequency.value = 700; MOT.hf.Q.value = 0.9;
      MOT.ham = ac.createGain(); MOT.ham.gain.value = 0;
      MOT.lfo = ac.createOscillator(); MOT.lfo.type = 'square'; MOT.lfo.frequency.value = 10;
      MOT.lfoG = ac.createGain(); MOT.lfoG.gain.value = 0;
      MOT.hg = ac.createGain(); MOT.hg.gain.value = 0;
      MOT.lfo.connect(MOT.lfoG); MOT.lfoG.connect(MOT.ham.gain);
      MOT.hs.connect(MOT.hf); MOT.hf.connect(MOT.ham); MOT.ham.connect(MOT.hg); MOT.hg.connect(A.sfx);
      MOT.thump = ac.createOscillator(); MOT.thump.type = 'square'; MOT.thump.frequency.value = 55; MOT.tg = ac.createGain(); MOT.tg.gain.value = 0; MOT.thump.connect(MOT.tg); MOT.tg.connect(MOT.ham);
      MOT.hs.start(); MOT.lfo.start(); MOT.thump.start();
    }
    function motor(kind, level) {
      var a = get(); if (!a) return;
      if (!kind && !MOT.kind) return;
      motorNodes();
      var t = A.ac.currentTime, lv = clamp(level || 0, 0, 1);
      var br = kind === 'brummer' ? lv : 0, hm = kind === 'hammer' ? lv : 0;
      MOT.bo1.frequency.setTargetAtTime(55 + br * 170, t, 0.05); MOT.bo2.frequency.setTargetAtTime(110 + br * 340, t, 0.05);
      MOT.bf.frequency.setTargetAtTime(300 + br * 2200, t, 0.05);
      MOT.bg.gain.setTargetAtTime(br > 0.02 ? 0.03 + br * 0.09 : 0, t, 0.06);
      MOT.lfo.frequency.setTargetAtTime(hm > 0.5 ? 24 : 9, t, 0.05);
      MOT.lfoG.gain.setTargetAtTime(hm > 0 ? 0.5 : 0, t, 0.05); MOT.ham.gain.setTargetAtTime(hm > 0 ? 0.5 : 0, t, 0.05);
      MOT.tg.gain.setTargetAtTime(hm > 0.5 ? 0.25 : 0.1, t, 0.05);
      MOT.hg.gain.setTargetAtTime(hm > 0.5 ? 0.42 : hm > 0 ? 0.12 : 0, t, 0.05);
      MOT.kind = kind;
    }

    return {
      settings: vols,
      motor: motor,
      brummerShot: function () { noise(0.05, 'highpass', 2600, 900, 0.19); tone('square', 170, 60, 0.05, 0.085); },
      hammerHit: function () { noise(0.07, 'bandpass', 1600, 500, 0.32, 0, 0, 2); tone('square', 140, 70, 0.05, 0.14); },
      /* Aufseher dreht die Minigun hoch: Heulen, das immer höher wird (Warnung!) */
      foeSpin: function (pan, vol, dur) { tone('sawtooth', 70, 420, dur, 0.16 * vol, 0, pan); tone('square', 140, 840, dur, 0.06 * vol, 0, pan); },
      update: function () { if (get()) schedule(); },
      music: function (mode, song) {
        var a = get();
        if (mode === 'boss') { mode = 'level'; song = 'boss'; }
        A.mode = mode; A.step = 0; A.bar = 0; if (mode === 'level') A.song = song || 0;
        A.intensity = mode === 'level' && song !== 'boss' ? 0 : 1; A.target = A.intensity; if (a) A.next = a.ac.currentTime + 0.08;
      },
      setIntensity: function (v) { if (A.song !== 'boss') A.target = v; },
      /* 2. Sohle: Wasser, Strom, Pumpen, Kröte */
      pump: function () { tone('square', 120, 90, 0.15, 0.25); noise(0.2, 'lowpass', 900, 200, 0.3); for (var i = 0; i < 6; i++) tone('sine', 60, 42, 0.22, 0.3, 0.3 + i * 0.32); noise(1.6, 'lowpass', 400, 200, 0.18, 0.3); },
      powerDown: function () { tone('sawtooth', 220, 40, 0.9, 0.16); noise(0.08, 'highpass', 4000, 3000, 0.25); tone('square', 110, 110, 0.06, 0.15, 0.05); },
      gurgle: function () { for (var i = 0; i < 5; i++) tone('sine', 140 + Math.random() * 120, 60, 0.12, 0.12, i * 0.09 + Math.random() * 0.04); noise(0.6, 'lowpass', 500, 150, 0.12); },
      splash: function (pan, vol) { noise(0.22, 'bandpass', 1200, 500, 0.22 * (vol || 1), 0, pan || 0, 1.2); tone('sine', 500, 220, 0.08, 0.06 * (vol || 1), 0.02, pan || 0); },
      zap: function () { tone('sawtooth', 1600, 400, 0.12, 0.1); noise(0.12, 'highpass', 3000, 2000, 0.25); tone('square', 60, 60, 0.12, 0.08); },
      crackle: function (pan, vol) { for (var i = 0; i < 3; i++) noise(0.025, 'highpass', 5000, 3500, 0.12 * vol, i * 0.04 + Math.random() * 0.03, pan); },
      thud: function (pan, vol) { tone('sine', 110, 40, 0.18, 0.4 * vol, 0, pan); noise(0.12, 'lowpass', 400, 120, 0.3 * vol, 0, pan); },
      tongue: function (pan, vol) { tone('sine', 300, 900, 0.14, 0.16 * vol, 0, pan); noise(0.1, 'bandpass', 2000, 900, 0.1 * vol, 0, pan, 3); },
      slurp: function (pan, vol) { tone('sine', 900, 250, 0.22, 0.16 * vol, 0, pan); noise(0.18, 'bandpass', 1400, 500, 0.1 * vol, 0.05, pan, 2); },
      croak: function (pan, vol, ph) { var f = 95 + (ph || 0) * 25; for (var i = 0; i < 2; i++) { tone('sawtooth', f, f * 0.8, 0.22, 0.2 * vol, i * 0.26, pan); tone('square', f * 1.5, f * 1.2, 0.22, 0.07 * vol, i * 0.26, pan); } },
      hopUp: function (pan, vol) { tone('sine', 90, 220, 0.2, 0.25 * vol, 0, pan); noise(0.1, 'lowpass', 600, 200, 0.2 * vol, 0, pan); },
      gate: function () { noise(0.5, 'bandpass', 900, 300, 0.4, 0, 0, 3); tone('square', 70, 50, 0.5, 0.2); tone('sine', 55, 35, 0.6, 0.5, 0.35); noise(0.3, 'lowpass', 600, 100, 0.5, 0.35); },
      rocket: function () { noise(0.6, 'bandpass', 500, 2400, 0.45, 0, 0, 1.2); tone('sine', 140, 60, 0.3, 0.4); },
      stop: function () { A.mode = 'off'; if (MOT.ac) { [MOT.bo1, MOT.bo2, MOT.hs, MOT.lfo, MOT.thump].forEach(function (n) { try { n.stop(); } catch (e) {} }); } MOT.kind = null; MOT.ac = null; if (A.ac) { try { A.master.gain.setTargetAtTime(0, A.ac.currentTime, 0.05); } catch (e) {} A.ac = null; } },
      /* Effekte */
      fist: function () { tone('sine', 140, 50, 0.12, 0.25); noise(0.06, 'lowpass', 500, 200, 0.25); },
      punchHit: function () { tone('square', 90, 40, 0.1, 0.25); noise(0.08, 'lowpass', 900, 200, 0.35); },
      pistol: function () { noise(0.09, 'highpass', 2200, 700, 0.45); tone('square', 260, 60, 0.09, 0.22); },
      shotgun: function () { noise(0.4, 'lowpass', 4000, 300, 0.75); tone('sine', 110, 35, 0.3, 0.5); noise(0.03, 'highpass', 3000, 2500, 0.25, 0.48); noise(0.03, 'highpass', 2500, 2000, 0.25, 0.62); },
      empty: function () { tone('square', 1800, 1700, 0.025, 0.12); },
      pickup: function () { tone('triangle', 660, 990, 0.07, 0.18); tone('triangle', 990, 1320, 0.08, 0.16, 0.07); },
      armor: function () { tone('square', 330, 660, 0.12, 0.12); tone('square', 495, 990, 0.12, 0.1, 0.06); },
      weapon: function () { var a = get(); if (!a) return; var t = a.ac.currentTime; guitar(t, 82.41, 0.9, 0.35, false, out(0)); kick(t, 0.6, out(0)); },
      keyGet: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone('triangle', f, f, 0.12, 0.14, i * 0.06); }); },
      door: function (pan, vol) { noise(0.7, 'lowpass', 380, 120, 0.4 * (vol || 1), 0, pan); tone('sawtooth', 55, 48, 0.6, 0.08 * (vol || 1), 0, pan); },
      locked: function () { tone('square', 200, 180, 0.12, 0.15); tone('square', 150, 140, 0.15, 0.15, 0.13); },
      /* Ringglocke wie beim Boxen: ding-ding-ding */
      gong: function () {
        var a = get(); if (!a) return; var ac = a.ac, d = out(0);
        [0, 0.2, 0.4].forEach(function (dl) {
          var t = ac.currentTime + dl;
          [[1, 0.22], [2.76, 0.09], [5.4, 0.05], [8.93, 0.025]].forEach(function (pt) {
            var o = ac.createOscillator(), gn = ac.createGain(); o.type = 'sine'; o.frequency.value = 880 * pt[0];
            env(gn, t, pt[1], 0.002, 1.4 / pt[0] + 0.25); o.connect(gn); gn.connect(d); o.start(t); o.stop(t + 1.8);
          });
          noiseAt(t, 'highpass', 5000, 4000, 0.06, 0.03, d, 0.7);
        });
      },
      secret: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone('triangle', f, f, 0.16, 0.13, i * 0.08); }); },
      buzz: function (kind, pan, vol) { var f = { wespe: 230, wach: 190, flinte: 160, feuer: 140, kami: 300, milbe: 520, hornisse: 120, aufseher: 90, spinne: 600, frosch: 260, gelbrand: 160, kroete: 80 }[kind] || 200; tone('sawtooth', f, f * 1.25, 0.18, 0.12 * vol, 0, pan); tone('sawtooth', f * 1.25, f, 0.2, 0.1 * vol, 0.16, pan); },
      enemyShot: function (kind, pan, vol) { if (kind === 'aufseher') { noise(0.06, 'highpass', 1500, 500, 0.3 * vol, 0, pan); tone('square', 130, 50, 0.06, 0.14 * vol, 0, pan); return; } if (kind === 'flinte') { noise(0.3, 'lowpass', 3000, 400, 0.45 * vol, 0, pan); } else { noise(0.08, 'highpass', 1800, 600, 0.35 * vol, 0, pan); tone('square', 220, 70, 0.08, 0.16 * vol, 0, pan); } },
      fireball: function (pan, vol) { noise(0.35, 'bandpass', 600, 1800, 0.3 * vol, 0, pan, 2); },
      pain: function (pan, vol) { tone('square', 700, 320, 0.1, 0.12 * vol, 0, pan); },
      splat: function (pan, vol) { noise(0.3, 'bandpass', 900, 160, 0.4 * vol, 0, pan, 1.2); tone('sine', 300, 60, 0.25, 0.22 * vol, 0, pan); },
      boom: function (pan, vol) { noise(1.0, 'lowpass', 1500, 60, 0.9 * vol, 0, pan); tone('sine', 70, 28, 0.7, 0.6 * vol, 0, pan); },
      beep: function (pan, vol) { tone('square', 1900, 1900, 0.05, 0.12 * vol, 0, pan); },
      scream: function (pan, vol) { tone('sawtooth', 950, 320, 1.1, 0.12 * vol, 0, pan); tone('sawtooth', 960, 330, 1.1, 0.08 * vol, 0.02, pan); },
      /* „Oof!“ bei Treffern, bei großen Treffern ein lauteres „Uargh“ */
      hurt: function (big) { noise(0.05, 'lowpass', 900, 300, 0.2); voice(big ? [{ d: 0.32, f0: [190, 120], v: [VOWEL.a, VOWEL.uh] }] : [{ d: 0.2, f0: [210, 140], v: [VOWEL.oo, VOWEL.o] }], big ? 0.5 : 0.42); },
      heart: function () { tone('sine', 62, 40, 0.12, 0.35); tone('sine', 58, 38, 0.12, 0.3, 0.2); },
      /* Tod: ein langgezogenes „Uuh-ohhhh“, das nach unten wegsackt */
      die: function () { voice([{ d: 0.26, f0: [260, 235], v: [VOWEL.u, VOWEL.uh], gap: 0.05 }, { d: 0.95, f0: [250, 95], v: [VOWEL.o, VOWEL.u] }], 0.55); noise(0.5, 'lowpass', 600, 100, 0.15, 0.2); },
      bite: function (pan, vol) { noise(0.05, 'highpass', 4000, 3000, 0.2 * vol, 0, pan); },
      lever: function () { tone('square', 120, 90, 0.15, 0.25); noise(0.2, 'lowpass', 900, 200, 0.3); },
      headshot: function () { tone('triangle', 1760, 1760, 0.08, 0.16); tone('triangle', 2640, 2640, 0.12, 0.12, 0.05); noise(0.06, 'highpass', 5000, 4000, 0.15); },
      menu: function () { tone('square', 440, 440, 0.04, 0.08); },
      type: function () { noise(0.015, 'highpass', 3000 + Math.random() * 1500, 2500, 0.06); },
      select: function () { tone('square', 660, 880, 0.08, 0.1); },
      gibs: function (pan, vol) { noise(0.25, 'bandpass', 1400, 300, 0.35 * vol, 0, pan, 1.5); }
    };
  }
