import { mount, unmount } from 'svelte';
import ConfirmPrompt from '#lib/components/app/ConfirmPrompt.svelte';

export interface ConfirmRequest {
	title: string;
	/** what exactly is affected and what stays */
	text: string;
	/** the verb of the action ("Löschen", "Widerrufen", …), never "OK" */
	confirmLabel: string;
}

/**
 * Asks before something is deleted, revoked, switched off or discarded. Resolves true only on the verb button.
 * Mounted into <body> on demand, so every component can ask without carrying a dialog of its own.
 */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
	return new Promise((resolve) => {
		const target = document.body.appendChild(document.createElement('div'));
		const app = mount(ConfirmPrompt, { target, props: { ...request, onanswer: answer } });
		const dismiss = () => answer(false);
		window.addEventListener('popstate', dismiss);
		let done = false;
		function answer(confirmed: boolean) {
			if (done) return;
			done = true;
			window.removeEventListener('popstate', dismiss);
			void unmount(app);
			target.remove();
			resolve(confirmed);
		}
	});
}
