/**
 * The frame around every dashboard page. Who's signed in and logging out live in the nav's account
 * menu (components/Header.tsx), so pages start right under the nav.
 */
export function Shell({ wide, children }: { wide?: boolean; children: React.ReactNode }) {
  return <div className={`dash-page${wide ? ' wide' : ''}`}>{children}</div>;
}

export function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="dash-notice">
      <h1>{title}</h1>
      {children}
    </div>
  );
}
