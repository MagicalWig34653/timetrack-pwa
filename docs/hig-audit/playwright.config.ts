import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_MOCK_PORT ?? 5399);

// Evidence capture for the HIG audit (not part of the test suites). Run: npx playwright test -c docs/hig-audit/playwright.config.ts
export default defineConfig({
	testDir: '.',
	testMatch: '**/*.shots.ts',
	workers: 1,
	retries: 0,
	timeout: 3_600_000,
	reporter: [['line']],
	webServer: {
		command: `MOCK=1 TEST_HOOKS=1 node --import ./scripts/ts-extension-loader.mjs scripts/serve-build.mjs build ${port}`,
		cwd: '../..',
		url: `http://localhost:${port}/login`,
		reuseExistingServer: false,
		timeout: 60_000
	},
	use: { baseURL: `http://localhost:${port}`, headless: true, actionTimeout: 15_000 }
});
