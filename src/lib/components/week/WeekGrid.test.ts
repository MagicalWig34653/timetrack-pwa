import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';
import type { PlanWeekDay } from '#lib/api/types.js';
import { emptyDraft } from '#lib/week/plan-draft.js';
import WeekGrid from './WeekGrid.svelte';

afterEach(() => vi.unstubAllGlobals());

it('keeps the add action enabled and dispatches it on every off-day column', async () => {
	vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
	const days: PlanWeekDay[] = (['vacation', 'sick', 'excused', 'holiday'] as const).map((blockedBy, i) => ({
		date: `2036-05-${12 + i}`, weekday: i + 1, targetSeconds: 0, plannedSeconds: null, blockedBy, plan: null
	}));
	const onadd = vi.fn();
	render(WeekGrid, {
		days, drafts: days.map((day) => emptyDraft(day.date)), multi: true, visible: [0, 1, 2, 3],
		tool: 'draw', brush: { kind: 'office', placeId: null, breakMinutes: 0 }, places: [], actuals: {}, showActuals: false,
		issues: new Map(), today: '2036-05-12', nowMinute: null,
		suggestion: { start: '08:00', end: '16:00', breakMinutes: 0, source: 'fallback' },
		holidayNames: {}, holidayTreatments: {}, onadd,
		onpaint: vi.fn(), onquick: vi.fn(), onmove: vi.fn(), onresize: vi.fn(), onerase: vi.fn(),
		onedit: vi.fn(), oneditday: vi.fn(), onsplit: vi.fn(), menu: () => [], onswipe: vi.fn()
	});
	for (const day of days) {
		const add = screen.getByTestId(`add-${day.date}`);
		expect(add).toBeEnabled();
		await fireEvent.click(add);
		expect(onadd).toHaveBeenLastCalledWith(day.date);
	}
	expect(onadd).toHaveBeenCalledTimes(4);
});

it('names the recorded time of a past day in its head and shows no shortfall badge for it', () => {
	vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
	const days: PlanWeekDay[] = [0, 1, 2].map((i) => ({ date: `2036-05-${12 + i}`, weekday: i + 1, targetSeconds: 27_720, plannedSeconds: null, blockedBy: null, plan: null }));
	render(WeekGrid, {
		days, drafts: days.map((day) => emptyDraft(day.date)), multi: true, visible: [0, 1, 2],
		tool: 'draw', brush: { kind: 'office', placeId: null, breakMinutes: 0 }, places: [], actuals: {}, showActuals: false,
		issues: new Map(), today: '2036-05-14', nowMinute: 600,
		recorded: { today: '2036-05-14', nowMinutes: 600, secondsByDate: { '2036-05-12': 32_400, '2036-05-13': 32_400, '2036-05-14': 0 } },
		suggestion: { start: '08:00', end: '16:00', breakMinutes: 0, source: 'fallback' },
		holidayNames: {}, holidayTreatments: {}, onadd: vi.fn(),
		onpaint: vi.fn(), onquick: vi.fn(), onmove: vi.fn(), onresize: vi.fn(), onerase: vi.fn(),
		onedit: vi.fn(), oneditday: vi.fn(), onsplit: vi.fn(), menu: () => [], onswipe: vi.fn()
	});
	const monday = screen.getByTestId('day-plan-2036-05-12');
	expect(monday).toHaveTextContent('9:00');
	expect(monday).toHaveTextContent('erfasst');
	expect(screen.getByTestId('day-diff-2036-05-12')).toHaveAttribute('data-sign', 'over');
	// today without anything recorded and without a plan stays a plain empty day
	expect(screen.getByTestId('day-plan-2036-05-14')).not.toHaveTextContent('erfasst');
});

it('names the origin of a past day with a plan but nothing recorded, and of today with nothing recorded after the plan started', () => {
	vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
	const days: PlanWeekDay[] = [0, 2].map((i) => ({ date: `2036-05-${12 + i}`, weekday: i + 1, targetSeconds: 27_720, plannedSeconds: null, blockedBy: null, plan: null }));
	const planned = (date: string) => ({ ...emptyDraft(date), mode: 'office' as const, blocks: [{ start: '08:00', end: '16:00', kind: 'office' as const, placeId: null, note: '' }] });
	render(WeekGrid, {
		days, drafts: days.map((day) => planned(day.date)), multi: true, visible: [0, 1],
		tool: 'draw', brush: { kind: 'office', placeId: null, breakMinutes: 0 }, places: [], actuals: {}, showActuals: false,
		issues: new Map(), today: '2036-05-14', nowMinute: 600,
		recorded: { today: '2036-05-14', nowMinutes: 600, secondsByDate: { '2036-05-12': 0, '2036-05-14': 0 } },
		suggestion: { start: '08:00', end: '16:00', breakMinutes: 0, source: 'fallback' },
		holidayNames: {}, holidayTreatments: {}, onadd: vi.fn(),
		onpaint: vi.fn(), onquick: vi.fn(), onmove: vi.fn(), onresize: vi.fn(), onerase: vi.fn(),
		onedit: vi.fn(), oneditday: vi.fn(), onsplit: vi.fn(), menu: () => [], onswipe: vi.fn()
	});
	const past = screen.getByTestId('day-plan-2036-05-12');
	expect(past).toHaveTextContent(/erfasst\s*0:00/);
	expect(past).toHaveAttribute('data-source', 'recorded');
	const today = screen.getByTestId('day-plan-2036-05-14');
	expect(today).toHaveTextContent(/noch Plan\s*6:00/);
	expect(today).toHaveAttribute('data-source', 'remaining');
	expect(past.closest('.wg-sum')?.getAttribute('aria-label')).toMatch(/^Erfasst 0:00/);
	expect(today.closest('.wg-sum')?.getAttribute('aria-label')).toMatch(/^Noch Plan 6:00/);
});
