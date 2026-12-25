<script lang="ts">
	import { confirmAction } from '#lib/confirm.svelte.js';
	import { api } from '#lib/api/client.js';
	import type { Absence, Place, TimeWeekDay } from '#lib/api/types.js';
	import { Alert } from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import HolidayBadge from '#lib/components/week/HolidayBadge.svelte';
	import { errorMessage, t } from '#lib/i18n/index.js';
	import { holidayKey, type DayInfo } from '#lib/planning/calendar.js';
	import { absenceKindLabel, absenceStatusHint, planModeLabel } from '#lib/planning/labels.js';
	import { formatDateLong, formatDateNumeric } from '#lib/time/dates.js';
	import { timeDisplay } from '#lib/time/display.svelte.js';
	import { listsBlocks } from '#lib/week/plan-blocks.js';
	import { formatHalfDays } from '#lib/vacation/halfdays.js';
	import { untrack } from 'svelte';
	import AbsenceForm from './AbsenceForm.svelte';
	import CustomDayForm from './CustomDayForm.svelte';
	import PlanDayForm from './PlanDayForm.svelte';
	import BlockKindIcon from '#lib/components/week/BlockKindIcon.svelte';
	import { BLOCK_KIND_CLASSES, blockKindLabel } from '#lib/planning/labels.js';

	let { info, places, onchanged, onclose, heading = true, weekDay = null }: { info: DayInfo; places: Place[]; onchanged: () => void; onclose?: () => void; /** false where the page already shows the date (deep link /time/<date>) */ heading?: boolean; /** the day from the week overview, when the host has it: plan hints and the plan-vs-actual difference */ weekDay?: TimeWeekDay | null } = $props();
	const planHints = $derived(weekDay?.planHints ?? info.plan?.planHints ?? []);
	const planDifference = $derived(weekDay?.planActualDifferenceSeconds ?? null);

	type Mode = { type: 'none' } | { type: 'absence'; absence: Absence | null } | { type: 'plan' } | { type: 'custom' };
	let mode = $state<Mode>({ type: 'none' });
	let notice = $state('');
	let error = $state('');

	// A different day starts with a clean panel.
	let shownDate = untrack(() => info.date);
	$effect(() => {
		// Reloaded data for the same day keeps notice and form state.
		if (info.date === shownDate) return;
		shownDate = info.date;
		mode = { type: 'none' };
		notice = '';
		error = '';
	});

	function done(message: string) {
		mode = { type: 'none' };
		notice = message;
		error = '';
		onchanged();
	}

	async function removeCustom(id: string) {
		if (!(await confirmAction({ title: t('ask.custom_day.title'), text: t('ask.custom_day.text', { name: [...info.schoolHolidays, ...info.holidays].find((d) => d.id === id)?.name ?? '' }), confirmLabel: t('ask.custom_day.action') }))) return;
		error = '';
		try {
			await api.deleteCustomDay(id);
			done(t('calendar.custom_deleted'));
		} catch (e) {
			error = errorMessage(e);
		}
	}

	async function removeAbsence(absence: Absence) {
		if (!(await confirmAction({ title: t('ask.absence.title'), text: t('ask.absence.text', { kind: absenceKindLabel(absence.kind), from: formatDateNumeric(absence.startDate), to: formatDateNumeric(absence.endDate) }), confirmLabel: t('ask.absence.action') }))) return;
		error = '';
		try {
			await api.deleteAbsence(absence.id);
			done(t('absence.deleted'));
		} catch (e) {
			error = errorMessage(e);
		}
	}

</script>

