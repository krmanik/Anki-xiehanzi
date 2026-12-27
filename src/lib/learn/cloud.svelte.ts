/**
 * Optional account sync for Learn progress: Google or email sign-in + one Firestore
 * document per learner (`users/{uid}`, field `p`: the gzipped compact form
 * from `wire.ts`, stored as bytes). Learning never needs
 * it; it only keeps devices in step.
 *
 * Firebase is imported on demand: a visitor who never signs in never
 * downloads it. A learner who did sign in is remembered by a flag, so the
 * next visit reconnects quietly.
 */

import { browser } from '$app/environment';
import { base } from '$app/paths';
import { firebaseConfig, SYNC_READY } from './firebaseConfig';
import { progress } from './store.svelte';
import { dayKey } from './progress';
import { syncStep, syncWith, type SyncBackend } from './sync';
export { safeNext } from './sync';
import { pack, unpack } from './wire';
import { dateLocale, tr } from '../tr';

const FLAG = 'xhz-sync';
/** Quiet time after the last answer before the account is updated (a session end pushes at once). */
const PUSH_AFTER_MS = 30_000;

export type CloudStatus = 'off' | 'connecting' | 'syncing' | 'synced' | 'offline' | 'error';

interface Account {
	name: string;
	email: string;
	photo: string | null;
	/** Signed in with a password (deleting asks for it again) rather than Google. */
	password: boolean;
	/** When the account was made, epoch ms (null if unknown). */
	since: number | null;
}

type Sdk = Awaited<ReturnType<typeof loadSdk>>;

