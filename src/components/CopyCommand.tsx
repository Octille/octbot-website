'use client';

import { useState } from 'react';

/** Copies a command ("/fish") so it can be pasted into Discord; says "Copied" for a moment. */
export function CopyCommand({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(name);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked (an old browser or no permission): nothing to show
    }
  };
  return (
    <button type="button" className={`copy-cmd${copied ? ' done' : ''}`} onClick={copy} aria-label={copied ? `Copied ${name}` : `Copy ${name}`} title={copied ? 'Copied' : 'Copy'}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {copied ? <path d="M5 12l5 5 9-10" /> : <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 012-2h9" /></>}
      </svg>
      <span className="copy-tip" aria-hidden="true">{copied ? 'Copied!' : 'Copy'}</span>
    </button>
  );
}
