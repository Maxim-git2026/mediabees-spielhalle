# Anleitung: Ein Chat pro Spiel

Warum: Claude liest am Anfang jedes Chats die Notizen. Früher war das eine riesige Datei mit allem (auch der 3D-Technik von BOOM).
Jetzt gibt es eine kurze Haupt-Datei (`CLAUDE.md`) und je Spiel eine eigene Notiz-Datei. Claude liest nur, was es für das Thema braucht.

**Wichtig:** Ein neuer Chat weiß nichts aus alten Chats. Er kennt nur, was in den Notizen steht.
Deshalb am Ende eines Themas immer sagen: „Trag den Stand in die Notizen ein.“

## Teil 1: Neuen Chat für ein Spiel starten

1. Öffne Claude Code (im Browser unter claude.ai/code oder in der Claude-App unter „Code“).
2. Starte eine **neue Sitzung** und wähle das Repo **Maxim-git2026/mediabees-spielhalle** (gleiche Umgebung wie bisher).
3. Schreib als erste Nachricht, worum es geht. Vorlagen zum Kopieren:
   - `Wir arbeiten an BOOM 2026, 2. Sohle. Lies zuerst src/boom/CLAUDE.md.`
   - `Wir arbeiten an der Käfer-Jagd. Lies zuerst docs/spiele/bugjagd.md.`
   - `Wir arbeiten am roten Knopf auf der Website. Lies zuerst docs/website.md.`
   - `Ich will ein neues Spiel. Lies zuerst docs/neues-spiel.md.`
4. Wenn es geht, gib dem Chat einen Namen, z. B. „BOOM – 2. Sohle“ oder „Käfer-Jagd Sprüche“. So findest du ihn wieder.
5. Ganz normal arbeiten wie bisher: beschreiben, testen, Feedback geben.
6. Wenn das Thema fertig ist:
   - „Trag den Stand in die Notizen ein.“
   - „Übernimm es ins Main.“ (sonst kennen neue Chats die Änderungen nicht)
7. Nächstes Thema = neuer Chat (wieder ab Schritt 1).

**Faustregeln**
- Ein Thema = ein Chat. Nicht BOOM und Solitär im selben Chat.
- Wenn ein Chat sehr lang wird (Claude fasst dann selbst zusammen, Antworten werden langsamer):
  „Schreib den Stand in die Notizen und übernimm es ins Main“, dann neuen Chat starten.
- Für kleine Sachen über mehrere Spiele (z. B. „alle Sprüche als Liste“) ist ein eigener Chat ohne Spiel völlig okay.

## Welche Notiz-Datei gehört wozu?

| Thema | Datei |
|---|---|
| Regeln, Ablauf bis zum Update, Liste aller Spiele | `CLAUDE.md` (lädt immer) |
| BOOM 2026 | `src/boom/CLAUDE.md` |
| Ein anderes Spiel | `docs/spiele/<id>.md`, z. B. `docs/spiele/flipper.md` |
| Neues Spiel bauen | `docs/neues-spiel.md` |
| Rangliste, Server, Sicherheit | `docs/server-und-sicherheit.md` |
| Roter Knopf, Biene, Einstellungsseite, Elementor, Live-Seite | `docs/website.md` |

Die Kürzel (IDs) der Spiele: bugjagd = Käfer-Jagd, wespen = Bienenstich, revier = Revierflug, polonaise = Bienentanz,
flitzer = A40-Flitzer, abriss = Website-Abriss, nester = Wespennest, wacht = Wespen-Invasion, pfad = Pollenrausch,
wabenbau = Wabenbau, solitaer = Bienen-Solitär, hopser = Hummelhopser, honigdieb = Honigdieb, knaller = Bombenstimmung,
flipper = Honigflipper, wurf = Haldenduell, blitz = Bienen-Blitz, wimmel = Wimmelpott, boom = BOOM 2026.

## Teil 2: Deinen Ordner freigeben (z. B. für BOOM.txt)

Die Chats laufen in der Cloud (das Wolkensymbol). Damit Claude trotzdem eine Datei auf deinem Rechner lesen kann:

1. Installiere bzw. öffne die **Claude Desktop-App** auf deinem PC und melde dich mit demselben Konto an.
2. In der App: **Einstellungen → Claude Code → Remote Control**.
3. Dort den Ordner freigeben, z. B. `Desktop/Spieleordner/mediabees`.
4. Die App offen lassen.
5. Im Chat schreiben: „Lies meine BOOM.txt.“ Claude fragt dann an, du bestätigst die Anfrage.

Klappt das nicht (z. B. kein Knopf zum Hinzufügen), schick die Datei einfach im Chat mit. Das geht immer.

## Teil 3 (nur wenn du willst): Komplett auf dem eigenen Rechner

Geht mit der Claude Desktop-App und einem lokalen Ordner. Dafür brauchst du aber auf dem PC selbst Git (am einfachsten „GitHub Desktop“),
Node und Python, unter Windows zusätzlich Git Bash für `build.sh`. Für dieses Projekt ist die Cloud bequemer: nichts installieren, Updates laufen trotzdem.
