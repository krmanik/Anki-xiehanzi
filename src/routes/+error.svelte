<!-- A wrong address, or a page that broke: the same picture card as an empty page. -->
<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import EmptyScene from '$lib/components/scene/EmptyScene.svelte';
	import { PAGE, SECTION_BUTTON, SECTION_LINK } from '$lib/ui';

	const lost = $derived(page.status === 404);
</script>

<div class="{PAGE} pt-10 pb-12">
	<h1 class="sr-only">{lost ? 'Page not found' : 'Something went wrong'}</h1>
	<EmptyScene
		art="dictionary"
		zh={lost ? '迷路' : '出错'}
		pinyin={lost ? 'mílù' : 'chūcuò'}
		title={lost ? 'This page is not here' : 'Something went wrong'}
		text={lost ? 'The address may have changed.' : 'Reload the page, or start again from home.'}
	>
		<a href="{base}/" class="{SECTION_BUTTON} px-3!">Home</a>
		<a href="{base}/learn" class="{SECTION_LINK} px-3!">Learn</a>
	</EmptyScene>
</div>
