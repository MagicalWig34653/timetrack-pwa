import { expect, test } from '@playwright/test';
import { generateLicenseNotices } from '../scripts/license-notices.mjs';

test('the production build ships the generated license notices', async ({ request }) => {
	const response = await request.get('/THIRD-PARTY-NOTICES.txt');
	expect(response.status()).toBe(200);
	expect(await response.text()).toBe(generateLicenseNotices(process.cwd()));
});
