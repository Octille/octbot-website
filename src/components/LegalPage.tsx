import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { marked, type Tokens } from 'marked';
import { Icon } from './icons';

const slug = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Renders one of the legal Markdown files or the voice credits (copied from the bot repo by `npm run sync-legal`).
 * The Markdown is our own and read at build time, so it's trusted; raw HTML in it is dropped anyway.
 * Sections get ids, and a document with several of them starts with a list of its sections.
 */
export function LegalPage({ file }: { file: 'privacy.md' | 'terms.md' | 'credits.md' }) {
  const md = readFileSync(join(process.cwd(), 'src/content/legal', file), 'utf8');
  const sections = marked.lexer(md).filter((t): t is Tokens.Heading => t.type === 'heading' && t.depth === 2).map((t) => ({ id: slug(t.text), text: t.text }));
  const renderer = new marked.Renderer();
  renderer.html = () => '';
  const heading = renderer.heading.bind(renderer);
  renderer.heading = (t) => (t.depth === 2 ? `<h2 id="${slug(t.text)}">${renderer.parser.parseInline(t.tokens)}</h2>\n` : heading(t));
  const html = marked.parse(md, { async: false, renderer });
  // The contents list goes after the title and the "last updated" line
  const split = html.search(/<h2 /);
  return (
    <article className="doc">
      <div className="read-progress" aria-hidden="true" />
      <a className="back" href="/"><Icon name="arrowLeft" /> Back to OctBot</a>
      {sections.length >= 4 && split > 0 ? (
        <>
          <div dangerouslySetInnerHTML={{ __html: html.slice(0, split) }} />
          <nav className="doc-toc" aria-label="On this page">
            <p>On this page</p>
            <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.text}</a></li>)}</ol>
          </nav>
          <div dangerouslySetInnerHTML={{ __html: html.slice(split) }} />
        </>
      ) : <div dangerouslySetInnerHTML={{ __html: html }} />}
    </article>
  );
}
