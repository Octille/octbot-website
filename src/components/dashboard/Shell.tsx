import type { SessionInfo } from '@/server/botApi';
import { avatarUrl } from '@/server/discord';

/** The frame around every dashboard page: who's signed in, and the two log-out buttons (CSRF-protected forms). */
export function Shell({ session, editing, wide, children }: { session?: SessionInfo; editing?: boolean; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`dash-page${wide ? ' wide' : ''}`}>
      <div className="dash-bar">
        <a href="/dashboard" className="dash-title">Dashboard {editing === false && <span className="soon">READ-ONLY</span>}</a>
        {session && (
          <div className="dash-user">
            <img src={avatarUrl(session.userId, session.avatar)} alt="" width={32} height={32} />
            <span>{session.username}</span>
            <form method="post" action="/api/auth/logout">
              <input type="hidden" name="csrf" value={session.csrf} />
              <button type="submit" className="link-btn">Log out</button>
            </form>
            <form method="post" action="/api/auth/logout">
              <input type="hidden" name="csrf" value={session.csrf} />
              <input type="hidden" name="everywhere" value="1" />
              <button type="submit" className="link-btn">Log out everywhere</button>
            </form>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

export function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="dash-notice">
      <h1>{title}</h1>
      {children}
    </div>
  );
}
