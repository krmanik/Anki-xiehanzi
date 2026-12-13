<!--
  One of the Learn cast, alive like in the Ink Brush app: a slow breath and a
  blink now and then. The blink is a second picture (eyes shut) laid over the
  first; both are painted by ink_cast (`scripts/learn-art.py`). Kept simple on
  purpose: no bobbing or tilting (it read as jittery). Still when the
  visitor asks for reduced motion. Size it with a height class.
-->
<script lang="ts">
	import { castSrc, type CastPose } from '$lib/learn/art';

	let { pose, class: cls = '' }: { pose: CastPose; class?: string } = $props();

	/** People on one screen should not blink together: the offset follows the name. */
	const delay = $derived(-([...pose].reduce((n, c) => n + c.charCodeAt(0), 0) % 36) / 10);
</script>

<span class="xhz-cast pointer-events-none relative inline-block {cls}" style="--cast-delay:{delay}s" aria-hidden="true">
	<img src={castSrc(pose)} alt="" class="block h-full w-auto" />
	<img src={castSrc(pose, true)} alt="" class="xhz-blink absolute inset-0 h-full w-auto opacity-0" />
</span>
