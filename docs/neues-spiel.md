# Neues Spiel anlegen und Kern-Schnittstelle (ctx, ctx.fx)

1. `src/tiles/<NN>-<id>.js` (zweistellig, z. B. `11-solitaer.js`): `MBArcade.tile({ id, title, ranks: [[minPunkte, Titel, Text], ...], thumb: function (g, w, h) {...} })`.
   **8 Stufen** pro Spiel, unten fein abgestuft. Die Rangstufen stehen **in der Kachel**, weil die Ranglisten (auch „Ranglisten aller Spiele“) den Titel für jeden Eintrag aus den Punkten berechnen, ohne das Spiel zu laden.
2. `src/games/<id>.js`: `MBArcade.register({ id, title, duration (0 = ohne Zeitlimit), startText, help: {controls, legend}, cta, stats(s), mount(ctx) })`.
   - `mount(ctx)` bekommt `ctx.screen`, `ctx.stage`, `ctx.setScore`, `ctx.setTime`, `ctx.say` (Toast), `ctx.tone` (Sound),
     `ctx.reduce` (weniger Bewegung), `ctx.touch`, `ctx.finish(stats)`.
   - Rückgabe: `{ start, setPaused(on), abort, unmount, resize, key(e) }` (key gibt true zurück, wenn verarbeitet).
   - Gemeinsame Zeichenfunktionen: `MBArcade.art` (bee, queen, wasp, car, flitzer, hex, rrect …).
   - **Juice für große Momente:** `ctx.fx` (eigene Ebene über dem Spielfeld, Koordinaten in CSS-Pixeln relativ zur Bühne):
     `flash(rgb, stärke)`, `shake(sek, px)`, `ring(x, y, farbe, radius, linie, ms)`, `sparkle(x, y, farben, n, tempo)`,
     `text(x, y, text, farbe, größe)`, `banner(text, farbe)`, `boom(x, y, farbe, rgb, stärke)` = alles auf einmal, `at(element)` = Mitte eines DOM-Elements.
     `text`/`banner` brechen lange Sprüche um (max. 3 Zeilen, Schrift wird bei Bedarf kleiner), bleiben im Bild und je nach Länge länger stehen.
     Der letzte Spruch ohne Zahlen (`quote`) erscheint im Endbildschirm vor der Auswertung. Spiele sollen Sprüche über `ctx.fx.text` zeigen, keine eigenen Text-Zeichner (Wespen-Invasion, Pollenrausch, A40-Flitzer wurden umgestellt).
     Spiele mit eigenen Spielkoordinaten rechnen mit `* k` um. „Weniger Bewegung“ beachtet `ctx.fx` selbst.
     Beim A40-Flitzer keine `banner` (verdecken die Straße).
   - Icons für die Anleitung: z. B. `'kbd:Esc'`, `'tap'`, `'swipe'`.
3. In `mbbj_games()` (PHP) eintragen: `title`, `min_age` (Mindestdauer einer Runde in s), `max_score`, `sec_per_point`.
4. Testen: Desktop und Handy (Touch), Pause/Esc, Vollbild, Rangliste, „weniger Bewegung“.
