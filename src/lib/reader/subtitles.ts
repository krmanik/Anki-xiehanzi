/** Subtitle files (.srt, .vtt, .ass) as timed lines. Pure. */
import { BookError, paginate, type Block, type OpenedBook } from './book';
import { tr } from '../tr';

export interface Cue {
	/** Seconds. */
	at: number;
	end: number;
	text: string;
}

const seconds = (t: string): number =>
	t
		.replace(',', '.')
		.split(':')
		.reduce((n, p) => n * 60 + parseFloat(p), 0);

/** Styling tags and position marks out; line breaks stay (a second line is often the translation). */
const clean = (t: string): string =>
	t
		.replace(/\{[^}]*\}|<[^>]*>/g, '')
		.replace(/\\[Nn]/g, '\n')
		.replace(/\\h/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&')
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean)
		.join('\n');

const ARROW = /((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})/;

export function parseCues(raw: string): Cue[] {
	const lines = raw.replace(/^\ufeff/, '').split(/\r\n?|\n/);
	const cues: Cue[] = [];
	if (lines.some((l) => l.startsWith('Dialogue:'))) {
		// ASS/SSA: ten comma-separated fields, the text last (it may hold commas itself).
		for (const l of lines) {
			if (!l.startsWith('Dialogue:')) continue;
			const f = l.slice(9).split(',');
			// Drawings (\p1) are shapes, not words.
			if (f.length < 10 || /\\p[1-9]/.test(l)) continue;
			cues.push({ at: seconds(f[1].trim()), end: seconds(f[2].trim()), text: clean(f.slice(9).join(',')) });
		}
	} else {
		for (let i = 0; i < lines.length; i++) {
			const m = ARROW.exec(lines[i]);
			if (!m) continue;
			const text: string[] = [];
			while (++i < lines.length && lines[i].trim() && !ARROW.test(lines[i])) text.push(lines[i]);
			// No blank line before the next cue: step back, and drop its number.
			if (i < lines.length && ARROW.test(lines[i])) {
				if (/^\d+$/.test(text.at(-1)?.trim() ?? '')) text.pop();
				i--;
			}
			cues.push({ at: seconds(m[1]), end: seconds(m[2]), text: clean(text.join('\n')) });
		}
	}
	return cues.filter((c) => c.text).sort((a, b) => a.at - b.at);
}

/** 75 → 1:15, 3675 → 1:01:15. */
export function clock(s: number): string {
	const n = Math.floor(s);
	const two = (x: number) => String(x).padStart(2, '0');
	const h = Math.floor(n / 3600);
	return `${h ? `${h}:${two(Math.floor(n / 60) % 60)}` : Math.floor(n / 60)}:${two(n % 60)}`;
}

export function parseSubtitles(raw: string, name: string): OpenedBook {
	const cues = parseCues(raw);
	if (!cues.length) throw new BookError(tr('No subtitle lines found in this file.'));
	const blocks: Block[] = [];
	for (const c of cues) {
		const last = blocks.at(-1);
		// Some files repeat a line in a second style layer.
		if (last && last.t === c.text && c.at - last.at! < 0.5) continue;
		blocks.push({ t: c.text, at: c.at });
	}
	const { sections } = paginate([{ title: name, blocks }], [], 1600);
	const toc = sections.length > 1 ? sections.map((s, i) => ({ title: clock(s.blocks[0].at!), at: i })) : [];
	for (const s of sections) if (sections.length > 1) s.title = clock(s.blocks[0].at!);
	return { title: name, kind: 'subtitle', sections, toc };
}
