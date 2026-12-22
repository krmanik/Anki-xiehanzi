import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ExampleFile } from './examples';
import { charTiles, hanOf, markDictation, playlist } from './listening';

const file: ExampleFile = JSON.parse(readFileSync('static/data/learn/sentences-1.json', 'utf8'));

describe('listening room', () => {
	it('plays every recorded sentence once, finished ones last', () => {
		const all = playlist(file, new Set());
		expect(all.length).toBeGreaterThan(250);
		expect(new Set(all.map((e) => e[3])).size).toBe(all.length);
		const done = new Set([all[0][3]!, all[5][3]!]);
		expect(new Set(playlist(file, done).slice(-2).map((e) => e[3]))).toEqual(done);
	});
	it('marks a dictation character by character', () => {
		const m = markDictation('我今天很忙。', '我天很茫忙');
		expect(m.marks.map((x) => x.ok)).toEqual([true, false, true, true, true, null]);
		expect([m.right, m.total, m.extra]).toEqual([4, 5, 1]);
		expect(markDictation('你好！', ' 你好').right).toBe(2);
		expect(markDictation('你好！', '').right).toBe(0);
	});
	it('deals tiles that can spell the sentence', () => {
		const all = playlist(file, new Set());
		for (const e of all.slice(0, 40)) {
			const tiles = charTiles(e[0], all);
			for (const c of hanOf(e[0])) expect(tiles).toContain(c);
			expect(tiles.length).toBe(hanOf(e[0]).length + 3);
		}
	});
});
