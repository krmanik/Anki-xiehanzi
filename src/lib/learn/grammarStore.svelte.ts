/** The grammar points and which ones were practised, saved in this browser. */
import { base } from '$app/paths';
import { pointId, type GrammarPoint } from './grammar';

const KEY = 'xhz-grammar';

class Grammar {
	points = $state.raw<GrammarPoint[] | null>(null);
	failed = $state(false);
	/** Point id → best share of right answers, 0–100. */
	best = $state<Record<string, number>>({});
	#loaded = false;

	async load() {
		if (!this.#loaded && typeof localStorage !== 'undefined') {
			this.#loaded = true;
			try {
				this.best = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
			} catch {
				// unreadable: start clean
			}
		}
		if (this.points) return;
		this.failed = false;
		try {
			const r = await fetch(`${base}/data/learn/grammar.json`);
			if (!r.ok) throw new Error(`${r.status}`);
			this.points = await r.json();
		} catch {
			this.failed = true;
		}
	}
	record(p: GrammarPoint, right: number, total: number) {
		const id = pointId(p);
		this.best[id] = Math.max(this.best[id] ?? 0, Math.round((right / total) * 100));
		try {
			localStorage.setItem(KEY, JSON.stringify($state.snapshot(this.best)));
		} catch {
			// private mode: lasts for this visit
		}
	}
	/** Practised with at most one miss in five. */
	done = (p: GrammarPoint): boolean => (this.best[pointId(p)] ?? 0) >= 80;
}
export const grammar = new Grammar();
