# Entscheidungen (PWA)

Kurze Entscheidungen dieses Repos. Übergreifende ADRs liegen im Backend unter `docs/decisions/` (kanonisch); hier nur, was die PWA allein betrifft.

## 31.12.2026: Mock-Tests mit Datumsbezug laufen an einem festen Tag

- **Entscheidung:** Specs, deren Ergebnis vom Kalendertag abhängt, bauen den Mock über `/__test/reset` mit `now` an einem festen Werktag auf und setzen danach zurück.
- **Grund:** Die CI wurde an Feiertagen und zum Jahresende rot (25.12. Feiertag statt Urlaub, 28.12. Demo-Abwesenheit in der Testwoche), ohne dass sich am Code etwas geändert hatte.

## 18.12.2026: Volle Berichtsheft-Woche kompakter, Wochenkopf entwirren (Karten C49851C6, D5A01908; gebaut 26.12.)

- **Entscheidung:** Gebaut sind „1 und 2“ aus dem Kurzblick: beschriftete Knöpfe neben der Zeit, leeres Wochenende in einer Zeile („+ Sa“, „+ So“ klappt beide Tage auf), kein zweites „Entwurf“, der Unterschied zur Zeiterfassung steht dabei („6:40 h weniger/mehr als im Bericht“), Lernfelder nach Zeit sortiert mit Balken (relativ zum größten). Am Handy sehen die Knöpfe 32 px hoch aus und haben 44 px Tippfläche, sonst wäre die Woche kaum kürzer. Jahr/KW-Felder und „Quellen“ bleiben offen sichtbar. Die Zeit „5:00 h“ bricht nicht mehr um (Karte 167E0AE0). Nach der Abnahme (26.12.): Die Wochenendzeile nennt die Daten, eine Woche ganz ohne Zeiten vergleicht nichts, am Handy steht der Unterschied in eigener Zeile.
- **Grund:** Antwort auf Frage 367C5006: Eine volle Woche ist sehr lang und der Wochenkopf unklar.

## 22.12.2026: Kalender und Urlaub leichter lesbar (Karte 63C682F2)

- **Entscheidung:** Am Rechner bekommt die Tagesspalte erst Platz, wenn ein Tag gewählt ist (ersetzt „Spalte immer reserviert“ aus U1). Sie öffnet 300 ms nach dem Klick, damit ein Doppelklick denselben Tag trifft. Der zweite Hinweis unter dem Raster entfällt, die Einleitung ist überall „Wähle einen Tag, um etwas einzutragen.“. Auf der Urlaubsseite entfallen die Links „Abwesenheiten“ und „Kalender“ (beides steht im Menü).
- **Grund:** Von Lino am 20.12. angenommen (Review 23CE9C33): „Homeoffice“ soll ganz lesbar sein, nichts doppelt.

## 04.12.2026: Die CSP der PWA kommt nur vom Backend

- **Entscheidung:** Die PWA setzt keine eigene Content-Security-Policy (kein `<meta http-equiv>`, keine Kopie im Mock-Server `scripts/serve-build.mjs`). Maßgeblich ist `PWAContentSecurityPolicy` im Backend (Hashes der Inline-Skripte, `blob:` für Bild-/PDF-Vorschau und Downloads).
- **Grund:** Die Richtlinie hängt an den Hashes des ausgelieferten `index.html`; eine zweite Fassung würde auseinanderlaufen. Geprüft wird deshalb gegen das echte Backend (`npm run test:e2e`, Test „CSP: preview of uploaded PDF and image …“ in `e2e/absences-p5.spec.ts`).

## 04.12.2026: Echt-Backend-E2E der Abwesenheiten mit vollem Chromium

- **Entscheidung:** `e2e/absences-p5.spec.ts` läuft mit `channel: 'chromium'` (neuer Headless-Modus) statt der Headless-Shell.
- **Grund:** Nur das volle Chromium hat den eingebauten PDF-Viewer; sonst zeigt die Vorschau den Hinweis „kann PDFs nicht selbst anzeigen“ und der `blob:`-iframe unter der CSP wird nie geladen. `npx playwright install chromium` installiert beide Varianten, CI braucht keine Änderung.

- 08.12.2026: Feiertagslisten mehrerer Jahre werden nur über `mergeHolidays` zusammengeführt, Listen über `holidayKey` geschlüsselt (`src/lib/planning/calendar.ts`). Grund: Server und Mock liefern Einträge über den Jahreswechsel in beiden Jahren; doppelte Schlüssel ließen die Kalenderseite abstürzen (CI-Lauf 47838520461).

## 09.12.2026 – Wochenplan-Summe rechnet erfasste Zeit statt Plan für vergangene Tage

