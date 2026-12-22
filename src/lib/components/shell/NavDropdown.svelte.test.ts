import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import NavDropdown from './NavDropdown.svelte';
import { LEARN_MENU, PRACTICE_MENU, PRINT_MENU } from '$lib/nav';

describe('NavDropdown', () => {
	it('opens the menu as links and closes on Escape', async () => {
		render(NavDropdown, { props: { item: PRACTICE_MENU, current: '/', linkClass: '' } });
		const button = screen.getByRole('button', { name: 'Practice' });
		expect(screen.queryByRole('link', { name: /Reader/ })).toBeNull();

		await fireEvent.click(button);
		expect(button).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByRole('link', { name: /Reader/ })).toHaveAttribute('href', '/tools/reader');
		expect(screen.getAllByRole('link')).toHaveLength(PRACTICE_MENU.children!.length);

		await fireEvent.keyDown(window, { key: 'Escape' });
		expect(screen.queryByRole('link', { name: /Reader/ })).toBeNull();
		expect(button).toHaveFocus();
	});

	it('marks the open page as current, and only that one', async () => {
		render(NavDropdown, { props: { item: PRINT_MENU, current: '/tools/worksheets', linkClass: '' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Print' }));
		expect(screen.getByRole('link', { name: /Worksheets/ })).toHaveAttribute('aria-current', 'page');
	});

	it('lights Practice alone under /learn/practice', async () => {
		render(NavDropdown, { props: { item: LEARN_MENU, current: '/learn/practice', linkClass: '' } });
		render(NavDropdown, { props: { item: PRACTICE_MENU, current: '/learn/practice', linkClass: '' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Learn' }));
		expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
		await fireEvent.click(screen.getByRole('button', { name: 'Practice' }));
		expect(screen.getByRole('link', { name: /Word drills/ })).toHaveAttribute('aria-current', 'page');
	});
});
