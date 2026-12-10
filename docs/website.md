# Website: Oberfläche, Shortcode, Köder, Backend, Live-Seite

## Oberfläche
- Handy (≤ 640 px): Kacheln als Raster mit 3 Spalten (ohne Rekordzeile). Darüber Knopf `.mb4-pick` („▶ aktuelles Spiel | Alle N Spiele ▾“). Nach Antippen einer Kachel klappt das Raster ein (`.mb4-carousel.is-collapsed`), beim Aufklappen werden die Vorschaubilder neu gezeichnet. Mit `spiel=`-Startspiel startet es eingeklappt. Karussell-Pfeile/-Punkte sind per CSS aus (Code noch da).
- Sprung zum Spielfeld (`ensureVisible`): misst feste/klebende Kopfleisten der Website (`headerOffset`, `elementsFromPoint` oben), scrollt bündig darunter (+12 px) und korrigiert nach 0,5 s und 1 s nach (bricht ab, wenn der Nutzer selbst scrollt). Beim Antippen einer Kachel immer bündig (`force`), sonst nur wenn das Spielfeld nicht ganz sichtbar ist. Auf dem Handy erst Raster zuklappen, dann scrollen.
- Unter der Top 10: Knopf „Ranglisten aller Spiele“ → `[data-all]`, Handy Top 3, Desktop Top 5 je Spiel.

## Shortcode
`[mediabees_arcade]` (alter Alias `[mediabees_bugjagd]`). Option: `spiel="<id>"` = Startspiel.
Das Plugin liefert **nur die Spielhalle**, keinen eigenen 404-Text (seit 2.7.0). Den Text darüber baut der Nutzer in Elementor:
Theme Builder → Einzelbeitrag/Single → Vorlage „404-Seite“ mit eigenem Text + Shortcode-Widget `[mediabees_arcade]`.
Gibt es keine Elementor-404-Vorlage, zeigt die 404 als Rückfall nur die Spielhalle (Filter `template_include`).
Die alte Option `intro` wird ignoriert.

