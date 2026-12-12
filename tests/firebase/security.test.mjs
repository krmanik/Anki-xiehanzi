/**
 * Security tests for Learn sync: Firestore rules and the sign-up / confirm /
 * delete flows, against the Firebase emulators (a demo project: nothing real
 * is touched). Run with `npm run test:firebase` (needs Java).
 *
 * Part 1 checks the rules one request at a time, as any client could send it.
 * Part 2 drives the real Firebase SDK the way the site does.
 */

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { initializeApp } from 'firebase/app';
import * as A from 'firebase/auth';
import { Bytes, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';

const PROJECT = 'demo-xhz';
const AUTH = 'http://127.0.0.1:9099';
const bytes = (n = 64) => Bytes.fromUint8Array(new Uint8Array(n).fill(7));
const good = () => ({ p: bytes(), updated: serverTimestamp() });

let env;
before(async () => {
	env = await initializeTestEnvironment({
		projectId: PROJECT,
		firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 }
	});
});
after(() => env?.cleanup());

describe('rules', () => {
	const as = (uid, verified = true) => env.authenticatedContext(uid, { email: `${uid}@x.test`, email_verified: verified }).firestore();
	const seed = (uid, data = { p: bytes(), updated: Timestamp.now() }) =>
		env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users', uid), data));

	before(async () => {
		await env.clearFirestore();
		await seed('bob');
	});

	it('a visitor who is not signed in can do nothing', async () => {
		const db = env.unauthenticatedContext().firestore();
		await assertFails(getDoc(doc(db, 'users', 'bob')));
		await assertFails(setDoc(doc(db, 'users', 'bob'), good()));
		await assertFails(deleteDoc(doc(db, 'users', 'bob')));
	});

	it('a confirmed learner reads, writes and deletes their own copy', async () => {
		const db = as('alice');
		await assertSucceeds(setDoc(doc(db, 'users', 'alice'), good()));
		await assertSucceeds(getDoc(doc(db, 'users', 'alice')));
		await assertSucceeds(setDoc(doc(db, 'users', 'alice'), good(), { merge: true }));
		await assertSucceeds(deleteDoc(doc(db, 'users', 'alice')));
	});

	it('nobody touches another learner\'s copy', async () => {
		const db = as('mallory');
		await assertFails(getDoc(doc(db, 'users', 'bob')));
		await assertFails(setDoc(doc(db, 'users', 'bob'), good()));
		await assertFails(setDoc(doc(db, 'users', 'bob'), good(), { merge: true }));
		await assertFails(deleteDoc(doc(db, 'users', 'bob')));
		await assertFails(setDoc(doc(db, 'users', 'new-victim'), good()));
	});

	it('nobody lists the learners', async () => {
		await assertFails(getDocs(collection(as('mallory'), 'users')));
	});

	it('an unconfirmed email account cannot write (bots stay out), but reads its own', async () => {
		const db = as('unconfirmed', false);
		await assertFails(setDoc(doc(db, 'users', 'unconfirmed'), good()));
		await assertSucceeds(getDoc(doc(db, 'users', 'unconfirmed')));
	});

	it('a learner cannot store anything but the packed copy', async () => {
		const ref = doc(as('alice'), 'users', 'alice');
		await assertFails(setDoc(ref, { ...good(), plan: 'premium' }));
		await assertFails(setDoc(ref, { p: 'a string', updated: serverTimestamp() }));
		await assertFails(setDoc(ref, { p: bytes(200_000), updated: serverTimestamp() }));
		await assertFails(setDoc(ref, { p: bytes() }));
		await assertFails(setDoc(ref, { p: bytes(), updated: Timestamp.fromMillis(0) }));
		await assertSucceeds(setDoc(ref, { p: bytes(199_000), updated: serverTimestamp() }));
	});

	it('a learner cannot give themselves a server-only field', async () => {
		await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users', 'carol'), { p: bytes(), updated: Timestamp.now(), plan: 'free' }));
		const ref = doc(as('carol'), 'users', 'carol');
		await assertFails(setDoc(ref, { plan: 'premium', updated: serverTimestamp() }, { merge: true }));
		await assertSucceeds(setDoc(ref, good(), { merge: true }));
	});

	it('everything outside users/{uid} is closed', async () => {
		const db = as('alice');
		await assertFails(setDoc(doc(db, 'admin', 'x'), { a: 1 }));
		await assertFails(getDoc(doc(db, 'admin', 'x')));
		await assertFails(setDoc(doc(db, 'users', 'alice', 'sub', 'x'), { a: 1 }));
	});
});

