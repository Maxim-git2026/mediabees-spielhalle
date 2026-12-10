# Server, Ranglisten, Sicherheit und Kern-Regeln

## Server (REST `mb-bugjagd/v1`)
- `POST start` → signiertes Ticket `time.rand.game.hmac`. `POST score` → Eintrag. `GET top?game=<id>`.
- Prüfungen: Mindestdauer, Punkte-Obergrenze, Zeit pro Punkt, Ticket nur einmal (`mbbj_used_`), Honeypot `website`, Namensfilter.
- Limits pro IP-Hash (täglich wechselnd): Start 600/h, Eintrag 30 je 15 min, 1000/Tag. Texte freundlich halten (Büro-WLAN teilt eine IP).
- Titel in der Rangliste werden nicht gespeichert, sondern im Browser aus den Punkten und `ranks` der Kachel berechnet.
- Speicher: Option `mbbj_top_<id>` (nur Top 10, autoload no). Schreiben mit Sperre `mbbj_lock_<id>` (INSERT IGNORE, nach 5 s veraltet).
- Admin: Werkzeuge → Arcade-Rangliste (`mbbj_admin_page`, seit 2.29 im MediaBees-Look: Karten-Raster je Spiel mit Vorschaubild aus der Kachel, Titel aus `ranks`, beides über `MBArcade.tiles()` aus `arcade.js`, das dort nur dafür geladen wird; Medaillen 1–3, Suche, Filter, Löschen mit Rückfrage, Zähler). Datenschutztext über `wp_add_privacy_policy_content`.

## Sicherheit (Check 2.9.1: keine Hintertür, keine SQL-Injection, kein XSS)
- Größtes Risiko ist der Update-Kanal: Wer auf `main` pushen kann, bringt Code auf die Live-Seite. Deshalb: 2FA auf dem GitHub-Konto, Branch-Schutz für `main`, wenig Mitarbeitende.
- Updates nur aus Release-ZIPs (`REQUIRE_RELEASE_ASSETS`, Regex verankert). `actions/checkout` im Workflow ist auf eine SHA gepinnt, Werte über `env:` statt direkt in `run:`.
- Tickets werden atomar eingelöst (`mbbj_claim_ticket`, INSERT IGNORE `mbbj_used_<md5>`, alte Marken werden nach 2 h weggeräumt).
- Namen nur per `textContent` ausgeben, nie per `innerHTML`. IP nie im Klartext, IPv6 zählt pro /64.
- Fehlt beim Rundenende das Ticket (`round.token`), versucht `core.js` es während der Runde bis zu 3-mal neu und zeigt sonst im Endscreen den Grund (`round.err`) statt des Namensfelds.
- Punkte kommen aus dem Browser, Ranglisten lassen sich mit Aufwand fälschen. Gegenmittel: `max_score`/`sec_per_point` und Löschen im Admin. Nutzer (2.29): reicht für jetzt (Spaß/Easter Egg). Vor einem Gewinnspiel die Obergrenzen je Spiel an echte Bestwerte anpassen (z. B. Flipper 2 Mio. ist sehr großzügig) und Prüfvorbehalt in die Teilnahmebedingungen.
- Während einer Runde zählt nur ein Finger (`isPrimary`-Filter in `core.js`), außer das Spiel setzt `multiTouch: true` (Steuerkreuz + Knopf).
- Spiele mit eigenem Pausenmenü setzen `ownPause: true` (Kern gibt Esc an `key()`), Kern-API zusätzlich `ctx.pause()` und `ctx.audio()` (Web-Audio nur bei Ton an).
- Spiele ohne Rangliste geben `finish(0, { headline, line })` zurück: Punkte 0 = kein Eintrag, eigene Überschrift im Endscreen.
- **Endbildschirm (2.33.0, Wunsch des Nutzers):** Namensfeld öffnet sich NICHT mehr von selbst (man tippte beim Weiterspielen hinein). Wer es in die Top 10 schafft, bekommt den Knopf `btnEnter` „🏆 In die Rangliste (Platz n)“ (in `core.js` erzeugt, kein Markup nötig), erst der Klick zeigt das Formular. Kein Knopf im Fokus (Fokus auf `.mb4-rank`). Spiele können `againLabel` (Text für „Nochmal spielen“) und `endActions: [{label, arg}]` setzen; `startRound(arg)` reicht `arg` an `inst.start(arg)` weiter. BOOM: „Sohle neu starten“ (`arg 'restart'` → `beginLevel(lastDiff)` ohne Intro) + „Hauptmenü“.
