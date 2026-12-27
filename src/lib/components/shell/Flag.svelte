<!-- A language's round flag. The name beside it, or the button around it, says which it is. -->
<script lang="ts">
	import { base } from '$app/paths';
	import type { Language } from '$lib/meanings';

	let { language }: { language: Language } = $props();
</script>

<img src="{base}/img/flags/{language.flag}.svg" alt="" width="24" height="24" class="size-6 shrink-0 rounded-full ring-1 ring-black/10" />
