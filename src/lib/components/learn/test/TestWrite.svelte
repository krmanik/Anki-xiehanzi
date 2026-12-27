<!-- A typed answer, or a sentence or essay with its character count. -->
<script lang="ts">
	import { COUNTED, type TestQuestion } from '$lib/learn/hskTest';
	import { tr } from '$lib/tr';

	interface Props {
		q: TestQuestion;
		value?: string;
		disabled?: boolean;
		onchange: (text: string) => void;
	}
	let { q, value = '', disabled = false, onchange }: Props = $props();
	const text = $derived(value.endsWith(COUNTED) ? value.slice(0, -1) : value);
	const count = $derived([...text.replace(/\s/g, '')].length);
	const box = 'w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 font-zh text-[19px] text-ink focus-visible:outline-3 focus-visible:outline-accent disabled:opacity-70';
</script>

{#if q.write !== undefined}
	<textarea lang="zh-CN" aria-label={tr('Answer {n}', { n: q.n })} rows={q.write > 30 ? 8 : 2} class="{box} block leading-relaxed" {disabled} value={text} oninput={(e) => onchange(e.currentTarget.value)}></textarea>
	{#if q.write}<div class="mt-1 text-end text-[13px] tabular-nums {count >= q.write ? 'text-ok-ink' : 'text-muted'}">{count}/{q.write}</div>{/if}
{:else}
	<input lang="zh-CN" aria-label={tr('Answer {n}', { n: q.n })} autocomplete="off" autocapitalize="off" spellcheck="false" class="{box} {q.answer.length > 2 ? '' : 'max-w-[120px]'}" {disabled} value={text} oninput={(e) => onchange(e.currentTarget.value)} />
{/if}
