'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { site } from '@/config/site';
import { FadeImg } from './FadeImg';
import { Icon } from './icons';

/**
 * The nav on every page. Pages are the same for everyone (cacheable), so who's signed in comes from
 * /api/me in the browser. Until it answers, shimmering placeholders the size of the buttons hold
 * their place (so nothing flashes or jumps), then the real ones fade in. The request starts as soon
 * as this code loads, not after the page has finished starting up. Inside /dashboard: a compact nav
 * with the account menu only.
 */

interface Me {
  signedIn: boolean;
  name?: string;
  handle?: string | null;
  avatar?: string;
  csrf?: string;
}

/** On the home page the sections are in-page anchors; elsewhere they go to /#section. */
/** Signed in, Dashboard is the primary button instead, so the link drops out. */
function links(home: boolean, signedIn: boolean) {
  const at = (id: string) => (home ? `#${id}` : `/#${id}`);
  return [
    { href: '/changelog', label: 'Changelog' },
    { href: at('commands'), label: 'Commands' },
    { href: at('premium'), label: 'Premium' },
    { href: at('faq'), label: 'FAQ' },
    ...(signedIn ? [] : [{ href: '/dashboard', label: 'Dashboard' }]),
  ];
}

/** Who's signed in, asked once per page load as early as possible (signed out if it fails or takes over 5 s). */
let mePromise: Promise<Me> | null = null;
function loadMe(): Promise<Me> {
  // (AbortSignal.timeout is missing in older Safari: no time limit there)
  const signal = typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(5000) : undefined;
  mePromise ??= fetch('/api/me', { cache: 'no-store', signal })
    .then((r) => (r.ok ? (r.json() as Promise<Me>) : { signedIn: false }))
    .catch(() => ({ signedIn: false }));
  return mePromise;
}
if (typeof window !== 'undefined') void loadMe();

function useMe(): Me | null {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    let live = true;
    void loadMe().then((m) => live && setMe(m));
    return () => { live = false; };
  }, []);
  return me;
}

/** Log out: the CSRF-protected form the logout route expects. */
function LogoutForm({ csrf, children, className }: { csrf: string; children: React.ReactNode; className?: string }) {
  return (
    <form method="post" action="/api/auth/logout" className="am-form">
      <input type="hidden" name="csrf" value={csrf} />
      <button type="submit" className={className}>{children}</button>
    </form>
  );
}

