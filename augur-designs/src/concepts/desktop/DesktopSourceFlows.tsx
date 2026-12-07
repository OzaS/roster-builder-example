import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react';
import { AlertTriangle, Archive, ArrowDownToLine, ArrowLeft, ArrowUpCircle, ArrowUpRight, ClipboardPaste, FileArchive, Info, Check, ChevronRight, CloudOff, Copy, Ellipsis, EyeOff, FileText, Github, History, Inbox, Layers3, LibraryBig, Link2, ListChecks, LoaderCircle, OctagonAlert, RefreshCcw, Search, Trash2, X } from 'lucide-react';
import { dataChanges, githubRepositories, rosterChecks, sourceCollections, type CheckState, type CollectionPage, type DataChanges, type LastUpdate, type Listing, type RosterCheck, type SourceInfo } from './desktopData';
import { jobPercent, type WorkspaceJobs } from '../workspace/Jobs';
import type { Notify } from '../workspace/Toasts';
import { Chip, type ChipTone } from '../workspace/Primitives';
import { DATA_REPO, DATA_SEARCH, DESKTOP_GUIDE_GROUPS, EXAMPLE_SEARCH_SYSTEM, FINDING, FOUND_COLLECTION, GUIDE, GUIDE_KINDS_TITLE, DESKTOP_GUIDE_NO_COLLECTION, GuideKinds, GuideGroups, INSTALL_FILE, LINK_HELPER, LINK_LABEL, LINK_SAMPLES, NOTHING_FOUND, PASTE_LINK, SEVERAL, SEVERAL_COLLECTIONS, dataSearchQuery, foundIn, type FoundIn, type RepoCollection } from '../workspace/CollectionLinks';
import { NxdSection, useDesktopNext, useDesktopOpen } from './DesktopNext';
import './desktop-sources.css';
import './desktop-links.css';

// Sources sub-flows for the desktop prototype (revision 05), all inside the Sources page's detail pane:
// the last update card and update report, collection pages, GitHub search and the add-collection dialog.
// The detail pane's mode lives in the page's selected id: a source id, 'add', 'report:<id>',
// 'collection:<id>' or 'github', so it survives switching pages like the selected source does.

type Go = (detail: string) => void;

export const flowSourceId = (detail: string) => detail.startsWith('report:') ? detail.slice(7) : detail;
export const isAddFlow = (detail: string) => detail === 'add' || detail === 'github' || detail.startsWith('collection:');

const plural = (n: number, one: string, other = `${one}s`) => `${n} ${n === 1 ? one : other}`;
export const titleCase = (slug: string) => slug.split(/[-_.]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className="dts-back" aria-label={`Back to ${label}`} onClick={onClick}><ArrowLeft size={14} />{label}</button>;
}

/** Gallery-only control for states that normal clicks cannot reach (offline, errors). */
export function PreviewStates({ items, note }: { items: Array<{ label: string; active?: boolean; run: () => void }>; note?: string }) {
  return <details className="dts-preview"><summary>Preview states</summary>
    <div className="dts-preview-row">{items.map(item => <button key={item.label} className={item.active ? 'active' : ''} aria-pressed={item.active} onClick={item.run}>{item.label}</button>)}</div>
    {note && <p>{note}</p>}
  </details>;
}

/* ---------------------------- Session store ---------------------------- */
// Saved collections, the hidden default collection and "Show archived" outlive the Sources page, like app preferences.
// `noPreset` is the gallery's stand-in for a build with no default collection (DEC-059, R0-09): a build-time setting,
// shared by Add game data and the first-run cards.

type Saved = { id: string; name: string; kind: 'collection' | 'library'; link: string };
type FlowStore = { hidden: boolean; showArchived: boolean; saved: Saved[]; noPreset: boolean };
export let flowStore: FlowStore = { hidden: false, showArchived: false, saved: [], noPreset: false };
const listeners = new Set<() => void>();
export const setFlowStore = (patch: Partial<FlowStore>) => { flowStore = { ...flowStore, ...patch }; listeners.forEach(l => l()); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useFlowStore = () => useSyncExternalStore(subscribe, () => flowStore);

const pageOf = (id: string, store: FlowStore): CollectionPage | undefined => {
  if (sourceCollections[id]) return sourceCollections[id];
  const saved = store.saved.find(s => s.id === id);
  if (!saved) return undefined;
  const base = sourceCollections[saved.kind === 'library' ? 'example-org' : 'community-picks'];
  return { ...base, id, name: saved.name, link: saved.link, parent: undefined, entries: [] };
};
const pageKind = (page: CollectionPage) => page.kind === 'library' ? `${plural(page.listings.length, 'repository', 'repositories')} · ${page.by}` : `${plural(page.listings.length, 'source')} · collection`;

/* ----------------------------- Listing rows ----------------------------- */

const liveJob = (jobs: WorkspaceJobs, id: string) => jobs.jobs.find(j => j.sourceId === id && !j.reinstall && (j.status === 'running' || j.status === 'needs-you'));

function ListingAction({ listing, jobs, go, onOpenJobs }: { listing: Listing; jobs: WorkspaceJobs; go: Go; onOpenJobs: () => void }) {
  const installed = jobs.sources.find(s => s.id === listing.id);
  const live = liveJob(jobs, listing.id);
  const nx = useDesktopNext();
  // Next, desktop (user 2026-12-03: a button shows an icon or a text, never both): the row's action is an icon with the full
  // action as its accessible name and tooltip; a running job shows its percentage as text.
  if (nx && !live) {
    if (installed?.next) return <button className="dtp-icon nxd-row-icon accent" aria-label={`Update ${listing.name}`} title={`Update ${listing.name}`} onClick={() => { jobs.startUpdate([listing.id]); onOpenJobs(); }}><ArrowUpCircle size={16} /></button>;
    if (installed) return <button className="dtp-icon nxd-row-icon ok" aria-label={`${listing.name} is installed. Show it`} title="Installed · show the installed source" onClick={() => go(listing.id)}><Check size={16} /></button>;
    return <button className="dtp-icon nxd-row-icon accent" aria-label={`Install ${listing.name}`} title={`Install ${listing.name}`} onClick={() => { jobs.startInstall({ id: listing.id, name: listing.name, factions: listing.factions, size: listing.size }); onOpenJobs(); }}><ArrowDownToLine size={16} /></button>;
  }
  if (live) return <button className={`dtp-btn small ${live.status === 'needs-you' ? 'primary' : ''}`} title="Show installs and updates" onClick={onOpenJobs}>{live.status === 'needs-you' ? 'Choose factions' : `${live.kind === 'update' ? 'Updating' : 'Installing'} ${jobPercent(live)}%`}</button>;
  if (installed?.next) return <button className="dtp-btn small" aria-label={`Update ${listing.name}`} onClick={() => { jobs.startUpdate([listing.id]); onOpenJobs(); }}><ArrowUpCircle size={13} />Update</button>;
  if (installed) return <button className="dtp-btn small dts-quiet" aria-label={`${listing.name} is installed. Show it`} title="Show the installed source" onClick={() => go(listing.id)}><Check size={13} />Installed</button>;
  return <button className="dtp-btn small" aria-label={`Install ${listing.name}`} onClick={() => { jobs.startInstall({ id: listing.id, name: listing.name, factions: listing.factions, size: listing.size }); onOpenJobs(); }}><ArrowDownToLine size={13} />Install</button>;
}

function ListingRow({ listing, jobs, go, onOpenJobs, compact = false }: { listing: Listing; jobs: WorkspaceJobs; go: Go; onOpenJobs: () => void; compact?: boolean }) {
  const installed = jobs.sources.find(s => s.id === listing.id);
  const live = liveJob(jobs, listing.id);
  const chips = !compact && (listing.supported || installed || listing.archived);
  return <div className={`dtp-collection-row dts-listing ${listing.archived ? 'archived' : ''}`}>
    <span>
      <strong>{listing.name}</strong>
      {compact ? <small>{plural(listing.factions.length, 'faction')} · {listing.size}</small> : <small>{listing.description}</small>}
      {!compact && <small className="dtp-faint">{listing.repo} · updated {listing.updated}</small>}
      {chips && <span className="dts-chips">
        {listing.supported && <Chip tone="accent">Supported</Chip>}
        {installed && <Chip tone="ok"><Check size={11} />Installed</Chip>}
        {installed?.next && <Chip tone="accent"><ArrowUpCircle size={11} />Update</Chip>}
        {listing.archived && <Chip><Archive size={11} />Archived</Chip>}
      </span>}
      {live && <i className="dtp-progress"><em style={{ width: `${jobPercent(live)}%` }} /></i>}
    </span>
    <ListingAction listing={listing} jobs={jobs} go={go} onOpenJobs={onOpenJobs} />
  </div>;
}

function ArchivedToggle({ count }: { count: number }) {
  const store = useFlowStore();
  return <button className="dts-text-btn center" aria-expanded={store.showArchived} onClick={() => setFlowStore({ showArchived: !store.showArchived })}>{store.showArchived ? 'Hide archived' : `Show archived (${count})`}</button>;
}

function EntryRow({ page, onOpen }: { page: CollectionPage; onOpen: () => void }) {
  return <button className="dtp-link-row" onClick={onOpen}>{page.kind === 'library' ? <LibraryBig size={16} /> : <Layers3 size={16} />}<span><strong>{page.name}</strong><small>{pageKind(page)}</small></span><ChevronRight size={15} /></button>;
}

function Skeleton() {
  return <div className="dts-skeleton" role="status" aria-label="Loading">{[0, 1, 2].map(i => <i key={i} />)}</div>;
}

/* ------------------------------ ⋯ menu ------------------------------ */

type MenuItem = { label: string; icon: ReactNode; run: () => void; danger?: boolean };

function MoreMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  }, [open]);
  const onKey = (e: ReactKeyboardEvent) => {
    const nodes = Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? []);
    const i = nodes.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); button.current?.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); nodes[(i + 1) % nodes.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); nodes[(i - 1 + nodes.length) % nodes.length]?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  };
  return <div className="dts-menu-wrap" ref={wrap} onKeyDown={open ? onKey : undefined}>
    <button ref={button} className="dtp-icon dts-more" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(v => !v)}><Ellipsis size={17} /></button>
    {open && <div className="dts-menu" role="menu" aria-label={label}>{items.map(item => <button key={item.label} role="menuitem" className={item.danger ? 'danger' : ''} onClick={() => { setOpen(false); item.run(); }}>{item.icon}{item.label}</button>)}</div>}
  </div>;
}

