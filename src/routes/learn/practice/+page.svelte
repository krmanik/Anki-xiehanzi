<!--
  Practice, in the order a learner decides: the one thing worth doing now,
  then which words, then how. The word sets show their words, so the choice
  is visible; the mode tiles say what they will ask of that choice.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import { dueWords, weakWords } from '$lib/learn/progress';
	import { SESSION_SIZE, type Mode } from '$lib/learn/quiz';
	import { practiseScope, practiseTopic, type Scope } from '$lib/learn/session.svelte';
	import { isLearned } from '$lib/learn/srs';
	import { path, progress } from '$lib/learn/store.svelte';
	import type { LearnWord } from '$lib/learn/types';
	import { LEARN_PICKED, LEARN_TILE } from '$lib/ui/styles';
	import Hanzi from '$lib/components/learn/Hanzi.svelte';
	import ModeGrid from '$lib/components/learn/ModeGrid.svelte';
	import { num, tr, trn } from '$lib/tr';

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
		{ id: 'due', title: tr('Due now'), hint: tr('Keeps words from slipping'), empty: tr('Nothing due. Nice.'), words: toWords(dueWords(cards, now)) },
		{ id: 'weak', title: tr('Weak words'), hint: tr('The ones you miss'), empty: tr('No misses yet'), words: toWords(weakWords(cards)) },
		{ id: 'topic', title: topic ? tr(topic.name) : tr('This topic'), hint: `HSK ${topic?.level ?? 1} · ${tr('topic {n}', { n: (topic?.index ?? 0) + 1 })}`, empty: '', words: topic?.words ?? [] },
		{ id: 'learned', title: tr('All studied'), hint: tr('Mix of everything'), empty: tr('Start a topic first'), words: toWords(Object.keys(cards).filter((s) => isLearned(cards[s]))) }
	]);

	/** The set picked by hand; until then the first one that has words. */
	let picked = $state<Scope | null>(null);
	const scope = $derived(picked ?? sets.find((s) => s.words.length)?.id ?? 'topic');
	const set = $derived(sets.find((s) => s.id === scope)!);

	function start(mode: Mode) {
		if (scope === 'topic') topic && practiseTopic(mode, topic);
		else practiseScope(mode, scope);
	}

	/** "10 questions" — or fewer when the set is small. */
	function questions(mode: Mode): string {
		const n = set.words.length;
		if (mode === 'match') return trn(Math.min(SESSION_SIZE.match, n), '{n} pair', '{n} pairs');
		const k = Math.min(SESSION_SIZE[mode], n);
		const s = k === 1 ? '' : 's';
		return mode === 'learn' ? trn(k, '{n} card', '{n} cards') : mode === 'write' ? trn(k, '{n} word', '{n} words') : trn(k, '{n} question', '{n} questions');
	}
</script>

<h1 class="mt-0 mb-4 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">{tr('Practice')}</h1>

<section class="rounded-card border border-line bg-surface p-5 shadow-object sm:p-6">
	<!-- 1 · which words -->
	<h2 class="mt-0 mb-3 flex items-center gap-2 text-[17px] font-bold text-ink"><span class="grid size-6 place-items-center rounded-full bg-fill text-[12px] text-on-fill">1</span>{tr('Which words')}</h2>
	<div class="grid grid-cols-2 gap-2 pt-1 pb-4 sm:gap-2.5 xl:grid-cols-4" role="radiogroup" aria-label={tr('Which words')}>
		{#each sets as s (s.id)}
			{@const on = s.id === scope}
			{@const none = !s.words.length}
			<button
				type="button"
				role="radio"
				aria-checked={on}
				disabled={none}
				onclick={() => (picked = s.id)}
				class="flex min-w-0 cursor-pointer flex-col rounded-xl border p-3 text-start sm:p-3.5 text-ink transition-[transform,box-shadow,background-color] duration-300 ease-spring sm:w-auto {on
					? LEARN_PICKED
					: 'border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:-translate-y-0.5 hover:shadow-object'} disabled:cursor-default disabled:opacity-50 disabled:hover:translate-y-0"
			>
				<span class="flex items-start gap-2">
					{#if on}<span class="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-fill text-on-fill"><Check class="size-3" strokeWidth={3.5} /></span>{/if}
					<b class="min-w-0 flex-1 text-[14px] hyphens-auto sm:text-[15.5px] leading-snug text-ink">{s.title}</b>
					<span class="text-[15px] font-bold tabular-nums {on ? 'text-accent' : 'text-muted'}">{s.words.length}</span>
				</span>
				<span class="mt-0.5 hidden text-[12.5px] leading-snug text-muted sm:line-clamp-2">{none ? s.empty : s.hint}</span>
				<span class="mt-2 hidden h-7 overflow-hidden sm:block text-[19px] leading-7 font-semibold whitespace-nowrap [mask-image:linear-gradient(to_right,black_75%,transparent)]" aria-hidden="true">
					{#each s.words.slice(0, 8) as w (w.s)}<Hanzi s={w.s} p={w.p} class="me-2" />{/each}
				</span>
			</button>
		{/each}
	</div>

	<!-- 2 · how -->
	<h2 class="mt-3 mb-3 flex items-center gap-2 text-[17px] font-bold text-ink">
		<span class="grid size-6 place-items-center rounded-full bg-fill text-[12px] text-on-fill">2</span><span class="shrink-0">{tr('How')}</span>
		<span class="truncate font-medium text-muted">· {set.title}: {num(set.words.length)}</span>
	</h2>
	<ModeGrid disabled={!set.words.length} onpick={start} note={questions} />
</section>

