<!-- HSK tests: pick exam (real clock) or test (your own pace) once, then a paper opens in one tap. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
	import Check from '@lucide/svelte/icons/check';
	import Clock from '@lucide/svelte/icons/clock';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Headphones from '@lucide/svelte/icons/headphones';
	import Languages from '@lucide/svelte/icons/languages';
	import PenLine from '@lucide/svelte/icons/pen-line';
	import Mic from '@lucide/svelte/icons/mic';
	import { LEVEL_PAPERS, type TestMode, type TestPaper } from '$lib/learn/hskTest';
	import { hskTests, loadPaper } from '$lib/learn/hskTestStore.svelte';
	import { FOCUS, SECTION_BUTTON, SECTION_LINK } from '$lib/ui/styles';
	import CardArt from '$lib/components/scene/CardArt.svelte';
	import LevelArt from '$lib/components/scene/LevelArt.svelte';
	import SceneCard from '$lib/components/scene/SceneCard.svelte';
	import LevelPrep from '$lib/components/learn/test/LevelPrep.svelte';
	import TestRunner from '$lib/components/learn/test/TestRunner.svelte';
	import TestTable from '$lib/components/learn/test/TestTable.svelte';
	import { msg, tr, trn } from '$lib/tr';

	let { data } = $props();
	let run = $state.raw<{ paper: TestPaper; mode: TestMode; only?: number[]; k: number } | null>(null);
	let error = $state('');
	let k = 0;

	onMount(() => hskTests.load());

	async function open(id: string, mode: TestMode) {
		error = '';
		try {
			run = { paper: await loadPaper(id), mode, k: ++k };
		} catch {
			error = tr('The test could not load. Check the connection and try again.');
		}
	}
	const MODES: { mode: TestMode; name: string; hint: string; icon: typeof Clock }[] = [
		{ mode: 'exam', name: msg('Exam'), hint: msg('Real clock, audio once'), icon: Clock },
		{ mode: 'test', name: msg('Test'), hint: msg('Your pace, with replay'), icon: BookOpenCheck }
	];

	const mode = $derived(hskTests.data.mode ?? 'exam');
	const found = $derived(hskTests.data.level?.start);
	/** The level to get ready for. */
	let picked = $state<string>();
	const level = $derived(picked ?? (found && found !== 'done' ? found : '1'));
	const sections = $derived(Object.fromEntries(Object.entries(data.papers).map(([id, p]) => [id, p.sections])));
	const SKILL: Record<string, { name: string; icon: typeof Clock }> = {
		L: { name: msg('Listening'), icon: Headphones },
		R: { name: msg('Reading'), icon: BookOpen },
		W: { name: msg('Writing'), icon: PenLine },
		T: { name: msg('Translation'), icon: Languages },
		S: { name: msg('Speaking'), icon: Mic }
	};
	/** Each level's name in Chinese, on its card's label. */
	const NUMBERS: Record<string, { zh: string; pinyin: string }> = {
		'1': { zh: '一', pinyin: 'yī' },
		'2': { zh: '二', pinyin: 'èr' },
		'3': { zh: '三', pinyin: 'sān' },
		'4': { zh: '四', pinyin: 'sì' },
		'5': { zh: '五', pinyin: 'wǔ' },
		'6': { zh: '六', pinyin: 'liù' },
		'7-9': { zh: '七至九', pinyin: '' }
	};

	// Lock the page behind an open test.
	$effect(() => {
		document.body.style.overflow = run ? 'hidden' : '';
		return () => (document.body.style.overflow = '');
	});
</script>