describe('sign-up, confirm, sync, delete (real SDK)', () => {
	const apps = {};
	function client(name) {
		const app = initializeApp({ apiKey: 'demo-key', projectId: PROJECT, authDomain: `${PROJECT}.firebaseapp.com` }, name);
		const auth = A.getAuth(app);
		A.connectAuthEmulator(auth, AUTH, { disableWarnings: true });
		const db = getFirestore(app);
		connectFirestoreEmulator(db, '127.0.0.1', 8080);
		return (apps[name] = { auth, db });
	}
	async function confirm(email) {
		const res = await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`);
		const { oobCodes } = await res.json();
		const code = oobCodes.filter((c) => c.email === email && c.requestType === 'VERIFY_EMAIL').pop();
		assert.ok(code, `a confirmation email went to ${email}`);
		return code.oobCode;
	}
	const pw = 'correct horse 7';

	before(async () => {
		await env.clearFirestore();
		await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
	});

	it('refuses bad sign-ups', async () => {
		const { auth } = client('bad');
		await assert.rejects(A.createUserWithEmailAndPassword(auth, 'weak@x.test', '123'), /weak-password/);
		await assert.rejects(A.createUserWithEmailAndPassword(auth, 'not-an-email', pw), /invalid-email/);
	});

	it('a new email account cannot sync until it confirms, then can', async () => {
		const { auth, db } = client('alice');
		const { user } = await A.createUserWithEmailAndPassword(auth, 'alice@x.test', pw);
		await A.sendEmailVerification(user);
		await assert.rejects(setDoc(doc(db, 'users', user.uid), good()), /permission/i);
		await A.applyActionCode(auth, await confirm('alice@x.test'));
		await user.reload();
		await user.getIdToken(true);
		assert.equal(user.emailVerified, true);
		await setDoc(doc(db, 'users', user.uid), good());
		assert.ok((await getDoc(doc(db, 'users', user.uid))).exists());
	});

	it('a second account cannot use the same email, or a wrong password', async () => {
		const { auth } = client('dup');
		await assert.rejects(A.createUserWithEmailAndPassword(auth, 'alice@x.test', pw), /email-already-in-use/);
		await assert.rejects(A.signInWithEmailAndPassword(auth, 'alice@x.test', 'wrong password'), /invalid-credential|wrong-password/);
	});

	it('another confirmed learner cannot read, overwrite or delete alice', async () => {
		const { auth, db } = client('mallory');
		const { user } = await A.createUserWithEmailAndPassword(auth, 'mallory@x.test', pw);
		await A.sendEmailVerification(user);
		await A.applyActionCode(auth, await confirm('mallory@x.test'));
		await user.reload();
		await user.getIdToken(true);
		await setDoc(doc(db, 'users', user.uid), good());
		const alice = apps.alice.auth.currentUser.uid;
		await assert.rejects(getDoc(doc(db, 'users', alice)), /permission/i);
		await assert.rejects(setDoc(doc(db, 'users', alice), good()), /permission/i);
		await assert.rejects(deleteDoc(doc(db, 'users', alice)), /permission/i);
	});

	it('a password reset email can be sent', async () => {
		await A.sendPasswordResetEmail(apps.dup.auth, 'alice@x.test');
		const { oobCodes } = await (await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json();
		assert.ok(oobCodes.some((c) => c.email === 'alice@x.test' && c.requestType === 'PASSWORD_RESET'));
	});

	it('deleting asks for the password, removes only alice, and she cannot sign in after', async () => {
		const { auth, db } = apps.alice;
		const user = auth.currentUser;
		const uid = user.uid;
		await assert.rejects(A.reauthenticateWithCredential(user, A.EmailAuthProvider.credential('alice@x.test', 'wrong')), /invalid-credential|wrong-password/);
		await A.reauthenticateWithCredential(user, A.EmailAuthProvider.credential('alice@x.test', pw));
		await deleteDoc(doc(db, 'users', uid));
		await A.deleteUser(user);
		await assert.rejects(A.signInWithEmailAndPassword(client('again').auth, 'alice@x.test', pw), /invalid-credential|user-not-found/);
		await env.withSecurityRulesDisabled(async (c) => {
			assert.equal((await getDoc(doc(c.firestore(), 'users', uid))).exists(), false, 'alice\'s copy is gone');
			const mallory = apps.mallory.auth.currentUser.uid;
			assert.equal((await getDoc(doc(c.firestore(), 'users', mallory))).exists(), true, 'mallory\'s copy is untouched');
		});
	});
});
