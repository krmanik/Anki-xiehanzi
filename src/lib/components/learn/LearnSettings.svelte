<!-- Learn settings: saved (and synced) with the progress; sounds stay in this browser. -->
<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { progress } from '$lib/learn/store.svelte';
	import { sfx } from '$lib/learn/sfx.svelte';
	import { modalFocus } from '$lib/ui/modalFocus';
	import { learnChipClass, DIALOG, ICON_BUTTON, SCRIM, SEG } from '$lib/ui/styles';
	import Hanzi from './Hanzi.svelte';
	import { tr } from '$lib/tr';

	let { onclose }: { onclose: () => void } = $props();

	const GOALS = [10, 20, 30, 50, 100];
	const NEW = [5, 10, 15, 20];
	const d = $derived(progress.data);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div class="fixed inset-0 z-[60] grid place-items-end p-0 sm:place-items-center sm:p-4">
	<button type="button" class="absolute inset-0 border-0 {SCRIM}" aria-label={tr('Close')} tabindex="-1" onclick={onclose}></button>
	<div use:modalFocus role="dialog" aria-modal="true" aria-label={tr('Learn settings')} class="outline-none relative w-full max-w-md p-6 max-sm:rounded-b-none sm:p-7 {DIALOG}">
		<button type="button" class="{ICON_BUTTON} absolute top-3 end-3" aria-label={tr('Close')} onclick={onclose}><X class="size-5" /></button>
		<h2 class="m-0 text-xl font-bold text-ink">{tr('Settings')}</h2>

		<h3 class="mt-5 mb-2 text-[14px] font-semibold text-ink">{tr('New words a day')}</h3>
		<div class="{SEG} flex gap-1" role="radiogroup" aria-label={tr('New words a day')}>
			{#each NEW as n (n)}
				<button type="button" role="radio" aria-checked={d.prefs.newPerDay === n} class="{learnChipClass(d.prefs.newPerDay === n)} flex-1 justify-center" onclick={() => progress.setPrefs({ newPerDay: n })}>{n}</button>
			{/each}
		</div>

		<h3 class="mt-5 mb-2 text-[14px] font-semibold text-ink">{tr('Daily goal')} <span class="font-medium text-muted"><span class="mx-1">·</span>{tr('cards a day')}</span></h3>
		<div class="{SEG} flex gap-1" role="radiogroup" aria-label={tr('Daily goal')}>
			{#each GOALS as g (g)}
				<button type="button" role="radio" aria-checked={d.goal === g} class="{learnChipClass(d.goal === g)} flex-1 justify-center" onclick={() => progress.setGoal(g)}>{g}</button>
			{/each}
		</div>

		<label class="mt-5 flex cursor-pointer items-center gap-3">
			<span class="min-w-0 flex-1">
				<b class="block text-[14px] text-ink">{tr('Tone colours on hanzi')}</b>
				<span class="text-[13px] text-muted">{tr('Off makes you recall the tones yourself')}</span>
			</span>
			<Hanzi s="中文" p="zhong1 wen2" class="text-[22px] font-semibold" />
			<input type="checkbox" class="peer sr-only" checked={d.prefs.tones} onchange={(e) => progress.setPrefs({ tones: e.currentTarget.checked })} />
			<span class="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-ok peer-focus-visible:ring-2 peer-focus-visible:ring-ink/40 after:absolute after:top-1 after:start-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" aria-hidden="true"></span>
		</label>

		<label class="mt-4 flex cursor-pointer items-center gap-3">
			<span class="min-w-0 flex-1">
				<b class="block text-[14px] text-ink">{tr('Sounds')}</b>
				<span class="text-[13px] text-muted">{tr('Chimes for right answers and finished sessions')}</span>
			</span>
			<input type="checkbox" class="peer sr-only" checked={sfx.on} onchange={(e) => { sfx.set(e.currentTarget.checked); sfx.play('right'); }} />
			<span class="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-ok peer-focus-visible:ring-2 peer-focus-visible:ring-ink/40 after:absolute after:top-1 after:start-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" aria-hidden="true"></span>
		</label>
	</div>
</div>
