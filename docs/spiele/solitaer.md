# Bienen-Solitär (ID `solitaer`)

Code: `src/games/solitaer.js`, Kachel: `src/tiles/*-solitaer.js`. Allgemeine Regeln und Ablauf stehen in `CLAUDE.md` im Hauptordner.

## Spielprinzip und Details
Klondike, 1 Karte ziehen, eigene Farben (Blume + Wabe rot, Käfer + Klee schwarz, kein Grün!), K = Königin, D = Hummel, B = Arbeitsbiene. Ablage oben fest pro Farbe (Index = Farbe). Punkte: Ablage +10, aufdecken/vom Stapel anlegen +5, von Ablage zurück −15, Stapel neu −50, Sieg +500 + (600 − Sekunden) × 2. Antippen = bester Zug, Ziehen geht auch, Zurück-Knopf (stellt auch Punkte zurück), Aufgeben, Auto-Abschluss, Gewinn-Kaskade. Keine Züge mehr → blinkender Hinweis mit „Zug zurück“/„Runde beenden“. Löser im Hintergrund (kennt verdeckte Karten, Stapel = frei wählbar, alle Züge inkl. von der Ablage zurück, max. 40.000 Stellungen in Häppchen à 600): nur wenn die Suche vollständig ohne Sieg endet → „Kein Gewinn mehr möglich!“ (wegtippbar). Karten werden vorgezeichnet (Cache), sonst ruckelt es

## Feedback-Verlauf
(Neue Rückmeldungen des Nutzers und Entscheidungen hier mit Versionsnummer ergänzen.)
