<!-- A picture from an opened book, read from the shelf when it is shown. -->
<script lang="ts">
	import { getFile } from '$lib/reader/library';

	let { id, path }: { id: string; path: string } = $props();
	let src = $state('');

	$effect(() => {
		let url = '';
		let gone = false;
		void getFile(id, path)
			.catch(() => undefined)
			.then((blob) => {
				if (blob && !gone) src = url = URL.createObjectURL(blob);
			});
		return () => {
			gone = true;
			if (url) URL.revokeObjectURL(url);
		};
	});
</script>

{#if src}<img {src} alt="" class="mx-auto my-4 max-h-[min(70vh,var(--page-h,70vh))] max-w-full rounded-lg dark:brightness-90" />{/if}
