<!--
  A grammar drill, full screen: tap words into order, or pick what fills the
  gap. The answer shows at once with the sentence, its reading and its sound.
-->
<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import X from '@lucide/svelte/icons/x';
	import { onDestroy } from 'svelte';
	import { stopSpeaking } from '$lib/dict/audio';
	import { playExample } from '$lib/learn/exampleAudio';
	import { isAnswer, patternOf, spoken, type DrillQuestion } from '$lib/learn/grammar';
	import { sfx } from '$lib/learn/sfx.svelte';
	import { browserBars } from '$lib/ui/browserBars';
	import { modalFocus } from '$lib/ui/modalFocus';
	import { buttonClass, ICON_BUTTON, LEARN_CARD, LEARN_TILE } from '$lib/ui/styles';
	import Cast from './Cast.svelte';
	import GrammarText from './GrammarText.svelte';
	import { tr } from '$lib/tr';

	interface Props {
		questions: DrillQuestion[];
		onfinish: (right: DrillQuestion[]) => void;
		onagain: () => void;
		onclose: () => void;
	}
	let { questions, onfinish, onagain, onclose }: Props = $props();

	let i = $state(0);
	let given = $state('');
	let checked = $state(false);
	/** Order: indexes of the tapped words. */
	let line = $state<number[]>([]);
	let good = $state.raw<DrillQuestion[]>([]);
	const q = $derived(questions[Math.min(i, questions.length - 1)]);
	const over = $derived(i >= questions.length);
	const ok = $derived(checked && isAnswer(q, given));

	function check(answer: string) {
		if (checked) return;
		given = answer;
		checked = true;
		const right = isAnswer(q, answer);
		if (right) good = [...good, q];
		sfx.play(right ? 'right' : 'wrong');
		say();
	}
	const say = () => void playExample(spoken(q.e)).catch(() => {});
	/** Chinese often allows a second order; the learner may count it. */
	function count() {
		given = q.answer;
		good = [...good, q];
	}
	function next() {
		i++;
		given = '';
		checked = false;
		line = [];
		stopSpeaking();
		if (i === questions.length) {
			sfx.play('done');
			onfinish(good);
		}
	}
	function tap(k: number) {
		if (checked) return;
		line = line.includes(k) ? line.filter((x) => x !== k) : [...line, k];
		if (line.length === q.options.length) check(line.map((x) => q.options[x]).join(''));
	}
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') return onclose();
		if (over || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
		if (checked) {
			if ((e.key === 'Enter' || e.key === ' ') && !(e.target as HTMLElement).closest?.('button')) {
				e.preventDefault();
				next();
			}
			return;
		}
		const n = Number(e.key) - 1;
		if (n >= 0 && n < q.options.length) {
			if (q.kind === 'gap') check(q.options[n]);
			else tap(n);
		} else if (e.key === 'Backspace') line = line.slice(0, -1);
	}
	onDestroy(stopSpeaking);
	const TILE = `${LEARN_TILE} min-h-12 px-3.5 font-zh text-[20px]`;
</script>

<svelte:window {onkeydown} />

