/**
 * Builds the story library under `static/data/stories/`.
 *
 *   node scripts/build-stories.mjs        (npm run build:stories; needs ffmpeg + ImageMagick)
 *
 * Two shelves, all written by people:
 *
 *   picture   children's picture books from Storybooks Canada (African Storybook), translated
 *             and read aloud in Mandarin by people. Only the ones under CC BY: a page whose
 *             licence is anything else stops the build.
 *   classic   short works of modern Chinese literature from Wikisource, in the public domain in
 *             China and the United States, each with a CC0 painting from the Cleveland Museum
 *             of Art as its cover.
 *
 * Every story keeps its author, translator, reader, source address and licence, which the page
 * shows (docs/claude/stories.md). Downloads are kept in `.cache/stories/`.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { CLASSICS, HERO, PICTURE_IDS, READER } from './data/stories.mjs';

const run = promisify(execFile);
const { cut } = createRequire(import.meta.url)('jieba-wasm');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, '.cache', 'stories');
const out = join(root, 'static', 'data', 'stories');
const SITE = 'https://www.storybookscanada.ca';
/** The project's own copy of the pictures. The recordings are only on the site, a small server: two at a time. */
const PICTURES = 'https://raw.githubusercontent.com/global-asp/gsn-imagebank/master';
const SOUNDS = 'https://www.storybookscanada.ca/audio/zh';
const HANZI = /[㐀-鿿]/;

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Downloads once; the small servers behind these get a pause and another try. */
async function get(url, file) {
	const path = join(cache, file);
	if (existsSync(path) && statSync(path).size) return path;
	mkdirSync(dirname(path), { recursive: true });
	for (let i = 0; ; i++) {
		try {
			const r = await fetch(url, { signal: AbortSignal.timeout(60_000), headers: { 'User-Agent': 'story-library-build/1.0' } });
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			writeFileSync(path, Buffer.from(await r.arrayBuffer()));
			return path;
		} catch (e) {
			if (i === 4) throw new Error(`${url}: ${e.message}`);
			await sleep(2000 * (i + 1));
		}
	}
}
async function each(list, n, work) {
	const queue = [...list];
	await Promise.all(Array.from({ length: n }, async () => { while (queue.length) await work(queue.shift()); }));
}
const plain = (html) =>
	html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;|&#160;/g, ' ').replace(/&#8203;|\u200b/g, '');

// ─── words and level ────────────────────────────────────────────────────────

const db = new DatabaseSync(join(root, 'static/data/cedict.db'), { readOnly: true });
const entry = db.prepare('SELECT 1 FROM cedict WHERE word = ?');
const levels = new Map();
for (const [n, name] of ['1', '2', '3', '4', '5', '6', '7-9'].entries())
	for (const w of JSON.parse(readFileSync(join(root, `static/data/hsk/new-${name}.json`), 'utf8'))) if (!levels.has(w.s)) levels.set(w.s, n + 1);

/** A word's HSK level; for one on no list, its hardest character; 8 when that is on none either. */
const levelOf = (w) => levels.get(w) ?? ([...w].length > 1 ? Math.max(...[...w].map((c) => levels.get(c) ?? 8)) : 8);
/** The words of a text with how often each comes. Names (no dictionary entry) are left out: a picture explains them. */
function countWords(text) {
	const n = {};
	for (const w of cut(text, true)) {
		if (!HANZI.test(w)) continue;
		if (entry.get(w)) n[w] = (n[w] ?? 0) + 1;
		else for (const c of [...w].length > 1 && levelOf(w) < 8 ? w : '') if (entry.get(c)) n[c] = (n[c] ?? 0) + 1;
	}
	return n;
}
/** The lowest level whose words cover four words in five: the pictures and a tap give the rest. */
function storyLevel(words) {
	const total = Object.values(words).reduce((a, b) => a + b, 0);
	for (let l = 1, sum = 0; l <= 7; l++) {
		for (const [w, n] of Object.entries(words)) if (levelOf(w) === l) sum += n;
		if (sum >= 0.8 * total) return l;
	}
	return 7;
}

