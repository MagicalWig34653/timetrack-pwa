import { expect, test, type Page } from '@playwright/test';
import { loginAsAdmin } from './helpers';

async function call(page: Page, method: string, path: string, body?: unknown) {
	const session = await (await page.request.get('/api/v1/auth/session')).json();
	const response = await page.request.fetch(`/api/v1${path}`, { method, data: body, headers: { 'X-CSRF-Token': session.csrfToken } });
	expect(response.status(), `${method} ${path}`).toBeLessThan(300);
}

// The calendar loads holidays per year; an entry that spans New Year is listed by both years.
test('school holidays over New Year show the calendar and appear once', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser, { viewport: { width: 1280, height: 900 } });
	const errors: string[] = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	const span = { kind: 'school_holiday', startDate: '2032-12-27', endDate: '2033-01-07', name: 'Winterferien' };
	await call(page, 'POST', '/calendar/custom-days', span);
	await page.goto('/calendar?date=2032-12-29');
	await expect(page.getByTestId('month-grid')).toBeVisible();
	await page.locator('[data-date="2032-12-29"]:visible').click();
	await expect(page.getByTestId('day-panel').getByText('Winterferien')).toHaveCount(1);
	// the same entry entered twice (two ids, same name and start) must not break the list keys either
	await call(page, 'POST', '/calendar/custom-days', span);
	await page.reload();
	await expect(page.getByTestId('month-grid')).toBeVisible();
	await page.locator('[data-date="2032-12-29"]:visible').click();
	await expect(page.getByTestId('day-panel').getByText('Winterferien')).toHaveCount(2);
	expect(errors).toEqual([]);
	await context.close();
});
