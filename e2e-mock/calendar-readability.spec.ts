import { expect, test, type Page } from '@playwright/test';
import { loginAsAdmin, pinClock } from './helpers';

// Card 63C682F2: calendar and vacation are easier to read.

const cut = (page: Page) =>
	page
		.locator('[data-chip="plan"]:visible', { hasText: 'Homeoffice' })
		.evaluateAll((chips) => chips.filter((c) => c.scrollWidth > c.clientWidth).length);

for (const width of [1280, 1440]) {
	test(`calendar ${width}px: the day column only appears after picking a day, "Homeoffice" is readable`, async ({ browser }) => {
		const { page, context } = await loginAsAdmin(browser, { viewport: { width, height: 900 } });
		await pinClock(page);
		await page.goto('/calendar');
		await expect(page.locator('[data-chip="plan"]:visible', { hasText: 'Homeoffice' }).first()).toBeVisible();
		await expect(page.getByTestId('inspector')).toHaveCount(0);
		expect(await cut(page)).toBe(0);
		const grid = page.getByTestId('month-grid');
		const wide = (await grid.boundingBox())!.width;
		await page.locator('[data-testid="month-grid"] [data-today="true"]').first().click();
		await expect(page.getByTestId('inspector').getByTestId('day-panel')).toBeVisible();
		await expect.poll(async () => (await grid.boundingBox())!.width).toBeLessThan(wide - 200);
		await page.keyboard.press('Escape');
		await expect(page.getByTestId('inspector')).toHaveCount(0);
		await expect.poll(async () => (await grid.boundingBox())!.width).toBeCloseTo(wide, 0);
		await context.close();
	});
}

test('calendar on a phone: the introduction fits one line and is the only hint', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 390, height: 844 } });
	await page.goto('/calendar');
	const intro = page.getByText('Wähle einen Tag, um etwas einzutragen.', { exact: true });
	await expect(intro).toBeVisible();
	expect((await intro.boundingBox())!.height).toBeLessThan(30);
	await expect(page.getByText(/Wähle einen Tag/)).toHaveCount(1);
	await context.close();
});

test('vacation on a desktop: no shortcut links, a smaller preview figure, formula and settings button on top', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 1280, height: 900 } });
	await page.goto('/vacation');
	const card = page.getByTestId('vacation-balance');
	await expect(card).toBeVisible();
	const main = page.getByRole('main');
	await expect(main.getByRole('link', { name: 'Abwesenheiten', exact: true })).toHaveCount(0);
	await expect(main.getByRole('link', { name: 'Kalender', exact: true })).toHaveCount(0);
	await expect(card.getByText('Vorschau nach geplantem Urlaub', { exact: true })).toBeVisible();
	const size = (id: string) => card.getByTestId(id).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
	expect(await size('balance-after-planned')).toBeLessThan(await size('balance-available'));
	await expect(card.getByText(/^Verfügbar = |^Ausgangspunkt|Stichtag/).first()).toBeVisible();
	await expect(card.getByTestId('formula-toggle')).toBeHidden();
	const button = (await card.getByTestId('vacation-edit-settings').boundingBox())!;
	expect(button.y).toBeLessThan((await card.getByTestId('balance-available').boundingBox())!.y);
	await context.close();
});

test('vacation on a phone: settings button at the end of the card, formula folded', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 390, height: 844 } });
	await page.goto('/vacation');
	const card = page.getByTestId('vacation-balance');
	const formula = card.getByTestId('balance-formula');
	await expect(card).toBeVisible();
	await expect(formula).toBeHidden();
	const toggle = card.getByRole('button', { name: 'So wird gerechnet' });
	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	await expect(formula).toBeVisible();
	const button = (await card.getByTestId('vacation-edit-settings').boundingBox())!;
	const tiles = (await card.getByTestId('vacation-tiles').boundingBox())!;
	expect(button.y).toBeGreaterThan(tiles.y + tiles.height);
	await context.close();
});
