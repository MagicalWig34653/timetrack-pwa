// @vitest-environment node
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';

const FLOORS = {
	uuid: '11.1.1', // GHSA-w5hq-g745-h8pq: missing buffer bounds check
	unzipper: '0.12.5', // Dependabot alert 9 (high)
	glob: '14.0.6' // Dependabot alert 8 (medium)
};

const below = (version: string, floor: string) => version.localeCompare(floor, 'en', { numeric: true }) < 0;

describe('dependency floors', () => {
	it.each(Object.entries(FLOORS))('locks no %s below %s', (name, floor) => {
		const lock = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'package-lock.json'), 'utf8'));
		const versions = Object.entries(lock.packages as Record<string, { version: string }>)
			.filter(([key]) => key.endsWith(`node_modules/${name}`))
			.map(([, entry]) => entry.version);
		expect(versions.length).toBeGreaterThan(0);
		expect(versions.filter((version) => below(version, floor))).toEqual([]);
	});

	// exceljs asks for unzipper ^0.10, which only its stream reader uses, so that override needs proof too.
	it('lets the exceljs stream reader unzip a workbook with the overridden unzipper', async () => {
		const workbook = new ExcelJS.Workbook();
		workbook.addWorksheet('stream').addRows([['a', 1], ['b', 2]]);
		// exceljs 4.4 streams only if the workbook parts precede the sheets, which its own writer does not do.
		const source = await JSZip.loadAsync(await workbook.xlsx.writeBuffer());
		const ordered = new JSZip();
		const names = Object.keys(source.files).sort((a, b) => Number(a.startsWith('xl/worksheets/')) - Number(b.startsWith('xl/worksheets/')));
		for (const name of names) ordered.file(name, await source.files[name].async('nodebuffer'), { createFolders: false });
		const rows: unknown[] = [];
		const reader = new ExcelJS.stream.xlsx.WorkbookReader(Readable.from([await ordered.generateAsync({ type: 'nodebuffer' })]), {
			sharedStrings: 'cache',
			worksheets: 'emit'
		});
		for await (const sheet of reader) {
			for await (const row of sheet) rows.push((row.values as unknown[]).slice(1));
		}
		expect(rows).toEqual([['a', 1], ['b', 2]]);
	});

	// exceljs asks for uuid ^8, so the override needs proof. A data bar rule is the only place exceljs calls uuid.
	it('lets exceljs write and read a data bar rule with the overridden uuid', async () => {
		const workbook = new ExcelJS.Workbook();
		const sheet = workbook.addWorksheet('bars');
		sheet.addRows([[1], [2]]);
		sheet.addConditionalFormatting({
			ref: 'A1:A2',
			rules: [{ type: 'dataBar', priority: 1, gradient: false, cfvo: [{ type: 'min' }, { type: 'max' }] } as unknown as ExcelJS.ConditionalFormattingRule]
		});
		const buffer = await workbook.xlsx.writeBuffer();
		const reader = new ExcelJS.Workbook();
		await reader.xlsx.load(buffer);
		const [format] = (reader.getWorksheet('bars') as unknown as { conditionalFormattings: { rules: { type: string; x14Id?: string }[] }[] }).conditionalFormattings;
		expect(format.rules[0].type).toBe('dataBar');
		expect(format.rules[0].x14Id).toMatch(/^\{[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}\}$/);
	});
});
