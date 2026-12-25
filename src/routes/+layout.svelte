<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import ContextMenuHost from '#lib/components/app/ContextMenuHost.svelte';
	import PwaBanners from '#lib/components/app/PwaBanners.svelte';
	import { theme } from '#lib/theme/theme.svelte.js';
	import { shouldRegisterServiceWorker, pwa } from '#lib/pwa/pwa.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		// the static placeholder of app.html has done its job
		document.getElementById('boot-skeleton')?.remove();
		theme.init();
		const stop = pwa.init();
		if (shouldRegisterServiceWorker({ prod: import.meta.env.PROD, flag: import.meta.env.VITE_SW }, window.location)) {
			void pwa.register((url) => void goto(url));
		}
		return stop;
	});
</script>

<PwaBanners />
{@render children()}
<ContextMenuHost />
