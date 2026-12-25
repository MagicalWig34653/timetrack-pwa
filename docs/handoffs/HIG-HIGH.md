# HIG: Blocker und hohe Befunde (25.12.2026, Karte 7DC6C5E0)

Branch `brain/hig-high-7dc6c5e0-1225`. Kein Deploy.

## Erledigt
- B1 Rückfrage vor Löschen/Widerrufen/Abschalten: `src/lib/confirm.svelte.ts`, `ConfirmPrompt.svelte`.
- H1 Ladeformen: `Skeleton.svelte`, Startplatzhalter in `src/app.html` + `static/boot.css`.
- H2/H3 Ladefehler mit „Erneut versuchen“: `LoadError.svelte`, `src/lib/retry.svelte.ts`.
- H4 Zeiterfassung am Handy oben. H5 Kurzwörter im Handy-Kalender. H6 Entwicklertexte entfernt oder eingeklappt.
- Tests: `src/routes/hig-fixes.test.ts`, `e2e-mock/hig-fixes.spec.ts`.

## Nicht Teil des Auftrags
Mittlere Befunde M1–M12 und Kleinigkeiten N1–N5 der Prüfung. Die Rückfrage beim Verlassen ungespeicherter Änderungen nutzt weiter `window.confirm`.