- **Entscheidung:** Die Summe im Wochenplaner (`weekTotals` in `src/lib/week/plan-draft.ts`) zählt je Tag: vergangen = erfasste Zeit (Arbeit + Gutschrift, überwiegt den Plan, auch bei leerem Plan), heute = erfasst + noch bevorstehender Plan (Blöcke ab jetzt, nie weniger als erfasst), künftig = Plan. Der Hinweis „… unter Soll“ und die Tageszeile im Raster (`countedDaySeconds`) hängen nur an dieser Summe. Fehlen die erfassten Daten (Woche nicht geladen), gilt wie bisher der Plan.
- **Grund:** Mo/Di waren gearbeitet, aber nicht geplant; die Summe zeigte „zu wenig geplant“. Die Rechnung lebt in der PWA (live aus dem Entwurf); das Backend liefert nur `totals` mit reinem Plan, die PWA liest sie nicht. Erfasste Zeit kommt aus `GET /time/weeks/{isoWeek}` (`workSeconds + creditSeconds`), kein neuer Vertrag.
- **Offen:** Die Apple-App rechnet die Summe selbst (`WeekPlanDraft.swift`) und hat vermutlich denselben Fehler; nur gemeldet, nicht geändert.

## 09.12.2026 – Wochenplan: eine Momentaufnahme erfasster Zeit für Tageskopf, Liste und Summe

- **Entscheidung:** Die Seite hält genau eine `WeekActuals`-Momentaufnahme (erfasste Sekunden je Tag samt „heute“ und Uhrzeit des Abrufs) und gibt dieselbe an Raster-Tageskopf, Listenzeilen (`PlanRow`) und Wochensumme. Bei geöffneter Seite wird sie alle 30 s neu geladen (nur in der laufenden Woche, nicht im Hintergrund-Tab; schlägt der Abruf fehl, bleibt die alte). Tage mit erfasster Zeit benennen die Herkunft: „erfasst“ (vergangen) bzw. „erfasst + Plan“ (heute), im Raster am Tageskopf, in der Liste am Stundenwert (Handy: Spaltenüberschrift).
- **Grund:** Der Tageskopf „heute“ rechnete mit der eigenen 30-s-Uhr des Planers, Summe und erfasste Zeit blieben auf dem Stand des Seitenaufrufs; das erzeugte ein falsches Minus-Abzeichen. Die Liste zeigte „–“ an Tagen, die die Summe schon als erfasst zählte.
- **Offen:** Die Apple-App rechnet weiter selbst (`WeekPlanDraft.swift`); nur gemeldet.

## 09.12.2026 – Wochenplan: Tage ohne erfasste Zeit tragen ebenfalls ihre Herkunft

- **Entscheidung:** `daySource` kennt jetzt `recorded`, `mixed`, `remaining` und `plan`. Ein vergangener Tag mit Plan, an dem nichts erfasst ist, heißt „erfasst 0:00“ (Zählregel unverändert: erfasst überwiegt den Plan). Heute ohne erfasste Zeit nach Planbeginn heißt „noch Plan 6:30“ (nur der Rest des Plans zählt). Vor Planbeginn und für künftige Tage bleibt es beim Plan. Vergangene Tage ohne Plan und ohne erfasste Zeit bleiben ein leerer Tag („–“). Raster-Tageskopf, Liste (auch Handy) und Vorlese-Beschriftung nutzen dieselben Texte (`src/lib/week/day-source-text.ts`).
- **Grund:** Der angezeigte Wert (0:00 bzw. Rest) widersprach den sichtbaren Planblöcken, ohne dass erkennbar war, warum; die Beschriftung sagte sogar „Geplant –“.

## 16.12.2026: Verwundbare Unterabhängigkeiten von exceljs per `overrides` anheben

- **Entscheidung:** `package.json` hebt `unzipper` (unter `exceljs`, ^0.12.5) und `glob` (^14.0.6) per `overrides` an, wie schon `uuid`. Untergrenzen und Funktionsnachweis stehen in `src/lib/pwa/dependency-floor.test.ts`.
- **Grund:** exceljs 4.4.0 ist die neueste Fassung und verlangt die alten Versionen; exceljs ist nur Test-Werkzeug (devDependency), nichts davon wird ausgeliefert. Ein Ersatz der Bibliothek wäre eine zweite Lösung ohne Nutzen.

## 17.12.2026: Ungenutzte Texte fallen im Test auf

- **Entscheidung:** `src/lib/i18n/i18n.test.ts` verlangt, dass jeder Schlüssel wörtlich im Quelltext steht. Zur Laufzeit zusammengesetzte Schlüssel stehen als Muster in `COMPOSED_KEYS`; wer einen neuen baut, trägt ihn dort ein.
- **Grund:** 88 Texte waren unbemerkt liegen geblieben. Grenze: Unter einem Muster (z. B. `error.*`) fällt ein toter Schlüssel nicht auf.

