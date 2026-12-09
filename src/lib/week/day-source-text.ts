import type { DaySource } from './plan-draft.js';

/** i18n keys naming where a day value of the week sum comes from (nothing to name for a plain plan day). */
export const daySourceKeys = {
	recorded: { label: 'wg.recorded', title: 'wg.recorded_title', sum: 'wg.day_sum_recorded' },
	mixed: { label: 'wg.recorded_plus_plan', title: 'wg.mixed_title', sum: 'wg.day_sum_mixed' },
	remaining: { label: 'wg.remaining_plan', title: 'wg.remaining_title', sum: 'wg.day_sum_remaining' }
} as const satisfies Record<Exclude<DaySource, 'plan'>, { label: string; title: string; sum: string }>;
