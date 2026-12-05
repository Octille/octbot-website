// Copies the Terms and Privacy Policy from the bot repo (their source: ../bot/docs) into this site,
// and the TTS voice credits (bot: src/content/ttsVoices.ts, TTS_CREDITS) for /credits.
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

// The voice credits: TTS_CREDITS is an array of single-quoted Markdown strings, one paragraph each
const voices = readFileSync(join(botDir, 'src/content/ttsVoices.ts'), 'utf8');
const block = voices.match(/export const TTS_CREDITS = \[([\s\S]*?)\n\];/)?.[1];
if (!block) throw new Error('TTS_CREDITS not found in src/content/ttsVoices.ts');
const paragraphs = [...block.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));
if (!paragraphs.length) throw new Error('TTS_CREDITS is empty');
writeFileSync(
  join(outDir, 'credits.md'),
  `<!-- Copied from the bot repo's src/content/ttsVoices.ts (TTS_CREDITS) by scripts/sync-legal.mjs. Edit it there, not here. -->\n` +
    '# Voices and credits\n\nOctBot’s text-to-speech voices, and the people and datasets behind them.\n\n' + paragraphs.join('\n\n') + '\n',
);
console.log('src/content/ttsVoices.ts (TTS_CREDITS) → src/content/legal/credits.md');
