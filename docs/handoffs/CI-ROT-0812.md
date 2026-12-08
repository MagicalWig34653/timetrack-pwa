# CI-ROT-0812: Kalender stürzte bei Ferien über den Jahreswechsel ab

- Auslöser: CI-Lauf 47838520461 (Wochenplan, dc18aae); derselbe Commit war am 04.12. grün.
- Ursache: Der Kalender lädt Feiertage je Jahr. Ein Eintrag über den Jahreswechsel steht in beiden Listen, der doppelte
  Schlüssel (`each_key_duplicate`) riss die Seite ab. Sichtbar im Mock, weil dessen Demo-„Berufsschulferien“ bei Montag+21
  liegen (ab 07.12. über Neujahr). Das echte Backend filtert genauso, also auch für Nutzer relevant.
- Behebung: `mergeHolidays` und `holidayKey` in `src/lib/planning/calendar.ts` (auch für zweimal angelegte Einträge).
- Tests: `e2e-mock/calendar-newyear.spec.ts` (vorher rot), Unit-Test in `calendar.test.ts`.
- Lokal: check, Unit (1451 vor dem Zusatz-Schlüssel und danach), Mock-E2E grün; PWA-E2E 12 grün, der Web-Push-Spec
  scheitert auf diesem Mac und ist in CI grün.
- Offen: optionaler Job „Playwright (real backend)“ seit Wochen rot (am 07.12.: mcp, modules, profile, stage1, stage2-time,
  stage3-planning, worktime), vermutlich Testdrift; eigene Aufgabe wert.
