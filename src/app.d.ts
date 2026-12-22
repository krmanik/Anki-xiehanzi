// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			/** This page's title and description, when its address has parameters. */
			seo?: import('$lib/seo').PageSeo;
			/** A Learn page's words, shown until the path is loaded. */
			outline?: import('$lib/learn/outline').Outline;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
