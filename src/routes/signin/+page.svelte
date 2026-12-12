<!--
  Sign in (or create an account) to sync Learn progress across devices. A
  plain page, like any site's: Google first, then email and password. After
  signing in it returns to the page that sent the learner here (`?next=`).
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import { cloud } from '$lib/learn/cloud.svelte';
	import { buttonClass, FIELD, FIELD_INPUT } from '$lib/ui/styles';

	let create = $state(page.url.searchParams.get('mode') === 'create');
	let email = $state('');
	let password = $state('');
	let reveal = $state(false);
	let note = $state('');
	let tried = $state(false);
	let deleting = $state(page.url.searchParams.get('delete') === '1');
	let deleteError = $state('');
	let deleted = $state(false);
	let working = $state(false);

	async function remove(e: SubmitEvent) {
		e.preventDefault();
		working = true;
		deleteError = await cloud.deleteAccount(password);
		working = false;
		if (!deleteError) deleted = true;
	}

	const next = $derived.by(() => {
		const n = page.url.searchParams.get('next') ?? '';
		return n.startsWith('/') && !n.startsWith('//') ? n : '/learn';
	});
	const busy = $derived(cloud.status === 'connecting');
	const error = $derived(tried && cloud.status === 'error' ? cloud.error : '');

	// Back to where the learner came from once a sign-in from this page lands.
	$effect(() => {
		if (tried && cloud.user) void goto(`${base}${next}`, { replaceState: true });
	});

	function google() {
		tried = true;
		note = '';
		void cloud.signIn();
	}
	function submit(e: SubmitEvent) {
		e.preventDefault();
		tried = true;
		note = '';
		void cloud.signInEmail(email, password, create);
	}
	async function forgot() {
		note = await cloud.resetPassword(email);
	}

	const LABEL = 'mb-1.5 block text-[13.5px] font-semibold text-ink';
</script>

<svelte:head><title>{create ? 'Create account' : 'Sign in'} · Anki-xiehanzi</title></svelte:head>

