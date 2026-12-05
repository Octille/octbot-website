import { site } from '@/config/site';

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-in">
        <p style={{ margin: 0 }}>© {new Date().getFullYear()} OctBot. Made by oct.</p>
        <nav className="footer-links" aria-label="Footer">
          <a href={site.supportUrl}>Support server</a>
          <a href="/commands">Commands</a>
          <a href="/changelog">Changelog</a>
          <a href={site.topggUrl}>top.gg</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/credits">Credits</a>
        </nav>
      </div>
    </footer>
  );
}
