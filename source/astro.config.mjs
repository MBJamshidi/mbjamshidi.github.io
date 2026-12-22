import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://mbjamshidi.github.io',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
