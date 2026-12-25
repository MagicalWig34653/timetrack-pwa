import { screen, waitFor, within } from '@testing-library/svelte';
import { expect } from 'vitest';
import userEvent from '@testing-library/user-event';

/** Unit tests: answers the open confirmation with its verb button and waits until it is gone. */
export async function confirmDialog(): Promise<void> {
	const dialog = await screen.findByTestId('confirm-dialog');
	await userEvent.click(within(dialog).getByTestId('confirm-submit'));
	await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument());
}
