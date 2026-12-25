import { test } from './test';
import { loginAsAdmin, pinClock } from './helpers';

// Throwaway capture for the acceptance pictures (never merged).
const sizes = { wide: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } } as const;
const schemes = (process.env.SHOT_SCHEMES ?? 'light').split(',') as ('light' | 'dark')[];
for (const scheme of schemes)
	for (const [size, viewport] of Object.entries(sizes))
		test(`shots ${size} ${scheme}`, async ({ browser }) => {
			const { page, context } = await loginAsAdmin(browser, { viewport, colorScheme: scheme });
			await pinClock(page);
			const shot = async (name: string) => {
				await page.waitForTimeout(700);
				await page.screenshot({ path: `/tmp/shots/${name}-${size}-${scheme}.jpg`, type: 'jpeg', quality: 70 });
			};
			const fail = (path: string) => page.route(path, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal"}' }));
			await page.goto('/');
			await page.getByRole('heading', { name: /^Hallo, / }).waitFor();
			await shot('h4-home');
			await page.goto('/calendar');
			await page.waitForTimeout(1200);
			await shot('h5-calendar');
			await page.goto('/absences');
			await page.getByTestId('absence-row').first().waitFor();
			const remove = page.getByTestId('absence-row').first().getByRole('button', { name: 'Löschen', exact: true });
			await remove.scrollIntoViewIfNeeded();
			await remove.click();
			await shot('b1-delete');
			await page.route('**/api/v1/auth/session', async (r) => {
				await new Promise((res) => setTimeout(res, 4000));
				await r.continue().catch(() => undefined);
			});
			await page.goto('/absences', { waitUntil: 'domcontentloaded' });
			await page.waitForTimeout(1200);
			await shot('h1-loading');
			await page.unroute('**/api/v1/auth/session');
			await fail('**/api/v1/absences**');
			await page.goto('/absences');
			await page.waitForTimeout(1200);
			await shot('h3-error');
			await page.unroute('**/api/v1/absences**');
			await fail('**/api/v1/me/passkeys**');
			await page.goto('/settings/passkeys');
			await page.waitForTimeout(1200);
			await shot('h2-passkeys');
			await page.unroute('**/api/v1/me/passkeys**');
			await page.goto('/settings/devices');
			await page.getByRole('heading', { level: 1 }).first().waitFor();
			await page.waitForTimeout(800);
			await page.screenshot({ path: `/tmp/shots/h6-devices-${size}-${scheme}.jpg`, type: 'jpeg', quality: 60, fullPage: true });
			await context.close();
		});
