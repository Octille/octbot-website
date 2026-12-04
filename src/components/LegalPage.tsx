import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';

/**
 * Renders one of the legal Markdown files (copied from the bot repo by `npm run sync-legal`).
 * The Markdown is our own and read at build time, so it's trusted; raw HTML in it is dropped anyway.
 */
export function LegalPage({ file }: { file: 'privacy.md' | 'terms.md' }) {
  const md = readFileSync(join(process.cwd(), 'src/content/legal', file), 'utf8');
  const html = marked.parse(md, {
    async: false,
    renderer: Object.assign(new marked.Renderer(), { html: () => '' }),
  });
  return (
    <article className="doc">
      <div className="read-progress" aria-hidden="true" />
      <a className="back" href="/">← Back to OctBot</a>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </article>
  );
}