// ─── picture books ──────────────────────────────────────────────────────────

async function picture(id) {
	const page = `${SITE}/stories/zh/${id}/`;
	const html = readFileSync(await get(page, `html/zh-${id}.html`), 'utf8');
	const licence = /rel="license" href="([^"]+)"/.exec(html)?.[1] ?? '';
	const by = /creativecommons\.org\/licenses\/by\/(\d\.\d)\//.exec(licence);
	if (!by) throw new Error(`${id}: licence is "${licence}", only CC BY may be used`);
	const who = (role) => plain(new RegExp(`${role} by:</span>\\s*([^<]*)`).exec(html)?.[1] ?? '').trim();
	const credit = { author: who('Written'), illustrator: who('Illustrated'), translator: who('Translated'), reader: who('Read') };
	for (const [k, v] of Object.entries(credit)) if (!v) throw new Error(`${id}: no ${k}`);
	const original = /Source:<\/span> <a href="([^"]+)"/.exec(html)?.[1];

	const pages = [];
	const parts = html.split(/<div[^>]*id="text(\d\d)"[^>]*>/).slice(1);
	for (let i = 0; i < parts.length; i += 2) {
		const [n, body] = [parts[i], parts[i + 1]];
		const text = (cls) => plain((n === '01' ? new RegExp(`<span class="${cls}">([^<]*)`) : new RegExp(`${cls}"><h3>([\\s\\S]*?)</h3>`)).exec(body)?.[1] ?? '').replace(/[ \t]*\n\s*/g, '\n').trim();
		const p = { n, t: text('def').replace(/\s+/g, ''), en: text('l1').replace(/\s+/g, ' '), alt: plain(/<img[^>]*alt="([^"]*)"/.exec(body)?.[1] ?? '') };
		if (!p.t || !p.en) throw new Error(`${id} page ${n}: no text`);
		pages.push(p);
	}
	const dir = join(out, id);
	mkdirSync(dir, { recursive: true });
	let seconds = 0;
	await each(pages, 2, async (p) => {
		const img = await get(`${PICTURES}/${id}/${p.n}.jpg`, `pic/${id}/${p.n}.jpg`);
		const mp3 = await get(`${SOUNDS}/${id}/mp3/${p.n}.mp3`, `audio/${id}/${p.n}.mp3`);
		const [webp, sound] = [join(dir, `${p.n}.webp`), join(dir, `${p.n}.mp3`)];
		// Some pages are a wide picture on a white square: only the picture is kept.
		if (!existsSync(webp)) await run('magick', [img, '-fuzz', '4%', '-trim', '+repage', '-quality', '84', webp]);
		if (!existsSync(sound)) await run('ffmpeg', ['-v', 'error', '-y', '-i', mp3, '-map_metadata', '-1', '-ac', '1', '-ar', '24000', '-b:a', '48k', sound]);
		const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', sound]);
		seconds += Number(stdout);
		const size = (await run('magick', ['identify', '-format', '%w %h', webp])).stdout.split(' ').map(Number);
		[p.w, p.h] = size;
	});
	const words = countWords(pages.map((p) => p.t).join('\n'));
	return {
		card: { id, kind: 'picture', title: pages[0].t, en: pages[0].en, author: credit.author, cover: [pages[0].w, pages[0].h], level: storyLevel(words), seconds: Math.round(seconds), words },
		story: {
			pages,
			credit: {
				...credit,
				source: { name: 'Storybooks Canada', url: page },
				...(original && { original: { name: 'African Storybook', url: original } }),
				licence: { name: `CC BY ${by[1]}`, url: licence }
			}
		}
	};
}

// ─── classics ───────────────────────────────────────────────────────────────

