import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAY_MS, intervalDays, isDue, isMastered, previewWait, rate, W } from './srs';
import {
	accuracy,
	bestStreak,
	dayKey,
	dueByDay,
	dueWords,
	heatmap,
	lastDays,
	nextTopic,
	shiftDay,
	streak,
	topicStats,
	topicStatus,
	streakInfo,
	todayPlan,
	weakWords,
	weekDays,
	wordOfTheDay,
	BACKLOG_PAUSE,
	NEW_PER_DAY,
	REVIEW_CAP
} from './progress';
import { checkAsk, hanziOptions, meaningOptions, pickWords, sameMeaning, shuffle, toneAnswer, toneOptions } from './quiz';
import { parseTopics, TOPIC_COUNTS, type LearnWord, type TopicsFile } from './types';
import { emptyProgress, parseProgress } from './saved';
import { cloze, exampleAudioPath } from './examples';

const NOW = Date.UTC(2026, 11, 11, 12);
/** A seeded rng, so shuffles repeat. */
function seeded(seed = 1) {
	let s = seed;
	return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const w = (s: string, m: string, p = s, level = '1'): LearnWord => ({ s, m, p, y: '', level });

describe('srs', () => {
	it('starts a new word at the FSRS initial stability', () => {
		const c = rate(undefined, 'good', NOW);
		expect(c).toMatchObject({ b: 1, r: 1, x: 0, l: NOW });
		expect(c.s).toBeCloseTo(W[2], 2);
		expect(c.d).toBe(NOW + intervalDays(W[2]) * DAY_MS);
		expect(rate(undefined, 'easy', NOW).s).toBeCloseTo(W[3], 2);
	});
	it('grows the wait with each on-time right answer, faster for easy', () => {
		let t = NOW;
		let c = rate(undefined, 'good', t);
		const waits: number[] = [];
		for (let n = 0; n < 4; n++) {
			t = c.d;
			c = rate(c, 'good', t);
			waits.push(c.d - t);
		}
		expect(waits).toEqual([...waits].sort((a, b) => a - b));
		expect(waits[3]).toBeGreaterThan(60 * DAY_MS);
		expect(isMastered(c)).toBe(true);
		const t2 = rate(undefined, 'good', NOW).d;
		const good = rate(rate(undefined, 'good', NOW), 'good', t2);
		const easy = rate(rate(undefined, 'good', NOW), 'easy', t2);
		const hard = rate(rate(undefined, 'good', NOW), 'hard', t2);
		expect(easy.d).toBeGreaterThan(good.d);
		expect(hard.d).toBeLessThan(good.d);
		expect(easy.k!).toBeLessThan(hard.k!);
	});
	it('drops a miss to strength 1, due now, with lower stability', () => {
		const c = rate({ b: 4, d: NOW, r: 5, x: 0, s: 40, k: 5, l: NOW - 40 * DAY_MS }, 'again', NOW);
		expect(c).toMatchObject({ b: 1, d: NOW, x: 1, r: 5 });
		expect(c.s!).toBeLessThan(40);
		expect(isDue(c, NOW)).toBe(true);
	});
	it('reads a Leitner-era card and keeps scheduling it', () => {
		const c = rate({ b: 3, d: NOW, r: 3, x: 0 }, 'good', NOW);
		expect(c.s!).toBeGreaterThan(7);
		expect(c.d - NOW).toBeGreaterThan(7 * DAY_MS);
	});
	it('previews each rating as a short wait', () => {
		expect(previewWait(undefined, 'again', NOW)).toBe('today');
		expect(previewWait(undefined, 'good', NOW)).toBe('~3 days');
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
	it('never offers a word that sounds the same as the answer when listening', () => {
		const ta = [
			{ s: '她', y: 'tā', p: 'ta1', m: 'she', level: '1' },
			{ s: '他', y: 'tā', p: 'ta1', m: 'he', level: '1' },
			{ s: '它', y: 'tā', p: 'ta1', m: 'it', level: '1' }
		];
		const opts = hanziOptions(ta[0], [...ta, ...pool], seeded(1));
		expect(opts).toContain('她');
		expect(opts).not.toContain('他');
		expect(opts).not.toContain('它');
	});
	it('every Learn word: the tone answer is offered, matches its stored pinyin, and is the only right one', () => {
		const file = JSON.parse(readFileSync('static/data/learn/topics.json', 'utf8'));
		const rows: string[][] = file.chapters.flatMap((c: { topics: { words: unknown }[] }) => c.topics.flatMap((t) => t.words));
		const off: string[] = [];
		for (const r of rows) {
			const word = Array.isArray(r) ? { s: r[0], y: r[1], p: r[2] } : (r as unknown as { s: string; y: string; p: string });
			const right = toneAnswer(word);
			const opts = toneOptions(word, seeded(7));
			expect(opts.filter((o) => o === right), word.s).toHaveLength(1);
			if (right !== word.y) off.push(`${word.s} ${word.y} ≠ ${right}`);
		}
		expect(rows.length).toBeGreaterThan(1000);
		expect(off).toEqual([]);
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

describe('gentle streak', () => {
	/** `n` days in a row ending on `last`. */
	const run = (last: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, k) => [shiftDay(last, k), 5]));
	it('counts a plain run and survives until tonight', () => {
		expect(streakInfo(run('2026-12-10', 3), '2026-12-11')).toEqual({ days: 3, rest: 0, rested: [] });
		expect(streakInfo({}, '2026-12-11').days).toBe(0);
	});
	it('earns a rest day per seven days studied and spends it on a missed day', () => {
		// Seven days to 12-07, 12-08 missed, 12-09 and 12-10 studied.
		const hist = { ...run('2026-12-07', 7), ...run('2026-12-10', 2) };
		expect(streakInfo(hist, '2026-12-11')).toEqual({ days: 9, rest: 0, rested: ['2026-12-08'] });
	});
	it('ends the run on a missed day with nothing saved', () => {
		const hist = { ...run('2026-12-05', 3), ...run('2026-12-10', 2) };
		expect(streakInfo(hist, '2026-12-11')).toEqual({ days: 2, rest: 0, rested: [] });
	});
	it('saves at most two rest days', () => {
		expect(streakInfo(run('2026-12-11', 28), '2026-12-11').rest).toBe(2);
	});
	it('lays the week out Monday first', () => {
		// 2026-12-11 is a Friday.
		expect(weekDays('2026-12-11')).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
		expect(weekDays('2026-12-13')[0]).toBe('2026-12-07');
	});
});

describe('today plan', () => {
	const topic = Array.from({ length: 15 }, (_, k) => w(`t${k}`, `m${k}`));
	const due = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, k) => [`d${k}`, { b: 1, d: NOW - (n - k) * 1000, r: 1, x: 0 }]));
	it('reviews the due words, oldest first, then starts new ones', () => {
		const p = todayPlan(due(3), topic, NOW);
		expect(p.reviews).toEqual(['d0', 'd1', 'd2']);
		expect(p.fresh).toHaveLength(NEW_PER_DAY);
		expect(p).toMatchObject({ later: 0, paused: false });
		expect(p.minutes).toBeGreaterThan(0);
	});
	it('caps the reviews and leaves the rest for later', () => {
		const p = todayPlan(due(REVIEW_CAP + 5), topic, NOW);
		expect(p.reviews).toHaveLength(REVIEW_CAP);
		expect(p.later).toBe(5);
		expect(p.fresh).toHaveLength(NEW_PER_DAY);
	});
	it('offers only what is left of the day\'s new words', () => {
		expect(todayPlan({}, topic, NOW, 7).fresh).toHaveLength(NEW_PER_DAY - 7);
		expect(todayPlan({}, topic, NOW, NEW_PER_DAY).fresh).toHaveLength(0);
	});
	it('follows the learner\'s new-words setting', () => {
		expect(todayPlan({}, topic, NOW, 0, 5).fresh).toHaveLength(5);
		expect(todayPlan({}, topic, NOW, 3, 5).fresh).toHaveLength(2);
	});
	it('pauses new words when the reviews pile up', () => {
		const p = todayPlan(due(BACKLOG_PAUSE + 1), topic, NOW);
		expect(p).toMatchObject({ paused: true, fresh: [] });
	});
	it('has nothing to do once everything is learned and nothing is due', () => {
		const cards = Object.fromEntries(topic.map((x) => [x.s, { b: 2, d: NOW + 1e9, r: 1, x: 0 }]));
		expect(todayPlan(cards, topic, NOW)).toMatchObject({ reviews: [], fresh: [], minutes: 0 });
	});
});

describe('due by day', () => {
	it('counts learned words by the calendar day they fall due', () => {
		const today = '2026-12-13';
		const at = (key: string, h: number) => new Date(`${key}T${String(h).padStart(2, '0')}:00`).getTime();
		const cards = {
			a: { b: 1, d: at('2026-12-14', 1), r: 1, x: 0 },
			b: { b: 2, d: at('2026-12-14', 23), r: 1, x: 0 },
			c: { b: 1, d: at('2026-12-16', 9), r: 1, x: 0 },
			late: { b: 1, d: at('2026-12-13', 22), r: 1, x: 0 },
			past: { b: 1, d: at('2026-12-01', 9), r: 1, x: 0 },
			far: { b: 1, d: at('2026-12-30', 9), r: 1, x: 0 },
			unlearned: { b: 0, d: at('2026-12-14', 9), r: 0, x: 1 }
		};
		expect(dueByDay(cards, today, 3)).toEqual([2, 0, 1]);
	});
});

describe('word of the day', () => {
	it('keeps one word all day and moves on the next', () => {
		const list = ['a', 'b', 'c', 'd', 'e'];
		expect(wordOfTheDay(list, '2026-12-11')).toBe(wordOfTheDay(list, '2026-12-11'));
		expect(wordOfTheDay(list, '2026-12-11')).not.toBe(wordOfTheDay(list, '2026-12-12'));
		expect(wordOfTheDay([], '2026-12-11')).toBeUndefined();
	});
});

describe('examples', () => {
	it('cuts a sentence around the word', () => {
		expect(cloze('我在学习。', '学习')).toEqual({ before: '我在', after: '。' });
		expect(cloze('你好吗？', '学习')).toBeNull();
	});

	it('names a sentence recording only when the sentence has one', () => {
		expect(exampleAudioPath(['我在学习。', 'wǒ zài xué xí.', "I'm studying.", 'ab12cd34ef'], '/Anki-xiehanzi')).toBe(
			'/Anki-xiehanzi/data/learn/audio/ab12cd34ef.mp3'
		);
		expect(exampleAudioPath(['我在学习。', 'wǒ zài xué xí.', "I'm studying."], '')).toBeNull();
	});
});

describe('saved progress', () => {
	it('starts fresh from anything unreadable', () => {
		expect(parseProgress(null)).toEqual(emptyProgress());
		expect(parseProgress({ v: 2 })).toEqual(emptyProgress());
		const saved = { ...emptyProgress(), goal: 50, cards: { 一: { b: 1, d: 0, r: 1, x: 0 } } };
		expect(parseProgress(saved)).toEqual(saved);
		// A save from before settings existed gets the default settings.
		const { prefs: _prefs, ...old } = saved;
		expect(parseProgress(old).prefs).toEqual(emptyProgress().prefs);
		expect(parseProgress({ ...saved, prefs: { tones: false } }).prefs).toEqual({ newPerDay: 10, tones: false });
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

describe('sameMeaning', () => {
	const w = (m: string, en?: string) => ({ m, en });
	it('goes by the English of a translated word', () => {
		expect(sameMeaning(w('niño', 'children'), w('chico', 'child; children'))).toBe(true);
	});
	it('sees two English words that come out as one', () => {
		expect(sameMeaning(w('esperar', 'to wait'), w('esperar (algo), desear', 'to hope'))).toBe(true);
		expect(sameMeaning(w('perro', 'dog'), w('gato', 'cat'))).toBe(false);
	});
});
