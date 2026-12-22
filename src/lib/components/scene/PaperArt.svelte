<!--
  The little pictures on the print templates: a practice sheet, or the two sides of a card,
  drawn the way the template prints. Decoration, hidden from readers.
-->
<script lang="ts" module>
	/** A line of boxes: `ink` characters are solid, `faint` ones are to trace, the rest are empty. */
	interface Row {
		ink?: string;
		faint?: string;
		boxes: number;
		size: number;
		/** Pinyin over the row, and the meaning beside it. */
		sound?: boolean;
		meaning?: boolean;
		strokes?: boolean;
		/** A wider gap after every second box: a word of two characters. */
		pairs?: boolean;
	}
	const row = (r: Partial<Row>): Row => ({ boxes: 7, size: 15, sound: true, ...r });
	const SHEETS: Record<string, Row[]> = {
		'char-grid': [row({ ink: '永', faint: '永永' }), row({ ink: '和', faint: '和和' }), row({ ink: '木', faint: '木木' })],
		'stroke-order': [row({ ink: '木', faint: '木木', strokes: true }), row({ ink: '大', faint: '大大', strokes: true })],
		'big-bold': [row({ ink: '大', faint: '大', boxes: 3, size: 34 })],
		'char-meaning': [row({ ink: '山', faint: '山山', meaning: true }), row({ ink: '水', faint: '水水', meaning: true }), row({ ink: '火', faint: '火火', meaning: true })],
		'blank-drill': [row({}), row({}), row({})],
		'sentence-copybook': [row({ ink: '我们学习中文', boxes: 6, size: 17 }), row({ faint: '我们学习中文', boxes: 6, size: 17, sound: false }), row({ boxes: 6, size: 17, sound: false })],
		'word-practice': [row({ ink: '朋友', faint: '朋友', boxes: 6, size: 16, pairs: true }), row({ ink: '学习', faint: '学习', boxes: 6, size: 16, pairs: true }), row({ ink: '中国', boxes: 6, size: 16, pairs: true })],
		'full-page': [row({ ink: '好', faint: '好好' }), ...[1, 2, 3].map(() => row({ sound: false }))]
	};
	/** The words on a card's front and back; `han` lines are the big ones. */
	const CARDS: Record<string, [front: string[], back: string[]]> = {
		classic: [['好'], ['hǎo', 'good']],
		reading: [['好', 'hǎo'], ['good']],
		recall: [['good'], ['好', 'hǎo']],
		'stroke-practice': [['好', '女 女 好'], ['hǎo', 'good']],
		'full-study': [['书'], ['書', 'shū', 'book · 本', 'HSK 1']],
		exam: [['好'], ['hǎo', 'good; well', 'HSK 1']]
	};
	const GROUNDS: [string, string][] = [
		['#8b9ff0', '#a6b6f7'],
		['#4bb0ee', '#74c3f3'],
		['#f0809f', '#f59db6'],
		['#fbcf47', '#fddc70'],
		['#4fc3a1', '#77d3b8'],
		['#f7976c', '#faaf8c']
	];
	const isHan = (s: string) => /[\u4e00-\u9fff]/.test(s);
</script>

<script lang="ts">
	let { id, n = 0 }: { id: string; n?: number } = $props();
	const ground = $derived(GROUNDS[n % GROUNDS.length]);

	const cells = $derived.by(() => {
		const out: { x: number; y: number; s: number; ch: string; ink: boolean }[] = [];
		const bars: { x: number; y: number; w: number; c: string }[] = [];
		const small: { x: number; y: number; ch: string }[] = [];
		let y = 24;
		for (const r of SHEETS[id] ?? []) {
			if (r.sound) {
				bars.push({ x: 56, y, w: 16, c: '#e0607f' });
				if (r.meaning) bars.push({ x: 76, y, w: 28, c: '#c9cfdc' });
				y += 6;
			}
			if (r.strokes) {
				['一', '十', '才', '木'].forEach((ch, i) => small.push({ x: 60 + i * 11, y: y + 5, ch }));
				y += 12;
			}
			for (let i = 0; i < r.boxes; i++) {
				const ch = [...(r.ink ?? '') + (r.faint ?? '')][i] ?? '';
				out.push({ x: 56 + i * r.size + (r.pairs ? Math.floor(i / 2) * 4 : 0), y, s: r.size, ch, ink: i < (r.ink ?? '').length });
			}
			y += r.size + 5;
		}
		return { out, bars, small };
	});