/* ---------------------- Last update + roster check ---------------------- */

const unchangedCheck: RosterCheck = { status: 'unchanged', lines: [] };
type CheckPhase = CheckState | 'none';
const phaseOf = (s: SourceInfo): CheckPhase => !s.rosters.length ? 'none' : s.lastUpdate?.check ?? 'none';
/** The rosters checked so far, with what the check found. */
const checkResults = (s: SourceInfo) => {
  const u = s.lastUpdate;
  if (!u || u.check === 'not-checked') return [];
  const count = u.check === 'done' ? s.rosters.length : u.done;
  return s.rosters.slice(0, count).map(name => ({ name, ...(u.nothingChanged ? unchangedCheck : rosterChecks[name] ?? unchangedCheck) }));
};
const patchUpdate = (jobs: WorkspaceJobs, id: string, patch: Partial<LastUpdate>) => jobs.setSources(list => list.map(s => s.id === id && s.lastUpdate ? { ...s, lastUpdate: { ...s.lastUpdate, ...patch } } : s));
const startCheck = (jobs: WorkspaceJobs, id: string) => patchUpdate(jobs, id, { check: 'checking', done: 0 });
const cancelCheck = (jobs: WorkspaceJobs, s: SourceInfo, notify: Notify) => { patchUpdate(jobs, s.id, { check: 'cancelled' }); notify(`Roster check of ${s.name} cancelled`); };

/** Runs the simulated roster checks while the Sources page is open; a finished check raises a notification. */
export function useRosterChecks(jobs: WorkspaceJobs, notify: Notify, go: Go) {
  const { sources, setSources } = jobs;
  const checking = sources.some(s => s.lastUpdate?.check === 'checking');
  useEffect(() => {
    if (!checking) return;
    const timer = setInterval(() => setSources(list => list.map(s => {
      const u = s.lastUpdate;
      if (u?.check !== 'checking') return s;
      const done = Math.min(s.rosters.length, u.done + 1);
      return { ...s, lastUpdate: { ...u, done, check: done >= s.rosters.length ? 'done' : 'checking' } };
    })), 700);
    return () => clearInterval(timer);
  }, [checking, setSources]);
  const previous = useRef<Record<string, CheckState | undefined>>({});
  useEffect(() => {
    sources.forEach(s => {
      if (previous.current[s.id] !== 'checking' || s.lastUpdate?.check !== 'done') return;
      const changed = checkResults(s).filter(r => r.status !== 'unchanged').length;
      notify(`${s.name}: ${plural(s.rosters.length, 'roster')} checked, ${changed} changed`, { kind: 'notification', action: { label: 'View report', run: () => go(`report:${s.id}`) } });
    });
    previous.current = Object.fromEntries(sources.map(s => [s.id, s.lastUpdate?.check]));
  }, [sources, notify, go]);
}

/** Source detail: when the last update finished and where its roster check stands. */
export function LastUpdateCard({ source, jobs, notify, go }: { source: SourceInfo; jobs: WorkspaceJobs; notify: Notify; go: Go }) {
  const u = source.lastUpdate;
  const nx = useDesktopOpen();
  if (nx && u) return <LastUpdateSectionNx source={source} jobs={jobs} notify={notify} go={go} />;
  if (!u) return null;
  const total = source.rosters.length;
  const phase = phaseOf(source);
  const changed = checkResults(source).filter(r => r.status !== 'unchanged').length;
  const line = phase === 'none' ? 'No roster uses this data.'
    : phase === 'checking' ? `Checking rosters · ${u.done} of ${total}`
      : phase === 'done' ? `${plural(total, 'roster')} checked: ${total - changed} unchanged, ${changed} changed`
        : `${plural(phase === 'cancelled' ? total - u.done : total, 'roster')} not checked yet`;
  return <div className={`dts-last-update ${phase}`}>
    <div className="dts-last-head">
      <span className="dts-tile"><History size={17} /></span>
      <span><strong>Updated {u.when} from {u.from} to {u.to}</strong><small aria-live={phase === 'checking' ? 'polite' : undefined}>{line}</small>{phase === 'failed' && <small className="dts-error">The roster check stopped: a roster file could not be read.</small>}</span>
      {phase === 'done' && changed > 0 && <Chip tone="warn"><AlertTriangle size={11} />{changed} changed</Chip>}
      {phase === 'done' && changed === 0 && <Chip tone="ok"><Check size={11} />No rosters changed</Chip>}
    </div>
    {phase === 'checking' && <i className="dtp-progress" role="progressbar" aria-label="Roster check" aria-valuemin={0} aria-valuemax={total} aria-valuenow={u.done}><em style={{ width: `${total ? u.done / total * 100 : 0}%` }} /></i>}
    <div className="dts-last-actions">
      {(phase === 'not-checked' || phase === 'failed' || phase === 'cancelled') && <button className="dtp-btn primary small" onClick={() => startCheck(jobs, source.id)}><ListChecks size={14} />Check rosters</button>}
      {phase === 'checking' && <button className="dtp-btn small" onClick={() => cancelCheck(jobs, source, notify)}>Cancel</button>}
      <button className="dtp-btn small" onClick={() => go(`report:${source.id}`)}>View report<ChevronRight size={13} /></button>
    </div>
  </div>;
}

/** Preview control for the last update states of a source (source detail and report). */
export function LastUpdateStates({ source, jobs }: { source: SourceInfo; jobs: WorkspaceJobs }) {
  if (source.fromFile) return null;
  const u = source.lastUpdate;
  const total = source.rosters.length;
  const base: LastUpdate = { from: u?.from ?? source.kept?.[0] ?? 'v1.3', to: u?.to ?? source.version, when: u?.when ?? 'Oct 18', check: 'done', done: total };
  const set = (next: LastUpdate | undefined) => jobs.setSources(list => list.map(s => s.id === source.id ? { ...s, lastUpdate: next } : s));
  const current = !u ? 'none' : u.check === 'done' ? (u.nothingChanged ? 'nothing' : 'done') : u.check;
  const states: Array<[string, string, LastUpdate | undefined]> = [
    ['none', 'No last update', undefined],
    ['not-checked', 'Not checked', { ...base, check: 'not-checked', done: 0 }],
    ['checking', 'Checking', { ...base, check: 'checking', done: Math.min(1, total) }],
    ['cancelled', 'Cancelled part-way', { ...base, check: 'cancelled', done: Math.min(2, total) }],
    ['failed', 'Check failed', { ...base, check: 'failed', done: 0 }],
    ['done', 'Checked, changes', { ...base, check: 'done', done: total }],
    ['nothing', 'Nothing changed', { ...base, check: 'done', done: total, nothingChanged: true }],
  ];
  return <PreviewStates items={states.map(([id, label, next]) => ({ label, active: current === id, run: () => set(next) }))} note={total ? undefined : 'No roster uses this source, so the card shows no roster check.'} />;
}

