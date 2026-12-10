# Beetflug (ID `beetflug`)

Code: `src/games/beetflug.js`, Kachel: `src/tiles/20-beetflug.js`. Allgemeine Regeln und Ablauf stehen in `CLAUDE.md` im Hauptordner.

## Spielprinzip und Details
Sammeln und Abliefern im Schrebergarten (von oben). Die Biene fliegt zu Maus/Finger (Halten) oder per Pfeiltasten/WASD. Pollen +10, Blüte +15, Prachtblume +40 (kurz offen), Honigtropfen. Gesammeltes landet im **Honigmagen** (Ring um die Biene, max. 12) und zählt erst, wenn es im Stock abgeliefert ist; volle Ladung zählt doppelt. Schnell hintereinander sammeln = Kette ×2 bis ×5. Gelée Royale = 5 s Turbo, Extra-Leben (Herz) etwa jede Minute. 3 Leben: Wespe oder Rasenmäher (fährt mit Warnpiepen über den Rasenstreifen) = Leben weg und Magen leer. Spinnennetze kleben kurz fest.
Stock-Regel (2.37.1, gegen Campen): im Stock höchstens `HIVE_MAX` = 3 s (Ring um den Stock läuft ab, bei 1,5 s Warnung), dann Rauswurf mit Spruch (`SAY_KICK`, `kickOut`) und `HIVE_BAN` = 3 s Stock-Verbot (unsichtbare Wand, roter Ring, kein Schutz und kein Abliefern). Zeit im Stock baut sich draußen langsam wieder ab.
Ablauf ohne Zeitlimit: Sonntagmorgen (ruhig, 10 s, seit 2.37.1) → Grillnachmittag (Wespen, Opa mäht) → Gewitter ab 70 s (Platzregen, nur Sicht um die Biene, Blitze) → ab 130 s Zugaben alle 20 s (bis 7 Wespen).
Ranglisten-Ton: Kleingartenverein (Unkrautzupfer bis Ehrenmitglied).

## Herkunft
Vom Nutzer als fertige Testdatei `beetflug-test.html` geliefert (mit nachgebautem Kern als Testbühne). In 2.37.0 unverändert übernommen: Kachel-Teil → `src/tiles/20-beetflug.js`, Spiel-Teil → `src/games/beetflug.js` (nur die Testhilfe `_debug` entfernt). Server: `min_age` 5, `max_score` 300000, `sec_per_point` 0.004 (geschätzt, nach echten Bestwerten anpassen).

## Feedback-Verlauf
(Neue Rückmeldungen des Nutzers und Entscheidungen hier mit Versionsnummer ergänzen.)
- 2.37.0: eingebaut, Nutzer testet.
- 2.37.1 (Feedback): Anfang zu langweilig → erste Action (Wespe, Rasenmäher) nach 10 s statt 25 s, alle Phasen 15 s früher. Man konnte im Stock campen, bis Extra-Leben kommen → Stock-Regel mit Rauswurf. Nutzer testet.
