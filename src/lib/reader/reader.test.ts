import { describe, expect, it } from 'vitest';
import { paginate } from './book';
import { countPages, findPage, guessPages } from './pages';
import { pdfBlocks, pdfHit, pdfLines, type Piece } from './pdfText';
import { hskLevel, layTokens, readingHere, sentences, splitUnknown } from './segment';
import { clock, parseCues, parseSubtitles } from './subtitles';
import { decodeText, parseText, pastedTitle } from './text';

describe('paginate', () => {
	const long = (n: number) => ({ t: '好'.repeat(n) });
	it('splits a long section and keeps the contents pointing at its first part', () => {
		const r = paginate([{ title: '一', blocks: [long(80), long(80), long(80)] }, { title: '二', blocks: [long(30)] }], [{ title: '一', at: 0 }, { title: '二', at: 1 }], 100);
		expect(r.sections.map((s) => s.title)).toEqual(['一', '一', '一', '二']);
		expect(r.toc).toEqual([{ title: '一', at: 0 }, { title: '二', at: 3 }]);
	});
	it('cuts one endless paragraph at sentence ends and loses nothing', () => {
		const t = '今天天气很好。我们去公园吧！'.repeat(20);
		const { sections } = paginate([{ title: '', blocks: [{ t }] }], [], 100);
		const parts = sections.flatMap((s) => s.blocks.map((b) => b.t));
		expect(parts.join('')).toBe(t);
		expect(parts.every((p) => /[。！]$/.test(p) && p.length <= 100)).toBe(true);
	});
	it('drops empty sections; their contents entry opens the next text', () => {
		const r = paginate([{ title: 'a', blocks: [] }, { title: 'b', blocks: [long(5)] }], [{ title: 'a', at: 0 }, { title: 'b', at: 1 }]);
		expect(r.sections).toHaveLength(1);
		expect(r.toc.map((e) => e.at)).toEqual([0, 0]);
	});
});

describe('page numbers', () => {
	it('guesses by lines: a short paragraph still takes a whole one', () => {
		const grid = { chars: 20, lines: 10 };
		expect(guessPages([{ t: '好' }], grid)).toBe(1);
		expect(guessPages(Array(20).fill({ t: '好。' }), grid)).toBe(3);
		expect(guessPages([{ t: '好'.repeat(1000) }], grid)).toBe(6);
	});
	it('numbers the book, real counts over guesses, and finds a page again', () => {
		const { starts, total } = countPages([3, 4, 2], new Map([[1, 6]]));
		expect([starts, total]).toEqual([[0, 3, 9], 11]);
		expect([0, 2, 3, 8, 9, 10].map((n) => findPage(starts, n))).toEqual([{ s: 0, page: 0 }, { s: 0, page: 2 }, { s: 1, page: 0 }, { s: 1, page: 5 }, { s: 2, page: 0 }, { s: 2, page: 1 }]);
		expect(countPages([], new Map())).toEqual({ starts: [], total: 1 });
	});
});

describe('text files', () => {
	it.each([
		['utf-8', [0xe4, 0xbd, 0xa0, 0xe5, 0xa5, 0xbd]],
		['gb18030', [0xc4, 0xe3, 0xba, 0xc3]],
		['utf-16le', [0xff, 0xfe, 0x60, 0x4f, 0x7d, 0x59]]
	])('reads %s', (_, bytes) => expect(decodeText(new Uint8Array(bytes))).toBe('你好'));
	it('tells Big5 from GB18030', () => {
		// 他說這是我的 in Big5
		expect(decodeText(new Uint8Array([0xa5, 0x4c, 0xbb, 0xa1, 0xb3, 0x6f, 0xac, 0x4f, 0xa7, 0xda, 0xaa, 0xba]))).toBe('他說這是我的');
	});
	it('finds chapters, and not sentences that only look like one', () => {
		const b = parseText('书名\n\n第一章 开始\n　　他走了。\n第二天，他回来了。\n第十二回\n完了。', '书');
		expect(b.toc.map((t) => t.title)).toEqual(['第一章 开始', '第十二回']);
		expect(b.sections[1].blocks.map((x) => x.t)).toEqual(['第一章 开始', '他走了。', '第二天，他回来了。']);
	});
	it('reads Markdown headings and drops the marks', () => {
		const b = parseText('# 标题\n**你好**，[世界](x)\n### 小标题', 'n', true);
		expect(b.sections[0].blocks).toEqual([{ t: '标题', h: true }, { t: '你好，世界' }, { t: '小标题', h: true }]);
	});
	it('names a pasted text by its first words', () => expect(pastedTitle('\n我爱北京，天安门。\n第二行')).toBe('我爱北京'));
});