function DataChangesView({ changes }: { changes: DataChanges }) {
  const [all, setAll] = useState(false);
  const groups: Array<{ label: string; sign: string; tone: ChipTone; items: string[] }> = [
    { label: 'Added', sign: '+', tone: 'ok', items: changes.added },
    { label: 'Changed', sign: '~', tone: 'accent', items: changes.changed },
    { label: 'Removed', sign: '−', tone: 'err', items: changes.removed },
  ];
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const hidden = groups.reduce((n, g) => n + Math.max(0, g.items.length - 2), 0);
  if (!count) return <p className="dtp-muted">No data files changed.</p>;
  return <div className="dts-data-changes">
    <div className="dts-counts">{groups.map(g => <div key={g.label} className={`dts-count ${g.tone}`}><b>{g.sign}{g.items.length}</b><span>{g.label}</span></div>)}</div>
    {groups.filter(g => g.items.length).map(g => <div key={g.label} className="dts-change-group"><h4>{g.label}</h4><ul>{(all ? g.items : g.items.slice(0, 2)).map(item => <li key={item}>{item}</li>)}</ul></div>)}
    {hidden > 0 && <button className="dts-text-btn" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? 'Show fewer' : `Show all ${count}`}</button>}
  </div>;
}

/** Update report in the detail pane: roster check results and the data changes of the last update. */
export function UpdateReportView({ sourceId, jobs, notify, go, onOpenRoster }: { sourceId: string; jobs: WorkspaceJobs; notify: Notify; go: Go; onOpenRoster?: (name: string) => void }) {
  const source = jobs.sources.find(s => s.id === sourceId);
  const nx = useDesktopOpen();
  if (nx && source?.lastUpdate) return <UpdateReportNx source={source} jobs={jobs} notify={notify} go={go} onOpenRoster={onOpenRoster} />;
  if (!source?.lastUpdate) return <section className="dtp-card dtp-detail dts-flow" aria-label="Update report">
    <BackButton label={source?.name ?? 'Add game data'} onClick={() => go(source?.id ?? 'add')} />
    <div className="dtp-empty"><FileText size={22} /><strong>This update report is no longer available</strong><p>Reports are kept for the last update of each source.</p></div>
    {source && <LastUpdateStates source={source} jobs={jobs} />}
  </section>;
  const u = source.lastUpdate;
  const total = source.rosters.length;
  const phase = phaseOf(source);
  const results = checkResults(source);
  const changed = results.filter(r => r.status !== 'unchanged');
  const unchanged = results.filter(r => r.status === 'unchanged');
  const removed = results.filter(r => r.status === 'faction-removed').length;
  const open = (name: string) => onOpenRoster ? onOpenRoster(name) : notify(`Opens “${name}” in a tab`);
  return <section className="dtp-card dtp-detail dts-flow dts-report" aria-label={`Update report for ${source.name}`}>
    <BackButton label={source.name} onClick={() => go(source.id)} />
    <span className="dtp-eyebrow">Update report</span>
    <div className="dtp-entry-title"><h2>{source.name} <span className="dts-versions">{u.from} → {u.to}</span></h2></div>
    <p className="dtp-muted">Updated {u.when} · {source.repo}</p>
    {phase === 'none' && <div className="dtp-notice accent"><Layers3 size={16} /><span><strong>No roster uses this data</strong><small>There is nothing to check. The data changes are below.</small></span></div>}
    {phase === 'checking' && <div className="dts-check-progress" aria-live="polite"><span><LoaderCircle size={15} className="dt-spin" />Checking rosters · {u.done} of {total}</span><i className="dtp-progress"><em style={{ width: `${total ? u.done / total * 100 : 0}%` }} /></i><button className="dtp-btn small" onClick={() => cancelCheck(jobs, source, notify)}>Cancel</button></div>}
    {(phase === 'not-checked' || phase === 'cancelled' || phase === 'failed') && <div className="dtp-notice accent"><ListChecks size={16} /><span><strong>The rosters have not been checked against the new data yet</strong><small>{phase === 'cancelled' ? `Stopped after ${u.done} of ${total}. ` : ''}The check finds removed entries, changed totals and new errors in {plural(total, 'roster')}.</small></span><button className="dtp-btn primary small" onClick={() => startCheck(jobs, source.id)}>Check rosters</button></div>}
    {phase === 'failed' && <div className="dtp-notice err" role="alert"><OctagonAlert size={16} /><span><strong>The roster check stopped</strong><small>A roster file could not be read. Check again; the rosters stay as they are.</small></span></div>}
    {results.length > 0 && <div className="dts-chips report">
      <Chip>{plural(results.length, 'roster')}</Chip>
      <Chip tone="ok">{unchanged.length} unchanged</Chip>
      <Chip tone="warn">{changed.length - removed} changed</Chip>
      {removed > 0 && <Chip tone="err">{removed} faction removed</Chip>}
    </div>}
    {phase === 'done' && !changed.length && <div className="dtp-notice ok"><Check size={16} /><span><strong>No rosters changed</strong><small>Every roster has the same entries, totals and errors with the new data.</small></span></div>}
    <div className="dts-report-grid">
      {results.length > 0 && <div>
        {changed.length > 0 && <><h3>Changed rosters</h3><div className="dts-changed">{changed.map(r => <article key={r.name} className={`dts-changed-card ${r.status === 'faction-removed' ? 'err' : 'warn'}`}>
          <header>{r.status === 'faction-removed' ? <OctagonAlert size={15} /> : <AlertTriangle size={15} />}<strong>{r.name}</strong><Chip tone={r.status === 'faction-removed' ? 'err' : 'warn'}>{r.status === 'faction-removed' ? 'Faction removed' : 'Changed by update'}</Chip><button className="dtp-btn small" aria-label={`Open ${r.name}`} onClick={() => open(r.name)}>Open</button></header>
          {r.lines.length > 0 && <ul>{r.lines.map(line => <li key={line}>{line}</li>)}</ul>}
        </article>)}</div></>}
        {unchanged.length > 0 && <><h3>Unchanged rosters</h3><div className="dtp-links">{unchanged.map(r => <button key={r.name} aria-label={`Open ${r.name}`} onClick={() => open(r.name)}><Layers3 size={14} />{r.name}<ChevronRight size={14} /></button>)}</div></>}
      </div>}
      <div><h3>Data changes</h3><DataChangesView changes={dataChanges[source.id] ?? { added: [], changed: [], removed: [] }} /></div>
    </div>
    <LastUpdateStates source={source} jobs={jobs} />
  </section>;
}

/* ------------- Next, desktop redraw: the last update and the update report (user 2026-12-03) ------------- */
// The phone run's direction: a status that asks for an action is one raised section with its action row; a section's only,
// non-committing action (View report, Open roster) is tonal; the counts are one line of text; data changes are plain lists.

