# MediaBees Spielhalle – Projektwissen für Claude

WordPress-Plugin „MediaBees Spielhalle“ (früher „MediaBees Arcade (404)“, Ordner und IDs unverändert) für mediabees.de (WordPress + Elementor Pro).
Es ersetzt die 404-Seite durch eine kleine Spielhalle mit Top-10-Ranglisten wie am Automaten
und kann per Shortcode auch auf jeder anderen Seite stehen. Aktuelle Version: **2.37.1**.

## So sind die Notizen aufgeteilt (bitte einhalten)
Diese Datei wird in **jedem** Chat geladen und soll deshalb kurz bleiben. Details stehen in eigenen Dateien:
- **Arbeit an einem Spiel:** zuerst die Notiz-Datei des Spiels aus der Tabelle unten lesen. Neue Entscheidungen und Feedback des Nutzers **dort** eintragen, nicht hier.
- **BOOM 2026:** `src/boom/CLAUDE.md` (lädt automatisch, wenn Dateien in `src/boom/` gelesen werden; sonst selbst lesen).
- **Neues Spiel anlegen, Kern-Schnittstelle (`ctx`, `ctx.fx`, `finish`, Endbildschirm):** `docs/neues-spiel.md`
- **Server, REST, Ranglisten, Sicherheit, `ownPause`/`multiTouch`:** `docs/server-und-sicherheit.md`
- **Website: Oberfläche, Shortcode, roter Knopf/Biene, Einstellungsseite, Elementor-Widget, Live-Seite, Gewinnspiel-Idee:** `docs/website.md`
- Nur Notizen geändert (keine Datei in `plugin/` oder Code in `src/`) = keine neue Version nötig, trotzdem ins Main bringen (neue Chats starten von dort).
- Anleitung für den Nutzer, wie er mit einem Chat pro Spiel arbeitet: `docs/anleitung-chats.md`.
- Hier nur Dinge ergänzen, die für **alle** Spiele gelten (z. B. neue Version, neue Regel). Am Ende eines Themas: Notiz-Datei aktualisieren, damit der nächste Chat Bescheid weiß.

## Regeln für die Zusammenarbeit (wichtig)
- **Immer auf Deutsch antworten**, auch Zwischenmeldungen.
- Spiele kommen **einzeln** dazu: bauen → Nutzer testet (Juice, Handy) → Feedback → nächstes Spiel.
- **Kein Backup bei jedem Schritt.** Ein WPvivid-Backup gibt es erst ganz am Ende.
- MediaBees-CD: Schrift Poppins, Gelb `#FDC506`, dunkle Karten. Viel Juice, Handy zuerst.
- **Auch Backend-Seiten immer gleich schön gestalten** (volle Breite, im Dunkelmodus ALLE Textfarben ausdrücklich setzen: WordPress färbt h1–h3/Labels selbst dunkel; Test-Stub mit nachgebauten WP-Admin-Regeln: `stub4.php` im Scratchpad) (Vorschauen, Karten, Schalter), nicht nur WordPress-Standardformulare. Der Nutzer will das nicht extra sagen müssen.
- Keine Original-Grafiken, -Namen oder -Figuren bekannter Spiele (Tetris, Pac-Man, Dino usw.).
  Nur das Spielprinzip übernehmen, Figuren und Namen selbst erfinden (Bienen, Käfer, Wespen, Ruhrgebiet).
- DSGVO-schlank: keine Cookies, kein localStorage, keine externen Dienste.
- Namen: Philipp nicht in Sprüche aufnehmen, „Bärbel“ nirgends verwenden.
- Sicherheit kurz: Namen nur per `textContent` ausgeben, nie `innerHTML`; nie Tokens/Passwörter ins Repo (öffentlich). Details in `docs/server-und-sicherheit.md`.

