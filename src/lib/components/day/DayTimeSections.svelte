<script lang="ts">
	import LoadError from '#lib/components/app/LoadError.svelte';
	import Skeleton from '#lib/components/app/Skeleton.svelte';
	import type { MenuEntry } from '#lib/a11y/context-menu.svelte.js';
	import { api } from '#lib/api/client.js';
	import type { DayEvaluation, DayMarkKind, Place, Segment } from '#lib/api/types.js';
	import Field from '#lib/components/app/Field.svelte';
	import DaySummary from '#lib/components/time/DaySummary.svelte';
	import DayTimeline from '#lib/components/time/DayTimeline.svelte';
	import SchoolDayBooking from '#lib/components/time/SchoolDayBooking.svelte';
	import SegmentForm from '#lib/components/time/SegmentForm.svelte';
	import SegmentList from '#lib/components/time/SegmentList.svelte';
	import Unavailable from '#lib/components/time/Unavailable.svelte';
	import { Alert } from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Select } from '#lib/components/ui/select/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { errorMessage, t } from '#lib/i18n/index.js';
	import { continuableSegment, continueErrorMessage, continueSegment, gapSeconds } from '#lib/time/continue.js';
	import { dayBounds, todayLocal } from '#lib/time/dates.js';
	import { formatDuration, parseDuration } from '#lib/time/format.js';
	import { markLabel } from '#lib/time/labels.js';
	import { dayMarkOptions, needsSchoolTimes, schoolEvaluationText, schoolPlace } from '#lib/time/school.js';
	import { toLoadState, type LoadState } from '#lib/time/load.js';
	import { zoneStore } from '#lib/time/zone.svelte.js';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { onMount, untrack } from 'svelte';

	/** The time-tracking half of the shared day detail (DayDetail): evaluation, segments with correct/void/add, day settings. */
	let { date, reload = 0, onchanged }: { date: string; reload?: number; onchanged?: () => void } = $props();
	const timeZone = $derived(zoneStore.value);

	let load = $state<LoadState>({ status: 'loading' });
	let now = $state(Date.now());
	let day = $state<DayEvaluation | null>(null);
	let segments = $state<Segment[]>([]);
	let places = $state<Place[]>([]);

	let adding = $state(false);
	let editingId = $state<string | null>(null);
	let voidingId = $state<string | null>(null);
	let voidReason = $state('');
	let voidError = $state('');
	let voidPending = $state(false);
	let notice = $state('');
	let reviewPending = $state<string | null>(null);
	let reviewError = $state('');

	// day preferences
	let mark = $state<DayMarkKind>('none');
	let creditText = $state('');
	let skipFixedBreaks = $state(false);
	let schoolLessonCount = $state('');
	let note = $state('');
	let noteTouched = $state(false);
	let prefsError = $state('');
	let creditError = $state('');
	let prefsPending = $state(false);

	const revisionCount = $derived(segments.reduce((sum, s) => sum + (s.revisions ?? 0), 0));
	const activeSegments = $derived(segments.filter((s) => !s.voided));
	// "Schultag buchen" is the one way to record school (docs/ux/schulzeit.md); the old mark stays only where it is stored
	const markOptions = $derived(dayMarkOptions(day?.mark ?? 'none'));
	const schoolText = $derived(day ? schoolEvaluationText(day, segments) : null);
	const creditWithoutTimes = $derived(needsSchoolTimes(day?.mark, segments));
	const offerSchool = $derived(!creditWithoutTimes && !activeSegments.some((s) => s.kind === 'school') && schoolPlace(places) !== null);

	/** Only the latest load may take over the state: a late answer for a previous date must not land under the new one. */
	let loadSeq = 0;

	async function refresh() {
		const seq = ++loadSeq;
		const target = date;
		try {
			const zone = await zoneStore.ensure();
			const { start, end } = dayBounds(target, zone);
			const [evaluation, list, placeList] = await Promise.all([
				api.getDay(target),
				api.listSegments(start.toISOString(), end.toISOString(), true),
				api.listPlaces()
			]);
			if (seq !== loadSeq) return;
			day = evaluation;
			segments = list;
			places = placeList;
			mark = evaluation.mark ?? 'none';
			skipFixedBreaks = !!evaluation.skipFixedBreaks;
			schoolLessonCount = evaluation.schoolLessonCount == null ? '' : String(evaluation.schoolLessonCount);
			// Pre-fill from the stored values (contract v0.2.1) unless the user is typing right now.
			if (!noteTouched) note = evaluation.note ?? '';
			if (!creditText.trim()) creditText = evaluation.markCreditSeconds != null ? formatDuration(evaluation.markCreditSeconds) : '';
			load = { status: 'ready' };
		} catch (error) {
			if (seq === loadSeq) load = toLoadState(error);
		}
	}

	// Reload whenever the route parameter changes.
	$effect(() => {
		void date;
		// the forms of the previous date stay hidden until this date has loaded
		load = { status: 'loading' };
		adding = false;
		editingId = null;
		voidingId = null;
		notice = '';
		creditText = '';
		note = '';
		noteTouched = false;
		void refresh();
	});

	// A planning change (absence, plan) alters target and marks of the day: reload without resetting the forms.
	$effect(() => {
		if (reload > 0) void untrack(refresh);
	});

	onMount(() => {
		const tick = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(tick);
	});

	// "Fortführen" only for the latest finished segment of today while no timer runs (the server reopens only that one).
	const continuable = $derived(date === todayLocal(timeZone, new Date(now)) ? continuableSegment(segments) : null);
	let continueError = $state('');

	async function continueFromMenu(segment: Segment) {
		continueError = '';
		try {
			const outcome = await continueSegment(segment);
			await saved(
				outcome.mode === 'reopened'
					? t('timer.continued')
					: t('timer.continue_fallback', { duration: formatDuration(gapSeconds(segment, Date.now())) })
			);
		} catch (error) {
			continueError = continueErrorMessage(error);
			await refresh();
		}
	}

	/** Same actions as the buttons of a row, reachable by right-click, long press or the context-menu key. */
	function menuFor(segment: Segment): MenuEntry[] | null {
		if (segment.voided) return null;
		const entries: MenuEntry[] = [];
		if (continuable?.id === segment.id) {
			entries.push({ id: 'continue', label: t('day_detail.continue'), icon: RotateCcw, onselect: () => void continueFromMenu(segment) }, { separator: true });
		}
		return [
			...entries,
			{ id: 'correct', label: t('day_detail.correct'), icon: Pencil, onselect: () => { editingId = segment.id; voidingId = null; adding = false; } },
			{ id: 'void', label: t('day_detail.void'), icon: Trash2, danger: true, onselect: () => { voidingId = segment.id; voidReason = ''; editingId = null; adding = false; } },
			{ separator: true },
			{ id: 'add', label: t('day_detail.add'), icon: Plus, onselect: () => { adding = true; editingId = null; voidingId = null; } }
		];
	}

	async function saved(message: string) {
		adding = false;
		editingId = null;
		notice = message;
		await refresh();
		onchanged?.();
	}

	async function acknowledgeReview(segment: Segment) {
		if (reviewPending) return;
		reviewPending = segment.id;
		reviewError = '';
		try {
			await api.correctSegment(segment.id, { needsReview: false, reason: t('segments.review_reason') }, segment.version);
			await saved(t('segments.review_saved'));
		} catch (error) {
			reviewError = errorMessage(error);
			await refresh();
		} finally {
			reviewPending = null;
		}
	}

	async function cancelForm() {
		adding = false;
		editingId = null;
		await refresh();
	}

	async function confirmVoid(event: Event) {
		event.preventDefault();
		if (voidPending || !voidingId) return;
		if (!voidReason.trim()) {
			voidError = t('segment_form.reason_required');
			return;
		}
		voidPending = true;
		voidError = '';
		try {
			await api.voidSegment(voidingId, voidReason.trim());
			voidingId = null;
			voidReason = '';
			notice = t('day_detail.voided');
			await refresh();
			onchanged?.();
		} catch (e) {
			voidError = errorMessage(e);
		} finally {
			voidPending = false;
		}
	}

	async function savePreferences(event: Event) {
		event.preventDefault();
		if (prefsPending) return;
		prefsError = '';
		creditError = '';
		let creditSeconds: number | null = null;
		if (mark !== 'none' && creditText.trim()) {
			creditSeconds = parseDuration(creditText);
			if (creditSeconds === null || creditSeconds < 0) {
				creditError = t('day_prefs.credit_invalid');
				return;
			}
		}
		if (schoolLessonCount && (!Number.isInteger(Number(schoolLessonCount)) || Number(schoolLessonCount) < 0 || Number(schoolLessonCount) > 20)) {
			prefsError = t('day_prefs.school_lessons_invalid');
			return;
		}
		prefsPending = true;
		try {
			day = await api.setDayPreferences(date, {
				mark,
				schoolLessonCount: schoolLessonCount === '' ? null : Number(schoolLessonCount),
				creditSeconds: mark === 'none' ? null : creditSeconds,
				skipFixedBreaks,
				...(noteTouched ? { note: note.trim() || null } : {})
			});
			notice = t('day_prefs.saved');
			onchanged?.();
			noteTouched = false;
		} catch (e) {
			prefsError = errorMessage(e);
		} finally {
			prefsPending = false;
		}
	}
