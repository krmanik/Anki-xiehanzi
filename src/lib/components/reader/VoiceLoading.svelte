<!-- Over the book while the voice loads: how far the download is, and a way out of it. -->
<script lang="ts">
	import { fade } from 'svelte/transition';
	import type { Loading } from '$lib/dict/piperTts';
	import Button from '$lib/ui/Button.svelte';
	import { modalFocus } from '$lib/ui/modalFocus';
	import { tr } from '$lib/tr';

	let { now, oncancel }: { now: Loading; oncancel: () => void } = $props();

	const mb = (bytes: number) => Math.round(bytes / 1e6);
	const percent = $derived(now.step === 'start' ? 100 : Math.min(100, Math.floor((now.loaded / now.total) * 100)));
	const amount = $derived(now.step === 'start' ? tr('Almost ready') : tr('{mb} of {mb2} MB', { mb: mb(now.loaded), mb2: mb(now.total) }));
</script>

<svelte:window
	onkeydowncapture={(e) => {
		if (e.key !== 'Escape') return;
		e.stopPropagation();
		oncancel();
	}}
/>

<div class="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4" transition:fade={{ duration: 150 }}>
	<div class="w-full max-w-sm rounded-panel bg-surface p-5 text-ink shadow-raised outline-none" role="dialog" aria-modal="true" aria-labelledby="voice-loading" use:modalFocus>
		<h2 id="voice-loading" class="m-0 text-lg font-semibold">{now.step === 'start' ? tr('Starting the voice') : tr('Downloading the voice')}</h2>
		<div class="mt-4 h-2 overflow-hidden rounded-full bg-sunk" role="progressbar" aria-labelledby="voice-loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
			<div class="h-full rounded-full bg-ok transition-[width] duration-200 {now.step === 'start' ? 'animate-pulse' : ''}" style="width:{percent}%"></div>
		</div>
		<div class="mt-2 flex justify-between text-[14px] text-muted tabular-nums"><span>{amount}</span>{#if now.step === 'download'}<span>{percent}%</span>{/if}</div>
		<div class="mt-4 flex items-center justify-between gap-3">
			<span class="text-[13.5px] text-muted">{now.step === 'download' ? tr('Only the first time') : ''}</span>
			<Button variant="secondary" onclick={oncancel}>{tr('Cancel')}</Button>
		</div>
	</div>
</div>
