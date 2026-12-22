/** The practice rooms besides word drills: one list for the sidebar and the Practice page. */
import type { Component } from 'svelte';
import Blocks from '@lucide/svelte/icons/blocks';
import Headphones from '@lucide/svelte/icons/headphones';

export interface Skill {
	href: string;
	label: string;
	/** What you do there, in a few words. */
	sub: string;
	icon: Component<{ class?: string }>;
}
export const SKILLS: Skill[] = [
	{ href: '/learn/grammar', label: 'Grammar', sub: 'Order words, fill gaps', icon: Blocks },
	{ href: '/learn/listening', label: 'Listening', sub: 'Dictation, shadowing', icon: Headphones }
];
