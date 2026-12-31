import { type Locator, type Page } from '@playwright/test';
import { expect, test } from './test';
import { loginAsAdmin } from './helpers';
import { isoWeekOf, weekDates, type IsoWeek } from '../src/lib/reports/weeks';
import { addDays, todayLocal } from '../src/lib/time/dates';

// Layout of a full Berichtsheft week (card D5A01908): compact entry rows, one row for an empty weekend,
// one status, the difference to the time tracking and a bar per learning field. Week 2033-W30, independent of "today".
const WEEK: IsoWeek = { year: 2033, week: 30 }; // Mon 25.07.2033 .. Sun 31.07.2033
const FIELD_LONG = 'LF 8 Daten systemübergreifend bereitstellen und Netzwerkdienste in bestehende Infrastrukturen integrieren';
const ENTRIES = [
	[0, 'LF 4 Schutzbedarfsanalyse im eigenen Arbeitsbereich durchführen', '7:30', 'Schutzziele bestimmt und Maßnahmen für zwei Arbeitsplätze notiert.'],
	[1, 'Betrieb', '5:00', 'Tickets im Helpdesk bearbeitet, Drucker im zweiten Stock eingerichtet.'],
	[1, FIELD_LONG, '2:30', ''],
	[2, 'LF 6 Serviceanfragen bearbeiten', '6:00', 'Übergabeprotokoll geschrieben.'],
	[3, 'Betrieb', '5:00', 'Neue Notebooks mit dem Standardabbild bespielt.'],
	[4, FIELD_LONG, '2:30', 'DHCP-Bereiche dokumentiert.'],
	[4, 'Betrieb', '1:30', '']
] as const;

const day = (page: Page, date: string) => page.locator(`[data-testid="day"][data-date="${date}"]`);
const box = async (locator: Locator) => (await locator.boundingBox())!;
/** Height that reacts to a tap: the visible button may be lower than its hit area. */
const tapHeight = (button: Locator) =>
	button.evaluate((el) => {
		el.scrollIntoView({ block: 'center' });
		const { x, y, width, height } = el.getBoundingClientRect();
		const hits = (dy: number) => el.contains(document.elementFromPoint(x + width / 2, y + height / 2 + dy));
		return Array.from({ length: 80 }, (_, i) => i - 40).filter(hits).length;
	});

async function fillWeek(page: Page, week = WEEK) {
	const dates = weekDates(week.year, week.week);
	await page.goto(`/reports?year=${week.year}&week=${week.week}`);
	await page.getByTestId('week-total').waitFor();
	if (await page.getByTestId('entry').first().isVisible()) return;
	for (const [weekday, field, duration, notes] of ENTRIES) {
		const date = dates[weekday];
		await day(page, date).getByTestId('add-entry').click();
		const form = day(page, date).getByTestId('entry-form');
		await form.getByTestId('entry-field').fill(field);
		await form.getByTestId('entry-duration').fill(duration);
		if (notes) await form.getByTestId('entry-notes').fill(notes);
		await form.getByTestId('entry-save').click();
		await expect(day(page, date).getByTestId('entry-form')).toHaveCount(0);
	}
	await expect(page.getByTestId('entry')).toHaveCount(ENTRIES.length);
}

test.describe.configure({ mode: 'serial' });

test('full week on a desktop: one line per entry, empty weekend in one row, one status, difference and bars', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 1280, height: 900 } });
	await fillWeek(page);

	const entry = day(page, '2033-07-26').getByTestId('entry').first();
	const time = await box(entry.getByTestId('entry-duration-shown'));
	const edit = await box(entry.getByRole('button', { name: 'Eintrag „Betrieb“ bearbeiten' }));
	const remove = await box(entry.getByRole('button', { name: 'Eintrag „Betrieb“ löschen' }));
	for (const button of [edit, remove]) expect(Math.abs(button.y + button.height / 2 - (time.y + time.height / 2))).toBeLessThan(6);
	expect(edit.x).toBeGreaterThan(time.x);

	const weekend = page.getByTestId('weekend-empty');
	expect((await box(weekend)).height).toBeLessThan(70);
	await expect(page.getByTestId('week-status-badge')).toHaveCount(0);
	await expect(page.getByTestId('tracked-hint')).toContainText('30:00 h weniger als im Bericht');
	await expect(page.getByTestId('by-field-bar')).toHaveCount(4);
	await expect(page.getByTestId('by-field-row').first()).toContainText('Betrieb');
	await context.close();
});

