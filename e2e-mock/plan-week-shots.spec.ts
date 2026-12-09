import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from './test';
import { gotoPlan, mark, monday, addDays, openScenario, wednesday, NOW, totalPlanned, daysSum } from './plan-week-scenario';

// Board screenshots of the planner week sum (grid, list, phone; light and dark) with red markers and a caption.
// Only with WEEKPLAN_SHOTS set (output directory); WEEKPLAN_STAGE names the build: "vorher" or "nachher".
const dir = process.env.WEEKPLAN_SHOTS;
const stage = process.env.WEEKPLAN_STAGE ?? 'nachher';
test.skip(!dir, 'WEEKPLAN_SHOTS not set');

const views = [
	{ name: 'raster-1280', view: 'grid', viewport: { width: 1280, height: 800 }, hint: 'Hier prüfen: Mo/Di zeigen die erfasste Zeit (9:00), heute erfasst plus Rest des Plans' },
	{ name: 'liste-1280', view: 'list', viewport: { width: 1280, height: 1000 }, hint: 'Hier prüfen: die Stunden je Tag ergeben die Wochensumme oben' },
	{ name: 'handy-390-heute', view: 'grid', viewport: { width: 390, height: 844 }, hint: 'Hier prüfen: Tageskopf heute (erfasst plus Rest des Plans)' },
	{ name: 'handy-390-montag', view: 'grid', viewport: { width: 390, height: 844 }, hint: 'Hier prüfen: Montag zeigt die erfasste Zeit' }
] as const;

for (const colorScheme of ['light', 'dark'] as const) {
	for (const v of views) {
		test(`${stage}: ${v.name} ${colorScheme}`, async ({ browser, request }) => {
			const { page, context } = await openScenario(browser, request, { colorScheme, viewport: v.viewport });
			await gotoPlan(page, v.view);
			const phone = v.name.startsWith('handy');
			if (v.name === 'handy-390-montag') await page.getByRole('tab', { name: /^Mo\s*\d+/ }).click();
			const dates = v.name === 'handy-390-montag' ? [monday] : phone ? [wednesday] : [monday, addDays(monday, 1), wednesday];
			if (phone) await expect(page.getByTestId(`dayhead-${dates[0]}`)).toBeVisible();
			const targets = dates.map((d) => (v.view === 'grid' ? page.getByTestId(`dayhead-${d}`) : page.getByTestId(`plan-hours-${d}`)));
			if (phone) await targets[0].evaluate((el) => { el.scrollIntoView({ block: 'center' }); });
			else targets.push(page.getByTestId('plan-total-text').first());
			await mark(page, targets, `${stage.toUpperCase()} (${colorScheme === 'light' ? 'hell' : 'dunkel'}, ${v.viewport.width} px) · ${v.hint}`);
			mkdirSync(dir!, { recursive: true });
			await page.screenshot({ path: join(dir!, `${stage}-${v.name}-${colorScheme === 'light' ? 'hell' : 'dunkel'}.png`), fullPage: v.view === 'list' });
			await context.close();
			expect(true).toBe(true);
		});
	}
}

// Success case after an hour with the page open: day head today and week sum moved together, no shortfall badge.
test(`${stage}: raster-1280-offen-60min light`, async ({ browser, request }) => {
	const { page, context } = await openScenario(browser, request, { colorScheme: 'light', viewport: { width: 1280, height: 800 } });
	await gotoPlan(page, 'grid');
	const before = (await totalPlanned(page))!;
	await page.clock.fastForward(60 * 60_000);
	await page.request.post('/__test/clock', { data: { now: new Date(Date.parse(NOW) + 60 * 60_000).toISOString() } });
	await expect.poll(async () => (await totalPlanned(page))!, { timeout: 15_000 }).toBeLessThan(before);
	await expect.poll(async () => (await daysSum(page, 'grid')) - (await totalPlanned(page))!, { timeout: 5_000 }).toBe(0);
	await mark(page, [page.getByTestId(`dayhead-${wednesday}`), page.getByTestId('plan-total-text').first()], `${stage.toUpperCase()} (hell, 1280 px, Seite 60 Minuten offen) · Hier prüfen: heute und Wochensumme sind gemeinsam gesunken, kein Minus-Abzeichen`);
	mkdirSync(dir!, { recursive: true });
	await page.screenshot({ path: join(dir!, `${stage}-raster-1280-offen-60min-hell.png`) });
	await context.close();
});
