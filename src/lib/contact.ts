/** Where a problem is told. No Svelte here: the cards and the build scripts read it too. */

export const REPO = 'https://github.com/krmanik/Anki-xiehanzi';
/** The project's own address, the one the sign-in page shows. */
export const SUPPORT_EMAIL = 'krmaniksystems@gmail.com';
export const MAIL_URL = `mailto:${SUPPORT_EMAIL}`;
export const NEW_ISSUE_URL = `${REPO}/issues/new`;

/** Both ways, with room to write above `about`: the page or the card it was seen on. */
export function reportLinks(about: string): { mail: string; issue: string } {
	const body = encodeURIComponent(`\r\n\r\n—\r\n${about}`);
	return { mail: `${MAIL_URL}?subject=Anki-xiehanzi&body=${body}`, issue: `${NEW_ISSUE_URL}?body=${body}` };
}
