import adapter from 'svelte-adapter-bun';

export default {
    kit: {
        adapter: adapter({
            development: false,
            assets: true,
            out: 'build',
            precompress: false,
            envPrefix: '',
            maxRequestBodySize: 10 * 1024 * 1024, // 10MB, if supported
        })
    }
};