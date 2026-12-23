import { copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const browserDir = join(root, 'dist', 'Bookstore', 'browser');
const csrIndex = join(browserDir, 'index.csr.html');
const staticIndex = join(browserDir, 'index.html');

if (!existsSync(csrIndex)) {
  throw new Error(`Angular CSR entry not found: ${csrIndex}`);
}

copyFileSync(csrIndex, staticIndex);
console.log(`Created ${staticIndex} for static Vercel hosting.`);
