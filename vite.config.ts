import { sveltekit } from '@sveltejs/kit/vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		{
			// genanki-js imports file-saver, which needs a browser just to load. Nothing is saved while prerendering.
			name: 'no-file-saver-in-node',
			enforce: 'pre',
			resolveId: (id, _from, { ssr }) => (ssr && id === 'file-saver' ? '\0no-file-saver' : undefined),
			load: (id) => (id === '\0no-file-saver' ? 'export const saveAs = () => {}; export default saveAs;' : undefined)
		},
		tailwindcss(),
		sveltekit(),
		// genanki-js + sql.js expect Node globals (Buffer, crypto, stream, process).
		// These are pure-JS browser shims (buffer / crypto-browserify / stream-browserify
		// / path-browserify / process) — the same set the old webpack config aliased.
		nodePolyfills({
			globals: { Buffer: true, global: true, process: true },
			include: ['buffer', 'crypto', 'stream', 'path', 'process']
		})
	],
	// Written for a bundler: Node cannot load them by itself while prerendering.
	ssr: { noExternal: ['@kingdanx/edge-tts-browser', 'genanki-js', 'file-saver'] },
	optimizeDeps: {
		exclude: ['jieba-wasm']
	},
	// The card templates `templateLibrary.ts` reads live outside src/.
	server: { fs: { allow: ['templates'] } },
	assetsInclude: ['**/*.wasm']
});
