<!--
  Practice, in the order a learner decides: the one thing worth doing now,
  then which words, then how. The word sets show their words, so the choice
  is visible; the mode tiles say what they will ask of that choice.
-->
<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import { dueWords, weakWords } from '$lib/learn/progress';
	import { SESSION_SIZE, type Mode } from '$lib/learn/quiz';
	import { practiseScope, practiseTopic, type Scope } from '$lib/learn/session.svelte';
	import { isLearned } from '$lib/learn/srs';
	import { path, progress } from '$lib/learn/store.svelte';
	import type { LearnWord } from '$lib/learn/types';
	import { buttonClass } from '$lib/ui/styles';
	import Hanzi from '$lib/components/learn/Hanzi.svelte';
	import ModeGrid from '$lib/components/learn/ModeGrid.svelte';

	const now = Date.now();
	const cards = $derived(progress.data.cards);
	const topic = $derived(path.topic(progress.data.current.level, progress.data.current.index));
	const toWords = (keys: string[]) => keys.map((s) => path.word(s)).filter((w): w is NonNullable<typeof w> => !!w);

	interface WordSet {
		id: Scope;
		title: string;
		/** Why pick it, in a few words. */
		hint: string;
		/** Shown when the set is empty. */
		empty: string;
		words: LearnWord[];
	}

	const sets = $derived<WordSet[]>([
		{ id: 'due', title: 'Due now', hint: 'Keeps words from slipping', empty: 'Nothing due. Nice.', words: toWords(dueWords(cards, now)) },
		{ id: 'weak', title: 'Weak words', hint: 'The ones you miss', empty: 'No misses yet', words: toWords(weakWords(cards)) },
		{ id: 'topic', title: topic?.name ?? 'This topic', hint: `HSK ${topic?.level ?? 1} · topic ${(topic?.index ?? 0) + 1}`, empty: '', words: topic?.words ?? [] },
		{ id: 'learned', title: 'All studied', hint: 'Mix of everything', empty: 'Start a topic first', words: toWords(Object.keys(cards).filter((s) => isLearned(cards[s]))) }
	]);

	/** The set picked by hand; until then the first one that has words. */
	let picked = $state<Scope | null>(null);
	const scope = $derived(picked ?? sets.find((s) => s.words.length)?.id ?? 'topic');
	const set = $derived(sets.find((s) => s.id === scope)!);

	/** The one-tap suggestion: due reviews first, then weak words. */
	const suggestion = $derived.by(() => {
		const due = sets[0].words.length;
		if (due) return { text: `Review ${due} due word${due === 1 ? '' : 's'}`, minutes: Math.max(1, Math.round((Math.min(due, 20) * 8) / 60)), go: () => practiseScope('learn', 'due') };
		const weak = sets[1].words.length;
		if (weak) return { text: `Drill ${Math.min(weak, 10)} weak word${weak === 1 ? '' : 's'}`, minutes: Math.max(1, Math.round((Math.min(weak, 10) * 6) / 60)), go: () => practiseScope('meaning', 'weak') };
		return null;
	});

	function start(mode: Mode) {
		if (scope === 'topic') topic && practiseTopic(mode, topic);
		else practiseScope(mode, scope);
	}

	/** "10 questions" — or fewer when the set is small. */
	function questions(mode: Mode): string {
		const n = set.words.length;
		if (mode === 'match') return `${Math.min(SESSION_SIZE.match, n)} pairs`;
		const k = Math.min(SESSION_SIZE[mode], n);
		return mode === 'learn' ? `${k} cards` : mode === 'write' ? `${k} word${k === 1 ? '' : 's'}` : `${k} questions`;
	}
</script>

<svelte:head><title>Practice · Learn · Anki-xiehanzi</title></svelte:head>

<h1 class="mt-0 mb-4 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">Practice</h1>

<!-- the suggestion -->
{#if suggestion}
	<section class="mb-4 flex flex-col gap-4 rounded-panel bg-surface p-5 shadow-object sm:flex-row sm:items-center sm:p-6">
		<div class="min-w-0 flex-1">
			<div class="text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">Suggested · about {suggestion.minutes} min</div>
			<b class="mt-1 block text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[26px]">{suggestion.text}</b>
		</div>
		<button type="button" class="{buttonClass('primary', 'lg')} sm:min-w-44" onclick={suggestion.go}>Start<ArrowRight class="size-[18px]" /></button>
	</section>
{/if}

<section class="rounded-panel bg-surface p-5 shadow-object sm:p-6">
	<!-- 1 · which words -->
	<h2 class="mt-0 mb-3 flex items-center gap-2 text-[17px] font-bold text-ink"><span class="grid size-6 place-items-center rounded-full bg-ink text-[12px] text-ground">1</span>Which words</h2>
	<div class="-mx-5 flex gap-3 overflow-x-auto px-5 pt-2 pb-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4" role="radiogroup" aria-label="Which words">
		{#each sets as s (s.id)}
			{@const on = s.id === scope}
			{@const none = !s.words.length}
			<button
				type="button"
				role="radio"
				aria-checked={on}
				disabled={none}
				onclick={() => (picked = s.id)}
				class="flex w-[200px] shrink-0 cursor-pointer flex-col rounded-card border-0 p-4 text-left transition-[transform,background-color,box-shadow] duration-300 ease-spring sm:w-auto {on
					? '-translate-y-1 bg-surface shadow-raised dark:bg-line'
					: 'bg-sunk hover:-translate-y-0.5'} disabled:cursor-default disabled:opacity-50 disabled:hover:translate-y-0"
			>
				<span class="flex items-start gap-2">
					{#if on}<span class="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-ok text-white"><Check class="size-3" strokeWidth={3.5} /></span>{/if}
					<b class="min-w-0 flex-1 truncate text-[15.5px] leading-snug text-ink">{s.title}</b>
					<span class="text-[15px] font-bold tabular-nums {on ? 'text-ink' : 'text-muted'}">{s.words.length}</span>
				</span>
				<span class="truncate text-[12.5px] text-muted">{none ? s.empty : s.hint}</span>
				<span class="mt-3 block h-7 overflow-hidden text-[19px] leading-7 font-semibold whitespace-nowrap [mask-image:linear-gradient(to_right,black_75%,transparent)]" aria-hidden="true">
					{#each s.words.slice(0, 8) as w (w.s)}<Hanzi s={w.s} p={w.p} class="mr-2" />{/each}
				</span>
			</button>
		{/each}
	</div>

	<!-- 2 · how -->
	<h2 class="mt-3 mb-3 flex items-center gap-2 text-[17px] font-bold text-ink">
		<span class="grid size-6 place-items-center rounded-full bg-ink text-[12px] text-ground">2</span>How
		<span class="truncate font-medium text-muted">· {set.words.length} {set.id === 'topic' ? `words in ${set.title}` : `${set.title.toLowerCase()}`}</span>
	</h2>
	<ModeGrid compact disabled={!set.words.length} onpick={start} note={questions} />
</section>

