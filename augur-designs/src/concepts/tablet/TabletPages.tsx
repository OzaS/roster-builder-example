import { type ReactNode, useId, useMemo, useState } from 'react';
import { ADD_FROM_LINK, INSTALL_FILE, NO_DATA } from '../workspace/CollectionLinks';
import { ArrowRight, BookOpen, ChevronRight, Copy, Database, FileArchive, FileUp, FolderOpen, Link2, Hammer, Info, Layers3, Pencil, Plus, RefreshCcw, Search, ShieldCheck, Trash2, TriangleAlert, ArrowDownToLine, BookMarked, Check } from 'lucide-react';
import { Chip as MobileChip } from '../ux/uxShared'; // the mobile chip; the workspace Chip (dtp-chip) is not used here, see MOBILE-PIECES.md
import { ComingSoonCard } from '../ux/AppExtras';
import { collectionSources, lookupEntries, type LookupEntry, type RosterSummary } from '../desktop/desktopData';
import { FIRST_RUN_NO_PRESET, FirstRunPreviewStates, useFlowStore } from '../desktop/DesktopSourceFlows';
import { HintButton } from './TabletHint';
import type { TabletInput } from './tabletDevices';
import { EmptyState, Facts, InstallRow, WorkspaceScope, ListDetail, Meter, Progress, Row, SearchField, pts, rosterStatus, sourceStatus, plural, type PageProps, type SessionProps } from './TabletPieces';
import { RosterToolbar } from './RosterToolbar';
import { useTabletNextLook, useTabletOpenLook } from './tabletEnv';
import { PageTitle, TabletToolbar, type ToolbarAction } from './TabletToolbar';

// Pages of the tablet: Home, Rosters and Lookup (T2a). Sources and Settings have their own files. Synthetic rows only.

export type { PageProps };

/* --------------------------------- Home --------------------------------- */

/** Game systems Home's data card shows (TFB-001); More opens Sources with the rest. */
const HOME_DATA_LIMIT = 4;

const steps = [['Add game data', 'Install it from a file on this device, or add a link to it.'], ['Create a roster', 'Choose a faction, a force and a points limit.'], ['Build and check', 'Add units, see the points and the checks as you go.']];

