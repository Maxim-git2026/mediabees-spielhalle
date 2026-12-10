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
