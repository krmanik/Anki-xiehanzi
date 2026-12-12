/**
 * Optional account sync for Learn progress: Google sign-in + one Firestore
 * document per learner (`users/{uid}`, field `p`: the gzipped compact form
 * from `wire.ts`, stored as bytes). Learning never needs
 * it; it only keeps devices in step.
 *
 * Firebase is imported on demand: a visitor who never signs in never
 * downloads it. A learner who did sign in is remembered by a flag, so the
 * next visit reconnects quietly.
 */

import { browser } from '$app/environment';
import { firebaseConfig, SYNC_READY } from './firebaseConfig';
import { progress } from './store.svelte';
import { dayKey } from './progress';
import { syncStep, syncWith, type SyncBackend } from './sync';
import { pack, unpack } from './wire';

const FLAG = 'xhz-sync';
/** Quiet time after the last answer before the account is updated (a session end pushes at once). */
const PUSH_AFTER_MS = 30_000;

export type CloudStatus = 'off' | 'connecting' | 'syncing' | 'synced' | 'offline' | 'error';

interface Account {
	name: string;
	email: string;
	photo: string | null;
}

type Sdk = Awaited<ReturnType<typeof loadSdk>>;

async function loadSdk() {
	const [app, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
	const fb = app.getApps()[0] ?? app.initializeApp(firebaseConfig);
	return { auth, fs, a: auth.getAuth(fb), db: fs.getFirestore(fb) };
}

class Cloud {
	user = $state<Account | null>(null);
	status = $state<CloudStatus>('off');
	/** Last good sync, epoch ms. */
	last = $state<number | null>(null);
	error = $state('');

	#sdk: Promise<Sdk> | null = null;
	#timer: ReturnType<typeof setTimeout> | undefined;
	#running: Promise<void> | null = null;
	#again = false;
	#wantPull = false;
	#watching = false;
	/** Last pull from the account, and the `t` of the last copy sent: most syncs then need one write and no read. */
	#lastPull: number | null = null;
	#pushedT: number | null = null;

	readonly ready = SYNC_READY;

	#load(): Promise<Sdk> {
		this.#sdk ??= loadSdk().catch((e) => {
			this.#sdk = null;
			throw e;
		});
		return this.#sdk;
	}

	#account(u: { displayName: string | null; email: string | null; photoURL: string | null }) {
		this.user = { name: u.displayName ?? u.email ?? 'You', email: u.email ?? '', photo: u.photoURL };
	}

	/** On page load: reconnect a learner who signed in before. */
	async resume() {
		if (!SYNC_READY || !browser || this.user || localStorage.getItem(FLAG) !== '1') return;
		this.status = 'connecting';
		try {
			const s = await this.#load();
			await s.a.authStateReady();
			if (!s.a.currentUser) {
				localStorage.removeItem(FLAG);
				this.status = 'off';
				return;
			}
			this.#account(s.a.currentUser);
			this.#watch();
			await this.syncNow();
		} catch (e) {
			this.#fail(e);
		}
	}

	async signIn() {
		if (!SYNC_READY) {
			this.status = 'error';
			this.error = 'Sync is not set up on this site yet.';
			return;
		}
		this.status = 'connecting';
		this.error = '';
		try {
			const s = await this.#load();
			const { user } = await s.auth.signInWithPopup(s.a, new s.auth.GoogleAuthProvider());
			localStorage.setItem(FLAG, '1');
			this.#account(user);
			this.#watch();
			await this.syncNow();
		} catch (e) {
			const code = (e as { code?: string }).code ?? '';
			if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') this.status = 'off';
			else this.#fail(e);
		}
	}

	/** Sends what is left, then signs out. Progress stays in this browser. */
	async signOut() {
		clearTimeout(this.#timer);
		try {
			await this.syncNow();
			const s = await this.#load();
			await s.auth.signOut(s.a);
		} finally {
			localStorage.removeItem(FLAG);
			progress.onSave = null;
			this.#lastPull = null;
			this.#pushedT = null;
			this.user = null;
			this.status = 'off';
			this.last = null;
		}
	}

	/**
	 * Brings the account up to date: a full pull–merge–push when the last pull
	 * is old (or `pull` asks for one and the limit allows), else a push of what
	 * changed, else nothing. Calls made while one runs fold into one follow-up.
	 */
	syncNow(pull = false): Promise<void> {
		if (!this.user) return Promise.resolve();
		if (pull) this.#wantPull = true;
		if (this.#running) {
			this.#again = true;
			return this.#running;
		}
		this.#running = this.#sync().finally(() => {
			this.#running = null;
			if (this.#again) {
				this.#again = false;
				void this.syncNow();
			}
		});
		return this.#running;
	}

	async #sync() {
		this.status = 'syncing';
		try {
			const s = await this.#load();
			const uid = s.a.currentUser?.uid;
			if (!uid) throw new Error('signed out');
			const ref = s.fs.doc(s.db, 'users', uid);
			const today = dayKey(new Date());
			const backend: SyncBackend = {
				pull: async () => {
					const snap = await s.fs.getDoc(ref);
					const p = snap.exists() ? snap.get('p') : null;
					return p instanceof s.fs.Bytes ? unpack(p.toUint8Array()) : null;
				},
				push: async (p) => {
					const bytes = s.fs.Bytes.fromUint8Array(await pack(p, today));
					await s.fs.setDoc(ref, { p: bytes, updated: s.fs.serverTimestamp() }, { merge: true });
				}
			};
			const local = $state.snapshot(progress.data);
			const step = syncStep({ now: Date.now(), lastPull: this.#lastPull, localT: local.t, pushedT: this.#pushedT, wantPull: this.#wantPull });
			this.#wantPull = false;
			if (step === 'push') {
				await backend.push(local);
				this.#pushedT = local.t;
			} else if (step === 'full') {
				const r = await syncWith(local, backend, today);
				this.#lastPull = Date.now();
				if (r.changed) {
					progress.data = r.merged;
					progress.persist();
				}
				this.#pushedT = r.merged.t;
			}
			this.status = 'synced';
			this.last = Date.now();
			this.error = '';
		} catch (e) {
			this.#fail(e);
		}
	}

	#fail(e: unknown) {
		const offline = browser && !navigator.onLine;
		this.status = offline ? 'offline' : 'error';
		this.error = offline ? '' : e instanceof Error ? e.message : String(e);
	}

	/** Push a little after each answer, when the tab is left, and when the connection returns; pull on return. */
	#watch() {
		progress.onSave = () => {
			clearTimeout(this.#timer);
			this.#timer = setTimeout(() => void this.syncNow(), PUSH_AFTER_MS);
		};
		if (this.#watching) return;
		this.#watching = true;
		document.addEventListener('visibilitychange', () => {
			if (!this.user) return;
			clearTimeout(this.#timer);
			// Leaving: send what changed. Coming back: another device may have studied.
			void this.syncNow(document.visibilityState === 'visible');
		});
		window.addEventListener('online', () => void this.syncNow());
	}
}

export const cloud = new Cloud();

/** "just now", "5 min ago", "3 h ago", or a date. */
export function syncedAgo(at: number, now = Date.now()): string {
	const s = Math.max(0, Math.round((now - at) / 1000));
	if (s < 45) return 'just now';
	if (s < 3600) return `${Math.round(s / 60)} min ago`;
	if (s < 86400) return `${Math.round(s / 3600)} h ago`;
	return new Date(at).toLocaleDateString('en', { month: 'short', day: 'numeric' });
}
