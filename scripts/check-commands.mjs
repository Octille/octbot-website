// Compares the website's command list (src/content/commands.ts) with the bot's slash commands
// (../bot/src/commands, or BOT_DIR). Local only: CI doesn't have the bot repo. Exits 1 on a mismatch.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const OWNER_ONLY = new Set(['/eco']);
const botDir = process.env.BOT_DIR ?? join(process.cwd(), '../bot');

function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
}

const bot = new Set();
for (const f of files(join(botDir, 'src/commands'))) {
  const src = readFileSync(f, 'utf8');
  // `hidden: true`: registered nowhere in Discord (opened from buttons only), so not public
  if (/\bhidden:\s*true\b/.test(src)) continue;
  // The first setName after each SlashCommandBuilder is the command's own name
  for (const m of src.matchAll(/new SlashCommandBuilder\(\)[\s\S]*?\.setName\(\s*['"`]([a-z0-9-]+)['"`]/g)) bot.add(`/${m[1]}`);
}
for (const c of OWNER_ONLY) bot.delete(c);

const site = new Set([...readFileSync('src/content/commands.ts', 'utf8').matchAll(/name: '(\/[a-z0-9-]+)'/g)].map((m) => m[1]));

const missing = [...bot].filter((c) => !site.has(c)).sort();
const extra = [...site].filter((c) => !bot.has(c)).sort();
if (missing.length) console.log(`In the bot but not on the website: ${missing.join(' ')}`);
if (extra.length) console.log(`On the website but not in the bot: ${extra.join(' ')}`);
if (missing.length || extra.length) process.exit(1);
console.log(`OK: the website lists all ${site.size} public commands.`);
