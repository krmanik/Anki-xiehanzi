<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { landSrc, topicIconSrc } from '$lib/learn/art';
	import { CHECK_LENGTH, PASS_SCORE, topicStats, topicStatus } from '$lib/learn/progress';
	import { practiseTopic } from '$lib/learn/session.svelte';
	import { path, progress } from '$lib/learn/store.svelte';
	import { topicKey } from '$lib/learn/types';
	import { buttonClass } from '$lib/ui/styles';
	import ModeGrid from '$lib/components/learn/ModeGrid.svelte';
	import WordList from '$lib/components/learn/WordList.svelte';
	import WorkbookCard from '$lib/components/learn/WorkbookCard.svelte';

	const level = $derived(page.params.level ?? '1');
	const index = $derived(Number(page.params.topic ?? '1') - 1);
	const chapter = $derived(path.chapter(level));
	const topic = $derived(chapter?.topics[index]);
	const next = $derived(chapter?.topics[index + 1]);
	const st = $derived(topic ? topicStats(topic.words, progress.data.cards) : null);
	const score = $derived(topic ? progress.data.checks[topicKey(topic)] : undefined);
	const status = $derived(st ? topicStatus(st, score) : 'new');

	// Opening a topic makes it the one the overview continues.
	$effect(() => {
		if (topic) progress.setCurrent(topic.level, topic.index);
	});
</script>

<svelte:head><title>{topic?.name ?? 'Topic'} · HSK {level} · Learn · Anki-xiehanzi</title></svelte:head>

{#if topic && st && chapter}
	<nav aria-label="Breadcrumb" class="mb-3 text-sm text-muted">
		<a href="{base}/learn/{level}" class="text-muted no-underline hover:text-ink">HSK {level}</a>
		<span aria-hidden="true" class="mx-1.5">›</span>Topic {index + 1} of {chapter.topics.length}
	</nav>

	<div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
		<div class="grid min-w-0 grid-cols-1 gap-4">
			<section class="overflow-hidden rounded-panel bg-surface shadow-object">
				<img src={landSrc(level)} alt="" class="h-20 w-full object-cover object-bottom sm:h-24 dark:brightness-[.78] dark:saturate-[.85]" />
				<div class="p-5 sm:p-7">
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="flex min-w-0 items-center gap-4">
							{#if topic.icon}<img src={topicIconSrc(topic.icon)} alt="" class="size-16 shrink-0 rounded-2xl bg-sunk p-1.5 sm:size-20 dark:bg-[#d4d4d4]" />{/if}
							<div class="min-w-0">
							<h1 class="m-0 text-[28px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[34px]">{topic.name}</h1>
							<p class="mt-1 mb-0 text-[15px] text-muted">{st.total} words · {st.learned} started · {Math.round(st.strength * 100)}% strong</p>
							</div>
						</div>
						{#if status === 'done'}<span class="rounded-lg bg-ok-soft px-3 py-1.5 text-[13px] font-semibold text-ok-ink">Check ✓ {score}/10</span>{/if}
					</div>
					<div class="mt-4 h-2 overflow-hidden rounded-full bg-line">
						<div class="h-full rounded-full bg-ok transition-[width] duration-700 ease-spring" style="width:{(st.learned / st.total) * 100}%"></div>
					</div>
					<div class="mt-5 flex flex-col gap-2 sm:flex-row">
						{#if st.fresh}
							<button type="button" class={buttonClass('primary', 'lg')} onclick={() => practiseTopic('learn', topic)}>Learn {Math.min(10, st.fresh)} new words<ArrowRight class="size-[18px]" /></button>
						{:else}
							<button type="button" class={buttonClass('primary', 'lg')} onclick={() => practiseTopic('learn', topic)}>Review with flashcards</button>
						{/if}
						<button type="button" class={buttonClass('secondary', 'lg')} onclick={() => practiseTopic('check', topic)}>{score ? 'Retake the check' : 'Topic check'}</button>
					</div>
				</div>
			</section>

			<section class="rounded-panel bg-surface p-4 shadow-object sm:p-6">
				<h2 class="mt-0 mb-3 text-[17px] font-bold text-ink">Practise</h2>
				<ModeGrid compact onpick={(m) => practiseTopic(m, topic)} />
			</section>

			<section class="rounded-panel bg-surface p-2 shadow-object sm:p-4">
				<h2 class="mx-2 mt-2 mb-2 text-[17px] font-bold text-ink">Words</h2>
				<WordList words={topic.words} />
			</section>
		</div>

		<aside class="grid min-w-0 grid-cols-1 content-start gap-4">
			<section class="rounded-panel bg-surface p-5 shadow-object">
				<div class="text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">Topic check</div>
				<h3 class="mt-1.5 mb-1 text-lg font-bold text-ink">{Math.min(CHECK_LENGTH, st.total)} mixed questions</h3>
				<p class="mt-0 mb-4 text-[14px] text-muted">Meaning, listening and tones. {Math.min(PASS_SCORE, Math.ceil(Math.min(CHECK_LENGTH, st.total) * 0.8))} right marks the topic done.</p>
				<button type="button" class="{buttonClass('primary', 'md')} w-full" onclick={() => practiseTopic('check', topic)}>{score ? 'Retake' : 'Start'} check</button>
			</section>
			<section class="rounded-panel bg-surface p-5 shadow-object">
				<WorkbookCard {level} topic={topic.name} />
			</section>
			{#if next}
				<a href="{base}/learn/{level}/{index + 2}" class="block rounded-panel bg-surface p-5 no-underline shadow-object transition-transform duration-300 ease-spring hover:-translate-y-0.5">
					<div class="text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">Next topic</div>
					<span class="mt-1 flex items-center gap-2.5">
						{#if next.icon}<img src={topicIconSrc(next.icon)} alt="" loading="lazy" class="size-10 shrink-0 rounded-xl bg-sunk p-0.5 dark:bg-[#d4d4d4]" />{/if}
						<b class="block text-[15.5px] text-ink">{next.name}</b>
					</span>
					<span class="font-zh text-[17px] text-muted" lang="zh-CN">{next.words.slice(0, 6).map((w) => w.s).join(' ')}</span>
				</a>
			{/if}
		</aside>
	</div>
{:else}
	<p class="text-muted">No such topic. <a href="{base}/learn/{level}" class="font-semibold text-ink">Back to HSK {level}</a>.</p>
{/if}