<Card data-testid="day-panel">
	<CardHeader class="flex-row items-start justify-between gap-2">
		<CardTitle><h2 class="text-lg">{heading ? formatDateLong(info.date) : t('day.planning')}</h2></CardTitle>
		{#if onclose}<Button variant="ghost" size="sm" onclick={onclose}>{t('common.close')}</Button>{/if}
	</CardHeader>
	<CardContent class="flex flex-col gap-4">
		{#if notice}<Alert variant="success">{notice}</Alert>{/if}
		{#if error}<Alert variant="destructive">{error}</Alert>{/if}

		<dl class="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
			{#each info.holidays as holiday (holidayKey(holiday))}
				<dt class="text-muted-foreground">{t('calendar.holiday')}</dt>
				<dd data-testid="panel-holiday" data-treatment={holiday.companyTreatment ?? undefined}>{#if holiday.companyTreatment}<HolidayBadge name={holiday.name} treatment={holiday.companyTreatment} testid="panel-holiday-badge" />{:else}{holiday.name}{/if}</dd>
			{/each}
			{#each info.schoolHolidays as holiday (holidayKey(holiday))}
				<dt class="text-muted-foreground">{t('calendar.school_holiday')}</dt>
				<dd class="flex flex-wrap items-center gap-2">
					<span>{holiday.name} ({formatDateNumeric(holiday.startDate)}–{formatDateNumeric(holiday.endDate)})</span>
					{#if holiday.id}<Button variant="outline" size="sm" onclick={() => removeCustom(holiday.id!)}>{t('calendar.custom_delete')}</Button>{/if}
				</dd>
			{/each}
			{#each info.absences as absence (absence.id)}
				<dt class="text-muted-foreground">{absenceKindLabel(absence.kind)}</dt>
				<dd class="flex flex-wrap items-center gap-2" data-testid="panel-absence">
					<span>
						{formatDateNumeric(absence.startDate)}–{formatDateNumeric(absence.endDate)}{#if absenceStatusHint(absence)}{' '}· {absenceStatusHint(absence)}{/if}
						{#if absence.kind === 'vacation'} · {t('absence.counted', { days: formatHalfDays(absence.countedHalfDays) })}{/if}
					</span>
					{#if absence.kind === 'vacation'}<Button variant="link" size="sm" href="/absences?year={absence.startDate.slice(0, 4)}" data-testid="panel-absence-link">{t('weekview.vacation.open_page')}</Button>{/if}
					<Button variant="outline" size="sm" onclick={() => (mode = { type: 'absence', absence })}>{t('absence.edit')}</Button>
					<Button variant="outline" size="sm" onclick={() => removeAbsence(absence)}>{t('absence.delete')}</Button>
				</dd>
			{/each}
			<dt class="text-muted-foreground">{t('calendar.plan')}</dt>
			<dd data-testid="panel-plan">
				{#if info.plan}{planModeLabel(info.plan.mode)}{#if info.plan.plannedStart && info.plan.plannedEnd}{' '}· <span class="tabular-nums" data-testid="panel-plan-times">{t('calendar.plan_times', { start: info.plan.plannedStart, end: info.plan.plannedEnd })}{#if info.plan.plannedBreakMinutes}, {t('calendar.plan_break', { minutes: info.plan.plannedBreakMinutes })}{/if}</span>{/if}{#if info.plan.note}{' '}· {info.plan.note}{/if}
					{#if listsBlocks(info.plan.blocks)}
						<span class="mt-1 flex flex-wrap gap-1" data-testid="panel-plan-blocks">
							{#each info.plan.blocks ?? [] as block, n (n)}
								<span class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs tabular-nums {BLOCK_KIND_CLASSES[block.kind]}" data-kind={block.kind}><BlockKindIcon kind={block.kind} class="size-3" />{blockKindLabel(block.kind)} {block.start}–{block.end}</span>
							{/each}
						</span>
					{/if}
				{:else}{t('calendar.no_plan')}{/if}
			</dd>
			{#if planDifference !== null}
				<dt class="text-muted-foreground">{t('weekview.plan_actual')}</dt>
				<dd class="tabular-nums" data-testid="panel-plan-diff">{planDifference === 0 ? t('weekview.plan_actual_equal') : t(planDifference > 0 ? 'weekview.plan_actual_over' : 'weekview.plan_actual_under', { time: timeDisplay.duration(Math.abs(planDifference)) })}</dd>
			{/if}
			{#if planHints.length > 0}
				<dt class="text-muted-foreground">{t('wg.plan_hints')}</dt>
				<dd data-testid="panel-plan-hints">
					<ul class="flex flex-col gap-0.5 text-[13px]">
						{#each planHints as hint (hint)}<li data-hint={hint}>{t(`plan.hint.${hint}` as 'plan.hint.planned_break_short', { day: formatDateNumeric(info.date).slice(0, 6) })}</li>{/each}
					</ul>
				</dd>
			{/if}
		</dl>

		{#if mode.type === 'none'}
			<div class="flex flex-wrap gap-2">
				<Button onclick={() => (mode = { type: 'absence', absence: null })}>{t('calendar.add_absence')}</Button>
				<Button variant="outline" onclick={() => (mode = { type: 'plan' })}>{info.plan ? t('calendar.edit_plan') : t('calendar.add_plan')}</Button>
				<Button variant="outline" onclick={() => (mode = { type: 'custom' })}>{t('calendar.add_custom')}</Button>
			</div>
		{:else if mode.type === 'absence'}
			{#key `${mode.absence?.id ?? 'new'}:${mode.absence?.version ?? 0}`}
				<AbsenceForm
					absence={mode.absence}
					date={info.date}
					onsaved={() => done(t('absence.saved'))}
					oncancel={() => (mode = { type: 'none' })}
					onstale={(fresh) => {
						// Reopen on the server's current version; the calendar data is refreshed in the background.
						mode = fresh ? { type: 'absence', absence: fresh } : { type: 'none' };
						onchanged();
					}}
				/>
			{/key}
		{:else if mode.type === 'plan'}
			<PlanDayForm date={info.date} plan={info.plan} {places} onsaved={() => done(t('plan.saved'))} oncancel={() => (mode = { type: 'none' })} />
		{:else}
			<CustomDayForm date={info.date} onsaved={() => done(t('custom_day.saved'))} oncancel={() => (mode = { type: 'none' })} />
		{/if}
	</CardContent>
</Card>
