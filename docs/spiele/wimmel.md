# Wimmelpott (ID `wimmel`)

Code: `src/games/wimmel.js`, Kachel: `src/tiles/*-wimmel.js`. Allgemeine Regeln und Ablauf stehen in `CLAUDE.md` im Hauptordner.

## Spielprinzip und Details
Wimmelbild, jede Runde zufällig gebaut (`build`): 8 Teile-Sorten in `TYPES` mit Varianten + Ansage-Text (Biene/Wespe mit Sonnenbrille/Zylinder/Krone/rotem Schal, Honigglas mit Deckelfarbe, Ballon/Auto/Blume/Schirm in Farben, Pommes mit Ketchup/Mayo/Schranke/ohne alles). 3 Ziele, je genau einmal und frei liegend, viele Ablenkungen gleicher Sorte. Themen rotieren je Level (Kirmes, Wiese, Zeche). Szene einmal vorgezeichnet (`paintScene`). 45 s je Level, falsch (auch ins Leere) −3 s mit Spruch, nur Bienen/Wespen/Autos werden gespiegelt (Ziele nie, damit das Bild unten passt), Tipp (Knopf/T) −5 s zeigt gestrichelten Kreis. Fund 100 × Level, Level geschafft + 20 je Restsekunde, Zeit um = Ende (fehlende Ziele blinken). Mehr Teile je Level. Handy: Leiste unten höher, Symbol über dem Text

## Feedback-Verlauf
(Neue Rückmeldungen des Nutzers und Entscheidungen hier mit Versionsnummer ergänzen.)
