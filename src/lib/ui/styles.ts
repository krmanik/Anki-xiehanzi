/**
 * Class builders for the base components (`src/lib/ui/*.svelte`). Pure, so the
 * variants are unit-tested in the node project. Every class is a literal
 * string here — Tailwind finds utilities by scanning source text, so a class
 * assembled from pieces (`bg-${hue}`) would never be generated.
 *
 * The look is "Objects": one accent (the brand green, filled soft), pills that squish when
 * pressed, white objects with soft shadows. Other colour is kept for meaning —
 * status (warn · err), Premium (gold), HSK levels and the tones on hanzi.
 */

/**
 * The older hue names, kept so data that still carries one (nav entries, shop
 * products) type-checks. In CSS they are aliases of roles:
 * sky → accent · lavender → premium gold · apricot → warn · rose → err · mint → ok.
 */
export type Hue = 'rose' | 'apricot' | 'mint' | 'sky' | 'lavender';
export type Tint = Hue | 'neutral';

export const HUES: readonly Hue[] = ['rose', 'apricot', 'mint', 'sky', 'lavender'];

/** Soft ground + deep ink text: status badges and notes. */
export const SOFT: Record<Tint, string> = {
	rose: 'bg-err-soft text-err-ink',
	apricot: 'bg-warn-soft text-warn-ink',
	mint: 'bg-ok-soft text-ok-ink',
	sky: 'bg-sunk text-ink',
	lavender: 'bg-gold-soft text-gold-ink',
	neutral: 'bg-sunk text-muted'
};

/**
 * Filled badge: a label laid over a picture, where a soft tint vanishes into a
 * white screenshot. Premium is the gold; everything else is the ink.
 */
export const STRONG: Record<Tint, string> = {
	rose: 'bg-err-ink text-ground',
	apricot: 'bg-warn-ink text-ground',
	mint: 'bg-ok-ink text-ground',
	sky: 'bg-fill text-on-fill',
	lavender: 'bg-gold text-on-gold',
	neutral: 'bg-fill text-on-fill'
};

/** A panel's ground: a white object, a sunk well, or a filled green tile. */
export type Panel = 'plain' | 'sunk' | 'invert';
export const PANEL: Record<Panel, string> = {
	plain: 'bg-surface shadow-object',
	sunk: 'bg-sunk',
	invert: 'xhz-invert bg-fill text-on-fill'
};

/** Hue for a Mandarin tone (1–4); the neutral tone and anything else is null. */
export function toneHue(tone: number | string): Hue | null {
	const t = Number(tone);
	return t === 1 ? 'rose' : t === 2 ? 'apricot' : t === 3 ? 'mint' : t === 4 ? 'sky' : null;
}

/** `text-tone-N` for a tone, `text-tone-5` for the neutral tone or no tone. */
export function toneText(tone: number | string): string {
	const t = Number(tone);
	return t === 1
		? 'text-tone-1'
		: t === 2
			? 'text-tone-2'
			: t === 3
				? 'text-tone-3'
				: t === 4
					? 'text-tone-4'
					: 'text-tone-5';
}

export function cx(...parts: (string | false | null | undefined)[]): string {
	return parts.filter(Boolean).join(' ');
}

/**
 * primary — the soft green pill · secondary — a white pill on a hairline ·
 * ghost — text until hovered · danger — soft red · premium — gold, for
 * Premium only · soft — a sunk pill (status tints via `tint`) · text — a link.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'premium' | 'soft' | 'text';
export type ButtonSize = 'lg' | 'md' | 'sm';

export const FOCUS = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent';

/** Grows a hair on hover, squishes on press, springs back. */
const SQUISH =
	'transition-[transform,box-shadow,background-color,color] duration-[350ms] ease-spring hover:scale-[1.035] active:scale-95 active:duration-100';

