import { site } from '@/config/site';
import { changelog } from '@/content/changelog';

// RSS 2.0 for the changelog. Re-rendered hourly, like the page, so dated entries appear on their day.
export const revalidate = 3600;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function GET() {
  const entries = changelog(new Date());
  // Links in the entries are relative to the site; feed readers need them absolute
  const absolute = (html: string) => html.replace(/(href|src)="\//g, `$1="${site.url}/`);
  const items = entries
    .map((e) => {
      const link = `${site.url}/changelog#${e.slug}`;
      return [
        '<item>',
        `<title>${esc(e.title)}</title>`,
        `<link>${link}</link>`,
        `<guid isPermaLink="true">${link}</guid>`,
        `<pubDate>${e.date.toUTCString()}</pubDate>`,
        ...e.tags.map((t) => `<category>${t}</category>`),
        `<description>${esc(absolute(e.html))}</description>`,
        '</item>',
      ].join('');
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>OctBot changelog</title>
<link>${site.url}/changelog</link>
<atom:link href="${site.url}/changelog.xml" rel="self" type="application/rss+xml"/>
<description>What’s new in OctBot.</description>
<language>en</language>
${entries[0] ? `<lastBuildDate>${entries[0].date.toUTCString()}</lastBuildDate>` : ''}
${items}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
