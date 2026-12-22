<!--
  Answers per day as a calendar: one column a week, months along the top,
  Mon / Wed / Fri down the side, a Less–More key. It fills the width it is
  given: `weeks` is the least it shows, and a wider card shows more weeks (up
  to a year) rather than leaving the right side empty. On a narrow screen it
  scrolls and starts at today.
-->
<script lang="ts">
	import { heatmap } from '$lib/learn/progress';
	import type { History } from '$lib/learn/progress';

	let { hist, today, weeks: least = 26 }: { hist: History; today: string; weeks?: number } = $props();

	/** Day labels column, a cell aimed at about 13 px, the gap between. */
	const LABEL = 26;
	const CELL = 13;
	const GAP = 3;
	const MAX_WEEKS = 53;
	let width = $state(0);
	const weeks = $derived(Math.max(least, Math.min(MAX_WEEKS, Math.floor((width - LABEL) / (CELL + GAP)))));

	const HEAT = ['bg-sunk dark:bg-line/70', 'bg-ok/30', 'bg-ok/55', 'bg-ok/80', 'bg-ok'];
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	const cells = $derived(heatmap(hist, today, weeks));
	const columns = $derived(Array.from({ length: weeks }, (_, w) => cells.slice(w * 7, w * 7 + 7)));
	/** A month's name over the week its 1st falls in (and over the first week, if there is room). */
	const labels = $derived(
		columns.map((col, w) => {
			const first = col.find((c) => c.key.endsWith('-01'));
			if (first) return MONTHS[Number(first.key.slice(5, 7)) - 1];
			if (w === 0 && Number(col[0].key.slice(8)) <= 20) return MONTHS[Number(col[0].key.slice(5, 7)) - 1];
			return '';
		})
	);
	const total = $derived(cells.reduce((n, c) => n + (c.future ? 0 : c.count), 0));
	const fmt = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

	let scroller = $state<HTMLElement>();
	$effect(() => {
		void weeks; // scroll to today again when the width changes the weeks shown
		if (scroller) scroller.scrollLeft = scroller.scrollWidth;
	});
</script>

<div bind:clientWidth={width}>
	<div bind:this={scroller} class="overflow-x-auto pb-1">
		<div class="grid min-w-max gap-x-[3px] gap-y-[3px] sm:min-w-0" style="grid-template-columns: 26px repeat({weeks}, minmax(9px, 1fr))">
			<span class="sticky left-0 bg-surface"></span>
			{#each labels as l, w (w)}
				<span class="h-4 overflow-visible text-[11px] leading-none whitespace-nowrap text-muted">{l}</span>
			{/each}
			{#each [0, 1, 2, 3, 4, 5, 6] as row (row)}
				<span class="sticky left-0 self-center bg-surface text-[10.5px] leading-none text-muted">{row === 1 ? 'Mon' : row === 3 ? 'Wed' : row === 5 ? 'Fri' : ''}</span>
				{#each columns as col, w (w)}
					{@const c = col[row]}
					<i
						class="aspect-square rounded-[3px] {c.future ? 'invisible' : HEAT[c.level]} {c.key === today ? 'ring-1 ring-ink/40 ring-inset' : ''}"
						title="{fmt(c.key)} · {c.count} {c.count === 1 ? 'answer' : 'answers'}"
					></i>
				{/each}
			{/each}
		</div>
	</div>
	<div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
		<span>{total.toLocaleString()} answers in the last {weeks >= 52 ? 'year' : `${Math.round(weeks / 4.35)} months`}</span>
		<span class="flex items-center gap-1" aria-hidden="true">
			Less
			{#each HEAT as h (h)}<i class="size-[10px] rounded-[2.5px] {h}"></i>{/each}
			More
		</span>
	</div>
</div>
