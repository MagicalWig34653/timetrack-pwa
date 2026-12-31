import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/errors.js';
import { WebAuthnError } from '../webauthn.js';
import { de } from './de.js';
import { OIDC_ERROR_CODES } from '../api/types.js';
import { MCP_SCOPES } from '../mcp/scopes.js';
import { errorMessage, oidcErrorMessage, scopeText, t } from './index.js';

function sourceFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return sourceFiles(path);
		return /\.(svelte|ts)$/.test(name) && !name.endsWith('.test.ts') ? [path] : [];
	});
}

// Keys built at runtime (template literals); `*` stands for the variable part.
const COMPOSED_KEYS = [
	'absence.document.*', 'absence.kind.*', 'absence.recorded_hint_*', 'absence.status.*', 'absences.attachment.*', 'absences.sort.*',
	'account_time.kind.*', 'accounts.role.*', 'accounts.state.*', 'apns.probe.*', 'apnsdev.env.*', 'apnsdev.platform.*',
	'appearance.glow_desc_*', 'automation.*', 'automation_hint.*', 'cal.mark.*', 'calendar.state.*', 'company.treatment.*', 'conflict.*',
	'day.mark_source_*', 'day.off_booking_*', 'error.*', 'export.error_*', 'export.format_*', 'feeds.part.*', 'feeds.part_text.*',
	'hint.*', 'import.conflict_type.*', 'import.error.*', 'import.issue.*', 'import.step.*', 'invitations.status.*', 'kind.*',
	'legal.profile.*', 'legal.warning.*', 'mail.step.*', 'mark.*', 'module.*.desc', 'module.*.name', 'notif_settings.*_desc',
	'notifications.kind.*', 'oidc.error.*', 'onboarding.part.*', 'onboarding.step.*', 'place_kind.*', 'plan.hint.*',
	'plan.kind.*', 'plan.mode.*', 'planner.conflict.*', 'planner.kind.*', 'profile.setup_state_*', 'recover.method.*',
	'recover.method_hint.*', 'recover.proof_intro.*', 'recover.proof_label.*', 'school.check.*', 'scope.*.desc',
	'scope.*.label', 'share.scope.*', 'share.scope_text.*', 'source.*', 'stats.gran.*', 'stats.range.*', 'storage.backend.*', 'storage.issue.*',
	'trigger.action.*', 'trigger.action_text.*', 'vform.pdf_error.*', 'vform.replace.*', 'vform.source_group.*',
	'vform.type.*', 'webauthn.*', 'weekday.*', 'weekplan.blocked.*', 'weekplan.offday_hint.*', 'weekplan.problem.*',
	'weekview.mark.*', 'weekview.vacation.hint.*', 'weekview.vacation.status.*', 'wg.help.*', 'wg.issue.*',
	'worktime.action.*', 'worktime.date_system_*', 'worktime.issue.*', 'worktime.warning.*'
];

describe('localization resource', () => {
	it('has no unused keys', () => {
		const code = sourceFiles('src')
			.filter((file) => !/[\\/]i18n[\\/]de[^\\/]*\.ts$/.test(file))
			.map((file) => readFileSync(file, 'utf8'))
			.join('\n');
		const literals = new Set([...code.matchAll(/(['"`])([a-z0-9_.-]+)\1/g)].map((m) => m[2]));
		const isComposed = (key: string) =>
			COMPOSED_KEYS.some((pattern) => {
				const [head, tail] = pattern.split('*');
				return key.length > head.length + tail.length && key.startsWith(head) && key.endsWith(tail);
			});
		expect(Object.keys(de).filter((key) => !literals.has(key) && !isComposed(key))).toEqual([]);
	});

	it('uses English dot-separated keys and non-empty German values', () => {
		for (const [key, value] of Object.entries(de)) {
			expect(key, key).toMatch(/^[a-z0-9_.-]+$/);
			expect(value.trim(), key).not.toBe('');
		}
	});

	it('defines every key referenced literally via t()', () => {
		const missing: string[] = [];
		for (const file of sourceFiles('src')) {
			const text = readFileSync(file, 'utf8');
			for (const match of text.matchAll(/\bt\(\s*['"]([a-z0-9_.-]+)['"]/g)) {
				if (!(match[1] in de)) missing.push(`${file}: ${match[1]}`);
			}
		}
		expect(missing).toEqual([]);
	});

	it('maps every error code emitted by the mock API to a German message', () => {
		const mockSource = readFileSync('mock/api.ts', 'utf8') + readFileSync('mock/time.ts', 'utf8') + readFileSync('mock/planning.ts', 'utf8') + readFileSync('mock/transfer.ts', 'utf8') + readFileSync('mock/reports.ts', 'utf8') + readFileSync('mock/mcp.ts', 'utf8') + readFileSync('mock/notifications.ts', 'utf8') + readFileSync('mock/week.ts', 'utf8') + readFileSync('mock/vacation-form.ts', 'utf8');
		const codes = [...mockSource.matchAll(/(?:error|fail)\(\d+, '([a-z_]+)'/g)].map((m) => m[1]);
		expect(codes.length).toBeGreaterThan(5);
		for (const code of codes) expect(`error.${code}` in de, code).toBe(true);
	});

	it('does not leak technical codes in user messages', () => {
		expect(errorMessage(new ApiError(409, 'last_passkey', 'raw'))).toContain('Passkey');
		expect(errorMessage(new ApiError(429, 'something_new'))).toBe(de['error.status_429']);
		expect(errorMessage(new ApiError(418, 'teapot'))).toBe(de['error.unknown']);
		expect(errorMessage(new ApiError(0, 'network_error'))).toBe(de['error.network_error']);
		expect(errorMessage(new WebAuthnError('cancelled'))).toBe(de['webauthn.cancelled']);
		expect(errorMessage(new Error('boom'))).toBe(de['error.unknown']);
	});

	it('fills placeholders', () => {
		expect(t('home.title', { name: 'Mia' })).toBe('Hallo, Mia');
	});

	it('has a German message for every OIDC callback error code and falls back to oidc_failed', () => {
		for (const code of OIDC_ERROR_CODES) {
			expect(`oidc.error.${code}` in de, code).toBe(true);
			expect(oidcErrorMessage(code), code).not.toContain('oidc_');
		}
		expect(oidcErrorMessage('oidc_not_linked')).toContain('per Einladung');
		expect(oidcErrorMessage('oidc_not_linked')).toContain('Einstellungen');
		expect(oidcErrorMessage('something_new')).toBe(de['oidc.error.oidc_failed']);
	});

	it('maps last_login_method and reauth_required to German', () => {
		expect(errorMessage(new ApiError(409, 'last_login_method'))).toBe(de['error.last_login_method']);
		expect(errorMessage(new ApiError(403, 'reauth_required'))).toContain('erneut an');
	});

	it('has a plain-language German label and description for every MCP scope', () => {
		for (const scope of MCP_SCOPES) {
			const { label, description } = scopeText(scope);
			expect(label.trim(), scope).not.toBe('');
			expect(description.length, scope).toBeGreaterThan(15);
			expect(label + description, scope).not.toContain(':');
		}
		expect(scopeText('time:read').description).toBe('Zeitbuchungen, Tagesübersichten und Zeitkonto lesen');
		expect(scopeText('time:write').description).toBe('Zeiten erfassen und korrigieren');
	});
});
