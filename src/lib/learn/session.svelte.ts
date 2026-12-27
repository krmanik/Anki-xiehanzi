/**
 * The practice session overlay: any page under /learn opens one with
 * `startSession`, and the /learn layout renders it.
 */

import { dayKey, dueWords, todayPlan, topicStats, topicStatus, weakWords } from './progress';
import { MODE_LABEL, pickWords, type Mode } from './quiz';
import { path, progress } from '$lib/learn/store.svelte';
import { examples } from './examples.svelte';
import { cloud } from './cloud.svelte';
import { topicKey, type LearnWord, type Topic } from './types';
import { tr, trn } from '../tr';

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
	/** The step after this one, worked out when the session ends; none means "Done" only. */
	then?: () => NextStep | null;
}

/** A one-tap follow-up on the result screen, so the learner never has to go back and pick. */
export interface NextStep {
	label: string;
	run: () => boolean;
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
	// Send the session's answers now rather than after the quiet time.
	void cloud.syncNow();
}


/** Where a practice session draws its words from. */
export type Scope = 'topic' | 'due' | 'learned' | 'weak';

function poolFor(level: string): LearnWord[] {
	return path.chapter(level)?.topics.flatMap((t) => t.words) ?? [];
}

/**
 * What comes after practising a topic: more new words while it has some, then
 * its check, then the next topic. Quizzes offer another round.
 */
export function nextStep(mode: Mode, topic: Topic): NextStep | null {
	const st = topicStats(topic.words, progress.data.cards);
	const status = topicStatus(st, progress.data.checks[topicKey(topic)]);
	if (mode !== 'learn' && mode !== 'check') return { label: tr('Another round'), run: () => practiseTopic(mode, topic) };
	if (mode === 'check' && status !== 'done') return { label: tr('Try the check again'), run: () => practiseTopic('check', topic) };
	if (st.fresh) return { label: trn(Math.min(10, st.fresh), 'Learn {n} more word', 'Learn {n} more words'), run: () => practiseTopic('learn', topic) };
	if (status !== 'done') return { label: tr('Take the topic check'), run: () => practiseTopic('check', topic) };
	const next = path.topic(topic.level, topic.index + 1) ?? path.topic(String(Number(topic.level) + 1), 0);
	return next ? { label: tr('Next: {name}', { name: tr(next.name) }), run: () => practiseTopic('learn', next) } : null;
}

/**
 * Today's one session: the due reviews (capped), then new words from the
 * topic in progress. `todayPlan` decides how many of each.
 */
export function practiseToday(topic: Topic | undefined): boolean {
	const cards = progress.data.cards;
	const plan = todayPlan(cards, topic?.words ?? [], Date.now(), progress.data.started[dayKey(new Date())] ?? 0, progress.data.prefs.newPerDay);
	const reviews = plan.reviews.map((s) => path.word(s)).filter((w): w is NonNullable<typeof w> => !!w);
	const words = [...reviews, ...plan.fresh];
	if (!words.length) return false;
	if (topic && plan.fresh.length) progress.setCurrent(topic.level, topic.index);
	return startSession({
		mode: 'learn',
		words,
		pool: poolFor(topic?.level ?? progress.data.current.level).concat(reviews),
		label: tr('Today'),
		then: () => (topic ? nextStep('learn', topic) : null)
	});
}

/**
 * Fill-the-gap needs each word's sentence: load the levels, keep the words
 * that have one, then start. Returns false only when none could have one.
 */
function startCloze(words: LearnWord[], start: (withSentence: LearnWord[]) => boolean): boolean {
	if (!words.length) return false;
	void examples.ensure(words.map((w) => w.level)).then(() => {
		start(words.filter((w) => examples.of(w.s, w.level).length));
	});
	return true;
}

/** Practise a topic in one mode. A check asks every word of a short topic, ten of a long one. */
export function practiseTopic(mode: Mode, topic: Topic): boolean {
	progress.setCurrent(topic.level, topic.index);
	if (mode === 'cloze')
		return startCloze(topic.words, (words) =>
			startSession({
				mode,
				words: pickWords(mode, words, progress.data.cards),
				pool: poolFor(topic.level),
				label: `${tr(topic.name)} · ${tr(MODE_LABEL[mode])}`,
				then: () => nextStep(mode, topic)
			})
		);
	return startSession({
		mode,
		words: pickWords(mode, topic.words, progress.data.cards),
		pool: poolFor(topic.level),
		topic: mode === 'check' ? topic : undefined,
		label: `${tr(topic.name)} · ${tr(MODE_LABEL[mode])}`,
		then: () => nextStep(mode, topic)
	});
}

/** Practise across topics: due reviews, everything started, or the most-missed words. */
export function practiseScope(mode: Mode, scope: Exclude<Scope, 'topic'>): boolean {
	const cards = progress.data.cards;
	const keys = scope === 'due' ? dueWords(cards, Date.now()) : scope === 'weak' ? weakWords(cards) : Object.keys(cards).filter((s) => cards[s].b > 0);
	const words = keys.map((s) => path.word(s)).filter((w): w is NonNullable<typeof w> => !!w);
	if (!words.length) return false;
	if (mode === 'cloze')
		return startCloze(words, (ws) =>
			startSession({
				mode,
				words: pickWords(mode, ws, cards),
				pool: poolFor(progress.data.current.level).concat(ws),
				label: `${tr(MODE_LABEL[mode])} · ${scope === 'due' ? tr('due reviews') : scope === 'weak' ? tr('weak words') : tr('all studied words')}`,
				then: () => ({ label: tr('Another round'), run: () => practiseScope(mode, scope) })
			})
		);
	// Due reviews keep their order (oldest first); flashcards would otherwise start "new" words first.
	const picked = scope === 'due' && mode === 'learn' ? words.slice(0, 20) : pickWords(mode === 'check' ? 'meaning' : mode, words, cards);
	return startSession({
		mode,
		words: picked,
		pool: poolFor(progress.data.current.level).concat(words),
		label: `${tr(MODE_LABEL[mode])} · ${scope === 'due' ? tr('due reviews') : scope === 'weak' ? tr('weak words') : tr('all studied words')}`,
		then: () => (scope === 'due' ? null : { label: tr('Another round'), run: () => practiseScope(mode, scope) })
	});
}
