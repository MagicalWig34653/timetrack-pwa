import { render, screen } from '@testing-library/svelte';
import { expect, it } from 'vitest';
import type { PlanWeekDay } from '#lib/api/types.js';
import { type DayDraft, emptyDraft, type WeekActuals } from '#lib/week/plan-draft.js';
import PlanRow from './PlanRow.svelte';

// The list view shows the same day values as the week sum: past = recorded (named as such), today = recorded + rest of the plan, future = plan.
const day = (date: string, weekday: number): PlanWeekDay => ({ date, weekday, targetSeconds: 27_720, plannedSeconds: null, blockedBy: null, plan: null });
const planned = (date: string): DayDraft => ({ ...emptyDraft(date), mode: 'office', blocks: [{ start: '08:00', end: '16:00', kind: 'office', placeId: null, note: '' }] });
const recorded: WeekActuals = { today: '2036-05-14', nowMinutes: 600, secondsByDate: { '2036-05-12': 32_400, '2036-05-14': 7_200 } };
const noop = () => undefined;

it('shows the recorded time of a past day without a plan and says so', () => {
	render(PlanRow, { day: day('2036-05-12', 1), draft: emptyDraft('2036-05-12'), recorded, onmode: noop, onchange: noop });
	expect(screen.getByTestId('plan-hours-2036-05-12')).toHaveTextContent('9:00');
	expect(screen.getByTestId('plan-hours-2036-05-12').parentElement).toHaveTextContent('erfasst'); // column label names the origin
	expect(screen.getByTestId('plan-hours-2036-05-12')).toHaveAttribute('data-source', 'recorded');
});

it('today is recorded plus the plan still ahead, a future day its plan', () => {
	render(PlanRow, { day: day('2036-05-14', 3), draft: planned('2036-05-14'), recorded, onmode: noop, onchange: noop });
	expect(screen.getByTestId('plan-hours-2036-05-14')).toHaveTextContent('8:00'); // 2:00 recorded + 10:00-16:00 ahead
	expect(screen.getByTestId('plan-hours-2036-05-14')).toHaveAttribute('data-source', 'mixed');
});

it('a future day and a list without recorded data show the plan as before', () => {
	render(PlanRow, { day: day('2036-05-15', 4), draft: planned('2036-05-15'), recorded, onmode: noop, onchange: noop });
	expect(screen.getByTestId('plan-hours-2036-05-15')).toHaveTextContent('8:00');
	expect(screen.getByTestId('plan-hours-2036-05-15')).toHaveAttribute('data-source', 'plan');
	expect(screen.getByTestId('plan-hours-2036-05-15').parentElement).not.toHaveTextContent('erfasst');
});

it('a past day with a plan but nothing recorded says recorded 0:00, today before any record says what is still ahead', () => {
	const none: WeekActuals = { today: '2036-05-14', nowMinutes: 600, secondsByDate: { '2036-05-12': 0, '2036-05-14': 0 } };
	render(PlanRow, { day: day('2036-05-12', 1), draft: planned('2036-05-12'), recorded: none, onmode: noop, onchange: noop });
	const past = screen.getByTestId('plan-hours-2036-05-12');
	expect(past).toHaveTextContent('0:00');
	expect(past.parentElement).toHaveTextContent('erfasst');
	expect(past).toHaveAttribute('data-source', 'recorded');
	expect(past.getAttribute('aria-label')).toMatch(/^erfasst 0:00/i);
	render(PlanRow, { day: day('2036-05-14', 3), draft: planned('2036-05-14'), recorded: none, onmode: noop, onchange: noop });
	const today = screen.getByTestId('plan-hours-2036-05-14');
	expect(today).toHaveTextContent('6:00'); // 10:00-16:00 still ahead
	expect(today.parentElement).toHaveTextContent('noch Plan');
	expect(today).toHaveAttribute('data-source', 'remaining');
	expect(today.getAttribute('aria-label')).toMatch(/^noch Plan 6:00/i);
});