/** The last update as a raised section: what was updated, where the roster check stands, its actions at the right end. */
function LastUpdateSectionNx({ source, jobs, notify, go }: { source: SourceInfo; jobs: WorkspaceJobs; notify: Notify; go: Go }) {
  const u = source.lastUpdate!;
  const total = source.rosters.length;
  const phase = phaseOf(source);
  const changed = checkResults(source).filter(r => r.status !== 'unchanged').length;
  const line = phase === 'none' ? 'No roster uses this data.'
    : phase === 'checking' ? `Checking rosters · ${u.done} of ${total}`
      : phase === 'done' ? `${plural(total, 'roster')} checked: ${total - changed} unchanged, ${changed} changed`
        : `${plural(phase === 'cancelled' ? total - u.done : total, 'roster')} not checked yet`;
  const check = phase === 'not-checked' || phase === 'failed' || phase === 'cancelled';
  const report = <button className={`dtp-btn ${check || phase === 'checking' ? 'nxd-quiet' : 'nxd-tonal'}`} onClick={() => go(`report:${source.id}`)}>View report</button>;
  return <NxdSection icon={<History size={18} />} tone={phase === 'failed' ? 'err' : phase === 'done' && changed > 0 ? 'warn' : 'accent'} title={`Updated ${u.when} from ${u.from} to ${u.to}`} sub={line} live={phase === 'checking'}
    actions={<>{phase === 'checking' && <button className="dtp-btn nxd-quiet" onClick={() => cancelCheck(jobs, source, notify)}>Cancel</button>}{report}{check && <button className="dtp-btn primary" onClick={() => startCheck(jobs, source.id)}>Check rosters</button>}</>}>
    {phase === 'checking' ? <i className="dtp-progress" role="progressbar" aria-label="Roster check" aria-valuemin={0} aria-valuemax={total} aria-valuenow={u.done}><em style={{ width: `${total ? u.done / total * 100 : 0}%` }} /></i> : null}
    {phase === 'failed' ? <p className="nxd-sec-text err">The roster check stopped: a roster file could not be read.</p> : null}
  </NxdSection>;
}

/** Update report, Next: one summary line, each changed roster as a raised section ending in Open roster, the rest open rows. */
function UpdateReportNx({ source, jobs, notify, go, onOpenRoster }: { source: SourceInfo; jobs: WorkspaceJobs; notify: Notify; go: Go; onOpenRoster?: (name: string) => void }) {
  const u = source.lastUpdate!;
  const total = source.rosters.length;
  const phase = phaseOf(source);
  const results = checkResults(source);
  const changed = results.filter(r => r.status !== 'unchanged');
  const unchanged = results.filter(r => r.status === 'unchanged');
  const removed = results.filter(r => r.status === 'faction-removed').length;
  const open = (name: string) => onOpenRoster ? onOpenRoster(name) : notify(`Opens “${name}” in a tab`);
  const changes = dataChanges[source.id] ?? { added: [], changed: [], removed: [] };
  return <section className="dtp-card dtp-detail dts-flow dts-report nxd-report" aria-label={`Update report for ${source.name}`}>
    <BackButton label={source.name} onClick={() => go(source.id)} />
    <span className="dtp-eyebrow">Update report</span>
    <h2>{source.name} <span className="dts-versions">{u.from} → {u.to}</span></h2>
    <p className="dtp-muted">Updated {u.when} · {source.repo}</p>
    {results.length > 0 && <p className="nxd-summary">{plural(results.length, 'roster')}: {changed.length - removed > 0 ? <b className="warn">{changed.length - removed} changed</b> : '0 changed'}{removed > 0 && <>, <b className="err">{removed} faction removed</b></>}, {unchanged.length} unchanged</p>}
    {phase === 'none' && <p className="nxd-state"><Layers3 size={16} aria-hidden="true" /><span><strong>No roster uses this data</strong> · There is nothing to check. The data changes are below.</span></p>}
    {phase === 'checking' && <NxdSection icon={<LoaderCircle size={18} className="dt-spin" />} title={`Checking rosters · ${u.done} of ${total}`} sub="Each roster is evaluated on the new data." live actions={<button className="dtp-btn nxd-quiet" onClick={() => cancelCheck(jobs, source, notify)}>Cancel</button>}><i className="dtp-progress"><em style={{ width: `${total ? u.done / total * 100 : 0}%` }} /></i></NxdSection>}
    {(phase === 'not-checked' || phase === 'cancelled') && <NxdSection icon={<ListChecks size={18} />} title="The rosters have not been checked against the new data yet" sub={`${phase === 'cancelled' ? `Stopped after ${u.done} of ${total}. ` : ''}The check finds removed entries, changed totals and new errors in ${plural(total, 'roster')}.`} actions={<button className="dtp-btn primary" onClick={() => startCheck(jobs, source.id)}>Check rosters</button>} />}
    {phase === 'failed' && <NxdSection icon={<OctagonAlert size={18} />} tone="err" title="The roster check stopped" sub="A roster file could not be read. Check again; the rosters stay as they are." actions={<button className="dtp-btn primary" onClick={() => startCheck(jobs, source.id)}>Check again</button>} />}
    {phase === 'done' && !changed.length && <p className="nxd-state ok"><Check size={16} aria-hidden="true" /><span><strong>No rosters changed</strong> · Every roster has the same entries, totals and errors with the new data.</span></p>}
    <div className="dts-report-grid nxd-report-grid">
      {results.length > 0 && <div>
        {changed.length > 0 && <div className="nxd-group"><h3>Changed rosters</h3>{changed.map(r => <NxdSection key={r.name} icon={r.status === 'faction-removed' ? <OctagonAlert size={18} /> : <AlertTriangle size={18} />} tone={r.status === 'faction-removed' ? 'err' : 'warn'} title={r.name} sub={r.status === 'faction-removed' ? 'Faction removed · opens read-only' : 'Changed by the update'}
          actions={<button className="dtp-btn nxd-tonal" aria-label={`Open ${r.name}`} onClick={() => open(r.name)}>Open roster</button>}>
          {r.lines.length > 0 ? <ul className="nxd-sec-list">{r.lines.map(line => <li key={line}>{line}</li>)}</ul> : null}
        </NxdSection>)}</div>}
        {unchanged.length > 0 && <div className="nxd-group"><h3>Unchanged rosters</h3><div className="dtp-links">{unchanged.map(r => <button key={r.name} aria-label={`Open ${r.name}`} onClick={() => open(r.name)}><Layers3 size={14} />{r.name}<ChevronRight size={14} /></button>)}</div></div>}
      </div>}
      <div className="nxd-group"><h3>Data changes</h3><DataChangesNx changes={changes} /></div>
    </div>
    <LastUpdateStates source={source} jobs={jobs} />
  </section>;
}

/** Data changes, Next: the counts as one line, then each group as a plain list (no count boxes, no list boxes). */
function DataChangesNx({ changes }: { changes: DataChanges }) {
  const [all, setAll] = useState(false);
  const groups = [{ label: 'Added', sign: '+', items: changes.added }, { label: 'Changed', sign: '~', items: changes.changed }, { label: 'Removed', sign: '−', items: changes.removed }];
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const hidden = groups.reduce((n, g) => n + Math.max(0, g.items.length - 3), 0);
  if (!count) return <p className="dtp-muted">No data files changed.</p>;
  return <div className="nxd-changes">
    <p className="nxd-summary">{groups.map((g, i) => <span key={g.label}>{i ? ' · ' : ''}<b>{g.sign}{g.items.length}</b> {g.label.toLowerCase()}</span>)}</p>
    {groups.filter(g => g.items.length).map(g => <div key={g.label} className="nxd-change-group"><h4>{g.label}</h4><ul>{(all ? g.items : g.items.slice(0, 3)).map(item => <li key={item}>{item}</li>)}</ul></div>)}
    {hidden > 0 && <button className="nxd-link" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? 'Show fewer' : `Show all ${count}`}</button>}
  </div>;
}

/* ---------------------- Add game data: collections ---------------------- */

/** The note of a build with no default collection (DEC-059, R0-09, approved 2026-11-02) while the user has no collections. */
export const NO_COLLECTIONS = 'No collections yet. Add a collection link or a GitHub organisation to list its sources here.';
/** First run in a build with no default collection (DEC-059): replaces the hidden-collection note. */
export const FIRST_RUN_NO_PRESET = 'Add game data from a GitHub repository or a collection link.';

/** Your collections in a build with no default collection while the user has none of their own (DEC-059). */
export function NoPresetCollections() {
  return <><h3>Your collections</h3><p className="dts-none">{NO_COLLECTIONS}</p></>;
}

/** The collections part of Add game data: the default collection's supported sources and saved collections. With no default
 *  collection in the build (DEC-059): no default section and no Show the default collection row; Your collections is always
 *  there and starts with a note while it is empty. */
