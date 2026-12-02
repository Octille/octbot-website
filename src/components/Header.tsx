import { site } from '@/config/site';

export function Header() {
  return (
    <header className="header">
      <nav className="nav" aria-label="Main">
        <a href="/#top" className="nav-logo" aria-label="OctBot home">
          <img src="/img/octbot-logo-128.webp" alt="OctBot" width={58} height={36} />
        </a>
        <div className="nav-links">
          <a href="/#play">The game</a>
          <a href="/#commands">Commands</a>
          <a href="/#dashboard">Dashboard</a>
          <a href="/#premium">Premium</a>
          <a href="/#faq">FAQ</a>
          <a href={site.supportUrl}>Support server</a>
        </div>
        <a className="btn nav-cta" href={site.inviteUrl}>Add to Discord</a>
      </nav>
    </header>
  );
}
