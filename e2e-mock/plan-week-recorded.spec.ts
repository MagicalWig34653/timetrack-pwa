import { expect, test } from './test';
import { addDays, daysSum, gotoPlan, monday, NOW, openScenario, totalPlanned, wednesday } from './plan-week-scenario';

// The planner's week sum counts what was recorded on past days instead of the (empty) plan: Mon/Tue worked without a
// plan, today 2:00 recorded, Wed to Fri planned. The days shown (grid heads, list rows) add up to the week sum, say
// where a value comes from ("erfasst"), and stay consistent while the page stays open. Scenario: plan-week-scenario.ts.

for (const colorScheme of ['light', 'dark'] as const) {
	test(`grid: week sum counts recorded Mon/Tue without a shortfall, heads add up to the sum (${colorScheme})`, async ({ browser, request }) => {
		const { page, context } = await openScenario(browser, request, { colorScheme, viewport: { width: 1280, height: 800 } });
		await gotoPlan(page, 'grid');
		const diff = page.getByTestId('plan-diff').first();
		await expect(diff).toBeVisible();
		// the old sum (Wed to Fri only) said "unter Soll"
		await expect(diff).not.toContainText('unter Soll');
		// the day heads of the past days show the recorded 9:00 and name it; no shortfall badge
		for (const day of [monday, addDays(monday, 1)]) {
			await expect(page.getByTestId(`day-plan-${day}`)).toContainText('9:00');
			await expect(page.getByTestId(`day-plan-${day}`)).toContainText('erfasst');
			await expect(page.getByTestId(`day-diff-${day}`)).toHaveAttribute('data-sign', 'over');
		}
		// today: recorded plus the rest of the plan
		await expect(page.getByTestId(`day-plan-${wednesday}`)).toHaveAttribute('data-source', 'mixed');
		expect(await daysSum(page, 'grid')).toBe(await totalPlanned(page));
		await context.close();
	});
}

test('list: rows show the recorded time of past days and add up to the week sum', async ({ browser, request }) => {
	const { page, context } = await openScenario(browser, request, { colorScheme: 'light', viewport: { width: 1280, height: 1000 } });
	await gotoPlan(page, 'list');
	for (const day of [monday, addDays(monday, 1)]) {
		await expect(page.getByTestId(`plan-hours-${day}`)).toContainText('9:00');
		await expect(page.getByTestId(`plan-hours-${day}`).locator('..')).toContainText('erfasst');
	}
	expect(await daysSum(page, 'list')).toBe(await totalPlanned(page));
	await context.close();
});

test('phone: the head of a past day names the recorded time', async ({ browser, request }) => {
	const { page, context } = await openScenario(browser, request, { colorScheme: 'light', viewport: { width: 390, height: 844 } });
	await gotoPlan(page, 'grid');
	await page.getByRole('tab', { name: /^Mo\s*\d+/ }).click();
	await expect(page.getByTestId(`day-plan-${monday}`)).toContainText('9:00');
	await expect(page.getByTestId(`day-plan-${monday}`)).toContainText('erfasst');
	await context.close();
});

for (const view of ['grid', 'list'] as const) {
	test(`${view}: days and week sum stay consistent while the page stays open`, async ({ browser, request }) => {
		const { page, context } = await openScenario(browser, request, { colorScheme: 'light', viewport: { width: 1280, height: 1000 } });
		await gotoPlan(page, view);
		const before = (await totalPlanned(page))!;
		expect(await daysSum(page, view)).toBe(before);
		// an hour passes with the page open (browser and mock clock); the plan ahead of "now" shrinks
		await page.clock.fastForward(60 * 60_000);
		expect((await page.request.post('/__test/clock', { data: { now: new Date(Date.parse(NOW) + 60 * 60_000).toISOString() } })).status()).toBe(204);
		await expect.poll(async () => (await totalPlanned(page))!, { timeout: 15_000 }).toBeLessThan(before);
		// the day values moved with the sum: no day head or row runs ahead of it
		await expect.poll(async () => (await daysSum(page, view)) - (await totalPlanned(page))!, { timeout: 5_000 }).toBe(0);
		// today stays at least what was recorded: no shortfall badge from the clock alone
		if (view === 'grid') await expect(page.getByTestId(`day-diff-${wednesday}`)).toHaveAttribute('data-sign', 'over');
		await context.close();
	});
}

// A past day with a plan but nothing recorded and today without a record after its plan started name where their value comes from.
for (const view of ['grid', 'list'] as const) {
	test(`${view}: nothing recorded, plan visible: past days say "erfasst 0:00", today "noch Plan"`, async ({ browser, request }) => {
		const { page, context } = await openScenario(browser, request, { colorScheme: 'light', viewport: { width: 1280, height: 1000 }, idle: true });
		await gotoPlan(page, view);
		const value = (date: string) => page.getByTestId(view === 'grid' ? `day-plan-${date}` : `plan-hours-${date}`);
		for (const date of [monday, addDays(monday, 1)]) {
			await expect(value(date)).toHaveAttribute('data-source', 'recorded');
			await expect(value(date)).toContainText('0:00');
			await expect(view === 'grid' ? value(date) : value(date).locator('..')).toContainText('erfasst');
		}
		await expect(value(wednesday)).toHaveAttribute('data-source', 'remaining');
		await expect(view === 'grid' ? value(wednesday) : value(wednesday).locator('..')).toContainText('noch Plan');
		await expect(value(addDays(monday, 3))).toHaveAttribute('data-source', 'plan');
		// the labelled values still add up to the week sum
		expect(await daysSum(page, view)).toBe((await totalPlanned(page))!);
		await context.close();
	});
}
