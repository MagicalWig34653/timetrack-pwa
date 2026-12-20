import { expect, test } from '@playwright/test';
import { loginAsAdmin, pinClock } from './helpers';

test('phone calendar: the planned place and the times are separated', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 390, height: 844 } });
	await pinClock(page);
	await page.goto('/calendar');
	const chips = page.locator('[data-chip="plan"]:visible').filter({ hasText: /\d\d:\d\d/ });
	await expect(chips.first()).toBeVisible();
	for (const chip of await chips.all()) await expect(chip).toHaveText(/^\D+ \d\d:\d\d–\d\d:\d\d( · .+)?$/);
	// the day detail below names both as well
	await chips.first().click();
	await expect(page.getByTestId('panel-plan')).toHaveText(/^\s*\S+ · Geplant \d\d:\d\d–\d\d:\d\d/);
	await context.close();
});
