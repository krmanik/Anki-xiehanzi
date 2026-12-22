import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import NavDropdown from './NavDropdown.svelte';
import { LEARN_MENU, PRINT_MENU, READ_MENU } from '$lib/nav';

describe('NavDropdown', () => {
	it('opens the menu as links and closes on Escape', async () => {
		render(NavDropdown, { props: { item: READ_MENU, current: '/', linkClass: '' } });
		const button = screen.getByRole('button', { name: 'Read & listen' });
		expect(screen.queryByRole('link', { name: /Reader/ })).toBeNull();

		await fireEvent.click(button);
		expect(button).toHaveAttribute('aria-expanded', 'true');
		expect(screen.getByRole('link', { name: /Reader/ })).toHaveAttribute('href', '/tools/reader');
		expect(screen.getAllByRole('link')).toHaveLength(READ_MENU.children!.length);

		await fireEvent.keyDown(window, { key: 'Escape' });
		expect(screen.queryByRole('link', { name: /Reader/ })).toBeNull();
		expect(button).toHaveFocus();
	});

	it('marks the open page as current, and only that one', async () => {
		render(NavDropdown, { props: { item: PRINT_MENU, current: '/tools/worksheets', linkClass: '' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Print' }));
		expect(screen.getByRole('link', { name: /Worksheets/ })).toHaveAttribute('aria-current', 'page');
	});

	it('lights one menu alone: listening is under /learn but not in Learn', async () => {
		render(NavDropdown, { props: { item: LEARN_MENU, current: '/learn/listening', linkClass: '' } });
		render(NavDropdown, { props: { item: READ_MENU, current: '/learn/listening', linkClass: '' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Learn' }));
		expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
		await fireEvent.click(screen.getByRole('button', { name: 'Read & listen' }));
		expect(screen.getByRole('link', { name: /Listening/ })).toHaveAttribute('aria-current', 'page');
	});
});
