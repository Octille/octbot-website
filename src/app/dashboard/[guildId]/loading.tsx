import { Shell } from '@/components/dashboard/Shell';

/** Shown at once while a server's dashboard loads: the sidebar and a few cards, shaped like the real page. */
export default function Loading() {
  return (
    <Shell wide>
      <div className="d-app" aria-busy="true">
        <span className="sr-only" role="status">Loading the dashboard…</span>
        <aside className="d-side">
          <span className="dl-srv">
            <span className="skel" style={{ width: 44, height: 44, borderRadius: 12, flex: 'none' }} />
            <span style={{ flex: 1, display: 'grid', gap: 8 }}><span className="skel" style={{ width: '75%', height: 14 }} /><span className="skel" style={{ width: '45%', height: 10 }} /></span>
          </span>
          <span className="skel" style={{ height: 42, borderRadius: 12 }} />
          <span style={{ display: 'grid', gap: 6 }}>
            {[70, 55, 62, 50, 66, 58, 48].map((w, i) => <span key={i} className="dl-nav"><span className="skel" style={{ width: 20, height: 20, borderRadius: 6 }} /><span className="skel" style={{ width: `${w}%`, height: 12 }} /></span>)}
          </span>
        </aside>
        <div className="d-main">
          <span className="skel" style={{ width: 200, height: 32, borderRadius: 10 }} />
          <span className="skel" style={{ width: 340, maxWidth: '80%', height: 14 }} />
          <div className="d-grid">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="d-card dl-block" style={{ animationDelay: `${i * 70}ms` }}>
                <span className="skel" style={{ width: '40%', height: 18 }} />
                {[85, 70, 78].map((w, j) => <span key={j} className="skel" style={{ width: `${w}%`, height: 12 }} />)}
                <span className="skel" style={{ width: 120, height: 36, borderRadius: 99 }} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}