<section class="mx-auto grid min-h-[70vh] max-w-[1180px] place-items-center px-4 py-10 sm:py-16">
	<div class="w-full max-w-[420px] rounded-panel bg-surface p-6 shadow-raised sm:p-9">
		{#if deleted}
			<h1 class="mt-0 mb-1.5 text-[26px] font-bold tracking-[-0.03em] text-ink">Account deleted</h1>
			<p class="mt-0 mb-6 text-[15px] text-muted">Your account and synced progress are gone. Progress in this browser stays.</p>
			<a href="{base}/learn" class="{buttonClass('primary', 'md')} w-full">Back to Learn</a>
		{:else if cloud.user && deleting}
			<h1 class="mt-0 mb-1.5 text-[26px] font-bold tracking-[-0.03em] text-ink">Delete account?</h1>
			<p class="mt-0 mb-6 text-[15px] text-muted">
				This removes {cloud.user.email || 'your account'} and its synced progress for good. Progress in this browser stays.
			</p>
			<form class="grid gap-4" onsubmit={remove}>
				{#if cloud.user.password}
					<div>
						<label for="delete-password" class={LABEL}>Password, to confirm</label>
						<div class={FIELD}>
							<input id="delete-password" class={FIELD_INPUT} type="password" autocomplete="current-password" required bind:value={password} />
						</div>
					</div>
				{/if}
				{#if deleteError}<p class="m-0 rounded-card bg-err-soft px-3.5 py-2.5 text-[14px] text-err-ink" role="alert">{deleteError}</p>{/if}
				<button type="submit" class="{buttonClass('primary', 'md')} w-full !bg-err !text-white" disabled={working}>
					{working ? 'Deleting…' : 'Delete my account'}
				</button>
				<button type="button" class="{buttonClass('text', 'md')} w-full text-muted" onclick={() => (deleting = false)}>Keep my account</button>
			</form>
		{:else if cloud.user && !tried}
			<h1 class="mt-0 mb-1.5 text-[26px] font-bold tracking-[-0.03em] text-ink">You're signed in</h1>
			<p class="mt-0 mb-6 text-[15px] text-muted">{cloud.user.email || cloud.user.name}</p>
			<a href="{base}{next}" class="{buttonClass('primary', 'md')} w-full">Continue</a>
			<button type="button" class="{buttonClass('text', 'md')} mt-2 w-full text-muted" onclick={() => cloud.signOut()}>Sign out</button>
			<button type="button" class="{buttonClass('text', 'sm')} mt-4 w-full text-err-ink" onclick={() => (deleting = true)}>Delete account</button>
		{:else}
			<h1 class="mt-0 mb-1.5 text-[26px] font-bold tracking-[-0.03em] text-ink">{create ? 'Create your account' : 'Welcome back'}</h1>
			<p class="mt-0 mb-7 text-[15px] text-muted">Keep your words, reviews and streak on every device. Free.</p>

			<button type="button" class="{buttonClass('secondary', 'md')} w-full" disabled={busy} onclick={google}>
				<svg viewBox="0 0 48 48" class="size-[18px]" aria-hidden="true"
					><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path
						fill="#FF3D00"
						d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
					/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path
						fill="#1976D2"
						d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
					/></svg
				>
				Continue with Google
			</button>

			<div class="my-6 flex items-center gap-3 text-[13px] text-muted" aria-hidden="true">
				<span class="h-px flex-1 bg-line"></span>or<span class="h-px flex-1 bg-line"></span>
			</div>

			<form class="grid gap-4" onsubmit={submit}>
				<div>
					<label for="signin-email" class={LABEL}>Email</label>
					<div class={FIELD}>
						<input id="signin-email" class={FIELD_INPUT} type="email" autocomplete="email" required bind:value={email} />
					</div>
				</div>
				<div>
					<div class="flex items-baseline justify-between">
						<label for="signin-password" class={LABEL}>Password</label>
						{#if !create}
							<button type="button" class="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-medium text-muted hover:text-ink" onclick={forgot}
								>Forgot password?</button
							>
						{/if}
					</div>
					<div class="{FIELD} !pr-1.5">
						<input
							id="signin-password"
							class={FIELD_INPUT}
							type={reveal ? 'text' : 'password'}
							autocomplete={create ? 'new-password' : 'current-password'}
							minlength="6"
							required
							bind:value={password}
						/>
						<button
							type="button"
							class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-muted hover:text-ink"
							aria-label={reveal ? 'Hide password' : 'Show password'}
							onclick={() => (reveal = !reveal)}
						>
							{#if reveal}<EyeOff class="size-[18px]" />{:else}<Eye class="size-[18px]" />{/if}
						</button>
					</div>
					{#if create}<p class="mt-1.5 mb-0 text-[12.5px] text-muted">At least 6 characters</p>{/if}
				</div>

				{#if error}<p class="m-0 rounded-card bg-err-soft px-3.5 py-2.5 text-[14px] text-err-ink" role="alert">{error}</p>{/if}
				{#if note}<p class="m-0 rounded-card bg-sunk px-3.5 py-2.5 text-[14px] text-ink" role="status">{note}</p>{/if}

				<button type="submit" class="{buttonClass('primary', 'md')} mt-1 w-full" disabled={busy}>
					{busy ? 'One moment…' : create ? 'Create account' : 'Sign in'}
				</button>
			</form>

			<p class="mt-6 mb-0 text-center text-[14px] text-muted">
				{create ? 'Have an account?' : 'New here?'}
				<button
					type="button"
					class="cursor-pointer border-0 bg-transparent p-0 font-semibold text-ink underline-offset-4 hover:underline"
					onclick={() => {
						create = !create;
						tried = false;
						note = '';
					}}>{create ? 'Sign in' : 'Create an account'}</button
				>
			</p>
		{/if}
	</div>
	<p class="mt-5 mb-0 max-w-[420px] text-center text-[12.5px] text-muted">
		Learning needs no account. By signing in you agree to the <a href="{base}/docs/terms" class="text-ink">terms</a> and <a href="{base}/docs/privacy" class="text-ink">privacy policy</a>.
	</p>
</section>
