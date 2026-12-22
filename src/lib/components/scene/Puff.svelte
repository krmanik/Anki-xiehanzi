<!-- A soft round cloud that laps over the edge of a card. Decoration: never takes a click. -->
<script lang="ts">
	let { class: cls = '', flip = false }: { class?: string; flip?: boolean } = $props();
	const id = $props.id();
</script>

<svg
	viewBox="0 0 220 130"
	aria-hidden="true"
	class="pointer-events-none absolute drop-shadow-[0_10px_10px_rgb(40_110_160/0.18)] {flip ? '-scale-x-100' : ''} {cls}"
>
	<defs>
		<linearGradient id="{id}-g" x1="0" y1="0" x2="0" y2="1">
			<stop offset=".2" class="[stop-color:#fff] dark:[stop-color:#50708f]" />
			<stop offset="1" class="[stop-color:#cdebfa] dark:[stop-color:#2f4d6b]" />
		</linearGradient>
	</defs>
	<path
		d="M42 124C16 124 4 108 6 90C8 72 24 62 40 64C38 38 62 18 88 24C104 2 146 4 156 36C182 32 204 50 202 74C216 82 218 124 184 124Z"
		fill="url(#{id}-g)"
	/>
	<path d="M56 62C56 46 68 36 82 38M114 26C126 20 138 28 142 40" fill="none" stroke-width="7" stroke-linecap="round" class="stroke-white dark:stroke-[#6b8aa8]" />
</svg>
