import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clock, COUNTED, isHeard, isOpen, isRight, optionsOf, PAPERS, partAt, plain, questionAt, questionsOf, scoreTest, tokens, wordsIn, type TestPaper } from './hskTest';

const load = (id: string): TestPaper => JSON.parse(readFileSync(`static/data/tests/${id}/paper.json`, 'utf8'));
const paper = load('hsk1-sample');
const key = Object.fromEntries(questionsOf(paper).map(({ q }) => [q.n, q.answer]));

describe.each(PAPERS)('paper $id', ({ id, questions }) => {
	const p = load(id);
	it('numbers its questions 1 to N and every answer is one of the options', () => {
		const all = questionsOf(p);
		expect(all.map(({ q }) => q.n)).toEqual(Array.from({ length: questions }, (_, i) => i + 1));
		for (const { q, part } of all) {
			if (isOpen(q)) expect(optionsOf(part, q), `${q.n}`).toHaveLength(0);
			else if (q.accept) expect(q.accept, `${q.n}`).toContain(q.answer);
			else expect(optionsOf(part, q)['ABCDEFGH'.indexOf(q.answer)], `${q.n}`).toBeTruthy();
		}
	});
	it('uses each letter of a shared bank at most once, the example included', () => {
		for (const part of p.parts.filter((x) => x.bank)) {
			const used = [...(part.example ? [part.example] : []), ...part.questions].map((q) => q.answer);
			expect(new Set(used).size).toBe(used.length);
		}
	});
	it('has every picture, and pinyin on every word up to HSK 2', () => {
		for (const part of p.parts)
			for (const q of [...(part.example ? [part.example] : []), ...part.questions]) {
				for (const x of q.pics ?? []) expect(() => readFileSync(`static/data/tests/${id}/${x}.webp`)).not.toThrow();
				for (const o of optionsOf(part, q)) if (o.img) expect(() => readFileSync(`static/data/tests/${id}/${o.img}.webp`)).not.toThrow();
				if (p.level > '2') continue;
				for (const l of [...(q.text ?? []), ...(q.script ?? []), ...(q.ask ? [q.ask] : [])])
					for (const w of tokens(l)) if (/\p{Script=Han}/u.test(w.t)) expect(w.y, `${q.n} ${w.t}`).toBeTruthy();
			}
	});
	it('numbers every gap of a passage with one of its questions', () => {
		for (const part of p.parts) {
			const gaps = (part.passage ?? []).flatMap((l) => [...l.matchAll(/＿(\d+)＿/g)].map((m) => +m[1]));
			if (gaps.length) expect(gaps).toEqual(part.questions.map((q) => q.n).filter((n) => gaps.includes(n)));
		}
	});
	it('gives the shared recordings of a clip before its questions', () => {
		for (const { q } of questionsOf(p).filter((x) => x.q.clip !== undefined)) expect(p.clips![q.clip!].at[1], `${q.n}`).toBeLessThanOrEqual(q.at![0]);
	});
	it('times the listening questions in order, inside the recording', () => {
		let last = 0;
		for (const { q, part } of questionsOf(p).filter((x) => p.sections[x.part.section].audio)) {
			expect(q.at![0]).toBeGreaterThan(last);
			expect(q.at![1]).toBeGreaterThan(q.at![0]);
			last = q.at![1];
			expect(last).toBeLessThan(p.sections[part.section].audio![1]);
		}
	});
	it('gives each talk its full time, after its question and before the next', () => {
		const talks = questionsOf(p).filter(({ q }) => q.speak);
		talks.forEach(({ q, part }, i) => {
			expect(q.say![0], `${q.n}`).toBeGreaterThanOrEqual(q.at![1]);
			expect(q.say![1] - q.say![0], `${q.n}`).toBeGreaterThan(q.speak! - 0.5);
			expect(q.say![1], `${q.n}`).toBeLessThanOrEqual(talks[i + 1]?.q.at![0] ?? p.sections[part.section].audio![1]);
			expect(partAt(p, q.say![1] - 0.1), `${q.n}`).toBe(p.parts.indexOf(part));
			if (q.ask || q.pics) expect(isHeard(q) && !q.script).toBe(false);
		});
	});
});

describe('scoring', () => {
	it('counts sections, parts and the missed ones; blank is missed', () => {
		const s = scoreTest(paper, { ...key, 3: 'A', 21: '' });
		expect([s.right, s.total, s.missed]).toEqual([38, 40, [3, 21]]);
		expect(s.sections.map((x) => x.right)).toEqual([19, 19]);
		expect(s.parts[0]).toEqual({ right: 4, total: 5 });
	});
	it('scores only the retried questions', () => {
		const s = scoreTest(paper, { 3: 'B' }, [3, 21]);
		expect([s.right, s.total, s.missed]).toEqual([1, 2, [21]]);
	});
});

describe('typed and written answers', () => {
	const typed = { n: 1, answer: '盐业', accept: ['盐业'] };
	it('ignores spaces and punctuation, and takes the learner\'s word', () => {
		expect(isRight(typed, ' 盐业。')).toBe(true);
		expect(isRight(typed, '盐')).toBe(false);
		expect(isRight(typed, '制盐' + COUNTED)).toBe(true);
		expect(isRight(typed, '')).toBe(false);
	});
	it('leaves essays out of the score', () => {
		const p = load('hsk5-sample');
		const s = scoreTest(p, Object.fromEntries(questionsOf(p).map(({ q }) => [q.n, q.answer])));
		expect([s.right, s.total, s.open]).toEqual([70, 70, 2]);
	});
});

describe('the recording', () => {
	it('says which question and part it is on', () => {
		expect(questionAt(paper, 40)).toBeNull();
		expect(questionAt(paper, 120)).toBe(2);
		expect(partAt(paper, 150)).toBe(0);
		// The answer gap after question 5 still shows part 1.
		expect(partAt(paper, 176)).toBe(0);
		expect(partAt(paper, 183)).toBe(1);
		expect(partAt(paper, 700)).toBe(3);
	});
});

it('reads lines, words and the clock', () => {
	expect(tokens('你|nǐ 好|hǎo ！')).toEqual([{ t: '你', y: 'nǐ' }, { t: '好', y: 'hǎo' }, { t: '！' }]);
	expect(plain('你|nǐ 好|hǎo ！')).toBe('你好！');
	expect(wordsIn(paper.parts[0], paper.parts[0].questions[0])).toEqual(['坐', '飞机']);
	expect([clock(0), clock(65), clock(720), clock(-3)]).toEqual(['0:00', '1:05', '12:00', '0:00']);
});
