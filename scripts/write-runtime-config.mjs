import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const apiBaseUrl = (process.env['API_BASE_URL'] || '/api').trim().replace(/\/+$/, '') || '/api';

writeFileSync(
  join(root, 'public', 'runtime-config.js'),
  `globalThis.__BOOKSTORE_CONFIG__ = ${JSON.stringify({ apiBaseUrl })};\n`,
);

console.log(`Runtime API base URL: ${apiBaseUrl}`);
