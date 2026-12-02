'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { site } from '@/config/site';

/**
 * The nav on every page. Pages are the same for everyone (cacheable), so who's signed in comes from
 * /api/me in the browser; until it answers, the signed-out version shows (the right side keeps its
 * width, so nothing jumps). Inside /dashboard: a compact nav with the account menu only.
 */

interface Me {
  signedIn: boolean;
  name?: string;
  handle?: string | null;
  avatar?: string;
  csrf?: string;
}

const LINKS = [
  { href: '/#play', label: 'The game' },
  { href: '/#commands', label: 'Commands' },
  { href: '/#premium', label: 'Premium' },
  { href: '/#faq', label: 'FAQ' },
];

function useMe(): Me | null {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    let live = true;
    fetch('/api/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { signedIn: false }))
      .then((m: Me) => live && setMe(m))
      .catch(() => live && setMe({ signedIn: false }));
    return () => { live = false; };
  }, []);
  return me;
}

/** Log out (this browser or every device): the CSRF-protected form the logout route expects. */
function LogoutForm({ csrf, everywhere, children, className }: { csrf: string; everywhere?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <form method="post" action="/api/auth/logout" className="am-form">
      <input type="hidden" name="csrf" value={csrf} />
      {everywhere && <input type="hidden" name="everywhere" value="1" />}
      <button type="submit" className={className}>{children}</button>
    </form>
  );
}

/** The account items (avatar menu on desktop, the phone menu's lower half). */
function AccountItems({ me, onPick }: { me: Me; onPick: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <div className="am-who">
        <b>{me.name}</b>
        {me.handle && <span>@{me.handle}</span>}
      </div>
      <a className="am-item" href="/dashboard" onClick={onPick}>Your servers</a>
      <a className="am-item" href={site.supportUrl} target="_blank" rel="noopener noreferrer" onClick={onPick}>Support server <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
      <LogoutForm csrf={me.csrf!} className="am-item">Log out</LogoutForm>
      {!confirm ? (
        <button type="button" className="am-item am-hint-btn" onClick={() => setConfirm(true)}>
          Log out on all devices
          <small>Ends every session, e.g. on a shared computer</small>
        </button>
      ) : (
        <div className="am-confirm" role="group" aria-label="Log out on all devices?">
          <p>Log out everywhere you’re signed in?</p>
          <div>
            <LogoutForm csrf={me.csrf!} everywhere className="am-btn danger">Log out everywhere</LogoutForm>
            <button type="button" className="am-btn" onClick={() => setConfirm(false)} autoFocus>Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}

function AvatarMenu({ me }: { me: Me }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('a, button')?.focus();
    const down = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className="am">
      <button ref={btn} type="button" className="am-btn-avatar" aria-haspopup="true" aria-expanded={open} aria-label={`Account menu for ${me.name}`} onClick={() => setOpen(!open)}>
        <img src={me.avatar} alt="" width={36} height={36} />
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div ref={menu} className="am-menu">
          <AccountItems me={me} onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

export function Header() {
  const path = usePathname() ?? '/';
  const compact = path.startsWith('/dashboard');
  const me = useMe();
  const signedIn = !!me?.signedIn;
  const [phone, setPhone] = useState(false);
  useEffect(() => setPhone(false), [path]);

  const primary = signedIn
    ? <a className="btn nav-cta" href="/dashboard">Dashboard</a>
    : <a className="btn nav-cta" href={site.inviteUrl}>Add to Discord</a>;

  return (
    <header className={`header${compact ? ' compact' : ''}`}>
      <nav className="nav" aria-label="Main">
        <a href="/" className="nav-logo" aria-label="OctBot home">
          <img src="/img/octbot-logo-128.webp" alt="OctBot" width={58} height={36} />
        </a>
        <div className="nav-links">
          {compact ? <a href="/dashboard">Your servers</a> : LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
        </div>
        <div className="nav-right">
          {compact ? (
            signedIn ? <AvatarMenu me={me!} /> : <span className="nav-avatar-space" aria-hidden="true" />
          ) : signedIn ? (
            <>{primary}<AvatarMenu me={me!} /></>
          ) : (
            <>{primary}<a className="nav-signin" href="/dashboard">Sign in</a></>
          )}
        </div>
        <button type="button" className="nav-menu-btn" aria-expanded={phone} aria-controls="nav-phone" aria-label="Menu" onClick={() => setPhone(!phone)}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={phone ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
        </button>
      </nav>
      {phone && (
        <div id="nav-phone" className="nav-phone">
          {!compact && primary}
          {/* In the dashboard, "Your servers" is already in the account items below */}
          {!compact && LINKS.map((l) => <a key={l.href} className="am-item" href={l.href}>{l.label}</a>)}
          {signedIn ? <div className="nav-phone-account"><AccountItems me={me!} onPick={() => setPhone(false)} /></div> : <a className="am-item" href="/dashboard">Sign in</a>}
        </div>
      )}
    </header>
  );
}
