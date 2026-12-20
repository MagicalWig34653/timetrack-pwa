// @vitest-environment node
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Svelte drops whitespace at the start of a block or element. Glued to the preceding text, a separator then
// renders as "Homeoffice· Geplant". Write `{' '}· ` instead.
const BLOCK = String.raw`\{(?:#if|:else)(?:[^{}]|\{[^{}]*\})*\}`;
const GLUED = new RegExp(String.raw`(?:[^\s>]|</[a-zA-Z]+>)${BLOCK}(?:<(?:span|strong|em)\b[^<>]*(?:\{[^{}]*\}[^<>]*)*>)? +(?=[·–(½])`, 'g');

describe('separators after conditional text', () => {
	it('never lose their leading space', () => {
		const hits = fs
			.readdirSync('src', { recursive: true, encoding: 'utf8' })
			.filter((file) => file.endsWith('.svelte'))
			.flatMap((file) =>
				fs
					.readFileSync(path.join('src', file), 'utf8')
					.split('\n')
					.flatMap((line, index) => [...line.matchAll(GLUED)].map((match) => `${file}:${index + 1} ${match[0]}`))
			);
		expect(hits).toEqual([]);
	});
});
