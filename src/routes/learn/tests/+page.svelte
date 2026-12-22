<!-- HSK tests: each paper as an exam (real clock) or a test (at your own pace). -->
<script lang="ts">
	import { onMount } from 'svelte';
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

{#each PAPERS as p (p.id)}
	<section class="{LEARN_CARD} p-5 sm:p-6">
		<h2 class="m-0 text-[22px] font-bold text-ink">HSK {p.level} · {p.title}</h2>
		<p class="mt-0.5 mb-4 text-[15px] text-muted">HSK 3.0 · {p.questions} questions · {p.minutes} min · {p.parts}</p>
		<div class="grid gap-3 sm:grid-cols-2">
			{#each MODES as m (m.mode)}
				{@const Icon = m.icon}
				{@const best = hskTests.result(p.id, m.mode)?.best}
				{@const open_ = hskTests.attempt(p.id, m.mode)}
				<div class="flex flex-col rounded-xl border border-line p-4">
					<div class="flex items-center gap-2 text-[18px] font-bold text-ink"><Icon class="size-5" />{m.name}{#if best}<span class="ml-auto text-[14px] font-semibold text-ok-ink tabular-nums">Best {best.right}/{best.total}</span>{/if}</div>
					<p class="mt-1 mb-4 flex-1 text-[14.5px] text-muted">{m.hint}</p>
					<button type="button" class={buttonClass(m.mode === 'exam' ? 'primary' : 'secondary', 'md')} onclick={() => open(p.id, m.mode)}>{open_ ? 'Continue' : `Start ${m.name.toLowerCase()}`}</button>
				</div>
			{/each}
		</div>
	</section>
{/each}

{#if run}
	{#key run.k}
		<TestRunner paper={run.paper} mode={run.mode} only={run.only} onclose={() => (run = null)} onretry={(missed) => (run = { paper: run!.paper, mode: 'test', only: missed, k: ++k })} />
	{/key}
{/if}
