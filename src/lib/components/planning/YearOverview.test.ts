import { render, waitFor } from '@testing-library/svelte';
import { expect, it, vi } from 'vitest';
import { api } from '#lib/api/client.js';
import type { Absence } from '#lib/api/types.js';
import YearOverview from './YearOverview.svelte';

// The vacation markings of the year view: decided days are filled, open ones ringed, other kinds never ringed.
it('marks booked and open vacation, and nothing else as open', async () => {
	const absence = (date: string, kind: Absence['kind'], status: Absence['status']) => ({ id: date, kind, status, startDate: date, endDate: date }) as Absence;
	vi.spyOn(api, 'listHolidays').mockResolvedValue([]);
	vi.spyOn(api, 'listDays').mockResolvedValue([]);
	vi.spyOn(api, 'listAbsences').mockResolvedValue([
		absence('2031-03-03', 'vacation', 'planned'),
		absence('2031-03-04', 'vacation', 'requested'),
		absence('2031-03-05', 'vacation', 'approved'),
		absence('2031-03-06', 'vacation', 'taken'),
		absence('2031-03-07', 'vacation', 'recorded'),
		absence('2031-03-10', 'other', 'planned')
	]);
	const { container } = render(YearOverview, { year: 2031, today: '2031-01-01', models: [], onpick: () => undefined });
	const classes = (date: string) => container.querySelector(`[data-date="${date}"]`)!.className;

	await waitFor(() => expect(classes('2031-03-03')).toContain('ring-sky-500'));
	expect(classes('2031-03-04')).toContain('ring-sky-500');
	for (const date of ['2031-03-05', '2031-03-06']) {
		expect(classes(date), date).toContain('bg-sky-500/50');
		expect(classes(date), date).not.toContain('ring-sky-500');
	}
	for (const date of ['2031-03-07', '2031-03-10']) {
		expect(classes(date), date).not.toContain('sky-500');
	}
});
