/** "Try again" for a failed page load: the app layout re-creates the page, which runs its loaders again. */
class PageRetry {
	attempt = $state(0);
	bump = () => {
		this.attempt += 1;
	};
}

export const pageRetry = new PageRetry();
