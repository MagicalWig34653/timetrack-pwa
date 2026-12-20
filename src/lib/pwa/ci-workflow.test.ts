// @vitest-environment node
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('CI workflow', () => {
	// The real-backend job was red for weeks while the run showed "success".
	it('lets no failing job end in a successful run', () => {
		const workflow = fs.readFileSync(path.resolve('.github/workflows/ci.yml'), 'utf8');
		expect(workflow).not.toMatch(/^\s*continue-on-error:/m);
	});
});