## 17.12.2026: Eine Fristregel für Umfragen und Bestellrunden

- **Entscheidung:** Fristen aus dem Eingabefeld prüft nur `checkDeadline` (`src/lib/groups/format.ts`), auf den Neu- und Bearbeiten-Seiten.
- **Grund:** Dieselbe Regel stand viermal da.

## 17.12.2026: CI-Artefakte nur bei rotem Lauf

- **Entscheidung:** Uploads nur mit `if: failure()` und `retention-days: 3`; der Build wird nicht hochgeladen.
- **Grund:** Der Actions-Speicher war voll, `pwa-build` hat niemand heruntergeladen (das Backend-Image baut die PWA selbst).

## 20.12.2026: Die Prüfung gegen das echte Backend darf nicht still rot sein

- **Entscheidung:** Kein `continue-on-error` in `.github/workflows/ci.yml` (Test `src/lib/pwa/ci-workflow.test.ts`). Der Job „Playwright (real backend)“ läuft weiter nur wöchentlich und auf Anforderung und ist keine Pflichtprüfung; scheitert er, ist der Lauf rot.
- **Grund:** Er war seit mindestens 23.11. rot, der Lauf zeigte trotzdem „success“; die Specs liefen dem Vertrag 0.36 bis 0.44 hinterher.

## 20.12.2026: Trennzeichen vor Svelte-Blöcken mit `{' '}`

- **Entscheidung:** Ein Leerzeichen vor `·`, `–`, `(` oder `½` am Anfang eines `{#if}`/`{:else}`-Blocks steht als `{' '}`; `src/lib/i18n/separators.test.ts` prüft alle `.svelte`-Dateien.
- **Grund:** Svelte entfernt das Leerzeichen dort, in der Oberfläche stand „Homeoffice· Geplant“ (18 Stellen).

## 24.12.2026: Lizenzbeilage nur erzeugen, nicht einchecken (Karte D72AC02D)

- **Entscheidung:** `static/THIRD-PARTY-NOTICES.txt` steht in `.gitignore`; `build`, `dev`, `dev:mock` und `prepare` erzeugen sie. Das Backend-Image baut mit `npm ci && npm run build` und liefert sie weiter aus (Test `e2e-pwa/license-notices.spec.ts`).
- **Grund:** Jede Versionsanhebung machte die CI rot, bis jemand die eingecheckte Datei von Hand neu erzeugte.

## 25.12.2026: Eine Rückfrage, ein Fehlerblock, eine Ladeform (HIG B1, H1–H6, Karte 7DC6C5E0)

- **Entscheidung:** Löschen, Widerrufen und Abschalten fragen über `confirmAction` (`src/lib/confirm.svelte.ts`) mit einem Knopf, der die Tat nennt; kein `window.confirm` dafür. Ladefehler zeigen `LoadError` („Erneut versuchen“ lädt die Seite neu, ohne Neustart der App), Ladezeiten `Skeleton`; vor dem Start der App steht eine Platzhalterform (`static/boot.css`, weil die CSP des Backends keine Inline-Skripte erlaubt). Leere-Meldungen nur nach erfolgreichem Laden. Der Handy-Monat im Kalender nennt Einträge mit Kurzwort statt Farbpunkt.
- **Grund:** HIG-Prüfung: ein Blocker und sechs hohe Befunde. Ein gemeinsamer Weg je Zweck statt Einzellösungen je Seite; Rückfrage statt Rückgängig, weil die Schnittstelle gelöschte Einträge nicht wiederherstellt.

## 01.01.2027: Standardzeitraum der Urlaubsplanung höchstens 18 Monate (Karte FB299390)

- **Entscheidung:** `defaultFilters` (`src/lib/vacation/planner.ts`) nimmt das Ende des Folgejahres, aber nie mehr als 18 Monate ab heute.
- **Grund:** Von Januar bis Juni war „bis Ende nächsten Jahres“ länger, als der Server erlaubt; die Seite zeigte nur einen Fehler.

## 02.01.2027: Ein Build der App für alle Image-Architekturen (Karte D0997EE2)

- **Entscheidung:** Kein Umbau in diesem Repo, nur ein Hinweis in `scripts/build-info.ts`. Das Backend (`docker.yml`) baut die App einmal je Lauf und gibt beiden Architekturen dieselben Dateien; die CI dort vergleicht sie.
- **Grund:** Das Baudatum steckt in den Skripten (ohne Revision erkennt die App daran eine neue Fassung); getrennte Bauten ergaben verschiedene Dateinamen.

