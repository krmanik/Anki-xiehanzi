import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { HskEntry } from './hsk';

const level = (file: string) =>
	new Map<string, HskEntry>(
		(JSON.parse(readFileSync(`static/data/hsk/${file}.json`, 'utf8')) as HskEntry[]).map((e) => [
			e.s,
			e
		])
	);

/** cedict.db keeps the last CC-CEDICT variant, so these came out as 昰, 箇, 喫 … */
describe('traditional forms in the HSK word data', () => {
	it.each([
		['new-1', { 是: '是', 个: '個', 吃: '吃', 只: '隻', 里: '裡', 喂: '喂' }],
		['new-3', { 只: '只', 发: '發', 关系: '關係' }],
		['new-5', { 喂: '餵', 面: '麵', 签: '簽' }],
		['old-1', { 是: '是', 个: '個', 后面: '後面', 没关系: '沒關係' }],
		['old-2', { 打篮球: '打籃球', 手表: '手錶' }],
		['old-3', { 只有: '只有', 冬: '冬', 秋: '秋' }],
		['old-4', { 饼干: '餅乾', 弹钢琴: '彈鋼琴' }]
	])('%s uses the standard form', (file, forms) => {
		const words = level(file);
		for (const [simplified, traditional] of Object.entries(forms))
			expect(words.get(simplified)?.t, simplified).toBe(traditional);
	});
});
