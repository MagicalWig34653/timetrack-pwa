<script lang="ts">
	import { Alert } from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { t } from '#lib/i18n/index.js';
	import { pageRetry } from '#lib/retry.svelte.js';

	/** A failed load: what happened and the way out. Without `onretry` the whole page loads again. */
	let { message, onretry = pageRetry.bump, testid }: { message: string; onretry?: () => void; testid?: string } = $props();
</script>

<Alert variant="destructive" class="flex flex-wrap items-center justify-between gap-3" data-testid={testid}>
	<span>{message}</span>
	<Button size="sm" variant="outline" onclick={() => onretry()}>{t('errorpage.retry')}</Button>
</Alert>
