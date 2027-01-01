**URLAUBSPLANUNG ZUM JAHRESWECHSEL (01.01.2027, PR #35, Karte FB299390, f-b2a3266b):** Von Januar bis Juni zeigte die Urlaubsplanung nur einen Fehler (Standardzeitraum „bis Ende nächsten Jahres“ länger als 18 Monate); jetzt höchstens 18 Monate, Test mit festem Datum. Offen fürs Backend-Repo: `GET /vacation/suggestions` ohne `to` rechnet denselben zu langen Zeitraum, und die Meldung zu `range_too_large` nennt in der PWA „366 Tage“.

**KURZBLICK BERICHTSHEFT, NACHFORDERUNG (01.01.2027, Karte C49851C6, f-07a2dd0b):** Nur angesehen, kein Code. Volle Woche am Handy und Rechner lesbar (Stand `4eee99f`, Attrappe, Test-VM); die Umbrüche aus 167E0AE0 sind weg. Bericht und Karteneinträge liegen im Orchestrator (`runtime/pflege/kurzblick-berichtsheft-2027010*`).

**BERICHTSHEFT KOMPAKT (26.12.2026, Branch brain/timetrack-reportbook-d5a01908-1226, Karten D5A01908 und 167E0AE0):** Knöpfe neben der Zeit, leeres Wochenende in einer Zeile, ein Status, Unterschied zur Zeiterfassung genannt, Balken je Lernfeld. Unit-Tests `reports-pages.test.ts`, E2E und Bilder `e2e-mock/reports-layout.spec.ts` (`SCREENSHOT_DIR`). Entscheidung: `docs/entscheidungen.md`. Kein Deploy.

**HIG-HOCH (25.12.2026, Branch brain/hig-high-7dc6c5e0-1225, Karte 7DC6C5E0):** Rückfrage vor Löschen/Widerrufen/Abschalten, Ladeformen, Ladefehler mit „Erneut versuchen“, Zeiterfassung am Handy oben, Handy-Kalender mit Kurzwörtern, Entwicklertexte weg. Details: [HIG-HIGH](handoffs/HIG-HIGH.md), Entscheidung: `docs/entscheidungen.md`. Kein Deploy.

**LESBARKEIT (22.12.2026, Branch brain/calendar-readability-63c682f2, Karte 63C682F2):** Tagesspalte im Kalender erst nach Auswahl eines Tages, Einleitung einzeilig; Urlaub ohne Doppel-Links, kleinere Vorschau-Zahl, am Handy „Anspruch ändern“ unten und Formel einklappbar. 459D0F6A war schon in main (f44650d). Test: `e2e-mock/calendar-readability.spec.ts`. Kein Deploy.

**AUFRÄUMEN (24.12.2026, PR #27, Karten D72AC02D und F00A89C1):** Lizenzbeilage wird nur noch erzeugt (nicht eingecheckt). Einmal-Skripte für Bilder/Analyse und nur im Test benutzte Funktionen sind entfernt. Sichtbar ändert sich nichts.

**TRENNZEICHEN (20.12.2026, Branch brain-f50f-day-detail-spacing, Nachforderung f-50f41f51):** Tagesdetail im Kalender zeigte „Homeoffice· Geplant“. Ursache: Svelte schneidet Leerraum am Anfang eines `{#if}`-Blocks ab. 18 gleiche Stellen behoben (`{' '}`), Wächter `src/lib/i18n/separators.test.ts`; E2E `calendar-phone-chips.spec.ts` und `stage3-planning.spec.ts` prüfen das Tagesdetail. Kein Deploy.

**E2E-BACKEND (20.12.2026, Branch brain-f5f21a3b-real-backend-e2e, F5F21A3B und 459D0F6A):** „Playwright (real backend)“ wieder grün (lokal 201 bestanden, 1 übersprungen: S3-Upload ohne S3Mock). Alle roten Fälle waren veraltete Specs (Vertrag 0.36 bis 0.44: Status „erfasst“, Modul Gruppen, Rechte-Vorauswahl, neue MCP-Werkzeuge, Mail mehrteilig, Passwortprüfung, Sitzungsende nach Wiederherstellung) oder datumsabhängig (Woche 47/2026 liegt jetzt in der Vergangenheit). `continue-on-error` entfernt (`ci-workflow.test.ts`). Handy-Kalender: „Büro 08:00–16:30“ mit Leerzeichen (`calendar-phone-chips.spec.ts`; Bilder mit `CALENDAR_SHOTS=<ordner>` aus `stage3-planning.spec.ts`). Kein Deploy.

**AUFRAEUMEN-1217 (17.12.2026, Branch k1/entflechten-1218):** Keine sichtbare Änderung. CI lädt Artefakte nur bei rotem Lauf (3 Tage), das nie geladene `pwa-build` entfällt. 88 ungenutzte Texte, `FilterBar`, `SectionHeading` und tote Funktionen gelöscht; `i18n.test.ts` lässt ungenutzte Schlüssel jetzt scheitern. Fristregel von Umfrage und Bestellrunde (neu und bearbeiten) in `checkDeadline`. 1472 Unit-Tests, Mock-E2E 301 bestanden (105 übersprungen), PWA-E2E grün. Details: [AUFRAEUMEN-1217](handoffs/AUFRAEUMEN-1217.md).

**DEPENDABOT (16.12.2026, main, BE3549C9):** PR #21 (11 Minor/Patch-Updates) mit neu erzeugter Lizenzbeilage; Alerts `unzipper` (hoch) und `glob` (mittel) über `overrides` geschlossen. Lokal: 1469 Tests, Check, Build, Mock-E2E 299 bestanden (105 übersprungen), PWA-E2E 14 bestanden.

**WOCHENPLAN-HERKUNFT-0 (09.12.2026, main):** Runde 3 der Nachbesserung: vergangener Tag mit Plan ohne erfasste Zeit zeigt „erfasst 0:00“, heute ohne erfasste Zeit nach Planbeginn „noch Plan …“ (Raster, Liste, Handy, Vorlese-Beschriftung); `daySource` hat die Quellen `recorded|mixed|remaining|plan`. Tests `plan-draft.test.ts`, `PlanRow.test.ts`, `WeekGrid.test.ts`, E2E `plan-week-recorded.spec.ts` (Szenario `idle`). Entscheidung: `docs/entscheidungen.md`. Kein Deploy.

**WOCHENPLAN-NACHBESSERUNG (09.12.2026, main):** Folgeauftrag nach Abnahme von 99be32b: Liste (`PlanRow`) und Raster-Tageskopf lesen dieselbe `WeekActuals`-Momentaufnahme wie die Wochensumme (Seite lädt sie alle 30 s neu, `+page.svelte`), kein falsches Minus-Abzeichen bei offener Seite; erfasste Tage heißen „erfasst“ / „erfasst + Plan“. Tests: `plan-draft.test.ts`, `PlanRow.test.ts`, `WeekGrid.test.ts`, E2E `plan-week-recorded.spec.ts`, Bilder über `plan-week-shots.spec.ts` (`WEEKPLAN_SHOTS`/`WEEKPLAN_STAGE`). Entscheidung: `docs/entscheidungen.md`. Kein Deploy.

**WOCHENPLAN-ERFASST (09.12.2026, main):** Wochenplaner-Summe zählt vergangene Tage mit erfasster Zeit (überwiegt den Plan, auch bei leerem Plan), heute erfasst + Rest des Plans, künftig den Plan; „unter Soll“ und die Tageszeile im Raster hängen nur daran (`weekTotals`/`countedDaySeconds`, `src/lib/week/plan-draft.ts`). Backend unverändert (Rechnung liegt in der PWA), Apple-App rechnet selbst und ist nur gemeldet. Unit `plan-draft.test.ts` (erst rot), E2E `e2e-mock/plan-week-recorded.spec.ts` (hell/dunkel). Entscheidung: `docs/entscheidungen.md`. Kein Deploy.

**CI-ROT-0812 (08.12.2026, Branch fix/ci-rot-0812):** Wöchentlicher CI-Lauf 47838520461 war rot: Die Mock-Demodaten legen „Berufsschulferien“ ab Montag+21 an, seit 07.12. über den Jahreswechsel; die Kalenderseite lud sie je Jahr doppelt und stürzte ab (`each_key_duplicate`). Echter Fehler, trifft auch das echte Backend (Winterferien). Behoben mit `mergeHolidays`/`holidayKey`, E2E `e2e-mock/calendar-newyear.spec.ts`. Offen: der optionale Job „real backend“ ist seit Wochen rot (nicht blockierend, zuletzt 7 Specs).

**CSP-VORSCHAU (04.12.2026, Branch `csp-dateivorschau`, E21260E8):** Echte Dateivorschau nach Upload (PDF im `blob:`-iframe mit Chromiums PDF-Viewer, JPEG, „In neuem Tab öffnen“) unter der erzwungenen Produktions-CSP des Backends geprüft: kein Verstoß, keine Code-/CSP-Änderung. Neuer Echt-Backend-Test in `e2e/absences-p5.spec.ts` (1280/390 px, hell/dunkel, Verstoß-Mitschnitt mit Gegenprobe; rot belegt mit CSP ohne `blob:`); die Datei läuft jetzt in vollem Chromium (PDF-Viewer). Altfehler Kalender-Legende im selben Spec behoben. Details: [CSP-VORSCHAU](handoffs/CSP-VORSCHAU.md), Entscheidungen: [entscheidungen.md](entscheidungen.md).

**DEPENDABOT (28.11.2026, main, C379644B):** PR #15 (11 Minor/Patch-Updates) gemergt (`37c7181`), PR #14 jsdom 31.0.1 folgt mit diesem Stand. uuid-Alert #1 geschlossen (override `exceljs → uuid ^11.1.1`, Test `src/lib/pwa/dependency-floor.test.ts`). Details und Stolperstellen: `docs/handoffs/DEPENDABOT-2026-11-28.md`. Kein Deploy.

**CI-CONTINUE-TIMER (26.11.2026, main, `453c3ae`):** CI-Run 45860005635 nach `4b35ace` rot: Der Mock-Seed plant den Donnerstag der laufenden Woche als Schultag, der Timer folgt seitdem dem Schulplan, `continue-timer` (short gap) erwartete „Arbeit“. Der Test setzt den Plan von heute jetzt auf Büro und stellt ihn danach wieder her (App unverändert). Lokal check 0/0, 1448 Unit, 290 Mock-E2E (88 skipped); CI 45866342140 grün. Danach im Lauf 45867843033 (nur Doku) zweiter Flake `w3-week-perf` „unfetched week“: Zwei Klicks auf „zurück“ vor dem `href`-Update gingen nur eine, vorgeladene Woche zurück. Der Test wartet jetzt auf das Vorladen, geht in zwei bestätigten Schritten zurück und hält den Request an einer Sperre statt 1,5 s zu warten (10× wiederholt grün, volle Suite grün). Kein Deploy.

**SCHULZEIT (26.11.2026, main):** Schulzeit nur noch über „Schultag buchen“ (legt immer einen Abschnitt Art „Schule“ an; Zeiten aus Plan oder letztem Schultag, änderbar). Markierung „Schultag (Gutschrift)“ nicht mehr wählbar, alte Tage zeigen „Uhrzeiten nachtragen“. Timer folgt Plan „Schule“ und fragt bei Arbeit am Schul-Ort; Wochenhinweis „Schule geplant, nichts gebucht“; Freistellungs-Hinweis; neue Prüfliste `/time/school-check`. E2E `e2e-mock/school-booking.spec.ts`. Details: [SCHULZEIT](handoffs/SCHULZEIT.md).

**UX-SCHULZEIT (26.11.2026, main, nur Analyse):** Alle Wege, Schulzeit zu buchen, durchgespielt (Abschnitt „Schule“, Markierung „Schultag (Gutschrift)“, Plan „Schule“, Timer mit Art „Arbeit“ am Schul-Ort, Freistellung, Import) und Vorschlag „Schultag buchen“ als einziger Weg: [docs/ux/schulzeit.md](ux/schulzeit.md). Kein Umbau; Entscheidung Lino per Review.

**MARKED-DAYS (26.11.2026, main):** Wochenplaner-Raster tönt Spalten mit genehmigtem Urlaub, Krank, Freistellung und Feiertag wieder (seit `8c2076c` fehlte jede Hervorhebung, nur die Schraffur sollte weg). Neue E2E `e2e-mock/marked-days-visible.spec.ts` (Kalender + Planer, hell/dunkel, erst rot). Mock-Seed hält die Demo-Abwesenheiten im laufenden Jahr (Mock-CI war seit 23.11. rot). Nachtrag: Markieren per Ziehen im Monatsraster hebt jetzt alle Tage gleich hervor, auch Urlaub, Feiertag und den Tag unter dem Zeiger (`drag-select-visible.spec.ts`). Details: [MARKED-DAYS](handoffs/MARKED-DAYS.md).

**PWA-UPDATE-MIX (14.11.2026, main):** Meldung „Die Anwendung konnte nicht geladen werden. Es läuft gerade ein Update.“ lässt sich nur nachstellen, wenn ein altes und ein neues Backend gemischt ausliefern. A→B mit altem Service Worker lädt fehlerfrei. Fix: Der Service Worker fragt gehashte Dateien bei 404/HTML bis zu 10-mal erneut an (Precache und cacheFirst, verworfene Bodys werden abgebrochen). Die Recovery registriert vor dem Neuladen einen frischen Worker. Neue E2E `e2e-pwa/mixed-versions.spec.ts` (Hook `/__test/flaky`, auch über 30 Minuten). Vermutliche Betriebsursache: `update.sh` lässt `timetrack_backend-pinned` auf dem alten Image (Backend-Branch `fix/update-pinned-service`, am Server ungeprüft). Offen: `vacation-bookings` „timer start on today“ ist am Wochenende rot (auch ohne diesen Fix). Details: [PWA-UPDATE-MIX](handoffs/PWA-UPDATE-MIX.md).

**PWA-OFFDAY Nachprüfung (03.11.2026, Branch `pwa-offday`, auf `8c2076c`):** Vergangene E2E-Urlaubsfixture erhält ein am Testdatum gültiges Arbeitsmodell; Markierung bleibt `vacation`, zusätzlich an der API geprüft. Neue Komponentenregression bestätigt aktivierte Plus-Aktionen für Urlaub/Krank/Freistellung/Feiertag: im geprüften Quellcode keine verbliebene `disabled`-Bindung. Direkter Playwright-Aufruf verwendet vorhandenes `build/`; vor externer Wiederholung frisch bauen. `npm run check`: 0 Fehler/0 Warnungen; `npm test`: 1403 Tests (133 Dateien) grün; frischer Mock-Produktionsbuild erfolgreich. Beide Browser-Specs weiterhin extern offen (Sandbox-EPERM), Gutschrift unverändert/offen. Befunde und genaue Wiederholungsbefehle: [PWA-OFFDAY](handoffs/PWA-OFFDAY.md). Nur Paketklon geändert, kein Push.

**PWA-OFFDAY (03.11.2026, Branch `pwa-offday`, Basis `ff06ddd`):** PLAN-OFFDAY/VB1 im frischen temporären Klon geprüft und ergänzt: Sperren für manuelle Planung/Buchungen bereits entfernt; verbliebene Sperr-Schraffur im Raster entfernt, Planmodus und zugängliche Blockdetails auch an markierten Tagen sichtbar. Neutrale deutsche Hinweise bleiben, Gutschrift an Urlaubstagen unentschieden/unverändert; Ausnahme Folgewochen-Kopie bleibt. `npm run check`: 0 Fehler/0 Warnungen; `npm test`: 1401 Tests grün (132 Dateien). Mock-E2E ergänzt, nur 7 Tests per `--list` erkannt; Playwright-Ausführung wegen Sandbox-EPERM offen. Registry nicht erreichbar; Prüfungen mit in den Klon kopierten vorhandenen Abhängigkeiten. Kein Push, keine Migration. Übergabe und nächster Schritt: [PWA-OFFDAY](handoffs/PWA-OFFDAY.md).

**FOLLOW-WEEK (03.11.2026, Branch `pwa-follow-week`, Basis `6938ae7`):** Folgewochen-Kopie lässt Zieltage mit `blockedBy` Urlaub, Krank, Freistellung oder Feiertag unverändert, auch bei „Überschreiben“. Vorhandene Pläne bleiben erhalten, leere markierte Tage bleiben leer (Nutzerentscheidung 02.11.2026, Apple-Parität). Keine Vertrags- oder Migrationsänderung. `npm run check`: 0/0; `npm test`: 1389 grün. Drei betroffene Mock-E2E-Specs angefordert, aber vor Testbeginn durch Sandbox (`listen EPERM`) blockiert; Mock-Build erfolgreich, Browser-Prüfung offen. Prüfungen und Übergabe: [FOLLOW-WEEK](handoffs/FOLLOW-WEEK.md).

**CLOCK-TESTS (03.11.2026, Branch clock-tests):** `e2e-mock/continue-timer.spec.ts` war uhrzeitabhängig (Segment „vor 90 Minuten“ lag kurz nach Mitternacht am Vortag, 2 der 5 Tests scheiterten belegt um 00:45). Neu: `pinClock(page)` in `e2e-mock/helpers.ts` pinnt Browseruhr (`page.clock.install`) und Mock-Uhr (Testhook `POST /__test/clock {now}` in `scripts/serve-build.mjs`, nur mit TEST_HOOKS, `/__test/reset` setzt zurück) auf 12:00 UTC des Berliner Tages. Geprüft: Lauf um 00:45 Berlin grün (alt: rot) sowie mit künstlicher Node-Systemzeit 00:40, 01:30, 11:00, 13:30 Berlin grün; Simulationen deutlich vor der echten Uhrzeit verfälscht Playwrights Browseruhr (Artefakt der Date-Shim, kein Testfehler). Übrige Specs/Unit-Tests: relative Zeiten (`ageMinutes`, `Date.now()-…`) sind tagesgrenzenunabhängig, Unit-Tests nutzen feste `NOW`; keine weiteren belegten Fehler. `npm run check` im Hauptcheckout: 0 Fehler (kein Repo-Problem).

**OAUTH-CONSENT (02.11.2026, Branch oauth-consent):** Zustimmungsseite liest Vertrag 0.44.0: alle `availableScopes` wählbar (Vorbelegung `scopes`, Schreibrechte ergänzbar), Hinweis ohne angefragte Rechte, mindestens ein Recht nötig; Mock wie Backend. Details: `docs/handoffs/OAUTH-CONSENT.md`.

**PLAN-OFFDAY (02.11.2026, Branch plan-offday):** Wochenplaner (Raster und Liste) erlaubt Planblöcke auch an Urlaubs-, Krank-, Freistellungs- und Feiertagen (Vertrag 0.42.0, ADR-0035-Vorschlag): Sperre über `blockedBy` entfernt, Server-Plandauer zählt als geplante Mehrzeit, ruhiger Hinweis. Details: `docs/handoffs/PLAN-OFFDAY-pwa.md`.

**SEC-clients (02.11.2026, Branch sec-clients):** PWA liest Vertrag 0.41.0: Rückfallpasswort 16 Zeichen und `weak_password`, 429 mit Retry-After, Export mit Re-Login und automatischer Wiederholung, Speicherkontingent (Admin-Felder, 413), Zustimmungsseite mit „Nicht verifizierter Client“, leise Abmeldung bei beendeter Sitzung. Details: `docs/handoffs/SEC-clients-pwa.md`.

**VB1 (02.11.2026, Branch vacation-bookings):** Buchungen an Urlaub/Krank/Freistellung/Feiertag waren in der PWA nie gesperrt (nur die Planung auf Blocktagen, unverändert); neu: ruhiger Hinweis „Buchung an Urlaubstag: Die gebuchte Zeit zählt als Überstunde.“, Ist-Pille im Monatsraster, Tests. Details: `docs/handoffs/VB1-pwa.md`.

**UI-FIXES (02.11.2026, Branch ui-fixes):** Einstellungen/Verwaltung springen nicht mehr (Menü sticky bei natürlicher Position, Sitzungsprüfung höchstens alle 20 s, Mindesthöhe der Inhaltsspalte); Urlaub im Kalender deutlicher (Tönung, Pill, Handy-Zelle, Filter-Hinweis). Details: `docs/handoffs/UI-FIXES.md`.

**Stand 01.11.2026:** `main` 4a71c83 (Vertrag 0.39.0 gelesen: Archiv-Orte, `/admin/apns`, Apple-Geräte, Link wieder sichtbar). Offene Punkte und Stolpersteine (jsdom-Reparatur, Mock-Build): `docs/handoffs/SESSION-2026-11-01.md` im Backend-Repo.

**P14e-pwa (30.10.2026):** Admin-Seite `/admin/apns` (Zustand ohne Schlüssel, Live-Prüfung bei Apple je Bundle-ID/Umgebung, Vertrag 0.38.0) und Karte „Apple-Geräte“ in den Benachrichtigungen (Liste, Testmitteilung, Entfernen). 1340 Unit-Tests, Mock-E2E 248 grün; gegen das echte Backend ungeprüft.

**U9 (30.10.2026):** Stimmenmatrix im Gruppenmodul mit Seitenumbruch (25 je Seite, Summen über alle); Monatskopf und Statistik rechnen den Saldo nur bis gestern (heute separat, `includesToday: false`); An/Aus-Optionen (Rundung, Fahrtzeit, Pausen überspringen, Ruhezeit, Transparenz, Statistik „gerundet“) sind echte Schalter. 1333 Unit-Tests, Mock-E2E 248 grün.

# Stand der PWA – 26.10.2026 (Paket P15 im Worktree, uncommittet)

## Paket G2-pwa (30.10.2026, Branch g2-groups, nicht gemergt)
Gruppenmodul (Vertrag 0.37.0/0.37.1, ADR-0033): **seit 0.37.1 zeigt der Besitzerbereich den Teilnehmerlink jederzeit wieder (Kopieren/Teilen/Öffnen); nur ältere Zeilen ohne gespeicherten Link brauchen einmal „Link erneuern“.** öffentliche Seite `/g/<token>` ohne Anmeldung und ohne App-Hülle (Umfragen mit Ja/Vielleicht/Nein, Bestellrunden mit Übernehmen und Export, Bearbeitungsschlüssel im localStorage), Besitzerbereich `/groups` (Umfragen, Bestellrunden, Kataloge, Link nur einmalig, erneuern), sechster Modulschalter `groups`, Service Worker ohne Gruppen-Daten im Cache, Mock und Tests. Details: `docs/handoffs/G2-pwa.md`.

## Paket U4-pwa (29.10.2026, Branch u4-pwa-bugs, nicht gemergt)
Vertrag 0.36.0: Abwesenheitsstatus je Art (`recorded`/„erfasst“, Statusauswahl nur bei Urlaub, unbekannte Status tolerant), Zeitkonto ohne laufenden Tag mit getrenntem „Heute: …, fließt morgen ein“, Konto-Mail als einzige Recovery-Adresse, Zeigercursor für klickbare Elemente, stabile /absences-Filter (Fokus bleibt beim Tippen). Details: `docs/handoffs/U4-pwa.md`.

## Paket U1-pwa (29.10.2026, Branch u1-calendar-planner, nicht gemergt)
Kalender und Planer passen ohne Seitenscroll in 1366x768 und 1920x1080 (Variante `fit`); Monatsraster neu (Pills statt Mini-Zeitleisten, durchgehende Abwesenheitsbalken, KW-Spalte mit Link auf /week), Wochenmodus entfernt, ein Segmented-Umschalter (Monat/Jahr, Raster/Liste). Details: `docs/handoffs/U1-pwa.md`.

## Paket W3-perf (27.10.2026, Branch w3-week-perf, nicht gemergt)
Wochenwechsel schneller: Lesecache für Referenzdaten und Wochen, Prefetch der Nachbarwochen im Leerlauf, Stale-while-revalidate statt Skelett. Details und Messung: `docs/handoffs/W3-perf.md`.
## Paket C2-pwa (27.10.2026, Branch c2-month-calendar, nicht gemergt)
Monatskalender im Stil des Wochenplaners: Mini-Zeitleisten je Tag, schraffierter Urlaub, Monatskopf mit Ist/Soll/Saldo, schwebende Aktionsleiste, Jahresübersicht, Nachbarmonate vorgeladen, axe sauber. Details: `docs/handoffs/C2-pwa.md`.

## Paket P13-pwa (27.10.2026, Branch p13-plan-blocks, nicht gemergt)
Planer (Raster und Liste) mit mehreren Planblöcken pro Tag (Vertrag 0.35.0, ADR-0031): Malen/Teilen/Pause/Verbinden mit Arten (Farbe, Icon, Muster, Tastatur), ganze Blockliste beim Speichern, Planungshinweise, Wochenkarten und Tagesdetail mit Blöcken und Plan-Ist-Differenz, Freigabe ohne Ort/Notiz, Rückfall auf den Einzelblock bei API < 0.35.0, Mock validiert wie das Backend. Details: `docs/handoffs/P13-pwa.md`.

## Paket N3-pwa (26.10.2026, Branch n3-week-vacation, nicht gemergt)
Urlaub (geplant/beantragt/genehmigt, auch Halbtage) erscheint in der Wochenübersicht als Icon-Chip (schraffiert bis genehmigt) mit Tooltip/aria-Text, im Tagesdetail mit Link zur Urlaubsübersicht; falscher Warn-Chip an freien Tagen entfernt. Details: `docs/handoffs/N3-pwa.md`.

## Paket N2-pwa (26.10.2026, Branch p15-profile-adjustments, nicht gemergt)
Globale Zeitanzeige (h:mm/Dezimal, klickbar), Urlaubsantrag-Rest ohne nicht eingereichte Planung, Kalender-Monatsraster mit Punkten (Phone), Woche mit Tagespanel statt Tagesseite (`/time` leitet auf `/week` um), Planer mit fester Speichern-Leiste und Urlaub im Raster, Kalender-Abos `/settings/calendar-feeds` (Vertrag 0.31.0). Details und offene Punkte: `docs/handoffs/N2-pwa.md`.

## Paket P15 (Rechtsprofile, Zeitkonto-Anpassungen, Prüfmarkierungen)

Die PWA lädt die Rechtsprofile aus Vertrag 0.30.1 und speichert die Wahl in datierten Arbeitsmodell-Versionen. Die Tagesansicht zeigt Pausen- und Rechtswarnungen, Quellen und den Hinweis „Informative Hinweise, keine Rechtsberatung“; Unterrichtsstunden lassen sich für das Jugendprofil erfassen. Der grafische Wochenplaner verwendet die geladenen Profilgrenzen. Die Zeitkonto-Seite listet Anfangsstand und Korrekturen paginiert und löscht einzelne Anpassungen nach Bestätigung. In der Zeitübersicht sind zu prüfende Tage filterbar; ein Segment lässt sich mit Revision als geprüft markieren. Mock, Unit-Tests und Mock-E2E-Spec `e2e-mock/p15.spec.ts` sind ergänzt. Details und Grenzen: `docs/handoffs/P15.md`.

Prüfstand: `npm run check` und `npm test` grün, Mock-E2E im Produktions-Build grün (siehe N2-pwa). Commit `P15: ...` auf dem Branch.

## Paket X4 (Review-Fixes Statistik und Lizenzbeilage; Branch `x4-review-fixes`, 25.10.2026)

Statistik-Fallback ohne `/time/statistics`: Ein 404 `module_disabled` von `/absences` (Planungsmodul aus) gilt als leere
Abwesenheitsliste (`absencesAvailable: false`, Anzeige „Abwesenheiten nicht verfügbar“), alle anderen Fehler bleiben
sichtbar. `THIRD-PARTY-NOTICES.txt` enthält jetzt auch gebündelte devDependencies (`@lucide/svelte`, `cn`,
`tailwind-variants`, `svelte`, `clsx` …), ermittelt aus den Importen in `src/`. Details: `docs/handoffs/X4.md`.

## Paket CX2 (Stabilität, Lizenzbeilage, Barrierefreiheit; Branch `cx2-stability`, 24.10.2026)

Der Mock-E2E-Befehl baut jetzt die PWA mit Mock-Modus und startet den statischen
Build mit Mock-API. Ein Setup lädt die Anmeldeseite vorab; ein automatisches
Fixture setzt den API-Zustand vor jeder Spec-Datei zurück; Tests derselben Datei
teilen ihren Zustand. Ein Worker und 120 Sekunden
Testlimit bleiben fest. Vitest erhält 30 Sekunden für Tests und Hooks; der
umgebungsabhängige Push-E2E erhält 120 Sekunden.

Der Build erzeugt `THIRD-PARTY-NOTICES.txt` (im Hilfe-Dialog verlinkt) aus
Paketmetadaten und Lizenzdateien. Details und Lizenzgrenze bei axe:
`docs/LIZENZEN.md`. Eine axe-Spec prüft Anmeldung, Heute, Zeit, Berichtsheft,
Urlaub und Profil auf WCAG A/AA-Regeln. Befunde konnten in dieser Sandbox noch
nicht im Browser gemessen oder behoben werden, da lokale TCP-Listener und der
Chromium-Prozess vom Betriebssystem mit `EPERM` abgewiesen werden. Handoff und
Prüfstand: `docs/handoffs/CX2.md`. Der Commit ist ebenfalls blockiert, weil die
Git-Indexdatei dieses Worktrees außerhalb der beschreibbaren Wurzel liegt.

Projektstatus: Alpha. Das Repository ist seit 17.10.2026 öffentlich (AGPL-3.0-only). Die PWA läuft im Stand P2 auf der privaten Live-Testinstanz des Betreibers (ausgerollt 16.10. abends); eine Produktionsinstanz wird eingerichtet. Seit P2 gab es nur CI-/Dokumentationsänderungen (W1, D3), keine Änderungen an `src/`.

Kanonisches Projektgedächtnis liegt im Backend-Repo (`../timetrack-backend/docs/STATUS.md`, ARBEITSPLAN.md, ADRs). Dieses Dokument beschreibt den tatsächlichen Stand der PWA.
Frühere Paketstände und Details: `docs/handoffs/*.md` (L1 bis L23, P1, X1).

## Paket X1-review (Codex-Review-Funde; 24.10.2026, Branch x1-review-fixes, nicht gemergt)
Planer behält Änderungen während des Speicherns, Statistik-Fallback zeigt Fehler/„Kontostand nicht verfügbar“ statt falscher Nullwerte, Offline-Seite kehrt zur angefragten Seite zurück. Details: `docs/handoffs/X1-review.md`.

## Paket P12 (Wochensaldo, Statistik, stornierte Einträge, Woche; 23.10.2026, Branch p12-stats-trash-week, nicht gemergt)
Kalender zeigt unter der KW die Differenz zum Wochensoll (laufende Woche neutral „noch X offen“). Neue Seiten `/stats` (Diagramme als eigene SVG, Datenschicht austauschbar) und `/time/cancelled` (Wiederherstellen, endgültig löschen einzeln/mehrfach/alle mit getipptem Wort; Endpunkte nach Entwurf, Funktionserkennung, Mock). `/week` merkt die letzte Woche (sessionStorage) und zeigt Abwesenheiten mit Warnung für geplant/beantragt. Details: `docs/handoffs/P12.md`.

## Paket J2 (Layout-Sprung, zweiter Anlauf, 26.10.2026, Branch j2-layout-jump, nicht gemergt)
Ursache: `{#key pathname}` im App-Layout baute bei jedem Seitenwechsel auch die Einstellungsnavigation neu auf (DOM-Knoten und eigene Scrollposition der Navigation gingen verloren, Navigation sprang nach oben). Jetzt bleibt die Navigation je Bereich gemountet (`sectionShell` in `nav.ts`, Key plus Fehlergrenze im `SettingsShell`). Zusätzlich: `/stats` erzeugte auf Telefon/Tablet seitliches Überlaufen (Grid ohne `minmax(0,1fr)`). Alle 40 Routen messen sich in vier Fenstergrößen unverändert (Mock-E2E `e2e-mock/layout-routes.spec.ts`). Details: `docs/handoffs/J2-pwa.md`.

## Paket J1 (Layout-Sprung in den Einstellungen, 23.10.2026, Branch j1-layout-jump, nicht gemergt)
Ursache: Scrollleiste erschien/verschwand je nach Seitenhöhe (Inhalt sprang 15 px) → `scrollbar-gutter: stable` global. `/admin/mail` stand in der Einstellungsnavigation, öffnete aber ohne sie → gemeinsames `SettingsShell` auch dort. Einstellungsnavigation ist jetzt unter der Kopfzeile sticky und scrollt selbst. Mock-E2E `e2e-mock/layout-stability.spec.ts` misst Navigation und Inhaltsspalte über alle Einstellungsseiten (Desktop, hoch, Telefon). Details: `docs/handoffs/J1.md`.
## Paket P11 (grafischer Wochenplaner, 23.10.2026, Branch p11-week-planner, nicht gemergt)
`/plan` zeigt ein Zeitraster (Mo–So, 05–23 Uhr): Blöcke malen (Pinsel mit Art und Ort, Radierer), verschieben, Länge ändern, Alt-kopieren, Mehrfachauswahl, Kontextmenü, Tastatur, lokales Undo/Redo, Standardwoche/Letzte Woche/Auf Folgewochen kopieren, Hinweise nach `arbzg-adult-de`, Ghost der tatsächlichen Zeiten, Phone mit Tagesansicht. K1-Formularliste bleibt als Ansicht „Liste“. Backend unverändert; ein Plan pro Tag (kein Teilen/Überlappen). Details und Backend-Wünsche: `docs/handoffs/P11.md`.

## Paket E1 (Favicon und Fehlerseiten, 23.10.2026, Branch e1-favicon-errors, nicht gemergt)
Ursache des gelegentlich falschen Favicons: das Root-Layout setzte per `<svelte:head>` das Svelte-Vorlagen-Icon (`lib/assets/favicon.svg`) nach den Links aus `app.html`. Entfernt; ein Icon-Satz (SVG, PNG 16/32, ICO 16/32/48, Apple-Touch 180, Manifest mit any/maskable) mit `?v=2` als Cache-Busting, Service Worker ignoriert die Query für Vorcache-Treffer, Test `static-assets.test.ts` gegen Vorlagen-Reste. Gestaltete Fehlerseiten (`ErrorPage`, `+error.svelte` auf Wurzel- und (app)-Ebene, 404/403/401/5xx/offline, Fehler-ID über `hooks.client.ts`, `svelte:boundary` je Route) und `static/offline.html` als Service-Worker-Rückfall ohne gecachte Hülle. Details, Backend-Befund zur statischen Auslieferung und offene Punkte: `docs/handoffs/E1.md`.

## Paket W2-PWA (Timer fortführen, 23.10.2026, Branch w2-continue-timer, nicht gemergt)
Heute-Karte „Zeiterfassung“: läuft kein Timer und der zeitlich letzte nicht stornierte Eintrag von heute ist beendet, erscheint „Fortführen: <Art>, zuletzt bis hh:mm“ mit dem Hinweis „Lücke von X Std. wird als Arbeitszeit gezählt.“ Bei Lücke über 15 Minuten stattdessen zwei Knöpfe: „Fortführen (Lücke zählt mit)“ und „Neu starten (Lücke bleibt Pause)“ (neuer Eintrag mit gleicher Art, Ort, Notiz ab jetzt). Mechanismus: `PATCH /time/segments/{id}` mit `{"endedAt": null, "reason": "Timer fortgesetzt"}` und `If-Match` (Vertrag 0.27.0). Auch im Kontextmenü des letzten heutigen Eintrags im Tagesdetail (`/time/<heute>`). Fehler: `timer_already_running`, `segment_overlap`, 412 werden auf Deutsch gezeigt, danach lädt die Ansicht neu. Rückfall nur bei sonstigem 4xx (ältere Backends, auch 200 mit unverändertem Ende): neuer Eintrag, ehrlicher Hinweis, dass die Lücke Pause bleibt; kein Rückfall bei Netzwerk, 5xx, 429, 401. Offline: wie Start/Stopp (kein Warteschlangen-Schreiben; Netzwerkfehler wird gemeldet, nach drei Versuchen mit gleicher Anfrage). Mock bildet die Wiedereröffnung samt Guards nach. Details: `docs/handoffs/W2-pwa.md`.

## Paket W1-PWA (Auslöse-Links, 22.10.2026, Branch w1-trigger-links, nicht gemergt)
Neue Seite `/settings/trigger-links` (Modul automation): Links auflisten, anlegen (Bezeichnung, Aktionen, Ort, Art, Ablauf), Adresse einmalig mit Kopierknopf und Warnung, Widerruf mit Bestätigung, Sicherheits- und Aufrufhilfe. Service Worker fängt `/t/` nie ab (Test). Vertrag 0.26.0, Mock erweitert. Details: `docs/handoffs/W1-pwa.md`.

## Paket P9 (leistungsfähiger Kalender, 20.10.2026, Branch p9-calendar-power, nicht gemergt)
Kalender mit Monat/Woche, Ziehen (Auswählen, Verschieben, Länge ändern) mit Ghost und Konflikthinweisen, Undo/Redo, Mehrfachauswahl, Tastatur und Kurzbefehl-Hilfe, Planungsfenster mit Backdrop-Blur (Popover/Bottom-Sheet), rechter Inspector ab 1400 px, zugängliche Kontextmenüs (Kalender, Abwesenheiten, Zeiteinträge, Zeitliste). Tagesdetail vereinheitlicht: `DayDetail` im Inspector und auf `/time/<Datum>`. Vertrag unverändert 0.25.0. Details, Inventur und Folgepakete: `docs/handoffs/P9.md`.

## Paket P8 (Urlaubsantrag-Vorlage auf Server-Endpunkten, 19.10.2026, Branch p8-vacation-form-b7, nicht gemergt)
Vorlage (PDF) und Zuordnung liegen je Konto auf dem Server (Vertrag 0.25.0, B7, ADR-0026: `GET/DELETE /vacation/request-form`, `PUT .../file`, `PUT .../mapping`, `GET .../file`). Der Rückfall auf IndexedDB bei 404/501 entfällt; IndexedDB ist nur noch Kopie (Cache je Konto, nach jeder Serveroperation aktualisiert) und wird bei nicht erreichbarem Server gelesen (Hinweis „Server nicht erreichbar“, Schreiben gesperrt). Deutsche Meldungen für 409 `no_template`, 413 `mapping_too_large`/`file_too_large`, 415 `unsupported_type`. Mock folgt dem Server (Content-Type 415, Magic Number 400, `mapping_too_large`). Lizenzhinweise für `pdf-lib` (MIT, unmaintained) und `pdfjs-dist` (Apache-2.0) im Backend `docs/LIZENZEN.md`. Details: `docs/handoffs/P8.md`.

## Paket P7 (Anhangzahl vom Server, 19.10.2026, Branch p7-attachment-count, nicht gemergt)
`/absences` nutzt Vertrag 0.24.0: Anhangzahlen kommen mit der Liste (`Absence.attachmentCount`), die Einzelabrufe der Anhanglisten entfallen; ohne das Feld (älterer Server) zählt die Seite wie in P5 je Abwesenheit. Mock auf 0.24.0 (`attachmentCount`, `hasAttachment`, `disposition=inline`), `api.listAbsences(from, to, { hasAttachment })`. Vorschau bleibt beim Blob. Details und offene Fragen: `docs/handoffs/P7.md`.

## Paket P6 (Urlaubsantrag ausfüllen, 19.10.2026, Branch p6-vacation-form, nicht gemergt)
Neue Seite `/settings/vacation-form` (Modul planning): eigenes leeres PDF hochladen, Felder (AcroForm) oder Klickpositionen (flache PDFs) Datenquellen zuordnen, Live-Vorschau (pdf.js), Speichern; Knopf „Urlaubsantrag erstellen“ auf `/absences` und nach der Übernahme im Planer erzeugt das PDF im Browser (pdf-lib). Speicherung über die Endpunkte `/vacation/request-form*` (seit P8 echte B7-Endpunkte; zuvor Vorschlag mit IndexedDB-Rückfall). Neue Abhängigkeiten pdf-lib (MIT), pdfjs-dist (Apache-2.0). Details, Formate und offene Fragen: `docs/handoffs/P6.md`.

## Paket P5 (Kalenderkacheln, Abwesenheiten filtern, Anhänge ansehen, 19.10.2026, Branch p5-absences-calendar, nicht gemergt)
`/calendar`: Kachelhintergrund nach Arbeitstag, frei, Urlaub genehmigt, Urlaub geplant, krank, sonstige Abwesenheit samt Legende (Arbeitsmodell bestimmt Arbeitstage). `/absences`: Sortierung, Filter (Art, Status, Zeitraum, Anhang, Notiztext), Zähler, Leerzustand, URL-Parameter und Merken je Browser. Anhänge von Abwesenheiten lassen sich in einem Dialog ansehen (Bild, PDF, Text; sonst Download). Vertrag unverändert 0.23.0; Serverwünsche (Anhangzahl, Inline-Auslieferung) in `docs/handoffs/P5.md`.

## Paket P4 (Systeminfo für Mitglieder, 19.10.2026, Branch p4-system-info-members, nicht gemergt)
Hilfe-Dialog und Kopiertext vertragen die Mitglieder-Variante von `GET /system/info` (Vertrag 0.23.0): Datenbank, Migrationen, Laufzeit und Replikat erscheinen nur, wenn der Server sie liefert (Admins). Details: `docs/handoffs/P4.md`.

## Paket V2-PWA (Urlaubsplanung, 19.10.2026, Branch v2-vacation-planner, nicht gemergt, Lead-Prüfung offen)
Neue Seite `/vacation/planner` (Modul planning, Knopf „Urlaub planen“ auf `/vacation`): Budgetkopf, Filter (gemerkt je Browser), gerankte Vorschlagskarten mit Faktor, Konfliktwarnungen, Budgetzustand, Tagesstreifen und „In meinen Urlaub übernehmen“ (Bestätigung, je Block eine geplante Urlaubs-Abwesenheit, Häkchen bei Konflikten). Füllfenster unter Faktor 2 standardmäßig ausgeblendet. Vertrag v0.22.0. Zahlen und Details: `docs/handoffs/V2-pwa.md`.

## Paket AC2 (sechs weitere Akzentfarben, 18.10.2026, Lead-Prüfung offen)
Voreinstellungen `wine`, `slate`, `cocoa`, `olive`, `ocean`, `ink` (Wein, Schiefer, Kakao, Oliv, Ozean, Tinte; weiße Schrift, Kontrast mindestens 5,36:1), Vertrag v0.21.0. Server vor v0.21.0 lehnen die IDs ab: die PWA speichert dort `custom` plus Hex und behält den Leuchteffekt. Details: `docs/handoffs/AC2.md`.

## Paket P3a (Update-Banner und 503, 18.10.2026, Lead-Prüfung offen)
Update-Banner bei Rolling Updates robust: wartender Worker zählt nur, wenn die vom Server gemeldete PWA-Revision abweicht; 10 Minuten Ruhe nach angewendetem Update; Hard Reset (Service Worker abmelden, Caches löschen, einmal neu laden), wenn der Controller nicht wechselt. API-Client beachtet `Retry-After` (max. 5 s) bei 503 `database_unavailable`, neue deutsche Meldung. Vertrag v0.20.0. Details: `docs/handoffs/P3a.md`.

## Paket V1 (Version und Build in der Hilfe, 18.10.2026, Lead-Prüfung offen)
Hilfe-Dialog zeigt Version, Image-ID (Commit) und Build-Datum von PWA und Backend, API-Version, Datenbank, Migrationen, Laufzeit, Replikat; Hinweis bei älterer geladener Oberfläche, Kopierzeile für Fehlerberichte. Build schreibt `build/version.json`. Vertrag v0.19.0, ADR-0023. Details: `docs/handoffs/V1.md`.

## Paket MAIL1 (E-Mail-Prüfung, 17.10.2026, Lead-Prüfung offen)
Neue Adminseite `/admin/mail` („E-Mail“, Seitenleiste Verwaltung nach Module und Einstellungen, Gruppe Verwaltung; Link auch im Profilhinweis für Admins): Statuskarte (Server, Port, Verschlüsselung mit Erklärung, Absender, Hinweise), Checkliste mit kopierbaren Umgebungszeilen bei fehlender Einrichtung, „Verbindung prüfen“ als senkrechte Schrittanzeige (Zeiten und Erklärungen vom Server), „Testmail senden“ (frische Sitzung, sonst Hinweis zur erneuten Anmeldung), Erklärung der Nutzung. Vertrag v0.18.0; ältere Server (404): „Dieser Server unterstützt die Prüfung noch nicht“. Details: `docs/handoffs/MAIL1.md`.

## Paket K1 (Woche, 17.10.2026, Lead-Prüfung offen)
Neuer Navigationspunkt „Woche“: `/week` (Übersicht, Kern) mit Wochenwahl, Kennzahlen, Tageskarten, Zusammenfassung mit Icons und Plan-Ist-Karte; `/plan` (Planer, Modul planning) mit Schnellaktionen, Live-Summen, Speichern über `PUT /plan/weeks/{isoWeek}` und Schutz vor Verlassen. Heute zeigt eine Planzeile, der Kalender die geplanten Zeiten. Vertrag v0.17.0; ältere Server zeigen einen Hinweis. Zahlen und Details: `docs/handoffs/K1.md`.

## Technik
SvelteKit 3 (SPA, `adapter-static`, kein SSR), Svelte 5, TypeScript, Tailwind 4, shadcn-svelte (Nova/Neutral), Vitest + Testing Library, Playwright. Node nur für Entwicklung/Build.
API-Client `src/lib/api/client.ts` (getippt von Hand nach `contracts/openapi.yaml`, aktuell v0.14.0 für Darstellung je Konto, v0.13.0 für Profil und Einrichtung, v0.12.0 für Konten und Push-Ersetzen, übrige Teile v0.10.x), Texte `src/lib/i18n/de*.ts`, Mock-API `mock/`.

## Routen und Seiten
Kern (immer an): `/` Dashboard, `/time`, `/time/[date]`, `/notifications` (Hinweiszentrum, Glocke), `/settings/profile|work-model|places|account-time|notifications|passkeys|identities|recovery|sessions|modules|privacy`, `/onboarding`,
`/admin/invitations`, `/admin/accounts`, `/admin/modules` (nur Admin), öffentlich `/login`, `/invite/[token]`, `/recover`, `/recover/passkey`, `/setup/recovery`, `/offline`; Dev-Mock: `/mock-idp`, `/mock-oauth`.
Module (abschaltbar, ADR-0012, Zuordnung in `src/lib/modules/map.ts`):
- reports: `/reports`, `/settings/learning-fields`, Dashboard-Karte
- planning: `/vacation`, `/vacation/planner`, `/calendar`, `/absences`, `/shared`, `/settings/sharing`, `/settings/vacation-form`
- transfer: `/export`, `/import`, `/settings/storage` (Admin), Anhänge (Abwesenheitsformular, Berichtsheft-Quellen)
- automation: `/settings/devices`, `/suggestions`, Hinweis auf dem Dashboard
- mcp: `/settings/api-tokens`, `/settings/connections`, `/settings/mcp-help`, `/oauth/consent`

## Designsprache (L21, ADR-0014)
Zinc-Tokens (OKLCH, hell/dunkel), Glasflächen mit deckenden Rückfällen, Akzentsystem (`src/lib/theme/accent.ts`, Standard #2563EB), Shell mit Seitenleiste (256 px), Kopfzeile (60 px), mobilem Off-Canvas-Menü, Einstellungssuche; Muster-Komponenten (`PageHeader`, `Panel`, `KpiCard`, `SectionHeading`, `EmptyState`, `FilterBar`, `StatusChip`, `Banner`); neue Seite `/settings/appearance`. Details und Abweichungen: `docs/handoffs/L21.md`.

## Glas und Leuchteffekt (G1, Vertrag v0.15.0; Branch g1-glass, nicht gemergt, Lead-Prüfung offen)

- Alle schwebenden Flächen (Popover inkl. Palette, native Dialoge und Scrim, Toast, Drawer, Seitenleiste, Kopfzeile) tragen Blur über gemeinsame Tokens/Klassen in `layout.css` (`--bf-*`, `--glass-*`, `.glass-pop/-soft/-scrim`); Seitenleiste/Kopfzeile malen ihr Glas auf `::before`, damit Popover darin den Seitengrund verwischen. Rückfälle (reduzierte Transparenz, In-App-Schalter, kein `backdrop-filter`) machen alles deckend.
- Neue Konto-Einstellung „Leuchteffekt“ (`glow`: Aus/Dezent/Mittel/Stark, Standard Dezent) auf der Darstellungsseite und in der Palette; Cache `tt.glow`, früh gesetzt in `app.html`. Ältere Server ohne `glow`: lokal, ohne Sendefehler.
- Acht weitere Akzent-Voreinstellungen mit weißer Schrift (Indigo, Marine, Purpur, Magenta, Karmin, Waldgrün, Petrol, Bronze); ältere Server speichern sie als `custom` plus Hex.
- Details: `docs/handoffs/G1.md`.

## Darstellung je Konto (P2, ADR-0020, Vertrag v0.14.0; Lead-Prüfung offen)
Akzentfarbe (Voreinstellungen `blue|teal|violet|green|orange|pink|graphite` oder eigene Farbe) und Farbschema gehören zum Konto (`GET/PATCH /me/preferences`, in `GET /auth/session` als `account.preferences`); localStorage (`tt.accent`, `tt.accentId`, `tt.theme`) ist Sofort-Cache und Offline-Rückfall. Transparenz (`tt.transparency`) und App-Symbol bleiben Gerätewahl.
Abgleich in `ThemeStore.reconcile` (`src/lib/theme/theme.svelte.ts`, aufgerufen von `sessionStore`): eine ungesendete lokale Änderung desselben Kontos (`tt.prefsPending` = Konto-ID) gewinnt und wird gesendet; sonst überschreiben die Kontowerte den Cache. Hat das Konto nie Werte und weicht der Cache von den Standardwerten ab, wird die lokale Wahl einmal übertragen (nicht, wenn der Cache `tt.prefsOwner` einem anderen Konto gehört). Anmeldeseite nutzt nur den Cache. Statuszeile `appearance-sync` auf `/settings/appearance`. Ältere Server ohne `account.preferences`: rein lokal wie zuvor.
Details und Tests: `docs/handoffs/P2.md`.

## Arbeitsmodell korrigieren, Urlaubskonto (M1, Vertrag v0.16.0; Lead-Prüfung offen)
Arbeitsmodell-Seite: Formular startet mit den Werten der neuesten Version; „Bearbeiten“ je Version mit den Modi „Ab einem Datum ändern“ (neue Version) und „Diese Version korrigieren“ (`PUT`, nur wenn der Server `version` liefert) mit Warnbanner, Live-Vorschau (`POST .../preview`) und Bestätigung. Urlaub: Karte „Dein Urlaubskonto“ mit Anspruch, Übertrag, Korrekturen, Stichtag, genommen, geplant; ohne Anspruch eine Handlungsaufforderung. Übergabe: `docs/handoffs/M1.md`.

## Modulschalter (L17)
`moduleStore` (`src/lib/modules/store.svelte.ts`) lädt `GET /modules` nach dem Login (Routenwächter), cached es und aktualisiert sich nach Änderungen und bei jeder Antwort `404 module_disabled`.
404/501 (älteres Backend) = alle Module an. Ausgeblendet werden Navigation, Einstellungs-Unternavigation, Dashboard-Karten/-Hinweise, Anhänge, Kalender-Link im Import; Direktaufruf zeigt „Dieses Modul ist deaktiviert“ mit Link zu `/settings/modules`.
`/settings/modules`: Schalter je Modul (optimistisch, Rückfall bei Fehler, `module_locked` auf Deutsch), „Vom Betreiber deaktiviert“/„Server deaktiviert“ sperren den Schalter, Hinweis zur Planung (Abwesenheiten/Feiertage wirken dann nicht auf Tagesbewertung).
`/admin/modules`: serverweite Schalter (`GET/PUT /admin/modules`), Betreiber-Sperren sichtbar, Warndialog „Betrifft alle Konten“ vor dem Abschalten.
Ein Test (`src/lib/modules/modules.test.ts`) schlägt fehl, wenn eine Seite weder Kern noch genau einem Modul zugeordnet ist.

## Freigestellt und Arbeitszeit-Tabelle (L18, ADR-0013)
- `excused` („Freigestellt“, bezahlt frei, kein Urlaubsverbrauch, nie geteilt): Abwesenheitsart und Tagesmarkierung, Kalender, Formular, Filter.
- Import: erkennt das Profil `worktime_workbook` (Banner, Umschalter zum allgemeinen Assistenten), Profil-Schritt mit Pause und Bemerkungsregeln, Vorschau mit Zeitkonto-Hinweis und Regelanlage für unbekannte Bemerkungen, Ergebnis mit Abwesenheiten/eigenen Feiertagen, typisierte Rollback-Konflikte.
- Export: Format `worktime-xlsx` mit Optionen (bewertet/tatsächlich, Pause, Standard-Beginn, Datumssystem).
- Seit L19 gegen das echte Backend (C21/C22) geprüft: `e2e/worktime.spec.ts` (Import-Assistent, Export mit unabhängigem Leser `exceljs`, Round-trip in ein zweites Konto, Rollback und Konflikte, Modul planning aus). Der Mock-Export bleibt eine Näherung.
- Rollback-Konflikte zeigen die typisierte Liste `conflictItems` (v0.10.1); Vorschau-`warnings` (pause_exceeds_day) erscheinen in der Problemtabelle als Hinweis.
- Der frühere Backend-Befund (Schulzeile auf Feiertag) ist seit C23 behoben; der `fixme`-Test ist ein normaler Test.

## Arbeitszeit-Import nach C23 (L22, Vertrag v0.10.2, ADR-0013 Ergänzung)
- Profil-Schritt: `holidayTimes` (Verwerfen, Standard / Behalten mit Mehrarbeit-Hinweis) und `partialCredit` (Als Arbeit mit Notiz, Standard / Als Abwesenheit); beides in Vorlagen gespeichert, ältere Vorlagen erhalten die Standardwerte.
- Vorschau: Hinweisliste mit Tageanzahl und „Was bedeutet das?“ (`holiday_times_discarded`, `school_on_holiday`, `credit_partial_as_work`), Saldo-Panel „Tabellensaldo bis heute“ / „nach heute“ (Gesamt sekundär), Hinweis „Beginn des Arbeitsmodells“ aus `firstContentDate` mit Link nach `/settings/work-model?validFrom=…` (die Arbeitsmodell-Seite öffnet dann das Formular für eine neue Version mit diesem Datum). Dieselben Hinweise in der Bestätigung und im Ergebnis (`ImportResult.warnings`, im Vertrag noch nicht erfasst, siehe Handoff).
- Mock bildet die C23-Regeln nach (Feiertagszeiten, Teil-Gutschrift mit Soll aus dem Modell oder B1/5 und 5 Minuten Toleranz, Saldo nach heute, `firstContentDate`); `pause_exceeds_day` steht jetzt in `warnings` wie beim Backend. Details: `docs/handoffs/L22.md`.

## Konten und Datenschutz (L23, ADR-0016)
- `/admin/accounts` (nur Admin): seitenweise Kontenliste (Identität, Rolle, Zustand, letzte Aktivität, Passkeys), Deaktivieren/Reaktivieren, Rollenwechsel, Sitzungen beenden, Löschen mit getipptem Handle; `reauth_required` führt über „Abmelden und neu anmelden“ zurück zur Seite; `self_lockout`, `last_admin`, `confirmation_mismatch` und `account_deletion_incomplete` (Wiederholen) auf Deutsch.
- `/settings/privacy`: „Meine Daten herunterladen“ (`GET /me/export`, ZIP) und „Konto löschen“ (frische Sitzung, getipptes Handle, Hinweis bei letztem Admin und bei unvollständiger Löschung), danach `/login?deleted=1`.
- Service Worker: `pushsubscriptionchange` abonniert neu und ruft `POST /me/push-subscriptions/replace` (`src/lib/pwa/subscription-change.ts`, getestet). Details und Grenzen: `docs/handoffs/L23.md`.

## Profil und geführte Einrichtung (P1, ADR-0019, Vertrag v0.13.0)
- Einstellungen sind nach Gruppen navigierbar (Seitenspalte ab 1100 px, einklappbare Liste auf dem Handy) statt 18 waagerechter Tabs.
- `/settings/profile`: Anzeigename, Kontoname lesend, E-Mail per Bestätigungscode (ohne SMTP erklärt), „Einrichtung wiederholen“. `/onboarding`: sechs Schritte (Arbeitsmodell, Pausen, Berufsschule, Urlaub, Funktionen, Zusammenfassung) mit sichtbaren Vorschlägen, gespeichert erst am Ende; neue Konten sehen ein Banner auf der Startseite. Details und Grenzen: `docs/handoffs/P1.md`.

## PWA / Service Worker
Manifest, Icons (`npm run icons`), `src/service-worker.ts` (Precache, Navigation netzwerk-first mit `/offline`, API/OAuth/MCP nie gecacht, Update nur nach Bestätigung, Push-Handler), Offline-Banner, Web-Push-Einstellungen. Registrierung nur im Produktionsbuild (https/localhost) oder mit `VITE_SW=1`. Details: `docs/handoffs/L16.md`.
Favicon + App-Icons im Design der nativen App (F1, Branch `f1-icons`): `static/favicon.svg|ico`, `icons/*`, Generator `npm run icons`; Details: `docs/handoffs/F1.md`.

## Tests und Befehle
| Befehl | Inhalt |
| --- | --- |
| `npm run check` | svelte-check + tsc des Service Workers (0 Fehler/Warnungen) |
| `npm test` | vitest, 1149 Tests (Komponenten, Mock-Regeln, Modul-Routenabdeckung; Lead, Paket P2) |
| `npm run build` | statisches Build nach `build/` |
| `npm run test:e2e` | baut, startet je Spec-Gruppe eine Swift-Backend-Instanz (SQLite-Wegwerf-DB, virtueller WebAuthn-Authenticator), 181 Specs (inkl. Modul-, Arbeitszeit-, Konten-, Profil- und Darstellungs-Specs; Lead gegen frisch gebautes Backend, Paket P2) |
| `npm run test:e2e:mock` | Playwright gegen `dev:mock` (kein Backend), 174 Specs (Lead, P2; N4), inkl. `modules.spec.ts` und `worktime.spec.ts` |
| `npm run test:e2e:pwa` | Produktionsbuild mit Mock-API: Manifest, Service Worker, Offline, Push; 6 Specs |

Umgebungsvariablen: `E2E_BACKEND_DIR` (Backend-Checkout, Standard `../timetrack-backend`), `E2E_PORT` (Basisport, Standard 18090; weitere Instanzen +1 bis +10, Arbeitszeit-Tabelle +9, Konten +10, Profil +11 und +12, Profil-SMTP +13), `E2E_SKIP_BUILD=1` (vorhandenes Backend-Binary/Build nutzen), `E2E_MOCK_PORT` (Standard 5199).
Mock-Modus: `npm run dev:mock`; Demo-Konto `admin` (virtueller Passkey), Einladung `demo-invite`, Recovery-Code `AAAA-BBBB-CCCC`. `MOCK_OIDC=0`, `MOCK_MODULES_DISABLED=reports,mcp` (Betreiber-Sperre). Test-Hooks (nicht im Vertrag): `POST /api/v1/mock/notify|push|oidc|modules|accounts`.
Screenshots: `SCREENSHOT_DIR=<dir>` aktiviert die Screenshot-Specs (390 px und Desktop, hell/dunkel).

## Bekannte Grenzen / nicht geprüft
- L23: `reauth_required` und `account_deletion_incomplete` nur im Mock geprüft (echtes Backend: 10-Minuten-Frist bzw. defekter Speicher nötig); echtes `pushsubscriptionchange` im Browser nicht auslösbar (Logik per Unit-Test).
- Modulschalter sind seit L18 auch gegen das echte Backend geprüft (`e2e/modules.spec.ts`).
- Mock-Guard bildet die Routengruppen aus ADR-0012 nach; die automation-Events werden nur serverweit geprüft (Token-Konto unbekannt).
- Nicht geprüft: Firefox/WebKit, Screenreader, MariaDB-Modus, echte ChatGPT-/Claude-Connectoren, echte Push-Zustellung (iOS/Android), echter Shortcuts-Durchlauf, native Apps.
- Bekannter Backend-Befund (L16): `.webmanifest` ohne Content-Type; Icon-Dateinamen können `immutable` erhalten.

## CI auf GitHub (W1, Stand 17.10.2026)
Workflows unter `.github/workflows/` (CI mit Check, Vitest, Build, Playwright Mock und Produktionsbuild; optional Echt-E2E gegen selbst gebautes Backend; CodeQL; Dependency Review; Dependabot). Beim Abgleich am 17.10.: PWA-CI und CodeQL auf `main` grün. Dependency Review schlägt fehl, solange „Dependency graph“ im Repository nicht aktiviert ist; drei Dependabot-Pull-Requests offen (nicht gemergt, große Sprünge wie TypeScript 7 prüfen). Gesamtübersicht: Backend-Repo `docs/CI.md`.

## Handoffs (docs/handoffs/)
Je Paket ein Handoff mit Befehlen, Zahlen und Grenzen: L1, L3b, L4–L7b, L9, L11–L19, L21–L23 (Oberflächen, Echt-E2E, Designsprache, Konten), P1 (Profil/Einrichtung), P2 (Darstellung je Konto; enthält den Vertrag für die nativen Apps), X1 (MCP-Gesamt-E2E), W1 (CI). L2/L3a/L10 liegen im Backend-Repo, L20 wurde nur als Diagnose im Backend-Arbeitsplan geführt. Commit-Hashes in Handoffs sind seit der Historienbereinigung (17.10.2026) ungültig; Paket-ID und `git log --grep` verwenden.

## Nächste Schritte
Echtgeräte: Passkey auf Plattform-Authenticator, Installation als PWA (iOS/Android/Desktop), Push-Zustellung, Shortcuts-Durchlauf, ChatGPT-/Claude-Connector; Firefox/WebKit und Screenreader prüfen; Anschluss an die Produktionsinstanz (Build mit `npm run build`, Auslieferung durch das Backend über `PWA_STATIC_DIR`).

## Y1 (Import der Arbeitszeit-Tabelle als geführter Ablauf)
Erkennungskarte mit Vorlage, Vorschau mit einem Hauptknopf, „Anpassen“ eingeklappt, Ergebnis mit Schritt „Arbeitsmodell anlegen“, leere Vorlage. Details und Zahlen: docs/handoffs/Y1.md (Branch `y1-import-ux`, nicht integriert).

## N4-pwa (Betriebstage 24.12./31.12.)
Einstellung Keine/Halber/Ganzer Tag plus eigene Regeln, Anzeige mit ½-Variante für halbe Betriebstage in Woche, Tag, Kalender und Planer (Vertrag 0.32.0). Details: docs/handoffs/N4-pwa.md (Branch `n4-company-days`, nicht integriert).

## V6-pwa (Urlaubsantrag: Resttage, „davon abgegolten“, PDF tauschen)
Resttage zum Antrag ziehen früheren Urlaub ab (alle Status), Aufstellung mit Blockliste und Jahresende-Rest; „davon abgegolten“ = vor dem Antrag verbrauchter Urlaub (einstellbar); beim PDF-Tausch bleiben Zuordnungen gleicher Feldnamen erhalten, neue Felder werden markiert. Details: docs/handoffs/V6-pwa.md (Branch `v6-vacation-form`, nicht integriert).
