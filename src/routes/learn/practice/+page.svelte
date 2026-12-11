<script lang="ts">
	import { castSrc } from '$lib/learn/art';
	import { dueWords, weakWords } from '$lib/learn/progress';
	import type { Mode } from '$lib/learn/quiz';
	import { practiseScope, practiseTopic, type Scope } from '$lib/learn/session.svelte';
	import { isLearned } from '$lib/learn/srs';
	import { path, progress } from '$lib/learn/store.svelte';
	import { chipClass, SEG } from '$lib/ui/styles';
	import ModeGrid from '$lib/components/learn/ModeGrid.svelte';

	const cards = $derived(progress.data.cards);
	const topic = $derived(path.topic(progress.data.current.level, progress.data.current.index));
	const counts = $derived({
		topic: topic?.words.length ?? 0,
		due: dueWords(cards, Date.now()).length,
		learned: Object.values(cards).filter(isLearned).length,
		weak: weakWords(cards).length
	});
	let scope = $state<Scope>('topic');
	let empty = $state(false);

	const SCOPES: { id: Scope; label: () => string }[] = [
		{ id: 'topic', label: () => topic?.name ?? 'This topic' },
		{ id: 'due', label: () => 'Due now' },
		{ id: 'learned', label: () => 'All studied' },
		{ id: 'weak', label: () => 'Weak words' }
	];

	function pick(mode: Mode) {
		empty = false;
		const ok = scope === 'topic' ? !!topic && practiseTopic(mode, topic) : practiseScope(mode, scope);
		if (!ok) empty = true;
	}
</script>

<svelte:head><title>Practice · Learn · Anki-xiehanzi</title></svelte:head>

<header class="mb-5 flex items-end justify-between gap-4">
	<div>
		<h1 class="m-0 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">Practice</h1>
		<p class="mt-1 mb-0 text-[15px] text-muted">Pick the words, then the way to practise them.</p>
	</div>
	<img src={castSrc('paul-point')} alt="" class="-mb-5 hidden h-28 w-auto sm:block" />
</header>

<section class="rounded-panel bg-surface p-4 shadow-object sm:p-6">
	<div class="{SEG} -mx-1 mb-5 flex max-w-full gap-1 overflow-x-auto px-1">
		{#each SCOPES as s (s.id)}
			<button type="button" class="{chipClass(scope === s.id)} shrink-0" aria-pressed={scope === s.id} onclick={() => ((scope = s.id), (empty = false))}>
				{s.label()}<span class="font-medium text-muted">{counts[s.id]}</span>
			</button>
		{/each}
	</div>
	<ModeGrid onpick={pick} />
	{#if empty}
		<p class="mt-4 mb-0 rounded-card bg-sunk p-3 text-[14.5px] text-muted">No words here yet. Learn a few in a topic first.</p>
	{/if}
</section>
