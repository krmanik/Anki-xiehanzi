<!--
  "Setup guide" beside an Anki connection error. Opens in a new tab so the
  deck being sent, and the modal it was sent from, are still there after.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { tr } from '$lib/tr';
</script>

<a
	href="{base}/docs/send-to-anki"
	target="_blank"
	rel="noopener"
	class="ms-1 font-semibold whitespace-nowrap text-warn-ink underline">{tr('Setup guide')}</a
>
