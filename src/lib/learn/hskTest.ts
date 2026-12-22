/**
 * HSK test papers: the shape of `static/data/tests/<id>/paper.json` (built by
 * `scripts/build_hsk_tests.py`), scoring and the exam clock. Pure.
 */

/** Words as `hanzi|pinyin`, split by spaces; punctuation has no pinyin; `＿＿` is a gap. */
export type Zh = string;
export interface TestOption {
	img?: string;
	zh?: Zh;
}
export interface TestQuestion {
	/** Its number in the paper; 0 is the part's example. */
	n: number;
	/** The right option's letter. */
	answer: string;
	/** Own options; a `match` part's questions share the part's bank. */
	options?: TestOption[];
	/** Printed lines. */
	text?: Zh[];
	/** `text` is a dialogue: lines alternate A and B. */
	dialogue?: boolean;
	/** The printed question under the text. */
	ask?: Zh;
	/** What the recording says. */
	script?: Zh[];
	/** Where it is in the recording, in seconds. */
	at?: [number, number];
}
export interface TestPart {
	section: number;
	kind: 'choice' | 'match';
	ask: string;
	bank?: TestOption[];
	example: TestQuestion;
	questions: TestQuestion[];
}
export interface TestSection {
	title: string;
	/** The exam's recording: where it starts and ends. */
	audio?: [number, number];
	/** Seconds to check answers after the recording. */
	spare?: number;
	minutes?: number;
}
export interface TestPaper {
	id: string;
	level: string;
	title: string;
	audio: string;
	sections: TestSection[];
	parts: TestPart[];
}
/** Exam: the real clock, the recording once, no hints. Test: no clock, replay, answers checked at once. */
export type TestMode = 'exam' | 'test';
export type Answers = Record<number, string>;

export const PAPERS = [{ id: 'hsk1-sample', level: '1', title: 'Official sample paper', questions: 40, minutes: 35, parts: 'Listening 20 · Reading 20' }];

export const letter = (i: number): string => 'ABCDEFGH'[i];

export interface Token {
	/** Hanzi, punctuation, or `＿＿` for a gap. */
	t: string;
	/** Pinyin, when it is a word. */
	y?: string;
}
export function tokens(zh: Zh): Token[] {
	return zh
		.split(' ')
		.filter(Boolean)
		.map((w) => {
			const [t, y] = w.split('|');
			return y ? { t, y } : { t };
		});
}
/** The plain hanzi of a line. */
export const plain = (zh: Zh): string => tokens(zh).map((w) => w.t).join('');

export const optionsOf = (part: TestPart, q: TestQuestion): TestOption[] => q.options ?? part.bank ?? [];

export interface Placed {
	q: TestQuestion;
	part: TestPart;
	partIndex: number;
}
/** Every question in order with its part; `only` keeps those numbers (retry the missed ones). */
export function questionsOf(paper: TestPaper, only?: number[]): Placed[] {
	return paper.parts.flatMap((part, partIndex) => part.questions.map((q) => ({ q, part, partIndex }))).filter((p) => !only || only.includes(p.q.n));
}

export interface PartScore {
	right: number;
	total: number;
}
export interface TestScore extends PartScore {
	sections: PartScore[];
	parts: PartScore[];
	missed: number[];
}
export function scoreTest(paper: TestPaper, answers: Answers, only?: number[]): TestScore {
	const zero = () => ({ right: 0, total: 0 });
	const out: TestScore = { ...zero(), sections: paper.sections.map(zero), parts: paper.parts.map(zero), missed: [] };
	for (const { q, part, partIndex } of questionsOf(paper, only)) {
		const ok = answers[q.n] === q.answer;
		for (const s of [out, out.sections[part.section], out.parts[partIndex]]) {
			s.total++;
			if (ok) s.right++;
		}
		if (!ok) out.missed.push(q.n);
	}
	return out;
}

/** The question the recording is on at `t` seconds, or null between parts. */
export function questionAt(paper: TestPaper, t: number): number | null {
	let on: number | null = null;
	for (const { q } of questionsOf(paper)) if (q.at && t >= q.at[0] - 0.5) on = q.n;
	return on;
}
/** The part to show at `t` seconds: a part opens once the last one's final gap is over. */
export function partAt(paper: TestPaper, t: number): number {
	let on = 0;
	paper.parts.forEach((p, i) => {
		const before = paper.parts[i - 1]?.questions.at(-1)?.at;
		if (before && p.questions[0].at && t >= before[1] + 9) on = i;
	});
	return on;
}

/** Words of a question a learner would review: the path's words in it, once each. */
export function wordsIn(part: TestPart, q: TestQuestion): string[] {
	const right = optionsOf(part, q)['ABCDEFGH'.indexOf(q.answer)];
	const lines = [...(q.script ?? []), ...(q.text ?? []), ...(q.ask ? [q.ask] : []), ...(right?.zh ? [right.zh] : [])];
	return [...new Set(lines.flatMap((l) => tokens(l).filter((w) => w.y).map((w) => w.t)))];
}

/** 1:05, 12:00 */
export function clock(seconds: number): string {
	const s = Math.max(0, Math.ceil(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