async function loadSdk() {
	const [app, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
	const fb = app.getApps()[0] ?? app.initializeApp(firebaseConfig);
	return { auth, fs, a: auth.getAuth(fb), db: fs.getFirestore(fb) };
}

/** A sign-in error, in words a learner can act on. */
export function authMessage(e: unknown): string {
	const code = (e as { code?: string }).code ?? '';
	const known: Record<string, string> = {
		'auth/invalid-credential': tr('Wrong email or password.'),
		'auth/wrong-password': tr('Wrong email or password.'),
		'auth/user-not-found': tr('No account with that email. Create one?'),
		'auth/email-already-in-use': tr('That email has an account. Sign in instead.'),
		'auth/weak-password': tr('Use at least 6 characters.'),
		'auth/invalid-email': tr('Check the email address.'),
		'auth/missing-password': tr('Type a password.'),
		'auth/too-many-requests': tr('Too many tries. Wait a minute.'),
		'auth/network-request-failed': tr('No connection. Try again.'),
		'auth/operation-not-allowed': tr('This sign-in is not turned on yet.'),
		'auth/popup-blocked': tr('The browser blocked the sign-in window. Allow pop-ups.'),
		'auth/unauthorized-domain': tr('Sign-in is not allowed on this site address yet.'),
		'permission-denied': tr('The account refused this copy. Sign out and in again.'),
		unavailable: tr('No connection. Will retry.')
	};
	return known[code] ?? (e instanceof Error ? e.message : String(e));
}

/** Where the emailed links' Continue button leads: back to Learn on this site. */
const backHere = () => ({ url: `${location.origin}${base}/learn` });

class Cloud {
	user = $state<Account | null>(null);
	status = $state<CloudStatus>('off');
	/** Last good sync, epoch ms. */
	last = $state<number | null>(null);
	error = $state('');
	/** Set while an email account waits for its confirmation link: the address it was sent to. */
	unconfirmed = $state('');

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

	#account(u: {
		displayName: string | null;
		email: string | null;
		photoURL: string | null;
		providerData?: { providerId: string }[];
		metadata?: { creationTime?: string };
	}) {
		const password = (u.providerData ?? []).some((p) => p.providerId === 'password');
		const made = u.metadata?.creationTime ? Date.parse(u.metadata.creationTime) : NaN;
		this.user = { name: u.displayName ?? u.email ?? tr('You'), email: u.email ?? '', photo: u.photoURL, password, since: Number.isNaN(made) ? null : made };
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

	/** Sign in with Google (a popup). */
	signIn(): Promise<void> {
		return this.#signInWith(async (s) => (await s.auth.signInWithPopup(s.a, new s.auth.GoogleAuthProvider())).user);
	}

	/** Sign in with email and password, or make the account first when `create`. */
	signInEmail(email: string, password: string, create = false): Promise<void> {
		return this.#signInWith(async (s) => {
			const go = create ? s.auth.createUserWithEmailAndPassword : s.auth.signInWithEmailAndPassword;
			const { user } = await go(s.a, email.trim(), password);
			if (create) await s.auth.sendEmailVerification(user, backHere());
			return user;
		});
	}

	/** Sends the confirmation link again. Resolves to a line to show. */
	async resendConfirmation(): Promise<string> {
		try {
			const s = await this.#load();
			if (!s.a.currentUser) return tr('Sign in first.');
			await s.auth.sendEmailVerification(s.a.currentUser, backHere());
			return tr('Sent. Check {email} (and spam).', { email: s.a.currentUser.email ?? '' });
		} catch (e) {
			return authMessage(e);
		}
	}

	/** Emails a reset link. Resolves to a line to show either way. */
	async resetPassword(email: string): Promise<string> {
		if (!email.trim()) return tr('Type your email first.');
		try {
			const s = await this.#load();
			await s.auth.sendPasswordResetEmail(s.a, email.trim(), backHere());
			return tr('Check your inbox for a reset link.');
		} catch (e) {
			return authMessage(e);
		}
	}

	async #signInWith(go: (s: Sdk) => Promise<{ displayName: string | null; email: string | null; photoURL: string | null }>) {
		if (!SYNC_READY) {
			this.status = 'error';
			this.error = tr('Sync is not set up on this site yet.');
			return;
		}
		this.status = 'connecting';
		this.error = '';
		try {
			const user = await go(await this.#load());
			localStorage.setItem(FLAG, '1');
			this.#account(user);
			this.#watch();
			await this.syncNow();
		} catch (e) {
			const code = (e as { code?: string }).code ?? '';
			if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') this.status = 'off';
			else {
				this.status = 'error';
				this.error = authMessage(e);
			}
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
			this.#forget();
		}
	}

	/**
	 * Deletes the account and its synced copy. Firebase wants a fresh sign-in
	 * for this, so it asks again first (the password, or the Google popup).
	 * Progress in this browser stays. Resolves to an error line, or '' when done.
	 */
	async deleteAccount(password = ''): Promise<string> {
		clearTimeout(this.#timer);
		progress.onSave = null;
		try {
			const s = await this.#load();
			const u = s.a.currentUser;
			if (!u) return tr('Sign in first.');
			if (this.user?.password) await s.auth.reauthenticateWithCredential(u, s.auth.EmailAuthProvider.credential(u.email ?? '', password));
			else await s.auth.reauthenticateWithPopup(u, new s.auth.GoogleAuthProvider());
			await s.fs.deleteDoc(s.fs.doc(s.db, 'users', u.uid));
			await s.auth.deleteUser(u);
			this.#forget();
			return '';
		} catch (e) {
			if (this.user) this.#watch();
			return authMessage(e);
		}
	}

	#forget() {
		localStorage.removeItem(FLAG);
		progress.onSave = null;
		this.#lastPull = null;
		this.#pushedT = null;
		this.user = null;
		this.status = 'off';
		this.last = null;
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
		// Off /learn the saved progress may not be read yet: merging into an empty copy would lose it.
		progress.load();
		try {
			const s = await this.#load();
			const u = s.a.currentUser;
			if (!u) throw new Error('signed out');
			const uid = u.uid;
			// Email accounts sync once confirmed (the rules refuse writes before): keeps bots out.
			if (!u.emailVerified) {
				await u.reload();
				if (!u.emailVerified) {
					this.status = 'error';
					this.unconfirmed = u.email ?? '';
					this.error = tr('Confirm your email to sync. Open the link we sent to {email}, then tap Sync now.', { email: u.email ?? '' });
					return;
				}
			}
			this.unconfirmed = '';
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
		this.error = offline ? '' : authMessage(e);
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
	if (s < 45) return tr('just now');
	if (s < 3600) return tr('{n} min ago', { n: Math.round(s / 60) });
	if (s < 86400) return tr('{n} h ago', { n: Math.round(s / 3600) });
	return new Date(at).toLocaleDateString(dateLocale() ?? 'en', { month: 'short', day: 'numeric' });
}
