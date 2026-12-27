/**
 * Every text the site asks for by its English, read out of the source:
 * `tr('…')`, `msg('…')`, `trn(n, 'one', 'many')` and `<T k={'…'}>`, and the few
 * that come from the data files instead (`tr(topic.name)`). For
 * `build-text.mjs` and for the test that no text is without its row.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const QUOTED = String.raw`'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"`;
const ASKED = new RegExp(String.raw`(?<![\w.$])(?:tr|msg)\(\s*(${QUOTED})|<T\s+k=\{\s*(${QUOTED})\s*\}`, 'g');
const COUNTED = new RegExp(String.raw`,\s*(${QUOTED}),\s*(${QUOTED})`);
const unquote = (s) => s.slice(1, -1).replace(/\\(u\{([0-9a-f]+)\}|.)/gi, (_, c, hex) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : c === 'n' ? '\n' : c));

function* sources(dir) {
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, e.name);
		if (e.isDirectory()) yield* sources(path);
		else if (/\.(svelte|ts)$/.test(path) && !/\.test\.ts$/.test(path) && !/(tr\.ts|T\.svelte)$/.test(path)) yield path;
	}
}

/** English → the files that ask for it. */
export function textKeys(root) {
	const keys = new Map();
	const add = (key, file) => keys.set(key, (keys.get(key) ?? new Set()).add(file));
	for (const path of sources(join(root, 'src'))) {
		const code = readFileSync(path, 'utf8');
		const file = path.slice(root.length + 1);
		for (const m of code.matchAll(ASKED)) add(unquote(m[1] ?? m[2]), file);
		for (const m of code.matchAll(/(?<![\w.$])trn\(/g)) {
			const pair = COUNTED.exec(code.slice(m.index, m.index + 1200));
			if (!pair) throw new Error(`${file}: trn( needs its two texts written out`);
			add(`${unquote(pair[1])}~${unquote(pair[2])}`, file);
		}
	}
	const json = (path) => JSON.parse(readFileSync(join(root, 'static', 'data', path), 'utf8'));
	for (const c of json('learn/topics.json').chapters) for (const t of c.topics) add(t.name, 'learn/topics.json');
	for (const t of readdirSync(join(root, 'templates'), { withFileTypes: true })) {
		if (!t.isDirectory()) continue;
		const m = JSON.parse(readFileSync(join(root, 'templates', t.name, 'template.json'), 'utf8'));
		if (m.for === 'create') for (const text of [m.name, m.about, ...m.cards.flatMap((c) => [c.name, c.about])]) add(text, 'templates');
	}
	for (const l of json('hsk/index.json').lists) add(l.name, 'hsk/index.json');
	for (const r of json('radicals/index.json').radicals) add(`${r.meaning}^radical`, 'radicals/index.json');
	for (const p of json('learn/grammar.json')) {
		add(`${p.name}^grammar`, 'learn/grammar.json');
		add(p.note, 'learn/grammar.json');
		// Its slots, as `patternOf` in src/lib/learn/grammar.ts finds them.
		for (const slot of p.pattern.match(/[a-z][a-z ]*[a-z]/g) ?? []) add(`${slot}^slot`, 'learn/grammar.json');
	}
	// The books and products by their English names, what is said of them in the reader's language.
	const said = (file, ...texts) => texts.flat().forEach((t) => t && /[a-z]{2}/.test(t.replaceAll('.apkg', '')) && add(t, file));
	for (const s of json('books.json').series) {
		said('books.json', s.name);
		for (const b of s.books) said('books.json', b.short, b.about, b.has, b.also ?? [], b.chips.filter((c) => !/^[\d,]+ (words|radicals)$/.test(c)));
	}
	for (const p of json('shop.json').products)
		if (!p.hidden) said('shop.json', p.tagline, p.badge, p.imageAlt, p.description, p.highlights, p.specs.flatMap((s) => [s.label, s.value]), p.freeAlternative?.label);
	for (const paper of readdirSync(join(root, 'static', 'data', 'tests'), { withFileTypes: true }))
		if (paper.isDirectory()) {
			const { title, sections, parts } = json(`tests/${paper.name}/paper.json`);
			for (const text of [title, ...sections.map((s) => s.title), ...parts.map((p) => p.ask)]) add(text, 'tests');
		}
	return keys;
}
