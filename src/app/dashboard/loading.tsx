import { Shell } from '@/components/dashboard/Shell';

/** Shown at once while the server list loads (streamed first, replaced when the page is ready). */
export default function Loading() {
  return (
    <Shell wide>
      <div className="dl" aria-busy="true">
        <span className="sr-only" role="status">Loading your servers…</span>
        <span className="skel" style={{ width: 260, height: 34, borderRadius: 10 }} />
        <span className="skel" style={{ width: 300, height: 14, marginTop: 12 }} />
        <span className="skel" style={{ width: 110, height: 12, marginTop: 34 }} />
        <div className="d-mgr-grid dl-grid">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="dl-card" style={{ animationDelay: `${i * 60}ms` }}>
              <span className="skel" style={{ width: 56, height: 56, borderRadius: 16, flex: 'none' }} />
              <span style={{ flex: 1, display: 'grid', gap: 8 }}><span className="skel" style={{ width: '70%', height: 16 }} /><span className="skel" style={{ width: '50%', height: 12 }} /></span>
            </span>
          ))}
        </div>
      </div>
    </Shell>
  );
}