export function TabletHome({ env, notify, session, onPage, onNewRoster, onOpenRoster }: SessionProps & { onPage: (page: 'rosters' | 'sources') => void; onNewRoster: () => void; onOpenRoster: (name: string) => void }) {
  const { rosters, jobs, hasData, setJobsOpen, setSourceDetail } = session;
  const current = rosters[0];
  const addData = () => { setSourceDetail('add'); onPage('sources'); };
  const startInstall = (c: typeof collectionSources[number]) => { jobs.startInstall(c); };
  const attention = rosters.filter(r => r.status !== 'ready').length;
  // DEC-059 (R0-09): a build with no default collection fetches nothing on first run; the note points to adding a link.
  const { noPreset } = useFlowStore();
  const next = useTabletOpenLook(env);
  // Proposed look: open rows are 60 pt instead of boxed 72 pt ones, so Recent rosters shows six.
  const recent = rosters.slice(0, next ? 6 : 4);

  // Every shown source keeps its own version, update and progress control. TFB-001: the four most used game systems (most
  // rosters, then the latest roster activity, then name; never install order); More opens Sources with the rest.
  const history = jobs.jobs.length > 0 && <button type="button" className="ux-job-btn" onClick={() => setJobsOpen(true)}>Show progress · All jobs</button>;
  const used = [...jobs.sources].sort((a, b) => b.rosters.length - a.rosters.length || a.name.localeCompare(b.name));
  const hidden = Math.max(0, used.length - HOME_DATA_LIMIT);
  // TFB-002: the data card and Recent rosters fill their columns and scroll inside; the page itself stays put.
  const dataCard = <section className="tb-card tb-fill" aria-label="Game data status">
    <span className="ux-result-label">Game data</span>
    {used.slice(0, HOME_DATA_LIMIT).map(source => {
      const progress = jobs.progressOf(source.id);
      return <div key={source.id} className="tb-section">
        <div className="tb-data-row"><span><strong>{source.name}</strong><small>{source.version} · checked {source.checked}</small></span>{sourceStatus(source)}</div>
        {progress ? <><p className="tb-note">Updating · {progress.percent}%. You can keep working.</p><Progress percent={progress.percent} /><button type="button" className="ux-job-btn" onClick={() => setJobsOpen(true)}>Show progress</button></>
          : source.next ? <><p className="tb-note"><Info size={15} />Version {source.next} is available.</p><HintButton hint="Download the new version and check your rosters" input={env.input} side="top" className="ux-job-btn primary" onClick={() => jobs.startUpdate([source.id])}><RefreshCcw size={16} />Update {source.name}</HintButton></>
          : <p className="tb-note ok"><Check size={15} />Up to date</p>}
      </div>;
    })}
    {hidden > 0 && <button type="button" className="ux-job-btn ux-src-ghost tb-more" aria-label={`${hidden} more game systems`} title="Opens Sources, which lists all installed game data" onClick={() => onPage('sources')}>More ({hidden})</button>}
    {history}
    <button type="button" className="ux-job-btn" onClick={() => onPage('sources')}>Sources</button>
  </section>;
  const deviceCard = <section className="tb-card">
    <span className="ux-result-label">On this device</span>
    <Facts rows={[['Rosters', rosters.length], ['Game systems', jobs.sources.length], ['Needs attention', attention]]} />
  </section>;

  // DEC-050: no top row; the rail shows the page and holds New roster. The heading stays for screen readers.
  const toolbar = <PageTitle>Home</PageTitle>;

  // Proposed look: the modules without boxes. One row per game system (status as icon and text on its right, Update as a
  // button on the row that needs it), Sources as a text button, On this device as label and value rows.
  const nextSide = <aside className="tb-home-side tb-nx-side" aria-label="Data status">
    <section className="tb-nx-module" aria-label="Game data status">
      <div className="tb-nx-head"><h2>Game data</h2><button type="button" className="tb-nx-link" onClick={() => onPage('sources')}>Sources<ChevronRight size={16} /></button></div>
      <div className="tb-nx-rows">{used.slice(0, HOME_DATA_LIMIT).map(source => {
        const progress = jobs.progressOf(source.id);
        return <div key={source.id} className="tb-nx-data-row">
          <span className="tb-nx-main"><strong>{source.name}</strong><small>{source.version} · checked {source.checked}</small>{progress && <Progress percent={progress.percent} />}</span>
          {progress ? <button type="button" className="tb-nx-link" onClick={() => setJobsOpen(true)}>Updating {progress.percent}%</button>
            : source.next ? <HintButton hint={`Download ${source.next} and check your rosters`} input={env.input} side="top" wrapClassName="end" className="ux-job-btn primary tb-nx-update" aria-label={`Update ${source.name} to ${source.next}`} onClick={() => jobs.startUpdate([source.id])}>Update to {source.next}</HintButton>
            : source.status === 'review' ? <span className="tb-nx-status warn"><TriangleAlert size={16} />Review</span>
            : <span className="tb-nx-status ok"><Check size={16} />Up to date</span>}
        </div>;
      })}</div>
      {hidden > 0 && <button type="button" className="tb-nx-link" aria-label={`${hidden} more game systems`} title="Opens Sources, which lists all installed game data" onClick={() => onPage('sources')}>{hidden} more in Sources</button>}
      {jobs.jobs.length > 0 && <button type="button" className="tb-nx-link" onClick={() => setJobsOpen(true)}>Show progress · All jobs</button>}
    </section>
    <section className="tb-nx-module" aria-label="On this device">
      <div className="tb-nx-head"><h2>On this device</h2></div>
      <dl className="tb-nx-facts">{([['Rosters', rosters.length], ['Game systems', jobs.sources.length], ['Needs attention', attention]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  </aside>;

  /* First run: no game data on the device. */
  if (!hasData) return <div className="tb-page tb-home-page">
    {toolbar}
    <div className="tb-home">
      <div className="tb-home-main">
        <section className="tb-card tb-fill" aria-label="Start with game data">
          <span className="ux-result-label">Get started</span>
          {/* DEC-069 (approved 2026-11-17), local data first: the hero body and two actions, Install from a file (primary) and
              Add from a link (secondary, opens Add game data). No collection rows: the app does not point to a data source. */}
          <div className="tb-card-head"><h2 className="tb-card-title">Start with game data</h2><p className="tb-body tb-muted">{NO_DATA.homeHero}</p></div>
          <div className="tb-actions">
            <HintButton hint={INSTALL_FILE.sub} input={env.input} side="top" className="ux-primary tb-primary" onClick={() => notify('Choose an archive, data files or a folder (prototype)')}><FileArchive size={17} />{INSTALL_FILE.short}</HintButton>
            <HintButton hint="Open Add game data" input={env.input} side="top" className="ux-job-btn" onClick={addData}><Link2 size={16} />{ADD_FROM_LINK}</HintButton>
          </div>
          {history}
        </section>
      </div>
      <aside className="tb-home-side" aria-label="How it works">
        <section className="tb-card"><span className="ux-result-label">How it works</span>
          <ol className="tb-steps">{steps.map(([title, text], i) => <li key={title}><span className="tb-step-n" aria-hidden="true">{i + 1}</span><span><strong>{title}</strong><small>{text}</small></span></li>)}</ol>
        </section>
      </aside>
    </div>
  </div>;

  /* Game data, no rosters yet. */
  if (!current) return <div className="tb-page tb-home-page">
    {toolbar}
    <div className={next ? 'tb-home tb-nx-home' : 'tb-home'}>
      <div className="tb-home-main">
        <section className="tb-card tb-fill" aria-label="Ready when you are">
          <span className="ux-result-label">Ready when you are</span>
          <EmptyState icon={Layers3} title="No rosters yet" text="Your first roster takes a minute: choose a faction, a force and a points limit.">
            <HintButton hint="Create a roster" input={env.input} side="top" className="ux-primary tb-primary" onClick={onNewRoster}><Plus size={17} />Create your first roster</HintButton>
            <HintButton hint="Import a roster from a file" input={env.input} side="top" className="ux-job-btn" onClick={() => notify('Import a roster file (prototype)')}><FileUp size={16} />Import a roster</HintButton>
          </EmptyState>
        </section>
      </div>
      {next ? nextSide : <aside className="tb-home-side" aria-label="Data status">{dataCard}{deviceCard}</aside>}
    </div>
  </div>;

  /* The usual state, proposed look. */
  if (next) return <div className="tb-page tb-home-page tb-nx-home-page">
    {toolbar}
    <div className="tb-home tb-nx-home">
      <div className="tb-home-main">
        <section className="tb-nx-module tb-nx-continue" aria-label="Continue roster">
          <div className="tb-nx-head"><h2>Continue</h2></div>
          <div className="tb-nx-continue-body">
            <span className="tb-nx-main"><strong>{current.name}</strong><small>{current.faction} · {current.system} · opened {current.opened}</small></span>
            <HintButton hint="Open the roster you were editing" input={env.input} side="top" wrapClassName="end" className="ux-primary tb-primary" onClick={() => onOpenRoster(current.name)}>Continue roster</HintButton>
          </div>
          <div className={`tb-nx-budget ${current.used > current.limit ? 'over' : ''}`}>
            <span><b>{pts(current.used)}</b> / {pts(current.limit)} pts</span><span>{current.used > current.limit ? `${pts(current.used - current.limit)} over` : `${pts(current.limit - current.used)} open`}</span>
            <i role="progressbar" aria-label="Points used" aria-valuemin={0} aria-valuemax={current.limit} aria-valuenow={current.used}><i style={{ width: `${Math.min(100, current.used / current.limit * 100)}%` }} /></i>
          </div>
        </section>
        <section className="tb-nx-module tb-recent tb-fill" aria-label="Recent rosters">
          <div className="tb-nx-head"><h2>Recent rosters</h2><button type="button" className="tb-nx-link" onClick={() => onPage('rosters')}>All rosters<ChevronRight size={16} /></button></div>
          <div className="tb-list">{recent.map(r => <Row key={r.name} selected={false} title={r.name} sub={`${r.faction} · ${r.opened}`} end={<><b>{pts(r.used)} / {pts(r.limit)}</b>{r.status !== 'ready' ? rosterStatus(r) : null}</>} onClick={() => onOpenRoster(r.name)} />)}</div>
        </section>
      </div>
      {nextSide}
    </div>
  </div>;

  /* The usual state. */
  return <div className="tb-page tb-home-page">
    {toolbar}
    <div className="tb-home">
      <div className="tb-home-main">
        <section className="tb-card tb-continue" aria-label="Continue roster">
          <span className="ux-result-label">Continue</span>
          <div className="tb-continue-head"><span className="tb-mark large" aria-hidden="true">{current.mark}</span><span><strong>{current.name}</strong><small>{current.faction} · {current.system} · opened {current.opened}</small></span></div>
          <Meter used={current.used} limit={current.limit} />
          <div className="tb-actions">
            <HintButton hint="Open the roster you were editing" input={env.input} side="top" className="ux-primary tb-primary" onClick={() => onOpenRoster(current.name)}>Continue roster<ArrowRight size={17} /></HintButton>
          </div>
        </section>
        <section className="tb-section tb-recent tb-fill" aria-label="Recent rosters">
          <div className="tb-section-head"><span className="ux-result-label">Recent rosters</span><button type="button" className="ux-job-btn ux-src-ghost" onClick={() => onPage('rosters')}>All rosters<ChevronRight size={15} /></button></div>
          <div className="tb-list">{recent.map((r, i) => <Row key={r.name} selected={false} mark={r.mark} title={r.name} sub={`${r.faction} · ${r.opened}`} end={<><b>{pts(r.used)} / {pts(r.limit)}</b>{i === 2 ? rosterStatus(r) : null}</>} onClick={() => onOpenRoster(r.name)} />)}</div>
        </section>
      </div>
      <aside className="tb-home-side" aria-label="Data status">{dataCard}{deviceCard}</aside>
    </div>
  </div>;
}

/* -------------------------------- Rosters -------------------------------- */

const needsAttention = (r: RosterSummary) => r.status === 'data-changed' || r.status === 'faction-removed';
const rosterNote = (r: RosterSummary) => r.status === 'ready' ? ['ok', 'Ready', 'All roster requirements met.']
  : r.status === 'issues' ? ['err', `${r.issues} ${r.issues === 1 ? 'item needs' : 'items need'} attention`, r.used > r.limit ? 'Over the points limit.' : 'Roster requirements not met.']
    : r.status === 'data-changed' ? ['warn', 'Game data changed', 'Some entries changed in the last update. Open to review them.']
      : ['err', 'Faction removed', 'The faction is no longer in the installed data. The roster opens read-only.'];

/** The game systems of the stored rosters with their counts, the system of the most recently opened roster first (DEC-040). */
export function rosterSystems(rosters: RosterSummary[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of rosters) counts.set(r.system, (counts.get(r.system) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count }));
}

/** Icon-only toggle fixed at the trailing end of the filter row, outside the scroller (TFB-005): groups the list by game
 * system (TB-03, UX-055). 44 px like the chips, accent fill while on, the name as its accessible label and hold hint. */
export const GroupToggle = ({ on, onChange, input = 'touch' }: { on: boolean; onChange: (on: boolean) => void; input?: TabletInput }) =>
  <HintButton hint="Group by game system: one section per game system" input={input} side="bottom" wrapClassName="tb-group-toggle-wrap" className={`tb-group-toggle ${on ? 'active' : ''}`} aria-pressed={on} aria-label="Group by game system" onClick={() => onChange(!on)}><Layers3 size={19} aria-hidden="true" /></HintButton>;

/** Section header of a grouped list: the game system and how many of the shown rosters it holds. */
export const GroupHeader = ({ name, count }: { name: string; count: number }) =>
  <h3 className="tb-group-head" aria-label={`${name}, ${plural(count, 'roster')}`}><span>{name}</span><span aria-hidden="true">·</span><span>{count}</span></h3>;

/** Fixed end controls surround only the scrolling filter choices; keep selection semantics on each button. The group
 * toggle sits after them on the same row, fixed at its trailing end (TFB-005). */
export function RosterFilterBar({ platform, all, controls, disclosure, group }: { platform: 'ios' | 'android'; all: ReactNode; controls?: ReactNode; disclosure: ReactNode; group?: ReactNode }) {
  return <div className="tb-roster-filter-row">
    <div className="tb-filters tb-roster-filters" data-platform={platform} role="group" aria-label="Filter rosters">
      {all}
      {controls === undefined ? null : <div className="tb-roster-filter-scroll" role="group" aria-label="Additional roster filters">{controls}</div>}
      {disclosure}
    </div>
    {group}
  </div>;
}

const NOTE_ICONS = { ok: ShieldCheck, warn: TriangleAlert, err: TriangleAlert } as const;

/** Compact form of the existing validation banner (TFB-010): status icon only; validation counts and explanations stay in the accessible name and popover. */
export const StatusTile = ({ tone, label, expanded, controls, onToggle }: { tone: string; label: string; expanded: boolean; controls?: string; onToggle: () => void }) => {
  const Icon = NOTE_ICONS[tone as keyof typeof NOTE_ICONS] ?? Info;
  return <button type="button" className={`tb-status-tile ${tone}`} aria-expanded={expanded} aria-controls={controls} aria-label={label} title="Shows or hides the status details" onClick={onToggle}>
    <Icon size={20} aria-hidden="true" />
  </button>;
};

/** Separate preview selection from entering the roster, matching the user's row navigation schematic. */
export function RosterNavigationRow({ roster, selected, onSelect, onOpen }: { roster: RosterSummary; selected: boolean; onSelect: () => void; onOpen: () => void }) {
  // Open look (built, AI-1): one open row, no monogram tile; the open-roster chevron stays beside it (AI1-T2). A press selects it; pressing the selected row again
  // (or a double-click, or the chevron) opens the roster, as Open roster in the detail does.
  const next = useTabletOpenLook();
  if (next) return <div className={`tb-roster-nav-row tb-nx-nav-row ${selected ? 'selected' : ''}`} onDoubleClick={onOpen}>
    <Row selected={selected} title={roster.name} sub={`${roster.faction} · ${roster.system}`} end={<><b>{pts(roster.used)} / {pts(roster.limit)}</b>{roster.status === 'issues' ? <MobileChip tone="error">{roster.issues} {roster.issues === 1 ? 'error' : 'errors'}</MobileChip> : roster.status === 'ready' ? <small className="tb-nx-when">{roster.opened}</small> : rosterStatus(roster)}</>} onClick={selected ? onOpen : onSelect} />
    <button type="button" className="tb-roster-enter" aria-label={`Open ${roster.name}`} title="Navigate into this roster" onClick={onOpen}><ChevronRight size={22} aria-hidden="true" /></button>
  </div>;
  return <div className={`tb-roster-nav-row ${selected ? 'selected' : ''}`}>
    <Row selected={selected} mark={roster.mark} title={roster.name} sub={`${roster.faction} · ${roster.system}`} end={<><b>{pts(roster.used)} pts</b>{roster.status === 'issues' ? <MobileChip tone="error">{roster.issues} {roster.issues === 1 ? 'error' : 'errors'}</MobileChip> : rosterStatus(roster)}</>} onClick={onSelect} />
    <button type="button" className="tb-roster-enter" aria-label={`Open ${roster.name}`} title="Navigate into this roster" onClick={onOpen}><ChevronRight size={22} aria-hidden="true" /></button>
  </div>;
}

/** The roster's facts as cells, label above value (TFB-007): two columns, one in a narrow card or at large text. */
export const FactsGrid = ({ rows }: { rows: Array<[string, ReactNode]> }) =>
  <div className="tb-facts-wrap"><dl className="tb-facts-grid">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>;

export function TabletRosters({ env, notify, session, onNewRoster, onOpenRoster, onAddData }: SessionProps & { onNewRoster: () => void; onOpenRoster: (name: string) => void; onAddData?: () => void }) {
  const { rosters, setRosters, hasData } = session;
  const [query, setQuery] = useState(session.state === 'search' ? 'patrol' : '');
  const [attention, setAttention] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  // One game system chip at a time; a system with no rosters left drops back to All (and stays dropped).
  const [chosenSystem, setSystem] = useState<string | null>(session.state === 'system' ? 'Example System Two' : null);
  // Kept on the device across launches, like the system chip.
  const [grouped, setGrouped] = useState(session.state === 'grouped');
  const [selected, setSelected] = useState(() => {
    const status = session.state === 'validation-error' || session.state === 'status' ? 'issues' : session.state === 'validation-warning' ? 'data-changed' : 'ready';
    return (rosters.find(r => r.status === status) ?? rosters[0])?.name ?? '';
  });
  // `detail`: the Foldable library's closed display with the selected roster's detail open over the list.
  const [open, setOpen] = useState(session.state === 'detail');
  const [renaming, setRenaming] = useState(false);
  const [statusOpen, setStatusOpen] = useState(session.state === 'status');
  const validationId = useId();
  const q = query.trim().toLowerCase();
  const systems = useMemo(() => rosterSystems(rosters), [rosters]);
  // The chips (and grouping) show only when the rosters span two or more game systems.
  const bySystem = systems.length >= 2;
  const system = chosenSystem !== null && systems.some(s => s.name === chosenSystem) ? chosenSystem : null;
  const visible = useMemo(() => rosters.filter(r => (r.name + r.faction + r.system).toLowerCase().includes(q) && (!attention || needsAttention(r)) && (system === null || r.system === system)), [rosters, q, attention, system]);
  // Groups follow the chip order; inside a group the list order stays; groups with no shown roster are left out.
  const groups = bySystem && grouped ? systems.map(s => ({ name: s.name, rows: visible.filter(r => r.system === s.name) })).filter(g => g.rows.length > 0) : null;
  const attentionCount = rosters.filter(needsAttention).length;
  // The detail follows the list: a roster the filters hide gives way to the first one shown.
  const current = visible.find(r => r.name === selected) ?? visible[0];
  const choose = (name: string) => { setSelected(name); setOpen(true); setRenaming(false); setStatusOpen(false); };
  const clearFilters = () => { setQuery(''); setAttention(false); setSystem(null); };
  // DEC-050: New roster lives on the rail; the top row keeps Import after the search.
  const actions: ToolbarAction[] = [{ id: 'import', label: 'Import roster', caption: 'Import', icon: FileUp, hint: 'Import a roster from a file', onClick: () => notify('Import a roster file (prototype)') }];
  if (!rosters.length) return <div className="tb-page">
    <RosterToolbar query={query} onQueryChange={setQuery} input={env.input} actions={actions} />
    {/* DEC-069 (approved 2026-11-17): without game data, Install from a file (primary) and Add from a link (secondary, opens Add game data). */}
    {hasData ? <EmptyState icon={Layers3} title="No rosters yet" text="Create a roster, or import one from a file.">
      <HintButton hint="Create a roster" input={env.input} side="top" className="ux-primary tb-primary" onClick={onNewRoster}><Plus size={17} />New roster</HintButton>
      <HintButton hint="Import a roster from a file" input={env.input} side="top" className="ux-job-btn" onClick={() => notify('Import a roster file (prototype)')}><FileUp size={16} />Import a roster</HintButton>
    </EmptyState> : <EmptyState icon={Layers3} title="No rosters yet" text={NO_DATA.emptyHome}>
      <HintButton hint={INSTALL_FILE.sub} input={env.input} side="top" className="ux-primary tb-primary" onClick={() => notify('Choose an archive, data files or a folder (prototype)')}><FileArchive size={17} />{INSTALL_FILE.short}</HintButton>
      <HintButton hint="Open Add game data" input={env.input} side="top" className="ux-job-btn" onClick={onAddData}><Link2 size={16} />{ADD_FROM_LINK}</HintButton>
    </EmptyState>}
  </div>;
  const duplicate = (r: RosterSummary) => { const copy = { ...r, name: `Copy of ${r.name}`, opened: 'Just now' }; setRosters(list => [copy, ...list]); choose(copy.name); notify(`Duplicated as “${copy.name}”`); };
  const rename = (r: RosterSummary, name: string) => { if (name && name !== r.name) { setRosters(list => list.map(x => x.name === r.name ? { ...x, name } : x)); setSelected(name); } setRenaming(false); };
  const [noteTone, noteTitle, noteText] = current ? rosterNote(current) : ['', '', ''];
  const row = (r: RosterSummary) => <RosterNavigationRow key={r.name} roster={r} selected={r.name === current?.name} onSelect={() => choose(r.name)} onOpen={() => onOpenRoster(r.name)} />;
  const filtered = q !== '' || attention || system !== null;
  const next = useTabletOpenLook(env);
  const iconOnly = useTabletNextLook(env); // B1 (an icon or a text, never both) is undecided: icon-only actions stay a Next proposal
  const NoteIcon = NOTE_ICONS[noteTone as keyof typeof NOTE_ICONS] ?? Info;
  // Open look (built, AI-1): an open panel. Name, points and status in the heading; Open roster and the other actions on one line; the facts as label and value rows.
  const nextDetail = current ? <>
    <div className="tb-nx-roster-head">
      {renaming ? <form className="tb-rename" onSubmit={e => { e.preventDefault(); rename(current, (new FormData(e.currentTarget).get('name') as string).trim()); }}><input name="name" autoFocus maxLength={60} defaultValue={current.name} aria-label="Roster name" /><button type="submit" className="ux-job-btn primary">Save</button></form>
        : <div className="tb-roster-heading"><h2>{current.name}</h2><small>{current.faction} · {current.system}</small></div>}
      <strong className="tb-roster-total">{pts(current.used)} <small>/ {pts(current.limit)} pts</small></strong>
    </div>
    <p className={`tb-nx-status-line ${noteTone}`} role="status"><NoteIcon size={18} aria-hidden="true" /><span><strong>{noteTitle}</strong> {noteText}</span></p>
    <div className="tb-nx-actions" role="toolbar" aria-label={`Actions for ${current.name}`}>
      {/* Built (AI1-I1): the actions keep their icon beside the word. Next (B1, a proposal): Open roster is words, the other actions icons named by their action. */}
      <HintButton hint="Open this roster in the editor" input={env.input} side="top" wrapClassName="start" className="ux-primary tb-primary" onClick={() => onOpenRoster(current.name)}>Open roster</HintButton>
      {iconOnly ? <>
      <HintButton hint="Rename this roster" aria-label="Rename" input={env.input} side="top" className="ux-job-btn tbr-icon-act" onClick={() => setRenaming(true)}><Pencil size={20} /></HintButton>
      <HintButton hint="Duplicate: make an editable copy" aria-label="Duplicate" input={env.input} side="top" className="ux-job-btn tbr-icon-act" onClick={() => duplicate(current)}><Copy size={20} /></HintButton>
      <HintButton hint="Export this roster as a file" aria-label="Export" input={env.input} side="top" className="ux-job-btn tbr-icon-act" onClick={() => notify(`“${current.name}” exported`)}><ArrowDownToLine size={20} /></HintButton>
      <HintButton hint="Delete this roster (asks first)" aria-label="Delete" input={env.input} side="top" wrapClassName="end" className="ux-job-btn destructive tbr-icon-act" onClick={() => session.setDeleting(current.name)}><Trash2 size={20} /></HintButton>
      </> : <>
        <HintButton hint="Rename this roster" input={env.input} side="top" className="ux-job-btn" onClick={() => setRenaming(true)}><Pencil size={16} />Rename</HintButton>
        <HintButton hint="Duplicate: make an editable copy" input={env.input} side="top" className="ux-job-btn" onClick={() => duplicate(current)}><Copy size={16} />Duplicate</HintButton>
        <HintButton hint="Export this roster as a file" input={env.input} side="top" className="ux-job-btn" onClick={() => notify(`“${current.name}” exported`)}><ArrowDownToLine size={16} />Export</HintButton>
        <HintButton hint="Delete this roster (asks first)" input={env.input} side="top" wrapClassName="end" className="ux-job-btn destructive" onClick={() => session.setDeleting(current.name)}><Trash2 size={16} />Delete</HintButton>
      </>}
    </div>
    <section className="tb-nx-module tb-nx-roster-facts" aria-label="Roster details">
      <div className="tb-nx-head"><h3>Details</h3></div>
      <dl className="tb-nx-facts wide">{([['Game system', current.system], ['Units', current.units], ['Forces', current.forces], ['Last opened', current.opened], ['Changed', 'Yesterday'], ['Created', '5 days ago']] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  </> : null;
  return <div className="tb-page">
    <RosterToolbar query={query} onQueryChange={setQuery} input={env.input} actions={actions} />
    <RosterFilterBar platform={env.device.system}
      all={<button type="button" className={`tb-filter tb-filter-start ${!attention && system === null ? 'active' : ''}`} aria-pressed={!attention && system === null} onClick={() => { setAttention(false); setSystem(null); }}>All {rosters.length}</button>}
      controls={filtersExpanded ? <>
        {bySystem && systems.map(s => <button type="button" key={s.name} className={`tb-filter tb-filter-system ${system === s.name ? 'active' : ''}`} aria-pressed={system === s.name} aria-label={`${s.name}, ${plural(s.count, 'roster')}`} title={s.name} onClick={() => setSystem(system === s.name ? null : s.name)}>{system === s.name && <Check size={16} aria-hidden="true" />}<span>{s.name}</span> {s.count}</button>)}
        {attentionCount > 0 && <button type="button" className={`tb-filter ${attention ? 'active' : ''}`} aria-pressed={attention} onClick={() => setAttention(!attention)}>{attention && <Check size={16} aria-hidden="true" />}Needs attention {attentionCount}</button>}
      </> : undefined}
      group={bySystem ? <GroupToggle on={grouped} onChange={setGrouped} input={env.input} /> : undefined}
      disclosure={filtersExpanded
        ? <button type="button" className="tb-filter tb-filter-end" aria-expanded={true} onClick={() => setFiltersExpanded(false)}>Less</button>
        : <button type="button" className={`tb-filter tb-filter-system tb-filter-end ${system !== null || attention ? 'active' : ''}`} aria-expanded={false} title={[system, attention ? 'Needs attention' : null].filter(Boolean).join(', ')} onClick={() => setFiltersExpanded(true)}><span>{['More', system, attention ? 'Needs attention' : null].filter(Boolean).join(' · ')}</span></button>} />
    <ListDetail env={env} label="Rosters" open={open} onClose={() => setOpen(false)}
      list={<>
        <div className="tb-list scroll">
          {groups ? groups.map(g => <section key={g.name} className="tb-group" aria-label={g.name}><GroupHeader name={g.name} count={g.rows.length} />{g.rows.map(row)}</section>) : visible.map(row)}
          {!visible.length && <EmptyState icon={Search} title={q ? `No rosters match “${query.trim()}”` : 'No rosters match the filters'} text="Try another name, or clear the filters."><button type="button" className="ux-job-btn" onClick={clearFilters}>Clear filters</button></EmptyState>}
        </div>
        <p className="tb-list-foot" aria-live="polite">{!filtered ? `${plural(rosters.length, 'roster')} stored on this device` : `${visible.length} of ${rosters.length} rosters`}{groups ? ` · ${plural(groups.length, 'game system')}` : ''}</p>
      </>}
      detail={next ? nextDetail : current ? <>
        <div className="tb-roster-detail-header" onKeyDown={e => { if (e.key === 'Escape') setStatusOpen(false); }}>
          {renaming ? <form className="tb-rename" onSubmit={e => { e.preventDefault(); rename(current, (new FormData(e.currentTarget).get('name') as string).trim()); }}><input name="name" autoFocus maxLength={60} defaultValue={current.name} aria-label="Roster name" /><button type="submit" className="ux-job-btn primary">Save</button></form>
            : <div className="tb-roster-heading"><h2>{current.name}</h2><small>{current.faction} · {current.system}</small></div>}
          <strong className="tb-roster-total">{pts(current.used)} <small>pts</small></strong>
          <div className="tb-validation-anchor">
            <StatusTile tone={noteTone} label={`${noteTitle}. ${noteText}`} expanded={statusOpen} controls={validationId} onToggle={() => setStatusOpen(!statusOpen)} />
            {statusOpen && <section id={validationId} className={`tb-validation-popover tb-note ${noteTone}`} aria-label="Roster validation details">
              <strong>{noteTitle}</strong><span>{noteText}</span>
            </section>}
          </div>
        </div>
        <FactsGrid rows={[[ 'Game system', current.system], ['Units', current.units], ['Forces', current.forces], ['Last opened', current.opened], ['Changed', 'Yesterday'], ['Created', '5 days ago']]} />
        <div className="tb-roster-action-strip" role="toolbar" aria-label={`Actions for ${current.name}`}>
          <HintButton hint="Rename this roster" input={env.input} side="top" className="ux-job-btn" onClick={() => setRenaming(true)}><Pencil size={16} />Rename</HintButton>
          <HintButton hint="Make an editable copy" input={env.input} side="top" className="ux-job-btn" onClick={() => duplicate(current)}><Copy size={16} />Duplicate</HintButton>
          <HintButton hint="Export this roster as a file" input={env.input} side="top" className="ux-job-btn" onClick={() => notify(`“${current.name}” exported`)}><ArrowDownToLine size={16} />Export</HintButton>
          <HintButton hint="Delete this roster (asks first)" input={env.input} side="top" className="ux-job-btn destructive" onClick={() => session.setDeleting(current.name)}><Trash2 size={16} />Delete</HintButton></div>
      </> : null} />
  </div>;
}

/* --------------------------------- Lookup --------------------------------- */

const scopes = ['All', 'Unit', 'Rule', 'Equipment'] as const;
export function TabletLookup({ env, session, onAddData }: SessionProps & { onAddData: () => void }) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<typeof scopes[number]>('All');
  const [selected, setSelected] = useState(lookupEntries[0].id);
  const [open, setOpen] = useState(false);
  const visible = useMemo(() => lookupEntries.filter(e => (scope === 'All' || e.kind === scope) && (e.name + e.owner).toLowerCase().includes(query.toLowerCase())), [query, scope]);
  const current: LookupEntry = lookupEntries.find(e => e.id === selected) ?? lookupEntries[0];
  if (!session.hasData) return <div className="tb-page"><PageTitle>Lookup</PageTitle><EmptyState icon={BookOpen} title="Nothing to look up yet" text="Lookup searches the units, rules and equipment of your installed game data."><button type="button" className="ux-primary tb-primary" onClick={onAddData}><Database size={17} />Add game data</button></EmptyState></div>;
  return <div className="tb-page">
    {/* DEC-050: the search fills the top row, no title (the heading is visually hidden); the same row as Rosters and Sources. */}
    <TabletToolbar title="Lookup" input={env.input} search={<SearchField value={query} onChange={setQuery} label="Search the game data" placeholder="Search units, rules and equipment…" />} />
    <div className="tb-filters" role="group" aria-label="Scope">{scopes.map(s => <button type="button" key={s} className={`tb-filter ${scope === s ? 'active' : ''}`} aria-pressed={scope === s} onClick={() => setScope(s)}>{s === 'All' ? 'All' : s === 'Equipment' ? 'Equipment' : `${s}s`}</button>)}</div>
    <ListDetail env={env} label="Lookup results" open={open} onClose={() => setOpen(false)}
      list={<div className="tb-list scroll">{visible.map(e => <Row key={e.id} selected={e.id === selected} title={e.name} sub={`${e.owner} · ${e.meta}`} end={e.cost ? <b>{e.cost}</b> : e.badge ? <MobileChip tone="neutral">{e.badge}</MobileChip> : null} onClick={() => { setSelected(e.id); setOpen(true); }} />)}{!visible.length && <p className="tb-empty">Nothing matches. Try another word or scope.</p>}</div>}
      detail={<>
        <div className="tb-detail-title"><span><h2>{current.name}</h2><small>{current.owner} · {current.source}</small></span><MobileChip tone="cool">{current.kind}</MobileChip></div>
        <p className="tb-body">{current.text}</p>
        {current.profile && <div className="tb-profile" role="table" aria-label="Profile">{['Move', 'Save', 'Resolve', 'Attacks'].map((h, i) => <span key={h} role="cell"><small>{h}</small><b>{current.profile?.[i]}</b></span>)}</div>}
        {current.conditional && <p className="tb-note"><Info size={15} />{current.conditional}</p>}
        {current.usedIn && <Facts rows={[['Used in', current.usedIn.join(', ')]]} />}
      </>} />
  </div>;
}

/* ------------------------------ Placeholders ------------------------------ */

export const TabletTools = () => <div className="tb-page tb-soon"><PageTitle>Tools</PageTitle><ComingSoonCard icon={Hammer} title="Tools" description="Roster analytics, comparison, a game tracker and a dice simulator, for when the roster is done and the game starts." planned="Planned for a later release" covers="" /></div>;
export const TabletLibrary = () => <div className="tb-page tb-soon"><PageTitle>Library</PageTitle><ComingSoonCard icon={BookMarked} title="Library" description="Units and detachments you saved from your rosters, ready to reuse in the next one." planned="Planned for an early update" covers="" /></div>;
