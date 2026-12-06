// Copies the Terms and Privacy Policy from the bot repo (their source: ../bot/docs) into this site,
// and the credits for /credits (bot: src/content/itemArt.ts ART_CREDITS, src/content/ttsVoices.ts TTS_CREDITS).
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

// The credits page: the item art credit (ART_CREDITS in src/content/itemArt.ts) and the voice credits
// (TTS_CREDITS in src/content/ttsVoices.ts), each an array of quoted Markdown strings, one paragraph each
function paragraphsOf(file, name) {
  const src = readFileSync(join(botDir, file), 'utf8');
  const block = src.match(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\n\\];`))?.[1];
  if (!block) throw new Error(`${name} not found in ${file}`);
  // Single- or double-quoted; a path into the bot repo ("(docs/ART.md)") means nothing on the site, so it's left out
  const out = [...block.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)]
    .map((m) => (m[1] ?? m[2]).replace(/\\(.)/g, '$1').replace(/ \((?:docs|src)\/[^)]*\)/g, ''));
  if (!out.length) throw new Error(`${name} is empty`);
  return out;
}
const art = paragraphsOf('src/content/itemArt.ts', 'ART_CREDITS');
const voices = paragraphsOf('src/content/ttsVoices.ts', 'TTS_CREDITS');
writeFileSync(
  join(outDir, 'credits.md'),
  `<!-- Copied from the bot repo's src/content/itemArt.ts (ART_CREDITS) and src/content/ttsVoices.ts (TTS_CREDITS) by scripts/sync-legal.mjs. Edit them there, not here. -->\n` +
    '# Credits\n\nThe artwork and voices OctBot uses, and the people behind them.\n\n' +
    '## Art and icons\n\n' + art.join('\n\n') + '\n\n' +
    '## Text-to-speech voices\n\n' + voices.join('\n\n') + '\n',
);
console.log('src/content/itemArt.ts (ART_CREDITS) + src/content/ttsVoices.ts (TTS_CREDITS) → src/content/legal/credits.md');
