import type { ReactNode } from 'react';

// Tablet redraw ("open-look-tablet-sweep", user feedback 2026-12-03, the phone's Nx* pieces at tablet width), built with AI-1.
// A status that asks for an action is one status edge section as the app draws it (the phone's: a 4 pt edge in the status
// colour, no surface; drawn raised on Next before the build): its icon and title line, a few plain lines on the text column, one action row at its end. In the row one
// filled primary at the trailing end; a secondary is quiet text before it; a section's only, non-committing action is tonal.
// Styles: src/styles/next/next-tablet-redraw.css (tbr-*).

export type TbrTone = 'accent' | 'ok' | 'warn' | 'err' | 'muted';

export function TbrSection({ icon, tone = 'accent', title, sub, children, actions, label }: { icon: ReactNode; tone?: TbrTone; title: ReactNode; sub?: ReactNode; children?: ReactNode; actions?: ReactNode; label?: string }) {
  return <section className="tbr-sec" data-tone={tone} aria-label={label}>
    <header className="tbr-sec-head"><span className="tbr-sec-icon" data-tone={tone} aria-hidden="true">{icon}</span><span className="tbr-sec-title"><strong>{title}</strong>{sub ? <small>{sub}</small> : null}</span></header>
    {children ? <div className="tbr-sec-body">{children}</div> : null}
    {actions ? <div className="tbr-acts">{actions}</div> : null}
  </section>;
}

/** The action row's buttons. `icon` (AI1-I1, as built): the app keeps an icon beside the word on some actions (View on GitHub, Switch, Install more, Remove). */
export function TbrButton({ tone = 'tonal', danger = false, small = false, children, onClick, disabled, label, icon }: { tone?: 'primary' | 'tonal' | 'quiet'; danger?: boolean; small?: boolean; children: ReactNode; onClick?: () => void; disabled?: boolean; label?: string; icon?: ReactNode }) {
  return <button type="button" className={`tbr-btn ${tone}${danger ? ' danger' : ''}${small ? ' sm' : ''}`} aria-label={label} onClick={onClick} disabled={disabled}>{icon}{children}</button>;
}

/** The source's facts: a few quiet lines without labels. */
export function TbrFacts({ lines }: { lines: ReactNode[] }) {
  return <div className="tbr-facts">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>;
}
