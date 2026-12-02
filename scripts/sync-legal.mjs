// Copies the Terms and Privacy Policy from the bot repo (their source: ../bot/docs) into this site.
// Run after either one changes there:  npm run sync-legal [-- path/to/bot]   then commit and deploy.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const botDir = resolve(process.argv[2] ?? '../bot');
const outDir = resolve('src/content/legal');

const files = [
  { from: 'docs/PRIVACY.md', to: 'privacy.md' },
  { from: 'docs/TERMS.md', to: 'terms.md' },
];

for (const f of files) {
  const md = readFileSync(join(botDir, f.from), 'utf8')
    // Cross-links between the two documents point at this site's pages
    .replaceAll('(PRIVACY.md)', '(/privacy)')
    .replaceAll('(TERMS.md)', '(/terms)');
  const header = `<!-- Copied from the bot repo's ${f.from} by scripts/sync-legal.mjs. Edit it there, not here. -->\n`;
  writeFileSync(join(outDir, f.to), header + md);
  console.log(`${f.from} → src/content/legal/${f.to}`);
}
