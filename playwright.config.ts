import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';
const libraries = resolve('.svelte-kit/browser-deps/usr/lib/x86_64-linux-gnu');
if (process.platform === 'linux' && existsSync(libraries)) {
  process.env.LD_LIBRARY_PATH = [libraries, process.env.LD_LIBRARY_PATH]
    .filter(Boolean)
    .join(':');
}
const baseURL = `http://127.0.0.1:4175${process.env.BASE_PATH ?? '/kvk'}/`;
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL, locale: 'fr-FR' },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4175 --strictPort',
    url: baseURL,
  },
});
