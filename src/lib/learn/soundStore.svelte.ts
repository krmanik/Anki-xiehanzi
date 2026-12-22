/** What the learner heard and said right, by tone pattern, saved in this browser. */
import type { ToneStats } from './sounds';

const KEY = 'xhz-sounds';
interface Saved {
	hear: ToneStats;
	say: ToneStats;
	/** Syllables in a drill word. */
	n?: 1 | 2;
}
class Sounds {
	data = $state<Saved>({ hear: {}, say: {} });
	load() {
		try {
			const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			if (d?.hear && d?.say) this.data = d;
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
	setLength(n: 1 | 2) {
		this.data.n = n;
		this.#save();
	}
	/** Counts fade (at most 20 kept), so progress shows. */
	record(kind: 'hear' | 'say', pattern: string, ok: boolean) {
		let [right, asked] = this.data[kind][pattern] ?? [0, 0];
		if (asked >= 20) [right, asked] = [(right * 19) / 20, 19];
		this.data[kind][pattern] = [right + (ok ? 1 : 0), asked + 1];
		this.#save();
	}
}
export const sounds = new Sounds();