describe('subtitles', () => {
	it('reads SRT with tags, two lines, and no blank line between cues', () => {
		const cues = parseCues('1\r\n00:00:01,500 --> 00:00:03,000\r\n<i>你好</i>\r\nHello\r\n2\r\n00:01:00,000 --> 00:01:02,000\r\n再见');
		expect(cues).toEqual([{ at: 1.5, end: 3, text: '你好\nHello' }, { at: 60, end: 62, text: '再见' }]);
	});
	it('reads VTT short times and ASS with commas in the text', () => {
		expect(parseCues('WEBVTT\n\n00:05.000 --> 00:06.000 align:start\n走吧')[0]).toMatchObject({ at: 5, text: '走吧' });
		expect(parseCues('Dialogue: 0,0:00:02.50,0:00:04.00,Main,,0,0,0,,{\\pos(1,2)}好,走\\N吧')[0]).toEqual({ at: 2.5, end: 4, text: '好,走\n吧' });
	});
	it('says so when there is nothing in it', () => expect(() => parseSubtitles('hello', 'x')).toThrow(/No subtitle/));
	it('writes times', () => expect([clock(75), clock(3675.9)]).toEqual(['1:15', '1:01:15']));
});

describe('words on the page', () => {
	it('keeps traditional text as printed over the simplified cut', () => {
		expect(layTokens('我們學習，好 ok！', '我们学习，好 ok！', ['我们', '学习', '，', '好', ' ', 'ok', '！'])).toEqual([
			{ t: '我們', w: '我们', at: 0 },
			{ t: '學習', w: '学习', at: 2 },
			{ t: '，', at: 4 },
			{ t: '好', w: '好', at: 5 },
			{ t: ' ok！', at: 6 }
		]);
	});
	it('splits what is not a word into words, and leaves a name whole', () => {
		const dict = new Set(['十', '个', '看到', '了', '每', '一', '天', '一天', '王', '明']);
		const has = (w: string) => dict.has(w);
		expect(splitUnknown('十个', has)).toEqual(['十', '个']);
		expect(splitUnknown('看到了', has)).toEqual(['看到', '了']);
		expect(splitUnknown('每一天', has)).toEqual(['每', '一天']);
		expect(splitUnknown('王明', has)).toBeNull();
	});
	it('picks the reading by what stands before', () => {
		expect([readingHere('地', '慢慢'), readingHere('地', undefined), readingHere('得', '我'), readingHere('得', '跑'), readingHere('只', '三'), readingHere('只', '我')]).toEqual(['de5', 'di4', 'dei3', 'de5', 'zhi1', 'zhi3']);
	});
	it('cuts sentences without losing a character', () => {
		const t = '“你好！”他说。走吧……';
		const cut = sentences(t);
		expect(cut[0][0]).toBe(0);
		expect(cut.at(-1)![1]).toBe([...t].length);
		expect(cut.map(([a, b]) => [...t].slice(a, b).join(''))).toEqual(['“你好！”', '他说。', '走吧……']);
	});
	it('reads the HSK level from the lists', () => expect([hskLevel('new-2,new-3', '地'), hskLevel('new-7+', '龘'), hskLevel(null, '好'), hskLevel('old-1', '好')]).toEqual([2, 7, null, null]));
});

describe('PDF pages', () => {
	const line = (str: string, y: number, x = 50, size = 10): Piece => ({ str, x, y, w: [...str].length * size, size });
	it('joins pieces of a line, and lines of a paragraph', () => {
		const lines = pdfLines([line('今天', 100), line('天气很好我们去', 100, 70), line('公园。', 116), line('明天见。', 140, 70)]);
		expect(lines.map((l) => l.text)).toEqual(['今天天气很好我们去', '公园。', '明天见。']);
		expect(pdfBlocks(lines)).toEqual([{ t: '今天天气很好我们去公园。' }, { t: '明天见。' }]);
	});
	it('goes on under the text beside a label, and places each character where it is printed', () => {
		const lines = pdfLines([line('能力', 100), line('具备一定的听说读', 100, 82), line('写能力。', 116, 82)]);
		expect(pdfBlocks(lines)).toEqual([{ t: '能力 具备一定的听说读写能力。' }]);
		// 12个字: digits half as wide, hanzi one em.
		const [mixed] = pdfLines([{ str: '12个字', x: 0, y: 10, w: 30, size: 10 }]);
		expect(mixed.chars.map((c) => c.x)).toEqual([0, 5, 10, 20]);
	});
	it('drops the page number and marks a heading', () => {
		const lines = pdfLines([line('第一课', 60, 50, 20), line('他是学生他是老师', 100), line('12', 700, 90)]);
		expect(pdfBlocks(lines)).toEqual([{ t: '第一课', h: true }, { t: '他是学生他是老师' }]);
	});
	it('finds the character under a tap, with the line before it when a word runs over', () => {
		const lines = pdfLines([line('我们都很喜欢学', 100), line('习中文。', 116)]);
		const hit = pdfHit(lines, 55, 112)!;
		expect([...hit.text][hit.at]).toBe('习');
		expect(hit.text).toBe('们都很喜欢学习中文。');
		expect(hit.from).toBe(6);
		expect(pdfHit(lines, 55, 400)).toBeNull();
	});
});
