/**
 * Grammar points (`static/data/learn/grammar.json`, built by
 * `npm run build:learn-grammar`) and the two drills made from their
 * sentences: put the words in order, fill the gap. Pure.
 */
import type { Example } from './examples';
import { tr } from '../tr';
import { shuffle, type Rng } from './quiz';

export interface GrammarExample {
	/** The sentence as words, each with the punctuation that follows it. */
	t: string[];
	y: string;
	en: string;
	/** What the point adds, in order: `["因为", "所以"]`. */
	gap: string[];
	/** Its recording: `audio/<a>.mp3`. */
	a?: string;
}
export interface GrammarPoint {
	level: string;
	pattern: string;
	name: string;
	note: string;
	examples: GrammarExample[];
}

export const pointId = (p: GrammarPoint): string => `${p.level}:${p.pattern}`;
const SLOT = /[a-z][a-z ]*[a-z]/g;
/**
 * "place + 有 + thing" with its slots in the reader's language. The pattern runs
 * left to right in Arabic too: a mark after each word keeps two that meet in order.
 */
export const patternOf = (p: GrammarPoint): string =>
	p.pattern.replace(SLOT, (slot) => tr(`${slot}^slot`).replace(/\p{Script=Arabic}$/u, '$&\u200e'));
export const spoken = (e: GrammarExample): Example => [sentenceOf(e), e.y, e.en, e.a];
export const sentenceOf = (e: GrammarExample): string => e.t.join('');

/** The sentence cut around its gaps: text, gap, text, gap, text. Even pieces are text. */
export function pieces(e: GrammarExample): string[] {
	const out: string[] = [];
	let rest = sentenceOf(e);
	for (const g of e.gap) {
		// The last piece of a pattern is matched from the left too: 从早到晚.
		const i = rest.indexOf(g);
		if (i < 0) continue;
		out.push(rest.slice(0, i), g);
		rest = rest.slice(i + g.length);
	}
	out.push(rest);
	return out;
}

export interface DrillQuestion {
	kind: 'order' | 'gap';
	point: GrammarPoint;
	e: GrammarExample;
	/** Order: the words, mixed. Gap: the choices, the right one among them. */
	options: string[];
	answer: string;
}
const join = (gap: string[]) => gap.join(' … ');
const bare = (s: string) => s.replace(/[，。？！、：；]/g, '');

/** Longest sentence worth ordering, in words: more is a puzzle, not practice. */
const MAX_TILES = 9;

function orderQuestion(point: GrammarPoint, e: GrammarExample, rng: Rng): DrillQuestion {
	const words = e.t.map(bare);
	let mixed = shuffle(words, rng);
	// Never hand over the answer.
	for (let i = 0; i < 5 && mixed.join() === words.join(); i++) mixed = shuffle(words, rng);
	return { kind: 'order', point, e, options: mixed, answer: words.join('') };
}
/** Wrong choices come from points of the same level with as many gaps, never from the point itself. */
function gapQuestion(point: GrammarPoint, e: GrammarExample, all: GrammarPoint[], rng: Rng): DrillQuestion | null {
	const answer = join(e.gap);
	const own = new Set(point.examples.map((x) => join(x.gap)));
	const others = all.filter((p) => p !== point && p.name !== point.name);
	const near = [others.filter((p) => p.level === point.level), others];
	const wrong: string[] = [];
	for (const group of near)
		for (const p of shuffle(group, rng)) {
			if (wrong.length === 3) break;
			const g = shuffle(p.examples, rng)[0].gap;
			const text = join(g);
			// Characters in common (的 / 的话) make an unfair choice.
			if (g.length !== e.gap.length || own.has(text) || wrong.includes(text) || [...text].some((c) => c !== ' ' && c !== '…' && answer.includes(c))) continue;
			wrong.push(text);
		}
	return wrong.length ? { kind: 'gap', point, e, options: shuffle([answer, ...wrong], rng), answer } : null;
}

/** One question per sentence, the two kinds in turn. */
export function drill(points: GrammarPoint[], all: GrammarPoint[], size: number, rng: Rng = Math.random): DrillQuestion[] {
	const pool = points.length === 1 ? points[0].examples.map((e) => ({ p: points[0], e })) : shuffle(points, rng).map((p) => ({ p, e: shuffle(p.examples, rng)[0] }));
	const out: DrillQuestion[] = [];
	for (const { p, e } of points.length === 1 ? shuffle(pool, rng) : pool) {
		if (out.length >= size) break;
		const canOrder = e.t.length >= 3 && e.t.length <= MAX_TILES;
		const gap = out.length % 2 === 0 || !canOrder ? gapQuestion(p, e, all, rng) : null;
		if (gap) out.push(gap);
		else if (canOrder) out.push(orderQuestion(p, e, rng));
	}
	return out;
}

export const isAnswer = (q: DrillQuestion, given: string): boolean => bare(given).replaceAll(' ', '') === bare(q.answer).replaceAll(' ', '');
