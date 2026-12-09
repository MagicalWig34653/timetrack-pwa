import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { loginAsAdmin } from './helpers';

// The planner's week sum counts what was recorded on past days instead of the (empty) plan: Mon/Tue worked without a
// plan, Wed to Fri planned, today is Wednesday morning, so there is no "unter Soll" hint.
// The clock of browser and mock is pinned to the next Wednesday 07:30 Berlin (06:30 UTC), a week that has no seed data.
const berlinToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
const addDays = (date: string, n: number) => {
	const [y, m, d] = date.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
const isoWeek = (monday: string) => {
	const thursday = new Date(`${addDays(monday, 3)}T12:00:00Z`);
	const year = thursday.getUTCFullYear();
	const firstThursday = new Date(Date.UTC(year, 0, 4));
	const week = 1 + Math.round((Date.parse(addDays(monday, 3)) - Date.UTC(year, 0, 4 - ((firstThursday.getUTCDay() || 7) - 4))) / (7 * 86_400_000));
	return `${year}-W${String(week).padStart(2, '0')}`;
};
const today = berlinToday();
const wednesday = addDays(today, ((3 - weekday(today) + 7) % 7) || 7);
const monday = addDays(wednesday, -2);
const NOW = `${wednesday}T06:30:00Z`;

async function call(page: Page, method: string, path: string, body?: unknown) {
	const session = await (await page.request.get('/api/v1/auth/session')).json();
	const response = await page.request.fetch(`/api/v1${path}`, { method, data: body, headers: { 'X-CSRF-Token': session.csrfToken } });
	expect(response.status(), `${method} ${path}`).toBeLessThan(300);
	return response.status() === 204 ? null : response.json().catch(() => null);
}

for (const colorScheme of ['light', 'dark'] as const) {
	test(`planner week sum counts recorded Mon/Tue and plans Wed to Fri without a shortfall (${colorScheme})`, async ({ browser, request }, testInfo) => {
		expect((await request.post('/__test/reset')).status()).toBe(204); // each colour scheme starts from a clean mock
		const { page, context } = await loginAsAdmin(browser, { viewport: { width: 1280, height: 800 }, colorScheme });
		await page.clock.install({ time: Date.parse(NOW) });
		expect((await page.request.post('/__test/clock', { data: { now: NOW } })).status()).toBe(204);

		// Mon and Tue: worked 09:00 (08:00-17:00 Berlin), nothing planned
		for (const day of [monday, addDays(monday, 1)]) await call(page, 'POST', '/time/segments', { kind: 'work', startedAt: `${day}T07:00:00Z`, endedAt: `${day}T16:00:00Z` });
		// Wed to Fri: planned 08:00-16:00
		await call(page, 'PUT', `/plan/weeks/${isoWeek(monday)}`, {
			replace: true,
			days: [2, 3, 4].map((n) => addDays(monday, n)).map((date) => ({ date, mode: 'office', blocks: [{ start: '08:00', end: '16:00', kind: 'office', placeId: null, note: null }] }))
		});

		await page.goto(`/plan?week=${isoWeek(monday)}&view=grid`);
		await expect(page.getByTestId('week-grid')).toBeVisible();
		const diff = page.getByTestId('plan-diff').first();
		await expect(diff).toBeVisible();
		// 2 x recorded + 3 x 8:00 reaches the Soll of 5 x 7:42; the old sum (Wed to Fri only, 24:00 against the Soll) said "unter Soll"
		await expect(diff).not.toContainText('unter Soll');
		// the day heads of the past days show the recorded 9:00 (no plan) instead of "–" and no shortfall badge
		for (const day of [monday, addDays(monday, 1)]) {
			await expect(page.getByTestId(`day-plan-${day}`)).toHaveText('9:00');
			await expect(page.getByTestId(`day-diff-${day}`)).toHaveAttribute('data-sign', 'over');
		}

		const dir = process.env.WEEKPLAN_SHOTS;
		if (dir) {
			mkdirSync(dir, { recursive: true });
			await page.screenshot({ path: join(dir, `wochenplan-mo-di-erfasst-${colorScheme}.png`) });
		}
		await testInfo.attach(`wochenplan-${colorScheme}`, { body: await page.screenshot(), contentType: 'image/png' });
		await context.close();
	});
}
