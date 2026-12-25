<script lang="ts">
	import ConfirmDialog from './ConfirmDialog.svelte';

	let { title, text, confirmLabel, onanswer }: { title: string; text: string; confirmLabel: string; onanswer: (confirmed: boolean) => void } = $props();
</script>

<!-- keys and clicks stay inside the question: panels and shortcuts underneath must not react to them -->
<div role="presentation" onkeydown={(e) => e.stopPropagation()} onpointerdown={(e) => e.stopPropagation()}>
	<ConfirmDialog open {title} {confirmLabel} tone="danger" onconfirm={() => onanswer(true)} oncancel={() => onanswer(false)}>
		<p>{text}</p>
	</ConfirmDialog>
</div>