</script>

{#if load.status === 'loading'}
	<Skeleton />
{:else if load.status === 'unavailable'}
	<Unavailable />
{:else if load.status === 'error'}
	<LoadError message={load.message} />
{:else}
	<div class="flex flex-col gap-4">
		{#if notice}<Alert variant="success">{notice}</Alert>{/if}
		{#if continueError}<Alert variant="destructive">{continueError}</Alert>{/if}
		{#if reviewError}<Alert variant="destructive">{reviewError}</Alert>{/if}
		{#if creditWithoutTimes}
			<Alert variant="warning" data-testid="school-credit-hint">
				<p>{t('school.credit_without_times')}</p>
				<div class="mt-2"><SchoolDayBooking {date} {places} {timeZone} label={t('school.book_times')} size="sm" onsaved={saved} /></div>
			</Alert>
		{/if}

		<Card>
			<CardHeader>
				<CardTitle>{t('day_detail.evaluation')}</CardTitle>
				<CardDescription>{t('day_detail.evaluation_hint')}</CardDescription>
			</CardHeader>
			<CardContent class="flex flex-col gap-5">
				{#if schoolText}<p class="text-sm font-medium" data-testid="school-evaluation">{schoolText}</p>{/if}
				{#if day}<DaySummary evaluation={day} />{/if}
				<DayTimeline {date} {timeZone} {segments} evaluation={day} {now} />
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle>{t('day_detail.segments')}</CardTitle>
				<CardDescription>
					{t('day_detail.revisions', { count: revisionCount })}
				</CardDescription>
			</CardHeader>
			<CardContent class="flex flex-col gap-4">
				<SegmentList {segments} {places} {timeZone} {now} {menuFor}>
					{#snippet actions(segment: Segment)}
						{#if editingId === segment.id}
							<SegmentForm {segment} {date} {places} {timeZone} onsaved={() => saved(t('day_detail.corrected'))} oncancel={cancelForm} />
						{:else if voidingId === segment.id}
							<form class="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3" onsubmit={confirmVoid} novalidate aria-label={t('day_detail.void_title')}>
								<p class="text-sm font-medium">{t('day_detail.void_title')}</p>
								{#if voidError}<Alert variant="destructive">{voidError}</Alert>{/if}
								<Field id="void-reason" label={t('segment_form.reason')} hint={t('day_detail.void_hint')} bind:value={voidReason} maxlength={200} disabled={voidPending} required />
								<div class="flex gap-2">
									<Button type="submit" variant="destructive" size="sm" disabled={voidPending}>{t('day_detail.void_confirm')}</Button>
									<Button type="button" variant="outline" size="sm" onclick={() => { voidingId = null; voidError = ''; }}>{t('common.cancel')}</Button>
								</div>
							</form>
						{:else}
							<div class="flex gap-2">
								{#if segment.needsReview}<Button variant="outline" size="sm" onclick={() => acknowledgeReview(segment)} disabled={reviewPending !== null}>{t('segments.mark_reviewed')}</Button>{/if}
								<Button variant="outline" size="sm" onclick={() => { editingId = segment.id; voidingId = null; adding = false; }}>{t('day_detail.correct')}</Button>
								<Button variant="ghost" size="sm" onclick={() => { voidingId = segment.id; voidReason = ''; editingId = null; adding = false; }}>{t('day_detail.void')}</Button>
							</div>
						{/if}
					{/snippet}
				</SegmentList>

				{#if adding}
					<SegmentForm {date} {places} {timeZone} onsaved={() => saved(t('day_detail.created'))} oncancel={cancelForm} />
				{:else}
					<div class="flex flex-wrap items-start gap-2">
						{#if offerSchool}<SchoolDayBooking {date} {places} {timeZone} onsaved={saved} />{/if}
						<Button variant="outline" onclick={() => { adding = true; editingId = null; voidingId = null; }}>{t('day_detail.add')}</Button>
					</div>
				{/if}
				{#if activeSegments.length === 0 && !adding}
					<p class="text-xs text-muted-foreground">{t('day_detail.no_invention')}</p>
				{/if}
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle>{t('day_prefs.title')}</CardTitle>
				<CardDescription>{t('day_prefs.description')}</CardDescription>
			</CardHeader>
			<CardContent>
				<form class="flex flex-col gap-4" onsubmit={savePreferences} novalidate aria-label={t('day_prefs.title')}>
					{#if prefsError}<Alert variant="destructive">{prefsError}</Alert>{/if}
					<div class="grid gap-3 sm:grid-cols-2">
						<div class="flex flex-col gap-1.5">
							<Label for="day-mark">{t('day_prefs.mark')}</Label>
							<Select id="day-mark" bind:value={mark} disabled={prefsPending}>
								{#each markOptions as option (option)}<option value={option}>{markLabel(option)}</option>{/each}
							</Select>
						</div>
						{#if mark !== 'none'}
							<Field id="day-credit" label={t('day_prefs.credit')} hint={t('day_prefs.credit_hint')} placeholder="7:42" inputmode="numeric" bind:value={creditText} error={creditError} disabled={prefsPending} />
						{/if}
					</div>
					{#if day?.legalProfileId === 'jarbschg-minor-de'}
						<Field id="day-school-lessons" type="number" min="0" max="20" label={t('day_prefs.school_lessons')} hint={t('day_prefs.school_lessons_hint')} bind:value={schoolLessonCount} disabled={prefsPending} />
					{/if}
					<div class="flex items-center gap-2">
						<Switch id="day-skip-breaks" bind:checked={skipFixedBreaks} disabled={prefsPending} />
						<Label for="day-skip-breaks">{t('day_prefs.skip_breaks')}</Label>
					</div>
					<div class="flex flex-col gap-1.5">
						<Label for="day-note">{t('day_prefs.note')}</Label>
						<Textarea id="day-note" bind:value={note} maxlength={200} oninput={() => (noteTouched = true)} disabled={prefsPending} />
						<p class="text-xs text-muted-foreground">{t('day_prefs.note_hint')}</p>
					</div>
					<div><Button type="submit" disabled={prefsPending}>{t('common.save')}</Button></div>
				</form>
			</CardContent>
		</Card>
	</div>
{/if}
