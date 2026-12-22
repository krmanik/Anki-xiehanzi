import { describe, expect, it } from 'vitest';
import pinzhu from './pinyinzhuyin';
import { droppedFromLevel } from './corrections';
import { forceSimplified, isTraditional, toSimplified } from './simplify';

describe('toSimplified', () => {
	it.each(['著名大学的山脊', '大阪很猛', '糊涂', '后来干部里面', '乾隆'])('leaves %s alone', (text) =>
		expect(toSimplified(text)).toBe(text)
	);

	it.each([
		['什麼', '什么'],
		['裡面', '里面'],
		['頭髮', '头发'],
		['後來臺灣乾淨了', '后来台湾干净了'],
		['他看著我，著名的顯著成就', '他看着我，著名的显著成就']
	])('%s → %s', (from, to) => expect(toSimplified(from)).toBe(to));

	it('converts a word that could be either script only when told to', () => {
		expect(isTraditional('瞭解')).toBe(false);
		expect(forceSimplified('瞭解')).toBe('了解');
	});
});

it('keeps the r of 哪儿 in pinyin and zhuyin', async () => {
	const [html, text, zhuyin] = await pinzhu.pinyinAndZhuyin('na3 r5', '', '');
	expect(html).toMatch(/&nbsp;r$/);
	expect(text.normalize('NFC')).toBe('nǎ r');
	expect(zhuyin).toBe('ㄋㄚˇ&nbsp;ㄦ・');
});

it('knows which words the 2025 list dropped from a level', () => {
	expect(droppedFromLevel('new-4', '一点儿')).toBe(true);
	expect(droppedFromLevel('new-1', '一点儿')).toBe(false);
});
