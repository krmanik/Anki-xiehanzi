/**
 * The `templates/` folder, as the app sees it. Vite reads the folder at build
 * time, so a merged template shows up on `/create` with the next deploy — no
 * list to update here. Card files load only when a template is picked.
 *
 * Layout: `templates/<template>/template.json`, plus one folder per card
 * with front.html, back.html and styling.css. See templates/README.md.
 */
import { designIds, hasDesign, registerDesign } from './cardDesigns';
import type { TabContent } from './deckTemplate';

export interface TemplateManifest {
	name: string;
	about: string;
	author: string;
	github: string;
	version: string;
	/** Which deck the fields belong to; `/create` offers the `create` ones. */
	for: 'create' | 'radicals' | 'cloze';
	cards: { id: string; name: string; about: string }[];
}

export interface CardTemplate extends TemplateManifest {
	/** Its folder under `templates/`. */
	id: string;
}

const manifests = import.meta.glob<TemplateManifest>('/templates/*/template.json', {
	eager: true,
	import: 'default'
});
const files = import.meta.glob<string>('/templates/*/*/*.{html,css}', { query: '?raw', import: 'default' });

export const CARD_TEMPLATES: CardTemplate[] = Object.entries(manifests).map(([path, m]) => ({
	...m,
	id: path.split('/')[2]
}));

export const CREATE_TEMPLATES = CARD_TEMPLATES.filter((t) => t.for === 'create');

/** Every version of a template is its git history. */
export const historyUrl = (t: CardTemplate) =>
	`https://github.com/krmanik/Anki-xiehanzi/commits/main/templates/${t.id}`;

/** The template a deck was made with, if any. */
export function templateOf(tabContent: TabContent): CardTemplate | null {
	const [first] = designIds(tabContent);
	return (first && CREATE_TEMPLATES.find((t) => first.startsWith(`${t.id}/`))) || null;
}

const path = (id: string, file: string) => `/templates/${id}/${file}`;

/** False for a saved deck whose template has since left the folder. */
export const designsExist = (tabContent: TabContent) =>
	designIds(tabContent).every((id) => path(id, 'front.html') in files);

export const designsLoaded = (tabContent: TabContent) => designIds(tabContent).every(hasDesign);

/** Load the card files a deck needs; call before building or previewing it. */
export async function ensureDesigns(tabContent: TabContent): Promise<void> {
	await Promise.all(
		designIds(tabContent)
			.filter((id) => !hasDesign(id))
			.map(async (id) => {
				const read = (file: string) => {
					const load = files[path(id, file)];
					if (!load) throw new Error(`Card template "${id}" has no ${file}.`);
					return load();
				};
				const [front, back, css] = await Promise.all([read('front.html'), read('back.html'), read('styling.css')]);
				registerDesign(id, { front, back, css });
			})
	);
}
