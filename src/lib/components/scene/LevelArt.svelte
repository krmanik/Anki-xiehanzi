<!-- An HSK level's picture (the next stop on the river, from a boat to the summit) with its number in brush strokes. -->
<script lang="ts" module>
	const files = import.meta.glob<string>('../../assets/scenes/level-*.svg', { eager: true, query: '?url', import: 'default' });
	const NUMBERS: Record<string, string> = { '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六', '7-9': '七至九' };
</script>

<script lang="ts">
	import { NUMERAL_STROKES } from '$lib/learn/numeralStrokes';

	let { level, number = true, class: cls = 'h-full' }: { level: string; number?: boolean; class?: string } = $props();
	const src = $derived(files[`../../assets/scenes/level-${level[0]}.svg`]);
	const chars = $derived([...(NUMBERS[level] ?? '')]);
</script>

<div class="relative w-full overflow-hidden {cls}" aria-hidden="true">
	<img {src} alt="" class="absolute inset-0 size-full object-cover object-bottom" />
	{#if number}
		<span class="absolute top-1/2 flex -translate-y-1/2 {chars.length > 1 ? 'left-[4%] w-[42%]' : 'left-[7%] w-[25%]'}">
			{#each chars as c (c)}<svg viewBox="0 0 1024 1024" class="min-w-0 flex-1 drop-shadow-[0_2px_3px_rgb(0_0_0/0.18)]"><path d={NUMERAL_STROKES[c]} transform="translate(0 900) scale(1 -1)" fill="#fff" /></svg>{/each}
		</span>
	{/if}
</div>
