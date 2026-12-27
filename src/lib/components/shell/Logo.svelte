<script lang="ts">
	import { base } from '$app/paths';

	let {
		onclick,
		narrow = false
	}: {
		onclick?: () => void;
		/** In the header: the mark alone on the narrowest phones, so the buttons beside it fit. */
		narrow?: boolean;
	} = $props();
</script>

<a
	href="{base}/"
	{onclick}
	class="group flex items-center gap-2.5 rounded-card text-[17px] font-bold tracking-[-0.02em] text-ink no-underline focus-visible:outline-3 focus-visible:outline-accent sm:text-lg"
>
	<!-- 写 on a practice sheet, painted by ink_cast (scripts/brand-icon.py) -->
	<img
		src="{base}/img/brand/mark-128.png"
		alt=""
		width="34"
		height="34"
		class="size-[34px] shrink-0 transition-transform duration-[400ms] ease-spring group-hover:scale-[1.08] group-hover:-rotate-6"
	/>
	<span class="whitespace-nowrap {narrow ? 'max-[359px]:sr-only' : ''}">Anki-xiehanzi</span>
</a>