## Aufbau des Repos
```
src/core.js          Kern der Spielhalle (Kacheln, Overlay, Rangliste, Sound, Juice, Lazy-Load)
src/tiles/NN-<id>.js Kachel je Spiel (zweistellig nummeriert, das ist die Reihenfolge): MBArcade.tile({id, title, thumb})  -> landet in arcade.js
src/games/<id>.js    Das Spiel selbst: MBArcade.register({...})          -> wird erst beim Antippen geladen
src/boom/*.js        BOOM 2026 in Teilen (00-kopf, 10-texturen, 20-sprites, 30-audio, 40-spiel, 50-logik, 55-kampf, 60-render, 70-oberflaeche, 80-steuerung, 99-ende) -> build.sh fügt sie zu assets/games/boom.js zusammen
src/teaser.js        Knopf „Nicht drücken!“ + fliegende Biene auf allen Seiten -> assets/teaser.js (CSS: assets/teaser.css), stellt `window.MBBJTeaserBee()` (Bienen-SVG) bereit
src/admin.js         Einstellungsseite: Bienen-Vorschau, Kopier-Chips, Zeit-Zusammenfassung -> assets/admin.js (CSS: assets/admin.css, nur auf settings_page_mbbj-settings)
plugin/mediabees-bugjagd/   Das WordPress-Plugin (Ordnername bleibt so, sonst verliert WP die Zuordnung)
  mediabees-bugjagd.php     Hauptdatei: MBBJ_VERSION, mbbj_games(), REST-API, Shortcode, Admin
  templates/404.php         404-Template (Filter template_include, Elementor-Header/-Footer bleiben)
  templates/markup.php      HTML der Spielhalle
  assets/arcade.css         Styles
  assets/arcade.js          GEBAUT aus src/core.js + src/tiles/*.js – nicht direkt bearbeiten
  assets/games/*.js         GEBAUT (Kopie aus src/games)
  includes/elementor-knopf.php  Elementor-Widget „Spielhallen-Knopf“ (Klasse MBBJ_Elementor_Knopf, geladen über `elementor/widgets/register`)
  uninstall.php             Löscht beim Entfernen alle mbbj_-Optionen und Transients
  vendor/plugin-update-checker/  Holt Updates aus den GitHub-Releases (nicht bearbeiten)
  readme.txt                Changelog
docs/spiele/<id>.md  Notizen je Spiel (Prinzip, Details, Feedback-Verlauf)
docs/*.md            Technik-Notizen: neues-spiel.md, server-und-sicherheit.md, website.md
src/boom/CLAUDE.md   Notizen zu BOOM 2026 (lädt automatisch bei Arbeit in src/boom/)
tools/boom/          Karten-Generator für BOOM (z. B. sohle3.py)
build.sh             Baut assets/ aus src/ und erzeugt dist/mediabees-arcade-<version>.zip
.github/workflows/release.yml  Legt bei neuer Version auf main automatisch das GitHub-Release mit dem ZIP an
```

## Bauen und veröffentlichen (Updates kommen automatisch ins WordPress-Backend)
Der Nutzer ist kein Programmierer. Er will nur: Änderung beschreiben → in WordPress „Jetzt aktualisieren“ klicken.
1. Code in `src/` ändern.
2. `./build.sh` ausführen (prüft die Syntax mit node, baut `plugin/.../assets/` und das ZIP in `dist/`).
   Die gebauten Dateien in `plugin/mediabees-bugjagd/assets/` mit committen.
3. **Version erhöhen**, sonst gibt es kein Update (MAJOR.MINOR.PATCH, neues Spiel = MINOR, Korrektur = PATCH):
   `Version:`-Kopfzeile **und** `MBBJ_VERSION` in `mediabees-bugjagd.php`, `Stable tag` und Changelog in `readme.txt`.
   Den Changelog in einfachem Deutsch schreiben, er erscheint in WordPress als Update-Beschreibung.
4. Auf `main` bringen (Branch mergen bzw. direkt pushen, wenn der Nutzer „übernimm in main“ sagt).
5. Die GitHub Action `.github/workflows/release.yml` baut dann automatisch das Release `v<Version>` mit dem ZIP.
   Sie bricht ab, wenn Kopfzeile und `MBBJ_VERSION` nicht übereinstimmen.
6. WordPress prüft alle 12 Stunden. Sofort geht es unter Plugins → „Nach Updates suchen“ beim Plugin, danach „Jetzt aktualisieren“.
   Ranglisten bleiben erhalten (sie liegen in der Datenbank, nicht im Plugin).
7. Danach kurz die 404 aufrufen und prüfen, ob `data-ver` stimmt (WP-Optimize bündelt `arcade.js`).

Technik: `vendor/plugin-update-checker` (YahnisElsts, v5.7) liest die Releases des öffentlichen Repos
`Maxim-git2026/mediabees-spielhalle`, nur ZIPs `mediabees-arcade-<version>.zip` (Ordner im ZIP: `mediabees-bugjagd/`).
Keine Zugangsdaten nötig. Nie Tokens oder Passwörter ins Repo schreiben, das Repo ist öffentlich.

