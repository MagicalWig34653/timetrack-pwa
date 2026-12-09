# Entscheidungen (PWA)

Kurze Entscheidungen dieses Repos. Übergreifende ADRs liegen im Backend unter `docs/decisions/` (kanonisch); hier nur, was die PWA allein betrifft.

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
