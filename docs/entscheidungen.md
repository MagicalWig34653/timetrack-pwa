# Entscheidungen (PWA)

Kurze Entscheidungen dieses Repos. Übergreifende ADRs liegen im Backend unter `docs/decisions/` (kanonisch); hier nur, was die PWA allein betrifft.

## 04.12.2026: Die CSP der PWA kommt nur vom Backend

- **Entscheidung:** Die PWA setzt keine eigene Content-Security-Policy (kein `<meta http-equiv>`, keine Kopie im Mock-Server `scripts/serve-build.mjs`). Maßgeblich ist `PWAContentSecurityPolicy` im Backend (Hashes der Inline-Skripte, `blob:` für Bild-/PDF-Vorschau und Downloads).
- **Grund:** Die Richtlinie hängt an den Hashes des ausgelieferten `index.html`; eine zweite Fassung würde auseinanderlaufen. Geprüft wird deshalb gegen das echte Backend (`npm run test:e2e`, Test „CSP: preview of uploaded PDF and image …“ in `e2e/absences-p5.spec.ts`).

## 04.12.2026: Echt-Backend-E2E der Abwesenheiten mit vollem Chromium

- **Entscheidung:** `e2e/absences-p5.spec.ts` läuft mit `channel: 'chromium'` (neuer Headless-Modus) statt der Headless-Shell.
- **Grund:** Nur das volle Chromium hat den eingebauten PDF-Viewer; sonst zeigt die Vorschau den Hinweis „kann PDFs nicht selbst anzeigen“ und der `blob:`-iframe unter der CSP wird nie geladen. `npx playwright install chromium` installiert beide Varianten, CI braucht keine Änderung.

- 08.12.2026: Feiertagslisten mehrerer Jahre werden nur über `mergeHolidays` zusammengeführt, Listen über `holidayKey` geschlüsselt (`src/lib/planning/calendar.ts`). Grund: Server und Mock liefern Einträge über den Jahreswechsel in beiden Jahren; doppelte Schlüssel ließen die Kalenderseite abstürzen (CI-Lauf 47838520461).
