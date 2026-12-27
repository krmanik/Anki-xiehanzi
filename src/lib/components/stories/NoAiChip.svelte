<!-- Who wrote it: a person, or a machine. Every story says which. -->
<script lang="ts">
	import Bot from '@lucide/svelte/icons/bot';
	import Feather from '@lucide/svelte/icons/feather';
	import { tr } from '$lib/tr';
	let { ai = false, class: cls = '' }: { ai?: boolean; class?: string } = $props();
</script>

<span
	title={ai ? tr('Written by AI') : tr('Written by a person, not by AI')}
	class="inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[12px] leading-none font-semibold whitespace-nowrap {ai ? 'bg-warn-soft text-warn-ink' : 'bg-white/92 text-[#1c1c1c]'} {cls}"
>
	{#if ai}<Bot class="size-3.5" />AI{:else}<Feather class="size-3.5" />{tr('No AI')}{/if}
</span>
