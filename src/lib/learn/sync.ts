/**
 * One sync between this browser and the account's copy, whatever stores it.
 * Pure apart from the backend's two calls, so it is tested with a fake one.
 */

import { mergeProgress, sameProgress } from './merge';
import { parseProgress, type SavedProgress } from './saved';

export interface SyncBackend {
	/** The account's copy as JSON, or null before the first sync. */
	pull(): Promise<string | null>;
	push(json: string): Promise<void>;
}

export interface SyncResult {
	merged: SavedProgress;
	/** Whether the account's copy was updated. */
	pushed: boolean;
	/** Whether this browser's copy gained anything from the account. */
	changed: boolean;
}

/** Pull, merge, and push back only what the account does not have yet. */
export async function syncWith(local: SavedProgress, backend: SyncBackend): Promise<SyncResult> {
	const raw = await backend.pull();
	let remote: SavedProgress | null = null;
	if (raw) {
		try {
			remote = parseProgress(JSON.parse(raw));
		} catch {
			remote = null;
		}
	}
	const merged = remote ? mergeProgress(local, remote) : local;
	const pushed = !remote || !sameProgress(merged, remote);
	if (pushed) await backend.push(JSON.stringify(merged));
	return { merged, pushed, changed: !sameProgress(merged, local) };
}

/** A pull this recent makes a push safe without pulling again first. */
export const FRESH_PULL_MS = 10 * 60_000;
/** Pulls on returning to the tab, at most this often. */
export const PULL_EVERY_MS = 5 * 60_000;

export type SyncStep = 'full' | 'push' | 'none';

/**
 * What a sync needs, so most syncs cost one small write and no read.
 * Pushing without a pull is safe: another device keeps its own copy, and its
 * next sync merges that back in.
 */
export function syncStep(opts: { now: number; lastPull: number | null; localT: number; pushedT: number | null; wantPull: boolean }): SyncStep {
	const { now, lastPull, localT, pushedT, wantPull } = opts;
	if (lastPull === null || (wantPull && now - lastPull >= PULL_EVERY_MS) || now - lastPull >= FRESH_PULL_MS) return 'full';
	return pushedT === localT ? 'none' : 'push';
}
