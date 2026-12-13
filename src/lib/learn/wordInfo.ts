/**
 * The extras a Learn card shows beside the word, from the HSK list entry:
 * coloured part-of-speech chips, a frequency band, measure words and the
 * traditional form. Pure, so the mapping is unit-tested.
 */

import { markNumberedPinyin } from '$lib/syllables';

/** A colour family, one per kind of word, so a chip is read by colour first. */
export type PosFamily = 'noun' | 'verb' | 'adj' | 'adv' | 'mw' | 'num' | 'pron' | 'time' | 'func';

const POS: Record<string, [string, PosFamily]> = {
	Noun: ['Noun', 'noun'],
	'Verbal Noun': ['Verb', 'verb'],
	'Proper Noun': ['Name', 'noun'],
	'Personal Name': ['Name', 'noun'],
	'Place Name': ['Place', 'noun'],
	'Place Word': ['Place', 'noun'],
	名: ['Noun', 'noun'],
	Verb: ['Verb', 'verb'],
	动: ['Verb', 'verb'],
	'动、名': ['Verb', 'verb'],
	Adjective: ['Adjective', 'adj'],
	'Nominal Adjective': ['Adjective', 'adj'],
	'Adverbial Adjective': ['Adjective', 'adj'],
	'Status Word': ['Adjective', 'adj'],
	'Distinction Word': ['Adjective', 'adj'],
	形: ['Adjective', 'adj'],
	Adverb: ['Adverb', 'adv'],
	副: ['Adverb', 'adv'],
	Classifier: ['Measure word', 'mw'],
	'Temporal Classifier': ['Measure word', 'mw'],
	'Verbal Classifier': ['Measure word', 'mw'],
	'Numeral-Classifier': ['Measure word', 'mw'],
	Numeral: ['Number', 'num'],
	Pronoun: ['Pronoun', 'pron'],
	'Time Word': ['Time', 'time'],
	'Time Morpheme': ['Time', 'time'],
	'Direction Word': ['Direction', 'time'],
	Particle: ['Particle', 'func'],
	'Modal Particle': ['Particle', 'func'],
	Preposition: ['Preposition', 'func'],
	Conjunction: ['Conjunction', 'func'],
	'Coordinating Conjunction': ['Conjunction', 'func'],
	Exclamation: ['Exclamation', 'func'],
	Onomatopoeia: ['Sound word', 'func'],
	'Fixed Expression': ['Expression', 'func'],
	Suffix: ['Suffix', 'func'],
	Morpheme: ['Word part', 'func']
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
		[100, 'Top 100'],
		[500, 'Top 500'],
		[1000, 'Top 1k'],
		[3000, 'Top 3k'],
		[10000, 'Top 10k']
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
