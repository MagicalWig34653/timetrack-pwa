import type { DayInfo } from './calendar';
import { ABSENCE_CLASSES, HOLIDAY_CLASS, PLAN_CLASSES, SCHOOL_HOLIDAY_CLASS } from './labels';

export type DotColor = 'holiday' | 'school_holiday' | 'vacation' | 'sick' | 'excused' | 'other' | 'office' | 'home' | 'customer' | 'school' | 'off' | 'worked';

export interface Dot {
	/** Same keys as the legend filter (holiday, school_holiday, vacation, sick, ..., plan, worked) */
	kind: string;
	color: DotColor;
	/** planned or requested vacation: drawn with a dashed outline */
	hollow: boolean;
}

/** Background and text colour of a phone cell mark, matching the chips of the wider views. */
export const MARK_CLASSES: Record<DotColor, string> = {
	holiday: HOLIDAY_CLASS,
	school_holiday: SCHOOL_HOLIDAY_CLASS,
	...ABSENCE_CLASSES,
	...PLAN_CLASSES,
	worked: 'text-muted-foreground'
};

/**
 * The marks of one calendar day in the order holiday, school holiday, absences, plan, worked time. Filters from the
 * legend (`hidden`) apply as in the chip view. Colour is never the only signal: the cell's accessible name lists everything.
 */
export function dotsOf(info: DayInfo, hidden: Set<string> = new Set()): Dot[] {
	const dots: Dot[] = [];
	if (!hidden.has('holiday')) for (let i = 0; i < info.holidays.length; i++) dots.push({ kind: 'holiday', color: 'holiday', hollow: info.holidays[i].companyTreatment === 'half' });
	if (!hidden.has('school_holiday') && info.schoolHolidays.length > 0) dots.push({ kind: 'school_holiday', color: 'school_holiday', hollow: false });
	for (const absence of info.absences) {
		if (hidden.has(absence.kind)) continue;
		dots.push({ kind: absence.kind, color: absence.kind, hollow: absence.status === 'planned' || absence.status === 'requested' });
	}
	if (info.plan && !hidden.has('plan')) dots.push({ kind: 'plan', color: info.plan.mode, hollow: false });
	if (info.evaluation && info.evaluation.evaluatedWorkSeconds > 0 && !hidden.has('worked')) dots.push({ kind: 'worked', color: 'worked', hollow: false });
	return dots;
}