/** The account items (avatar menu on desktop, the phone menu's lower half). */
function AccountItems({ me, onPick }: { me: Me; onPick: () => void }) {
  return (
    <>
      <div className="am-who">
        <b>{me.name}</b>
        {me.handle && <span>@{me.handle}</span>}
      </div>
      <a className="am-item" href="/dashboard" onClick={onPick}>Your servers</a>
      <a className="am-item" href={site.supportUrl} target="_blank" rel="noopener noreferrer" onClick={onPick}>Support server <Icon name="external" /><span className="sr-only"> (opens in a new tab)</span></a>
      <LogoutForm csrf={me.csrf!} className="am-item am-logout">Log out</LogoutForm>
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
        <FadeImg src={me.avatar} alt="" width={36} height={36} />
        <Icon name="chevronDown" />
      </button>
      {open && (
        <div ref={menu} className="am-menu">
          <AccountItems me={me} onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

const SEEN_KEY = 'octbot.changelogSeen';
/** A "new" dot on Changelog for an entry newer than your last visit there (kept in this browser only), for 3 weeks. */
function useChangelogDot(latest: string | null, path: string): boolean {
  const [dot, setDot] = useState(false);
  useEffect(() => {
    if (!latest) return;
    try {
      if (path === '/changelog') {
        localStorage.setItem(SEEN_KEY, latest);
        return setDot(false);
      }
      const seen = localStorage.getItem(SEEN_KEY);
      const recent = Date.now() - new Date(`${latest}T00:00:00Z`).getTime() < 21 * 86_400_000;
      setDot(recent && (!seen || seen < latest));
    } catch {
      // Storage blocked: no dot
    }
  }, [latest, path]);
  return dot;
}

export function Header({ latestChangelog = null }: { latestChangelog?: string | null }) {
  const path = usePathname() ?? '/';
  const compact = path.startsWith('/dashboard');
  const me = useMe();
  const loading = me === null;
  const signedIn = !!me?.signedIn;
  // While loading, Dashboard (shown only when signed out) waits as a placeholder instead of flashing
  const LINKS = links(path === '/', signedIn || loading);
  const newDot = useChangelogDot(latestChangelog, path);
  const label = (l: { href: string; label: string }) => (l.href === '/changelog' && newDot ? <>{l.label}<span className="new-dot" aria-hidden="true" /><span className="sr-only"> (new)</span></> : l.label);
  const [phone, setPhone] = useState(false);
  useEffect(() => setPhone(false), [path]);

  const primary = signedIn
    ? <a className="btn nav-cta fade-in" href="/dashboard">Dashboard</a>
    : <a className="btn nav-cta fade-in" href={site.inviteUrl}>Add to Discord</a>;
  // Without JavaScript the placeholders would stay forever: show the signed-out buttons instead
  const noJs = (
    <noscript>
      <style>{'.nav-skel-btn,.nav-skel-avatar,.nav-skel-link{display:none!important}'}</style>
      <a className="nav-signin" href="/api/auth/login">Sign in</a>
    </noscript>
  );

  return (
    <header className={`header${compact ? ' compact' : ''}`}>
      <nav className="nav" aria-label="Main">
        <a href="/" className="nav-logo" aria-label="OctBot home">
          <img src="/img/octbot-logo.svg" alt="OctBot" width={58} height={36} />
        </a>
        <div className="nav-links">
          {compact ? <a href="/dashboard">Your servers</a> : LINKS.map((l) => <a key={l.href} href={l.href}>{label(l)}</a>)}
          {!compact && loading && <span className="skel nav-skel-link" aria-hidden="true" />}
        </div>
        <div className="nav-right">
          {compact ? (
            loading ? <span className="skel nav-skel-avatar" aria-hidden="true" /> : signedIn ? <span className="fade-in"><AvatarMenu me={me!} /></span> : <span className="nav-avatar-space" aria-hidden="true" />
          ) : loading ? (
            <>
              {/* Placeholders the size of the real buttons, so nothing jumps when /api/me answers */}
              <span className="skel nav-skel-btn" aria-hidden="true" />
              <span className="nav-account"><span className="skel nav-skel-avatar" aria-hidden="true" />{noJs}</span>
              <span className="sr-only" role="status">Loading your account…</span>
            </>
          ) : (
            <>
              {primary}
              <span className="nav-account fade-in">{signedIn ? <AvatarMenu me={me!} /> : <a className="nav-signin" href="/api/auth/login">Sign in</a>}</span>
            </>
          )}
        </div>
        <button type="button" className="nav-menu-btn" aria-expanded={phone} aria-controls="nav-phone" aria-label="Menu" onClick={() => setPhone(!phone)}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={phone ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
        </button>
      </nav>
      {phone && (
        <div id="nav-phone" className="nav-phone">
          {!compact && (loading ? <span className="skel nav-skel-btn wide" aria-hidden="true" /> : primary)}
          {/* In the dashboard, "Your servers" is already in the account items below */}
          {!compact && LINKS.map((l) => <a key={l.href} className="am-item" href={l.href} onClick={() => setPhone(false)}>{label(l)}</a>)}
          {loading ? <span className="skel nav-skel-row" aria-hidden="true" /> : signedIn ? <div className="nav-phone-account"><AccountItems me={me!} onPick={() => setPhone(false)} /></div> : <a className="am-item" href="/api/auth/login">Sign in</a>}
        </div>
      )}
    </header>
  );
}
