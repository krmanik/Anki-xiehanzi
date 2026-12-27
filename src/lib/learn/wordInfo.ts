/**
 * The extras a Learn card shows beside the word, from the HSK list entry:
 * coloured part-of-speech chips, a frequency band, measure words and the
 * traditional form. Pure, so the mapping is unit-tested.
 */

import { markNumberedPinyin } from '$lib/syllables';
import { msg } from '../tr';

/** A colour family, one per kind of word, so a chip is read by colour first. */
export type PosFamily = 'noun' | 'verb' | 'adj' | 'adv' | 'mw' | 'num' | 'pron' | 'time' | 'func';

const POS: Record<string, [string, PosFamily]> = {
	Noun: [msg('Noun'), 'noun'],
	'Verbal Noun': [msg('Verb'), 'verb'],
	'Proper Noun': [msg('Name'), 'noun'],
	'Personal Name': [msg('Name'), 'noun'],
	'Place Name': [msg('Place'), 'noun'],
	'Place Word': [msg('Place'), 'noun'],
	名: [msg('Noun'), 'noun'],
	Verb: [msg('Verb'), 'verb'],
	动: [msg('Verb'), 'verb'],
	'动、名': [msg('Verb'), 'verb'],
	Adjective: [msg('Adjective'), 'adj'],
	'Nominal Adjective': [msg('Adjective'), 'adj'],
	'Adverbial Adjective': [msg('Adjective'), 'adj'],
	'Status Word': [msg('Adjective'), 'adj'],
	'Distinction Word': [msg('Adjective'), 'adj'],
	形: [msg('Adjective'), 'adj'],
	Adverb: [msg('Adverb'), 'adv'],
	副: [msg('Adverb'), 'adv'],
	Classifier: [msg('Measure word'), 'mw'],
	'Temporal Classifier': [msg('Measure word'), 'mw'],
	'Verbal Classifier': [msg('Measure word'), 'mw'],
	'Numeral-Classifier': [msg('Measure word'), 'mw'],
	Numeral: [msg('Number'), 'num'],
	Pronoun: [msg('Pronoun'), 'pron'],
	'Time Word': [msg('Time'), 'time'],
	'Time Morpheme': [msg('Time'), 'time'],
	'Direction Word': [msg('Direction'), 'time'],
	Particle: [msg('Particle'), 'func'],
	'Modal Particle': [msg('Particle'), 'func'],
	Preposition: [msg('Preposition'), 'func'],
	Conjunction: [msg('Conjunction'), 'func'],
	'Coordinating Conjunction': [msg('Conjunction'), 'func'],
	Exclamation: [msg('Exclamation'), 'func'],
	Onomatopoeia: [msg('Sound word'), 'func'],
	'Fixed Expression': [msg('Expression'), 'func'],
	Suffix: [msg('Suffix'), 'func'],
	Morpheme: [msg('Word part'), 'func']
};

export interface Chip {
	label: string;
	family: PosFamily;
}

/** Up to three part-of-speech chips, in list order, one per label. */
export function posChips(pos: string[] | undefined): Chip[] {
	const out: Chip[] = [];
	for (const p of pos ?? []) {
		const hit = POS[p];
		if (hit && !out.some((c) => c.label === hit[0])) out.push({ label: hit[0], family: hit[1] });
	}
	return out.slice(0, 3);
}

/** "Top 500", "Top 3k": how common the word is, from its frequency rank. */
export function frequencyChip(rank: number | undefined): string {
	if (!rank) return '';
	for (const [top, label] of [
		[100, msg('Top 100')],
		[500, msg('Top 500')],
		[1000, msg('Top 1k')],
		[3000, msg('Top 3k')],
		[10000, msg('Top 10k')]
	] as const)
		if (rank <= top) return label;
	return '';
}

/** A CEDICT classifier ("個|个[ge4]", "位[wei4]") as simplified hanzi and tone-marked pinyin. */
export function measureWord(raw: string): { s: string; y: string } | null {
	const m = /^([^[|]+)(?:\|([^[]+))?\[([^\]]+)\]$/.exec(raw.trim());
	if (!m) return null;
	return { s: m[2] ?? m[1], y: markNumberedPinyin(m[3]) };
}

/**
 * A CEDICT definition as a short list of plain senses: pinyin brackets and
 * traditional|simplified pairs cleaned out, classifier lists and "also pr."
 * notes dropped (the chips and readings show those), repeats removed.
 */
export function senses(m: string, max = 6): string[] {
	const out: string[] = [];
	for (let raw of m.split(/;\s*/)) {
		if (/^\s*(CL:|also pr\.)/i.test(raw)) continue;
		raw = raw
			.replace(/\[[a-zü:0-9 ,]+\]/gi, '')
			.replace(/[^\s|()]+\|([^\s|,;()]+)/g, '$1')
			.replace(/^\(bound form\)\s*/i, '')
			.replace(/\s{2,}/g, ' ')
			.trim();
		if (!raw) continue;
		if (!out.some((s) => s.toLowerCase() === raw.toLowerCase())) out.push(raw);
	}
	return out.slice(0, max);
}

/** "一个人": a measure word put to use, for nouns; empty when it would read oddly. */
export function measurePhrase(mw: string, word: string, pos: string[] | undefined): string {
	return posChips(pos).some((c) => c.family === 'noun') ? `一${mw}${word}` : '';
}
