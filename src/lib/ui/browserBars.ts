/**
 * The browser's own bars in the page's colour: a phone's status bar at the top
 * and the toolbar at the bottom. The site is `ground` at both ends; a
 * full-screen room says what it has there with `use:browserBars`.
 *
 * Three ways, because browsers differ: `theme-color` (Android, Safari to iOS
 * 18), the page behind the room (toolbars that let it show through), and for
 * Safari from iOS 26, which looks at what is fixed to the screen's edges, two
 * thin strips in the room's own colours. It looks only when something new is
 * fixed there, so a new colour needs new strips.
 */
type Colour = 'ground' | 'surface';
export interface Bars {
	top: Colour;
	bottom: Colour;
}
interface Room {
	node: HTMLElement;
	bars: Bars;
	strips: HTMLElement[];
}
/** Open rooms, the last one on top. */
let rooms: Room[] = [];

function strip(side: 'top' | 'bottom', colour: Colour): HTMLElement {
	const el = document.createElement('div');
	el.setAttribute('aria-hidden', 'true');
	el.style.cssText = `position:fixed;inset-inline:0;${side}:0;height:6px;z-index:11;pointer-events:none;background-color:var(--xhz-${colour})`;
	return el;
}

/** Again after the theme has changed: the colours are read from the page. */
export function paintBars(): void {
	const room = rooms.at(-1);
	const colour = getComputedStyle(document.documentElement).getPropertyValue(`--xhz-${room?.bars.top ?? 'ground'}`).trim();
	if (colour) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
	document.body.style.backgroundColor = room ? `var(--xhz-${room.bars.bottom})` : '';
	if (!room) return;
	for (const old of room.strips) old.remove();
	room.strips = [strip('top', room.bars.top), strip('bottom', room.bars.bottom)];
	room.node.append(...room.strips);
}

export function browserBars(node: HTMLElement, bars: Bars) {
	const room: Room = { node, bars, strips: [] };
	rooms = [...rooms, room];
	paintBars();
	return {
		update(next: Bars) {
			room.bars = next;
			paintBars();
		},
		destroy() {
			rooms = rooms.filter((r) => r !== room);
			paintBars();
		}
	};
}
