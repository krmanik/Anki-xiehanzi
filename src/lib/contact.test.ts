import { describe, expect, it } from 'vitest';
import { NEW_ISSUE_URL, reportLinks, SUPPORT_EMAIL } from './contact';

describe('reportLinks', () => {
	it('drafts a mail and an issue, with room to write above the page it is about', () => {
		const about = 'https://krmanik.github.io/Anki-xiehanzi/dictionary?q=好&x=1';
		const { mail, issue } = reportLinks(about);
		expect(mail.startsWith(`mailto:${SUPPORT_EMAIL}?subject=Anki-xiehanzi&body=`)).toBe(true);
		expect(issue.startsWith(`${NEW_ISSUE_URL}?body=`)).toBe(true);
		for (const link of [mail, issue]) expect(new URL(link).searchParams.get('body')).toBe(`\r\n\r\n—\r\n${about}`);
	});
});