function classicText(html, { from, to, title, spelling }) {
	const body = html
		.replace(/<(style|script)[\s\S]*?<\/\1>/g, '')
		// Notes on a character or an edition, put in by the site's editors.
		.replace(/<span class="[^"]*\bws-noexport\b[^"]*">[^<]*<\/span>/g, '')
		.replace(/<small[\s\S]*?<\/small>/g, '')
		.replace(/<sup[\s\S]*?<\/sup>/g, '')
		.replace(/<br ?\/?>|<\/p>|<\/dd>|<\/h\d>|<\/div>/g, '\n');
	let lines = plain(body).replace(/儍/g, '傻').replace(/偸/g, '偷').split('\n').map((l) => l.replace(/^[\s　]+|[\s　]+$/g, '')).filter(Boolean);
	const a = lines.findIndex((l) => l.startsWith(from));
	const b = lines.findLastIndex((l) => l.endsWith(to));
	if (a < 0 || b < a) throw new Error(`${title}: the first or last line is not there`);
	return lines.slice(a, b + 1).map((l) => (spelling ? l.replace(/(?<![地水谷])底/g, '的') : l));
}

async function painting(p, file, width) {
	const src = await get(p.image, `art/big/${p.id}.jpg`);
	mkdirSync(out, { recursive: true });
	const dst = join(out, file);
	if (!existsSync(dst)) await run('magick', [src, '-crop', p.crop, '+repage', '-resize', `${width}x>`, '-quality', '80', dst]);
}

async function classic(c) {
	const url = `https://zh.wikisource.org/wiki/${encodeURIComponent(c.page.replace(/ /g, '_'))}`;
	const api = `https://zh.wikisource.org/w/api.php?${new URLSearchParams({ action: 'parse', page: c.page, prop: 'text', redirects: '1', variant: 'zh-hans', format: 'json', formatversion: '2' })}`;
	const file = `classics/${c.id}.html`;
	if (!existsSync(join(cache, file))) {
		const json = await get(api, `classics/${c.id}.json`);
		writeFileSync(join(cache, file), JSON.parse(readFileSync(json, 'utf8')).parse.text);
		await sleep(2000);
	}
	const lines = classicText(readFileSync(join(cache, file), 'utf8'), c);
	await painting(c.cover, `${c.id}.webp`, 720);
	const words = countWords(lines.join('\n'));
	const { id: _id, image: _image, crop: _crop, ...cover } = c.cover;
	return {
		card: { id: c.id, kind: 'classic', title: c.title, en: c.en, author: c.author, year: c.year, level: storyLevel(words), chars: lines.join('').match(/[㐀-鿿]/g).length, words },
		story: {
			lines,
			...(c.verse && { verse: true }),
			credit: { author: `${c.author} (${c.lived})`, source: { name: 'Wikisource', url }, licence: { name: 'Public domain' }, ...(c.spelling && { note: c.spelling }), cover }
		}
	};
}

// ─── ────────────────────────────────────────────────────────────────────────

rmSync(join(out, 'index.json'), { force: true });
mkdirSync(out, { recursive: true });
await painting(HERO, 'hero.webp', 2200);
await painting(READER, 'reader.webp', 2000);
const cards = [];
const save = ({ card, story }) => {
	cards.push(card);
	const { words, ...head } = card;
	card.words = Object.entries(words).map(([w, n]) => [w, n, levelOf(w)]);
	writeFileSync(join(out, `${card.id}.json`), JSON.stringify({ ...head, ...story }));
};
await each(PICTURE_IDS, 1, async (id) => save(await picture(id)));
for (const c of CLASSICS) save(await classic(c));
const size = (c) => c.seconds ?? c.chars / 3;
cards.sort((a, b) => a.level - b.level || size(a) - size(b));
const { id: _id, image: _image, crop: _crop, ...hero } = HERO;
writeFileSync(join(out, 'index.json'), JSON.stringify({ hero, stories: cards }));
for (const c of cards) console.log(`HSK ${c.level}`, c.kind.padEnd(7), c.id.padEnd(16), c.title, c.seconds ? `${c.seconds}s` : `${c.chars} characters`);