export function AddDataCollections({ jobs, go, onOpenJobs }: { jobs: WorkspaceJobs; go: Go; onOpenJobs: () => void }) {
  const store = useFlowStore();
  const def = sourceCollections.default;
  const saved = store.saved.map(s => pageOf(s.id, store)).filter((p): p is CollectionPage => !!p);
  if (store.noPreset) return saved.length ? <><h3>Your collections</h3>{saved.map(p => <EntryRow key={p.id} page={p} onOpen={() => go(`collection:${p.id}`)} />)}</> : <NoPresetCollections />;
  return <>
    {!store.hidden && <>
      <div className="dts-section-head"><h3>Default collection</h3><button className="dts-text-btn" onClick={() => go('collection:default')}>Show all {def.listings.filter(l => !l.archived).length}<ChevronRight size={13} /></button></div>
      <div className="dtp-rows">{def.listings.filter(l => l.supported).map(l => <ListingRow key={l.id} listing={l} jobs={jobs} go={go} onOpenJobs={onOpenJobs} compact />)}</div>
    </>}
    {saved.length > 0 && <><h3>Your collections</h3>{saved.map(p => <EntryRow key={p.id} page={p} onOpen={() => go(`collection:${p.id}`)} />)}</>}
    {store.hidden && <button className="dtp-link-row" onClick={() => setFlowStore({ hidden: false })}><Layers3 size={16} /><span><strong>Show the default collection</strong><small>You hid it. It lists sources tested with this app.</small></span><ChevronRight size={15} /></button>}
  </>;
}

/** Gallery-only states of Add game data: the build's default collection (DEC-059) and a link to a kept version (DEC-060). */
export function AddDataPreviewStates({ jobs, onOpenJobs }: { jobs: WorkspaceJobs; onOpenJobs: () => void }) {
  const store = useFlowStore();
  const reinstall = (fails: boolean) => { jobs.startReinstall(fails); onOpenJobs(); };
  return <PreviewStates note="Default collection: a build-time setting, empty by default (DEC-059). Kept version: the repository link resolves to a version already kept on this device with every faction installed (DEC-060)."
    items={[
      { label: 'Default collection', active: !store.noPreset && !store.hidden, run: () => setFlowStore({ noPreset: false, hidden: false }) },
      { label: 'Default hidden', active: !store.noPreset && store.hidden, run: () => setFlowStore({ noPreset: false, hidden: true }) },
      { label: 'No default collection (build)', active: store.noPreset, run: () => setFlowStore({ noPreset: true }) },
      { label: 'Link to a kept version', run: () => reinstall(false) },
      { label: 'Kept version · reinstall fails', run: () => reinstall(true) },
    ]} />;
}

/** The first-run cards' gallery control: the build with or without a default collection (DEC-059). */
export function FirstRunPreviewStates() {
  const store = useFlowStore();
  return <PreviewStates items={[
    { label: 'Default collection', active: !store.noPreset, run: () => setFlowStore({ noPreset: false }) },
    { label: 'No default collection (build)', active: store.noPreset, run: () => setFlowStore({ noPreset: true }) },
  ]} />;
}

type PageState = 'live' | 'loading' | 'cached' | 'failed' | 'empty';

/** A collection or library page: search, source rows with their actions, archived toggle, nested entries and the ⋯ menu. */
export function CollectionView({ pageId, jobs, notify, go, onOpenJobs }: { pageId: string; jobs: WorkspaceJobs; notify: Notify; go: Go; onOpenJobs: () => void }) {
  const store = useFlowStore();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<PageState>('live');
  const [refreshing, setRefreshing] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const page = pageOf(pageId, store);
  if (!page) return <section className="dtp-card dtp-detail dts-flow" aria-label="Collection"><BackButton label="Add game data" onClick={() => go('add')} /><div className="dtp-empty"><Inbox size={22} /><strong>This collection is no longer in your list</strong><p>Add it again from Add game data.</p></div></section>;
  const saved = store.saved.some(s => s.id === page.id);
  const parent = page.parent ? sourceCollections[page.parent] : undefined;
  const library = page.kind === 'library';
  const listings = state === 'empty' || state === 'loading' ? [] : page.listings;
  const archived = listings.filter(l => l.archived).length;
  const q = query.trim().toLowerCase();
  const rows = listings.filter(l => (store.showArchived || !l.archived) && (!q || `${l.name} ${l.repo} ${l.description}`.toLowerCase().includes(q)));
  const refresh = () => { setRefreshing(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => { setRefreshing(false); setState('live'); notify(`${page.name} refreshed`); }, 900); };
  const menu: MenuItem[] = [
    { label: 'Refresh', icon: <RefreshCcw size={14} />, run: refresh },
    { label: 'Copy link', icon: <Copy size={14} />, run: () => { navigator.clipboard?.writeText(page.link).catch(() => undefined); notify('Link copied'); } },
    ...(page.id === 'default' ? [{ label: 'Hide collection', icon: <EyeOff size={14} />, run: () => { setFlowStore({ hidden: true }); go('add'); notify('The default collection is hidden. Show it again from Add game data.', { action: { label: 'Undo', run: () => setFlowStore({ hidden: false }) } }); } }] : []),
    ...(saved ? [{ label: 'Remove collection', icon: <Trash2 size={14} />, danger: true, run: () => { const before = flowStore.saved; setFlowStore({ saved: before.filter(s => s.id !== page.id) }); go('add'); notify(`Removed ${page.name}. Installed game data stays.`, { action: { label: 'Undo', run: () => setFlowStore({ saved: before }) } }); } }] : []),
  ];
  return <section className="dtp-card dtp-detail dts-flow" aria-label={page.name}>
    <BackButton label={parent?.name ?? 'Add game data'} onClick={() => go(parent ? `collection:${parent.id}` : 'add')} />
    <div className="dts-title">
      <span className="dts-tile">{library ? <LibraryBig size={18} /> : <Layers3 size={18} />}</span>
      <div><span className="dtp-eyebrow">{library ? page.by : `Collection · by ${page.by}`}</span><h2>{page.name}</h2></div>
      <MoreMenu label={`More actions for ${page.name}`} items={menu} />
    </div>
    <p className="dtp-body-text">{page.description}</p>
    <p className="dts-meta"><Link2 size={12} /><span className="dtp-mono">{page.link}</span><span aria-hidden="true">·</span>{refreshing ? <span role="status"><LoaderCircle size={12} className="dt-spin" />Refreshing…</span> : <span>{state === 'cached' || state === 'failed' ? `Kept copy from ${page.updated}` : `Updated ${page.updated}`}</span>}</p>
    {state === 'cached' && <div className="dtp-notice warn"><CloudOff size={16} /><span><strong>Showing the copy from {page.updated}</strong><small>No connection. Installing needs one.</small></span></div>}
    {state === 'failed' && <div className="dtp-notice err" role="alert"><AlertTriangle size={16} /><span><strong>The {library ? 'repositories' : 'collection'} could not be refreshed</strong><small>GitHub did not answer. The copy from {page.updated} is shown.</small></span><button className="dtp-btn small" onClick={refresh} disabled={refreshing}>{refreshing ? 'Retrying…' : 'Retry'}</button></div>}
    {state === 'loading' && <Skeleton />}
    {state === 'empty' && <div className="dtp-empty"><Inbox size={22} /><strong>{library ? 'No repositories here yet' : 'This collection lists no sources yet'}</strong><p>Refresh later, or add game data another way.</p></div>}
    {listings.length > 0 && <>
      {listings.length > 5 && <div className="dts-list-tools"><label className="dtp-search"><Search size={15} /><input placeholder={`Search ${plural(listings.length, library ? 'repository' : 'source', library ? 'repositories' : 'sources')}`} aria-label={`Search ${page.name}`} value={query} onChange={e => setQuery(e.target.value)} />{query && <button aria-label="Clear search" title="Clear search" onClick={() => setQuery('')}><X size={13} /></button>}</label><span className="dtp-muted">{plural(rows.length, library ? 'repository' : 'source', library ? 'repositories' : 'sources')}</span></div>}
      {rows.length > 0 ? <div className="dtp-rows">{rows.map(l => <ListingRow key={l.id} listing={l} jobs={jobs} go={go} onOpenJobs={onOpenJobs} />)}</div>
        : q ? <div className="dtp-empty"><Search size={22} /><strong>No repository matches “{query.trim()}”</strong><p>Enter its address on Add game data if you know it.</p><button className="dtp-btn" onClick={() => setQuery('')}>Clear search</button></div> : null}
      {archived > 0 && <ArchivedToggle count={archived} />}
    </>}
    {page.entries.length > 0 && state !== 'empty' && state !== 'loading' && <><h3>Listed here</h3>{page.entries.map(id => <EntryRow key={id} page={sourceCollections[id]} onOpen={() => go(`collection:${id}`)} />)}</>}
    <p className="dts-note">Collections only list repositories. Nothing is downloaded until you install.</p>
    <PreviewStates items={([['live', 'Loaded'], ['loading', 'Loading'], ['cached', 'Offline · kept copy'], ['failed', 'Refresh failed'], ['empty', 'Empty']] as Array<[PageState, string]>).map(([id, label]) => ({ label, active: state === id, run: () => setState(id) }))} />
  </section>;
}

