<!--
  The homepage's level picker: the seven HSK levels as stops along a river, and a boat that
  sails to the one picked. One colour only: the stops are plain, the picked one is filled.
-->
<script lang="ts">
	let { levels, value = $bindable() }: { levels: { level: string; words: number }[]; value: string } = $props();

	const at = $derived(levels.findIndex((l) => l.level === value));
	const stop = (i: number) => `${((i + 0.5) / levels.length) * 100}%`;
</script>

<div class="relative pt-11 sm:pt-14" role="group" aria-label="HSK level">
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
		<svg viewBox="0 0 600 20" preserveAspectRatio="none" class="absolute top-[10px] left-[7%] h-5 w-[86%] sm:top-[18px]" aria-hidden="true">
			<path
				d="M0 10Q25 0 50 10T100 10T150 10T200 10T250 10T300 10T350 10T400 10T450 10T500 10T550 10T600 10"
				fill="none"
				stroke-width="6"
				vector-effect="non-scaling-stroke"
				class="stroke-[#8fd3f2] dark:stroke-[#3a6d94]"
			/>
		</svg>
		{#each levels as l (l.level)}
			{@const on = l.level === value}
			<button
				type="button"
				aria-pressed={on}
				onclick={() => (value = l.level)}
				class="group relative flex cursor-pointer flex-col items-center gap-2 border-0 bg-transparent p-0 focus-visible:outline-none"
			>
				<span
					class="grid size-10 place-items-center rounded-full text-[17px] font-bold tabular-nums ring-2 transition-colors group-focus-visible:outline-3 group-focus-visible:outline-offset-3 group-focus-visible:outline-accent sm:size-14 sm:text-[21px] {on
						? 'bg-fill text-on-fill ring-fill'
						: 'bg-surface text-ink ring-[#8fd3f2] group-hover:bg-[#e3f5fd] dark:ring-[#3a6d94] dark:group-hover:bg-[#1f3a52]'}"
					><span class="sr-only">HSK&nbsp;</span>{l.level.replace('-', '–')}</span
				>
				<span class="text-[14px] tabular-nums max-sm:sr-only {on ? 'font-bold text-ink' : 'text-muted'}">{l.words.toLocaleString('en')}<span class="sr-only"> words</span></span>
			</button>
		{/each}
	</div>
</div>
