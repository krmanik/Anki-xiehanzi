/**
 * The practice session overlay: any page under /learn opens one with
 * `startSession`, and the /learn layout renders it.
 */

import { dueWords, weakWords } from './progress';
import { MODE_LABEL, pickWords, type Mode } from './quiz';
import { path, progress } from '$lib/learn/store.svelte';
import type { LearnWord, Topic } from './types';

export interface SessionSpec {
	mode: Mode;
	/** The words this session asks, in order. */
	words: LearnWord[];
	/** Distractor pool: usually the whole level. */
	pool: LearnWord[];
	/** Set for a topic check, so a pass is recorded against it. */
	topic?: Topic;
	/** Shown above the question. */
	label: string;
}

export const session = $state<{ spec: SessionSpec | null; run: number }>({ spec: null, run: 0 });

export function startSession(spec: SessionSpec) {
	if (!spec.words.length) return false;
	session.spec = spec;
	session.run++;
	return true;
}

export function endSession() {
	session.spec = null;
}


/** Where a practice session draws its words from. */
export type Scope = 'topic' | 'due' | 'learned' | 'weak';

function poolFor(level: string): LearnWord[] {
	return path.chapter(level)?.topics.flatMap((t) => t.words) ?? [];
}

/** Practise a topic in one mode. A check asks every word of a short topic, ten of a long one. */
export function practiseTopic(mode: Mode, topic: Topic): boolean {
	progress.setCurrent(topic.level, topic.index);
	return startSession({
		mode,
		words: pickWords(mode, topic.words, progress.data.cards),
		pool: poolFor(topic.level),
		topic: mode === 'check' ? topic : undefined,
		label: mode === 'check' ? `${topic.name} · check` : `${MODE_LABEL[mode]} · ${topic.name}`
	});
}

/** Practise across topics: due reviews, everything started, or the most-missed words. */
export function practiseScope(mode: Mode, scope: Exclude<Scope, 'topic'>): boolean {
	const cards = progress.data.cards;
	const keys = scope === 'due' ? dueWords(cards, Date.now()) : scope === 'weak' ? weakWords(cards) : Object.keys(cards).filter((s) => cards[s].b > 0);
	const words = keys.map((s) => path.word(s)).filter((w): w is NonNullable<typeof w> => !!w);
	if (!words.length) return false;
	// Due reviews keep their order (oldest first); flashcards would otherwise start "new" words first.
	const picked = scope === 'due' && mode === 'learn' ? words.slice(0, 20) : pickWords(mode === 'check' ? 'meaning' : mode, words, cards);
	return startSession({
		mode,
		words: picked,
		pool: poolFor(progress.data.current.level).concat(words),
		label: `${MODE_LABEL[mode]} · ${scope === 'due' ? 'due reviews' : scope === 'weak' ? 'weak words' : 'all studied words'}`
	});
}
