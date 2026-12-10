/* Spiel 19: BOOM 2026 – Ich-Shooter unter Tage (Raycaster-Prinzip der 90er, eigene Figuren, Grafik und Musik)
   Quelle liegt in src/boom/*.js und wird von build.sh zu assets/games/boom.js zusammengefügt. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, PI = Math.PI;
  var art = MBArcade.art;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function irnd(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function angNorm(a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }
  /* Farbe im Puffer: 0xAABBGGRR (Little Endian ImageData) */
  function rgb(r, g, b) { return (255 << 24) | (b << 16) | (g << 8) | r; }

  /* Kartenzeichen: Wände, Förderbänder (→ ← ↓ ↑) */
  var WALLS = '#TLWBMKPXHZVENO', BELTS = '><v^';
  /* Türen: D normal, R rot, Y gelb, + blau, S geheim, Q Krötentor und ! Gittertor (nur per Skript) */
  var DOORS = 'DRSYQ!+';
  var BELT_DIR = [null, [1, 0], [-1, 0], [0, 1], [0, -1]], BELT_SPEED = 1.7;

  /* Schwierigkeitsgrade */
  var DIFFS = [
    { name: 'Besucher', sub: 'Halber Schaden, doppelte Munition', dmg: 0.5, speed: 0.85, cool: 1.35, ammo: 2, mult: 0.5 },
    { name: 'Kumpel', sub: 'So ist es gedacht', dmg: 1, speed: 1, cool: 1, ammo: 1, mult: 1 },
    { name: 'Steiger', sub: 'Für Leute mit Grubenerfahrung', dmg: 1.3, speed: 1.12, cool: 0.8, ammo: 1, mult: 1.5, hp: 1.1 },
    /* Malocher: mehr Schaden, zähere und treffsicherere Wespen, Tote stehen wieder auf (respawn) */
    { name: 'Malocher!', sub: 'Albtraum. Wespen auf Koffein', dmg: 2.2, speed: 1.4, cool: 0.5, ammo: 1, mult: 2.2, hp: 1.25, aim: 0.12, ball: 1.3, respawn: 10 }
  ];

  /* Waffen: 0 Faust, 1 Stachler, 2 Pollenflinte, 3 Brummer (Geheimwaffe, dreht erst hoch), 4 Abbauhammer (Geheimwaffe, Taste 1 mit der Faust),
     5 Wabenwerfer (Raketen-Prinzip, Explosion trifft auch dich)
     slot = Taste bzw. Platz in der Waffenleiste */
  var WEAPONS = [
    { name: 'Faust', ammo: null, rate: 0.52, range: 1.15, slot: 1 },
    { name: 'Stachler', ammo: 'sta', rate: 0.36, spread: 0.018, pellets: 1, dmin: 5, dmax: 15, slot: 2 },
    { name: 'Pollenflinte', ammo: 'pol', rate: 0.95, spread: 0.1, pellets: 7, dmin: 5, dmax: 15, slot: 3 },
    { name: 'Brummer', ammo: 'sta', rate: 0.085, spread: 0.045, pellets: 1, dmin: 5, dmax: 11, spin: 0.4, slot: 4 },
    { name: 'Abbauhammer', ammo: null, rate: 0.09, range: 1.3, dmin: 3, dmax: 9, slot: 1 },
    { name: 'Wabenwerfer', ammo: 'wab', rate: 0.95, slot: 5, rocket: { speed: 9, hit: 40, power: 110 } }
  ];
  /* Reihenfolge fürs Mausrad und die Waffenleiste (Plätze) */
  var WEAPON_ORDER = [0, 4, 1, 2, 3, 5];
  var SLOTS = [[0, 4], [1], [2], [3], [5]];
  var MAXAMMO = { sta: 200, pol: 50, wab: 20 };

  /* Gegner: hp, Tempo (Felder/s), Größe, Flughöhe (Unterkante, Augenhöhe 0,5), Punkte */
  var FOES = {
    1: { key: 'wespe', name: 'Wespe', hp: 30, speed: 2.5, r: 0.28, h: 0.42, z: 0.32, melee: [5, 12], pts: 100, fly: true },
    2: { key: 'wach', name: 'Wach-Wespe', hp: 20, speed: 1.45, r: 0.3, h: 0.5, z: 0.22, shot: [3, 12], pellets: 1, pts: 150, fly: true, drop: 'sta' },
    3: { key: 'flinte', name: 'Flinten-Wespe', hp: 32, speed: 1.4, r: 0.3, h: 0.52, z: 0.2, shot: [3, 9], pellets: 3, pts: 250, fly: true, drop: 'pol' },
    4: { key: 'feuer', name: 'Feuerwespe', hp: 60, speed: 1.6, r: 0.3, h: 0.5, z: 0.28, ball: [8, 20], pts: 300, fly: true },
    5: { key: 'kami', name: 'Kamikaze-Wespe', hp: 14, speed: 3.6, r: 0.27, h: 0.44, z: 0.3, boom: 60, pts: 200, fly: true },
    6: { key: 'milbe', name: 'Varroa-Milbe', hp: 7, speed: 3.1, r: 0.2, h: 0.2, z: 0, melee: [2, 5], pts: 50, fly: false },
    7: { key: 'hornisse', name: 'Hornisse', hp: 90, speed: 2.1, r: 0.36, h: 0.56, z: 0.26, melee: [10, 22], pts: 400, fly: true },
    /* Aufseher: dreht die Minigun 1–2 s hoch (hörbar), feuert 4 s, verschnauft dann. Kartenzeichen 9 = nur ab „Steiger“ */
    8: { key: 'aufseher', name: 'Aufseher', hp: 220, speed: 0.7, r: 0.44, h: 0.74, z: 0.16, gun: { spin: [1, 2], fire: 4, rate: 0.12, dmg: [3, 7], rest: [1.6, 2.6] }, pts: 1200, fly: true },
    /* 2. Sohle (Kartenzeichen sind Buchstaben): Spinne hängt an der Decke und lässt sich fallen, Frosch mit Zunge (zieht heran),
       Gelbrandkäfer nur im Wasser, Riesenkröte = geheimer Zwischenboss */
    s: { key: 'spinne', name: 'Spinne', hp: 38, speed: 2.7, r: 0.3, h: 0.4, z: 0, hangZ: 0.56, melee: [6, 12], pts: 250, fly: false },
    f: { key: 'frosch', name: 'Frosch', hp: 26, speed: 1.9, r: 0.27, h: 0.38, z: 0, tongue: { range: 3.8, dmg: [4, 9], pull: 1.1 }, pts: 200, fly: false, hop: true },
    g: { key: 'gelbrand', name: 'Gelbrandkäfer', hp: 45, speed: 3.1, r: 0.3, h: 0.32, z: 0, melee: [6, 13], pts: 300, fly: false, swim: true },
    t: { key: 'kroete', name: 'Riesenkröte', hp: 1100, speed: 0, r: 0.72, h: 0.95, z: 0, pts: 5000, fly: false, boss: true }
  };

  /* Gegenstände: was sie geben */
  var ITEMS = {
    a: { spr: 'sta10', msg: 'Stachel-Bündel', ammo: ['sta', 10] },
    A: { spr: 'sta50', msg: 'Stachel-Kiste', ammo: ['sta', 50] },
    c: { spr: 'pol4', msg: 'Pollenladungen', ammo: ['pol', 4] },
    C: { spr: 'pol20', msg: 'Schachtel Pollenladungen', ammo: ['pol', 20] },
    F: { spr: 'flinteItem', msg: 'Pollenflinte!', weapon: 2, ammo: ['pol', 8] },
    G: { spr: 'stachler', msg: 'Stachler aufgehoben', weapon: 1, ammo: ['sta', 5] },
    h: { spr: 'tropfen', msg: 'Honigtropfen', hp: [1, 200], bonus: true },
    j: { spr: 'glas', msg: 'Honigglas', hp: [10, 100] },
    J: { spr: 'topf', msg: 'Honigtopf', hp: [25, 100] },
    u: { spr: 'plaett', msg: 'Wachsplättchen', ar: [1, 200], bonus: true },
    U: { spr: 'panzer', msg: 'Wachs-Panzer!', ar: [100, 100] },
    z: { spr: 'berserk', msg: 'BERSERKER-HONIG! Fäuste raus!', berserk: true, hp: [100, 100] },
    y: { spr: 'lampe', msg: 'Helmlampe! Jetzt siehst du was.', lamp: true },
    r: { spr: 'marke', msg: 'Rote Grubenmarke', key: 'red' },
    q: { spr: 'curry', msg: 'Currywurst Pommes Schranke!', hp: [50, 200], pts: 500 },
    e: { spr: 'markeGelb', msg: 'Gelbe Grubenmarke', key: 'yellow' },
    b: { spr: 'brummerItem', msg: 'DER BRUMMER! Halten, hochdrehen lassen, draufhalten.', weapon: 3, ammo: ['sta', 40] },
    m: { spr: 'hammerItem', msg: 'Abbauhammer! Taste 1 wechselt zwischen Hammer und Faust.', weapon: 4 },
    d: { spr: 'markeBlau', msg: 'Blaue Grubenmarke', key: 'blue' },
    w: { spr: 'werferItem', msg: 'WABENWERFER! Taste 5. Vorsicht: Die Explosion erwischt auch dich.', weapon: 5, ammo: ['wab', 5], fixed: true },
    k: { spr: 'waben', msg: 'Riesenwaben für den Wabenwerfer', ammo: ['wab', 2] }
  };
  /* Feste Dinge: blockieren den Weg oder leuchten */
  var DECOR = { i: { spr: 'stempel', block: true, r: 0.22 }, n: { spr: 'lore', block: true, r: 0.42 }, o: { spr: 'fass', block: true, r: 0.3, barrel: true }, l: { spr: 'licht', block: false, light: true, hang: true }, x: { spr: 'kabel', block: false, cable: true } };

  /* Zonen: Grundlicht, Farbton, Boden, Decke */
  var ZONES = {
    c: { light: 0.42, tint: [1, 1, 1], floor: 'gitter', ceil: 'gitter' },
    k: { light: 0.7, tint: [0.92, 1, 1.05], floor: 'fliese', ceil: 'beton', flicker: true },
    s: { light: 0.4, tint: [1.1, 0.95, 0.8], floor: 'dielen', ceil: 'balken' },
    t: { light: 0.12, tint: [1.05, 0.95, 0.85], floor: 'erde', ceil: 'fels' },
    v: { light: 0.04, tint: [1, 0.9, 0.85], floor: 'erde', ceil: 'fels' },
    m: { light: 0.3, tint: [1.15, 0.9, 0.7], floor: 'beton', ceil: 'beton' },
    x: { light: 0.36, tint: [1, 1, 1], floor: 'streifen', ceil: 'beton' },
    a: { light: 0.26, tint: [1.25, 0.7, 0.65], floor: 'platte', ceil: 'traeger', alarm: true },
    g: { light: 0.3, tint: [1.1, 0.95, 0.8], floor: 'beton', ceil: 'fels' },
    r: { light: 0.1, tint: [1, 1, 1], floor: 'erde', ceil: 'fels' },
    /* 3. Sohle */
    f: { light: 0.55, tint: [0.95, 1, 1.08], floor: 'beton', ceil: 'traeger' },
    w: { light: 0.42, tint: [1.12, 1, 0.85], floor: 'beton', ceil: 'beton' },
    b: { light: 0.16, tint: [1.05, 0.95, 0.85], floor: 'erde', ceil: 'fels' },
    z: { light: 0.05, tint: [1, 0.92, 0.82], floor: 'kohle', ceil: 'schild' },
    l: { light: 0.32, tint: [0.85, 1.05, 0.95], floor: 'platte', ceil: 'traeger' },
    e: { light: 0.3, tint: [1.25, 0.7, 0.65], floor: 'gitter', ceil: 'traeger', alarm: true },
    h: { light: 0.45, tint: [1, 1, 1], floor: 'streifen', ceil: 'beton' }
  };
  /* Level 1 „Einfahrt“: Wände # Fels, T Fliesen, L Spinde, W Holz, B Backstein, M Metall, K Förderkorb, P Poster, X Ausgangsschalter, D Tür, R rote Tür, S Geheimwand
     Gegner 1 Wespe, 2 Wach-Wespe, 3 Flinten-Wespe, 4 Feuerwespe, 5 Kamikaze-Wespe, 6 Varroa-Milbe
     Dinge a Stachel 10, A Stachel 50, c Pollen 4, C Pollen 20, F Pollenflinte, h Honigtropfen, j Honigglas, J Honigtopf, u Wachsplättchen, U Wachs-Panzer,
     z Berserker-Honig, y Helmlampe, r rote Grubenmarke, q Currywurst, o Grubengas-Fass, i Holzstempel, n Lore, l Lampe, p Start */
  var LEVEL1 = {
    name: '4. Sohle: Einfahrt', par: 240,
    start: 'Glück auf, Kumpel! Der Hauptschacht ist hin. Finde den Blindschacht nach oben.',
    exit: 'Der kleine Korb im Blindschacht rumpelt los …',
    map: [
      '##BBBPBBB#####################BBBBBBBBBB',
      '##B.....B#####################Bc.......B',
      '##B...z.B#######BBBPBBB#######B......r.B',
      '##B.U...B#######B.....B##..1..D....l...B',
      '##B.....B#######B.CJ..B##.####B..4.....B',
      'WWWWWSWWWWW#####B.....B##.####B........B',
      'W.........W########S#####.####B....oo..B',
      'W.......a.W..i......i..2...###B........B',
      'W....l....D.l.hh.1l..1..l..###B........B',
      'W.........W.....i.....i....###B.....4..B',
      'W..2..y.2.W###D#########...###B.2.o....B',
      'Wuu.......W#66...6######...###B.......jB',
      'WWWWWW.WWWW#......######..n###BBBBBBBBBB',
      '######2#####...F..######1..##MMMMMMMMMMM',
      '######l#####......######.l.##M......5..M',
      '######.#####6.c.66######...##M.5..4..5.M',
      '######.#################.3.##M........5M',
      'TTTTTTDTTTTTTTT#########..o##M...i..i..M',
      'T.............T#########i..##M..o......M',
      'T..1.......2..T##MMMMMMM...MMM....l.o..M',
      'T.............T##M...........M...1....5M',
      'T..LLL..LLL...T##M...........M.........M',
      'T......h....a.T##M.2...i.....M...i..i5.M',
      'T....l.h......P##M...l....l..M.........M',
      'T..LLL..LLL...T##P...........R....l1...M',
      'T......h......T##M....1i.....M..o......M',
      'T.j........1..T##M..na.....3.M.......3.M',
      'T.............T##MA..........M.C......JM',
      'TTTKKDKKTTTTTTT##MMMMMMMMMMMMMMSMMDMMMMM',
      '###K...K#####################Bq.K...K###',
      '###K.p.K#####################B.jK...K###',
      '###KKKKK#####################BBBKKXKK###'
    ],
    /* Zonen: c Förderkorb, k Waschkaue, s Lampenstube, t Stollen, v Varroa-Kammer, m Markenraum, x Kreuzung, a Arena, g Geheimraum, r Fels */
    zone: [
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrgggggrrrrrrrrrrrrrrrrrrrrrrrmmmmmmmmr',
      'rrrgggggrrrrrrrrrrrrrrrrrrrrrrrmmmmmmmmr',
      'rrrgggggrrrrrrrrrgggggrrrtttttrmmmmmmmmr',
      'rrrgggggrrrrrrrrrgggggrrrtrrrrrmmmmmmmmr',
      'rrrrrrrrrrrrrrrrrgggggrrrtrrrrrmmmmmmmmr',
      'rsssssssssrrrrrrrrrrrrrrrtrrrrrmmmmmmmmr',
      'rsssssssssrttttttttttttttttrrrrmmmmmmmmr',
      'rsssssssssrttttttttttttttttrrrrmmmmmmmmr',
      'rsssssssssrttttttttttttttttrrrrmmmmmmmmr',
      'rsssssssssrrrrrrrrrrrrrrtttrrrrmmmmmmmmr',
      'rsssssssssrrvvvvvvrrrrrrtttrrrrmmmmmmmmr',
      'rrrrrrtrrrrrvvvvvvrrrrrrtttrrrrrrrrrrrrr',
      'rrrrrrtrrrrrvvvvvvrrrrrrtttrrrrrrrrrrrrr',
      'rrrrrrtrrrrrvvvvvvrrrrrrtttrrraaaaaaaaar',
      'rrrrrrtrrrrrvvvvvvrrrrrrtttrrraaaaaaaaar',
      'rrrrrrtrrrrrrrrrrrrrrrrrtttrrraaaaaaaaar',
      'rrrrrrrrrrrrrrrrrrrrrrrrtttrrraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrrrrrrrtttrrraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrrrrrrrtttrrraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rkkkkkkkkkkkkkrrrrxxxxxxxxxxxraaaaaaaaar',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrrcccrrrrrrrrrrrrrrrrrrrrrrrggrcccrrrr',
      'rrrrcccrrrrrrrrrrrrrrrrrrrrrrrggrcccrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr'
    ]
  };
  /* Level 2 „3. Sohle: Streb“: neue Wände H Kohleflöz, Z Schildausbau, V Stahlbogen, E Schaltschrank, I Gitter (durchsichtig), Y gelbe Tür,
     Förderbänder > < v ^ (ziehen mit), 7 Hornisse, 8 Aufseher, 9 Aufseher erst ab Steiger, e gelbe Grubenmarke, b Brummer, m Abbauhammer */
  var LEVEL2 = {
    name: '3. Sohle: Streb', par: 300, keys: ['yellow'],
    /* Grundausstattung: Faust, Stachler und Pollenflinte (die Flinten-Wespen gab es ja schon auf der 4. Sohle) */
    minKit: { has: [true, true, true, false, false], sta: 50, pol: 10 },
    start: 'Auf zum Bremsberg! Der Weg führt durch den Leitstand, und der ist gelb verriegelt.',
    exit: 'Der Wagen am Bremsberg zieht an …',
    map: [
      '##############################################',
      '#WWWWWWW######################################',
      '#WJ...hW#######MMMMMMMMMMMMMMMMMMM#HHHHHHHHHHH',
      '#W..m..W#######M.................M#Z5.v.eHA.AH',
      '#W.....W#######M.........9.......M#Zl.v.5H.b.H',
      '#W..l..W#######M...8..........8..M#Z.iv..H.l.H',
      '#W....hW#######M.................M#Z..v7.H.U.H',
      'BBEESBBBBEEBBB#MIIIIIIIIIIIIIIIIIM#Z..v..HHSHH',
      'Buu.........AB#M.................M#Z6.v..HH.H#',
      'B.......3..o.B#M..o.....l......1.MMZ.iv6.HH.H#',
      'B...2........B#M.l..2............Y....v..HH.H#',
      'B............B#E............n....MMZ3.v..HHhH#',
      'E.....l..C...B#M....n...o.......CM#Z..v.1HH.H#',
      'E............B#E.............2...M#Z.iv.zHH.H#',
      'B............B#M......i...i......P#Z..v..HH.H#',
      'B..66..i..2..B#P.1.............l.M#Z1.v..S..H#',
      'B.66.......o.B#MJ......a........oM#Z..vh.H####',
      'B............B#MMMMMMMMM.MMMMMMMMM#Z.iv..H####',
      'BBPBBBDBPBBBPBB#######K.l.K########Z..v66H####',
      'B...........a.B#######K...K########Z6.v..H####',
      'B.nl.....2....B#######KKXKK########Z6.v..H####',
      'B.........1...BVVVVVVVVVVVVVVVVVVVVV.ivl.H####',
      'B...............a...7....1..4..j...5..v.aH####',
      'B...........7..<<<<<<<<<<<<<<<<<<<<<<<<<<H####',
      'B...1..........<<<<<<<<<<<<<<<<<<<<<<<<<<H####',
      'B.................l...c....l..7..1.5.....H####',
      'B......l...1..BVVVVVVVVVVVVVVVVVVVVVVZZZZH####',
      'B.j...........B###############################',
      'B...........n.B###############################',
      'BBKKDKKBBBBBBBB###############################',
      '##K...K#######################################',
      '##K.p.K#######################################',
      '##K...K#######################################',
      '##KKKKK#######################################'
    ],
    /* Zonen: c Korb, f Füllort, w Werkstatt, g Geheim, b Bandstrecke, z Streb, l Leitstand, e Plattform, h Bremsberg */
    zone: [
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrgggggrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrgggggrrrrrrrrreeeeeeeeeeeeeeeeerrrzzzzzrgggr',
      'rrgggggrrrrrrrrreeeeeeeeeeeeeeeeerrrzzzzzrgggr',
      'rrgggggrrrrrrrrreeeeeeeeeeeeeeeeerrrzzzzzrgggr',
      'rrgggggrrrrrrrrreeeeeeeeeeeeeeeeerrrzzzzzrgggr',
      'rrrrwrrrrrrrrrrreeeeeeeeeeeeeeeeerrrzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrzzzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzrrgrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzzggrr',
      'rwwwwwwwwwwwwrrrlllllllllllllllllrrrzzzzzrrrrr',
      'rwwwwwwwwwwwwrrrrrrrrrrrhrrrrrrrrrrrzzzzzrrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrhhhrrrrrrrrrrzzzzzrrrrr',
      'rfffffffffffffrrrrrrrrrhhhrrrrrrrrrrzzzzzrrrrr',
      'rfffffffffffffrrrrrrrrrrrrrrrrrrrrrrzzzzzrrrrr',
      'rfffffffffffffrrrrrrrrrrrrrrrrrrrrrrzzzzzrrrrr',
      'rffffffffffffffbbbbbbbbbbbbbbbbbbbbbzzzzzrrrrr',
      'rffffffffffffffbbbbbbbbbbbbbbbbbbbbbzzzzzrrrrr',
      'rffffffffffffffbbbbbbbbbbbbbbbbbbbbbzzzzzrrrrr',
      'rffffffffffffffbbbbbbbbbbbbbbbbbbbbbzzzzzrrrrr',
      'rfffffffffffffrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rfffffffffffffrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rfffffffffffffrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrcccrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrcccrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrcccrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr'
    ]
  };
  /* Level 3 „2. Sohle: Abgesoffen“ (Karte aus tools/boom/sohle2.py): Wasser-Ebene ~ knietief, e unter Strom, 1/2 tief (Pumpe senkt), 9 bleibt tief.
     N Pumpenschalter (Gruppe in pumps), O Sicherungskasten, + blaue Tür, Q Krötentor, ! Gittertor, d blaue Marke, w Wabenwerfer, k Waben,
     s Spinne, f Frosch, g Gelbrandkäfer, t Riesenkröte, x Kabel (sprüht Funken). Eigene Zonen (zones) */
  var LEVEL3 = {
    name: '2. Sohle: Abgesoffen', par: 420, keys: ['blue'], posters: [5, 1, 6],
    minKit: { has: [true, true, true, false, false, false], sta: 60, pol: 12 },
    start: 'Alles abgesoffen! Der Weg zum Wetterschacht geht nur übers Wasser. Such die Pumpen.',
    exit: 'Du kletterst die Fahrten im Wetterschacht hoch …',
    boss: { x: 27.5, y: 19.5, r: 2.6 },
    pumps: [[59, 26, 1], [43, 2, 2]],
    /* Flutschotte vor dem tiefen Wasser (gehen auf, wenn die Pumpe der Gruppe gelaufen ist) */
    flood: [[37, 20], [38, 20], [37, 28], [38, 28], [13, 11], [13, 12], [22, 11], [22, 12]],
    /* Hinterhalt beim Aufheben der blauen Marke: Nischen brechen auf [x, y, Gegner, Richtung zum Raum] */
    ambush: { key: 'blue', msg: 'Hinterhalt! Die Wände waren hohl.', cells: [[6, 2, 8, 0, 1], [10, 2, 4, 0, 1], [13, 7, 3, -1, 0]] },
    /* Füllort sieht anders aus als auf der 3. Sohle: Tübbing-Ringe und Holz am Bremsberg */
    retex: [[0, 28, 15, 38, 'B', 'tub'], [1, 38, 7, 42, 'K', 'W']],
    map: [
      '############################################################',
      '############################################################',
      '#######################################MMMMNMMMM############',
      '##s.s.......c##########################Mo.....CM############',
      '##.d.....gl..##########################M.7...7.M############',
      '##...........##########################M...l...M############',
      '##..l......f.##########################M.......M############',
      '##.i.........##########################M...2...M#####BBBXBBB',
      '##...........##########################M.5.....M#####B.....B',
      '##.f....l....##########################MJ.....kM#####Bl..1jB',
      '##...5.......VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVDVVVVVVVVVV.....B',
      '##..5...7..g.............gl....1....f....l..4..l..a..+.....B',
      '##J.........k.......l........f...gl....k........3..l.V..k..B',
      '#############VVVVVVVVVVVVVVSVVVVVVVVV..VVVVVVVVVVVVVVV.1..lB',
      '###########################.########V..V#############B.....B',
      '###########################!########V.lV#############BBBBBBB',
      '####################.......h.......#Vf.V####################',
      '####################.l...........lw#V..V####################',
      'WWPWWWWOWWWWWWW#####....#.....#....#V.fV####################',
      'W.o..A...uu.o.W#####.......q.......#Vh.V####################',
      'W.............W#####...............#V..V####################',
      'W..s...l...s..W#####..#.........#..#V..V####################',
      'W........6....W#####...............#V..V####################',
      'W.J.......i...W#####...............#V..V########MMMMMMMMMMMM',
      'W...i.......C.W#####...............#V..V########M..........M',
      'W.......s.....W#####.l...........l.#V..V########M.f......5.M',
      'W...66.l..2...W###########QQQ#######V..V########M..........N',
      'W.o.........o.W#########.......#####V..V########Mo...1..2..M',
      'BBBPBBBDBBBPBBBB########.k.t.k.##VVVV..VVVV#####M.l........M',
      'B............n.B########.......##V........V#####M..........M',
      'B.f.l........a.B#################V.f...2..V#####M........l.M',
      'B...........1..B#################V..l...l.VVVVVVM..i.J..i..M',
      'B..............BVVVVVVVVVVVVVVVVVV..........x.........A....M',
      'B......l............f.a...1.h..gl.............x......U...3.M',
      'B...1.............l.....gl...f............VVVVVVV..........M',
      'B.........2.l..BVVVVVVVVVVVVVVVVVV..g.....V#####M.l........M',
      'B.j...c......g.B#################V.3....f.V#####M..4.....l.M',
      'B.n............B#################Vj......cV#####M.....1....M',
      'BBKKDKKBBBBBBBBB#################VVVVVVVVVV#####M.........oM',
      '##K...K#########################################M.7..l...f.M',
      '##K.p.K#########################################Mh........CM',
      '##K...K#########################################MMMMMSMMMMMM',
      '##KKKKK###########################################B.UzJ.B###',
      '##################################################BPBBBPB###'
    ],
    zone: [
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuurrrrrrrrrrrrr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuurrrrrrrrrrrrr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuurrrrrrrrrrrrr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuurrrrrrrrrrrrr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuurrrrrrrrrrrrr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuurrrrrrrwwwwwr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrruuuuuuurrrrrrrwwwwwr',
      'rrooooooooooorrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrwwwwwr',
      'rrooooooooooonnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnrwwwwwr',
      'rrooooooooooonnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnrwwwwwr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrnnrrrrrrrrrrrrrrrwwwwwr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrarrrrrrrrrnnrrrrrrrrrrrrrrrwwwwwr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrnnrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rmmmmmmmmmmmmmrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rmmmmmmmmmmmmmrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rmmmmmmmmmmmmmrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rmmmmmmmmmmmmmrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rmmmmmmmmmmmmmrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrrrrrrrrrrrr',
      'rmmmmmmmmmmmmmrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrppppppppppr',
      'rmmmmmmmmmmmmmrrrrrraaaaaaaaaaaaaaarrnnrrrrrrrrrrppppppppppr',
      'rmmmmmmmmmmmmmrrrrrrrrrrrrrrrrrrrrrrrnnrrrrrrrrrrppppppppppr',
      'rmmmmmmmmmmmmmrrrrrrrrrrdddddddrrrrrrnnrrrrrrrrrrppppppppppr',
      'rrrrrrrrrrrrrrrrrrrrrrrrdddddddrrrrrrnnrrrrrrrrrrppppppppppr',
      'rffffffffffffffrrrrrrrrrdddddddrrrkkkkkkkkrrrrrrrppppppppppr',
      'rffffffffffffffrrrrrrrrrrrrrrrrrrrkkkkkkkkrrrrrrrppppppppppr',
      'rffffffffffffffrrrrrrrrrrrrrrrrrrrkkkkkkkkrrrrrrrppppppppppr',
      'rffffffffffffffrrrrrrrrrrrrrrrrrrrkkkkkkkkeeeeeeeppppppppppr',
      'rffffffffffffffqqqqqqqqqqqqqqqqqqqkkkkkkkkeeeeeeeppppppppppr',
      'rffffffffffffffqqqqqqqqqqqqqqqqqqqkkkkkkkkrrrrrrrppppppppppr',
      'rffffffffffffffrrrrrrrrrrrrrrrrrrrkkkkkkkkrrrrrrrppppppppppr',
      'rffffffffffffffrrrrrrrrrrrrrrrrrrrkkkkkkkkrrrrrrrppppppppppr',
      'rffffffffffffffrrrrrrrrrrrrrrrrrrrkkkkkkkkrrrrrrrppppppppppr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrppppppppppr',
      'rrrcccrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrppppppppppr',
      'rrrcccrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrppppppppppr',
      'rrrcccrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrgggggrrrr',
      'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr'
    ],
    water: [
      '............................................................',
      '............................................................',
      '............................................................',
      '.....~~~~~~~~...............................................',
      '.....~~~~~~~~...............................................',
      '..~~~999~~~~~...............................................',
      '..~~~999~~~~~...............................................',
      '..~~~999~~~~~...............................................',
      '..~~~~~~~~~~~...............................................',
      '..~~~~~~~99~~...............................................',
      '..~~~~~~~99~~...............................................',
      '..~~~~~~~~~~~2222222222~~~~~~~~~~~~~~~~~~...................',
      '..~~~~~~~~~~~2222222222~~~~~~~~~~~~~~~~~~...................',
      '.....................................~~.....................',
      '.....................................~~.....................',
      '.....................................~~.....................',
      '.....................................~~.....................',
      '.....................................~~.....................',
      '.....................................~~.....................',
      '.....................................~~.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.....................................11.....................',
      '.~~~~~~~~~~~~~~...................~~~~~~~~..........1111....',
      '.~~~~~~~~~~~~~~...................~~~~~~~~..........1111....',
      '.~~~~~~~~~~~~~~...................~~~~~~~~..........1111....',
      '.~~~~~~~~~~~~~~...................~~~~~~~~eeeeeee...1111....',
      '.~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~eeeeeee...1111....',
      '.~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~..........1111....',
      '.~~~~~~~~~~~~~~...................~~~~~~~~..................',
      '.~~~~~~~~~~~~~~...................~~~~~~~~..................',
      '.~~~~~~~~~~~~~~...................~~~~~~~~..................',
      '............................................................',
      '............................................................',
      '............................................................',
      '............................................................',
      '............................................................',
      '............................................................'
    ],
    /* Zonen: c Korb, f Füllort, m Magazin, q Richtstrecke, k Kreuzung, n Nordstrecke/Querschlag, e Strom-Strecke, p Pumpenhalle, u Pumpenstube,
       o Alter Abbau, a Krötenarena, d Krötenloch, w Wetterschacht, g Geheim, r Fels */
    zones: {
      c: { light: 0.34, tint: [1.12, 0.98, 0.82], floor: 'dielen', ceil: 'balken' },
      f: { light: 0.36, tint: [0.82, 1.05, 1.12], floor: 'beton', ceil: 'fels', flicker: true },
      m: { light: 0.36, tint: [1.12, 0.98, 0.82], floor: 'dielen', ceil: 'balken' },
      q: { light: 0.12, tint: [0.85, 1, 1.15], floor: 'erde', ceil: 'fels' },
      k: { light: 0.22, tint: [0.88, 1, 1.12], floor: 'beton', ceil: 'fels' },
      n: { light: 0.1, tint: [0.82, 0.98, 1.18], floor: 'erde', ceil: 'fels' },
      e: { light: 0.12, tint: [0.8, 0.95, 1.3], floor: 'beton', ceil: 'fels' },
      p: { light: 0.4, tint: [0.92, 1.02, 1.08], floor: 'platte', ceil: 'traeger' },
      u: { light: 0.32, tint: [1, 1, 1.05], floor: 'platte', ceil: 'beton' },
      o: { light: 0.06, tint: [0.85, 1, 1.1], floor: 'erde', ceil: 'fels' },
      a: { light: 0.24, tint: [0.8, 1.2, 0.75], floor: 'schlamm', ceil: 'fels' },
      d: { light: 0.08, tint: [0.75, 1.15, 0.7], floor: 'schlamm', ceil: 'fels' },
      w: { light: 0.48, tint: [1, 1, 1.05], floor: 'gitter', ceil: 'beton' },
      g: { light: 0.3, tint: [1.1, 0.95, 0.8], floor: 'beton', ceil: 'fels' },
      r: { light: 0.1, tint: [1, 1, 1], floor: 'erde', ceil: 'fels' }
    }
  };
  var LEVELS = [LEVEL1, LEVEL2, LEVEL3];

  /* Gegner-Akte (im Pausenmenü, wie ein Bordcomputer): Einträge erscheinen, sobald man einen Gegner erledigt hat.
     Bosse (boss: true) stehen schon drin, sobald sie auftauchen. */
  var AKTE = [
    { key: 'wespe', type: 1, name: 'Wespe', threat: 2, text: 'Fußvolk der Gelb-Schwarz AG. Schnell, nervig und sticht zu, sobald sie dich erreicht.', tip: 'Rückwärts laufen und mit dem Stachler draufhalten. Die Faust geht auch, kostet aber Nerven.' },
    { key: 'wach', type: 2, name: 'Wach-Wespe', threat: 2, text: 'Der Werkschutz der AG, mit eigenem Stachler. Schießt lieber aus sicherer Entfernung.', tip: 'Hinter Ecken in Deckung gehen. Lässt beim Zerplatzen ihren Stachler fallen, also Munition!' },
    { key: 'flinte', type: 3, name: 'Flinten-Wespe', threat: 3, text: 'Vorarbeiterin mit Pollenflinte. Aus der Nähe richtig unangenehm.', tip: 'Abstand halten und zuerst erledigen.' },
    { key: 'feuer', type: 4, name: 'Feuerwespe', threat: 3, text: 'Heißblütig und zäh. Wirft Feuerbälle, die man zum Glück kommen sieht.', tip: 'Seitlich ausweichen, dann zurückschießen. Braucht ein paar Treffer mehr.' },
    { key: 'kami', type: 5, name: 'Kamikaze-Wespe', threat: 4, text: 'Trägt Dynamit und hat nichts zu verlieren. Piept immer schneller, je näher sie kommt.', tip: 'Aus der Ferne abschießen! Ihre Explosion erwischt auch andere Gegner in der Nähe.' },
    { key: 'milbe', type: 6, name: 'Varroa-Milbe', threat: 1, text: 'Kleiner Plagegeist, kommt nie allein. Krabbelt gern im Dunkeln herum.', tip: 'Eine einzelne ist ungefährlich, mehrere sind eine Qual.' },
    { key: 'hornisse', type: 7, name: 'Hornisse', threat: 3, text: 'Die große Schwester der Wespe. Doppelt so groß, dreimal so schlecht gelaunt, und ihr Stich sitzt.', tip: 'Nicht in eine Ecke drängen lassen. Die Pollenflinte aus mittlerer Nähe wirkt Wunder.' },
    { key: 'aufseher', type: 8, name: 'Aufseher', threat: 5, text: 'Die Aufseher der Gelb-Schwarz AG. Dick, faul und mit einer Minigun. Thronen auf ihren Maschinenbühnen und lassen andere schuften.', tip: 'Wenn es lauter brummt, sofort in Deckung! Nach dem Dauerfeuer müssen sie verschnaufen, das ist dein Moment.' },
    { key: 'spinne', type: 's', name: 'Spinne', threat: 2, text: 'Hängt an der Decke und wartet. Lässt sich fallen, sobald du drunter durchläufst. Acht Beine, null Manieren.', tip: 'Ab und zu nach oben schauen! Im Fallen ist sie leicht zu treffen.' },
    { key: 'frosch', type: 'f', name: 'Frosch', threat: 2, text: 'Sitzt im Grubenwasser und hat eine verdammt lange Zunge. Damit zieht er dich zu sich heran.', tip: 'Aus der Ferne erledigen. Hinter einer Ecke ist die Zunge machtlos.' },
    { key: 'gelbrand', type: 'g', name: 'Gelbrandkäfer', threat: 3, text: 'Ein echter Wasserkäfer mit gelbem Rand. Taucht unter und schießt heraus, wenn du durchs Wasser watest.', tip: 'Raus aus dem Wasser! An Land kann er dir nichts.' },
    { key: 'kroete', type: 't', name: 'Riesenkröte', threat: 5, boss: true, text: 'Haust in einem Geheimraum und bewacht die beste Currywurst unter Tage. Springt, schlägt die Zunge aus und wird mit jedem Treffer wütender: grün, gelb, rot.', tip: 'Hinter Säulen vor der Zunge verstecken. Und lass dich bloß nicht berühren!' }
  ];

  /* Intro (Story vom Nutzer, überarbeitet): s = Stil (head, em, big), sfx = Geräusch beim Erscheinen */
  var STORY = [
    { t: 'Ruhrgebiet, 2026.', s: 'head' },
    { t: 'Die letzte Zeche im Revier soll dichtmachen. Ein Konzern hat sie für ’n Appel und ’n Ei gekauft: die Gelb-Schwarz AG. Feine Anzüge, große Versprechen, alle haben unterschrieben.' },
    { t: 'Nur einer nicht. Du bist der letzte Steiger im Revier. Du hast von Anfang an gerochen, dass da was faul ist. Die wollen das Revier nicht retten. Die wollen die Kohle. Alles. Für sich.' },
    { t: 'Nach der Spätschicht nickst du im Förderkorb kurz ein. Dann ein Ruck. Jemand hat das Seil gekappt! Der Korb rauscht in die Tiefe und schlägt auf der 4. Sohle auf, tausend Meter unter der Erde.' },
    { t: 'Du lebst. Der Hauptschacht nicht. Das Licht flackert. Es ist still. Zu still.' },
    { t: 'Dann hörst du es: ein Summen.', s: 'em', sfx: 'buzz' },
    { t: 'Die Gelb-Schwarz AG war nie ein Konzern.', s: 'em' },
    { t: 'Glück auf, Kumpel.', s: 'big', sfx: 'riff' }
  ];

  /* Zwischen-Geschichte vor der 3. Sohle */
  var STORY2 = [
    { t: '3. Sohle.', s: 'head' },
    { t: 'Der kleine Korb im Blindschacht rumpelt nach oben und bleibt mit einem Ruck stehen. Weiter geht es nicht: Über dir ist der Schacht mit Waben zugekleistert.' },
    { t: 'Irgendwo laufen Maschinen. Förderbänder rattern, der Hobel frisst sich durch die Kohle. Diese Sohle ist seit Jahren stillgelegt.', sfx: 'buzz' },
    { t: 'Die Gelb-Schwarz AG fördert. Für sich.', s: 'em' },
    { t: 'Auf zum Bremsberg!', s: 'big', sfx: 'riff' }
  ];
  /* Zwischen-Geschichte vor der 2. Sohle */
  var STORY3 = [
    { t: '2. Sohle.', s: 'head' },
    { t: 'Der Wagen am Bremsberg schleppt dich nach oben. Dann platscht es. Die Gleise verschwinden im Wasser.' },
    { t: 'Die Gelb-Schwarz AG hat die Pumpen abgestellt. Was sie nicht mehr braucht, lässt sie absaufen.', sfx: 'buzz' },
    { t: 'Irgendwo quakt etwas. Etwas Großes.', s: 'em', sfx: 'croak' },
    { t: 'Pumpen an, Sicherung raus, ab zum Wetterschacht!', s: 'big', sfx: 'riff' }
  ];
  LEVEL1.story = STORY; LEVEL2.story = STORY2; LEVEL3.story = STORY3;
  /* Sohlen-Akte (Wunsch des Nutzers): was für ein Ort, was passiert ist, was zu tun ist. Keine Geheimnisse verraten! */
  LEVEL1.akte = {
    tiefe: 'rund 1.000 m unter der Erde',
    ort: 'Die tiefste Sohle der Zeche: Füllort, Waschkaue, Lampenstube und lange Stollen mit Holzstempeln. Hier unten fängt alles an.',
    lage: 'Jemand hat das Seil gekappt. Dein Förderkorb ist abgestürzt, der Hauptschacht ist hin. Und überall summt es: Die Gelb-Schwarz AG hat ihre Wespen geschickt.',
    ziel: 'Rote Grubenmarke finden, dann mit dem kleinen Korb im Blindschacht eine Sohle höher fahren.'
  };
  LEVEL2.akte = {
    tiefe: 'rund 850 m unter der Erde',
    ort: 'Hier wurde früher die Kohle abgebaut: Werkstatt, Förderbänder, der dunkle Streb mit Schildausbau und oben der Leitstand.',
    lage: 'Die Sohle ist seit Jahren stillgelegt, trotzdem laufen die Maschinen. Die Gelb-Schwarz AG fördert heimlich Kohle, für sich. Dicke Aufseher passen auf, dass keiner stört.',
    ziel: 'Gelbe Grubenmarke im Streb holen, den Leitstand aufschließen und mit dem Wagen am Bremsberg nach oben.'
  };
  LEVEL3.akte = {
    tiefe: 'rund 700 m unter der Erde',
    ort: 'Füllort, Magazin, zwei Pumpenhallen und der alte Abbau. Fast alles steht unter Wasser: manche Strecken knietief, manche so tief, dass keiner durchkommt.',
    lage: 'Die AG hat die Pumpen abgestellt, das Grubenwasser ist gestiegen. In den Pfützen wohnen jetzt Frösche und Gelbrandkäfer, an der Decke Spinnen. Und irgendwo quakt etwas Großes.',
    ziel: 'Sicherung raus, damit kein Strom mehr im Wasser ist. Beide Pumpen anwerfen, die blaue Grubenmarke holen und durch die blaue Tür zum Wetterschacht.'
  };
  /* Name einer Sohle für Texte, auch wenn sie noch nicht gebaut ist (Index 0 = 4. Sohle … 4 = Übertage) */
  function sohleName(n) { return n >= 4 ? 'Übertage' : (4 - n) + '. Sohle'; }

  /* Pixel-Schrift 3×5 für die Statusleiste (wie früher) */
  var FONT = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
    '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
    ',': '000000000010100', '’': '010010100000000', "'": '010010000000000', '„': '000000000101101', '“': '101101000000000', '(': '010100100100010', ')': '010001001001010', '+': '000010111010000', '×': '000101010101000', '#': '101111101111101',
    '%': '101001010100101', '/': '001001010100100', ':': '000010000010000', '.': '000000000000010', '-': '000000111000000', '!': '010010010000010', ' ': '000000000000000',
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110', 'E': '111100110100111', 'F': '111100110100100',
    'G': '011100101101011', 'H': '101101111101101', 'I': '111010010010111', 'J': '001001001101010', 'K': '101101110101101', 'L': '100100100100111',
    'M': '101111101101101', 'N': '110101101101101', 'O': '010101101101010', 'P': '110101110100100', 'Q': '010101101110011', 'R': '110101110101101',
    'S': '011100010001110', 'T': '111010010010010', 'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101',
    'Y': '101101010010010', 'Z': '111001010100111', 'Ä': '101010101111101', 'Ö': '101010101101010', 'Ü': '101000101101111', '?': '111001010000010'
  };
  /* Text in Pixel-Schrift auf einen 2D-Kontext (Kleinbuchstaben werden groß) */
  function pixText(g, text, x, y, s, color, align) {
    text = String(text).toUpperCase().replace(/…/g, '...');
    var w = text.length * 4 * s - s;
    if (align === 'center') x -= w / 2; else if (align === 'right') x -= w;
    g.fillStyle = color;
    for (var i = 0; i < text.length; i++) {
      var gl = FONT[text[i]] || FONT['?'];
      for (var k = 0; k < 15; k++) if (gl[k] === '1') g.fillRect(Math.round(x + (i * 4 + k % 3) * s), Math.round(y + Math.floor(k / 3) * s), s, s);
    }
    return w;
  }

  /* Level-Codes wie früher: nichts wird auf dem Gerät gespeichert */
  var CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var CODE_WORDS = ['KOHLE', 'WABE', 'STOLLEN', 'HONIG', 'KUMPEL', 'STEIGER', 'GLUECK', 'SCHACHT'];
  var CODE_KEY = [19, 7, 28, 3, 11, 25, 14, 30, 5, 22];
  function codeBits(fields) {
    var bits = [];
    fields.forEach(function (f) { for (var i = f[1] - 1; i >= 0; i--) bits.push((f[0] >> i) & 1); });
    return bits;
  }
  function codeSum(bits) { var s = 0; bits.forEach(function (b, i) { if (b) s = (s + i * 7 + 3) % 512; }); return s; }
  function makeCode(d) {
    var bits = codeBits([[d.level, 3], [d.diff, 2], [d.weapons, 3], [clamp(d.hp, 1, 200), 8], [clamp(d.ar, 0, 200), 8], [clamp(d.sta, 0, 200), 8], [clamp(d.pol, 0, 50), 6], [d.unlock ? 1 : 0, 1]]);
    var sum = codeSum(bits);
    bits = bits.concat(codeBits([[sum, 9]]));
    /* freie Bits hinter der Prüfsumme: Abbauhammer, Wabenwerfer (alte Codes haben hier 0) */
    bits.push(d.hammer ? 1 : 0); bits.push(d.werfer ? 1 : 0);
    while (bits.length % 5) bits.push(0);
    var out = '';
    for (var i = 0; i < bits.length; i += 5) {
      var v = 0; for (var k = 0; k < 5; k++) v = v * 2 + bits[i + k];
      out += CODE_ABC[(v ^ CODE_KEY[(i / 5) % CODE_KEY.length]) & 31];
    }
    return CODE_WORDS[sum % 8] + '-' + out.slice(0, 5) + '-' + out.slice(5);
  }
  function readCode(str) {
    var parts = String(str || '').toUpperCase().replace(/Ü/g, 'UE').replace(/[^A-Z0-9-]/g, '').split('-').filter(Boolean);
    if (parts.length < 2) return null;
    var word = parts[0], body = parts.slice(1).join('');
    if (body.length !== 10) return null;
    var bits = [];
    for (var i = 0; i < body.length; i++) {
      var v = CODE_ABC.indexOf(body[i]); if (v < 0) return null;
      v = (v ^ CODE_KEY[i % CODE_KEY.length]) & 31;
      for (var k = 4; k >= 0; k--) bits.push((v >> k) & 1);
    }
    var pos = 0;
    function take(n) { var v = 0; for (var j = 0; j < n; j++) v = v * 2 + bits[pos++]; return v; }
    var d = { level: take(3), diff: take(2), weapons: take(3), hp: take(8), ar: take(8), sta: take(8), pol: take(6), unlock: !!take(1) };
    var sum = take(9);
    if (codeSum(bits.slice(0, 39)) !== sum || CODE_WORDS[sum % 8] !== word) return null;
    if (d.hp < 1 || d.hp > 200 || d.ar > 200 || d.sta > 200) return null;
    d.hammer = !!bits[48]; d.werfer = !!bits[49];
    return d;
  }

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

  /* ------------------------------------------------------------------ Das Spiel */
  function legendWasp(t) { return function (g, s) { g.scale(s / 64, s / 64); drawWasp(g, t, { wing: 1, blink: true }); }; }
  MBArcade.register({
    id: 'boom',
    title: 'BOOM 2026',
    duration: 0,
    multiTouch: true,
    ownPause: true,
    /* Endbildschirm: „Nochmal spielen“ führt ins Hauptmenü, dazu direkt neu einfahren */
    againLabel: 'Hauptmenü',
    endActions: [{ label: 'Sohle neu starten', arg: 'restart' }],
    startText: 'Die Wespen haben die alte Zeche übernommen. Du fährst als Kumpel mit Grubenhelm ein. Am PC mit Maus und WASD, am Handy quer halten. Ton an für die volle Dröhnung!',
    help: {
      legend: [],
      controls: [
        { icons: ['kbd:WASD'], text: 'Laufen und seitlich gehen (Shift = langsam gehen, im Menü auf Sprinten umstellbar)', kb: true },
        { icons: ['kbd:Maus'], text: 'Umsehen und zielen (ins Bild klicken fängt die Maus). Ohne Maus: Pfeiltasten', kb: true },
        { icons: ['kbd:Klick', 'kbd:Strg'], text: 'Schießen', kb: true },
        { icons: ['kbd:E', 'kbd:Leertaste'], text: 'Benutzen: Türen, Schalter, verdächtige Wände', kb: true },
        { icons: ['kbd:1', 'kbd:5'], text: 'Waffe wählen (auch Mausrad oder Q). Taste 1 wechselt zwischen Faust und Abbauhammer, falls du ihn gefunden hast', kb: true },
        { icons: ['tap'], text: 'Handy quer halten. Links Daumen-Stick zum Laufen, rechts wischen zum Umsehen, roter Knopf schießt, Hand-Knopf benutzt', touch: true },
        { icons: ['kbd:+', 'kbd:−'], text: 'Maus zu schnell oder zu langsam? Im Spiel einfach anpassen', kb: true },
        { icons: ['kbd:Tab'], text: 'Pause: Einstellungen und Gegner-Akte mit Tipps zu jedem Gegner', kb: true },
        { icons: ['kbd:M'], text: 'Grubenplan (Karte)', kb: true }
      ]
    },
    cta: { path: 'kontakt/', text: 'Auch eure Website braucht mal ordentlich Wumms? Sprich uns an.' },
    stats: function (s) {
      var tm = Math.floor(s.time / 60) + ':' + ('0' + Math.floor(s.time % 60)).slice(-2);
      /* ohne Rangliste: Überschrift und Punkte stehen schon oben, hier nur die Zahlen */
      if (s.headline) return 'Wespen ' + s.kills + '/' + s.killsTotal + ', Geheimnisse ' + s.secrets + '/' + s.secretsTotal + ', Zeit ' + tm + '.' + (s.code ? ' Dein Code für die ' + sohleName(s.lvl + 1) + ': ' + s.code : '');
      return (s.won ? 'Alles geschafft bis zur ' + sohleName(s.lvl) : 'Unter Tage geblieben auf der ' + sohleName(s.lvl)) + ' („' + DIFFS[s.diff].name + '“, gesamt ' + tm + '). Wespen ' + s.kills + '/' + s.killsTotal + ', Geheimnisse ' + s.secrets + '/' + s.secretsTotal + '.' + (s.code ? ' Dein Code für die ' + sohleName(s.lvl + 1) + ': ' + s.code : '');
    },

    mount: function (ctx) {
      var cv = document.createElement('canvas');
      cv.className = 'mb4-canvas';
      cv.setAttribute('aria-hidden', 'true');
      cv.style.touchAction = 'none';
      ctx.screen.appendChild(cv);
      var g = cv.getContext('2d');
      var lc = document.createElement('canvas'), lg = lc.getContext('2d');
      var TX = null, SP = null;
      var set = { sens: 1, invert: false, music: 0.6, sfx: 0.9, joyLeft: true, skin: 'braun', bob: false, sprint: false, autoFire: true };
      var seenLv = {}; /* Sohlen-Akte: welche Sohlen du schon betreten hast (gilt für diesen Besuch) */
      var seen = {}; /* Gegner-Akte: welche Gegner schon begegnet sind (gilt für diesen Besuch) */
      var au = makeAudio(ctx, set);
      var cssW = 0, cssH = 0, dpr = 1, W = 320, Hv = 180, hudH = 60, img = null, buf = null, zbuf = null, proj = 1;
      var raf = 0, held = {}, selfUnlock = false, locked = false, touchMode = false;
      var unlocked = { malocher: false };
      var lastStart = null; /* für „Sohle neu starten“ im Endbildschirm: { diff, lvl, kit } */
      var st = fresh();
      var L = null; /* aktuelles Level */
      var P = null; /* Spielfigur */

      function fresh() {
        return { phase: 'title', menu: 'main', sel: 0, t: 0, last: 0, on: false, paused: false, msg: [], fire: { t: 0 }, codeMsg: '', titleT: 0 };
      }
      function ensureArt() { if (!TX) { TX = makeTextures(); SP = makeSprites(); } }

      /* ---------------------------------------------------------------- Level laden */
      function loadLevel(n) {
        ensureArt();
        var lv = LEVELS[n], MW = lv.map[0].length, MH = lv.map.length, N = MW * MH;
        L = {
          n: n, lv: lv, MW: MW, MH: MH, solid: new Uint8Array(N), tex: new Array(N), door: new Array(N), zone: new Array(N),
          ftex: new Array(N), ctex: new Array(N), lampL: new Float32Array(N), cellR: new Float32Array(N), cellG: new Float32Array(N), cellB: new Float32Array(N),
          vR: new Float32Array((MW + 1) * (MH + 1)), vG: new Float32Array((MW + 1) * (MH + 1)), vB: new Float32Array((MW + 1) * (MH + 1)),
          ents: [], foes: [], items: [], decor: [], fx: [], balls: [], flow: new Int16Array(N), flowT: 0, seen: new Uint8Array(N),
          grate: new Array(N), hasGrate: false, belt: new Int8Array(N),
          /* Wasser: 0 trocken, 1 knietief, 2 tief (sperrt), 3 knietief unter Strom; wgrp = Pumpen-Gruppe; sw = Schalter (Pumpe, Sicherung) */
          water: new Uint8Array(N), wgrp: new Int8Array(N), hasWater: false, sw: {}, elecOn: false, lowering: [], rockets: [], tongues: [],
          boss: null, bossDef: lv.boss || null,
          kills: 0, killsTotal: 0, itemsGot: 0, itemsTotal: 0, secrets: 0, secretsTotal: 0, time: 0, exitOn: false, alarmT: 0
        };
        st.mapOpen = false;
        var posters = 0, lamps = [], PS = lv.posters || [0, 1, 2, 3, 4];
        var pumpAt = {}; (lv.pumps || []).forEach(function (pp) { pumpAt[pp[1] * MW + pp[0]] = pp[2]; });
        function wallish(ch, self) { return WALLS.indexOf(ch) >= 0 || ch === self; }
        for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
          var i = y * MW + x, c = lv.map[y][x], zc = lv.zone[y][x], z = (lv.zones && lv.zones[zc]) || ZONES[zc] || ZONES.r;
          if (lv.water) {
            var wc = lv.water[y][x];
            if (wc === '~') L.water[i] = 1; else if (wc === 'e') { L.water[i] = 3; L.elecOn = true; } else if (wc >= '1' && wc <= '9') { L.water[i] = 2; L.wgrp[i] = +wc; }
            if (L.water[i]) L.hasWater = true;
          }
          L.zone[i] = z; L.ftex[i] = TX.flats[z.floor]; L.ctex[i] = TX.flats[z.ceil];
          if (WALLS.indexOf(c) >= 0) {
            L.solid[i] = 1;
            L.tex[i] = c === 'P' ? TX.posters[PS[posters++ % PS.length]] : TX[c];
            if (c === 'X') L.exitCell = i;
            if (c === 'N') L.sw[i] = { kind: 'pump', group: pumpAt[i] || 1, on: false };
            if (c === 'O') L.sw[i] = { kind: 'fuse', on: true };
          } else if (c === 'I') {
            /* Gitterzaun: durchsichtige Fläche in Feldmitte, sperrt den Weg, aber nicht Sicht und Schüsse */
            var ghz = (WALLS + 'I').indexOf(lv.map[y][x - 1]) >= 0 && (WALLS + 'I').indexOf(lv.map[y][x + 1]) >= 0;
            L.grate[i] = { hz: ghz, tex: TX.I }; L.hasGrate = true;
          } else if (BELTS.indexOf(c) >= 0) {
            /* Förderband: 1 → 2 ← 3 ↓ 4 ↑ */
            L.belt[i] = BELTS.indexOf(c) + 1; L.ftex[i] = TX.flats.band;
          } else if (DOORS.indexOf(c) >= 0) {
            /* nebeneinanderliegende gleiche Türen (Krötentor, 3 breit) gelten füreinander als Wand */
            var hz = wallish(lv.map[y][x - 1], c) && wallish(lv.map[y][x + 1], c);
            var side = hz ? lv.map[y][x - 1] : lv.map[y - 1][x];
            if (side === c) side = '#';
            var d = { x: x, y: y, i: i, kind: c, hz: hz, open: 0, state: 0, timer: 0, tex: c === 'S' ? (TX.secret[side] || TX.secret.B) : TX[c], jamb: c === 'S' ? (TX[side] || TX.B) : c === 'Q' ? TX['#'] : TX.J, found: false };
            /* Gittertor steht offen, bis der Bosskampf beginnt */
            if (c === '!') { d.open = 1; d.state = 1; }
            L.door[i] = d;
            if (c === 'S') L.secretsTotal++;
          } else {
            var ch = c;
            if (ch === 'p') { P = newPlayer(x + 0.5, y + 0.5); }
            else if (ch === '9') { if (st.diff >= 2) { L.foes.push(newFoe(8, x + 0.5, y + 0.5)); L.killsTotal++; } }
            else if (FOES[ch]) { L.foes.push(newFoe(isNaN(+ch) ? ch : +ch, x + 0.5, y + 0.5)); L.killsTotal++; }
            else if (ITEMS[ch]) {
              var it0 = { k: ch, x: x + 0.5, y: y + 0.5, t: Math.random() * 6 };
              /* Currywurst im Bossraum: bekommt beim Bosskampf einen Käfig */
              if (L.bossDef && ch === 'q' && Math.hypot(it0.x - L.bossDef.x, it0.y - L.bossDef.y) < 0.8) it0.boss = true;
              L.items.push(it0); L.itemsTotal++;
            }
            else if (DECOR[ch]) {
              var dd = DECOR[ch];
              L.decor.push({ k: ch, x: x + 0.5, y: y + 0.5, d: dd, hp: dd.barrel ? 20 : 0, boom: -1 });
              if (dd.light) lamps.push([x, y]);
            }
          }
        }
        /* Andere Wandfarbe in einem Bereich: retex = [x0, y0, x1, y1, Wandzeichen, Textur] */
        (lv.retex || []).forEach(function (r) {
          for (var ry = r[1]; ry <= r[3]; ry++) for (var rx = r[0]; rx <= r[2]; rx++) { var ri = ry * MW + rx; if (L.solid[ri] && lv.map[ry][rx] === r[4]) L.tex[ri] = TX[r[5]]; }
        });
        /* Flutschotte: Stahltüren vor tiefem Wasser, gehen erst auf, wenn die Pumpe ihrer Gruppe gelaufen ist */
        (lv.flood || []).forEach(function (fp) {
          var fx = fp[0], fy = fp[1], fi = fy * MW + fx;
          function blk(xx, yy) { var ch = lv.map[yy][xx]; return WALLS.indexOf(ch) >= 0 || (lv.flood || []).some(function (q) { return q[0] === xx && q[1] === yy; }); }
          var fhz = blk(fx - 1, fy) && blk(fx + 1, fy);
          L.door[fi] = { x: fx, y: fy, i: fi, kind: 'F', group: L.wgrp[fi] || fp[2] || 1, hz: fhz, open: 0, state: 0, timer: 0, tex: TX.F, jamb: TX.J, found: false };
        });
        lamps.forEach(function (l) { addLamp(l[0], l[1]); });
        L.lightT = 0;
        computeFlow();
      }
      /* Hinterhalt: nach dem Aufheben brechen Wandnischen auf und Gegner kommen heraus (cells = [x, y, Gegner, Nachbarfeld dx, dy]) */
      function springAmbush(am) {
        L.ambushed = true;
        am.cells.forEach(function (c, n) {
          var x = c[0], y = c[1], i = y * L.MW + x, j = (y + c[4]) * L.MW + x + c[3];
          L.solid[i] = 0; L.tex[i] = null; L.zone[i] = L.zone[j]; L.ftex[i] = L.ftex[j]; L.ctex[i] = L.ctex[j]; L.lampL[i] = L.lampL[j]; L.seen[i] = 1;
          var f = newFoe(c[2], x + 0.5, y + 0.5); f.z = f.d.z; L.foes.push(f); L.killsTotal++;
          wake(f, 0.35 + n * 0.15);
          for (var k = 0; k < 5; k++) addFx('puff', x + 0.5 + rnd(-0.4, 0.4) + c[3] * 0.5, y + 0.5 + rnd(-0.4, 0.4) + c[4] * 0.5, rnd(0.1, 0.8), 0.6);
        });
        computeFlow();
        au.gate(); if (!ctx.reduce) { ctx.fx.shake(0.6, 6); }
        msg(am.msg || 'Hinterhalt!', '#FF7A6B'); quip('HINTERHALT!', '#FF5A4C');
      }
      function addLamp(lx, ly) {
        for (var y = Math.max(0, ly - 5); y <= Math.min(L.MH - 1, ly + 5); y++) for (var x = Math.max(0, lx - 5); x <= Math.min(L.MW - 1, lx + 5); x++) {
          var d = Math.hypot(x - lx, y - ly);
          if (d < 4.5 && los(lx + 0.5, ly + 0.5, x + 0.5, y + 0.5, true)) L.lampL[y * L.MW + x] += 0.85 * Math.pow(1 - d / 4.5, 1.4);
        }
      }
      /* Ausrüstung, die man in die nächste Sohle mitnimmt (Grubenmarken und Berserker nicht) */
      function kitOf(p) { return { has: p.has.slice(), sta: p.ammo.sta, pol: p.ammo.pol, wab: p.ammo.wab, hp: Math.max(1, Math.round(p.hp)), ar: Math.round(p.ar), lamp: p.lamp, wp: p.want }; }
      function applyKit(k) {
        if (!k) return;
        P.has = k.has.slice(); while (P.has.length < WEAPONS.length) P.has.push(false);
        P.ammo.sta = k.sta; P.ammo.pol = k.pol; P.ammo.wab = k.wab || 0; P.hp = k.hp; P.ar = k.ar; P.lamp = !!k.lamp;
        /* die Waffe, die man zuletzt in der Hand hatte, bleibt in der Hand */
        var w = k.wp >= 0 && P.has[k.wp] ? k.wp : P.has[1] ? 1 : 0; P.wp = P.want = w;
      }
      /* Grundausstattung einer Sohle (wie bei Serious Sam): Waffen der früheren Sohlen hat man hier mindestens, Munition mindestens so viel */
      function applyMinKit(m) {
        if (!m) return;
        m.has.forEach(function (h, i) { if (h) P.has[i] = true; });
        P.ammo.sta = Math.max(P.ammo.sta, m.sta || 0); P.ammo.pol = Math.max(P.ammo.pol, m.pol || 0);
      }
      function newPlayer(x, y) {
        return { x: x, y: y, a: -PI / 2, pitch: 0, hp: 100, ar: 0, ammo: { sta: 50, pol: 0, wab: 0 }, has: [true, true, false, false, false, false], wp: 1, want: 1, lower: 0, spin: 0, spinA: 0,
          anim: 0, cool: 0, flash: 0, bob: 0, bobAmt: 0, keys: {}, lamp: false, berserk: 0, hurtT: 0, hurtDir: 0, grin: 0, pickT: 0, dead: false, deadT: 0,
          vx: 0, vy: 0, kick: 0, spreadT: 0, painFace: 0, ouch: false, holdT: 0, smirk: 0, shots: 0, hits: 0, dmgTaken: 0, look: 0, lookT: 0, heartT: 0, reload: 0, rageT: 0 };
      }
      function newFoe(type, x, y) {
        var d = FOES[type];
        return { type: type, d: d, key: d.key, x: x, y: y, hp: d.hp * (DIFFS[st.diff].hp || 1), hp0: d.hp * (DIFFS[st.diff].hp || 1), state: 'idle', t: 0, cool: rnd(0.5, 1.5), atkT: 0, painT: 0, dieT: 0,
          z: d.hangZ || d.z, hang: !!d.hangZ, phase: Math.random() * TAU, sightT: Math.random() * 0.3, vx: 0, vy: 0, beepT: 0, dead: false, screamed: false, strafe: Math.random() < 0.5 ? 1 : -1, strafeT: rnd(1, 2.5), wake: 0 };
      }

      /* ---------------------------------------------------------------- Welt-Abfragen */
      function cellSolid(x, y, self) {
        if (x < 0 || y < 0 || x >= L.MW || y >= L.MH) return true;
        var i = y * L.MW + x;
        if (L.solid[i] || L.grate[i]) return true;
        /* tiefes Wasser sperrt alle, die nicht fliegen oder schwimmen; Schwimmer bleiben im Wasser */
        var sd = self && self.d;
        if (L.water[i] === 2 && !(sd && (sd.fly || sd.swim))) return true;
        if (sd && sd.swim && !L.water[i]) return true;
        var d = L.door[i];
        if (d) return d.open < 0.92;
        return false;
      }
      /* Sichtlinie (Wände und geschlossene Türteile blockieren) */
      function los(x0, y0, x1, y1, ignoreDoors) {
        var dx = x1 - x0, dy = y1 - y0, dist = Math.hypot(dx, dy);
        if (dist < 0.01) return true;
        var h = ray(x0, y0, dx / dist, dy / dist, ignoreDoors);
        return h.dist >= dist - 0.05;
      }
      /* Einfacher Strahl für Treffer und Sicht: liefert Abstand bis zur Wand */
      var RH = { dist: 0, x: 0, y: 0, door: null };
      function ray(px, py, rdx, rdy, ignoreDoors) {
        var mx = Math.floor(px), my = Math.floor(py);
        var ddx = Math.abs(1 / (rdx || 1e-9)), ddy = Math.abs(1 / (rdy || 1e-9));
        var sx = rdx < 0 ? -1 : 1, sy = rdy < 0 ? -1 : 1;
        var sdx = rdx < 0 ? (px - mx) * ddx : (mx + 1 - px) * ddx, sdy = rdy < 0 ? (py - my) * ddy : (my + 1 - py) * ddy;
        var side = 0, guard = 0;
        RH.door = null;
        while (guard++ < 200) {
          if (sdx < sdy) { sdx += ddx; mx += sx; side = 0; } else { sdy += ddy; my += sy; side = 1; }
          if (mx < 0 || my < 0 || mx >= L.MW || my >= L.MH) break;
          var i = my * L.MW + mx;
          if (L.solid[i]) { var dist = side === 0 ? sdx - ddx : sdy - ddy; RH.dist = dist; RH.x = px + rdx * dist; RH.y = py + rdy * dist; return RH; }
          var d = L.door[i];
          if (d && !ignoreDoors) {
            var t, hx;
            if (d.hz) { t = (my + 0.5 - py) / (rdy || 1e-9); hx = px + rdx * t; if (t > 0 && Math.floor(hx) === mx && hx - mx >= d.open) { RH.dist = t; RH.x = hx; RH.y = my + 0.5; RH.door = d; return RH; } }
            else { t = (mx + 0.5 - px) / (rdx || 1e-9); hx = py + rdy * t; if (t > 0 && Math.floor(hx) === my && hx - my >= d.open) { RH.dist = t; RH.x = mx + 0.5; RH.y = hx; RH.door = d; return RH; } }
          }
        }
        RH.dist = 99; RH.x = px + rdx * 99; RH.y = py + rdy * 99;
        return RH;
      }
      /* Kreis gegen Raster bewegen, an Wänden entlanggleiten */
      function blockedAt(x, y, r, self) {
        var x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
        for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) if (cellSolid(cx, cy, self)) {
          var nx = clamp(x, cx, cx + 1), ny = clamp(y, cy, cy + 1);
          if ((x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r) return true;
        }
        for (var k = 0; k < L.decor.length; k++) { var o = L.decor[k]; if (o.d.block && !o.gone && (x - o.x) * (x - o.x) + (y - o.y) * (y - o.y) < (r + o.d.r) * (r + o.d.r)) return true; }
        if (self !== P && !P.dead && (x - P.x) * (x - P.x) + (y - P.y) * (y - P.y) < (r + 0.28) * (r + 0.28)) return true;
        for (var j = 0; j < L.foes.length; j++) { var f = L.foes[j]; if (f === self || f.dead || f.state === 'dying') continue; var rr = r + f.d.r * 0.8; if ((x - f.x) * (x - f.x) + (y - f.y) * (y - f.y) < rr * rr) return true; }
        return false;
      }
      function move(e, dx, dy, r) {
        var moved = false;
        if (!blockedAt(e.x + dx, e.y, r, e)) { e.x += dx; moved = true; }
        if (!blockedAt(e.x, e.y + dy, r, e)) { e.y += dy; moved = true; }
        return moved;
      }
      /* Wegekarte: Breitensuche vom Spieler aus (Türen zählen als begehbar, rote/geheime nur offen) */
      function computeFlow() {
        var N = L.MW * L.MH, q = new Int32Array(N), h = 0, t = 0;
        L.flow.fill(-1);
        var s = Math.floor(P.y) * L.MW + Math.floor(P.x);
        L.flow[s] = 0; q[t++] = s;
        while (h < t) {
          var i = q[h++], x = i % L.MW, y = (i - x) / L.MW, nd = L.flow[i] + 1;
          if (nd > 60) continue;
          for (var k = 0; k < 4; k++) {
            var nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
            if (nx < 0 || ny < 0 || nx >= L.MW || ny >= L.MH) continue;
            var j = ny * L.MW + nx;
            if (L.flow[j] >= 0 || L.solid[j] || L.grate[j] || L.water[j] === 2) continue;
            var d = L.door[j];
            if (d && d.kind !== 'D' && d.open < 0.9) continue;
            L.flow[j] = nd; q[t++] = j;
          }
        }
      }

      /* ---------------------------------------------------------------- Meldungen und Juice */
      function msg(text, color) { st.msg.unshift({ text: text, t: 0, c: color || '#F2E9D0' }); if (st.msg.length > 4) st.msg.length = 4; }
      function quip(text, color) { ctx.fx.text(cssW / 2, (cssH - hudH) * 0.32, text, color || '#FDC506', Math.min(30, cssW / 18)); }
      function spatial(x, y) {
        var dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy);
        var rel = angNorm(Math.atan2(dy, dx) - P.a);
        return { pan: Math.sin(rel) * 0.8, vol: clamp(1.15 - d / 16, 0.05, 1), d: d };
      }

      /* ---------------------------------------------------------------- Türen, Schalter, Geheimnisse */
      function openDoor(d, byFoe, byScript) {
        /* Krötentor und Gittertor bewegt nur der Bosskampf */
        if (d.kind === 'F' && !byScript) { if (!byFoe && st.lockMsgT <= 0) { msg('Flutschott! Dahinter steht das Wasser bis unter die Decke. Erst abpumpen.', '#7FD3FF'); au.locked(); st.lockMsgT = 1.6; } return false; }
        if ((d.kind === 'Q' || d.kind === '!') && !byScript) { if (!byFoe && d.kind === '!' && st.lockMsgT <= 0) { msg('Das Gitter rührt sich nicht.', '#FF7A6B'); au.locked(); st.lockMsgT = 1.2; } return false; }
        if (d.state === 1 || d.open > 0.95) { d.timer = 4; return true; }
        var need = d.kind === 'R' ? 'red' : d.kind === 'Y' ? 'yellow' : d.kind === '+' ? 'blue' : null;
        if (need && !P.keys[need]) { if (!byFoe) { if (st.lockMsgT <= 0) { msg('Du brauchst die ' + ({ red: 'rote', yellow: 'gelbe', blue: 'blaue' })[need] + ' Grubenmarke.', '#FF7A6B'); au.locked(); st.lockMsgT = 1.2; } } return false; }
        if (d.kind === 'S' && byFoe) return false;
        d.state = 1; d.timer = 4;
        var sp = spatial(d.x + 0.5, d.y + 0.5); au.door(sp.pan, sp.vol);
        if (d.kind === 'S' && !d.found) { d.found = true; L.secrets++; addScore(1000); msg('Geheimnis ' + L.secrets + ' von ' + L.secretsTotal + ' gefunden (+1000)', '#7CFF8A'); au.secret(); quip('GEHEIMNIS ENTDECKT!', '#7CFF8A'); }
        return true;
      }
      function useAction() {
        var ux = P.x + Math.cos(P.a) * 1.0, uy = P.y + Math.sin(P.a) * 1.0;
        var h = ray(P.x, P.y, Math.cos(P.a), Math.sin(P.a), true);
        var hitI = -1;
        if (h.dist < 1.6) { var bx = Math.floor(h.x + Math.cos(P.a) * 0.01), by = Math.floor(h.y + Math.sin(P.a) * 0.01); hitI = by * L.MW + bx; }
        /* Tür direkt vor dir (auch offene Türen zählen nicht) */
        var cx = Math.floor(ux), cy = Math.floor(uy), ci = cy * L.MW + cx;
        if (L.door[ci]) { openDoor(L.door[ci]); return; }
        var ci2 = Math.floor(P.y + Math.sin(P.a) * 0.6) * L.MW + Math.floor(P.x + Math.cos(P.a) * 0.6);
        if (L.door[ci2]) { openDoor(L.door[ci2]); return; }
        if (hitI >= 0 && hitI === L.exitCell) { exitLevel(); return; }
        if (hitI >= 0 && L.sw[hitI]) { useSwitch(hitI, L.sw[hitI]); return; }
        if (hitI >= 0) { au.empty(); }
      }
      /* Schalter: Pumpe senkt das tiefe Wasser ihrer Gruppe (dauert ein paar Sekunden), Sicherung nimmt den Strom aus dem Wasser */
      function useSwitch(i, sw) {
        if (sw.kind === 'pump') {
          if (sw.on) { msg('Die Pumpe läuft schon.'); au.empty(); return; }
          sw.on = true; L.tex[i] = TX.N2; au.lever(); au.pump();
          L.lowering.push({ group: sw.group, t: 0 });
          msg('Pumpe läuft! Irgendwo sinkt das Wasser …', '#7FD3FF'); quip('PUMPE AN!', '#7FD3FF');
          if (!ctx.reduce) ctx.fx.shake(0.4, 3);
        } else if (sw.kind === 'fuse') {
          if (!sw.on) { msg('Die Sicherung ist schon raus.'); au.empty(); return; }
          sw.on = false; L.tex[i] = TX.O2; L.elecOn = false; au.lever(); au.powerDown();
          msg('Sicherung raus! Der Strom im Wasser ist weg.', '#7FD3FF'); quip('STROM AUS!', '#7FD3FF');
        }
      }
      function exitLevel() {
        if (L.exitOn) return;
        L.exitOn = true; L.tex[L.exitCell] = TX.X2; au.lever();
        msg(L.lv.exit || 'Förderkorb fährt hoch …', '#FDC506');
        st.exitT = 1.4;
      }

      /* ---------------------------------------------------------------- Punkte */
      function addScore(n) { st.score += n; ctx.setScore(Math.round(st.score * DIFFS[st.diff].mult)); }

      /* ---------------------------------------------------------------- Spieler */
      function damagePlayer(n, fromX, fromY) {
        if (P.dead || st.phase !== 'play') return;
        n = Math.round(n * DIFFS[st.diff].dmg);
        if (n <= 0) return;
        var save = P.ar > 0 ? Math.min(P.ar, Math.floor(n / 3)) : 0;
        P.ar -= save; n -= save;
        P.hp -= n; P.dmgTaken += n;
        P.hurtT = Math.min(1, 0.35 + n / 30);
        P.painFace = 0.5; P.ouch = n >= 20;
        if (fromX !== undefined) { var rel = angNorm(Math.atan2(fromY - P.y, fromX - P.x) - P.a); P.hurtDir = rel; P.look = clamp(rel * 1.5, -1, 1); P.lookT = 1; }
        au.hurt(n >= 20);
        if (n >= 15 && !ctx.reduce) ctx.fx.shake(0.18, 5);
        if (P.hp <= 0) { P.hp = 0; die(); }
        else if (n >= 25 && Math.random() < 0.4) quip(pick(QUIPS_HURT), '#FF7A6B');
      }
      function die() {
        P.dead = true; P.deadT = 0; st.phase = 'dead';
        au.die(); au.music('off');
        releaseMouse();
        st.deadLine = P.squash || P.squashHit ? pick(QUIPS_SQUASH) : pick(QUIPS_DEAD);
        if (!ctx.reduce) { ctx.fx.flash('229,50,45', 0.7); ctx.fx.shake(0.4, 8); }
      }
      function giveItem(it) {
        var k = ITEMS[it.k], used = false;
        if (k.hp) { var lim = k.hp[1]; if (P.hp < lim) { P.hp = Math.min(lim, P.hp + k.hp[0]); used = true; } }
        if (k.ar) { var lim2 = k.ar[1]; if (P.ar < lim2) { P.ar = Math.min(lim2, P.ar + k.ar[0]); used = true; } }
        /* Currywurst im Käfig: erst nach dem Bosskampf */
        if (it.cage) return false;
        if (k.ammo) { var t = k.ammo[0], amt = k.ammo[1] * (k.fixed ? 1 : DIFFS[st.diff].ammo); if (P.ammo[t] < MAXAMMO[t]) { P.ammo[t] = Math.min(MAXAMMO[t], P.ammo[t] + amt); used = true; } }
        if (k.weapon !== undefined && !P.has[k.weapon]) {
          P.has[k.weapon] = true; used = true; P.grin = 1.6; P.want = k.weapon; au.weapon();
          if (!ctx.reduce) ctx.fx.flash('253,197,6', 0.35);
          quip(WEAPONS[k.weapon].name.toUpperCase() + '!', '#FDC506');
        } else if (k.weapon !== undefined && used) { /* nur Munition */ }
        if (k.berserk) { P.berserk = 1; P.rageT = 20; used = true; P.want = 0; au.gong(); if (!ctx.reduce) ctx.fx.flash('229,50,45', 0.6); quip('BERSERKER!', '#FF5A4C'); }
        if (k.lamp) { P.lamp = true; used = true; }
        if (k.key) { P.keys[k.key] = true; used = true; au.keyGet(); if (LEVELS[L.n].ambush && LEVELS[L.n].ambush.key === k.key && !L.ambushed) springAmbush(LEVELS[L.n].ambush); }
        if (k.pts) addScore(k.pts);
        if (!used) return false;
        msg(k.msg);
        if (k.weapon === undefined && !k.key) { if (k.ar) au.armor(); else au.pickup(); }
        P.pickT = 0.25;
        if (!it.dropped) L.itemsGot++;
        return true;
      }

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

      /* ---------------------------------------------------------------- Größe */
      function layout() {
        var r = cv.getBoundingClientRect();
        if (!r.width || !r.height) return;
        cssW = r.width; cssH = r.height;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
        hudH = Math.round(clamp(cssH * 0.13, 44, 84));
        var vh = cssH - hudH;
        W = Math.round(clamp(cssW / (cssW > 900 ? 3 : 2.6), 200, 440));
        Hv = Math.max(100, Math.round(W * vh / cssW));
        lc.width = W; lc.height = Hv;
        img = lg.createImageData(W, Hv); buf = new Uint32Array(img.data.buffer); zbuf = new Float32Array(W); pdep = new Float32Array(W * Hv);
        grates = []; for (var gx = 0; gx < W; gx++) grates.push([]);
        proj = (W / 2) / 0.66;
        coneX = new Float32Array(W);
        for (var x = 0; x < W; x++) { var cx = (x - W / 2) / (W * 0.56); coneX[x] = cx * cx; }
      }
      var coneX = null, pdep = null, grates = [];

      /* ---------------------------------------------------------------- Licht je Feld (jedes Bild neu: Flackern, Alarm, Mündungsfeuer) */
      function updateLight() {
        var MW = L.MW, MH = L.MH, t = st.t, fl = st.lightFlash > 0 ? st.lightFlash * 3 : 0;
        var flick = Math.sin(t * 31) > 0.93 || Math.sin(t * 7.3) > 0.985 ? 0.45 : 1;
        var alarm = 0.55 + 0.45 * Math.max(0, Math.sin(t * 3.6));
        for (var i = 0; i < MW * MH; i++) {
          if (L.solid[i]) { L.cellR[i] = L.cellG[i] = L.cellB[i] = -1; continue; }
          var z = L.zone[i], m = z.flicker ? flick : z.alarm ? alarm : 1, b = z.light * m, lp = L.lampL[i];
          var x = i % MW, y = (i - x) / MW, add = 0;
          if (fl) { var d = Math.hypot(x + 0.5 - P.x, y + 0.5 - P.y); if (d < 6) add = fl * (1 - d / 6); }
          /* Strom im Wasser: bläuliches Flackern */
          var el = L.elecOn && L.water[i] === 3 ? (Math.sin(t * 40 + x * 3.1) > 0.2 ? 0.35 : 0.12) : 0;
          L.cellR[i] = b * z.tint[0] + lp * 1.1 + add + el * 0.3; L.cellG[i] = b * z.tint[1] + lp * 0.92 + add * 0.85 + el * 0.75; L.cellB[i] = b * z.tint[2] + lp * 0.65 + add * 0.5 + el;
        }
        var VW = MW + 1;
        for (var vy = 0; vy <= MH; vy++) for (var vx = 0; vx <= MW; vx++) {
          var sr = 0, sg = 0, sb = 0, n = 0;
          for (var k = 0; k < 4; k++) {
            var cx = vx - 1 + (k & 1), cy = vy - 1 + (k >> 1);
            if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) continue;
            var j = cy * MW + cx; if (L.cellR[j] < 0) continue;
            sr += L.cellR[j]; sg += L.cellG[j]; sb += L.cellB[j]; n++;
          }
          var vi = vy * VW + vx;
          if (n) { L.vR[vi] = sr / n; L.vG[vi] = sg / n; L.vB[vi] = sb / n; } else { L.vR[vi] = L.vG[vi] = L.vB[vi] = 0; }
        }
      }
      var LT = [0, 0, 0];
      function lightAt(x, y) {
        var VW = L.MW + 1, ix = Math.floor(x), iy = Math.floor(y);
        if (ix < 0 || iy < 0 || ix >= L.MW || iy >= L.MH) { LT[0] = LT[1] = LT[2] = 0; return LT; }
        var fx = x - ix, fy = y - iy, i0 = iy * VW + ix, i1 = i0 + 1, i2 = i0 + VW, i3 = i2 + 1;
        var a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
        LT[0] = L.vR[i0] * a + L.vR[i1] * b + L.vR[i2] * c + L.vR[i3] * d;
        LT[1] = L.vG[i0] * a + L.vG[i1] * b + L.vG[i2] * c + L.vG[i3] * d;
        LT[2] = L.vB[i0] * a + L.vB[i1] * b + L.vB[i2] * c + L.vB[i3] * d;
        return LT;
      }
      /* Helmlampe: breiter Lichtkegel, reicht ~16 Felder weit, dazu etwas Streulicht in der Nähe (2.36.3: mehr Sicht, aber nicht greller) */
      function lampDist(d) { return P.lamp ? 1.05 * Math.pow(clamp(1 - d / 16, 0, 1), 0.95) + 0.12 * clamp(1 - d / 6, 0, 1) : 0.35 * clamp(1 - d / 3, 0, 1); }
      function shade(c, r, g2, b) {
        var R = (c & 255) * r, G = ((c >> 8) & 255) * g2, B = ((c >> 16) & 255) * b;
        return 0xff000000 | ((B > 255 ? 255 : B) << 16) | ((G > 255 ? 255 : G) << 8) | (R > 255 ? 255 : R);
      }

      /* ---------------------------------------------------------------- 3D-Bild */
      function render3D() {
        var dirX = Math.cos(P.a), dirY = Math.sin(P.a), K = 0.66, plX = -dirY * K, plY = dirX * K;
        var bobY = ctx.reduce || !set.bob ? 0 : Math.sin(P.bob * 2) * 1.3 * P.bobAmt * (W / 320);
        var dead = P.dead ? Math.min(1, P.deadT / 0.8) : 0;
        var hor = Hv / 2 + P.pitch + bobY + dead * Hv * 0.22;
        st.hor = hor;
        var MW = L.MW, MH = L.MH, VW = MW + 1, vR = L.vR, vG = L.vG, vB = L.vB, fallback = TX.flats.fels;
        var rx0 = dirX - plX, ry0 = dirY - plY, rx1 = dirX + plX, ry1 = dirY + plY;
        var coneYk = Hv * 0.72;
        /* Boden und Decke */
        for (var y = 0; y < Hv; y++) {
          var p = y + 0.5 - hor, row = y * W;
          if (Math.abs(p) < 0.6) { for (var xx = 0; xx < W; xx++) buf[row + xx] = 0xff000000; continue; }
          var isF = p > 0, rd = (0.5 * proj) / Math.abs(p);
          var stx = rd * (rx1 - rx0) / W, sty = rd * (ry1 - ry0) / W, fx = P.x + rd * rx0, fy = P.y + rd * ry0;
          var fog = 1 / (1 + rd * 0.06), ld = lampDist(rd) * (isF ? 1 : 0.8);
          var cy2 = (y - hor) / coneYk, cyy = cy2 * cy2;
          for (var x = 0; x < W; x++, fx += stx, fy += sty) {
            var ix = fx | 0, iy = fy | 0;
            if (fx < 0 || fy < 0 || ix >= MW || iy >= MH) { buf[row + x] = 0xff000000; continue; }
            var i = iy * MW + ix, tex = (isF ? L.ftex[i] : L.ctex[i]) || fallback, bt = isF ? L.belt[i] : 0, c;
            if (bt) {
              /* Förderband: Querleisten wandern in Laufrichtung (bei ← → wird die Textur quer gelesen) */
              var bu = fx - ix, bv = fy - iy, bo = (st.t * BELT_SPEED) % 1;
              if (bt === 1) bu = bu - bo; else if (bt === 2) bu = bu + bo; else if (bt === 3) bv = bv - bo; else bv = bv + bo;
              bu -= Math.floor(bu); bv -= Math.floor(bv);
              c = bt <= 2 ? tex[((bv * 64) | 0) + ((bu * 64) | 0) * 64] : tex[((bv * 64) | 0) * 64 + ((bu * 64) | 0)];
            } else if (isF && L.water[i]) {
              /* Wasser: Wellen verschieben die Textur, tiefes Wasser ist dunkel (beim Abpumpen gemischt), unter Strom blitzt es */
              var wt = L.water[i], wtex = TX.flats.wasser;
              if (wt === 2) { var lk = L.lowK ? L.lowK[L.wgrp[i]] : 0; wtex = lk && (((x * 7 + y * 13) & 15) / 16) < lk ? TX.flats.wasser : TX.flats.tief; }
              var wu = fx - ix + Math.sin(fy * 5 + st.t * 1.8) * 0.07, wv = fy - iy + Math.sin(fx * 4 + st.t * 1.3) * 0.07;
              wu -= Math.floor(wu); wv -= Math.floor(wv);
              c = wtex[((wv * 64) | 0) * 64 + ((wu * 64) | 0)];
              if (wt === 3 && L.elecOn && Math.random() < 0.008) c = 0xfffff0c0;
            } else c = tex[(((fy - iy) * 64) | 0) * 64 + (((fx - ix) * 64) | 0)];
            var ffx = fx - ix, ffy = fy - iy, v0 = iy * VW + ix, a = (1 - ffx) * (1 - ffy), b = ffx * (1 - ffy), cc = (1 - ffx) * ffy, d = ffx * ffy;
            var lr = vR[v0] * a + vR[v0 + 1] * b + vR[v0 + VW] * cc + vR[v0 + VW + 1] * d;
            var lgg = vG[v0] * a + vG[v0 + 1] * b + vG[v0 + VW] * cc + vG[v0 + VW + 1] * d;
            var lb = vB[v0] * a + vB[v0 + 1] * b + vB[v0 + VW] * cc + vB[v0 + VW + 1] * d;
            var cone = 1.25 - Math.sqrt(coneX[x] + cyy); cone = cone < 0 ? 0 : cone > 1 ? 1 : cone;
            var lamp = cone * ld;
            buf[row + x] = shade(c, lr * fog + lamp, lgg * fog + lamp * 0.95, lb * fog + lamp * 0.82);
          }
        }
        /* Wände */
        for (var x2 = 0; x2 < W; x2++) {
          var cam = 2 * x2 / W - 1, rdx = dirX + plX * cam, rdy = dirY + plY * cam;
          var mx = Math.floor(P.x), my = Math.floor(P.y);
          var ddx = Math.abs(1 / (rdx || 1e-9)), ddy = Math.abs(1 / (rdy || 1e-9));
          var sx = rdx < 0 ? -1 : 1, sy = rdy < 0 ? -1 : 1;
          var sdx = rdx < 0 ? (P.x - mx) * ddx : (mx + 1 - P.x) * ddx, sdy = rdy < 0 ? (P.y - my) * ddy : (my + 1 - P.y) * ddy;
          var side = 0, hit = false, dist = 30, tex2 = null, u = 0, prevDoor = null, guard = 0, hx = 0, hy = 0, gl = grates[x2];
          gl.length = 0;
          while (guard++ < 128) {
            if (sdx < sdy) { sdx += ddx; mx += sx; side = 0; } else { sdy += ddy; my += sy; side = 1; }
            if (mx < 0 || my < 0 || mx >= MW || my >= MH) break;
            var ci = my * MW + mx;
            L.seen[ci] = 1;
            if (L.solid[ci]) {
              dist = side === 0 ? sdx - ddx : sdy - ddy;
              var wx = side === 0 ? P.y + dist * rdy : P.x + dist * rdx; wx -= Math.floor(wx);
              u = wx; if ((side === 0 && rdx < 0) || (side === 1 && rdy > 0)) u = 1 - u;
              tex2 = prevDoor ? prevDoor.jamb : L.tex[ci];
              hx = P.x + rdx * (dist - 0.02); hy = P.y + rdy * (dist - 0.02);
              hit = true; break;
            }
            var gr = L.grate[ci];
            if (gr && gl.length < 4) {
              /* Gitter: Schnittpunkt merken und weiterlaufen (wird nach den Sprites gezeichnet) */
              var gt, gh;
              if (gr.hz) { gt = (my + 0.5 - P.y) / rdy; gh = P.x + rdx * gt; if (gt > 0 && Math.floor(gh) === mx) gl.push({ d: gt, u: gh - mx, hx: gh, hy: my + 0.5 - sy * 0.02, side: 1, tex: gr.tex }); }
              else { gt = (mx + 0.5 - P.x) / rdx; gh = P.y + rdy * gt; if (gt > 0 && Math.floor(gh) === my) gl.push({ d: gt, u: gh - my, hx: mx + 0.5 - sx * 0.02, hy: gh, side: 0, tex: gr.tex }); }
            }
            var dr = L.door[ci];
            if (dr) {
              var t, hh;
              if (dr.hz) { t = (my + 0.5 - P.y) / rdy; hh = P.x + rdx * t; if (t > 0 && Math.floor(hh) === mx && hh - mx >= dr.open) { dist = t; u = hh - mx - dr.open; if (rdy > 0) u = 1 - u; tex2 = dr.tex; hx = hh; hy = my + 0.5 - sy * 0.02; hit = true; side = 1; break; } }
              else { t = (mx + 0.5 - P.x) / rdx; hh = P.y + rdy * t; if (t > 0 && Math.floor(hh) === my && hh - my >= dr.open) { dist = t; u = hh - my - dr.open; if (rdx < 0) u = 1 - u; tex2 = dr.tex; hx = mx + 0.5 - sx * 0.02; hy = hh; hit = true; side = 0; break; } }
              prevDoor = dr;
            } else prevDoor = null;
          }
          zbuf[x2] = hit ? dist : 99;
          if (!hit) continue;
          var lh = proj / dist, top = hor - lh * 0.5, bot = hor + lh * 0.5;
          var y0 = Math.max(0, Math.ceil(top)), y1 = Math.min(Hv, Math.ceil(bot));
          var tu = clamp((u * 64) | 0, 0, 63), Lw = lightAt(hx, hy), sd = side ? 0.82 : 1, fog2 = 1 / (1 + dist * 0.06), ld2 = lampDist(dist);
          var lr2 = Lw[0] * fog2 * sd, lg2 = Lw[1] * fog2 * sd, lb2 = Lw[2] * fog2 * sd, vstep = 64 / lh;
          for (var y2 = y0; y2 < y1; y2++) {
            var tv = ((y2 + 0.5 - top) * vstep) | 0; if (tv > 63) tv = 63; else if (tv < 0) tv = 0;
            var cyw = (y2 - hor) / coneYk, cone2 = 1.25 - Math.sqrt(coneX[x2] + cyw * cyw); cone2 = cone2 < 0 ? 0 : cone2 > 1 ? 1 : cone2;
            var lamp2 = cone2 * ld2 * sd;
            buf[y2 * W + x2] = shade(tex2[tv * 64 + tu], lr2 + lamp2, lg2 + lamp2 * 0.95, lb2 + lamp2 * 0.82);
          }
        }
        if (L.hasGrate) for (var px = 0; px < W; px++) { var zz = zbuf[px]; for (var py = 0; py < Hv; py++) pdep[py * W + px] = zz; }
        renderSprites(dirX, dirY, plX, plY, hor);
        if (L.hasGrate) renderGrates(hor);
      }
      /* Gitter von hinten nach vorn: nur wo kein Sprite davor steht (Tiefe je Pixel) */
      function renderGrates(hor) {
        for (var x = 0; x < W; x++) {
          var gl = grates[x];
          for (var k = gl.length - 1; k >= 0; k--) {
            var e = gl[k], dist = e.d;
            if (dist >= zbuf[x]) continue;
            var lh = proj / dist, top = hor - lh * 0.5, y0 = Math.max(0, Math.ceil(top)), y1 = Math.min(Hv, Math.ceil(hor + lh * 0.5));
            var tu = clamp((e.u * 64) | 0, 0, 63), Lw = lightAt(e.hx, e.hy), sd = e.side ? 0.82 : 1, fog = 1 / (1 + dist * 0.06), ld = lampDist(dist);
            var lr = Lw[0] * fog * sd, lgr = Lw[1] * fog * sd, lb = Lw[2] * fog * sd, vstep = 64 / lh, tex = e.tex;
            for (var y = y0; y < y1; y++) {
              var pi = y * W + x;
              if (pdep[pi] <= dist) continue;
              var tv = ((y + 0.5 - top) * vstep) | 0; if (tv > 63) tv = 63; else if (tv < 0) tv = 0;
              var c = tex[tv * 64 + tu];
              if ((c >>> 24) < 128) continue;
              var cyw = (y - hor) / (Hv * 0.72), cone = 1.25 - Math.sqrt(coneX[x] + cyw * cyw); cone = cone < 0 ? 0 : cone > 1 ? 1 : cone;
              var lamp = cone * ld * sd;
              buf[pi] = shade(c, lr + lamp, lgr + lamp * 0.95, lb + lamp * 0.82);
              pdep[pi] = dist;
            }
          }
        }
      }

      /* ---------------------------------------------------------------- Sprites */
      var drawList = [];
      function pushSpr(img2, x, y, z, h, full, flash) { if (!img2) return; drawList.push({ img: img2, x: x, y: y, z: z, h: h, full: full, flash: flash, d: 0 }); }
      function collectSprites() {
        drawList.length = 0;
        var t = st.t;
        L.decor.forEach(function (o) {
          if (o.gone) return;
          var s = SP[o.d.spr];
          if (o.k === 'i') pushSpr(s, o.x, o.y, 0, 1, false);
          else if (o.k === 'n') pushSpr(s, o.x, o.y, 0, 0.56, false);
          else if (o.k === 'o') pushSpr(s, o.x, o.y, 0, 0.6, false, o.boom > 0);
          else if (o.k === 'l') pushSpr(s, o.x, o.y, 0.5, 0.5, true);
          else if (o.k === 'x') { if (L.elecOn) pushSpr(SP.kabel[Math.floor(t * 14) % 2], o.x, o.y, 0, 0.32, true); else pushSpr(SP.kabelAus, o.x, o.y, 0, 0.32, false); }
        });
        L.items.forEach(function (it) {
          var s = SP[ITEMS[it.k].spr]; pushSpr(s, it.x, it.y, 0, 0.5, it.k === 'y' || it.k === 'z' || it.k === 'w', false);
          /* Käfig über der Currywurst (fällt von oben herunter), etwas näher zu dir als die Wurst */
          if (it.cage) { var dx = P.x - it.x, dy = P.y - it.y, dd = Math.hypot(dx, dy) || 1; pushSpr(SP.kaefig, it.x + dx / dd * 0.06, it.y + dy / dd * 0.06, (it.cageZ || 0) * 0.9, 0.62, false); }
        });
        L.foes.forEach(function (f) {
          var S = SP[f.key], img2, h = f.key === 'milbe' ? 0.36 : f.key === 'aufseher' ? 1.1 : f.key === 'hornisse' ? 0.76 : 0.66, z = f.key === 'milbe' ? 0 : f.z - 0.1, full = false;
          if (f.key === 'spinne' || f.key === 'frosch' || f.key === 'gelbrand') { h = f.key === 'spinne' ? 0.5 : f.key === 'frosch' ? 0.42 : 0.4; z = f.z; }
          if (f.d.boss) {
            /* Riesenkröte: Farbe je nach Wut, Sprung, Kehlsack, Zunge */
            var KS = SP.kroete.ph[f.ph || 0], kimg;
            if (f.dead) { kimg = SP.kroete.die[2]; }
            else if (f.state === 'dying') kimg = SP.kroete.die[f.dieT < 0.25 ? 0 : 1];
            else if (f.bp === 'hop') kimg = KS.jump;
            else if (f.bp === 'inflate') kimg = KS.sac[Math.min(2, Math.floor(f.bpT / f.bpDur * 3))];
            else if (f.bp === 'tongue') kimg = KS.atk;
            else kimg = KS.fly[Math.floor(t * 1.6) % 2];
            pushSpr(kimg, f.x, f.y, f.dead ? 0 : f.z, 1.0, false, f.flashT > 0);
            return;
          }
          if (f.hang && !f.dead && f.state !== 'dying') { var top = f.z + h * 0.6; if (top < 1) pushSpr(SP.faden, f.x, f.y, top, 1.02 - top, false); }
          if (f.key === 'gelbrand' && f.sub !== false && !f.dead && f.state !== 'dying') { pushSpr(S.sub[Math.floor(t * 3 + f.phase) % 2], f.x, f.y, 0, 0.4, false, f.flashT > 0); return; }
          if (f.key === 'frosch' && !f.dead && f.state !== 'dying' && !(f.atkT > 0)) { pushSpr(S.fly[(f.hopZ || 0) > 0.05 ? 1 : 0], f.x, f.y, z, h, false, f.flashT > 0 || f.painT > 0); return; }
          if (f.dead) { img2 = S.die[2]; z = 0; h = 0.55; }
          else if (f.state === 'dying') { img2 = S.die[Math.min(1, Math.floor(f.dieT / 0.2))]; }
          else if (f.gunPh === 'fire') { img2 = Math.floor(t * 24) % 2 ? S.atk : S.fire; full = true; }
          else if (f.gunPh === 'spin') { img2 = S.spin[Math.floor(t * (6 + 18 * Math.min(1, f.gunT0 > 0 ? 1 - f.gunT / f.gunT0 : 0))) % 3]; full = Math.sin(t * 20) > 0; }
          else if (f.atkT > 0) { img2 = S.atk; full = f.key === 'feuer' || f.key === 'wach' || f.key === 'flinte'; }
          else img2 = S.fly[Math.floor(t * (f.key === 'milbe' ? 10 : 16) + f.phase) % 2];
          pushSpr(img2, f.x, f.y, z, h, full, f.flashT > 0 || f.painT > 0);
        });
        L.balls.forEach(function (b) { pushSpr(SP.ball[Math.floor(b.t * 12) % 2], b.x, b.y, b.z - 0.14, 0.28, true); });
        L.rockets.forEach(function (r) { pushSpr(SP.rakete[Math.floor(r.t * 20) % 2], r.x, r.y, r.z - 0.09, 0.18, true); });
        /* Zunge: Kette rosa Kugeln vom Maul bis zur Spitze */
        L.tongues.forEach(function (tg) {
          var f = tg.src, ca = Math.cos(tg.a), sa = Math.sin(tg.a), endZ = 0.42;
          for (var s0 = 0.3; s0 <= tg.len; s0 += 0.15) {
            var k = s0 / Math.max(tg.max, 0.5), zz = tg.z + (endZ - tg.z) * Math.min(1, k), ww = tg.w * (s0 + 0.15 > tg.len ? 1.5 : 1);
            pushSpr(SP.zunge, f.x + ca * s0, f.y + sa * s0, zz - ww / 2, ww, false);
          }
        });
        L.fx.forEach(function (e) {
          var k = e.t / e.life;
          if (e.kind === 'puff') pushSpr(SP.puff[Math.min(2, Math.floor(k * 3))], e.x, e.y, e.z - 0.06, 0.12, false);
          else if (e.kind === 'spritz') pushSpr(SP.spritz[Math.min(2, Math.floor(k * 3))], e.x, e.y, e.z - 0.08, 0.16, true);
          else if (e.kind === 'boom') pushSpr(SP.fassBoom[Math.min(2, Math.floor(k * 3))], e.x, e.y, 0, 1.2, true);
          else if (e.kind === 'boomS') pushSpr(SP.fassBoom[Math.min(2, Math.floor(k * 3))], e.x, e.y, e.z - 0.15, 0.45, true);
          else if (e.kind === 'splash') pushSpr(SP.splash[Math.min(2, Math.floor(k * 3))], e.x, e.y, e.z, 0.2, false);
          else if (e.kind === 'funke') pushSpr(SP.funke[Math.floor(e.t * 30) % 2], e.x, e.y, e.z, 0.16, true);
        });
      }
      function renderSprites(dirX, dirY, plX, plY, hor) {
        collectSprites();
        var inv = 1 / (plX * dirY - dirX * plY);
        for (var i = 0; i < drawList.length; i++) {
          var s = drawList[i], dx = s.x - P.x, dy = s.y - P.y;
          s.d = inv * (-plY * dx + plX * dy); s.tx = inv * (dirY * dx - dirX * dy);
        }
        drawList.sort(function (a, b) { return b.d - a.d; });
        for (var k = 0; k < drawList.length; k++) {
          var sp = drawList[k];
          if (sp.d < 0.12) continue;
          var im = sp.img, hpx = sp.h * proj / sp.d, wpx = hpx * im.w / im.h;
          var scx = (W / 2) * (1 + sp.tx / sp.d);
          var x0 = scx - wpx / 2, top = hor - (sp.z + sp.h - 0.5) * proj / sp.d;
          var xs = Math.max(0, Math.ceil(x0)), xe = Math.min(W, Math.ceil(x0 + wpx));
          if (xs >= xe) continue;
          var ys = Math.max(0, Math.ceil(top)), ye = Math.min(Hv, Math.ceil(top + hpx));
          if (ys >= ye) continue;
          var Ls = sp.full ? [1.15, 1.1, 1.05] : lightAt(sp.x, sp.y).slice(), fog = sp.full ? 1 : 1 / (1 + sp.d * 0.06);
          var cxn = (scx - W / 2) / (W * 0.42), cyn = (top + hpx / 2 - hor) / (Hv * 0.55), cone = clamp(1.25 - Math.sqrt(cxn * cxn + cyn * cyn), 0, 1);
          var lamp = sp.full ? 0 : cone * lampDist(sp.d), fla = sp.flash ? 0.9 : 0;
          var lr = Ls[0] * fog + lamp + fla, lgg = Ls[1] * fog + lamp * 0.95 + fla, lb = Ls[2] * fog + lamp * 0.82 + fla;
          var us = im.w / wpx, vs = im.h / hpx;
          for (var x = xs; x < xe; x++) {
            if (sp.d >= zbuf[x]) continue;
            var u = ((x + 0.5 - x0) * us) | 0; if (u >= im.w) u = im.w - 1;
            for (var y = ys; y < ye; y++) {
              var v = ((y + 0.5 - top) * vs) | 0; if (v >= im.h) v = im.h - 1;
              var c = im.px[v * im.w + u];
              if ((c >>> 24) < 128) continue;
              buf[y * W + x] = shade(c, lr, lgg, lb);
              if (L.hasGrate) pdep[y * W + x] = sp.d;
            }
          }
        }
      }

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
})();