const BUTTON_VARIANT: Record<Exclude<ButtonVariant, 'soft'>, string> = {
	primary: cx('bg-fill text-on-fill shadow-press', SQUISH),
	secondary: cx('bg-surface text-ink shadow-[0_0_0_1px_var(--xhz-line),var(--xhz-shadow)]', SQUISH),
	ghost: 'bg-transparent text-ink transition-colors hover:bg-sunk active:scale-95',
	danger: cx('bg-err-soft text-err-ink', SQUISH),
	premium: cx(
		'bg-gold text-on-gold shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_8px_18px_-10px_rgb(160_110_0/0.7)]',
		SQUISH
	),
	text: 'bg-transparent text-ink underline-offset-4 hover:underline'
};

/** A soft button: a sunk pill, or a status tint for a status action. */
const SOFT_BUTTON: Record<Tint, string> = {
	rose: cx('bg-err-soft text-err-ink', SQUISH),
	apricot: cx('bg-warn-soft text-warn-ink', SQUISH),
	mint: cx('bg-ok-soft text-ok-ink', SQUISH),
	sky: cx('bg-sunk text-ink', SQUISH),
	lavender: cx('bg-gold-soft text-gold-ink', SQUISH),
	neutral: cx('bg-sunk text-ink', SQUISH)
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
	lg: 'min-h-[50px] px-6 text-base',
	md: 'min-h-11 px-5 text-[15px]',
	sm: 'min-h-9 px-4 text-sm'
};

const TEXT_SIZE: Record<ButtonSize, string> = {
	lg: 'min-h-12 px-1 text-base',
	md: 'min-h-11 px-1 text-[15px]',
	sm: 'min-h-9 px-1 text-sm'
};

export function buttonClass(
	variant: ButtonVariant = 'primary',
	size: ButtonSize = 'md',
	tint: Tint = 'neutral'
): string {
	return cx(
		'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-0 font-semibold whitespace-nowrap no-underline',
		'disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40',
		FOCUS,
		// A text button keeps the hit area but drops the pill padding.
		variant === 'text' ? TEXT_SIZE[size] : BUTTON_SIZE[size],
		variant === 'soft' ? SOFT_BUTTON[tint] : BUTTON_VARIANT[variant]
	);
}

/** A filter chip: white on a hairline, filled with the section's colour once picked. */
export function chipClass(selected: boolean): string {
	return cx(
		'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border-0 px-3.5 text-sm font-semibold no-underline transition-colors',
		FOCUS,
		selected
			? 'bg-fill text-on-fill motion-safe:animate-[xhz-pop_0.35s_var(--ease-spring)]'
			: 'bg-surface text-muted ring-1 ring-line ring-inset hover:text-ink'
	);
}

/** A row of plain buttons that reads as one segmented control; the pressed one is filled. */
export const SEG = 'xhz-seg';

/** The round checkbox (a native input; see `.xhz-check` in app.css). */
export const CHECK = 'xhz-check';

/** A search / text field: white on a hairline, with a ring in the section's colour on focus. */
export const FIELD =
	'flex min-h-12 items-center gap-2.5 rounded-card bg-surface px-4 text-muted ring-1 ring-line transition-shadow ring-inset focus-within:ring-2 focus-within:ring-accent';
/** The bare input inside a FIELD. */
export const FIELD_INPUT =
	'w-full border-0 bg-transparent p-0 text-[15px] text-ink placeholder:text-muted focus:ring-0 focus:outline-none';

/** A round icon button (the top bar's, a row's play button). */
export const ICON_BUTTON =
	'grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border-0 bg-transparent text-muted transition-[background-color,color,transform] duration-300 ease-spring hover:bg-sunk hover:text-ink active:scale-90 focus-visible:outline-3 focus-visible:outline-accent';

/** The modal backdrop, one token for every dialog. */
export const SCRIM = 'bg-scrim backdrop-blur-[2px]';

/** A modal / dialog panel. */
export const DIALOG = 'rounded-tile bg-surface text-ink shadow-raised';

/** Buttons inside the selection island, which is dark in both themes. */
export const ISLAND_PRIMARY =
	'inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-white px-4 text-sm font-semibold whitespace-nowrap text-black no-underline transition-transform duration-300 ease-spring hover:scale-[1.035] active:scale-95 focus-visible:outline-3 focus-visible:outline-white';
