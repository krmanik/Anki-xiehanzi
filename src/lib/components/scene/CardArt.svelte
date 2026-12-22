<!--
  The flat pictures on the homepage's six cards, all ours: a practice sheet, a pop-up book,
  a test paper, Anki cards, workbooks and a magnifier. Decoration, hidden from readers.
-->
<script lang="ts" module>
	export type ArtId = 'learn' | 'read' | 'hsk' | 'anki' | 'print' | 'dictionary';
</script>

<script lang="ts">
	/** `bare` leaves out the coloured ground, for a page that has its own. */
	let { id, bare = false }: { id: ArtId; bare?: boolean } = $props();
</script>

{#snippet burst(x: number, y: number, r: number, c: string)}
	<g transform="translate({x} {y})" stroke={c} stroke-width="3.4" stroke-linecap="round">
		{#each [0, 45, 90, 135, 180, 225, 270, 315] as a (a)}<path d="M0 {-r * 0.5}V{-r}" transform="rotate({a})" />{/each}
	</g>
{/snippet}

{#snippet bars(x: number, y: number, s: number)}
	<g transform="translate({x} {y}) scale({s})" fill="#fff" opacity=".55"><rect width="70" height="9" rx="4.5" /><rect x="16" y="-10" width="38" height="9" rx="4.5" /><rect x="-18" y="10" width="54" height="9" rx="4.5" /></g>
{/snippet}

{#snippet han(ch: string, x: number, y: number, size: number, fill: string)}
	<text {x} {y} {fill} font-size={size} font-weight="700" text-anchor="middle" dominant-baseline="central" class="font-zh" lang="zh-Hans">{ch}</text>
{/snippet}

<svg viewBox="0 0 360 236" preserveAspectRatio="xMidYMid slice" class="block h-full w-full" aria-hidden="true">
	{#if id === 'learn'}
		<rect width="360" height="236" fill="#4bb0ee" />
		<circle cx="180" cy="150" r="112" fill="#6cc1f4" />
		{@render bars(44, 58, 0.8)}{@render bars(278, 84, 0.7)}
		{@render burst(70, 110, 17, '#d9f1ff')}{@render burst(306, 52, 13, '#ffe07a')}
		<path d="M0 206C70 188 130 196 190 204C250 212 310 198 360 190V236H0Z" fill="#2c8fd0" />
		<!-- practice sheet -->
		<g transform="rotate(-5 172 130)">
			<rect x="104" y="58" width="136" height="150" rx="8" fill="#1f78b5" opacity=".35" transform="translate(5 7)" />
			<rect x="104" y="58" width="136" height="150" rx="8" fill="#fff" />
			<rect x="116" y="70" width="112" height="112" fill="none" stroke="#ef6a5a" stroke-width="3" />
			<path d="M172 70V182M116 126H228M116 70L228 182M228 70L116 182" stroke="#f6b3aa" stroke-width="1.8" stroke-dasharray="5 5" />
			{@render han('学', 172, 127, 92, '#26343f')}
			<rect x="118" y="190" width="46" height="7" rx="3.5" fill="#cfe4f1" /><rect x="170" y="190" width="30" height="7" rx="3.5" fill="#cfe4f1" />
		</g>
		<!-- brush -->
		<g transform="translate(232 158) rotate(28)">
			<rect x="-7" y="-128" width="14" height="96" rx="6" fill="#c9803d" /><rect x="-7" y="-128" width="5" height="96" rx="2.5" fill="#e29a55" />
			<rect x="-8.5" y="-40" width="17" height="16" rx="3" fill="#ffd45e" /><path d="M-9-25H9C12-6 6 8 0 24C-6 8-12-6-9-25Z" fill="#fff4dc" /><path d="M-7 0C-4 10-2 17 0 24C2 17 4 10 7 0C2 4-2 4-7 0Z" fill="#26343f" />
			<path d="M0-128V-140" stroke="#d4513d" stroke-width="3" /><circle cy="-142" r="4" fill="#d4513d" />
		</g>
		<!-- ink stone -->
		<ellipse cx="292" cy="204" rx="42" ry="13" fill="#26343f" /><ellipse cx="292" cy="199" rx="42" ry="13" fill="#465765" /><ellipse cx="292" cy="199" rx="29" ry="8" fill="#18222b" /><path d="M276 197Q290 193 304 197" stroke="#6f8597" stroke-width="2.4" fill="none" stroke-linecap="round" />
		<!-- blocks -->
		<rect x="34" y="168" width="46" height="46" rx="8" fill="#e5a92c" /><rect x="34" y="164" width="46" height="46" rx="8" fill="#ffc94a" />{@render han('你', 57, 187, 28, '#6b4300')}
		<g transform="rotate(8 66 142)"><rect x="46" y="124" width="42" height="42" rx="8" fill="#c94636" /><rect x="46" y="120" width="42" height="42" rx="8" fill="#ef6a5a" />{@render han('好', 67, 141, 25, '#fff')}</g>
	{:else if id === 'read'}
		{#if !bare}<rect width="360" height="236" fill="#58cfae" /><circle cx="180" cy="152" r="116" fill="#74dabd" />{/if}
		{@render bars(52, 76, 0.75)}{@render bars(276, 52, 0.8)}
		<!-- scene rising from the page -->
		<path d="M92 178C98 120 112 84 128 84C146 84 154 118 164 178Z" fill="#2f9f8e" /><path d="M100 178C106 124 116 94 126 92C124 116 130 140 126 178Z" fill="#4db7a4" />
		<path d="M196 178C204 126 220 96 240 98C260 100 266 136 274 178Z" fill="#2f9f8e" /><path d="M206 178C212 134 226 108 238 106C234 130 238 152 232 178Z" fill="#4db7a4" />
		<path d="M140 178C146 144 156 122 172 122C192 122 200 148 208 178Z" fill="#238676" />
		<g transform="translate(182 172)">
			<rect x="-24" y="-30" width="48" height="30" fill="#fff6e3" /><rect x="4" y="-30" width="20" height="30" fill="#f1dfbf" /><path d="M-7 0V-14C-7-22 7-22 7-14V0Z" fill="#7c3427" /><path d="M-42-32C-30-32-26-40-22-48H22C26-40 30-32 42-32L34-27H-34Z" fill="#d4513d" /><rect x="-15" y="-64" width="30" height="17" fill="#fff6e3" /><path d="M-28-64C-20-64-16-72-12-78H12C16-72 20-64 28-64L22-60H-22Z" fill="#d4513d" /><path d="M0-78V-88" stroke="#ffd45e" stroke-width="3.4" stroke-linecap="round" />
		</g>
		<ellipse cx="118" cy="156" rx="15" ry="22" fill="#f394ae" /><path d="M118 184V150M118 166L126 158" stroke="#7a4a35" stroke-width="3" stroke-linecap="round" />
		<ellipse cx="248" cy="160" rx="13" ry="19" fill="#f4b73f" /><path d="M248 186V154M248 168L241 161" stroke="#7a4a35" stroke-width="3" stroke-linecap="round" />
		<!-- open book -->
		<path d="M46 184C92 168 146 172 180 188C214 172 268 168 314 184V220C268 206 214 208 180 224C146 208 92 206 46 220Z" fill="#c94636" />
		<path d="M54 178C96 163 148 167 180 183V216C148 201 96 199 54 212Z" fill="#fff" /><path d="M306 178C264 163 212 167 180 183V216C212 201 264 199 306 212Z" fill="#eaf6f1" />
		<path d="M74 185C100 178 134 180 160 189M74 196C100 189 134 191 160 200M286 185C260 178 226 180 200 189M286 196C260 189 226 191 200 200" stroke="#a9d9cb" stroke-width="4" stroke-linecap="round" fill="none" />
		<!-- a word tapped -->
		<path d="M262 104h62a9 9 0 0 1 9 9v34a9 9 0 0 1-9 9h-34l-13 13v-13h-15a9 9 0 0 1-9-9v-34a9 9 0 0 1 9-9Z" fill="#fff" />{@render han('桃花', 293, 130, 24, '#d61f5b')}
		<!-- sound -->
		<g transform="translate(62 116)"><circle r="25" fill="#ef6a5a" /><path d="M-13-5H-6L4-13V13L-6 5H-13Z" fill="#fff" /><path d="M9-7Q14 0 9 7" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" /></g>
	{:else if id === 'hsk'}
		<rect width="360" height="236" fill="#fbcf47" />
		<circle cx="180" cy="146" r="114" fill="#fddc70" />
		{@render burst(62, 64, 19, '#fff6d3')}{@render burst(318, 122, 13, '#fff')}{@render burst(92, 142, 9, '#ef8a3a')}
		<path d="M0 210C80 194 140 206 200 210C260 214 320 204 360 198V236H0Z" fill="#eda92f" />
		<!-- answer sheet -->
		<g transform="rotate(4 178 128)">
			<rect x="112" y="40" width="132" height="172" rx="9" fill="#c27f14" opacity=".35" transform="translate(5 7)" /><rect x="112" y="40" width="132" height="172" rx="9" fill="#fff" />
			<path d="M121 40H235A9 9 0 0 1 244 49V72H112V49A9 9 0 0 1 121 40Z" fill="#ef6a5a" />{@render han('考试', 178, 57, 21, '#fff')}
			{#each [92, 120, 148, 176] as y, r (y)}
				<rect x="126" y={y - 4} width="26" height="8" rx="4" fill="#e6dfd0" />
				{#each [172, 198, 224] as x, k (x)}
					{@const on = k === [1, 0, 2, 1][r]}
					<circle cx={x} cy={y} r="9.5" fill={on ? '#26a06d' : '#fff'} stroke={on ? '#26a06d' : '#d8cfbc'} stroke-width="2.6" />
					{#if on}<path d="M{x - 4.4} {y}l3.2 3.6 6-7" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round" />{/if}
				{/each}
			{/each}
		</g>
		<!-- pencil -->
		<g transform="translate(262 158) rotate(34)"><rect x="-10" y="-96" width="20" height="92" fill="#3e8fd6" /><rect x="-10" y="-96" width="7" height="92" fill="#6cb1ea" /><rect x="-10" y="-108" width="20" height="13" fill="#d7dee6" /><path d="M-10-108V-114A10 8 0 0 1 10-114V-108Z" fill="#f394ae" /><path d="M-10-4H10L0 22Z" fill="#ffe3b8" /><path d="M-4 12H4L0 22Z" fill="#26343f" /></g>
		<!-- medal -->
		<g transform="translate(72 176)"><path d="M-20 6L-32 44L-16 38L-7 50L2 14ZM20 6L32 44L16 38L7 50L-2 14Z" fill="#d4513d" /><circle r="32" fill="#e88f1d" /><circle cy="-3" r="32" fill="#ffb938" /><circle cy="-3" r="23" fill="#fff3cd" /><text y="-2" text-anchor="middle" dominant-baseline="central" font-size="17" font-weight="800" fill="#a75a00">HSK</text></g>
	{:else if id === 'anki'}
		<rect width="360" height="236" fill="#f4895b" />
		<circle cx="180" cy="142" r="114" fill="#f79d73" />
		{@render bars(40, 66, 0.75)}{@render bars(284, 44, 0.65)}
		{@render burst(302, 96, 15, '#ffe07a')}{@render burst(56, 118, 11, '#fff')}
		<path d="M0 212C70 198 130 206 190 212C260 218 310 206 360 200V236H0Z" fill="#dd6a3e" />
		<g transform="rotate(-15 180 230)"><rect x="98" y="54" width="104" height="146" rx="11" fill="#2d72b8" /><rect x="98" y="50" width="104" height="146" rx="11" fill="#4b9be2" />{@render han('听', 140, 98, 44, '#fff')}</g>
		<g transform="rotate(15 180 230)"><rect x="158" y="54" width="104" height="146" rx="11" fill="#1f8a63" /><rect x="158" y="50" width="104" height="146" rx="11" fill="#3cb487" />{@render han('写', 220, 98, 44, '#fff')}</g>
		<rect x="122" y="46" width="116" height="160" rx="12" fill="#b34a22" opacity=".4" transform="translate(0 6)" /><rect x="122" y="46" width="116" height="160" rx="12" fill="#fff" />
		{@render han('好', 180, 98, 66, '#c2361f')}
		<text x="180" y="150" text-anchor="middle" font-size="19" font-weight="700" fill="#26343f">hǎo</text>
		<path d="M140 163H220" stroke="#eedfd8" stroke-width="2.4" />
		<text x="180" y="185" text-anchor="middle" font-size="15" fill="#5f6b74">good</text>
		<path d="M80 172l8.6 18 19.8 2.4-14.6 13.6 3.8 19.6L80 216l-17.6 9.6 3.8-19.6-14.6-13.6 19.8-2.4Z" fill="#ffd45e" stroke="#e9a92b" stroke-width="3" stroke-linejoin="round" />
		<g transform="translate(284 184)"><circle cy="4" r="27" fill="#4a4fa8" /><circle r="27" fill="#6a70d4" /><path d="M0-13V8M-9-1L0 9L9-1M-11 15H11" stroke="#fff" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round" /></g>
	{:else if id === 'print'}
		<rect width="360" height="236" fill="#8b9ff0" />
		<circle cx="180" cy="146" r="116" fill="#a2b3f6" />
		{@render bars(48, 60, 0.75)}{@render burst(310, 62, 16, '#e6ebff')}{@render burst(58, 120, 10, '#ffe07a')}
		<path d="M0 206H360V236H0Z" fill="#6379d6" /><path d="M0 206H360V212H0Z" fill="#7a8fe6" />
		<!-- workbooks -->
		<g transform="rotate(-6 100 206)"><rect x="66" y="84" width="80" height="122" rx="5" fill="#1b7a4d" /><rect x="74" y="84" width="72" height="122" rx="5" fill="#33a873" />{@render han('一', 110, 126, 44, '#fff')}<rect x="88" y="166" width="44" height="9" rx="4.5" fill="#fff" opacity=".85" /><rect x="96" y="181" width="28" height="7" rx="3.5" fill="#fff" opacity=".55" /></g>
		<rect x="138" y="62" width="88" height="144" rx="5" fill="#b83a2c" /><rect x="147" y="62" width="79" height="144" rx="5" fill="#e4604c" /><rect x="158" y="76" width="57" height="57" rx="4" fill="#fff" /><path d="M186.500 76V133M158 104.500H215" stroke="#f3b9b0" stroke-width="1.8" stroke-dasharray="4 4" />{@render han('水', 186.5, 105, 42, '#26343f')}<rect x="162" y="148" width="49" height="9" rx="4.5" fill="#fff" opacity=".9" /><rect x="170" y="164" width="33" height="7" rx="3.5" fill="#fff" opacity=".55" />
		<!-- printed sheet -->
		<g transform="rotate(7 262 206)"><rect x="228" y="98" width="82" height="110" rx="4" fill="#4a5cb4" opacity=".4" transform="translate(4 4)" /><rect x="228" y="98" width="82" height="110" rx="4" fill="#fff" />
			{#each [110, 134, 158, 182] as y, r (y)}{#each [236, 254, 272, 290] as x, k (x)}<rect {x} {y} width="16" height="16" fill="none" stroke="#c3ccf4" stroke-width="1.6" />{#if k < 3}{@render han('人口山木'[r], x + 8, y + 8.5, 13, k ? '#b9c0d6' : '#26343f')}{/if}{/each}{/each}
		</g>
		<g transform="translate(300 206) rotate(-58)"><rect x="0" y="-7" width="66" height="12" fill="#ffc94a" /><rect x="0" y="-7" width="66" height="4" fill="#ffe08d" /><path d="M0-7V5L-15-1Z" fill="#ffe3b8" /><path d="M-9-3.600V1.400L-15-1Z" fill="#26343f" /><rect x="66" y="-7" width="9" height="12" fill="#f394ae" /></g>
	{:else}
		<rect width="360" height="236" fill="#f0809f" />
		<circle cx="180" cy="142" r="116" fill="#f496b0" />
		{@render bars(42, 54, 0.7)}{@render bars(290, 80, 0.6)}{@render burst(64, 104, 13, '#ffe7ee')}{@render burst(306, 48, 16, '#ffe07a')}
		<path d="M0 210C70 198 130 204 190 210C260 216 310 206 360 200V236H0Z" fill="#d75f82" />
		<!-- parts -->
		<rect x="34" y="136" width="66" height="66" rx="11" fill="#2d72b8" /><rect x="34" y="131" width="66" height="66" rx="11" fill="#4b9be2" />{@render han('女', 67, 164, 42, '#fff')}
		<rect x="262" y="136" width="66" height="66" rx="11" fill="#d8931b" /><rect x="262" y="131" width="66" height="66" rx="11" fill="#ffc03f" />{@render han('子', 295, 164, 42, '#6b4300')}
		<!-- magnifier -->
		<g transform="translate(226 164) rotate(-45)"><rect x="-11" y="0" width="22" height="66" rx="10" fill="#7c3427" /><rect x="-11" y="0" width="8" height="66" rx="4" fill="#a24c39" /><rect x="-7" y="-14" width="14" height="18" fill="#ffd45e" /></g>
		<circle cx="180" cy="112" r="72" fill="#c94c70" opacity=".45" transform="translate(4 7)" /><circle cx="180" cy="112" r="72" fill="#ffd45e" /><circle cx="180" cy="112" r="61" fill="#fff" />
		{@render han('好', 180, 113, 82, '#26343f')}
		<path d="M134 92C140 76 152 66 166 62" stroke="#dff0fb" stroke-width="7" stroke-linecap="round" fill="none" />
	{/if}
</svg>
