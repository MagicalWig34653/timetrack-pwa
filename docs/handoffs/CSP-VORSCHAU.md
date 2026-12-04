# CSP-VORSCHAU (04.12.2026, Branch `csp-dateivorschau`, Karte E21260E8)

Offener Punkt aus SEC-B/CSP-HOTFIX: echte Dateivorschau nach Upload (PDF im `blob:`-iframe, Bild) unter der Produktions-CSP.

## Ergebnis

Kein CSP-Verstoß, keine Code- oder CSP-Änderung nötig. Die Richtlinie des Backends (`PWAContentSecurityPolicy`: `img-src 'self' data: blob:`, `frame-src 'self' blob:`, `object-src 'self' blob:`) deckt die Vorschau ab, auch „In neuem Tab öffnen“.

## Neuer Test

`e2e/absences-p5.spec.ts`, Test „CSP: preview of uploaded PDF and image under the enforced production policy, no violations“ (Echt-Backend, `npm run test:e2e`):

- prüft, dass die Hülle die strenge Richtlinie bekommt (Hashes, kein `report-only`);
- lädt eine echte PDF (Arbeitsunfähigkeitsbescheinigung, pdf-lib) und ein JPEG (Kassenbon, Canvas) über die Oberfläche hoch;
- öffnet beide Vorschauen bei 1280 px und 390 px, hell und dunkel; PDF: Chromiums PDF-Viewer (Erweiterungs-Frame) muss den `blob:`-Frame übernehmen, ein durch `frame-src` blockierter Frame wäre `chrome-error://`; Bild: `naturalWidth` 900;
- zeichnet jedes `securitypolicyviolation`-Ereignis aller Dokumente und jede CSP-Konsolenzeile auf, erwartet beide leer; Gegenprobe: ein absichtlich verbotenes Bild (`https://csp-probe.invalid`) muss erfasst werden;
- legt die acht Bilder im Playwright-Ausgabeordner ab.

Die Datei läuft jetzt in vollem Chromium (`channel: 'chromium'`, wie schon `playwright.pwa.config.ts`), weil die Headless-Shell keinen PDF-Viewer hat (`docs/entscheidungen.md`).

Belege (lokal, Backend-Binary mit identischer CSP wie Backend `origin/main`):

- grün: 8 von 8 in `absences-p5.spec.ts`;
- rot (Gegenprobe, nur lokal per `context.route` eingespielt, nicht committet): CSP ohne `blob:` in `frame-src`/`img-src` → Test scheitert am PDF-Viewer-Schritt.

## Nebenbei behoben

Echt-Backend-Kopie des Kalendertests („calendar tiles …“) öffnete die eingeklappte „Legende und Filter“ nicht (Mock-Kopie schon); scheiterte im Wochen-CI und blockierte die folgenden seriellen Tests.

## Offen

- Echt-Backend-Suite hat weiterhin dieselben 7 Altfehler wie der Wochen-CI-Lauf vom 30.11. (mcp consent, modules baseline, profile e-mail, stage1 recovery, stage2-time ADR-Beispiel, stage3-planning sick absence, worktime REST); lokal zusätzlich `stage3b` Registrierung (lokales Backend-Binary). Nicht Teil dieser Karte.
- Chromiums PDF-Viewer zeigt als Titel die Blob-Kennung statt des Dateinamens (Browserverhalten, kein CSP-Thema).
- Safari/WebKit nicht automatisiert (virtueller Passkey nur in Chromium).
