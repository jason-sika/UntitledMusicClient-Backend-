import adapter from 'svelte-adapter-bun';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			csrf: {
				trustedOrigins: [
					'http://localhost:5173',
					'http://localhost:5174',
					'https://umc.jasonsika.com'
				]
			},
			typescript: {
				config: (config) => ({
					...config,
					include: [...config.include, '../drizzle.config.js']
				})
			}
		})
	]
});