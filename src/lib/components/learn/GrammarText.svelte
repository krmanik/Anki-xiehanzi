<!-- A sentence with the words of its grammar point marked, or cut out. -->
<script lang="ts">
	import { pieces, type GrammarExample } from '$lib/learn/grammar';
	import { tr } from '$lib/tr';
	let { e, hide = false, class: extra = '' }: { e: GrammarExample; hide?: boolean; class?: string } = $props();
</script>

<span class="font-zh {extra}" lang="zh-CN">{#each pieces(e) as x, i (i)}{#if i % 2 === 0}{x}{:else if hide}<span class="mx-1 inline-block w-12 border-b-[2.5px] border-ink/60 align-[-3px]"><span class="sr-only">{tr('gap')}</span></span>{:else}<b class="text-ok-ink">{x}</b>{/if}{/each}</span>
