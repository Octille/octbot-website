import type { Metadata } from 'next';
import { site } from '@/config/site';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="lost">
      <img loading="lazy" src="/img/octbot-avatar-168.webp" alt="" width={84} height={84} style={{ borderRadius: '50%' }} />
      <h1>Nothing here.</h1>
      <p>This page doesn&apos;t exist. Maybe it got robbed.</p>
      <p style={{ marginTop: 24 }}>
        <a className="btn btn-primary" href="/">Back to OctBot</a>
      </p>
      <p style={{ fontSize: 14 }}>
        Or <a href={site.inviteUrl}>add OctBot to your server</a>.
      </p>
    </div>
  );
}
