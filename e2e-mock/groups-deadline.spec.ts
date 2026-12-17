import { type Page } from '@playwright/test';
import { expect, test } from './test';
import { loginAsAdmin } from './helpers';
import { de } from '../src/lib/i18n/de';

// The deadline rule of polls and order rounds, on the create and the edit form of both.
const PAST = '2020-01-01T12:00';
const future = () => `${new Date().getFullYear() + 1}-06-01T12:00`;

async function checkForm(page: Page, newPath: string, submit: string, fill: () => Promise<void>) {
	await page.goto(newPath);
	await page.getByLabel('Titel').fill('Frist-Prüfung');
	await fill();
	const deadline = page.locator('input[type="datetime-local"]');
	await deadline.fill(PAST);
	await page.getByRole('button', { name: submit }).click();
	await expect(page.getByText(de['groups.error_deadline_past'])).toBeVisible();
	await deadline.fill(future());
	await page.getByRole('button', { name: submit }).click();
	await expect(page.getByRole('heading', { name: 'Frist-Prüfung' })).toBeVisible();

	await page.getByTestId('edit-settings').click();
	const form = page.getByTestId('edit-form');
	await form.locator('input[type="datetime-local"]').fill(PAST);
	await form.getByRole('button', { name: de['common.save'] }).click();
	await expect(form.getByText(de['groups.error_deadline_past'])).toBeVisible();
	// an untouched deadline is saved as it is, and clearing it is allowed
	for (const value of [future(), '']) {
		await form.locator('input[type="datetime-local"]').fill(value);
		await form.getByRole('button', { name: de['common.save'] }).click();
		await expect(page.getByTestId('notice')).toHaveText(de['groups.notice_saved']);
		await expect(form).toBeHidden();
		await page.getByTestId('edit-settings').click();
		await expect(form.locator('input[type="datetime-local"]')).toHaveValue(value);
	}
}

test('polls: a deadline in the past is refused when creating and editing', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser);
	await checkForm(page, '/groups/polls/new', 'Umfrage anlegen', async () => {
		await page.getByTestId('kind-text').click();
		await page.getByLabel('Möglichkeit 1', { exact: true }).fill('A');
		await page.getByLabel('Möglichkeit 2', { exact: true }).fill('B');
	});
	await context.close();
});

test('order rounds: a deadline in the past is refused when creating and editing', async ({ browser }) => {
	const { page, context } = await loginAsAdmin(browser);
	await checkForm(page, '/groups/orders/new', 'Bestellrunde anlegen', async () => {});
	await context.close();
});
