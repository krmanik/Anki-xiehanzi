<!-- A cast member's speech bubble: a short Chinese line, its English under it. The tail points at the speaker. -->
<script lang="ts">
	import type { Line } from '$lib/learn/art';
	import { tr } from '$lib/tr';

	let { line, tail = 'left', class: cls = '' }: { line: Line; tail?: 'left' | 'bottom'; class?: string } = $props();
</script>

<span
	class="relative inline-flex flex-col rounded-2xl bg-surface px-3.5 py-2 text-start shadow-[0_2px_10px_rgb(0_0_0/0.08)] ring-1 ring-line motion-safe:animate-[xhz-pop_0.35s_var(--ease-spring)] {cls}"
	role="status"
>
	<span class="font-zh text-[16px] leading-tight font-semibold text-ink" lang="zh-CN">{line[0]}</span>
	<span class="text-[12.5px] leading-tight text-muted">{tr(line[1])}</span>
	<i
		class="absolute size-3 rotate-45 bg-surface {tail === 'left' ? 'top-1/2 -start-1.5 -translate-y-1/2 shadow-[-1px_1px_0_var(--color-line)]' : '-bottom-1.5 start-6 shadow-[1px_1px_0_var(--color-line)]'}"
		aria-hidden="true"
	></i>
</span>
