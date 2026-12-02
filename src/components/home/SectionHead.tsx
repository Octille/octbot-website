/** A section's heading: the command chip, the big title, and a line (or more) on the right. */
export function SectionHead({ cmd, title, id, children }: { cmd: string; title: string; id?: string; children?: React.ReactNode }) {
  return (
    <div className="h-head">
      <div>
        <span className="cmd-chip">{cmd}</span>
        <h2 className="h2" id={id}>{title}</h2>
      </div>
      {children}
    </div>
  );
}