## Köder auf der Website (seit 2.24.0, umgebaut 2.25.0)
- **Roter Knopf** kommt als HTML aus PHP (`mbbj_knopf_html`, ein `<a>`-Link, geht auch ohne JS). Standard: **im Footer** per Shortcode `[mediabees_knopf]` (Nutzer setzt ihn in die Elementor-Footer-Vorlage), optional `stil="notaus|klappe|arcade"`. Alternativ schwebend unten links/rechts (`place`, Ausgabe in `wp_footer`). Looks: Not-Aus (gelb-schwarzer Kasten, Standard), Glasklappe (Label „Streng geheim!“, Klappe öffnet bei Hover, lugt beim Wackeln kurz auf), Arcade (Chromring). Nutzer fand den ersten schwebenden Knopf nicht gut und wollte ihn im Footer.
- **Biene**: gezeichnetes SVG (Verlauf, Streifen, flatternde Flügel), ist ein `<div role="button">`, KEIN `<button>`: Theme/Elementor-Kit stylt Buttons gelb mit Polster (Nutzer sah nur einen gelben Knopf). CSS mit doppelten Klassen + `!important` gegen Theme-Styles; getestet mit feindlichem Test-CSS (`site/t/footer.html` im Scratchpad).
- **Anpassbar (2.27)**: `k_text_mode` std|custom|none, `k_text` (max. 28), `k_size` s|m|l (0,8/1/1,25 über `--mbbj-size`), `k_colors` + `k_cap`/`k_tagbg`/`k_tagfg`/`k_accent`. PHP setzt CSS-Variablen per `style` (`mbbj_knopf_vars`, Schattierungen des Knopfs per `mbbj_hex_mix`, gleiche Rechnung in `admin.js` für die Live-Vorschau). CSS nutzt `var(--…, Standard je Look)`. Farbsets: MediaBees, Feuerwehr, Giftgrün, Eisblau, Pink, Schwarz-Weiß. Vorschau auf dunklem/hellem Footer umschaltbar.
- **Elementor-Widget „Spielhallen-Knopf“ (2.28)**: eigene Werte je Widget für Look, Text, Größe, Farben (leer = „Wie in den Einstellungen“), Ausrichtung responsiv; Position/Abstände/Geräte über Elementors „Erweitert“-Reiter (bewusst kein eigenes px-System im Backend, Elementor-Editor ist die bessere Vorschau). `mbbj_knopf_html($style, $class, $over)` nimmt Überschreibungen. Hauptschalter und „Nicht auf diesen Seiten“ gelten auch fürs Widget, im Editor wird es immer gezeigt (`mbbj_in_builder()`: ?elementor-preview, AJAX `elementor_ajax` beim Neuzeichnen, Edit-/Preview-Mode; teaser.css immer über `elementor/preview/enqueue_styles`).
- Live-Seite 2.27/2.28: `teaser.css` kam im Backend nicht an (Vorschau-Kacheln nur gelber Link), Ursache unbekannt. Seit 2.28.2 wird das Knopf-CSS auf der Einstellungsseite per `wp_add_inline_style` an `mbbj-admin` gehängt. Widget-Gruppe „MediaBees“ (`elementor/elements/categories_registered`) + „basic“, Fallback-Hook `elementor/widgets/widgets_registered` für Elementor < 3.5, Statuszeile „Elementor x erkannt“.
- Schwebend: `float_x`/`float_y` (px, 0–400), `float_hide_mobile`.
- Einstellungsseite hell/dunkel: `admin_theme` auto|light|dark (Umschalter oben rechts im Kopf, `form="mbbj-form"`), Klasse `mbbj-dark` am `<body>` per JS, Regeln am Ende von `admin.css`.
- Klick → Vollbild „STRENG GEHEIM!“ (kurzer Alarm) → Weiterleitung zur Spielhalle. Strg/Cmd-Klick öffnet normal.
- Einstellungen: Option `mbbj_teaser` (button, bee, url = `/spielhalle/`, place = footer|left|right, style, bee_first = 40 s, bee_every = 120 s, bee_max = 2 (1–20), exclude = Pfade je Zeile, Unterseiten zählen mit, `/` = nur Startseite). Zeiten ±15 % Zufall. Formular unter Einstellungen → Spielhalle (`mbbj_settings_page`, seit 2.26 im MediaBees-Look: Kopf mit Biene, 3 Einrichtungs-Schritte inkl. Prüfung ob die Seite existiert (`url_to_postid`), Knopf-Looks/Positionen als Bildkacheln mit echter Vorschau, Schalter, Kopier-Chips `mbbj_copy_chip`, klebende Speicherleiste; mit Beschreibung des Plugins, Link „Einstellungen“ in der Plugin-Liste neben „Deaktivieren“; KEIN zweiter Link hinter „Nach Updates suchen“, Nutzer fand das doppelt). Ranglisten bleiben unter Werkzeuge → Arcade-Rangliste.
- Nicht auf: 404, der Spielhallen-Adresse, Seiten mit `#mb404`, ausgeschlossenen Pfaden (Shortcode gibt dort nichts aus). In der Elementor-Vorschau zeigt der Shortcode den Knopf (nur CSS). „Weniger Bewegung“ = keine Biene. `?mbbj_biene=1` lässt die Biene sofort fliegen.
- Die eigene Seite heißt „Spielhalle“ (`/spielhalle/`), der Nutzer legt sie in Elementor an (Shortcode-Widget). Die 404 bleibt zusätzlich.

## Hinweise zur Live-Seite
- Auf mediabees.de läuft das Chat-Widget „Thor“ (`.thor-chat-host`). Die Spielhalle blendet es aus, solange das Spiel im Bild ist
  (Klasse `mb4-game-near` auf `<html>`, Regeln am Ende von `arcade.css`). Weitere Schwebe-Widgets dort ergänzen.
- Im Plugin „Admin Site Enhancements“ muss „Redirect 404 to Homepage“ **aus** sein.
- Test-URL: jede nicht vorhandene Adresse, z. B. https://mediabees.de/pollen-test-404

## Offene Idee: Monats-Gewinnspiel
Ein Honigglas pro Monat (auch für Privatpersonen). Noch nicht bauen. Voraussetzungen: Teilnahmebedingungen,
E-Mail nur zur Benachrichtigung (getrennt von der öffentlichen Rangliste, nach der Ziehung löschen, keine Newsletter-Kopplung),
Regel für Minderjährige, Prüfvorbehalt gegen Schummeln. Vorschlag: Verlosung unter allen Top-10-Einträgen des Monats.
