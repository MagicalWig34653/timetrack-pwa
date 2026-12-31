<script lang="ts">
	import { t } from '#lib/i18n/index.js';

	/** Placeholder in the shape of the content while it loads; the sentence is only read aloud. */
	let { label = t('common.loading'), compact = false, testid }: { label?: string; compact?: boolean; testid?: string } = $props();
</script>

<div role="status" data-testid={testid ?? 'skeleton'} class="w-full">
	<span class="sr-only">{label}</span>
	<div class="flex animate-pulse flex-col gap-3 motion-reduce:animate-none" aria-hidden="true">
		{#if compact}
			<div class="h-4 w-2/3 rounded bg-muted"></div>
			<div class="h-4 w-1/2 rounded bg-muted"></div>
		{:else}
			{#each [1, 2, 3] as row (row)}
				<div class="flex flex-col gap-3 rounded-[10px] border bg-card p-[17px]">
					<div class="h-4 w-1/3 rounded bg-muted"></div>
					<div class="h-4 w-full rounded bg-muted"></div>
					<div class="h-4 w-3/5 rounded bg-muted"></div>
				</div>
			{/each}
		{/if}
	</div>
</div>
