/**
 * One sync between this browser and the account's copy, whatever stores it.
 * Pure apart from the backend's two calls, so it is tested with a fake one.
 */

import { mergeProgress, sameProgress } from './merge';
import type { SavedProgress } from './saved';
import { sameOnWire } from './wire';

export interface SyncBackend {
	/** The account's copy, or null before the first sync (or if it cannot be read). */
	pull(): Promise<SavedProgress | null>;
	push(p: SavedProgress): Promise<void>;
}

export interface SyncResult {
	merged: SavedProgress;
	/** Whether the account's copy was updated. */
	pushed: boolean;
	/** Whether this browser's copy gained anything from the account. */
	changed: boolean;
}

/**
 * Pull, merge, and push back only what the account does not have yet. Compared
 * as the account stores it (`wire.ts`), so rounding there never causes a push.
 */
export async function syncWith(local: SavedProgress, backend: SyncBackend, today: string): Promise<SyncResult> {
	const remote = await backend.pull();
	const merged = remote ? mergeProgress(local, remote) : local;
	const pushed = !remote || !sameOnWire(merged, remote, today);
	if (pushed) await backend.push(merged);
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

/** A same-site path to return to after sign-in; anything else (another site, `//x`, `/\\x`) goes to Learn. */
export function safeNext(n: string): string {
	return /^\/(?![\/\\])[^\s]*$/.test(n) && !/[\\]/.test(n) ? n : '/learn';
}