<div use:modalFocus use:browserBars={{ top: 'surface', bottom: 'ground' }} class="xhz-learn fixed inset-0 z-50 flex flex-col bg-ground outline-none" role="dialog" aria-modal="true" aria-label={tr('Grammar practice')}>
	<header class="flex items-center gap-3 border-b border-line bg-surface px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 sm:px-6">
		<button type="button" class={ICON_BUTTON} aria-label={tr('Close')} onclick={onclose}><X class="size-5" /></button>
		<div class="h-2.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={tr('Progress')} aria-valuenow={i} aria-valuemin={0} aria-valuemax={questions.length}>
			<div class="h-full rounded-full bg-ok transition-[width] duration-500" style="width:{(i / questions.length) * 100}%"></div>
		</div>
		<span class="text-sm font-semibold text-muted tabular-nums">{Math.min(i + 1, questions.length)}/{questions.length}</span>
	</header>
	<div class="flex-1 overflow-y-auto px-4 py-5 sm:py-8">
		<div class="mx-auto w-full max-w-[680px]">
			{#if over}
				<div class="{LEARN_CARD} p-7 text-center sm:p-10">
					<Cast pose={good.length >= questions.length * 0.6 ? 'teacher-lin-cheer' : 'teacher-lin-point'} class="h-36" />
					<div class="mt-2 text-[60px] leading-none font-extrabold tracking-[-0.04em] text-ink tabular-nums">{good.length}<span class="text-[28px] text-muted">/{questions.length}</span></div>
					<div class="mt-6 flex justify-center gap-2">
						<button type="button" class={buttonClass('primary', 'lg')} onclick={onagain}>{tr('Again')}</button>
						<button type="button" class={buttonClass('secondary', 'lg')} onclick={onclose}>{tr('Done')}</button>
					</div>
				</div>
			{:else}
				<div class="{LEARN_CARD} p-5 sm:p-8">
					<div class="text-[13.5px] font-semibold text-muted">{q.kind === 'gap' ? tr('Fill the gap') : tr('Put the words in order')}</div>
					<p class="mt-1 mb-5 text-[20px] leading-snug font-bold text-ink" lang="en">{q.e.en}</p>
					{#if q.kind === 'gap'}
						<p class="mt-0 mb-5 text-[25px] leading-relaxed text-ink"><GrammarText e={q.e} hide={!checked} /></p>
						{#if !checked}
							<div class="grid grid-cols-2 gap-2.5" role="group" aria-label={tr('Choices')}>
								{#each q.options as o (o)}<button type="button" class={TILE} onclick={() => check(o)}><span lang="zh-CN">{o}</span></button>{/each}
							</div>
						{/if}
					{:else}
						<div class="mb-4 flex min-h-[68px] flex-wrap content-start gap-2 border-b-2 border-line pb-3" aria-label={tr('Your sentence')}>
							{#each line as k (k)}<button type="button" class="{TILE} {checked ? (ok ? 'border-ok bg-ok-soft' : 'border-err bg-err-soft') : ''}" disabled={checked} onclick={() => tap(k)}><span lang="zh-CN">{q.options[k]}</span></button>{/each}
						</div>
						{#if !checked}
							<div class="flex flex-wrap gap-2" role="group" aria-label={tr('Words')}>
								{#each q.options as o, k (k)}<button type="button" class="{TILE} {line.includes(k) ? 'invisible' : ''}" onclick={() => tap(k)}><span lang="zh-CN">{o}</span></button>{/each}
							</div>
						{/if}
					{/if}
					{#if checked}
						<div class="rounded-xl p-4 {ok ? 'bg-ok-soft' : 'bg-err-soft'}" role="status">
							<div class="flex items-start gap-3">
								<div class="min-w-0 flex-1">
									<b class="text-[17px] {ok ? 'text-ok-ink' : 'text-err-ink'}">{ok ? tr('Right^correct') : q.kind === 'gap' ? tr('It is {answer}', { answer: q.answer }) : tr('The usual order')}</b>
									<p class="mt-1 mb-0 text-[22px] leading-snug text-ink"><GrammarText e={q.e} /></p>
									<p class="mt-1 mb-0 text-[15px] text-muted">{q.e.y}</p>
								</div>
								<button type="button" class={ICON_BUTTON} aria-label={tr('Play the sentence')} onclick={say}><Volume2 class="size-5" /></button>
							</div>
							<p class="mt-3 mb-0 border-t border-ink/10 pt-3 text-[14.5px] text-ink"><b class="font-zh" lang="zh-CN">{patternOf(q.point)}</b> · {tr(q.point.note)}</p>
						</div>
						<div class="mt-4 flex items-center gap-2">
							<button type="button" class={buttonClass('primary', 'lg')} onclick={next}>{i + 1 === questions.length ? tr('Result') : tr('Next')}<ArrowRight class="size-[18px]" /></button>
							{#if !ok && q.kind === 'order'}<button type="button" class={buttonClass('ghost', 'lg')} onclick={count}>{tr('Mine is fine too')}</button>{/if}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>
