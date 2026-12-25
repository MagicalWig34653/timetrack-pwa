// Second capture pass: polls, open dialogs, phone menu, selected calendar day, keyboard focus. Evidence only.
import { test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { loginAsAdmin } from '../../e2e-mock/helpers';

const out = `${process.env.HIG_OUT ?? 'hig-shots'}/interact`;
mkdirSync(out, { recursive: true });

test('interactions', async ({ browser }) => {
	const seed = await loginAsAdmin(browser);
	const session = await (await seed.page.request.get('/api/v1/auth/session')).json();
	const res = await seed.page.request.post('/api/v1/groups/polls', {
		headers: { 'X-CSRF-Token': session.csrfToken },
		data: { title: 'Teamessen im Januar mit der ganzen Abteilung', kind: 'text', choiceMode: 'multi', options: [{ label: 'Pizzeria am Markt' }, { label: 'Sushi' }, { label: 'Kantine' }] }
	});
	const poll = await res.json();
	console.log('poll', res.status(), JSON.stringify(poll).slice(0, 200));
	const storage = await seed.context.storageState();
	await seed.context.close();

	for (const scheme of ['light', 'dark'] as const) {
		for (const [width, height] of [[390, 844], [1280, 800]]) {
			const context = await browser.newContext({ storageState: storage, colorScheme: scheme, viewport: { width, height }, locale: 'de-DE' });
			const page = await context.newPage();
			const shot = async (name: string, path: string, act?: (p: Page) => Promise<unknown>) => {
				try {
					await page.goto(path, { waitUntil: 'networkidle' });
					await act?.(page);
					await page.waitForTimeout(600);
					await page.screenshot({ path: `${out}/${name}-${width}-${scheme}.png` });
				} catch (error) {
					console.log(name, width, scheme, String(error).split('\n')[0]);
				}
			};
			await shot('poll-detail', `/groups/polls/${poll.id}`);
			await shot('poll-public', poll.path ?? `/g/${poll.token}`);
			if (width === 390) await shot('menu-open', '/', (p) => p.getByTestId('menu-button').click());
			await shot('calendar-day', '/calendar', (p) => p.mouse.click(width === 390 ? 126 : 600, width === 390 ? 540 : 420));
			await shot('calendar-help', '/calendar', (p) => p.getByRole('button', { name: '?' }).click());
			await shot('delete-account', '/settings/privacy', (p) => p.getByRole('button', { name: /Konto löschen/ }).click());
			await shot('absence-form', '/absences', (p) => p.getByRole('button', { name: 'Abwesenheit anlegen' }).click());
			await shot('focus-home', '/', async (p) => { for (let i = 0; i < 4; i++) await p.keyboard.press('Tab'); });
			await context.close();
		}
	}
});