export const ISLAND_GHOST =
	'inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-3.5 text-sm font-semibold whitespace-nowrap text-white no-underline transition-colors hover:bg-white/12 focus-visible:outline-3 focus-visible:outline-white';

/** A section heading on a landing page. */
export const SECTION_H2 = 'm-0 text-[32px] leading-none font-bold tracking-[-0.04em] text-ink sm:text-[44px]';

/** The page column, lined up with the floating nav. */
export const PAGE = 'mx-auto max-w-[1180px] px-4 sm:px-7';

/**
 * The Learn pages' surfaces. One rule for every card: it stays the surface
 * colour, and hover lifts it (never a colour swap: grey cards that turned white
 * or darker grey on hover read as broken).
 */
/** The main button on a picture card, in the card's own colour (scenes.css). */
export const SECTION_BUTTON =
	'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-(--section) px-6 text-[16px] font-semibold text-white no-underline transition hover:brightness-110 active:scale-[0.97] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent';
/** The quieter one beside it. */
export const SECTION_LINK =
	'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-surface px-5 text-[15px] font-semibold text-ink no-underline ring-1 ring-line transition-colors hover:bg-(--section) hover:text-white hover:ring-(--section) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent';
export const LEARN_CARD = 'rounded-card border border-line bg-surface shadow-object';
/** A card that is a link: lifts and casts a deeper shadow on hover. */
export const LEARN_CARD_LINK = `${LEARN_CARD} transition-[transform,box-shadow] duration-300 ease-spring hover:-translate-y-0.5 hover:shadow-raised`;
/**
 * Something to pick (a mode, a word): a white tile on a hairline that lifts on
 * hover and squishes when pressed.
 */
export const LEARN_TILE =
	'cursor-pointer rounded-xl border border-line bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[transform,box-shadow] duration-300 ease-spring hover:-translate-y-0.5 hover:shadow-raised active:scale-[0.96] active:duration-75 disabled:cursor-default disabled:hover:translate-y-0 disabled:hover:shadow-[0_1px_2px_rgb(0_0_0/0.05)]';
/**
 * Selected, on the Learn pages: a tint and ring in the section's colour (not a lift, which read
 * the same as hover). Cards and tiles add it in place of their resting look.
 */
export const LEARN_PICKED = 'border-accent bg-sunk ring-1 ring-accent';
/** A Learn chip (settings, filters). Its edge is inside: a scrolling row would cut an outer one. */
export function learnChipClass(selected: boolean): string {
	return cx(
		'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border-0 px-3.5 text-sm font-semibold no-underline transition-colors',
		FOCUS,
		selected ? 'bg-fill text-on-fill' : 'bg-surface text-muted ring-1 ring-line ring-inset hover:text-ink'
	);
}

/** HSK level colours, as on the workbook covers: 1 green, 2 blue, 3 purple, 4 orange, 5 red, 6 magenta; 7–9 teal. */
const LEVEL_HUE: Record<string, [solid: string, soft: string]> = {
	'1': ['bg-level-1 text-white', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200'],
	'2': ['bg-level-2 text-white', 'bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-200'],
	'3': ['bg-level-3 text-white', 'bg-purple-100 text-purple-800 dark:bg-purple-400/15 dark:text-purple-200'],
	'4': ['bg-level-4 text-white', 'bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-200'],
	'5': ['bg-level-5 text-white', 'bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-200'],
	'6': ['bg-level-6 text-white', 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-400/15 dark:text-fuchsia-200'],
	'7-9': ['bg-level-7 text-white', 'bg-cyan-100 text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200']
};
/** The HSK level chip's colours, solid (on a card) or soft (in a list). */
export function levelChip(level: string, solid = true): string {
	const hue = LEVEL_HUE[level];
	return hue ? hue[solid ? 0 : 1] : solid ? 'bg-ink text-surface' : 'bg-sunk text-muted';
}
