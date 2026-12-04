import { expect, test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { samplePdf, samplePng } from '../mock/sample-files';
import { apiCall as api, apiDownload, apiUpload, newActor as baseActor, registerViaInvite, type Actor } from './helpers';

// Package P5 against the real backend: absence list filters/sorting, attachment preview (PDF, image, text) and calendar tiles.
test.describe.configure({ mode: 'serial' });

const BASE = process.env.E2E_ABSENCES_BASE_URL ?? `http://localhost:${Number(process.env.E2E_PORT ?? 18090) + 16}`;
// Full Chromium in new headless mode: unlike the headless shell it has the built-in PDF viewer, so the PDF preview really
// loads in its blob: iframe (the path the production CSP has to allow).
test.use({ baseURL: BASE, channel: 'chromium' });

let alice: Actor;
const ids: { sick?: string; vacation?: string; other?: string } = {};

test.afterAll(async () => {
	await alice?.context.close();
});

test('setup: account, absences and three attachments on the sick absence', async ({ browser }) => {
	alice = await baseActor(browser, [], BASE);
	await registerViaInvite(alice, new URL(process.env.E2E_ABSENCES_BOOTSTRAP_LINK!).pathname, 'alice.abs', 'Alice Abwesend', 'Passkey');
	await alice.page.getByRole('button', { name: 'Später einrichten' }).click();
	await expect(alice.page.getByRole('heading', { name: 'Hallo, Alice Abwesend' })).toBeVisible();
	const { page } = alice;
	const create = async (body: object) => {
		const res = await api(page, 'POST', '/api/v1/absences', body);
		expect(res.status).toBe(201);
		return (res.body as { id: string }).id;
	};
	ids.sick = await create({ kind: 'sick', startDate: '2026-03-02', endDate: '2026-03-03', status: 'taken', note: 'Grippe' });
	ids.vacation = await create({ kind: 'vacation', startDate: '2026-07-06', endDate: '2026-07-10', status: 'approved', note: 'Sommer' });
	ids.other = await create({ kind: 'other', startDate: '2026-05-04', endDate: '2026-05-04', status: 'planned' });
	const upload = async (name: string, bytes: Buffer, type: string) => {
		const up = await apiUpload(page, '/api/v1/files', name, bytes, type);
		expect(up.status).toBe(201);
		const fileId = (up.body as { id: string }).id;
		expect((await api(page, 'POST', `/api/v1/absences/${ids.sick}/attachments`, { fileId })).status).toBe(201);
		return fileId;
	};
	const pdfId = await upload('Krankmeldung.pdf', Buffer.from(samplePdf('Krankmeldung')), 'application/pdf');
	await upload('Scan.png', Buffer.from(samplePng()), 'image/png');
	await upload('Notiz.txt', Buffer.from('Hallo Praxis'), 'text/plain');
	// the backend answers downloads as an attachment, so the PWA has to render from a fetched blob
	const download = await apiDownload(page, `/api/v1/files/${pdfId}`);
	expect(download.headers['content-disposition']).toContain('attachment');
});

test('sorts, filters, counts and mirrors the filters in the URL', async () => {
	const { page } = alice;
	await page.goto('/absences?year=2026');
	await expect(page.getByTestId('absence-row')).toHaveCount(3);
	await expect(page.getByTestId('absences-count')).toHaveText('3 von 3 Abwesenheiten');
	await expect(page.getByTestId('absence-row').first()).toContainText('02.03.2026');
	await page.getByLabel('Sortierung').selectOption('date_desc');
	await expect(page.getByTestId('absence-row').first()).toContainText('06.07.2026');
	await expect(page).toHaveURL(/sort=date_desc/);
	await page.getByLabel('Suche in der Notiz').fill('grippe');
	await expect(page.getByTestId('absence-row')).toHaveCount(1);
	await expect(page).toHaveURL(/q=grippe/);
	// remembered per browser: a plain visit restores the filters
	await page.goto('/absences');
	await expect(page.getByLabel('Suche in der Notiz')).toHaveValue('grippe');
	await expect(page.getByTestId('absence-row')).toHaveCount(1);
	// a link with parameters wins over the remembered filters
	await page.goto('/absences?kind=vacation');
	await expect(page.getByLabel('Suche in der Notiz')).toHaveValue('');
	await expect(page.getByTestId('absence-row')).toHaveCount(1);
	await expect(page.getByTestId('absence-row')).toContainText('Urlaub');
	await page.getByTestId('absences-reset').click();
	await expect(page.getByTestId('absence-row')).toHaveCount(3);
	// attachment filter after the counts are loaded
	await expect(page.getByRole('button', { name: 'Anhänge (3)' })).toBeVisible();
	await page.getByLabel('Anhang').selectOption('with');
	await expect(page.getByTestId('absence-row')).toHaveCount(1);
	await page.getByLabel('Anhang').selectOption('without');
	await expect(page.getByTestId('absence-row')).toHaveCount(2);
	await page.getByLabel('Suche in der Notiz').fill('gibt es nicht');
	await expect(page.getByTestId('absences-empty')).toBeVisible();
	await page.getByTestId('absences-empty').getByRole('button', { name: 'Filter zurücksetzen' }).click();
	await expect(page.getByTestId('absence-row')).toHaveCount(3);
});

test('previews PDF, image and text attachments in a dialog, keyboard accessible', async () => {
	const { page } = alice;
	await page.goto('/absences?year=2026&kind=sick');
	const row = page.getByTestId('absence-row');
	await row.getByRole('button', { name: 'Anhänge (3)' }).click();
	const items = row.getByTestId('attachment');
	await expect(items).toHaveCount(3);
	await expect(items.filter({ hasText: 'Krankmeldung.pdf' })).toContainText('PDF');
	// keyboard: focus the view button of the PDF and press Enter
	const view = row.getByRole('button', { name: 'Krankmeldung.pdf ansehen' });
	await view.focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByTestId('preview-dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog.getByTestId('preview-title')).toHaveText('Krankmeldung.pdf');
	// headless browsers have no PDF viewer: the dialog then explains that and keeps "new tab" and "download"
	const pdfViewer = await page.evaluate(() => navigator.pdfViewerEnabled !== false);
	if (pdfViewer) await expect(dialog.getByTestId('preview-pdf')).toHaveAttribute('src', /^blob:/);
	else await expect(dialog.getByTestId('preview-unsupported')).toContainText('PDFs nicht selbst anzeigen');
	await expect(dialog.getByTestId('preview-close')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(view).toBeFocused();

	await row.getByRole('button', { name: 'Scan.png ansehen' }).click();
	const image = dialog.getByTestId('preview-image');
	await expect(image).toBeVisible();
	await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(240);
	await dialog.getByTestId('preview-close').click();

	await row.getByRole('button', { name: 'Notiz.txt ansehen' }).click();
	await expect(dialog.getByTestId('preview-text')).toHaveText('Hallo Praxis');
	const [saved] = await Promise.all([page.waitForEvent('download'), dialog.getByTestId('preview-download').click()]);
	expect(saved.suggestedFilename()).toBe('Notiz.txt');
	await page.keyboard.press('Escape');
});

test('calendar tiles are coloured by working day, free day and absence', async () => {
	const { page } = alice;
	await page.goto('/calendar?date=2026-07-15');
	const grid = page.getByTestId('month-grid');
	const state = (date: string) => grid.locator(`[data-date="${date}"]`).getAttribute('data-work-state');
	await expect.poll(() => state('2026-07-14')).toBe('work');
	expect(await state('2026-07-11')).toBe('free'); // Saturday
	expect(await state('2026-07-08')).toBe('vacation_booked');
	// the legends sit in the collapsed "Legende und Filter" disclosure (same as e2e-mock/absences-p5.spec.ts)
	await page.getByTestId('calendar-legends').locator('summary').click();
	await expect(page.getByTestId('tile-legend').getByRole('listitem')).toHaveCount(6);
});

test('P7: the server delivers attachmentCount and filters with hasAttachment (contract 0.24.0)', async () => {
	const { page } = alice;
	const list = async (query = '') => (await api(page, 'GET', `/api/v1/absences?from=2026-01-01&to=2026-12-31${query}`)).body as { id: string; attachmentCount: number }[];
	const counts = Object.fromEntries((await list()).map((a) => [a.id, a.attachmentCount]));
	expect(counts).toEqual({ [ids.sick!]: 3, [ids.vacation!]: 0, [ids.other!]: 0 });
	expect((await list('&hasAttachment=true')).map((a) => a.id)).toEqual([ids.sick]);
	expect((await list('&hasAttachment=false')).map((a) => a.id).sort()).toEqual([ids.vacation!, ids.other!].sort());
	expect((await api(page, 'GET', '/api/v1/absences?from=2026-01-01&to=2026-12-31&hasAttachment=maybe')).status).toBe(400);
	expect(((await api(page, 'GET', `/api/v1/absences/${ids.sick}`)).body as { attachmentCount: number }).attachmentCount).toBe(3);
});

test('P7: the list page needs no per-absence attachment requests and filters from the counts', async () => {
	const { page } = alice;
	const perAbsence: string[] = [];
	page.on('request', (request) => {
		if (/\/api\/v1\/absences\/[^/?]+\/attachments/.test(request.url())) perAbsence.push(request.url());
	});
	await page.goto('/absences?year=2026&sort=date_asc'); // explicit parameter: ignores filters remembered by earlier tests
	await expect(page.getByRole('button', { name: 'Anhänge (3)' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Anhänge (0)' })).toHaveCount(2);
	await page.getByLabel('Anhang').selectOption('with');
	await expect(page.getByTestId('absence-row')).toHaveCount(1);
	await page.getByLabel('Anhang').selectOption('without');
	await expect(page.getByTestId('absence-row')).toHaveCount(2);
	expect(perAbsence).toEqual([]);
	await page.getByLabel('Anhang').selectOption('any');
});

test('P7: inline download serves safe types with nosniff and a sandbox CSP, the default stays an attachment', async () => {
	const { page } = alice;
	const attachments = (await api(page, 'GET', `/api/v1/absences/${ids.sick}/attachments`)).body as { id: string; name: string }[];
	const png = attachments.find((f) => f.name === 'Scan.png')!;
	const inline = await apiDownload(page, `/api/v1/files/${png.id}?disposition=inline`);
	expect(inline.status).toBe(200);
	expect(inline.headers['content-disposition']).toMatch(/^inline/);
	expect(inline.headers['x-content-type-options']).toBe('nosniff');
	expect(inline.headers['content-security-policy']).toContain('sandbox');
	const plain = await apiDownload(page, `/api/v1/files/${png.id}`);
	expect(plain.headers['content-disposition']).toMatch(/^attachment/);
});

/** A realistic one-page sick note, as a doctor's office would send it (generated with pdf-lib, real fonts and layout). */
async function sickNotePdf(): Promise<Buffer> {
	const doc = await PDFDocument.create();
	const sheet = doc.addPage([595, 842]);
	const font = await doc.embedFont(StandardFonts.Helvetica);
	const bold = await doc.embedFont(StandardFonts.HelveticaBold);
	const grey = rgb(0.38, 0.38, 0.38);
	sheet.drawText('Arbeitsunfähigkeitsbescheinigung', { x: 60, y: 760, size: 22, font: bold });
	sheet.drawText('Erstbescheinigung · Ausfertigung für die Arbeitgeberin', { x: 60, y: 734, size: 11, font, color: grey });
	sheet.drawLine({ start: { x: 60, y: 715 }, end: { x: 535, y: 715 }, thickness: 1, color: grey });
	const lines: [string, string][] = [
		['Versicherte Person', 'Alice Abwesend'],
		['Arbeitsunfähig seit', '14.09.2026'],
		['Voraussichtlich arbeitsunfähig bis', '16.09.2026'],
		['Festgestellt am', '14.09.2026']
	];
	lines.forEach(([label, value], i) => {
		const y = 680 - i * 36;
		sheet.drawText(label, { x: 60, y, size: 11, font, color: grey });
		sheet.drawText(value, { x: 300, y, size: 13, font: bold });
	});
	sheet.drawText('Praxis Dr. Beispiel · Musterstraße 1 · 12345 Musterstadt', { x: 60, y: 90, size: 10, font, color: grey });
	return Buffer.from(await doc.save());
}

/** A photographed pharmacy receipt as JPEG, drawn on a canvas in the browser (camera uploads are JPEGs). */
async function receiptJpeg(page: Page): Promise<Buffer> {
	const bytes = await page.evaluate(async () => {
		const canvas = document.createElement('canvas');
		canvas.width = 900;
		canvas.height = 1200;
		const g = canvas.getContext('2d')!;
		g.fillStyle = '#d9d4cb';
		g.fillRect(0, 0, 900, 1200);
		g.fillStyle = '#fbfaf6';
		g.fillRect(120, 80, 660, 1040);
		g.fillStyle = '#222';
		g.textAlign = 'center';
		g.font = 'bold 44px sans-serif';
		g.fillText('Apotheke am Markt', 450, 180);
		g.font = '26px sans-serif';
		g.fillText('Marktplatz 3 · 12345 Musterstadt', 450, 225);
		g.textAlign = 'left';
		g.font = '30px monospace';
		const items: [string, string][] = [
			['Ibuprofen 400 mg', '6,95'],
			['Nasenspray', '4,20'],
			['Halstabletten', '5,49'],
			['Zuzahlung Rezept', '5,00']
		];
		items.forEach(([name, price], i) => {
			g.fillText(name, 170, 340 + i * 60);
			g.fillText(price + ' €', 600, 340 + i * 60);
		});
		g.fillRect(170, 600, 560, 3);
		g.font = 'bold 34px monospace';
		g.fillText('Summe', 170, 660);
		g.fillText('21,64 €', 580, 660);
		g.font = '24px sans-serif';
		g.fillText('14.09.2026 10:42 · Kartenzahlung', 170, 760);
		g.fillText('Gute Besserung!', 170, 820);
		const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.88));
		return Array.from(new Uint8Array(await blob.arrayBuffer()));
	});
	return Buffer.from(bytes);
}

const pdfViewerShown = (page: Page) =>
	page.frames().some((f) => f.url().startsWith('chrome-extension://')) && !page.frames().some((f) => f.url().startsWith('chrome-error://'));

test('CSP: preview of uploaded PDF and image under the enforced production policy, no violations', async ({}, testInfo) => {
	const { page, context } = alice;
	// The shell is served by the backend with the strict policy (hashes for the inline scripts), not report-only.
	const shell = await page.request.get('/absences');
	expect(shell.headers()['content-security-policy']).toMatch(/script-src 'self' 'sha256-/);
	expect(shell.headers()['content-security-policy-report-only']).toBeUndefined();

	// Every policy violation of every document in this context (page, blob: frames, new tabs) and every CSP console line.
	const violations: string[] = [];
	const consoleLines: string[] = [];
	const consoleLog: string[] = []; // the whole console of the run, written to console.txt next to the screenshots
	await context.exposeFunction('__cspViolation', (entry: string) => violations.push(entry));
	await context.addInitScript(() => {
		document.addEventListener('securitypolicyviolation', (e) => {
			const report = (window as unknown as { __cspViolation?: (entry: string) => void }).__cspViolation;
			report?.(`${e.effectiveDirective} ${e.blockedURI} (${e.disposition}) on ${location.href}`);
		});
	});
	const watch = (p: Page) =>
		p.on('console', (m) => {
			consoleLog.push(`[${m.type()}] ${p.url().slice(0, 40)} ${m.text()}`);
			if (/content.security.policy|refused to/i.test(m.text())) consoleLines.push(m.text());
		});
	watch(page);
	context.on('page', watch);

	const sickId = (await api(page, 'POST', '/api/v1/absences', { kind: 'sick', startDate: '2026-09-14', endDate: '2026-09-16', status: 'taken', note: 'Erkältung' }))
		.body as { id: string };
	expect(sickId.id).toBeTruthy();
	const listUrl = `/absences?year=2026&q=${encodeURIComponent('Erkältung')}`;
	const files = [
		{ name: 'Arbeitsunfaehigkeit.pdf', mimeType: 'application/pdf', buffer: await sickNotePdf() },
		{ name: 'Quittung-Apotheke.jpg', mimeType: 'image/jpeg', buffer: await receiptJpeg(page) }
	];

	const openAttachments = async () => {
		await page.goto(listUrl);
		const row = page.getByTestId('absence-row');
		await expect(row).toHaveCount(1);
		await row.getByRole('button', { name: /^Anhänge \(\d\)$/ }).click();
		return row.getByTestId('attachments');
	};

	// Upload both files through the UI, as a user does.
	let section = await openAttachments();
	for (const file of files) {
		await section.getByTestId('attachment-file').setInputFiles(file);
		await expect(section.getByTestId('attachment-picked')).toContainText(file.name);
		await section.getByRole('button', { name: 'Hochladen', exact: true }).click();
		await expect(section.getByTestId('attachment-notice')).toHaveText('Anhang hochgeladen.');
		await expect(section.getByTestId('attachment').filter({ hasText: file.name })).toBeVisible();
	}

	const dialog = page.getByTestId('preview-dialog');
	const variants = [
		{ label: 'desktop-light', width: 1280, height: 860, scheme: 'light' as const },
		{ label: 'desktop-dark', width: 1280, height: 860, scheme: 'dark' as const },
		{ label: '390-light', width: 390, height: 844, scheme: 'light' as const },
		{ label: '390-dark', width: 390, height: 844, scheme: 'dark' as const }
	];
	for (const variant of variants) {
		await page.setViewportSize({ width: variant.width, height: variant.height });
		await page.emulateMedia({ colorScheme: variant.scheme });
		section = await openAttachments();

		await section.getByRole('button', { name: 'Arbeitsunfaehigkeit.pdf ansehen' }).click();
		await expect(dialog.getByTestId('preview-pdf')).toHaveAttribute('src', /^blob:/);
		// Chromium's PDF viewer (an extension frame) took over the blob: document; a frame blocked by frame-src would be
		// a chrome-error:// page instead.
		await expect.poll(() => pdfViewerShown(page)).toBe(true);
		await page.waitForTimeout(1500); // let the viewer paint the page before the screenshot
		await page.screenshot({ path: testInfo.outputPath(`preview-pdf-${variant.label}.png`) });
		if (variant.label === 'desktop-light') {
			// "Open in new tab" shows the same blob: URL as a top-level document
			const [tab] = await Promise.all([page.waitForEvent('popup'), dialog.getByTestId('preview-new-tab').click()]);
			await tab.waitForLoadState();
			expect(tab.url()).toMatch(/^blob:/);
			await expect.poll(() => pdfViewerShown(tab)).toBe(true);
			await tab.close();
		}
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();

		await section.getByRole('button', { name: 'Quittung-Apotheke.jpg ansehen' }).click();
		const image = dialog.getByTestId('preview-image');
		await expect(image).toHaveAttribute('src', /^blob:/);
		await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(900);
		await page.screenshot({ path: testInfo.outputPath(`preview-image-${variant.label}.png`) });
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
	}

	writeFileSync(
		testInfo.outputPath('console.txt'),
		[`CSP of the shell: ${shell.headers()['content-security-policy']}`, `securitypolicyviolation events: ${violations.length}`, `console lines (${consoleLog.length}):`, ...consoleLog].join('\n') + '\n'
	);
	expect(violations).toEqual([]);
	expect(consoleLines).toEqual([]);
	// Control: the recorder does see a violation of this very policy, so the empty lists above are meaningful.
	await page.evaluate(() => {
		new Image().src = 'https://csp-probe.invalid/pixel.png';
	});
	await expect.poll(() => violations.some((v) => v.startsWith('img-src https://csp-probe.invalid'))).toBe(true);
});
