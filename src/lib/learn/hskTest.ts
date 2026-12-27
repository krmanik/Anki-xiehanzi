/**
 * HSK test papers: the shape of `static/data/tests/<id>/paper.json` (built by
 * `scripts/build_hsk_tests.py`), scoring and the exam clock. Pure.
 */
import { msg } from '../tr';

/** Words as `hanzi|pinyin`, split by spaces; punctuation has no pinyin; `＿＿` is a gap. */
export type Zh = string;
export interface TestOption {
	img?: string;
	zh?: Zh;
}
export interface TestQuestion {
	/** Its number in the paper; 0 is the part's example. */
	n: number;
	/** The right option's letter; the model answer when it is typed or written. */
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
	/** Several questions on one dialogue: its index in the paper's `clips`. */
	clip?: number;
	/** The answer is typed; any of these counts. */
	accept?: string[];
	/** A sentence or an essay: at least this many characters, never scored. */
	write?: number;
	/** Spoken: at most this many seconds, never scored. */
	speak?: number;
	/** When to speak, in the exam's recording: it records by itself then. */
	say?: [number, number];
	/** English to put into Chinese. */
	en?: string;
	/** Pictures the question prints. */
	pics?: string[];
	/** Words worth reviewing, where the lines carry no pinyin. */
	words?: string[];
}
export interface TestPart {
	section: number;
	kind: 'choice' | 'match';
	ask: string;
	bank?: TestOption[];
	/** What its questions are about; `＿36＿` is a numbered gap, `_x_` is underlined. */
	passage?: Zh[];
	example?: TestQuestion;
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
	/** One screen each in the exam: a passage or a run of questions of one kind. */
	parts: TestPart[];
	/** Dialogues that several questions share. */
	clips?: { at: [number, number]; script: Zh[] }[];
}
/** Exam: the real clock, the recording once, no hints. Test: no clock, replay, answers checked at once. */
export type TestMode = 'exam' | 'test';
export type Answers = Record<number, string>;

/** `skills`: the first letter of each section (listening, reading, writing, translation, speaking). */
export const PAPERS = [
	{ id: 'hsk1-sample', level: '1', title: msg('Official sample paper'), questions: 40, minutes: 35, skills: 'LR' },
	{ id: 'hsk2-sample', level: '2', title: msg('Official sample paper'), questions: 60, minutes: 55, skills: 'LRW' },
	{ id: 'hsk3-sample', level: '3', title: msg('Official sample paper'), questions: 70, minutes: 78, skills: 'LRW' },
	{ id: 'hsk4-sample', level: '4', title: msg('Official sample paper'), questions: 70, minutes: 80, skills: 'LRW' },
	{ id: 'hsk5-sample', level: '5', title: msg('Official sample paper'), questions: 72, minutes: 105, skills: 'LRW' },
	{ id: 'hsk6-sample', level: '6', title: msg('Official sample paper'), questions: 82, minutes: 120, skills: 'LRW' },
	{ id: 'hsk7-9-sample', level: '7-9', title: msg('Official sample paper'), questions: 91, minutes: 200, skills: 'LRWTS' },
	{ id: 'hsk3-speaking', level: '3', title: msg('Speaking'), questions: 15, minutes: 15, skills: 'S' },
	{ id: 'hsk4-speaking', level: '4', title: msg('Speaking'), questions: 5, minutes: 20, skills: 'S' },
	{ id: 'hsk5-speaking', level: '5', title: msg('Speaking'), questions: 5, minutes: 23, skills: 'S' },
	{ id: 'hsk6-speaking', level: '6', title: msg('Speaking'), questions: 5, minutes: 23, skills: 'S' }
];
/** The papers of each level: the main one, then its separate speaking paper. */
export const LEVEL_PAPERS = [...new Set(PAPERS.map((p) => p.level))].map((level) => ({ level, papers: PAPERS.filter((p) => p.level === level) }));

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

/** `6–10`, the numbers a part covers. */
export const rangeOf = (part: TestPart): string => {
	const [a, b] = [part.questions[0].n, part.questions.at(-1)!.n];
	return a === b ? `${a}` : `${a}–${b}`;
};

/** Marks a typed answer the learner compared with the model answer and counted as right. */
export const COUNTED = '✓';
const bare = (s: string) => s.normalize('NFKC').replace(/[\s\p{P}]/gu, '').toLowerCase();
export function isRight(q: TestQuestion, a: string | undefined): boolean {
	if (!a) return false;
	if (q.accept) return a.endsWith(COUNTED) || q.accept.some((x) => bare(x) === bare(a));
	return a === q.answer;
}
/** An essay, a sentence or a talk nobody can mark here. */
export const isOpen = (q: TestQuestion): boolean => q.write !== undefined || q.speak !== undefined;
/** A question with something to hear; a talk's stretch of recording may be only the time to prepare. */
export const isHeard = (q: TestQuestion): boolean => !!q.at && !(q.speak && !q.script);
/** Stands for a spoken answer: the voice itself is not kept. */
export const SPOKEN = 'spoken';

export interface PartScore {
	right: number;
	total: number;
}
export interface TestScore extends PartScore {
	sections: PartScore[];
	parts: PartScore[];
	missed: number[];
	/** Written answers, not scored. */
	open: number;
}
export function scoreTest(paper: TestPaper, answers: Answers, only?: number[]): TestScore {
	const zero = () => ({ right: 0, total: 0 });
	const out: TestScore = { ...zero(), sections: paper.sections.map(zero), parts: paper.parts.map(zero), missed: [], open: 0 };
	for (const { q, part, partIndex } of questionsOf(paper, only)) {
		if (isOpen(q)) {
			out.open++;
			continue;
		}
		const ok = isRight(q, answers[q.n]);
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
		const at = p.questions[0].at;
		const before = paper.parts[i - 1];
		// The first part of a section with its own stretch of recording (HSK 7–9: listening, then speaking).
		if (at && before && before.section !== p.section) {
			if (t >= paper.sections[p.section].audio![0]) on = i;
			return;
		}
		const last = before?.questions.at(-1);
		if (!last?.at || !at) return;
		if (t >= (last.say ? Math.min(last.say[1], at[0]) : Math.min(last.at[1] + 9, at[0] - 1))) on = i;
	});
	return on;
}

/** Words of a question a learner would review: the path's words in it, once each. */
export function wordsIn(part: TestPart, q: TestQuestion): string[] {
	if (q.words) return q.words;
	const right = optionsOf(part, q)['ABCDEFGH'.indexOf(q.answer)];
	const lines = [...(q.script ?? []), ...(q.text ?? []), ...(q.ask ? [q.ask] : []), ...(right?.zh ? [right.zh] : [])];
	return [...new Set(lines.flatMap((l) => tokens(l).filter((w) => w.y).map((w) => w.t)))];
}

/** 1:05, 12:00 */
export function clock(seconds: number): string {
	const s = Math.max(0, Math.ceil(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
