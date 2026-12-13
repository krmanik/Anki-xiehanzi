/** Loads a level's example sentences once, on demand; shared by every Learn page. */

import { base } from '$app/paths';
import { SENTENCES_LIVE, type Example, type ExampleFile } from './examples';

class Examples {
	#files = $state.raw<Record<string, ExampleFile>>({});
	#loading = new Map<string, Promise<void>>();

	ensure(levels: Iterable<string>): Promise<void> {
		if (!SENTENCES_LIVE) return Promise.resolve();
		const jobs = [...new Set(levels)].map((lv) => {
			if (this.#files[lv]) return Promise.resolve();
			let job = this.#loading.get(lv);
			if (!job) {
				job = fetch(`${base}/data/learn/sentences-${lv}.json`)
					.then((r) => (r.ok ? (r.json() as Promise<ExampleFile>) : {}))
					.then((file) => {
						this.#files = { ...this.#files, [lv]: file };
					})
					.catch(() => {
						// Offline: cards simply show no sentence; a later call tries again.
						this.#loading.delete(lv);
					});
				this.#loading.set(lv, job);
			}
			return job;
		});
		return Promise.all(jobs).then(() => {});
	}

	/** The word's sentences, easiest first; empty until its level has loaded. */
	of(word: string, level: string): Example[] {
		if (!SENTENCES_LIVE) return [];
		return this.#files[level]?.[word] ?? [];
	}
}

export const examples = new Examples();