test('full week on a tablet: one line per entry even with long names, no sideways scrolling', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 820, height: 1180 } });
	await fillWeek(page);
	for (const entry of await page.getByTestId('entry').all()) {
		const time = await box(entry.getByTestId('entry-duration-shown'));
		const edit = await box(entry.getByRole('button', { name: /bearbeiten$/ }));
		expect(Math.abs(edit.y + edit.height / 2 - (time.y + time.height / 2))).toBeLessThan(6);
		expect(time.height).toBeLessThan(26);
	}
	const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
	expect(overflow, 'horizontal page scroll').toBe(false);
	await context.close();
});

test('full week on a phone: times never break, 44 px tap targets, short names share the line with time and buttons', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 390, height: 844 } });
	await fillWeek(page);

	// the comparison starts on its own line, so no separator dot is left hanging at a line end
	await expect(page.getByTestId('tracked-separator')).toBeHidden();
	for (const time of await page.getByTestId('by-field-duration').all()) expect((await box(time)).height).toBeLessThan(26);
	for (const time of await page.getByTestId('entry-duration-shown').all()) expect((await box(time)).height).toBeLessThan(26);
	const entry = day(page, '2033-07-26').getByTestId('entry').first();
	for (const name of [/bearbeiten/, /löschen/]) expect(await tapHeight(entry.getByRole('button', { name }))).toBeGreaterThanOrEqual(44);
	const short = await box(entry.getByTestId('entry-learning-field'));
	const time = await box(entry.getByTestId('entry-duration-shown'));
	expect(Math.abs(short.y + short.height / 2 - (time.y + time.height / 2))).toBeLessThan(6);
	expect((await box(page.getByTestId('weekend-empty'))).height).toBeLessThan(80);
	expect(await tapHeight(day(page, '2033-07-30').getByTestId('add-entry'))).toBeGreaterThanOrEqual(44);
	const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
	expect(overflow, 'horizontal page scroll').toBe(false);

	// adding on the weekend unfolds both days
	await day(page, '2033-07-31').getByTestId('add-entry').click();
	await expect(page.getByTestId('weekend-empty')).toHaveCount(0);
	await expect(day(page, '2033-07-31').getByTestId('entry-form')).toBeVisible();
	await context.close();
});

// Pictures for the review: 390 and 1280 px, light and dark. Only with SCREENSHOT_DIR.
// Last week: there the mock has tracked time to compare with.
const dir = process.env.SCREENSHOT_DIR;
test.describe('report layout screenshots', () => {
	test.skip(!dir, 'set SCREENSHOT_DIR to capture screenshots');
	for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['tablet', { width: 820, height: 1180 }], ['desktop', { width: 1280, height: 900 }]] as const) {
		for (const scheme of ['light', 'dark'] as const) {
			test(`${name} ${scheme}`, async ({ browser }) => {
				const { page, context } = await loginAsAdmin(browser, { viewport, colorScheme: scheme });
				await fillWeek(page, isoWeekOf(addDays(todayLocal(), -7)));
				await page.reload();
				await page.getByTestId('week-total').waitFor();
				await page.waitForLoadState('networkidle');
				await page.screenshot({ path: `${dir}/week-${name}-${scheme}.png`, fullPage: true });
				await context.close();
			});
		}
	}
});
