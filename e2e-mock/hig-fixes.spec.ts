import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { loginAsAdmin, pinClock } from './helpers';

// HIG audit of 2026-12-25 (blocker B1, high findings H1-H6), walked through like a person on desktop and phone.
const sizes = { desktop: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } } as const;

const fail = (page: Page, path: string) =>
	page.route(path, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal"}' }));

for (const [label, viewport] of Object.entries(sizes)) {
	test(`H1: a slow server shows the shape of the page, not a blank screen (${label})`, async ({ browser }) => {
		const { page, context } = await loginAsAdmin(browser, { viewport });
		let release!: () => void;
		const gate = new Promise<void>((resolve) => (release = resolve));
		await page.route('**/api/v1/auth/session', async (route) => {
			await gate;
			await route.continue();
		});
		await page.goto('/absences', { waitUntil: 'domcontentloaded' });
		await expect(page.locator('#boot-skeleton .boot-card').first()).toBeVisible();
		await page.route('**/api/v1/absences**', async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 2000));
			await route.continue();
		});
		release();
		await expect(page.getByTestId('skeleton')).toBeVisible();
		await expect(page.locator('#boot-skeleton')).toHaveCount(0);
		await expect(page.getByTestId('absence-row').first()).toBeVisible();
		await context.close();
	});

	test(`H2/H3: a failed load offers a retry that works (${label})`, async ({ browser }) => {
		const { page, context } = await loginAsAdmin(browser, { viewport });
		await fail(page, '**/api/v1/absences**');
		await page.goto('/absences');
		const retry = page.getByRole('button', { name: 'Erneut versuchen' });
		await expect(retry).toBeVisible();
		await expect(page.getByTestId('absences-empty')).toHaveCount(0);
		await page.unroute('**/api/v1/absences**');
		await retry.click();
		await expect(page.getByTestId('absence-row').first()).toBeVisible();
		await context.close();
	});

	test(`B1: deleting an absence asks first (${label})`, async ({ browser }) => {
		const { page, context } = await loginAsAdmin(browser, { viewport });
		await page.goto('/absences');
		const rows = page.getByTestId('absence-row');
		await expect(rows.first()).toBeVisible();
		const before = await rows.count();
		const remove = rows.first().getByRole('button', { name: 'Löschen', exact: true });
		await remove.click();
		const dialog = page.getByTestId('confirm-dialog');
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();
		await expect(dialog).toHaveCount(0);
		await expect(rows).toHaveCount(before);
		await remove.click();
		// Escape is "no" as well
		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(rows).toHaveCount(before);
		await remove.click();
		await dialog.getByRole('button', { name: 'Löschen', exact: true }).click();
		await expect(rows).toHaveCount(before - 1);
		await context.close();
	});

	test(`H6: no developer wording on the pages the audit named (${label})`, async ({ browser }) => {
		const { page, context } = await loginAsAdmin(browser, { viewport });
		for (const path of ['/settings/devices', '/does-not-exist']) {
			await page.goto(path);
			await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
			await expect(page.locator('body')).not.toContainText(/SHORTCUTS|Repository|Statuscode/);
		}
		await page.goto('/time/2026-12-23');
		await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('2026-12-23');
		await context.close();
	});
}

test('H4: on the phone the timer is on the first screen, above the figures', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: sizes.phone });
	await page.goto('/');
	const timer = page.getByTestId('home-timer');
	await expect(timer).toBeVisible();
	await expect(page.getByTestId('kpi-row')).toBeVisible();
	const box = (await timer.boundingBox())!;
	expect(box.y + box.height).toBeLessThanOrEqual(sizes.phone.height);
	expect(box.y).toBeLessThan((await page.getByTestId('kpi-row').boundingBox())!.y);
	await context.close();
});

test('H5: the phone month names each entry in words and nothing is cut off', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: sizes.phone });
	await pinClock(page);
	await page.goto('/calendar');
	const marks = page.getByTestId('phone-month').locator('[data-dot]');
	await expect(marks.first()).toBeVisible();
	for (const mark of await marks.all()) {
		await expect(mark).toHaveAttribute('data-word', /\S/);
		expect(await mark.evaluate((el) => getComputedStyle(el, '::after').content)).toBe(`"${await mark.getAttribute('data-word')}"`);
		expect(await mark.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), (await mark.getAttribute('data-word')) ?? '').toBe(true);
	}
	await context.close();
});
