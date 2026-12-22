<!-- A line of Chinese with pinyin over each word, as HSK 1 and 2 print it. -->
<script lang="ts">
	import { tokens, type Zh } from '$lib/learn/hskTest';

	let { zh, pinyin = true, fill, class: cls = '' }: { zh: Zh; pinyin?: boolean; /** Goes in the gap. */ fill?: string; class?: string } = $props();
	// Lines break between words, never inside one or before punctuation.
	const words = $derived(tokens(zh));
</script>

<span class="font-zh {cls}" lang="zh-CN">
	{#each words as w, i (i)}
		{#if w.t === '＿＿'}
			<span class="mx-1 inline-block min-w-[2.6em] border-b-2 border-ink/60 text-center text-ok-ink" aria-label={fill ? undefined : 'gap'}>{fill ?? ' '}</span>
		{:else if w.y && pinyin}<ruby class="mr-[0.18em] whitespace-nowrap">{w.t}<rt class="font-sans text-[0.55em] font-medium text-muted">{w.y}</rt></ruby>{#if /^\p{L}|^＿/u.test(words[i + 1]?.t ?? '')}<wbr />{/if}{:else}{w.t}{/if}
	{/each}
</span>
