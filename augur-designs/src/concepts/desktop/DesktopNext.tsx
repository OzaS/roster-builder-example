import { createContext, useContext, type ReactNode } from 'react';
import { useNextLook, useOpenLook } from '../../look';

/*
 * Desktop redraw (Next track, user feedback 2026-12-03 carried to the desktop, 2026-12-05). The phone run's direction: a
 * status that asks for an action is one quietly raised section (soft surface and shadow, no border; an exception to the
 * no-card rule) with its few lines and one action row at its end; everything else stays quiet (facts as plain lines, long
 * lists as one line). On the desktop the action row sits at the section's right end, the primary last (macOS order), and a
 * one-line section puts its action on the title line (horizontal space is cheap). Styles: src/styles/next/next-desktop.css
 * (block "desktop redraw").
 */

/** True inside the desktop window. The Sources flows are shared with the tablet, whose Next design must not change. */
export const DesktopFrame = createContext(false);
/** The open look's desktop markup (AI-1, promoted to Current): the desktop window only. */
export const useDesktopOpen = () => { const open = useOpenLook(); return useContext(DesktopFrame) && open; };
/** Next markup for the desktop window only (designed, not built yet). */
export const useDesktopNext = () => { const next = useNextLook(); return useContext(DesktopFrame) && next; };

export type NxdTone = 'accent' | 'ok' | 'warn' | 'err' | 'muted';

/**
 * A raised section: the icon and title line (with an optional trailing action for a one-line section), optional lines on
 * the text column, and one action row at its end. `onPress` makes the whole section one button (progress that opens the jobs).
 */
export function NxdSection({ icon, tone = 'accent', title, sub, children, actions, trailing, onPress, pressLabel, label, live }: { icon: ReactNode; tone?: NxdTone; title: ReactNode; sub?: ReactNode; children?: ReactNode; actions?: ReactNode; trailing?: ReactNode; onPress?: () => void; pressLabel?: string; label?: string; live?: boolean }) {
  // A section without lines puts its action row on the title line: one line instead of two.
  const hasBody = Array.isArray(children) ? children.some(Boolean) : !!children;
  const end = trailing ?? (!hasBody && !onPress ? actions : undefined);
  const head = <header className="nxd-sec-head"><span className="nxd-sec-icon" data-tone={tone} aria-hidden="true">{icon}</span><span className="nxd-sec-title"><strong>{title}</strong>{sub ? <small aria-live={live ? 'polite' : undefined}>{sub}</small> : null}</span>{end ? <span className="nxd-sec-trail">{end}</span> : null}</header>;
  const body = hasBody ? <div className="nxd-sec-body">{children}</div> : null;
  if (onPress) return <button type="button" className="nxd-sec pressable" aria-label={pressLabel} onClick={onPress}>{head}{body}</button>;
  return <section className="nxd-sec" aria-label={label}>{head}{body}{actions && hasBody ? <div className="nxd-acts">{actions}</div> : null}</section>;
}

/** Plain lines inside a section, a short muted key and its value. */
export function NxdLines({ lines }: { lines: Array<[string, ReactNode]> }) {
  return <dl className="nxd-lines">{lines.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

/** The facts of a thing: a few quiet lines without labels, the first one in the text colour. */
export function NxdFacts({ lines }: { lines: ReactNode[] }) {
  return <div className="nxd-facts-lines">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>;
}
