// HIG audit capture: every route x width x colour scheme x state, plus simple measurements. Evidence only, no assertions.
import AxeBuilder from '@axe-core/playwright';
import { test, type BrowserContext, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { loginAsAdmin, newAuthenticatorContext, seededWorkDays } from '../../e2e-mock/helpers';

const out = process.env.HIG_OUT ?? 'hig-shots';
mkdirSync(out, { recursive: true });

const SIZES = [
	{ key: '390', width: 390, height: 844, touch: true },
	{ key: '820', width: 820, height: 1180, touch: true },
	{ key: '1280', width: 1280, height: 800, touch: false }
];
const SCHEMES = ['light', 'dark'] as const;

const SETTINGS = [
	'account-time', 'api-tokens', 'appearance', 'calendar-feeds', 'connections', 'devices', 'identities', 'learning-fields', 'mcp-help',
	'modules', 'notifications', 'passkeys', 'places', 'privacy', 'profile', 'recovery', 'sessions', 'sharing', 'storage', 'trigger-links',
	'vacation-form', 'work-model'
];

type Route = [name: string, path: string];
const APP_ROUTES: Route[] = [
	['home', '/'], ['time', '/time'], ['time-day', `/time/${seededWorkDays()[0]}`], ['time-cancelled', '/time/cancelled'],
	['time-school-check', '/time/school-check'], ['week', '/week'], ['plan', '/plan'], ['calendar', '/calendar'], ['vacation', '/vacation'],
	['vacation-planner', '/vacation/planner'], ['absences', '/absences'], ['shared', '/shared'], ['reports', '/reports'], ['stats', '/stats'],
	['suggestions', '/suggestions'], ['notifications', '/notifications'], ['export', '/export'], ['import', '/import'], ['onboarding', '/onboarding'],
	['groups', '/groups'], ['groups-catalogs', '/groups/catalogs'], ['groups-poll-new', '/groups/polls/new'], ['groups-order-new', '/groups/orders/new'],
	['settings', '/settings'], ...SETTINGS.map((s): Route => [`settings-${s}`, `/settings/${s}`]),
	['admin-accounts', '/admin/accounts'], ['admin-invitations', '/admin/invitations'], ['admin-mail', '/admin/mail'],
	['admin-apns', '/admin/apns'], ['admin-modules', '/admin/modules'], ['setup-recovery', '/setup/recovery'], ['recover-passkey', '/recover/passkey'],
	['not-found', '/does-not-exist']
];

const findings: Record<string, unknown>[] = [];
const save = () => writeFileSync(`${out}/measurements.json`, JSON.stringify(findings, null, 1));

async function measure(page: Page, touch: boolean, withAxe: boolean) {
	const data = await page.evaluate((min) => {
		const visible = (el: Element) => {
			const r = el.getBoundingClientRect();
			const s = getComputedStyle(el);
			return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0' && !el.closest('.sr-only,[inert],[aria-hidden="true"]');
		};
		const label = (el: Element) => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('name') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
		const smallText: string[] = [];
		const tinyText: string[] = [];
		const truncated: string[] = [];
		for (const el of document.querySelectorAll('body *')) {
			const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
			if (!own || !visible(el)) continue;
			const s = getComputedStyle(el);
			const size = parseFloat(s.fontSize);
			if (size < 11) tinyText.push(`${size}px ${label(el)}`);
			else if (size < 12) smallText.push(`${size}px ${label(el)}`);
			if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) truncated.push(label(el));
		}
		const smallTargets: string[] = [];
		for (const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch]')) {
			if (!visible(el)) continue;
			if (el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.parentElement && el.parentElement.textContent!.trim() !== el.textContent!.trim()) continue;
			// a checkbox or radio inside a label is hit through the label
			const hit = (el.matches('input[type=checkbox],input[type=radio]') && el.closest('label')) || el;
			const r = hit.getBoundingClientRect();
			if (r.width < min || r.height < min) smallTargets.push(`${Math.round(r.width)}x${Math.round(r.height)} ${el.tagName.toLowerCase()} ${label(el)}`);
		}
		const root = document.documentElement;
		return {
			title: document.title,
			h1: [...document.querySelectorAll('h1')].filter(visible).map(label),
			overflowX: root.scrollWidth - root.clientWidth,
			tinyText: [...new Set(tinyText)].slice(0, 12),
			smallText: [...new Set(smallText)].slice(0, 6),
			truncated: [...new Set(truncated)].slice(0, 8),
			smallTargets: [...new Set(smallTargets)].slice(0, 15),
			controls: [...document.querySelectorAll('main a[href],main button,main input:not([type=hidden]),main select,main textarea')].filter(visible).length
		};
	}, touch ? 28 : 20);
	if (!withAxe) return data;
	const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
	return { ...data, axe: axe.violations.map((v) => ({ id: v.id, n: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} :: ${n.any[0]?.message ?? ''}`.slice(0, 220)) })) };
}

async function capture(page: Page, state: string, size: (typeof SIZES)[number], scheme: string, name: string, path: string, wait = 350, withAxe = state === 'full') {
	const id = `${state}/${size.key}-${scheme}/${name}`;
	try {
		await page.goto(path, { waitUntil: state === 'loading' ? 'domcontentloaded' : 'networkidle', timeout: 20_000 });
		await page.waitForTimeout(state === 'loading' ? 1500 : wait);
		await page.screenshot({ path: `${out}/${id}.png`, fullPage: true, animations: 'disabled' });
		findings.push({ id, path, url: new URL(page.url()).pathname, ...(await measure(page, size.touch, withAxe)) });
	} catch (error) {
		findings.push({ id, path, failed: String(error).slice(0, 300) });
	}
	save();
}

async function call(page: Page, path: string, data: unknown) {
	const session = await (await page.request.get('/api/v1/auth/session')).json();
	const res = await page.request.post(path, { data: data as object, headers: { 'X-CSRF-Token': session.csrfToken } });
	return res.ok() ? res.json().catch(() => null) : { error: res.status() };
}

const open = async (context: BrowserContext, size: (typeof SIZES)[number]) => {
	const page = await context.newPage();
	await page.setViewportSize(size);
	return page;
};

test('capture', async ({ browser }) => {
	// seed group objects and tokens once
	const seed = await loginAsAdmin(browser);
	const inOneWeek = new Date(Date.now() + 7 * 86_400_000).toISOString();
	const poll = await call(seed.page, '/api/v1/groups/polls', { title: 'Teamessen im Januar mit der ganzen Abteilung', kind: 'text', mode: 'multiple', options: [{ label: 'Pizzeria am Markt' }, { label: 'Sushi' }, { label: 'Kantine' }], deadline: inOneWeek });
	const order = await call(seed.page, '/api/v1/groups/orders', { title: 'Freitagsbestellung', items: [{ name: 'Margherita', priceCents: 850 }, { name: 'Salat', priceCents: 690 }], deadline: inOneWeek });
	const invitation = await call(seed.page, '/api/v1/admin/invitations', { expiresInHours: 24 });
	writeFileSync(`${out}/seed.json`, JSON.stringify({ poll, order, invitation }, null, 1));
	const extra: Route[] = [
		['groups-poll', `/groups/polls/${poll?.id}`], ['groups-order', `/groups/orders/${order?.id}`]
	];
	const publicRoutes: Route[] = [
		['login', '/login'], ['recover', '/recover'], ['invite', `/invite/${invitation?.token}`], ['invite-invalid', '/invite/nope'],
		['public-poll', poll?.path ?? `/g/${poll?.token}`], ['public-order', order?.path ?? `/g/${order?.token}`], ['public-invalid', '/g/nope'],
		['offline', '/offline'], ['login-consent', '/oauth/consent?request=00000000-0000-4000-8000-000000000000']
	];
	const appRoutes: Route[] = [...APP_ROUTES, ...extra, ['consent-invalid', '/oauth/consent?request=00000000-0000-4000-8000-000000000000']];
	const storage = await seed.context.storageState();
	await seed.context.close();

	for (const scheme of SCHEMES) {
		for (const size of SIZES) {
			const signedIn = await browser.newContext({ storageState: storage, colorScheme: scheme, hasTouch: size.touch, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
			const page = await open(signedIn, size);
			for (const [name, path] of appRoutes) await capture(page, 'full', size, scheme, name, path);
			await signedIn.close();
			const anonymous = await browser.newContext({ colorScheme: scheme, hasTouch: size.touch, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
			const visitor = await open(anonymous, size);
			for (const [name, path] of publicRoutes) await capture(visitor, 'full', size, scheme, name, path);
			await anonymous.close();
		}
	}

	// reflow at 320 px (stands in for large text)
	const narrow = { key: '320', width: 320, height: 640, touch: true };
	const narrowContext = await browser.newContext({ storageState: storage, locale: 'de-DE' });
	const narrowPage = await open(narrowContext, narrow);
	for (const [name, path] of appRoutes) await capture(narrowPage, 'reflow', narrow, 'light', name, path, 350, false);
	await narrowContext.close();

	// loading and error: every API call except the session hangs or fails
	for (const state of ['loading', 'error'] as const) {
		for (const scheme of SCHEMES) {
			for (const size of SIZES) {
				const context = await browser.newContext({ storageState: storage, colorScheme: scheme, hasTouch: size.touch, locale: 'de-DE', serviceWorkers: 'block' });
				await context.route(/\/api\/v1\/(?!auth\/session|system\/info)/, async (route) => {
					if (state === 'error') await route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":true,"reason":"internal_error"}' });
				});
				const page = await open(context, size);
				for (const [name, path] of appRoutes) await capture(page, state, size, scheme, name, path, 500);
				await context.unrouteAll({ behavior: 'ignoreErrors' });
				await context.close();
			}
		}
	}

	// empty: a brand new member account
	const admin = await loginAsAdmin(browser);
	const fresh = await call(admin.page, '/api/v1/admin/invitations', { expiresInHours: 24 });
	await admin.context.close();
	const member = await newAuthenticatorContext(browser);
	await member.page.goto(`/invite/${fresh.token}`);
	await member.page.getByLabel('Kontoname').fill('neu');
	await member.page.getByLabel('Anzeigename').fill('Neu Angelegt');
	await member.page.getByRole('button', { name: 'Passkey erstellen und Konto anlegen' }).click();
	await member.page.waitForURL(/\/setup\/recovery$/);
	const emptyStorage = await member.context.storageState();
	await member.context.close();
	for (const scheme of SCHEMES) {
		for (const size of SIZES) {
			const context = await browser.newContext({ storageState: emptyStorage, colorScheme: scheme, hasTouch: size.touch, locale: 'de-DE' });
			const page = await open(context, size);
			for (const [name, path] of APP_ROUTES.filter(([name]) => !name.startsWith('admin-'))) await capture(page, 'empty', size, scheme, name, path);
			await context.close();
		}
	}
});
