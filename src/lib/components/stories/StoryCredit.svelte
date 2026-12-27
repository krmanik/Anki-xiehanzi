<!-- Who made a story, where it comes from and what its licence is. -->
<script lang="ts">
	import type { Credit, Link } from '$lib/stories';
	import NoAiChip from './NoAiChip.svelte';
	import { tr } from '$lib/tr';

	let { credit, ai = false }: { credit: Credit; ai?: boolean } = $props();
	const people = $derived(
		(
			[
				[tr('Written by'), credit.author],
				[tr('Pictures by'), credit.illustrator],
				[tr('Translated by'), credit.translator],
				[tr('Read by'), credit.reader]
			] as const
		).filter(([, v]) => v)
	);
	const from = $derived([credit.source, credit.original].filter((l): l is Link => !!l));
	const a = 'font-semibold text-ink underline decoration-edge/60 underline-offset-3 hover:decoration-ink';
</script>

<dl class="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 text-[15px] leading-snug text-muted [&_dd]:m-0 [&_dd]:text-ink">
	{#each people as [role, name] (role)}<dt>{role}</dt><dd lang={/[㐀-鿿]/.test(name) ? 'zh-Hans' : undefined}>{name}</dd>{/each}
	<dt>{tr('From')}</dt>
	<dd>{#each from as l, i (l.url)}{i ? ', ' : ''}<a class={a} href={l.url} target="_blank" rel="noopener noreferrer">{l.name}</a>{/each}</dd>
	<dt>{tr('Licence')}</dt>
	<dd>{#if credit.licence.url}<a class={a} href={credit.licence.url} target="_blank" rel="noopener noreferrer">{credit.licence.name}</a> ({tr('pictures and sound made smaller')}){:else}{credit.licence.name}{/if}</dd>
	{#if credit.note}<dt>{tr('Text')}</dt><dd>{credit.note}</dd>{/if}
	{#if credit.cover}
		<dt>{tr('Cover')}</dt>
		<dd><a class={a} href={credit.cover.url} target="_blank" rel="noopener noreferrer">{credit.cover.title}</a>, {credit.cover.artist}, {credit.cover.date}. {credit.cover.museum}, {credit.cover.licence}</dd>
	{/if}
</dl>
<NoAiChip {ai} class="mt-4 ring-1 ring-line" />
