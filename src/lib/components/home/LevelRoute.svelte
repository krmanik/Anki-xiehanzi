<!--
  The homepage's levels: the seven HSK levels as stops along a river, each a link to its level,
  and a boat that sails to the one pointed at. One colour only: the stops are plain until then.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { tr } from '$lib/tr';

	let { levels }: { levels: { level: string; words: number; topics: number }[] } = $props();

	/** The stop the boat is at. */
	let at = $state(0);
	const stop = (i: number) => `${((i + 0.5) / levels.length) * 100}%`;
	/** HSK 7–9 has words but no lessons. */
	const href = (l: { level: string; topics: number }) => `${base}${l.topics ? '/learn' : '/hsk/new'}/${l.level}`;
</script>

<nav class="relative pt-11 sm:pt-14" aria-label={tr('HSK levels')}>
	<!-- the boat -->
	<svg
		viewBox="0 0 80 66"
		class="absolute top-0 z-10 w-[52px] -translate-x-1/2 transition-[left] duration-700 ease-in-out motion-reduce:transition-none sm:w-[64px]"
		style="left: {stop(at)}"
		aria-hidden="true"
	>
		<path d="M38 50V3" stroke="#7a4a35" stroke-width="2.6" />
		<path d="M40 4C56 8 67 24 69 46C59 43 49 43 40 46Z" fill="#cf4a38" />
		<path d="M40 18C51 19 59 23 64 29M40 32C51 32 61 34 68 39" stroke="#a93a2d" stroke-width="1.7" fill="none" />
		<path d="M35 9C23 20 17 34 16 46C23 44 29 44 35 46Z" class="fill-[#ffe9bf]" />
		<path d="M4 49C18 53 58 53 76 46C71 59 62 63 54 63H20C12 63 6 57 4 49Z" fill="#7a4a35" />
	</svg>
	<div class="relative grid grid-cols-7">
		<!-- the river between the stops -->
		<svg viewBox="0 0 600 20" preserveAspectRatio="none" class="absolute top-[10px] max-[359px]:top-[6px] left-[7%] h-5 w-[86%] sm:top-[18px]" aria-hidden="true">
			<path
				d="M0 10Q25 0 50 10T100 10T150 10T200 10T250 10T300 10T350 10T400 10T450 10T500 10T550 10T600 10"
				fill="none"
				stroke-width="6"
				vector-effect="non-scaling-stroke"
				class="stroke-[#8fd3f2] dark:stroke-[#3a6d94]"
			/>
		</svg>
		{#each levels as l, i (l.level)}
			<a
				href={href(l)}
				onpointerenter={() => (at = i)}
				onfocus={() => (at = i)}
				class="group relative flex flex-col items-center gap-2 no-underline focus-visible:outline-none"
			>
				<span
					class="grid size-10 place-items-center rounded-full bg-surface text-[17px] font-bold text-ink tabular-nums ring-2 ring-[#8fd3f2] transition-colors group-hover:bg-fill group-hover:text-on-fill group-hover:ring-fill group-focus-visible:outline-3 group-focus-visible:outline-offset-3 group-focus-visible:outline-accent max-[359px]:size-8 max-[359px]:text-[14px] sm:size-14 sm:text-[21px] dark:ring-[#3a6d94]"
					><span class="sr-only">HSK&nbsp;</span>{l.level.replace('-', '–')}</span
				>
				<span class="text-[14px] whitespace-nowrap text-muted tabular-nums group-hover:text-ink max-sm:sr-only">{l.words.toLocaleString('en')}<span class="max-lg:sr-only"> {tr('words')}</span></span>
			</a>
		{/each}
	</div>
</nav>
