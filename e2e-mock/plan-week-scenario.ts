import { expect, type Locator, type Page } from '@playwright/test';
import { loginAsAdmin } from './helpers';

// Shared scenario of the planner week sum (specs plan-week-recorded and plan-week-shots): the user worked Mon and Tue
// without a plan (9:00 each), worked 2:00 so far today (Wednesday), and planned Wed to Fri 08:00-16:00.
// The clock of browser and mock is pinned to the next Wednesday morning (06:30 UTC), a week without seed data.
const berlinToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
export const addDays = (date: string, n: number) => {
	const [y, m, d] = date.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
export const isoWeek = (monday: string) => {
	const thursday = new Date(`${addDays(monday, 3)}T12:00:00Z`);
	const year = thursday.getUTCFullYear();
	const firstThursday = new Date(Date.UTC(year, 0, 4));
	const week = 1 + Math.round((Date.parse(addDays(monday, 3)) - Date.UTC(year, 0, 4 - ((firstThursday.getUTCDay() || 7) - 4))) / (7 * 86_400_000));
	return `${year}-W${String(week).padStart(2, '0')}`;
};
const today = berlinToday();
// Always next week's Wednesday: on a Monday or Tuesday "the next Wednesday" lies in the current, seeded week.
export const wednesday = addDays(today, 10 - weekday(today));
export const monday = addDays(wednesday, -2);
export const NOW = `${wednesday}T06:30:00Z`;
/** Idle scenario: nothing recorded, plan Mon-Fri 08:00-16:00, the clock stands after the start of today's plan. */
export const NOW_IDLE = `${wednesday}T08:30:00Z`;
export const weekDates = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

export async function call(page: Page, method: string, path: string, body?: unknown) {
	const session = await (await page.request.get('/api/v1/auth/session')).json();
	const response = await page.request.fetch(`/api/v1${path}`, { method, data: body, headers: { 'X-CSRF-Token': session.csrfToken } });
	expect(response.status(), `${method} ${path}`).toBeLessThan(300);
	return response.status() === 204 ? null : response.json().catch(() => null);
}

/** Fresh mock, signed-in admin, clocks pinned, recorded time and plan of the scenario written. */
export async function openScenario(browser: import('@playwright/test').Browser, request: import('@playwright/test').APIRequestContext, options: { colorScheme: 'light' | 'dark'; viewport: { width: number; height: number }; idle?: boolean }) {
	expect((await request.post('/__test/reset')).status()).toBe(204); // every test starts from a clean mock
	const { page, context } = await loginAsAdmin(browser, options);
	const clockNow = options.idle ? NOW_IDLE : NOW;
	await page.clock.install({ time: Date.parse(clockNow) });
	expect((await page.request.post('/__test/clock', { data: { now: clockNow } })).status()).toBe(204);
	if (options.idle) {
		// nothing recorded at all; Mon to Fri planned 08:00-16:00 (past days without a record, today after its start)
		await call(page, 'PUT', `/plan/weeks/${isoWeek(monday)}`, {
			replace: true,
			days: [0, 1, 2, 3, 4].map((n) => addDays(monday, n)).map((date) => ({ date, mode: 'office', blocks: [{ start: '08:00', end: '16:00', kind: 'office', placeId: null, note: null }] }))
		});
		return { page, context };
	}
	// Mon and Tue: worked 9:00 (08:00-17:00 Berlin), nothing planned
	for (const day of [monday, addDays(monday, 1)]) await call(page, 'POST', '/time/segments', { kind: 'work', startedAt: `${day}T07:00:00Z`, endedAt: `${day}T16:00:00Z` });
	// today (Wed): 2:00 recorded before "now"
	const now = Date.parse(NOW);
	await call(page, 'POST', '/time/segments', { kind: 'work', startedAt: new Date(now - 3 * 3_600_000).toISOString(), endedAt: new Date(now - 1 * 3_600_000).toISOString() });
	// Wed to Fri: planned 08:00-16:00
	await call(page, 'PUT', `/plan/weeks/${isoWeek(monday)}`, {
		replace: true,
		days: [2, 3, 4].map((n) => addDays(monday, n)).map((date) => ({ date, mode: 'office', blocks: [{ start: '08:00', end: '16:00', kind: 'office', placeId: null, note: null }] }))
	});
	return { page, context };
}

export const gotoPlan = async (page: Page, view: 'grid' | 'list') => {
	await page.goto(`/plan?week=${isoWeek(monday)}&view=${view}`);
	await expect(page.getByTestId(view === 'grid' ? 'week-grid' : 'plan-rows')).toBeVisible();
	await expect(page.getByTestId('plan-total-text').first()).toBeVisible();
};

/** "h:mm" in a text, as seconds; null for "–" or without a time. */
export const secondsIn = (text: string | null): number | null => {
	const match = /(\d+):(\d\d)/.exec(text ?? '');
	return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 : null;
};

/** Planned seconds of the week sum ("Plan 42:00 von 38:30 Soll"). */
export const totalPlanned = async (page: Page) => secondsIn(await page.getByTestId('plan-total-text').first().textContent());

/** What the days of the shown view add up to: grid day heads or list rows (Mon..Sun). */
export async function daysSum(page: Page, view: 'grid' | 'list'): Promise<number> {
	let sum = 0;
	for (const date of weekDates) sum += secondsIn(await page.getByTestId(view === 'grid' ? `day-plan-${date}` : `plan-hours-${date}`).textContent()) ?? 0;
	return sum;
}

/** Red outline around the given elements and a caption at the bottom of the page, for screenshots on the board. */
export async function mark(page: Page, targets: Locator[], caption: string) {
	const boxes = [];
	for (const target of targets) {
		const box = await target.boundingBox();
		if (box) boxes.push({ x: box.x + (await page.evaluate(() => scrollX)), y: box.y + (await page.evaluate(() => scrollY)), width: box.width, height: box.height });
	}
	await page.evaluate(
		({ boxes, caption }) => {
			for (const b of boxes) {
				const el = document.createElement('div');
				el.setAttribute('data-shot-mark', '');
				el.style.cssText = `position:absolute;left:${b.x - 4}px;top:${b.y - 3}px;width:${b.width + 8}px;height:${b.height + 6}px;outline:3px solid #e11d48;border-radius:6px;pointer-events:none;z-index:99999`;
				document.body.appendChild(el);
			}
			const bar = document.createElement('div');
			bar.setAttribute('data-shot-mark', '');
			bar.textContent = caption;
			bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:8px 12px;background:#111827;color:#fff;font:600 14px/1.3 Inter,system-ui,sans-serif;z-index:99999;border-top:3px solid #e11d48';
			document.body.appendChild(bar);
		},
		{ boxes, caption }
	);
}