/* ------------------------------ GitHub search ------------------------------ */

type SearchResult = { query: string; listings: Listing[]; error?: boolean };

/** GitHub-wide repository search: runs on submit; archived results sit behind a toggle. */
export function GitHubSearchView({ jobs, go, onOpenJobs }: { jobs: WorkspaceJobs; go: Go; onOpenJobs: () => void }) {
  const store = useFlowStore();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | undefined>();
  const [searching, setSearching] = useState(false);
  const timer = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus({ preventScroll: true }); return () => clearTimeout(timer.current); }, []);
  const search = (q = query.trim(), fail = false) => {
    if (!q) return;
    clearTimeout(timer.current);
    setSearching(true);
    timer.current = window.setTimeout(() => {
      const words = q.toLowerCase().split(/\s+/);
      setResult(fail ? { query: q, listings: [], error: true } : { query: q, listings: githubRepositories.filter(r => words.every(w => `${r.name} ${r.repo} ${r.description}`.toLowerCase().includes(w))) });
      setSearching(false);
    }, 700);
  };
  const run = (q: string, fail = false) => { setQuery(q); search(q, fail); };
  const archived = result?.listings.filter(l => l.archived).length ?? 0;
  const rows = result?.listings.filter(l => store.showArchived || !l.archived) ?? [];
  return <section className="dtp-card dtp-detail dts-flow" aria-label="Search GitHub">
    <BackButton label="Add game data" onClick={() => go('add')} />
    <div className="dts-title"><span className="dts-tile"><Github size={18} /></span><div><span className="dtp-eyebrow">Add game data</span><h2>Search GitHub</h2></div></div>
    <form className="dtp-inline-form dts-search-form" role="search" onSubmit={e => { e.preventDefault(); search(); }}>
      <label className="dtp-search"><Search size={15} /><input ref={input} placeholder="Repository name or topic" aria-label="Search GitHub repositories" value={query} onChange={e => setQuery(e.target.value)} />{query && <button type="button" aria-label="Clear search" title="Clear search" onClick={() => { setQuery(''); input.current?.focus(); }}><X size={13} /></button>}</label>
      <button className="dtp-btn primary" type="submit" disabled={!query.trim() || searching}>{searching ? <><LoaderCircle size={14} className="dt-spin" />Searching…</> : 'Search'}</button>
    </form>
    <p className="dts-help">Press Enter to search. Results are repositories that may hold game data; check them before you install.</p>
    {result?.error && <div className="dtp-notice err" role="alert"><AlertTriangle size={16} /><span><strong>The search did not finish</strong><small>GitHub did not answer the search.</small></span><button className="dtp-btn small" disabled={searching} onClick={() => search(result.query)}>{searching ? 'Retrying…' : 'Retry'}</button></div>}
    {searching && !result ? <Skeleton />
      : !result ? <div className="dtp-empty"><Github size={22} /><strong>Search all of GitHub</strong><p>Type a name and press Enter. Try “field” or “example”.</p></div>
        : !result.error && !result.listings.length ? <div className="dtp-empty"><Search size={22} /><strong>No repository matches “{result.query}”</strong><p>Try another name, or enter the repository on Add game data.</p><button className="dtp-btn" onClick={() => go('add')}>Enter a repository link</button></div>
          : rows.length > 0 ? <><p className="dts-count-line" aria-live="polite">{plural(rows.length, 'repository', 'repositories')} for “{result.query}”{searching ? ' · searching…' : ''}</p><div className="dtp-rows">{rows.map(l => <ListingRow key={l.id} listing={l} jobs={jobs} go={go} onOpenJobs={onOpenJobs} />)}</div></> : null}
    {archived > 0 && <ArchivedToggle count={archived} />}
    <PreviewStates items={[
      { label: 'Prompt', active: !result && !searching, run: () => { clearTimeout(timer.current); setSearching(false); setResult(undefined); setQuery(''); } },
      { label: 'Results', active: !!result && !result.error && result.listings.length > 0, run: () => run('field') },
      { label: 'No results', active: !!result && !result.error && !result.listings.length, run: () => run('lighthouse') },
      { label: 'Error', active: !!result?.error, run: () => run(query.trim() || 'field', true) },
    ]} />
  </section>;
}

/* ------------------------- Add a collection dialog ------------------------- */

/**
 * What Find shows. R2-06 (F4e, approved 2026-11-09): a repository link is looked up for its collection file: `found` with
 * `from` (one collection, saved as the raw file link on that branch), `several` (choose one, then preview), `repository`
 * (game data, no collection: Install it) or `nothing` (no collection or game data). `finding.repo` = the repository lookup.
 */
export type AddPhase = { kind: 'idle' } | { kind: 'finding'; repo?: boolean } | { kind: 'found'; saved: Saved; page: CollectionPage; from?: FoundIn; sources?: number } | { kind: 'error'; text: string }
  | { kind: 'repository'; repo: string } | { kind: 'several'; repo: string; branch: string; options: RepoCollection[] } | { kind: 'nothing'; repo: string };

const knownLink = (link: string) => link === sourceCollections.default.link || flowStore.saved.some(s => s.link === link);

/** One collection file of a repository: the preview, or Already added when its file link is saved (the same collection key). */
export function repoCollection(repo: string, c: RepoCollection, branch = 'main', description?: string): AddPhase {
  const link = `https://raw.githubusercontent.com/${repo}/${branch}/${c.file}`;
  if (knownLink(link)) return { kind: 'error', text: 'This collection is already in your list.' };
  const base = sourceCollections['community-picks'];
  return { kind: 'found', saved: { id: `saved-${c.file.replace(/\.json$/i, '').toLowerCase()}`, name: c.name, kind: 'collection', link }, page: { ...base, by: FOUND_COLLECTION.by, description: description ?? base.description }, from: { repo, file: c.file, branch }, sources: c.sources };
}

/** The gallery's repository lookup (placeholders, DEC-001): what the repository root holds. */
function readRepository(repo: string, branch?: string): AddPhase {
  const r = repo.toLowerCase();
  if (r === FOUND_COLLECTION.from.repo) return repoCollection(repo, { name: FOUND_COLLECTION.name, file: FOUND_COLLECTION.from.file, sources: FOUND_COLLECTION.sources }, branch ?? FOUND_COLLECTION.from.branch, FOUND_COLLECTION.description);
  if (`github.com/${r}` === LINK_SAMPLES.several) return { kind: 'several', repo, branch: branch ?? 'main', options: SEVERAL_COLLECTIONS };
  if (`github.com/${r}` === LINK_SAMPLES.nothing) return { kind: 'nothing', repo };
  return { kind: 'repository', repo };
}

/** What a pasted link is: a collection file, a GitHub organisation or user, a repository (looked up), or nothing usable. */
export function readLink(raw: string): AddPhase {
  const path = raw.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
  if (/\.json$/i.test(path)) {
    const link = `https://${path}`;
    if (knownLink(link)) return { kind: 'error', text: 'This collection is already in your list.' };
    const file = path.split('/').pop()!.replace(/\.json$/i, '');
    return { kind: 'found', saved: { id: `saved-${file.toLowerCase()}`, name: titleCase(file), kind: 'collection', link }, page: sourceCollections['community-picks'] };
  }
  const github = path.match(/^github\.com\/([\w.-]+)(?:\/([\w.-]+))?(?:\/tree\/([\w.\/-]+))?/i);
  if (github?.[2]) return readRepository(`${github[1]}/${github[2]}`, github[3]);
  if (github) {
    const link = `https://github.com/${github[1]}`;
    if (knownLink(link)) return { kind: 'error', text: 'This library is already in your list.' };
    return { kind: 'found', saved: { id: `saved-${github[1].toLowerCase()}`, name: github[1] === 'example' ? 'Example Data Org' : github[1], kind: 'library', link }, page: sourceCollections['example-org'] };
  }
  if (/^[\w-]+\/[\w.-]+$/.test(path)) return readRepository(path);
  return { kind: 'error', text: 'That link does not lead to a collection file or a GitHub organisation.' };
}

