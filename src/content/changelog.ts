import 'server-only';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';

/**
 * The changelog: one Markdown file per entry in src/content/changelog, named
 * YYYY-MM-DD-some-slug.md. Adding a file publishes it (on the next deploy, or on its date if that's in
 * the future: the pages re-render hourly and hide entries until their date). Frontmatter:
 *
 *   ---
 *   title: The web dashboard
 *   date: 2026-12-02              (or 2021-05 with `approximate: true`: shown as "around May 2021")
 *   approximate: true             (only with a month-only date)
 *   tags: New, Improved            (New / Improved / Fixed / Event / Legacy: before the 2026 relaunch)
 *   summary: Set up your servers from the browser.   (one line: the home page note and RSS)
 *   note: Dec 18 to Jan 2          (optional: the home note shows this instead of the date)
 *   image: /changelog/dashboard.webp   (optional, in public/; needs imageAlt, imageWidth, imageHeight)
 *   ---
 *
 * A bad file fails the build, so a typo never ships as a broken entry.
 */

export const TAGS = ['New', 'Improved', 'Fixed', 'Event', 'Legacy'] as const;
export type Tag = (typeof TAGS)[number];

export interface Entry {
  slug: string;
  title: string;
  date: Date;
  /** The date is only known to the month. */
  approximate: boolean;
  tags: Tag[];
  summary: string;
  note?: string;
  image?: { src: string; alt: string; width: number; height: number };
  html: string;
}

const DIR = join(process.cwd(), 'src/content/changelog');

function parse(file: string): Entry {
  const raw = readFileSync(join(DIR, file), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`changelog/${file}: no frontmatter`);
  const fm: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim()) continue;
    const i = line.indexOf(':');
    if (i < 1) throw new Error(`changelog/${file}: bad frontmatter line "${line}"`);
    fm[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const need = (k: string) => {
    if (!fm[k]) throw new Error(`changelog/${file}: missing "${k}"`);
    return fm[k];
  };
  const dateText = need('date');
  const approximate = fm.approximate === 'true';
  if (fm.approximate && fm.approximate !== 'true') throw new Error(`changelog/${file}: approximate must be true or left out`);
  const monthOnly = /^\d{4}-\d{2}$/.test(dateText);
  if (!(monthOnly ? approximate : /^\d{4}-\d{2}-\d{2}$/.test(dateText))) throw new Error(`changelog/${file}: date must be YYYY-MM-DD, or YYYY-MM with approximate: true`);
  const date = new Date(`${monthOnly ? `${dateText}-01` : dateText}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`changelog/${file}: bad date ${dateText}`);
  const tags = need('tags').split(',').map((t) => t.trim());
  for (const t of tags) if (!TAGS.includes(t as Tag)) throw new Error(`changelog/${file}: unknown tag "${t}" (use ${TAGS.join(', ')})`);
  let image: Entry['image'];
  if (fm.image) {
    const width = Number(need('imageWidth'));
    const height = Number(need('imageHeight'));
    if (!width || !height) throw new Error(`changelog/${file}: imageWidth and imageHeight must be numbers`);
    image = { src: fm.image, alt: need('imageAlt'), width, height };
  }
  const html = marked.parse(m[2].trim(), {
    async: false,
    // Our own Markdown, but raw HTML is dropped anyway (as on the legal pages)
    renderer: Object.assign(new marked.Renderer(), { html: () => '' }),
  });
  return {
    slug: file.replace(/\.md$/, ''),
    title: need('title'),
    date,
    approximate,
    tags: tags as Tag[],
    summary: need('summary'),
    ...(fm.note ? { note: fm.note } : {}),
    ...(image ? { image } : {}),
    html,
  };
}

/** Published entries, newest first (same date: the later file name first). */
/** Parsed files, kept for a minute: the layout reads the latest date on every page, the dashboard per request. */
let parsed: { at: number; all: Entry[] } | null = null;

export function changelog(now: Date): Entry[] {
  if (!parsed || Date.now() - parsed.at > 60_000) parsed = { at: Date.now(), all: readdirSync(DIR).filter((f) => f.endsWith('.md')).map(parse) };
  return parsed.all
    .filter((e) => e.date.getTime() <= now.getTime())
    .sort((a, b) => b.date.getTime() - a.date.getTime() || b.slug.localeCompare(a.slug));
}

/** The tag's chip (and the home note's colour): tag-new, tag-improved, tag-fixed, tag-event. */
export const tagClass = (t: Tag) => `tag tag-${t.toLowerCase()}`;

/** "Dec 2, 2026", or "around May 2021" (always UTC: an entry's date is a calendar day, not a moment). */
export const longDate = (e: Pick<Entry, 'date' | 'approximate'>) =>
  e.approximate
    ? `around ${e.date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`
    : e.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** The home page's notes: the latest entries, never the pre-relaunch history. */
export const freshEntries = (entries: Entry[], n = 3) => entries.filter((e) => !e.tags.includes('Legacy')).slice(0, n);
/** "Dec 2" */
export const shortDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
