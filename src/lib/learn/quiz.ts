/**
 * Question building for the Learn practice modes: which words a session asks,
 * and the wrong answers offered beside the right one. Pure; randomness comes
 * in as `rng` so tests can fix it.
 */

import { splitMeanings } from '$lib/meanings';
import { toToneMarked } from '$lib/syllables';
import type { LearnWord } from './types';
import { msg } from '../tr';

export type Rng = () => number;

export type Mode = 'learn' | 'meaning' | 'listen' | 'tones' | 'cloze' | 'write' | 'match' | 'check';
/** The question a check or a mixed session puts for one word. */
export type Ask = 'meaning' | 'listen' | 'tones' | 'cloze';

export const MODE_LABEL: Record<Mode, string> = {
	learn: msg('Flashcards'),
	meaning: msg('Meaning'),
	listen: msg('Listening'),
	tones: msg('Tones'),
	cloze: msg('Fill the gap'),
	write: msg('Writing'),
	match: msg('Match'),
	check: msg('Topic check')
};

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
	const a = [...items];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

/**
 * Up to `n - 1` distractors plus the answer, shuffled. Distractors are drawn
 * from `pool`, never repeat the answer's text, and prefer `similar` words when
 * there are enough of them (same level, same length).
 */
function withDistractors(
	answer: string,
	pool: LearnWord[],
	text: (w: LearnWord) => string,
	similar: (w: LearnWord) => boolean,
	rng: Rng,
	n = 4
): string[] {
	const seen = new Set([answer]);
	const picked: string[] = [];
	for (const group of [pool.filter(similar), pool]) {
		for (const w of shuffle(group, rng)) {
			if (picked.length >= n - 1) break;
			const t = text(w);
			if (!t || seen.has(t)) continue;
			seen.add(t);
			picked.push(t);
		}
	}
	return shuffle([answer, ...picked], rng);
}

export function meaningOptions(word: LearnWord, pool: LearnWord[], rng: Rng = Math.random): string[] {
	// A distractor that shares a meaning word (孩子 "children" / 小朋友 "children") would be a second right answer.
	const fair = pool.filter((w) => !sameMeaning(w, word));
	return withDistractors(word.m, fair, (w) => w.m, (w) => w.level === word.level, rng);
}

const STOP = new Set(['the', 'and', 'for', 'one', 'used', 'with', 'something', 'someone', 'sth', 'sb', 'etc', 'also', 'kind', 'form', 'bound']);
/** The content words of a gloss: "to call; to be named" → call, named. */
const glossWords = (m: string): string[] =>
	m
		.toLowerCase()
		.split(/[^a-z']+/)
		.filter((x) => x.length >= 3 && !STOP.has(x));

/** Whether two glosses share a content word, so one could pass for the other. */
export function glossOverlap(a: string, b: string): boolean {
	const set = new Set(glossWords(a));
	return glossWords(b).some((x) => set.has(x));
}

/** "comer (algo), tomar" → comer, tomar: the ways a translated meaning puts it. */
const wordings = (m: string): string[] =>
	splitMeanings(m)
		.flatMap((s) => s.replace(/[(（][^)）]*[)）]/g, '').split(/[,，、،]/))
		.map((s) => s.trim().toLowerCase())
		.filter(Boolean);

/**
 * Whether two words mean too much the same to stand beside each other. Told
 * from the English, which is split into words; in the learner's language two
 * different English glosses can still come out alike, so that is looked at too.
 */
export function sameMeaning(a: Pick<LearnWord, 'm' | 'en'>, b: Pick<LearnWord, 'm' | 'en'>): boolean {
	if (glossOverlap(a.en ?? a.m, b.en ?? b.m)) return true;
	if (a.en === undefined && b.en === undefined) return false;
	const set = new Set(wordings(a.m));
	return wordings(b.m).some((x) => set.has(x));
}

/**
 * Hanzi choices. A word read exactly like the answer (他 / 她 / 它) is never a
 * distractor: by ear the two are the same answer.
 */
export function hanziOptions(word: LearnWord, pool: LearnWord[], rng: Rng = Math.random): string[] {
	const sound = word.p.trim().toLowerCase();
	return withDistractors(
		word.s,
		pool.filter((w) => w.p.trim().toLowerCase() !== sound),
		(w) => w.s,
		(w) => w.s.length === word.s.length && w.level === word.level,
		rng
	);
}

const syllables = (p: string) => p.trim().split(/\s+/);
const marked = (syl: string[]) => syl.map(toToneMarked).join(' ').normalize('NFC');

/**
 * The right answer to "How is it read?", built from the numbered pinyin the
 * same way as the options. The stored tone-marked `y` is decomposed (a +
 * combining macron), so it never equals an option.
 */
export const toneAnswer = (word: Pick<LearnWord, 'p'>): string => marked(syllables(word.p));

/** Tone-marked readings that differ from the word's in one syllable's tone. */
export function toneOptions(word: Pick<LearnWord, 'p'>, rng: Rng = Math.random, n = 4): string[] {
	const syl = syllables(word.p);
	const right = toneAnswer(word);
	const out = new Set([right]);
	const variants: string[] = [];
	syl.forEach((s, k) => {
		const base = s.replace(/[0-5]$/, '');
		for (const t of [1, 2, 3, 4]) {
			const v = [...syl];
			v[k] = `${base}${t}`;
			const m = marked(v);
			if (!out.has(m)) {
				out.add(m);
				variants.push(m);
			}
		}
	});
	return shuffle([right, ...shuffle(variants, rng).slice(0, n - 1)], rng);
}

/** What a topic check asks of its `i`th word: meaning, listening and tones in turn. */
export const checkAsk = (i: number): Ask => (['meaning', 'listen', 'tones'] as const)[i % 3];

/** Session lengths per mode. */
export const SESSION_SIZE: Record<Mode, number> = { learn: 10, meaning: 10, listen: 10, tones: 10, cloze: 10, write: 5, match: 6, check: 10 };

/**
 * The words a session asks, from the words in scope. Flashcards start the
 * words not yet started, then the ones due soonest; the quizzes shuffle.
 */
export function pickWords(
	mode: Mode,
	scope: LearnWord[],
	cards: Record<string, { b: number; d: number }>,
	rng: Rng = Math.random
): LearnWord[] {
	const n = SESSION_SIZE[mode];
	if (mode === 'learn') {
		const fresh = scope.filter((w) => !cards[w.s]?.b);
		if (fresh.length) return fresh.slice(0, n);
		return [...scope].sort((a, b) => (cards[a.s]?.d ?? 0) - (cards[b.s]?.d ?? 0)).slice(0, n);
	}
	if (mode === 'write') {
		// Weakest first, so writing practice goes where it is needed.
		return shuffle(scope, rng)
			.sort((a, b) => (cards[a.s]?.b ?? 0) - (cards[b.s]?.b ?? 0))
			.slice(0, n);
	}
	if (mode === 'match') {
		// No two pairs that mean the same: a match round has one right partner per word.
		const out: LearnWord[] = [];
		const rest: LearnWord[] = [];
		for (const w of shuffle(scope, rng)) (out.some((o) => sameMeaning(o, w)) ? rest : out).push(w);
		return [...out, ...rest].slice(0, n);
	}
	return shuffle(scope, rng).slice(0, n);
}
