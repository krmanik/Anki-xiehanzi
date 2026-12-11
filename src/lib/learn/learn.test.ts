import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAY_MS, INTERVAL_DAYS, isDue, isMastered, rate } from './srs';
import {
	accuracy,
	bestStreak,
	dayKey,
	dueWords,
	heatmap,
	lastDays,
	nextTopic,
	shiftDay,
	streak,
	topicStats,
	topicStatus,
	weakWords
} from './progress';
import { checkAsk, hanziOptions, meaningOptions, pickWords, shuffle, toneOptions } from './quiz';
import { parseTopics, TOPIC_COUNTS, type LearnWord, type TopicsFile } from './types';
import { emptyProgress, parseProgress } from './saved';

const NOW = Date.UTC(2026, 11, 11, 12);
/** A seeded rng, so shuffles repeat. */
function seeded(seed = 1) {
	let s = seed;
	return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const w = (s: string, m: string, p = 'a1', level = '1'): LearnWord => ({ s, m, p, y: '', level });

describe('srs', () => {
	it('moves a word up a box per right answer and schedules by box', () => {
		let c = rate(undefined, 'good', NOW);
		expect(c).toMatchObject({ b: 1, r: 1, x: 0, d: NOW + INTERVAL_DAYS[1] * DAY_MS });
		c = rate(c, 'easy', NOW);
		expect(c.b).toBe(3);
		c = rate(rate(rate(c, 'good', NOW), 'good', NOW), 'good', NOW);
		expect(c.b).toBe(5);
		expect(isMastered(c)).toBe(true);
	});
	it('drops a miss to box 1, due now', () => {
		const c = rate({ b: 4, d: NOW + 9 * DAY_MS, r: 5, x: 0 }, 'again', NOW);
		expect(c).toMatchObject({ b: 1, d: NOW, x: 1, r: 5 });
		expect(isDue(c, NOW)).toBe(true);
	});
	it('keeps the box on hard and halves the wait', () => {
		const c = rate({ b: 3, d: 0, r: 0, x: 0 }, 'hard', NOW);
		expect(c.b).toBe(3);
		expect(c.d).toBe(NOW + 3.5 * DAY_MS);
	});
	it('never schedules a word that was never started', () => {
		expect(isDue(undefined, NOW)).toBe(false);
		expect(isDue({ b: 0, d: 0, r: 0, x: 0 }, NOW)).toBe(false);
	});
});

describe('progress', () => {
	it('keys days by the local calendar', () => {
		expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
		expect(shiftDay('2026-03-01', 1)).toBe('2026-02-28');
		expect(shiftDay('2026-12-31', -1)).toBe('2027-01-01');
	});
	it('counts a streak through yesterday until today has answers', () => {
		const hist = { '2026-12-08': 3, '2026-12-09': 1, '2026-12-10': 5 };
		expect(streak(hist, '2026-12-11')).toBe(3);
		expect(streak({ ...hist, '2026-12-11': 2 }, '2026-12-11')).toBe(4);
		expect(streak({ '2026-12-08': 3 }, '2026-12-11')).toBe(0);
		expect(bestStreak({ ...hist, '2026-11-01': 1, '2026-11-02': 1 })).toBe(3);
	});
	it('lays the heatmap out Sunday first with today in the last column', () => {
		// 2026-12-11 is a Friday.
		const cells = heatmap({ '2026-12-11': 20 }, '2026-12-11', 2);
		expect(cells).toHaveLength(14);
		expect(cells[0].key).toBe('2026-11-29');
		expect(new Date(2026, 10, 29).getDay()).toBe(0);
		const today = cells.find((c) => c.key === '2026-12-11')!;
		expect(today.level).toBe(2);
		expect(cells.at(-1)).toMatchObject({ key: '2026-12-12', future: true, level: 0 });
	});
	it('lists the last days oldest first', () => {
		expect(lastDays({ '2026-12-10': 4 }, '2026-12-11', 3)).toEqual([
			{ key: '2026-12-09', count: 0 },
			{ key: '2026-12-10', count: 4 },
			{ key: '2026-12-11', count: 0 }
		]);
	});
	it('scores a topic and its status', () => {
		const words = [w('一', 'one'), w('二', 'two')];
		const cards = { 一: { b: 5, d: 0, r: 1, x: 0 } };
		const st = topicStats(words, cards);
		expect(st).toEqual({ total: 2, learned: 1, fresh: 1, strength: 0.5 });
		expect(topicStatus(st, undefined)).toBe('learning');
		expect(topicStatus(topicStats(words, { ...cards, 二: { b: 1, d: 0, r: 0, x: 0 } }), undefined)).toBe('ready');
		expect(topicStatus(st, 8)).toBe('done');
		expect(topicStatus(st, 7)).toBe('learning');
		expect(topicStatus(topicStats(words, {}), undefined)).toBe('new');
	});
	it('continues at the first topic not done', () => {
		const ch = parseTopics({
			generated: '',
			chapters: [{ level: '1', words: 3, topics: [{ name: 'A', icon: 'a', words: [['一', '', '', '']] }, { name: 'B', icon: 'b', words: [['二', '', '', '']] }] }]
		});
		const topics = ch[0].topics;
		expect(nextTopic(topics, {}, {})?.name).toBe('A');
		expect(nextTopic(topics, {}, { '1-0': 9 })?.name).toBe('B');
		expect(nextTopic(topics, {}, { '1-0': 9, '1-1': 10 })).toBeUndefined();
	});
	it('orders due and weak words', () => {
		const cards = {
			a: { b: 2, d: NOW - 10, r: 3, x: 1 },
			b: { b: 1, d: NOW - 20, r: 1, x: 3 },
			c: { b: 3, d: NOW + 10, r: 4, x: 0 },
			d: { b: 0, d: 0, r: 0, x: 2 }
		};
		expect(dueWords(cards, NOW)).toEqual(['b', 'a']);
		expect(weakWords(cards)).toEqual(['b', 'a']);
		expect(accuracy(cards)).toBe(57); // 8 right of 14
		expect(accuracy({})).toBeNull();
	});
});

describe('quiz', () => {
	const pool = [w('家', 'home'), w('人', 'person'), w('大', 'big'), w('小', 'small'), w('朋友', 'friend'), w('老师', 'teacher')];
	it('offers four distinct meanings with the right one among them', () => {
		const opts = meaningOptions(pool[0], pool, seeded());
		expect(opts).toHaveLength(4);
		expect(new Set(opts).size).toBe(4);
		expect(opts).toContain('home');
	});
	it('prefers hanzi of the same length as the answer', () => {
		const opts = hanziOptions(pool[4], pool, seeded(3));
		expect(opts).toContain('朋友');
		expect(opts.filter((o) => o.length === 2)).toHaveLength(2);
	});
	it('makes tone options that differ only in tone', () => {
		const opts = toneOptions({ p: 'peng2 you5' }, seeded(2));
		expect(opts).toHaveLength(4);
		expect(opts).toContain('péng you');
		for (const o of opts) expect(o.normalize('NFD').replace(/[̀-ͯ]/g, '')).toBe('peng you');
	});
	it('cycles a check through meaning, listening and tones', () => {
		expect([0, 1, 2, 3].map(checkAsk)).toEqual(['meaning', 'listen', 'tones', 'meaning']);
	});
	it('starts flashcards with words not yet started', () => {
		const cards = { 家: { b: 2, d: NOW }, 人: { b: 1, d: NOW - 5 } };
		expect(pickWords('learn', pool, cards).map((x) => x.s)).toEqual(['大', '小', '朋友', '老师']);
		expect(pickWords('learn', pool.slice(0, 2), cards).map((x) => x.s)).toEqual(['人', '家']);
		expect(pickWords('meaning', pool, {}, seeded())).toHaveLength(6);
		expect(shuffle([1, 2, 3], seeded()).sort()).toEqual([1, 2, 3]);
	});
});

describe('saved progress', () => {
	it('starts fresh from anything unreadable', () => {
		expect(parseProgress(null)).toEqual(emptyProgress());
		expect(parseProgress({ v: 2 })).toEqual(emptyProgress());
		const saved = { ...emptyProgress(), goal: 50, cards: { 一: { b: 1, d: 0, r: 1, x: 0 } } };
		expect(parseProgress(saved)).toEqual(saved);
	});
});

describe('topics.json', () => {
	const file = JSON.parse(readFileSync('static/data/learn/topics.json', 'utf8')) as TopicsFile;
	it('matches the topic counts the routes are prerendered from', () => {
		expect(Object.fromEntries(file.chapters.map((c) => [c.level, c.topics.length]))).toEqual(TOPIC_COUNTS);
	});
	it('gives every word pinyin and a meaning', () => {
		for (const c of parseTopics(file)) for (const t of c.topics) {
			expect(t.words.length).toBeGreaterThan(0);
			for (const x of t.words) expect([x.s, x.y, x.p, x.m].every(Boolean), `${x.s} in ${t.name}`).toBe(true);
		}
	});
	it('gives every topic a picture that exists', () => {
		for (const c of file.chapters) for (const t of c.topics)
			expect(existsSync(`static/img/learn/topics/${t.icon}.webp`), `${t.name}: ${t.icon}`).toBe(true);
	});
});
