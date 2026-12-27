<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { topicIconSrc } from '$lib/learn/art';
	import { CHECK_LENGTH, PASS_SCORE, topicStats, topicStatus } from '$lib/learn/progress';
	import { practiseTopic } from '$lib/learn/session.svelte';
	import { path, progress } from '$lib/learn/store.svelte';
	import { topicKey } from '$lib/learn/types';
	import { buttonClass } from '$lib/ui/styles';
	import ModeGrid from '$lib/components/learn/ModeGrid.svelte';
	import WordList from '$lib/components/learn/WordList.svelte';
	import WorkbookCard from '$lib/components/learn/WorkbookCard.svelte';
	import { tr, trn } from '$lib/tr';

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

{#if topic && st && chapter}
	<nav aria-label={tr('Breadcrumb')} class="mb-3 text-sm text-muted">
		<a href="{base}/learn/{level}" class="text-muted no-underline hover:text-ink">HSK {level}</a>
		<span aria-hidden="true" class="mx-1.5">›</span>{tr('Topic {n} of {all}', { n: index + 1, all: chapter.topics.length })}
	</nav>

	<div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
		<div class="grid min-w-0 grid-cols-1 gap-4">
			<section class="overflow-hidden rounded-card border border-line bg-surface shadow-object">
				<div class="p-5 sm:p-7">
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="flex min-w-0 items-center gap-4">
							{#if topic.icon}<img src={topicIconSrc(topic.icon)} alt="" class="size-16 shrink-0 rounded-2xl bg-sunk p-1.5 sm:size-20 dark:bg-[#d4d4d4]" />{/if}
							<div class="min-w-0">
							<h1 class="m-0 text-[28px] leading-tight font-bold tracking-[-0.035em] text-ink sm:text-[34px]">{tr(topic.name)}</h1>
							<p class="mt-1 mb-0 flex flex-wrap items-center gap-x-2 text-[15px] text-muted">
								{trn(st.total, '{n} word', '{n} words')}<span>·</span>{tr('{learned} learned', { learned: st.learned })}
								<span class="ms-1 inline-flex gap-[3px]" title={tr('Strength')} aria-label={tr('Strength {round} of 5', { round: Math.round(st.strength * 5) })}>
									{#each { length: 5 } as _, k (k)}<i class="h-1.5 w-3.5 rounded-full {Math.round(st.strength * 5) > k ? 'bg-ok' : 'bg-line'}"></i>{/each}
								</span>
							</p>
							</div>
						</div>
						{#if status === 'done'}<span class="rounded-lg bg-ok-soft px-3 py-1.5 text-[13px] font-semibold text-ok-ink">{tr('Check ✓ {score}/10', { score })}</span>{/if}
					</div>
					<div class="mt-4 h-2 overflow-hidden rounded-full bg-line">
						<div class="h-full rounded-full bg-ok transition-[width] duration-700 ease-spring" style="width:{(st.learned / st.total) * 100}%"></div>
					</div>
					<div class="mt-5 flex flex-col gap-2 sm:flex-row">
						{#if st.fresh}
							<button type="button" class={buttonClass('primary', 'lg')} onclick={() => practiseTopic('learn', topic)}>{tr('Learn {min} new words', { min: Math.min(10, st.fresh) })}<ArrowRight class="size-[18px]" /></button>
						{:else}
							<button type="button" class={buttonClass('primary', 'lg')} onclick={() => practiseTopic('learn', topic)}>{tr('Review with flashcards')}</button>
						{/if}
						<button type="button" class={buttonClass('secondary', 'lg')} onclick={() => practiseTopic('check', topic)}>
							{score ? tr('Retake the check') : tr('Topic check')}
							<span class="rounded-full bg-sunk px-2 py-0.5 text-[12px] font-semibold text-muted">{tr('{min} Qs · {min2} to pass', { min: Math.min(CHECK_LENGTH, st.total), min2: Math.min(PASS_SCORE, Math.ceil(Math.min(CHECK_LENGTH, st.total) * 0.8)) })}</span>
						</button>
					</div>
				</div>
			</section>

			<section class="rounded-card border border-line bg-surface p-4 shadow-object sm:p-6">
				<h2 class="mt-0 mb-3 text-[17px] font-bold text-ink">{tr('Practise')}</h2>
				<ModeGrid onpick={(m) => practiseTopic(m, topic)} />
			</section>

			<section class="rounded-card border border-line bg-surface p-2 shadow-object sm:p-4">
				<h2 class="mx-2 mt-2 mb-2 text-[17px] font-bold text-ink">{tr('Words')}</h2>
				<WordList words={topic.words} />
			</section>
		</div>

		<aside class="grid min-w-0 grid-cols-1 content-start gap-4">
			<section class="rounded-card border border-line bg-surface p-5 shadow-object">
				<WorkbookCard {level} topic={tr(topic.name)} />
			</section>
			{#if next}
				<a href="{base}/learn/{level}/{index + 2}" class="block rounded-card border border-line bg-surface p-5 no-underline shadow-object transition-transform duration-300 ease-spring hover:-translate-y-0.5">
					<div class="text-[11.5px] font-semibold tracking-[0.11em] text-muted uppercase">{tr('Next topic')}</div>
					<span class="mt-1 flex items-center gap-2.5">
						{#if next.icon}<img src={topicIconSrc(next.icon)} alt="" loading="lazy" class="size-10 shrink-0 rounded-xl bg-sunk p-0.5 dark:bg-[#d4d4d4]" />{/if}
						<b class="block text-[15.5px] text-ink">{tr(next.name)}</b>
					</span>
					<span class="font-zh text-[17px] text-muted" lang="zh-CN">{next.words.slice(0, 6).map((w) => w.s).join(' ')}</span>
				</a>
			{/if}
		</aside>
	</div>
{:else}
	<p class="text-muted">{tr('There is no such topic.')} <a href="{base}/learn/{level}" class="font-semibold text-ink">{tr('Back to HSK {level}', { level })}</a></p>
{/if}
