# AUFRAEUMEN-1217 (17.12.2026)

Drei Aufräumpunkte aus der Pflege-Runde, ohne sichtbare Änderung. Entscheidungen: `docs/entscheidungen.md`.

- CI: `pwa-build`-Upload entfernt, übrige Uploads nur bei rotem Lauf, 3 Tage.
- Gelöscht: 88 Text-Schlüssel, `FilterBar.svelte`, `SectionHeading.svelte`, ungenutzte Exporte und die zwei Tests, die nur toten Code prüften.
- `checkDeadline` ersetzt die vier Kopien der Fristregel; E2E `e2e-mock/groups-deadline.spec.ts`.
- Nicht angefasst (aus dem Pflege-Bericht, ohne Karte): stiller Rückfall der Wochensumme auf den Plan, doppelte Uhrzeit-/Stunden-Formatierer. `rotate`/Löschen der Gruppenseiten bleiben, eine gemeinsame Fassung wäre nicht kürzer.

Merge auf `main` löst im Backend innerhalb von 15 Minuten den Bau eines neuen Images aus (auch `:latest`); Server ziehen erst beim manuellen Update.