## Spiele (ID → Name)
Die IDs sind fest, weil die Ranglisten daran hängen. Nur die Titel dürfen sich ändern. Details je Spiel in der Notiz-Datei.
| ID | Name | Kurz | Notizen |
|---|---|---|---|
| bugjagd | Käfer-Jagd | Käfer klicken, 30 s | `docs/spiele/bugjagd.md` |
| wespen | Bienenstich | Moorhuhn-Prinzip, 60 s | `docs/spiele/wespen.md` |
| revier | Revierflug | Flappy-Prinzip durchs Revier | `docs/spiele/revier.md` |
| polonaise | Bienentanz | Snake-Prinzip | `docs/spiele/polonaise.md` |
| flitzer | A40-Flitzer | Ausweich-Racer auf der A40 | `docs/spiele/flitzer.md` |
| abriss | Website-Abriss | Homepages von 1999 zerlegen | `docs/spiele/abriss.md` |
| nester | Wespennest | Minesweeper auf Waben | `docs/spiele/nester.md` |
| wacht | Wespen-Invasion (bis 2.22 „Wabenwacht“) | Space-Invaders-Prinzip | `docs/spiele/wacht.md` |
| pfad | Pollenrausch (bis 2.22 „Pollenpfad“) | Pac-Man-Prinzip | `docs/spiele/pfad.md` |
| wabenbau | Wabenbau | Tetris-Prinzip mit Sechsecken | `docs/spiele/wabenbau.md` |
| solitaer | Bienen-Solitär | Klondike-Solitär | `docs/spiele/solitaer.md` |
| hopser | Hummelhopser | Crossy-Road-Prinzip | `docs/spiele/hopser.md` |
| honigdieb | Honigdieb | Flucht-Runner von der Seite | `docs/spiele/honigdieb.md` |
| knaller | Bombenstimmung (bis 2.22 „Honigknaller“, bis 2.29 „Bienenboom“) | Bomberman-Prinzip, auch Duelle | `docs/spiele/knaller.md` |
| flipper | Honigflipper | Flipper-Prinzip | `docs/spiele/flipper.md` |
| wurf | Haldenduell (bis 2.22 „Wurfduell“) | Artillerie-Prinzip (wie Worms) | `docs/spiele/wurf.md` |
| blitz | Bienen-Blitz | Minispiel-Sammlung (WarioWare-Prinzip) | `docs/spiele/blitz.md` |
| wimmel | Wimmelpott | Wimmelbild | `docs/spiele/wimmel.md` |
| boom | BOOM 2026 | Ich-Shooter unter Tage (Raycaster) | `src/boom/CLAUDE.md` |
| beetflug | Beetflug | Sammeln und Abliefern im Schrebergarten | `docs/spiele/beetflug.md` |

### Offene Playtests (Nutzer testet als Nächstes, danach Feedback einarbeiten)
- **Feedback-Paket 2.20.0 eingebaut** (Pollenpfad 4 Wespen, Solitär-Löser, Honigknaller Ecken/Bomben/Extras/Leben, Flipper Tor/Honigsaft/Kugel, Wurfduell Abbruch/Mauer-Klick): Nutzer testet nach.
- **Honigdieb** (2.19.4): Handy-Steuerung jetzt links halten = ducken, rechts = springen (Feedback). Testen, ob das so passt.
- **Beetflug** (2.37.1): Feedback eingebaut (früherer Start, Rauswurf aus dem Stock gegen Campen). Nutzer testet.
- **Bienen-Blitz** (2.21.x) und **Wimmelpott** (2.22.0): neu, Nutzer testet.
- **Käfer-Jagd**: Philipp steckt hinter keinem der Spitznamen („Die Maschine“, „Sprücheklopfer“, „Allesmacher“ bleiben). Philipp nicht in Sprüche aufnehmen. Offen: welche Kolleginnen/Kollegen neu dazukommen (Nutzer liefert Namen/Spitznamen).
- **Wespennest**: nie gezieltes Feedback bekommen.
- Frühe Spiele (Käfer-Jagd, Bienenstich, Revierflug, Bienentanz): kein Feedback seit dem Juice-Update notiert.
Feedback bisher abgeschlossen: Hummelhopser (passt), A40-Flitzer, Pollenpfad, Wabenbau, Bienen-Solitär, Wabenwacht, Website-Abriss.

### Nächste Spiele (in dieser Reihenfolge)
Offen, Nutzer entscheidet. Alternative zum Wimmelbild wäre „Finde die Unterschiede“ (auf dem Handy eng).
Ideenliste: Doodle-Jump-Prinzip.
**BOOM 2026** (Ich-Shooter) ist seit 2.30.0 gebaut, seit 2.36.0 mit drei Sohlen (4., 3. und 2. Sohle). Weitere Sohlen (Kampagne mit 5) folgen nach Feedback. 2.36.0 (2. Sohle, Riesenkröte, Wabenwerfer, Sohlen-Akte): Nutzer testet.
Grundsatz (Nutzer, 2.24): lieber wenige richtig gute Spiele als viele, die keiner spielt. Lieblinge des Nutzers: Bienen-Solitär, Bienen-Blitz, Bienenboom, Pollenrausch.
Gestrichen: Bubble Ball, Schach.

## Texte
Alle Texte (Ranglisten-Titel, Starttexte, Sprüche) hat der Nutzer in 2.23.0 selbst überarbeitet (Datei „Spielhalle-Sprueche“). Bei neuen Sprüchen den Ton beibehalten:
Ranglisten-Titel männlich/neutral formuliert, Bienenstich = Gamer-Sprache, Solitär = Büro, A40 = Fahrschule/Versicherung, Abriss = Baustelle,
Revierflug = Fliegerei, Beetflug = Kleingartenverein, Bienentanz = Party, Invasion = Sci-Fi, Pollenrausch = Spielhalle/Essen, Wimmelpott = Suchen/Brille.
Die Liste lässt sich jederzeit neu erzeugen (alle `ranks`, `startText`, `cta` und Sprüche aus `src/`).
