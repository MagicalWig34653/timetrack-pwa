// HIG audit of 2026-12-25: blocker B1 and the high findings H1-H6.
import { render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockFetch } from '../../mock/fetch.ts';
import { setCsrfToken } from '#lib/api/client.js';
import { sessionStore } from '#lib/session.svelte.js';
import { moduleStore } from '#lib/modules/store.svelte.js';

const goto = vi.hoisted(() => vi.fn());
const pageState = vi.hoisted(() => ({ url: new URL('http://localhost/'), params: {} as Record<string, string> }));
vi.mock('$app/navigation', () => ({ goto }));
vi.mock('$app/state', () => ({ page: pageState }));
vi.mock('#lib/webauthn.js', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/webauthn.js')>()),
	isWebAuthnSupported: () => true,
	getPasskey: vi.fn(async () => ({ id: 'mock-login', rawId: 'x', type: 'public-key', response: {} }))
}));

import PasskeysPage from './(app)/settings/passkeys/+page.svelte';
import IdentitiesPage from './(app)/settings/identities/+page.svelte';
import ModulesPage from './(app)/settings/modules/+page.svelte';
import InvitationsPage from './(app)/admin/invitations/+page.svelte';

let mock: ReturnType<typeof createMockFetch>;
/** path fragments that currently answer 500 */
let broken: string[] = [];

beforeEach(async () => {
	mock = createMockFetch();
	broken = [];
	vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
		broken.some((path) => String(input).includes(path))
			? Promise.resolve(new Response(JSON.stringify({ error: 'internal' }), { status: 500, headers: { 'content-type': 'application/json' } }))
			: mock.fetch(input as string, init)
	);
	setCsrfToken(null);
	sessionStore.current = null;
	moduleStore.reset();
	const { api } = await import('#lib/api/client.js');
	const options = await api.loginOptions();
	sessionStore.set(await api.loginVerify(options.challengeId, { id: 'mock-login' }));
});
afterEach(() => {
	document.body.innerHTML = '';
	vi.unstubAllGlobals();
});

const retry = () => screen.findByRole('button', { name: 'Erneut versuchen' });

describe('H2/H3: a failed load offers a retry and makes no claim about the data', () => {
	const cases = [
		{ name: 'passkeys', page: PasskeysPage, path: '/passkeys', claim: /Keine Passkeys vorhanden/ },
		{ name: 'sign-in links', page: IdentitiesPage, path: '/identities', claim: /keine externe Anmeldung/ },
		{ name: 'modules', page: ModulesPage, path: '/modules', claim: /unterstützt Modulschalter noch nicht/ },
		{ name: 'invitations', page: InvitationsPage, path: '/invitations', claim: /Noch keine Einladungen/ }
	];
	for (const c of cases) {
		it(c.name, async () => {
			broken = [c.path];
			render(c.page);
			expect(await retry()).toBeInTheDocument();
			expect(screen.queryByText(c.claim)).not.toBeInTheDocument();
		});
	}
});

describe('B1: nothing is removed before the confirmation', () => {
	it('revoking an invitation asks first; cancel keeps it, the verb button revokes it', async () => {
		const { api } = await import('#lib/api/client.js');
		await api.createInvitation({ note: 'HIG' });
		const revoke = vi.spyOn(api, 'revokeInvitation');
		render(InvitationsPage);
		const button = () => screen.getAllByRole('button', { name: 'Widerrufen' })[0];
		await waitFor(() => expect(button()).toBeInTheDocument());

		await userEvent.click(button());
		let dialog = await screen.findByTestId('confirm-dialog');
		await userEvent.click(within(dialog).getByRole('button', { name: 'Abbrechen' }));
		await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument());
		expect(revoke).not.toHaveBeenCalled();

		await userEvent.click(button());
		dialog = await screen.findByTestId('confirm-dialog');
		await userEvent.click(within(dialog).getByTestId('confirm-submit'));
		await waitFor(() => expect(revoke).toHaveBeenCalledOnce());
		revoke.mockRestore();
	});
});

// Every destructive call site of the audit goes through the shared confirmation (or the browser dialog is replaced).
const sources = import.meta.glob('../**/*.svelte', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const source = (suffix: string) => Object.entries(sources).find(([path]) => path.endsWith(suffix))![1];

describe('B1: every destructive action asks', () => {
	it.each([
		['(app)/absences/+page.svelte', 'remove'],
		['planning/DayPanel.svelte', 'removeCustom'],
		['planning/DayPanel.svelte', 'removeAbsence'],
		['planning/PlanDayForm.svelte', 'remove'],
		['transfer/AbsenceAttachments.svelte', 'remove'],
		['transfer/ImportWizard.svelte', 'deleteTemplate'],
		['transfer/ImportWizard.svelte', 'discard'],
		['reports/SourcesPanel.svelte', 'remove'],
		['groups/PublicOrder.svelte', 'remove'],
		['groups/PublicPoll.svelte', 'withdraw'],
		['settings/sessions/+page.svelte', 'revoke'],
		['settings/notifications/+page.svelte', 'disable'],
		['settings/notifications/+page.svelte', 'removeDevice'],
		['settings/notifications/+page.svelte', 'removeAppleDevice'],
		['admin/invitations/+page.svelte', 'revoke'],
		['(app)/notifications/+page.svelte', 'remove'],
		['app/RecoveryManager.svelte', 'disableCodes'],
		['app/RecoveryManager.svelte', 'removePassword'],
		['app/RecoveryManager.svelte', 'disableEmail'],
		['settings/profile/+page.svelte', 'removeEmail'],
		['settings/account-time/+page.svelte', 'deleteAdjustment']
	])('%s: %s()', (file, fn) => {
		const code = source(file);
		const start = code.search(new RegExp(`(async function ${fn}\\(|const ${fn} = async )`));
		expect(start, `${fn} not found`).toBeGreaterThan(-1);
		expect(code.slice(start, start + 700)).toContain('confirmAction(');
	});
});

describe('H3/M12: no page is left with a bare loading line or a dead-end error', () => {
	it('loading states use the placeholder', () => {
		const bare = Object.entries(sources).filter(([, code]) => /<p[^>]*>\{t\('(common|stats|planner|vform)\.loading'\)\}<\/p>/.test(code));
		expect(bare.map(([path]) => path)).toEqual([]);
	});
	it('load errors use LoadError', () => {
		const dead = Object.entries(sources).filter(([, code]) => /<Alert variant="destructive"[^>]*>\{(load\.message|loadError)\}<\/Alert>/.test(code));
		expect(dead.map(([path]) => path)).toEqual([]);
	});
});

describe('H6: no developer wording in the interface', () => {
	it('has no repository paths, shell commands, variables or status codes in the texts', async () => {
		const { de } = await import('#lib/i18n/de.js');
		const forbidden = /docs\/|\.md\b|Repository|stack\.yaml|docker |PUBLIC_BASE_URL|Statuscode|noch nicht ausprobiert|noch nicht auf einem echten Gerät|mit den echten Diensten/;
		const hits = Object.entries(de).filter(([, text]) => forbidden.test(text as string));
		expect(hits.map(([key]) => key)).toEqual([]);
	});
});