const isRepoLink = (raw: string) => { const path = raw.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, ''); return !/\.json$/i.test(path) && (/^github\.com\/[\w.-]+\/[\w.-]+/i.test(path) || /^[\w-]+\/[\w.-]+\/?$/.test(path)); };

/** R2-06: the dialog's / sheet's view (the link field, or Search for data / the guide in its place, each with Back). */
export type LinksView = 'add' | 'search' | 'guide';
/** R2-06 gallery screens: `<prefix>links-<start>` opens the add flow at that state. */
export function linksStart(start?: string): { value: string; phase: AddPhase; view: LinksView; system: string } {
  const at = (value: string) => ({ value, phase: readLink(value), view: 'add' as LinksView, system: '' });
  if (start === 'repo-found') return at(LINK_SAMPLES.found);
  if (start === 'repo-several') return at(LINK_SAMPLES.several);
  if (start === 'data-repo') return at(LINK_SAMPLES.dataRepo);
  if (start === 'nothing-found') return at(LINK_SAMPLES.nothing);
  if (start === 'search-data') return { value: '', phase: { kind: 'idle' }, view: 'search', system: EXAMPLE_SEARCH_SYSTEM };
  if (start === 'guide') return { value: '', phase: { kind: 'idle' }, view: 'guide', system: '' };
  return { value: '', phase: { kind: 'idle' }, view: 'add', system: '' };
}

/** Find: parse errors show at once; a lookup (a repository, a collection or an organisation) shows finding first. */
export function useLinkFind(start?: string) {
  const initial = linksStart(start);
  const [value, setValue] = useState(initial.value);
  const [phase, setPhase] = useState<AddPhase>(initial.phase);
  const [view, setView] = useState<LinksView>(initial.view);
  const [system, setSystem] = useState(initial.system);
  const [chosen, setChosen] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const find = (link = value, offline = false) => {
    clearTimeout(timer.current);
    if (!link.trim()) return;
    const next = readLink(link);
    if (next.kind === 'error' && !offline) return setPhase(next);
    setPhase({ kind: 'finding', repo: isRepoLink(link) });
    setChosen(0);
    timer.current = window.setTimeout(() => setPhase(offline ? { kind: 'error', text: 'GitHub did not answer. Check the connection and try again.' } : next), 650);
  };
  const edit = (next: string) => { setValue(next); clearTimeout(timer.current); setPhase({ kind: 'idle' }); };
  const preview = (link: string, offline = false) => { setValue(link); find(link, offline); };
  const previewChosen = () => { if (phase.kind === 'several') setPhase(repoCollection(phase.repo, phase.options[chosen], phase.branch)); };
  return { value, edit, phase, find, preview, view, setView, system, setSystem, chosen, setChosen, previewChosen };
}

/** Focus moves into the dialog, Tab stays inside, Escape closes, focus returns to the opener. */
function useDialogFocus(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLInputElement>('input')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const nodes = Array.from(ref.current.querySelectorAll<HTMLElement>('button, input, summary')).filter(el => !el.hasAttribute('disabled') && el.getClientRects().length > 0 && !el.closest('details:not([open]) > :not(summary)'));
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [ref]);
}

/**
 * The Add collection dialog. R2-06 (F4e, approved 2026-11-09): a repository link is looked up for its collection file
 * (one: the preview with Found in …; several: a radio list, arrow keys, then Preview; game data: Install it; nothing:
 * Search for data / Guide). Two text links under the field switch the dialog's body to Search for data or the
 * Step-by-step guide; each view has ‹ Back, and focus goes back to the field. `start` opens a gallery state.
 */
