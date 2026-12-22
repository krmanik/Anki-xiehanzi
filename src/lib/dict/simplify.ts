/**
 * Traditional → simplified for text a reader types or pastes.
 *
 * `chinese-s2t` alone is not enough. It damages text that is simplified already
 * (著名 → 着名, 猛 → 勐, 大阪 → 大坂), so those words were not found and went to
 * Google Translate; and it leaves common traditional characters as they are
 * (麼 裡 臺 髮), so 什麼 was not found either.
 */
import Chinese from 'chinese-s2t';
import pairs from './simplifyMap.json' with { type: 'json' };

/** Characters `chinese-s2t` gets wrong, from CC-CEDICT: traditional, simplified, … */
const FROM_CEDICT = new Map<string, string>();
{
	const chars = [...pairs];
	for (let i = 0; i + 1 < chars.length; i += 2) FROM_CEDICT.set(chars[i], chars[i + 1]);
}

/** Simplified characters `chinese-s2t` rewrites into something else. */
const SIMPLIFIED = new Set([...'糊溜脊猛劈怵坰阪槁屙氹爿畬郤']);

/** Written in both scripts, so they do not say which one a text is in. */
const EITHER = new Set([...'著乾徵瞭摺睪菸昇']);

/** Words that keep a character the map would change. */
const KEEP = /著(?=名|作|述|称|稱|书|書|者|录|錄)|(?<=显|顯|卓|专|專|名|原|编|編|土|巨|论|論|合|遗|遺)著|乾(?=隆|坤)|瞭(?=望)/gu;

const convertChar = (ch: string): string =>
	FROM_CEDICT.get(ch) ?? (SIMPLIFIED.has(ch) ? ch : Chinese.t2s(ch));

/** True when the text holds a character that only traditional Chinese uses. */
export function isTraditional(text: string): boolean {
	return [...text].some((ch) => !EITHER.has(ch) && convertChar(ch) !== ch);
}

/** Convert every character, for text known (or suspected) to be traditional. */
export function forceSimplified(text: string): string {
	const kept = new Set<number>();
	for (const m of text.matchAll(KEEP)) kept.add(m.index);
	let at = 0;
	let out = '';
	for (const ch of text) {
		out += kept.has(at) ? ch : convertChar(ch);
		at += ch.length;
	}
	return out;
}

/** Simplified text comes back unchanged. */
export function toSimplified(text: string): string {
	return isTraditional(text) ? forceSimplified(text) : text;
}
