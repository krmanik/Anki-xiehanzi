<!-- HSK tests: each paper as an exam (real clock) or a test (at your own pace). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
	import Clock from '@lucide/svelte/icons/clock';
	import { PAPERS, type TestMode, type TestPaper } from '$lib/learn/hskTest';
	import { hskTests, loadPaper } from '$lib/learn/hskTestStore.svelte';
	import { buttonClass, LEARN_CARD } from '$lib/ui/styles';
	import TestRunner from '$lib/components/learn/test/TestRunner.svelte';

	let run = $state.raw<{ paper: TestPaper; mode: TestMode; only?: number[]; k: number } | null>(null);
	let error = $state('');
	let k = 0;

	onMount(() => hskTests.load());

	async function open(id: string, mode: TestMode) {
		error = '';
		try {
			run = { paper: await loadPaper(id), mode, k: ++k };
		} catch {
			error = 'The test could not load. Check the connection and try again.';
		}
	}
	const MODES: { mode: TestMode; name: string; hint: string; icon: typeof Clock }[] = [
		{ mode: 'exam', name: 'Exam', hint: 'Real clock, audio once, no hints', icon: Clock },
		{ mode: 'test', name: 'Test', hint: 'Your pace, replay, checked at once', icon: BookOpenCheck }
	];

	// Lock the page behind an open test.
	$effect(() => {
		document.body.style.overflow = run ? 'hidden' : '';
		return () => (document.body.style.overflow = '');
	});
</script>

<svelte:head><title>HSK tests · Learn · Anki-xiehanzi</title></svelte:head>

<h1 class="mt-0 mb-4 text-[30px] font-bold tracking-[-0.035em] text-ink sm:text-[36px]">HSK tests</h1>
{#if error}<p class="rounded-card bg-err-soft p-4 text-err-ink" role="alert">{error}</p>{/if}

<section class="{LEARN_CARD} mb-6 flex items-center gap-4 p-4 sm:p-5" aria-label="Level test">
	<div class="min-w-0 flex-1">
		<h2 class="m-0 text-[21px] font-bold text-ink">Which level am I?</h2>
		<p class="m-0 text-[14.5px] text-muted">{#if hskTests.data.level}Last time: {hskTests.data.level.start === 'done' ? 'HSK 1 to 6 known' : `start at HSK ${hskTests.data.level.start}`}{:else}About 20 words · 2 min{/if}</p>
	</div>
	<a href="{base}/learn/tests/level" class={buttonClass('primary', 'md')}>Find out</a>
</section>

<div class="mb-5 flex flex-wrap gap-x-7 gap-y-2 text-[15px] text-muted">
	{#each MODES as m (m.mode)}{@const Icon = m.icon}<span class="inline-flex items-center gap-2"><Icon class="size-4" /><b class="text-ink">{m.name}</b> {m.hint}</span>{/each}
</div>

<div class="grid gap-3">
	{#each PAPERS as p (p.id)}
		<section class="{LEARN_CARD} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5" aria-label="HSK {p.level}">
			<div class="min-w-0 flex-1">
				<h2 class="m-0 text-[21px] font-bold text-ink">HSK {p.level}</h2>
				<p class="m-0 text-[14.5px] text-muted">{p.title} · {p.questions} questions · {p.minutes} min</p>
			</div>
			<div class="grid grid-cols-2 gap-2 sm:w-[300px]">
				{#each MODES as m (m.mode)}
					{@const best = hskTests.result(p.id, m.mode)?.best}
					{@const saved = hskTests.attempt(p.id, m.mode)}
					<div class="text-center">
						<button type="button" class="{buttonClass(m.mode === 'exam' ? 'primary' : 'secondary', 'md')} w-full" aria-label="HSK {p.level} {m.name.toLowerCase()}" onclick={() => open(p.id, m.mode)}>{m.name}</button>
						{#if saved || best}<div class="mt-1 text-[13px] font-semibold tabular-nums {saved ? 'text-muted' : 'text-ok-ink'}">{saved ? 'In progress' : `Best ${best!.right}/${best!.total}`}</div>{/if}
					</div>
				{/each}
			</div>
		</section>
	{/each}
</div>

{#if run}
	{#key run.k}
		<TestRunner paper={run.paper} mode={run.mode} only={run.only} onclose={() => (run = null)} onretry={(missed) => (run = { paper: run!.paper, mode: 'test', only: missed, k: ++k })} />
	{/key}
{/if}
