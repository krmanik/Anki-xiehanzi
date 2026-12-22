/** HSK test results and the attempt in progress, saved in this browser. */
import { base } from '$app/paths';
import type { Answers, TestMode, TestPaper } from './hskTest';

export interface Attempt {
	answers: Answers;
	/** Exam: the section, the recording's position and the seconds left once it is over. */
	section: number;
	audio: number;
	left: number | null;
	/** Test: the question it was on. */
	at: number;
}
export interface Result {
	right: number;
	total: number;
	/** When, in ms. */
	t: number;
}
interface Saved {
	results: Record<string, { last: Result; best: Result }>;
	open: Record<string, Attempt>;
	/** The level test's last answer: a level, or "done" when every level is known. */
	level?: { start: string; t: number };
	/** The mode picked last on the list. */
	mode?: TestMode;
}
const KEY = 'xhz-hsk-tests';
const key = (id: string, mode: TestMode) => `${id}:${mode}`;

class HskTests {
	data = $state<Saved>({ results: {}, open: {} });
	loaded = false;

	load() {
		if (this.loaded || typeof localStorage === 'undefined') return;
		this.loaded = true;
		try {
			const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			if (d?.results && d?.open) this.data = d;
		} catch {
			// unreadable: start clean
		}
	}
	#save() {
		try {
			localStorage.setItem(KEY, JSON.stringify($state.snapshot(this.data)));
		} catch {
			// private mode: lasts for this visit
		}
	}
	result = (id: string, mode: TestMode) => this.data.results[key(id, mode)];
	attempt = (id: string, mode: TestMode): Attempt | undefined => this.data.open[key(id, mode)];

	keep(id: string, mode: TestMode, a: Attempt) {
		this.data.open[key(id, mode)] = a;
		this.#save();
	}
	drop(id: string, mode: TestMode) {
		delete this.data.open[key(id, mode)];
		this.#save();
	}
	setMode(mode: TestMode) {
		this.data.mode = mode;
		this.#save();
	}
	saveLevel(start: string) {
		this.data.level = { start, t: Date.now() };
		this.#save();
	}
	finish(id: string, mode: TestMode, right: number, total: number, t = Date.now()) {
		const r = { right, total, t };
		const best = this.result(id, mode)?.best;
		this.data.results[key(id, mode)] = { last: r, best: best && best.right >= right ? best : r };
		delete this.data.open[key(id, mode)];
		this.#save();
	}
}
export const hskTests = new HskTests();

const papers = new Map<string, Promise<TestPaper>>();
export function loadPaper(id: string): Promise<TestPaper> {
	let p = papers.get(id);
	if (!p) {
		p = fetch(`${base}/data/tests/${id}/paper.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`paper ${r.status}`))));
		p.catch(() => papers.delete(id));
		papers.set(id, p);
	}
	return p;
}