<div class="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
	<div>
		<h1 class="m-0 text-[34px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[44px]">{tr('HSK tests')}</h1>
		<p class="mt-1 mb-0 text-[17px] text-muted">{tr('The official HSK 3.0 sample papers, with audio and a score.')}</p>
	</div>
	<div class="w-full sm:w-auto">
		<div class="grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1 shadow-object" role="group" aria-label={tr('Mode')}>
			{#each MODES as m (m.mode)}
				{@const Icon = m.icon}
				{@const on = m.mode === mode}
				<button type="button" aria-pressed={on} onclick={() => hskTests.setMode(m.mode)} class="{FOCUS} cursor-pointer rounded-xl border-0 px-4 py-2 text-start transition-colors {on ? 'bg-(--section) text-white' : 'bg-transparent text-ink hover:bg-sunk'}">
					<span class="flex items-center gap-2 text-[15.5px] font-bold"><Icon class="size-4" />{tr(m.name)}</span>
					<span class="block text-[13px] {on ? 'text-white/90' : 'text-muted'}">{tr(m.hint)}</span>
				</button>
			{/each}
		</div>
	</div>
</div>
{#if error}<p class="rounded-card bg-err-soft p-4 text-err-ink" role="alert">{error}</p>{/if}

<!-- what is known about a paper: a saved run, a best score, or nothing yet -->
{#snippet score(id: string)}
	{@const best = hskTests.result(id, mode)?.best}
	{#if best?.total}<span class="font-bold tabular-nums">{tr('Best {right}/{n}', { right: best.right, n: best.total })}</span>{:else if best}<Check class="size-5" strokeWidth={3} aria-label={tr('Done')} />{/if}
{/snippet}

<div class="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
	{#each LEVEL_PAPERS as { level, papers } (level)}
		{@const [main, ...more] = papers}
		<SceneCard zh="{NUMBERS[level].zh}级" pinyin={NUMBERS[level].pinyin && `${NUMBERS[level].pinyin} jí`} {level} label="HSK {level}" artClass="h-[140px] sm:h-[170px]">
			{#snippet art()}<LevelArt {level} />{/snippet}
			<h2 class="m-0 text-[28px] leading-tight font-bold tracking-[-0.035em] text-(--section-ink)">HSK {level.replace('-', '–')}</h2>
			<p class="mt-0.5 mb-2.5 text-[16px] font-medium text-ink tabular-nums">{trn(main.questions, '{n} question', '{n} questions')}{mode === 'exam' ? ` · ${tr('{n} min', { n: main.minutes })}` : ''}</p>
			<ul class="m-0 mb-5 flex list-none flex-wrap justify-center gap-x-3.5 gap-y-1 p-0 text-[14px] text-muted">
				{#each [...main.skills] as k (k)}{@const S = SKILL[k]}<li class="inline-flex items-center gap-1.5"><S.icon class="size-4" />{tr(S.name)}</li>{/each}
			</ul>
			<div class="mt-auto grid w-full gap-2.5 {more.length ? 'grid-cols-2' : ''}">
				<button type="button" onclick={() => open(main.id, mode)} aria-label={mode === 'exam' ? tr('Start the HSK {level} exam', { level }) : tr('Start the HSK {level} test', { level })} class={SECTION_BUTTON}>{hskTests.attempt(main.id, mode) ? tr('Continue') : tr('Start')}{@render score(main.id)}</button>
				{#each more as p (p.id)}
					<button type="button" onclick={() => open(p.id, mode)} aria-label={tr(p.title)} class="{SECTION_LINK} px-3!"><Mic class="size-[18px]" />{hskTests.attempt(p.id, mode) ? tr('Continue') : tr(p.title)}{@render score(p.id)}</button>
				{/each}
			</div>
		</SceneCard>
	{/each}

	<!-- fills the last row; first on a phone, where it would be far down -->
	<SceneCard zh="水平" pinyin="shuǐpíng" section="autumn" label={tr('Level test')} class="max-sm:order-first lg:col-span-2" artClass="h-[140px] sm:h-[170px] lg:h-[215px]">
		{#snippet art()}<div class="xhz-field grid h-full place-items-center" style="--field: #f0809f; --field-disc: #f0809f"><div class="aspect-[360/236] h-full"><CardArt id="dictionary" bare /></div></div>{/snippet}
		<h2 class="m-0 text-[28px] leading-tight font-bold tracking-[-0.035em] text-(--section-ink)">{tr('Which level am I?')}</h2>
		<p class="mt-0.5 mb-5 text-[16px] text-muted">{found ? (found === 'done' ? tr('Last time: HSK 1 to 6 known') : tr('Last time: start at HSK {found}', { found })) : tr('About 20 words, 2 minutes')}</p>
		<a href="{base}/learn/tests/level" class="{SECTION_BUTTON} mt-auto max-sm:w-full sm:min-w-56">{found ? tr('Test again') : tr('Find my level')}</a>
	</SceneCard>
</div>

<div class="mt-16 grid gap-16 sm:mt-24 sm:gap-24">
	<LevelPrep {level} onpick={(l) => (picked = l)} sample={data.papers[LEVEL_PAPERS.find((l) => l.level === level)!.papers[0].id].sample!} prepare={data.prepare[level]} />
	<TestTable {sections} />
</div>

{#if run}
	{#key run.k}
		<TestRunner paper={run.paper} mode={run.mode} only={run.only} onclose={() => (run = null)} onretry={(missed) => (run = { paper: run!.paper, mode: 'test', only: missed, k: ++k })} />
	{/key}
{/if}