</script>

{#snippet han(ch: string, x: number, y: number, size: number, fill: string)}
	<text {x} {y} {fill} font-size={size} font-weight="700" text-anchor="middle" dominant-baseline="central" class={isHan(ch) ? 'font-zh' : 'font-sans'}>{ch}</text>
{/snippet}

{#snippet card(lines: string[])}
	{@const step = 60 / (lines.length + 1)}
	<rect x="-32" y="-37" width="64" height="78" rx="7" fill="#26343f" opacity=".16" />
	<rect x="-32" y="-40" width="64" height="78" rx="7" fill="#fff" />
	{#each lines as l, i (i)}{@render han(l, 0, -31 + step * (i + 1), isHan(l) && l.length === 1 ? (lines.length === 1 ? 38 : 24) : lines.length > 3 ? 9 : 12, i === 0 || isHan(l) ? '#26343f' : '#6b7480')}{/each}
{/snippet}

<svg viewBox="0 0 220 112" preserveAspectRatio="xMidYMid slice" class="block h-full w-full" aria-hidden="true">
	<rect width="220" height="112" fill={ground[0]} />
	<circle cx="110" cy="66" r="68" fill={ground[1]} />
	{#if CARDS[id]}
		<g transform="translate(76 58) rotate(-6)">{@render card(CARDS[id][0])}</g>
		<g transform="translate(146 58) rotate(5)">{@render card(CARDS[id][1])}</g>
	{:else}
		<rect x="49" y="17" width="126" height="110" rx="4" fill="#26343f" opacity=".16" />
		<rect x="46" y="13" width="126" height="110" rx="4" fill="#fff" />
		{#if id === 'study-page'}
			<rect x="56" y="23" width="40" height="40" rx="4" fill="#eef1fb" />{@render han('书', 76, 43.500, 30, '#26343f')}
			{#each [58, 44, 52, 36] as w, i (i)}<rect x="104" y={26 + i * 10} width={w} height="4.500" rx="2.200" fill={i ? '#c9cfdc' : '#e0607f'} />{/each}
			{#each [0, 1, 2, 3, 4, 5, 6] as i (i)}{#each [0, 1] as j (j)}<rect x={56 + i * 15} y={72 + j * 17} width="15" height="15" fill="none" stroke="#aebbea" />{/each}{/each}
		{:else}
			{#each cells.bars as b (`${b.x}-${b.y}`)}<rect x={b.x} y={b.y - 1} width={b.w} height="3.600" rx="1.800" fill={b.c} />{/each}
			{#each cells.small as s (`${s.x}-${s.y}`)}{@render han(s.ch, s.x, s.y, 9, '#6b7480')}{/each}
			{#each cells.out as c (`${c.x}-${c.y}`)}
				<rect x={c.x} y={c.y} width={c.s} height={c.s} fill="none" stroke="#aebbea" />
				<path d="M{c.x + c.s / 2} {c.y}v{c.s}M{c.x} {c.y + c.s / 2}h{c.s}" stroke="#dbe1f6" stroke-width=".7" stroke-dasharray="1.5 1.5" />
				{#if c.ch}{@render han(c.ch, c.x + c.s / 2, c.y + c.s / 2 + 0.5, c.s * 0.78, c.ink ? '#26343f' : '#c3c9d6')}{/if}
			{/each}
		{/if}
	{/if}
</svg>