export function AddCollectionDialog({ jobs, notify, go, onOpenJobs, onClose, start }: { jobs: WorkspaceJobs; notify: Notify; go: Go; onOpenJobs: () => void; onClose: () => void; start?: string }) {
  const { value, edit, phase, find, preview, view, setView, system, setSystem, chosen, setChosen, previewChosen } = useLinkFind(start);
  const dialog = useRef<HTMLElement>(null);
  const viewed = useRef(false);
  useDialogFocus(dialog, onClose);
  useEffect(() => {
    // The first render is focused by useDialogFocus; later view changes move focus to the view's field (Back: the link field).
    if (!viewed.current) { viewed.current = true; return; }
    dialog.current?.querySelector<HTMLElement>(view === 'guide' ? 'footer .primary' : 'input')?.focus();
  }, [view]);
  const add = () => {
    if (phase.kind !== 'found') return;
    setFlowStore({ saved: [...flowStore.saved, phase.saved] });
    onClose();
    go(`collection:${phase.saved.id}`);
    notify(`Added ${phase.saved.name}`);
  };
  const installIt = () => {
    if (phase.kind !== 'repository') return;
    const known = githubRepositories.find(r => r.repo === phase.repo);
    const id = known?.id ?? phase.repo.split('/')[1].toLowerCase();
    const name = known?.name ?? titleCase(phase.repo.split('/')[1]);
    onClose();
    if (jobs.sources.some(s => s.id === id)) { go(id); notify(`${name} is already installed`); return; }
    jobs.startInstall({ id, name, factions: known?.factions ?? ['Wardens', 'Wayfarers'], size: known?.size ?? '3.4 MB' });
    onOpenJobs();
  };
  const close = <button className="dtp-icon" aria-label="Close dialog" title="Close" onClick={onClose}><X size={16} /></button>;
  const back = <button className="dtp-btn" onClick={() => setView('add')}><ArrowLeft size={14} />Back</button>;
  const onRadioKey = (e: ReactKeyboardEvent<HTMLDivElement>, count: number) => {
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (chosen + step + count) % count;
    setChosen(next);
    e.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')[next]?.focus();
  };
  const error = phase.kind === 'error' ? phase.text : '';
  const needLink = phase.kind === 'idle' || phase.kind === 'error';
  const body = view === 'search' ? <>
    <header><div><h2 id="dts-add-title">{DATA_SEARCH.title}</h2><p>{DATA_SEARCH.sub}</p></div>{close}</header>
    <form onSubmit={e => { e.preventDefault(); notify('Opens Google in your browser'); }}>
      <label className="dts-field-label" htmlFor="dts-system">{DATA_SEARCH.system}</label>
      <span className="dtp-search"><input id="dts-system" value={system} autoComplete="off" onChange={e => setSystem(e.target.value)} aria-describedby="dts-system-query" /></span>
      <code id="dts-system-query" className="dtl-query" aria-label="Search query">{dataSearchQuery(system)}</code>
      <small className="dts-help">{DATA_SEARCH.desktopNote}</small>
      <footer className="dtl-footer">{back}<button className="dtp-btn primary" type="submit">{DATA_SEARCH.open}<ArrowUpRight size={14} aria-label="(opens in your browser)" /></button></footer>
    </form>
  </> : view === 'guide' ? <>
    <header><div><h2 id="dts-add-title">{GUIDE.title}</h2></div>{close}</header>
    {/* DEC-069 (approved 2026-11-17): two groups, each numbered from 1; file step 2 carries the Install from a file action. */}
    <GuideGroups prefix="dtl" titleClassName="dtl-kinds-title" groups={DESKTOP_GUIDE_GROUPS} action={<button className="dtp-btn" onClick={() => notify('Choose an archive, data files or a folder')}><FileArchive size={14} />{INSTALL_FILE.short}</button>} />
    <h3 className="dtl-kinds-title">{GUIDE_KINDS_TITLE}</h3>
    <GuideKinds prefix="dtl" />
    <p className="dtl-hint">{DESKTOP_GUIDE_NO_COLLECTION}</p>
    <footer>{back}<button className="dtp-btn primary" onClick={() => setView('add')}><ClipboardPaste size={14} />{PASTE_LINK}</button></footer>
  </> : <>
    <header><div><h2 id="dts-add-title">Add a collection or library</h2><p>Lists of repositories to install from</p></div>{close}</header>
    <form onSubmit={e => { e.preventDefault(); find(); }}>
      <label className="dts-field-label" htmlFor="dts-add-link">{LINK_LABEL}</label>
      <div className="dtp-inline-form">
        <span className={`dtp-search ${error ? 'invalid' : ''}`}><Link2 size={15} /><input id="dts-add-link" placeholder="https://… or github.com/name" value={value} aria-invalid={!!error} aria-describedby="dts-add-help" autoComplete="off" spellCheck={false} onChange={e => edit(e.target.value)} /></span>
        <button className="dtp-btn" type="submit" disabled={!value.trim() || phase.kind === 'finding'} aria-busy={phase.kind === 'finding' || undefined}>{phase.kind === 'finding' ? <><LoaderCircle size={14} className="dt-spin" />{phase.repo ? FINDING : 'Finding…'}</> : <><Search size={14} />Find</>}</button>
      </div>
      <small id="dts-add-help" className={error ? 'dts-error' : 'dts-help'} role={error ? 'alert' : undefined}>{error || LINK_HELPER}</small>
    </form>
    {/* DEC-069: Search for data is gone; the Step-by-step guide is the only text link. */}
    {needLink && <div className="dtp-source-links dtl-links"><button className="dtp-btn dts-link" onClick={() => setView('guide')}>{GUIDE.title}</button></div>}
    {phase.kind === 'found' && <div className="dts-found">
      <span className="dts-tile">{phase.saved.kind === 'library' ? <LibraryBig size={18} /> : <Layers3 size={18} />}</span>
      <span><strong>{phase.saved.name}</strong><small>{phase.saved.kind === 'library' ? `GitHub organisation · ${plural(phase.page.listings.length, 'repository', 'repositories')}` : `Collection · by ${phase.page.by} · ${plural(phase.sources ?? phase.page.listings.length, 'source')}`}</small><p>{phase.page.description}</p>
        {phase.from && <small className="dtl-from">{foundIn(phase.from)}</small>}</span>
    </div>}
    {phase.kind === 'several' && <>
      <div className="dtp-notice accent" role="status"><Info size={16} /><span><strong>{SEVERAL.title(phase.options.length)}</strong><small>{SEVERAL.body}</small></span></div>
      <div className="dtl-radios" role="radiogroup" aria-label="Collections in this repository" onKeyDown={e => onRadioKey(e, phase.options.length)}>{phase.options.map((c, i) =>
        <button key={c.file} role="radio" aria-checked={chosen === i} tabIndex={chosen === i ? 0 : -1} className={chosen === i ? 'on' : ''} onClick={() => setChosen(i)}>
          <span className="dtl-radio" aria-hidden="true" /><span><strong>{c.name}</strong><small>{c.file} · {plural(c.sources, 'source')}</small></span></button>)}</div>
      <div className="dtl-row"><button className="dtp-btn" onClick={previewChosen}>{SEVERAL.preview}</button></div>
    </>}
    {phase.kind === 'repository' && <>
      <div className="dtp-notice accent" role="status"><Info size={16} /><span><strong>{DATA_REPO.title}</strong><small>{DATA_REPO.body}</small></span></div>
      <div className="dtl-row"><button className="dtp-btn primary" onClick={installIt}><ArrowDownToLine size={13} />{DATA_REPO.install}</button><button className="dtp-btn" onClick={() => setView('guide')}>{GUIDE.title}</button></div>
    </>}
    {phase.kind === 'nothing' && <>
      <div className="dtp-notice err" role="alert"><OctagonAlert size={16} /><span><strong>{NOTHING_FOUND.title}</strong><small>{NOTHING_FOUND.body}</small></span></div>
      <div className="dtl-row"><button className="dtp-btn" onClick={() => notify('Choose an archive, data files or a folder')}><FileArchive size={13} />{INSTALL_FILE.short}</button><button className="dtp-btn" onClick={() => setView('guide')}>{GUIDE.short}</button></div>
    </>}
    <p className="dts-note">Collections only list repositories. Nothing is downloaded until you install.</p>
    <footer><button className="dtp-btn" onClick={onClose}>Cancel</button><button className="dtp-btn primary" disabled={phase.kind !== 'found'} onClick={add}>Add collection</button></footer>
    {!start && <PreviewStates items={[
      { label: 'Collection link', run: () => preview('https://example.org/community-picks.json') },
      { label: 'Library', run: () => preview('github.com/example') },
      { label: 'Repository', run: () => preview('github.com/example-user/field-notes') },
      { label: 'Already added', run: () => preview(sourceCollections.default.link) },
      { label: 'Not a collection', run: () => preview('example.org/readme') },
      { label: 'No connection', run: () => preview(value.trim() || 'github.com/example', true) },
      { label: 'Repository · one collection', run: () => preview(LINK_SAMPLES.found) },
      { label: 'Repository · several', run: () => preview(LINK_SAMPLES.several) },
      { label: 'Repository · nothing found', run: () => preview(LINK_SAMPLES.nothing) },
    ]} />}
  </>;
  return <div className="dt-modal-scrim" onClick={onClose}>
    <section ref={dialog} className={`dt-modal dts-dialog dtl-dialog ${view}`} role="dialog" aria-modal="true" aria-labelledby="dts-add-title" onClick={e => e.stopPropagation()}>{body}</section>
  </div>;
}

/* ------------------- Compact source status (R0-08, DEC-054) ------------------- */

export type SourceStatusKind = 'update' | 'updating' | 'installing' | 'needs-you' | 'failed' | 'review' | 'ready' | 'file';

/** What a source row's status says, for its caption and the row's accessible name. */
export function sourceStatusText(kind: SourceStatusKind, s: { name: string; next?: string }, percent?: number) {
  return { update: `Update available · ${s.next}`, updating: `Updating · ${percent ?? 0} %`, installing: `Installing · ${percent ?? 0} %`, 'needs-you': 'Waiting for you: choose factions', failed: 'Update failed · Retry', review: 'Review: 3 import warnings', ready: 'Up to date', file: 'Installed from a file' }[kind];
}

/**
 * A source row's status as one compact, recognisable icon instead of a text chip, so the name keeps the row's width.
 * Actions are icon buttons with an accessible name that says what happens (Update {name} to {version}); states are
 * icons whose shape differs (arrow, ring with the percentage, triangle, check, file), never colour alone. Hover or
 * focus shows the caption in the hint bubble; the row's accessible name carries the status text as well.
 */
export function SourceStatus({ kind, source, percent, open: forced = false, onAction }: { kind: SourceStatusKind; source: { name: string; next?: string }; percent?: number; open?: boolean; onAction?: () => void }) {
  const [open, setOpen] = useState(forced);
  useEffect(() => { setOpen(forced); }, [forced]);
  const caption = sourceStatusText(kind, source, percent);
  const show = { onPointerEnter: () => setOpen(true), onPointerLeave: () => !forced && setOpen(false), onFocus: () => setOpen(true), onBlur: () => !forced && setOpen(false) };
  const ring = (p: number) => <span className="dts-ring" style={{ ['--p' as string]: `${p}%` }}><b>{p}</b></span>;
  const icon = kind === 'update' ? <ArrowDownToLine size={16} strokeWidth={2.2} /> : kind === 'updating' || kind === 'installing' ? ring(percent ?? 0) : kind === 'needs-you' ? <ListChecks size={16} /> : kind === 'failed' ? <RefreshCcw size={15} strokeWidth={2.2} /> : kind === 'review' ? <AlertTriangle size={15} /> : kind === 'file' ? <FileText size={15} /> : <Check size={15} strokeWidth={2.4} />;
  const tone = kind === 'update' || kind === 'updating' || kind === 'installing' ? 'accent' : kind === 'needs-you' || kind === 'review' ? 'warn' : kind === 'failed' ? 'err' : 'quiet';
  const label = kind === 'update' ? `Update ${source.name} to ${source.next}` : kind === 'failed' ? `Retry the update of ${source.name}` : kind === 'needs-you' ? `Choose factions for ${source.name}` : kind === 'updating' || kind === 'installing' ? `${caption}. Show installs and updates` : undefined;
  const bubble = open && <span role="tooltip" className="tb-hint-bubble dts-status-bubble">{caption}</span>;
  return <span className="tb-hint-wrap dts-status-wrap">
    {label ? <button type="button" className={`dts-status ${tone} ${kind}`} aria-label={label} onClick={e => { e.stopPropagation(); onAction?.(); }} {...show}>{icon}</button>
      : <span className={`dts-status ${tone} ${kind}`} aria-hidden="true" onPointerEnter={show.onPointerEnter} onPointerLeave={show.onPointerLeave}>{icon}</span>}
    {bubble}
  </span>;
}
