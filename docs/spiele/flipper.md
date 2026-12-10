# Honigflipper (ID `flipper`)

Code: `src/games/flipper.js`, Kachel: `src/tiles/*-flipper.js`. Allgemeine Regeln und Ablauf stehen in `CLAUDE.md` im Hauptordner.

## Spielprinzip und Details
Flipper-Prinzip, eigener Bienenstock-Tisch (logisch 400 × 700, 10 Teilschritte Physik, mehrere Kugeln in `st.list`). 3 Honigtopf-Bumper 100, Schleudern 10, BIENE-Ziele links je 250 (alle 5 = +2.500 und Multiplikator +1), 3 Bahnen oben je 50 (alle = Multiplikator +1, max. ×5), fliegende Wespe 750 (jede 3. = Multiplikator +1), Drehtor links 25 je Umdrehung, Honigtopf-Mulde 500 (3× = Multiball, alles doppelt, Kugelverlust im Multiball kostet kein Leben). Abflüsse links/rechts außen, Rückläufe innen +100 zünden die Rettungslampe im Abfluss daneben (kickt die Kugel einmal zurück). Bonus am Kugelende. Rettung (Ball Save) nur einmal pro Kugel, 4 s. Einbahn-Tor oben an der Abschussbahn (y 204). Honigsaft 0–100: Flipperschlag −2, Treffer füllen auf (Bumper 2, kleine Kugel 4, Ziel 4, Wespe 12, Honigtopf 8, Bahn/Rücklauf 3), neue Kugel +25, leer = Flipper bewegen sich nicht. Kleine Kugel oben links (74,166) = 250. Multiplikator zurück bei Kugelverlust. 3 Kugeln. Tasten: A/D, ←/→, Shift; Abschuss Leertaste/↓/S/Enter halten und loslassen. Handy: linke/rechte Hälfte (`multiTouch: true`), Abschuss halten und loslassen

## Feedback-Verlauf
(Neue Rückmeldungen des Nutzers und Entscheidungen hier mit Versionsnummer ergänzen.)
