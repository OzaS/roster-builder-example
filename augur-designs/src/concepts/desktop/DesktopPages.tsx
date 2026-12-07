import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowDownToLine, ArrowRight, ArrowUpCircle, BookOpen, Check, ChevronDown, ChevronRight, CircleAlert, Copy, Database, ExternalLink, FileArchive, FileUp, FolderOpen, Github, HardDrive, Info, Keyboard, Languages, Layers3, Link2, ListFilter, Minus, Palette, Pencil, Plus, RefreshCcw, Search, Shield, SlidersHorizontal, Trash2, Upload, Users, Wrench, X, SquareTerminal, Cpu, RotateCcw } from 'lucide-react';
import type { ColorScheme } from '../../types';
import { collectionSources, colourSchemes, installedSources, lookupEntries, rosterLibrary, type LookupKind, type RosterSummary, type SourceInfo } from './desktopData';
import { comboFromEvent, defaultBindings, formatCombo, hasCommandModifier, keyActions, type KeyAction, type KeyBindings } from './desktopKeys';
import { jobPercent, type WorkspaceJobs } from '../workspace/Jobs';
import { ADD_DATA_SUB, ADD_FROM_LINK, INSTALL_FILE, NO_DATA } from '../workspace/CollectionLinks';
import { Chip, Segmented, Switch } from '../workspace/Primitives';
import { NxdFacts, NxdSection, useDesktopOpen } from './DesktopNext';

/** DEC-050: desktop pages have no title row (the rail and the hub tab show where you are); screen readers keep a heading. */
export const PageTitle = ({ children }: { children: ReactNode }) => <h1 className="dt-visually-hidden">{children}</h1>;
import type { Notify } from '../workspace/Toasts';
import './desktop-pages.css';
import './desktop-gaps.css';
import { useOpenLook } from '../../look';
import { ExportDialog, primaryForce, specialRoster, type ExportRoster } from './DesktopEditorFlows';
import { AddCollectionDialog, AddDataCollections, AddDataPreviewStates, CollectionView, FIRST_RUN_NO_PRESET, FirstRunPreviewStates, useFlowStore, GitHubSearchView, LastUpdateCard, LastUpdateStates, SourceStatus, UpdateReportView, flowSourceId, isAddFlow, sourceStatusText, useRosterChecks, type SourceStatusKind } from './DesktopSourceFlows';


const statusChip = (r: RosterSummary) => r.status === 'issues' ? <Chip tone="warn"><AlertTriangle size={11} />{r.issues} {r.issues === 1 ? 'issue' : 'issues'}</Chip>
  : r.status === 'data-changed' ? <Chip tone="accent">Data changed</Chip>
    : r.status === 'faction-removed' ? <Chip tone="err">Faction removed</Chip>
      : <Chip tone="ok"><Check size={11} />Ready</Chip>;

/* ------------------------------ Rosters ------------------------------ */

export function DesktopRosters({ initialRosters, onOpen, onCreate, onImport, notify, hasData = true, onAddData }: { initialRosters: RosterSummary[]; onOpen: (name: string) => void; onCreate: () => void; onImport: () => void; notify: Notify; hasData?: boolean; onAddData?: () => void }) {
  const [rosters, setRosters] = useState(initialRosters);
  const [exporting, setExporting] = useState<RosterSummary | null>(null);
  const exportSnapshot = (r: RosterSummary): ExportRoster => {
    const snapshot = specialRoster(r.name);
    const forces = snapshot?.forces ?? [{ ...primaryForce(), faction: r.faction }];
    const units = snapshot?.units ?? [{ id: 1, name: 'Example unit', role: 'Core', models: r.units, points: r.used, weapon: 'Service equipment', upgrade: false, forceId: forces[0].id }];
    return { name: r.name, limit: r.limit, total: r.used, system: r.system, faction: r.faction, forces: forces.map(f => ({ ...f, points: units.filter(u => (u.forceId ?? forces[0].id) === f.id).reduce((n, u) => n + u.points, 0), units: units.filter(u => (u.forceId ?? forces[0].id) === f.id) })), file: { name: r.name, forces, units } };
  };
  const [query, setQuery] = useState('');
  const [attention, setAttention] = useState(false);
  const [system, setSystem] = useState('All game systems');
  const [sort, setSort] = useState('Recently opened');
  const [selected, setSelected] = useState(initialRosters[0]?.name ?? '');
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const needsAttention = (r: RosterSummary) => r.status === 'data-changed' || r.status === 'faction-removed';
  const visible = useMemo(() => {
    const list = rosters.filter(r => (r.name + r.faction).toLowerCase().includes(query.toLowerCase()) && (!attention || needsAttention(r)) && (system === 'All game systems' || r.system === system));
    if (sort === 'Name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Points') return [...list].sort((a, b) => b.used - a.used);
    return list;
  }, [rosters, query, attention, system, sort]);
  const current = rosters.find(r => r.name === selected);
  useEffect(() => { setRenaming(false); setConfirmDelete(false); }, [selected]);
  const attentionCount = rosters.filter(needsAttention).length;
  const duplicate = (r: RosterSummary) => { const copy = { ...r, name: `Copy of ${r.name}`, opened: 'Just now', mark: r.mark }; setRosters(list => [copy, ...list]); setSelected(copy.name); notify(`Duplicated as “${copy.name}”`); };
  const remove = (r: RosterSummary) => { const before = rosters; setRosters(list => list.filter(x => x.name !== r.name)); setSelected(rosters.find(x => x.name !== r.name)?.name ?? ''); notify(`Deleted “${r.name}”`, { action: { label: 'Undo', run: () => { setRosters(before); setSelected(r.name); } } }); };
  const openLook = useOpenLook();
  // The open look (src/look.ts; built with AI-1): one toolbar, the list without a card (sortable headings, the faction in its own
  // column, status in words) and the details as an open column behind a hairline.
  if (openLook) {
    const statusWords = (r: RosterSummary) => r.status === 'issues' ? <span className="nxd-status-words warn"><AlertTriangle size={13} />{r.issues} {r.issues === 1 ? 'issue' : 'issues'}</span>
      : r.status === 'data-changed' ? <span className="nxd-status-words accent"><CircleAlert size={13} />Data changed</span>
        : r.status === 'faction-removed' ? <span className="nxd-status-words err"><CircleAlert size={13} />Faction removed</span>
          : <span className="nxd-status-words ok"><Check size={13} />Ready</span>;
    const sortHead = (label: string, by: string) => <button type="button" className={sort === by ? 'active' : ''} aria-pressed={sort === by} title={`Sort by ${by.toLowerCase()}`} onClick={() => setSort(by)}>{label}{sort === by && <ChevronDown size={12} />}</button>;
    return <main className="dtp-page nxd-rosters">
      <PageTitle>Rosters</PageTitle>
      <div className="nxd-rosters-main">
        <div className="dtp-toolbar nxd-toolbar">
          <label className="dtp-search"><Search size={14} /><input placeholder="Find a roster or faction…" aria-label="Find a roster" value={query} onChange={e => setQuery(e.target.value)} />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={13} /></button>}</label>
          <div className="dtp-chips"><button className={!attention ? 'active' : ''} onClick={() => setAttention(false)}>All <b>{rosters.length}</b></button>{attentionCount > 0 && <button className={attention ? 'active' : ''} onClick={() => setAttention(true)}>Needs attention <b>{attentionCount}</b></button>}</div>
          <label className="dtp-select"><select aria-label="Game system" value={system} onChange={e => setSystem(e.target.value)}>{['All game systems', 'Open Field', 'Example System Two'].map(s => <option key={s}>{s}</option>)}</select></label>
          <span className="dtp-push" />
          <button className="dtp-btn" onClick={onImport} title="Import a roster from a file"><FileUp size={14} />Import</button>
          <button className="dtp-btn primary" onClick={onCreate} title="Create a roster"><Plus size={14} />New roster</button>
        </div>
        <section className="nxd-list" aria-label="Rosters">
          <div className="nxd-list-head nxd-roster-grid">{sortHead('Roster', 'Name')}<span>Faction · game system</span>{sortHead('Points', 'Points')}<span>Status</span>{sortHead('Opened', 'Recently opened')}</div>
          <div className="dtp-scroll">
            {visible.map(r => <button key={r.name} className={`dtp-row nxd-roster-grid ${r.name === selected ? 'selected' : ''}`} aria-pressed={r.name === selected} onClick={() => setSelected(r.name)} onDoubleClick={() => onOpen(r.name)}>
              <strong>{r.name}</strong>
              <span className="dtp-muted">{r.faction} · {r.system}</span>
              <span className={`dtp-points ${r.used > r.limit ? 'over' : ''}`}><b>{r.used.toLocaleString()}</b> / {r.limit.toLocaleString()}<i><em style={{ width: `${Math.min(r.used / r.limit * 100, 100)}%` }} /></i></span>
              {statusWords(r)}
              <span className="dtp-muted">{r.opened}</span>
            </button>)}
            {!rosters.length && <div className="dtp-empty"><Layers3 size={22} /><strong>No rosters yet</strong><p>Create a roster, or import one from a file.</p><span className="dtp-row-actions"><button className="dtp-btn primary" onClick={onCreate}><Plus size={15} />New roster</button><button className="dtp-btn" onClick={onImport}><FileUp size={15} />Import</button></span></div>}
            {rosters.length > 0 && !visible.length && <div className="dtp-empty"><Search size={22} /><strong>No rosters match</strong><p>Try another name, or clear the filters.</p><button className="dtp-btn" onClick={() => { setQuery(''); setAttention(false); setSystem('All game systems'); }}>Clear filters</button></div>}
          </div>
          <footer className="dtp-list-foot"><span>{rosters.length} rosters stored on this device · double-click a roster to open it</span></footer>
        </section>
      </div>
      <aside className="nxd-inspector" aria-label="Roster details">{current ? <>
        <div className="dtp-detail-title">
          {renaming ? <form onSubmit={e => { e.preventDefault(); const v = (new FormData(e.currentTarget).get('name') as string).trim(); if (v) { setRosters(list => list.map(r => r.name === current.name ? { ...r, name: v } : r)); setSelected(v); } setRenaming(false); }}><input name="name" autoFocus maxLength={60} defaultValue={current.name} aria-label="Roster name" /><button className="dtp-btn small" type="submit">Save</button></form>
            : <div><h2>{current.name}</h2><p>{current.faction} · {current.system}</p></div>}
          {!renaming && <button className="dtp-icon" aria-label="Rename roster" title="Rename" onClick={() => setRenaming(true)}><Pencil size={14} /></button>}
        </div>
        <div className="nxd-inspector-actions">
          <button className="dtp-btn primary" onClick={() => onOpen(current.name)}>Open roster<ArrowRight size={14} /></button>
          <button className="dtp-btn nxd-icon-btn" aria-label="Duplicate roster" title="Duplicate" onClick={() => duplicate(current)}><Copy size={14} /></button>
          <button className="dtp-btn nxd-icon-btn" aria-label="Export roster" title="Export" onClick={() => setExporting(current)}><ArrowDownToLine size={14} /></button>
          <button className={`dtp-btn danger ${confirmDelete ? 'confirm' : 'nxd-icon-btn'}`} aria-label={confirmDelete ? undefined : 'Delete roster'} title="Delete" onClick={() => confirmDelete ? remove(current) : setConfirmDelete(true)}><Trash2 size={14} />{confirmDelete && 'Delete for good?'}</button>
        </div>
        <dl className="nxd-facts">
          <div className="nxd-fact-points"><dt>Points</dt><dd><span className={current.used > current.limit ? 'over' : ''}><b>{current.used.toLocaleString()}</b> / {current.limit.toLocaleString()} pts</span><small>{current.used > current.limit ? `${(current.used - current.limit).toLocaleString()} over the limit` : `${(current.limit - current.used).toLocaleString()} open`}</small><i className={`dtp-progress ${current.used > current.limit ? 'over' : ''}`}><em style={{ width: `${Math.min(current.used / current.limit * 100, 100)}%` }} /></i></dd></div>
          <div><dt>Status</dt><dd>{statusWords(current)}<small>{current.status === 'ready' ? 'All roster requirements met.' : current.status === 'issues' ? (current.used > current.limit ? 'Over the points limit.' : 'Roster requirements not met.') : current.status === 'data-changed' ? 'Some entries changed in the last update. Open to review them.' : 'The faction is no longer in the installed data. The roster opens read-only.'}</small></dd></div>
          <div><dt>Forces</dt><dd>{current.forces}</dd></div>
          <div><dt>Units</dt><dd>{current.units}</dd></div>
          <div><dt>Game data</dt><dd>{current.system} {current.system === 'Open Field' ? 'v1.4' : 'v3.0.2'}</dd></div>
          <div><dt>Last opened</dt><dd>{current.opened}</dd></div>
        </dl>
      </> : <div className="dtp-empty"><Layers3 size={22} /><strong>No roster selected</strong><p>Choose a roster to see its details.</p></div>}</aside>
      {exporting && <ExportDialog roster={exportSnapshot(exporting)} readOnly={exporting.status === 'faction-removed'} storedMode={exporting.status === 'faction-removed'} formats={['text', 'json']} onClose={() => setExporting(null)} notify={notify} />}
    </main>;
  }
  return <main className="dtp-page">
    <PageTitle>Rosters</PageTitle>
    {/* DEC-050: no page title row; the search fills the top row and the page's buttons end it (they left the tab row). */}
    <div className="dtp-toolbar dtp-top-row">
      <label className="dtp-search"><Search size={15} /><input placeholder="Find a roster or faction…" aria-label="Find a roster" value={query} onChange={e => setQuery(e.target.value)} />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={13} /></button>}</label>
      <button className="dtp-btn" onClick={onImport} title="Import a roster from a file"><FileUp size={15} />Import</button>
      <button className="dtp-btn primary" onClick={onCreate} title="Create a roster"><Plus size={15} />New roster</button>
    </div>
    <div className="dtp-toolbar tight">
      <div className="dtp-chips"><button className={!attention ? 'active' : ''} onClick={() => setAttention(false)}>All <b>{rosters.length}</b></button>{attentionCount > 0 && <button className={attention ? 'active' : ''} onClick={() => setAttention(true)}><CircleAlert size={13} />Needs attention <b>{attentionCount}</b></button>}</div>
      <label className="dtp-select"><ListFilter size={14} /><select aria-label="Game system" value={system} onChange={e => setSystem(e.target.value)}>{['All game systems', 'Open Field', 'Example System Two'].map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="dtp-select"><SlidersHorizontal size={14} /><select aria-label="Sort rosters" value={sort} onChange={e => setSort(e.target.value)}>{['Recently opened', 'Name', 'Points'].map(s => <option key={s}>{s}</option>)}</select></label>
    </div>
    <div className="dtp-split">
      <section className="dtp-card dtp-list" aria-label="Rosters">
        <div className="dtp-table-head dtp-roster-grid"><span>Roster</span><span>Points</span><span>Status</span><span>Opened</span></div>
        <div className="dtp-scroll">
          {visible.map((r, i) => <button key={r.name} className={`dtp-row dtp-roster-grid ${r.name === selected ? 'selected' : ''}`} onClick={() => setSelected(r.name)} onDoubleClick={() => onOpen(r.name)}>
            <span className="dtp-name"><span className={`dt-monogram tone-${i % 4}`}>{r.mark}</span><span><strong>{r.name}</strong><small>{r.faction} · {r.system}</small></span></span>
            <span className={`dtp-points ${r.used > r.limit ? 'over' : ''}`}><b>{r.used.toLocaleString()}</b> / {r.limit.toLocaleString()}<i><em style={{ width: `${Math.min(r.used / r.limit * 100, 100)}%` }} /></i></span>
            <span>{statusChip(r)}</span>
            <span className="dtp-muted">{r.opened}</span>
          </button>)}
          {/* DEC-069 (approved 2026-11-17): without game data, Install from a file (primary) and Add from a link (secondary, opens Add game data). */}
          {!rosters.length && !hasData && <div className="dtp-empty"><Layers3 size={22} /><strong>No rosters yet</strong><p>{NO_DATA.emptyHome}</p><span className="dtp-row-actions"><button className="dtp-btn primary" onClick={() => notify('Choose an archive, data files or a folder')} title={INSTALL_FILE.sub}><FileArchive size={15} />{INSTALL_FILE.short}</button><button className="dtp-btn" onClick={onAddData}><Link2 size={15} />{ADD_FROM_LINK}</button></span></div>}
          {!rosters.length && hasData && <div className="dtp-empty"><Layers3 size={22} /><strong>No rosters yet</strong><p>Create a roster, or import one from a file.</p><span className="dtp-row-actions"><button className="dtp-btn primary" onClick={onCreate}><Plus size={15} />New roster</button><button className="dtp-btn" onClick={onImport}><FileUp size={15} />Import</button></span></div>}
          {rosters.length > 0 && !visible.length && <div className="dtp-empty"><Search size={22} /><strong>No rosters match</strong><p>Try another name, or clear the filters.</p><button className="dtp-btn" onClick={() => { setQuery(''); setAttention(false); setSystem('All game systems'); }}>Clear filters</button></div>}
        </div>
        <footer className="dtp-list-foot">{rosters.length} rosters stored on this device · double-click a roster to open it in a tab</footer>
      </section>
      <aside className="dtp-card dtp-detail" aria-label="Roster details">{current ? <>
        <div className="dtp-detail-title">
          <span className="dt-monogram tone-0">{current.mark}</span>
          {renaming ? <form onSubmit={e => { e.preventDefault(); const v = (new FormData(e.currentTarget).get('name') as string).trim(); if (v) { setRosters(list => list.map(r => r.name === current.name ? { ...r, name: v } : r)); setSelected(v); } setRenaming(false); }}><input name="name" autoFocus maxLength={60} defaultValue={current.name} aria-label="Roster name" /><button className="dtp-btn small" type="submit">Save</button></form>
            : <div><h2>{current.name}</h2><p>{current.faction} · {current.system}</p></div>}
          {!renaming && <button className="dtp-icon" aria-label="Rename roster" title="Rename" onClick={() => setRenaming(true)}><Pencil size={14} /></button>}
        </div>
        <div className="dtp-budget"><strong className={current.used > current.limit ? 'over' : ''}>{current.used.toLocaleString()} <small>/ {current.limit.toLocaleString()} pts</small></strong><i><em style={{ width: `${Math.min(current.used / current.limit * 100, 100)}%` }} /></i><span>{current.used > current.limit ? `${current.used - current.limit} points over limit` : `${current.limit - current.used} points available`}</span></div>
        <dl className="dtp-facts"><div><dt>Forces</dt><dd>{current.forces}</dd></div><div><dt>Units</dt><dd>{current.units}</dd></div><div><dt>Game data</dt><dd>{current.system} {current.system === 'Open Field' ? 'v1.4' : 'v3.0.2'}</dd></div><div><dt>Last opened</dt><dd>{current.opened}</dd></div></dl>
        {current.status === 'ready' ? <div className="dtp-notice ok"><Shield size={16} /><span><strong>Ready</strong><small>All roster requirements met.</small></span></div>
          : current.status === 'issues' ? <div className="dtp-notice warn"><AlertTriangle size={16} /><span><strong>{current.issues} {current.issues === 1 ? 'item needs' : 'items need'} attention</strong><small>{current.used > current.limit ? 'Over the points limit.' : 'Roster requirements not met.'}</small></span></div>
            : <div className="dtp-notice err"><CircleAlert size={16} /><span><strong>{current.status === 'data-changed' ? 'Game data changed' : 'Faction removed'}</strong><small>{current.status === 'data-changed' ? 'Some entries changed in the last update. Open to review them.' : 'The faction is no longer in the installed data. The roster opens read-only.'}</small></span></div>}
        <div className="dtp-detail-actions">
          <button className="dtp-btn primary wide" onClick={() => onOpen(current.name)}>Open roster<ArrowRight size={15} /></button>
          <button className="dtp-btn" onClick={() => duplicate(current)}><Copy size={14} />Duplicate</button>
          <button className="dtp-btn" onClick={() => setExporting(current)}><ArrowDownToLine size={14} />Export</button>
          <button className={`dtp-btn danger ${confirmDelete ? 'confirm' : ''}`} onClick={() => confirmDelete ? remove(current) : setConfirmDelete(true)}><Trash2 size={14} />{confirmDelete ? 'Delete for good?' : 'Delete'}</button>
        </div>
      </> : <div className="dtp-empty"><Layers3 size={22} /><strong>No roster selected</strong><p>Choose a roster to see its details.</p></div>}</aside>
    </div>
    {exporting && <ExportDialog roster={exportSnapshot(exporting)} readOnly={exporting.status === 'faction-removed'} storedMode={exporting.status === 'faction-removed'} formats={['text', 'json']} onClose={() => setExporting(null)} notify={notify} />}
  </main>;
}

/* ------------------------------ Lookup ------------------------------ */

export function DesktopLookup({ onOpenRoster }: { onOpenRoster: (name: string) => void }) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('All sources');
  const [selectedId, setSelectedId] = useState(lookupEntries[0].id);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => { searchRef.current?.focus({ preventScroll: true }); }, []);
  const scopes = ['All sources', 'Frontier Coalition', 'Free Cities', 'Core rules'];
  const results = lookupEntries.filter(e => (e.name + ' ' + e.text + ' ' + e.meta).toLowerCase().includes(query.toLowerCase()) && (scope === 'All sources' || e.owner.includes(scope) || (scope === 'Frontier Coalition' && e.kind === 'Equipment')));
  const selected = results.find(e => e.id === selectedId) ?? results[0];
  const groups: Array<{ kind: LookupKind; label: string; icon: ReactNode }> = [{ kind: 'Unit', label: 'Units', icon: <Users size={14} /> }, { kind: 'Rule', label: 'Rules', icon: <BookOpen size={14} /> }, { kind: 'Equipment', label: 'Equipment', icon: <Shield size={14} /> }];
  return <main className="dtp-page">
    <PageTitle>Lookup</PageTitle>
    <div className="dtp-toolbar dtp-top-row">
      <label className="dtp-search large"><Search size={17} /><input ref={searchRef} placeholder="Search units, rules and equipment in the installed data…" aria-label="Search game data" value={query} onChange={e => setQuery(e.target.value)} />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button>}</label>
    </div>
    <div className="dtp-toolbar tight"><span className="dtp-muted">Open Field v1.4</span><div className="dtp-chips">{scopes.map(s => <button key={s} className={scope === s ? 'active' : ''} onClick={() => setScope(s)}>{s}</button>)}</div><span className="dtp-muted dtp-push">{results.length} results</span></div>
    <div className="dtp-split lookup">
      <section className="dtp-card dtp-list" aria-label="Results"><div className="dtp-scroll">
        {groups.map(g => { const items = results.filter(e => e.kind === g.kind); return items.length ? <div className="dtp-group" key={g.kind}><h3>{g.icon}{g.label}<span>{items.length}</span></h3>{items.map(e => <button key={e.id} className={`dtp-row dtp-result ${selected?.id === e.id ? 'selected' : ''}`} onClick={() => setSelectedId(e.id)}><span><strong>{e.name}</strong><small>{e.owner} · {e.meta}</small></span>{e.badge ? <Chip>{e.badge}</Chip> : <b className="dtp-cost">{e.cost}{e.cost && /^\d/.test(e.cost) && <small> pts</small>}</b>}</button>)}</div> : null; })}
        {!results.length && <div className="dtp-empty"><Search size={22} /><strong>Nothing found for “{query}”</strong><p>Check the spelling or search all sources.</p>{scope !== 'All sources' && <button className="dtp-btn" onClick={() => setScope('All sources')}>Search all sources</button>}</div>}
      </div></section>
      <article className="dtp-card dtp-detail lookup-detail" aria-label="Entry details">{selected ? <>
        <span className="dtp-eyebrow">{selected.kind} <span>/</span> {selected.meta}</span>
        <div className="dtp-entry-title"><h2>{selected.name}</h2>{selected.cost && <strong>{selected.cost}{/^\d/.test(selected.cost) && <small> pts</small>}</strong>}</div>
        <p className="dtp-muted">{selected.owner} · {selected.source} v1.4</p>
        {selected.conditional && <div className="dtp-notice accent"><Info size={15} /><span><small>{selected.conditional}</small></span></div>}
        {selected.profile && <><h3>Profile</h3><table className="dt-profile dtp-profile"><thead><tr>{['Move', 'Defence', 'Resolve', 'Health'].map(v => <th key={v}>{v}</th>)}</tr></thead><tbody><tr>{selected.profile.map((v, i) => <td key={i}>{v}</td>)}</tr></tbody></table></>}
        <h3>{selected.kind === 'Unit' ? 'Description' : selected.kind === 'Rule' ? 'Rule text' : 'Characteristics'}</h3>
        <p className="dtp-body-text">{selected.text}</p>
        {selected.kind === 'Unit' && <><h3>Rules</h3><div className="dtp-tags"><Chip>Steady advance</Chip><Chip>Forward deployment</Chip></div></>}
        {selected.usedIn?.length ? <><h3>In your rosters</h3><div className="dtp-links">{selected.usedIn.map(r => <button key={r} onClick={() => onOpenRoster(r)}><Layers3 size={14} />{r}<ChevronRight size={14} /></button>)}</div></> : null}
      </> : <div className="dtp-empty"><BookOpen size={22} /><strong>Select a result</strong></div>}</article>
    </div>
  </main>;
}

/* ------------------------------ Sources ------------------------------ */

export function DesktopSources({ notify, jobs, selectedId, onSelect, onOpenJobs, onOpenRoster, initialCollection }: { notify: Notify; jobs: WorkspaceJobs; selectedId: string; onSelect: (id: string) => void; onOpenJobs: () => void; onOpenRoster?: (name: string) => void; /** R2-06 gallery screens: open Add collection at this state. */ initialCollection?: string }) {
  const { sources, setSources } = jobs;
  const setSelectedId = onSelect;
  const progress: Record<string, number> = Object.fromEntries(sources.flatMap(s => { const p = jobs.progressOf(s.id); return p ? [[s.id, p.percent]] : []; }));
  const [link, setLink] = useState('');
  const [query, setQuery] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [addingCollection, setAddingCollection] = useState(initialCollection !== undefined);
  // Next (desktop redraw, user 2026-12-03 / 2026-12-05): the source detail and the update banner as raised sections.
  const nx = useDesktopOpen();
  useEffect(() => { setConfirmRemove(false); }, [selectedId]);
  useRosterChecks(jobs, notify, setSelectedId);
  const update = (ids: string[]) => { jobs.startUpdate(ids); onOpenJobs(); };
  const installing = jobs.jobs.filter(j => j.kind === 'install' && (j.status === 'running' || j.status === 'needs-you') && !sources.some(s => s.id === j.sourceId));
  const updates = sources.filter(s => s.next && progress[s.id] === undefined);
  const selected = sources.find(s => s.id === selectedId);
  const flow = { jobs, notify, go: setSelectedId, onOpenJobs };
  const statusKind = (s: SourceInfo): SourceStatusKind => progress[s.id] !== undefined ? 'updating' : s.status === 'update' ? 'update' : s.status === 'review' ? 'review' : s.fromFile ? 'file' : 'ready';
  // `&status=<source id>` on a standalone link shows that row's status caption, as on hover.
  const [statusShown] = useState(() => new URLSearchParams(location.search).get('status'));
  const chip = (s: SourceInfo) => progress[s.id] !== undefined ? <Chip tone="accent">Updating {progress[s.id]}%</Chip> : s.status === 'update' ? <Chip tone="accent"><ArrowUpCircle size={11} />Update</Chip> : s.status === 'review' ? <Chip tone="warn"><AlertTriangle size={11} />Review</Chip> : <Chip tone="ok"><Check size={11} />Ready</Chip>;
  const q = query.trim().toLowerCase();
  const shown = sources.filter(s => !q || [s.name, s.repo ?? '', ...s.factions].some(t => t.toLowerCase().includes(q)));
  return <main className="dtp-page">
    <PageTitle>Sources</PageTitle>
    {/* DEC-050: no page title row; a search over the installed game data fills the top row, the page's buttons end it. */}
    <div className="dtp-toolbar dtp-top-row">
      <label className="dtp-search"><Search size={15} /><input placeholder="Find installed game data…" aria-label="Find installed game data" value={query} onChange={e => setQuery(e.target.value)} />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={13} /></button>}</label>
      <button className="dtp-btn" onClick={() => notify('Choose an archive, data files or a folder')} title="Install game data from an archive, data files or a folder"><FolderOpen size={15} />Install from a file</button>
      <button className="dtp-btn primary" onClick={() => setSelectedId('add')} title={ADD_DATA_SUB}><Plus size={15} />Add game data</button>
    </div>
    {updates.length > 0 && nx && <div className="nxd-banner"><NxdSection icon={<ArrowUpCircle size={18} />} title={`${updates.length} ${updates.length === 1 ? 'update' : 'updates'} available`} sub={`New data for ${updates.map(s => s.name).join(', ')}. Last checked 8 minutes ago.`} trailing={<button className="dtp-btn primary" onClick={() => update(updates.map(s => s.id))}>Update all</button>} /></div>}
    {updates.length > 0 && !nx && <div className="dtp-banner"><ArrowUpCircle size={17} /><span><strong>{updates.length} {updates.length === 1 ? 'update' : 'updates'} available</strong><small>New data for {updates.map(s => s.name).join(', ')}. Last checked 8 minutes ago.</small></span><button className="dtp-btn primary small" onClick={() => update(updates.map(s => s.id))}>Update all</button></div>}
    <div className="dtp-split sources">
      <section className="dtp-card dtp-list" aria-label="Installed sources"><div className="dtp-scroll">
        <div className="dtp-group"><h3><Database size={14} />Installed<span>{q ? `${shown.length} of ${sources.length}` : sources.length}</span></h3>
          {/* R0-08 (DEC-054): the status is a compact icon (Update is an icon button) instead of a text chip; the name keeps the width. */}
          {shown.map(s => { const kind = statusKind(s); return <div key={s.id} className={`dts-source-row ${flowSourceId(selectedId) === s.id ? 'selected' : ''}`}><button className="dtp-row dtp-source" aria-current={flowSourceId(selectedId) === s.id ? 'true' : undefined} onClick={() => setSelectedId(s.id)}>
            <span><strong>{s.name}</strong><small>{s.factions.length} factions · {s.factions.slice(0, 2).join(', ')}{s.factions.length > 2 ? '…' : ''}</small><small className="dtp-faint">{s.fromFile ? `From a file · imported ${s.installed}` : `${s.repo}@${s.version} · ${s.installed} · ${s.size}`}</small>{progress[s.id] !== undefined && <i className="dtp-progress"><em style={{ width: `${progress[s.id]}%` }} /></i>}<span className="dt-visually-hidden">, {sourceStatusText(kind, s, progress[s.id])}</span></span>
          </button><SourceStatus kind={kind} source={s} percent={progress[s.id]} open={statusShown === s.id} onAction={kind === 'update' ? () => update([s.id]) : kind === 'updating' ? onOpenJobs : undefined} /></div>; })}
          {q && !shown.length && <p className="dtp-muted dtp-no-match">No installed game data matches “{query}”.</p>}
          {/* DEC-069 (approved 2026-11-17): empty Sources, Install from a file (primary) and Add from a link (secondary, opens Add game data). */}
          {!sources.length && !installing.length && <div className="dtp-empty dts-no-data"><Database size={22} /><strong>No game data yet</strong><p>{NO_DATA.emptySources}</p><span className="dtp-row-actions"><button className="dtp-btn primary" onClick={() => notify('Choose an archive, data files or a folder')} title={INSTALL_FILE.sub}><FileArchive size={15} />{INSTALL_FILE.short}</button><button className="dtp-btn" onClick={() => setSelectedId('add')}><Link2 size={15} />{ADD_FROM_LINK}</button></span></div>}
          {installing.map(j => <div key={j.id} className="dts-source-row"><button className="dtp-row dtp-source" onClick={onOpenJobs}><span><strong>{j.name}</strong><small>{j.status === 'needs-you' ? 'Waiting for you to choose factions' : `${j.factions.length} factions available`}</small><i className="dtp-progress"><em style={{ width: `${jobPercent(j)}%` }} /></i></span></button><SourceStatus kind={j.status === 'needs-you' ? 'needs-you' : 'installing'} source={j} percent={jobPercent(j)} onAction={onOpenJobs} /></div>)}
        </div>
        <button className={`dtp-row dtp-add-row ${isAddFlow(selectedId) ? 'selected' : ''}`} onClick={() => setSelectedId('add')}><span className="dtp-add-icon"><Plus size={16} /></span><span><strong>Add game data</strong><small>{ADD_DATA_SUB}</small></span><ChevronRight size={15} /></button>
      </div><footer className="dtp-list-foot"><RefreshCcw size={12} />Checked for updates 8 minutes ago<button onClick={() => notify('Checked for updates. Nothing new.')}>Check now</button></footer></section>
      {selectedId === 'add' ? <section className="dtp-card dtp-detail" aria-label="Add game data">
        {/* DEC-069 (approved 2026-11-17), local data first: (1) Install from a file on this device, the primary row; (2) the
            repository link; (3) Collections and Add a collection or library; (4) Search GitHub, a secondary row last. */}
        <span className="dtp-eyebrow">Add game data</span><h2>Choose a game system</h2><p className="dtp-muted">{ADD_DATA_SUB}</p>
        <button className="dtp-link-row dts-primary-row" onClick={() => notify('Choose an archive, data files or a folder')}><FileArchive size={16} /><span><strong>{INSTALL_FILE.title}</strong><small>{INSTALL_FILE.sub}</small></span><ChevronRight size={15} /></button>
        <h3>Repository link</h3>
        <form className="dtp-inline-form" onSubmit={e => { e.preventDefault(); notify(link ? 'Looking up the repository…' : 'Paste a repository link first'); }}><label className="dtp-search"><Link2 size={15} /><input placeholder="https://github.com/owner/repository" aria-label="Repository link" value={link} onChange={e => setLink(e.target.value)} /></label><button className="dtp-btn" type="submit">Continue</button></form>
        <AddDataCollections jobs={jobs} go={setSelectedId} onOpenJobs={onOpenJobs} />
        <button className="dtp-link-row" onClick={() => setAddingCollection(true)}><Plus size={16} /><span><strong>Add a collection or library</strong><small>Lists of sources kept by the community</small></span><ChevronRight size={15} /></button>
        <button className="dtp-link-row" onClick={() => setSelectedId('github')}><Github size={16} /><span><strong>Search GitHub</strong><small>Find data repositories by name</small></span><ChevronRight size={15} /></button>
        <AddDataPreviewStates jobs={jobs} onOpenJobs={onOpenJobs} />
      </section> : selectedId === 'github' ? <GitHubSearchView {...flow} />
        : selectedId.startsWith('collection:') ? <CollectionView key={selectedId} pageId={selectedId.slice(11)} {...flow} />
          : selectedId.startsWith('report:') ? <UpdateReportView key={selectedId} sourceId={flowSourceId(selectedId)} onOpenRoster={onOpenRoster} {...flow} />
            : selected && nx ? <SourceDetailNx key={selected.id} source={selected} percent={progress[selected.id]} flow={flow} onUpdate={() => update([selected.id])} onOpenRoster={onOpenRoster} onRemove={() => { setSources(list => list.filter(s => s.id !== selected.id)); setSelectedId(sources.find(s => s.id !== selected.id)?.id ?? 'add'); notify(`${selected.name} removed`); }} />
            : selected ? <section className="dtp-card dtp-detail" aria-label={`${selected.name} details`}>
        <span className="dtp-eyebrow">{selected.fromFile ? 'Installed from a file' : selected.repo}</span>
        <div className="dtp-entry-title"><h2>{selected.name}</h2>{chip(selected)}</div>
        <p className="dtp-muted">{selected.factions.length} factions · {selected.documents} documents · {selected.size}</p>
        {!selected.fromFile && <div className="dtp-source-links" role="group" aria-label="Repository on GitHub"><button className="dtp-btn dts-link" title="Open the repository in your browser" onClick={() => notify('Opens the repository in your browser')}><ExternalLink size={14} />View on GitHub</button><button className="dtp-btn dts-link" title="Open the repository's issues in your browser, to report a problem in the data" onClick={() => notify("Opens the repository's issues in your browser")}><ExternalLink size={14} />Report a data issue</button></div>}
        {selected.next && progress[selected.id] === undefined && <div className="dtp-update-card"><div><ArrowUpCircle size={18} /><span><strong>Update available · {selected.version} → {selected.next}</strong><small>Changed upstream {selected.upstream}</small></span></div><ul><li><b>+2</b> units added</li><li><b>~5</b> costs changed</li><li><b>−1</b> rule removed</li></ul><div className="dtp-update-actions"><button className="dtp-btn primary" onClick={() => update([selected.id])}>Update</button><button className="dtp-btn" title="Compare this version with the new one on GitHub" onClick={() => notify('Opens the comparison in your browser')}><ExternalLink size={14} />View changes on GitHub</button></div></div>}
        {progress[selected.id] !== undefined && <div className="dtp-update-card"><div><RefreshCcw size={18} /><span><strong>Updating to {selected.next}</strong><small>Downloading and checking data · {progress[selected.id]}%</small></span></div><i className="dtp-progress"><em style={{ width: `${progress[selected.id]}%` }} /></i></div>}
        <LastUpdateCard source={selected} {...flow} />
        {selected.status === 'review' && <div className="dtp-notice warn"><AlertTriangle size={16} /><span><strong>3 import warnings</strong><small>Some entries reference missing data. Rosters still open; affected entries are marked.</small></span></div>}
        {!selected.next && selected.status === 'ready' && progress[selected.id] === undefined && <div className="dtp-notice ok"><Check size={16} /><span><strong>{selected.fromFile ? 'Installed from a file' : 'Up to date'}</strong><small>{selected.fromFile ? 'Files are not checked for updates. Import a newer file to replace it.' : `Last checked ${selected.checked}.`}</small></span></div>}
        <dl className="dtp-facts four"><div><dt>Version</dt><dd>{selected.version}</dd></div><div><dt>Installed</dt><dd>{selected.installed}</dd></div><div><dt>Changed upstream</dt><dd>{selected.upstream}</dd></div><div><dt>Last checked</dt><dd>{selected.checked}</dd></div></dl>
        {selected.kept?.length ? <><h3>Versions</h3><div className="dtp-rows"><div className="dtp-collection-row"><span><strong>{selected.version}</strong><small>Current</small></span><Chip tone="ok">In use</Chip></div>{selected.kept.map(v => <div className="dtp-collection-row" key={v}><span><strong>{v}</strong><small>Kept · 12.8 MB</small></span><span className="dtp-row-actions"><button className="dtp-btn small" onClick={() => notify(`Switched to ${v}`)}>Switch</button><button className="dtp-icon" aria-label={`Delete ${v}`} onClick={() => notify(`${v} deleted`)}><Trash2 size={13} /></button></span></div>)}</div></> : null}
        <h3>Factions</h3><div className="dtp-tags">{selected.factions.map(f => <Chip key={f}>{f}</Chip>)}<button className="dtp-chip add" onClick={() => notify('Choose more factions to install')}><Plus size={11} />Install more</button></div>
        <h3>Rosters using it</h3>{selected.rosters.length ? <div className="dtp-links">{selected.rosters.map(r => <button key={r} onClick={() => onOpenRoster ? onOpenRoster(r) : notify(`Opens “${r}” in a tab`)}><Layers3 size={14} />{r}<ChevronRight size={14} /></button>)}</div> : <p className="dtp-muted">No rosters use this source yet.</p>}
        <div className="dtp-danger-zone"><span><strong>Remove {selected.name}</strong><small>{selected.rosters.length ? `${selected.rosters.length} rosters will open read-only.` : 'No rosters are affected.'} Frees {selected.size}.</small></span><button className={`dtp-btn danger ${confirmRemove ? 'confirm' : ''}`} onClick={() => { if (!confirmRemove) return setConfirmRemove(true); setSources(list => list.filter(s => s.id !== selected.id)); setSelectedId(sources.find(s => s.id !== selected.id)?.id ?? 'add'); notify(`${selected.name} removed`); }}><Trash2 size={14} />{confirmRemove ? 'Remove for good?' : 'Remove'}</button></div>
        <LastUpdateStates source={selected} jobs={jobs} />
      </section> : null}
    </div>
    {addingCollection && <AddCollectionDialog {...flow} start={initialCollection} onClose={() => setAddingCollection(false)} />}
  </main>;
}

/**
 * Source detail, Next (desktop redraw; user 2026-12-03: the open source detail was "overloaded, much visual noise"). The phone
 * run's direction at desktop width: the source's facts are a few plain lines without labels; a status that asks for an action
 * (an update, the last update's roster check) is one raised section with its action row at its right end; versions are one
 * row each; factions are one line; removing is a quiet danger action at the end that asks once more.
 */
function SourceDetailNx({ source, percent, flow, onUpdate, onOpenRoster, onRemove }: { source: SourceInfo; percent?: number; flow: { jobs: WorkspaceJobs; notify: Notify; go: (id: string) => void; onOpenJobs: () => void }; onUpdate: () => void; onOpenRoster?: (name: string) => void; onRemove: () => void }) {
  const { notify } = flow;
  const [confirm, setConfirm] = useState(false);
  const updating = percent !== undefined;
  const facts: ReactNode[] = source.fromFile
    ? [<>{plural(source.factions.length, 'faction')} · {source.documents} documents · {source.size}</>, <>From a file ({source.repo}) · imported {source.installed}</>, <>Files are not checked for updates. Import a newer file to replace it.</>]
    : [<>{plural(source.factions.length, 'faction')} · {source.documents} documents · {source.size}</>, <>Version {source.version} · installed {source.installed} · changed upstream {source.upstream}</>, <>{source.neverChecked ? 'Not checked for updates yet' : `Checked ${source.checked}`} · <button className="nxd-link" onClick={() => notify('Checked for updates. Nothing new.')}>Check now</button></>];
  return <section className="dtp-card dtp-detail nxd-source" aria-label={`${source.name} details`}>
    <span className="dtp-eyebrow">{source.fromFile ? 'Installed from a file' : source.repo}</span>
    <h2>{source.name}</h2>
    <NxdFacts lines={facts} />
    {!source.fromFile && <div className="nxd-links" role="group" aria-label="Repository on GitHub"><button className="nxd-link" title="Open the repository in your browser" onClick={() => notify('Opens the repository in your browser')}><ExternalLink size={14} aria-hidden="true" />View on GitHub</button><button className="nxd-link" title="Open the repository's issues in your browser, to report a problem in the data" onClick={() => notify("Opens the repository's issues in your browser")}><ExternalLink size={14} aria-hidden="true" />Report a data issue</button></div>}
    {source.next && !updating && <NxdSection icon={<ArrowUpCircle size={18} />} title={`Update available · ${source.version} → ${source.next}`} sub={`Changed upstream ${source.upstream}`}
      actions={<><button className="dtp-btn nxd-quiet" title="Compare this version with the new one on GitHub" onClick={() => notify('Opens the comparison in your browser')}>View changes on GitHub</button><button className="dtp-btn primary" onClick={onUpdate}>Update</button></>}>
      <p className="nxd-sec-text"><b>+2</b> units added · <b>~5</b> costs changed · <b>−1</b> rule removed</p>
    </NxdSection>}
    {updating && <NxdSection icon={<RefreshCcw size={18} />} title={`Updating to ${source.next} · ${percent}%`} sub="Downloading and checking data" onPress={flow.onOpenJobs} pressLabel={`Updating to ${source.next}, ${percent} percent. Shows installs and updates.`}><i className="dtp-progress"><em style={{ width: `${percent}%` }} /></i></NxdSection>}
    <LastUpdateCard source={source} {...flow} />
    {source.status === 'review' && <p className="nxd-state warn"><AlertTriangle size={16} aria-hidden="true" /><span><strong>3 import warnings</strong> · Some entries reference missing data. Rosters still open; affected entries are marked.</span></p>}
    {!source.next && source.status === 'ready' && !updating && !source.fromFile && !source.neverChecked && <p className="nxd-state ok"><Check size={16} aria-hidden="true" /><span><strong>Up to date</strong> · checked {source.checked}</span></p>}
    {source.kept?.length ? <div className="nxd-group"><h3>Versions</h3>
      <div className="nxd-version in-use"><Check size={16} aria-hidden="true" /><span><strong>{source.version}</strong><small>In use · {source.size}</small></span></div>
      {source.kept.map(v => <div className="nxd-version" key={v}><RefreshCcw size={15} aria-hidden="true" /><span><strong>{v}</strong><small>Kept · 12.8 MB</small></span><button className="dtp-btn small nxd-tonal" onClick={() => notify(`Switched to ${v}`)}>Switch</button><button className="dtp-icon nxd-row-icon danger" aria-label={`Delete ${v}`} title={`Delete ${v}`} onClick={() => notify(`${v} deleted`)}><Trash2 size={14} /></button></div>)}
    </div> : null}
    <div className="nxd-group"><h3>Factions <span>{source.factions.length}</span></h3><div className="nxd-line-row"><p>{source.factions.join(', ')}</p><button className="dtp-btn small nxd-quiet" onClick={() => notify('Choose more factions to install')}><Plus size={14} aria-hidden="true" />Install more…</button></div></div>
    <div className="nxd-group"><h3>Rosters using it <span>{source.rosters.length || ''}</span></h3>{source.rosters.length ? <div className="dtp-links">{source.rosters.map(r => <button key={r} onClick={() => onOpenRoster ? onOpenRoster(r) : notify(`Opens “${r}” in a tab`)}><Layers3 size={14} />{r}<ChevronRight size={14} /></button>)}</div> : <p className="dtp-muted">No rosters use this source yet.</p>}</div>
    <div className="nxd-remove"><button className={`dtp-btn ${confirm ? 'danger confirm' : 'nxd-quiet danger'}`} onClick={() => confirm ? onRemove() : setConfirm(true)}>{confirm ? null : <Trash2 size={14} aria-hidden="true" />}{confirm ? 'Remove for good?' : `Remove ${source.name}…`}</button><small>{source.rosters.length ? `${plural(source.rosters.length, 'roster')} will open read-only.` : 'No rosters are affected.'} Frees {source.size}.</small></div>
    <LastUpdateStates source={source} jobs={flow.jobs} />
  </section>;
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ------------------------------ Settings ------------------------------ */

const settingsSections = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'language', label: 'Language', icon: Languages },
  { id: 'rosters', label: 'Rosters', icon: Layers3 },
  { id: 'data', label: 'Game data', icon: Database },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'keys', label: 'Key bindings', icon: Keyboard },
  { id: 'advanced', label: 'Advanced', icon: SlidersHorizontal },
  { id: 'about', label: 'About', icon: Info },
  { id: 'developer', label: 'Developer options', icon: Wrench },
  { id: 'debug', label: 'Debug', icon: SquareTerminal },
] as const;
/** F1b (DEC-063): Debug's feature flags, by area; the gallery's names are synthetic. */
const debugFlags = [
  { area: 'Tabs', items: [{ id: 'lookup', name: 'Lookup tab', tier: '1.0 · built', on: true }, { id: 'library', name: 'Library tab', tier: '1.x · placeholder', on: false }] },
  { area: 'Editor', items: [{ id: 'compare', name: 'Roster comparison', tier: '1.x · placeholder', on: false }] },
];
const flagDefaults = () => Object.fromEntries(debugFlags.flatMap(a => a.items).map(f => [f.id, f.on]));

/** UX-053: what Settings search matches, per row: the name, its description and the words of its choices. */
const settingsIndex: Record<string, Record<string, string>> = {
  appearance: { theme: 'Theme System follows your desktop setting. System Light Dark', scale: 'UI scale Zoom in, zoom out and actual size. Larger or smaller text and controls. Reset', scheme: 'Colour scheme Default Crimson Gilded Azure Verdant Import scheme' },
  language: { pick: 'Language English Français imported', pack: 'Import language pack Only the app is translated. Game data is shown as written.' },
  rosters: { remember: 'Remember option sections Folded option sections stay folded the next time you open a unit.', reopen: 'Reopen tabs on launch Rosters open when you quit come back as tabs.' },
  data: { checks: 'Check for updates automatically When the app starts and every few hours while it is open.', install: 'Advanced installation Choose which factions to install when you add game data. Off: everything is installed.', keep: 'Keep previous versions Older versions are deleted after an update. Uses about 13 MB per source.' },
  storage: { folder: 'Data folder Show in Finder', usage: 'Storage used Game data Kept versions Rosters' },
  keys: { all: `Key bindings Select a binding and press the new keys. ${keyActions.map(a => a.label).join(' ')}` },
  advanced: { focus: 'Focus search when opening the catalogue Find in catalogue', separate: 'Enable Separate all A unit with several models also offers Separate all' },
  about: { facts: 'About Version Engine Protocol SQLite Game data and rosters stay on this device.' },
  developer: { hidden: 'Show hidden entries Shows entries the game data marks as hidden, in the catalogue, Add force and option lists. They are labelled Hidden. Developer options' },
  // F1b (DEC-063): Debug rows are tools, not settings: never searched.
  debug: {},
};
/** The zoom steps behind View › Zoom in / Zoom out; Actual size and Reset are 100 %. */
const SCALE_STEPS = [50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300];

export function DesktopSettings({ themePref, onThemePref, scheme, onScheme, bindings, onBindings, advancedInstall, onAdvancedInstall, focusSearch, onFocusSearch, separateAll, onSeparateAll, initialSection, initialQuery = '', initialDeveloper = false, initialDebug = false, initialScale = 100, notify }: { themePref: 'system' | 'light' | 'dark'; onThemePref: (v: 'system' | 'light' | 'dark') => void; scheme: ColorScheme; onScheme: (v: ColorScheme) => void; bindings: KeyBindings; onBindings: (next: KeyBindings) => void; advancedInstall: boolean; onAdvancedInstall: (v: boolean) => void; focusSearch: boolean; onFocusSearch: (v: boolean) => void; separateAll: boolean; onSeparateAll: (v: boolean) => void; initialSection?: string; initialQuery?: string; initialDeveloper?: boolean; initialDebug?: boolean; initialScale?: number; notify: Notify }) {
  const [active, setActive] = useState<string>(initialSection ?? 'appearance');
  const [language, setLanguage] = useState('en');
  const [toggles, setToggles] = useState({ rememberSections: true, restoreTabs: true, autoChecks: true });
  const [keep, setKeep] = useState(1);
  const [query, setQuery] = useState(initialQuery);
  // UX-052: Show hidden lives under Developer options, which exist only after the unlock (seven clicks on Version in About, DEC-022).
  const [developer, setDeveloper] = useState(initialDeveloper);
  const [showHidden, setShowHidden] = useState(false);
  const versionClicks = useRef(0);
  // F1b (DEC-063): Debug exists only in debug builds (dev builds, or a release build made with the debug build switch), whatever the unlock.
  const debugBuild = initialDebug;
  const [flags, setFlags] = useState<Record<string, boolean>>(flagDefaults);
  const [imports, setImports] = useState(2);
  // UX-054: the UI scale is the window's page zoom, the same value View › Zoom in / Zoom out / Actual size change.
  const [scale, setScale] = useState(initialScale);
  const stepScale = (dir: 1 | -1) => { const at = Math.max(0, SCALE_STEPS.findIndex(s => s >= scale)); const next = SCALE_STEPS[Math.min(SCALE_STEPS.length - 1, Math.max(0, at + dir))]; setScale(next); notify(`UI scale ${next} %. The whole window follows.`); };
  const scrollRef = useRef<HTMLDivElement>(null);
  const flip = (key: keyof typeof toggles) => (v: boolean) => setToggles(t => ({ ...t, [key]: v }));
  // Search: a row shows when its name, description or choices contain the query; a matching section title shows the whole section.
  // Developer options are searched only while they are unlocked, so search never reveals them.
  const q = query.trim().toLowerCase();
  const sectionsOn = settingsSections.filter(s => (s.id !== 'developer' || developer) && (s.id !== 'debug' || debugBuild));
  const rowOn = (sec: string, row: string) => !q || (sec === 'developer' ? 'developer options' : settingsSections.find(s => s.id === sec)?.label ?? '').toLowerCase().includes(q) || settingsIndex[sec][row].toLowerCase().includes(q);
  const countIn = (sec: string) => Object.keys(settingsIndex[sec]).filter(row => rowOn(sec, row)).length;
  const hits = sectionsOn.filter(s => countIn(s.id) > 0);
  const total = hits.reduce((n, s) => n + countIn(s.id), 0);
  const show = (sec: string) => countIn(sec) > 0;
  const go = (id: string) => { setActive(id); scrollRef.current?.querySelector(`#dtp-set-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  // A standalone link can open a section (`&section=advanced`); the list keeps tracking the scroll from there.
  useEffect(() => { if (initialSection) scrollRef.current?.querySelector(`#dtp-set-${initialSection}`)?.scrollIntoView({ block: 'start' }); }, [initialSection]);
  return <main className="dtp-page">
    <PageTitle>Settings</PageTitle>
    {/* UX-051: the list and the cards are centred in the content area; UX-053: Find a setting spans the same width. */}
    <div className="dtp-settings">
      <div className="dtp-settings-find">
        <label className="dtp-search"><Search size={15} /><input type="search" placeholder="Find a setting…" aria-label="Find a setting" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Escape' && query) { e.stopPropagation(); setQuery(''); } }} />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={13} /></button>}</label>
        <span className="dtp-muted" role="status" aria-live="polite" hidden={!q}>{q ? (total ? `${total} ${total === 1 ? 'setting' : 'settings'} in ${hits.length} ${hits.length === 1 ? 'section' : 'sections'}` : 'No settings match') : ''}</span>
      </div>
      <nav className="dtp-settings-nav" aria-label={q ? 'Sections with matches' : 'Settings sections'}>{(q ? hits : sectionsOn).map(s => <button key={s.id} className={active === s.id ? 'active' : ''} aria-current={active === s.id ? 'true' : undefined} onClick={() => go(s.id)}><s.icon size={15} />{s.label}{q && <b className="dtp-count">{countIn(s.id)}</b>}</button>)}</nav>
      <div className="dtp-settings-body" ref={scrollRef} aria-label={q ? 'Search results' : undefined} onScroll={e => { if (q) return; const box = e.currentTarget; const top = box.getBoundingClientRect().top + 48; const chosen = box.querySelector(`#dtp-set-${active}`)?.getBoundingClientRect(); if (box.scrollTop + box.clientHeight >= box.scrollHeight - 2 && chosen && chosen.top >= box.getBoundingClientRect().top - 2) return; /* at the end a chosen short section stays chosen */ const current = sectionsOn.filter(sec => (e.currentTarget.querySelector(`#dtp-set-${sec.id}`)?.getBoundingClientRect().top ?? Infinity) <= top).pop(); if (current) setActive(current.id); }}>
        {q && !total && <div className="dtp-card dtp-empty" role="status"><Search size={22} /><strong>No settings match “{query.trim()}”</strong><p>Check the spelling, or try a shorter word.</p><button className="dtp-btn" onClick={() => setQuery('')}>Clear search</button></div>}
        {show('appearance') && <section id="dtp-set-appearance" className="dtp-card dtp-settings-card"><h2>Appearance</h2>
          {rowOn('appearance', 'theme') && <div className="dtp-setting-line"><span><strong>Theme</strong><small>System follows your desktop setting.</small></span><Segmented label="Theme" value={themePref} onChange={onThemePref} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} /></div>}
          {rowOn('appearance', 'scale') && <div className="dtp-setting-line" role="group" aria-label="UI scale"><span><strong>UI scale</strong><small>Larger or smaller text and controls. Same as View › Zoom in, Zoom out and Actual size (⌘ +, ⌘ −, ⌘ 0).</small></span>
            <span className="dtp-scale"><button className="dtp-icon" aria-label="Zoom out" title="Zoom out" disabled={scale <= SCALE_STEPS[0]} onClick={() => stepScale(-1)}><Minus size={14} /></button><output aria-live="polite" aria-label={`UI scale ${scale} percent`}>{scale} %</output><button className="dtp-icon" aria-label="Zoom in" title="Zoom in" disabled={scale >= SCALE_STEPS[SCALE_STEPS.length - 1]} onClick={() => stepScale(1)}><Plus size={14} /></button><button className="dtp-btn small" disabled={scale === 100} onClick={() => { setScale(100); notify('UI scale 100 %. Actual size.'); }}><RefreshCcw size={13} />Reset</button></span></div>}
          {rowOn('appearance', 'scheme') && <div className="dtp-setting-block"><strong>Colour scheme</strong><div className="dtp-scheme-grid" role="radiogroup" aria-label="Colour scheme">{colourSchemes.map(c => <button key={c.id} role="radio" aria-checked={scheme === c.id} className={scheme === c.id ? 'active' : ''} onClick={() => onScheme(c.id)}><span className="dtp-swatch"><i style={{ background: 'var(--ux-bg)' }} /><i style={{ background: c.accent }} /><i style={{ background: 'var(--ux-surface-2)' }} /></span>{c.name}{scheme === c.id && <Check size={14} />}</button>)}<button onClick={() => notify('Choose a colour scheme file (JSON)')}><Upload size={15} />Import scheme</button></div></div>}
        </section>}
        {show('language') && <section id="dtp-set-language" className="dtp-card dtp-settings-card"><h2>Language</h2>
          {rowOn('language', 'pick') && <div className="dtp-rows" role="radiogroup" aria-label="Language">{[['en', 'English'], ['fr', 'Français · imported']].map(([id, name]) => <button key={id} role="radio" aria-checked={language === id} className="dtp-setting-row" onClick={() => setLanguage(id)}><span><strong>{name}</strong></span>{language === id && <Check size={16} />}</button>)}</div>}
          {rowOn('language', 'pack') && <div className="dtp-setting-foot"><button className="dtp-btn" onClick={() => notify('Choose a language pack (JSON)')}><Upload size={14} />Import language pack</button><small>Only the app is translated. Game data is shown as written.</small></div>}
        </section>}
        {show('rosters') && <section id="dtp-set-rosters" className="dtp-card dtp-settings-card"><h2>Rosters</h2>
          {rowOn('rosters', 'remember') && <Switch label="Remember option sections" detail="Folded option sections stay folded the next time you open a unit." checked={toggles.rememberSections} onChange={flip('rememberSections')} />}
          {rowOn('rosters', 'reopen') && <Switch label="Reopen tabs on launch" detail="Rosters open when you quit come back as tabs." checked={toggles.restoreTabs} onChange={flip('restoreTabs')} />}
        </section>}
        {show('data') && <section id="dtp-set-data" className="dtp-card dtp-settings-card"><h2>Game data</h2>
          {rowOn('data', 'checks') && <Switch label="Check for updates automatically" detail="When the app starts and every few hours while it is open." checked={toggles.autoChecks} onChange={flip('autoChecks')} />}
          {rowOn('data', 'install') && <Switch label="Advanced installation" detail="Choose which factions to install when you add game data. Off: everything is installed." checked={advancedInstall} onChange={onAdvancedInstall} />}
          {rowOn('data', 'keep') && <div className="dtp-setting-line"><span><strong>Keep previous versions</strong><small>{keep === 0 ? 'Older versions are deleted after an update.' : `Uses about ${keep * 13} MB per source.`}</small></span><Segmented label="Keep previous versions" value={keep} onChange={setKeep} options={[0, 1, 2, 3].map(v => ({ value: v, label: v === 0 ? 'Off' : String(v) }))} /></div>}
        </section>}
        {show('storage') && <section id="dtp-set-storage" className="dtp-card dtp-settings-card"><h2>Storage</h2>
          {rowOn('storage', 'folder') && <div className="dtp-setting-line"><span><strong>Data folder</strong><small className="dtp-mono">~/Library/Application Support/Battle Augur</small></span><button className="dtp-btn" onClick={() => notify('Opens the folder in Finder')}><FolderOpen size={14} />Show in Finder</button></div>}
          {rowOn('storage', 'usage') && <><div className="dtp-storage-bar" aria-label="Storage used"><i style={{ width: '62%' }} /><i style={{ width: '8%' }} /><i style={{ width: '4%' }} /></div>
          <div className="dtp-legend"><span><i />Game data 53.9 MB</span><span><i />Kept versions 12.8 MB</span><span><i />Rosters 0.4 MB</span></div></>}
        </section>}
        {show('keys') && <section id="dtp-set-keys" className="dtp-card dtp-settings-card"><KeyBindingsEditor bindings={bindings} onBindings={onBindings} /></section>}
        {/* DEC-054: Advanced holds two opt-in preferences, both off by default, as plain rows without an enclosing card
            (DEC-050 / UX-059 catalogue search focus; Separate all). The first detail names the key of the menu's Find in catalogue. */}
        {show('advanced') && <section id="dtp-set-advanced" className="dtp-settings-card dtp-settings-plain" aria-labelledby="dtp-set-advanced-title"><h2 id="dtp-set-advanced-title">Advanced</h2>
          {rowOn('advanced', 'focus') && <Switch label="Focus search when opening the catalogue" detail={`Off: Add unit opens the catalogue for browsing. Find in catalogue (${formatCombo('Mod+Shift+F')}) always focuses the search.`} checked={focusSearch} onChange={onFocusSearch} />}
          {rowOn('advanced', 'separate') && <Switch label="Enable Separate all" detail="Units with several models also offer Separate all, which gives every model its own options in one step. Off: only Separate 1." checked={separateAll} onChange={onSeparateAll} />}
        </section>}
        {show('about') && <section id="dtp-set-about" className="dtp-card dtp-settings-card"><h2>About</h2>
          <dl className="dtp-facts four"><div><dt>Version</dt><dd><button type="button" className="dtp-version" aria-label="Version 1.0.0 · desktop preview" onClick={() => { if (developer) return; versionClicks.current += 1; if (versionClicks.current >= 7) { setDeveloper(true); notify('Developer options are on'); } }}>1.0.0 · desktop preview</button></dd></div><div><dt>Engine</dt><dd>0.9.4</dd></div><div><dt>Protocol</dt><dd>12</dd></div><div><dt>SQLite</dt><dd>3.46</dd></div></dl>
          <p className="dtp-muted">Game data and rosters stay on this device.</p>
        </section>}
        {/* UX-052: Developer options appear after the unlock (DEC-022); F1b (DEC-063): they hold Show hidden entries and Hide developer options only. */}
        {developer && show('developer') && <section id="dtp-set-developer" className="dtp-card dtp-settings-card"><h2>Developer options</h2>
          <p className="dtp-muted dtp-dev-note">For checking game data. You do not need these to build rosters.</p>
          {rowOn('developer', 'hidden') && <Switch label="Show hidden entries" detail="Shows entries the game data marks as hidden, in the catalogue, Add force and option lists. They are labelled Hidden." checked={showHidden} onChange={setShowHidden} />}
          {!q && <div className="dtp-setting-line"><span><strong>Hide developer options</strong><small>Show them again with seven clicks on Version in About.</small></span><button className="dtp-btn" onClick={() => { setDeveloper(false); versionClicks.current = 0; setActive('about'); notify('Developer options are hidden'); }}>Hide</button></div>}
        </section>}
        {/* F1b (DEC-063): Debug, debug builds only; the internal tools desktop has (no performance overlay, component gallery or engine bench). Not searchable. */}
        {debugBuild && !q && <section id="dtp-set-debug" className="dtp-card dtp-settings-card"><h2>Debug</h2>
          <div className="dtp-setting-block"><strong>Feature flags</strong>
            {debugFlags.map(area => <div key={area.area} className="dtp-debug-area"><span className="dtp-debug-area-name">{area.area}</span>{area.items.map(f => <Switch key={f.id} label={f.name} detail={f.tier} checked={flags[f.id]} onChange={v => setFlags(c => ({ ...c, [f.id]: v }))} />)}</div>)}
            <div className="dtp-setting-foot"><button className="dtp-btn small" onClick={() => { setFlags(flagDefaults()); notify('Feature flags reset to defaults'); }}><RotateCcw size={13} />Reset to defaults</button></div>
          </div>
          <div className="dtp-setting-block"><strong>Engine worker</strong>
            <dl className="dtp-facts four"><div><dt>Cache</dt><dd>12 documents · 8.4 MB</dd></div><div><dt>Sessions</dt><dd>1 open</dd></div><div><dt>Heap</dt><dd>142 MB</dd></div></dl>
            <div className="dtp-setting-foot"><button className="dtp-btn small" onClick={() => notify('Engine worker restarted')}><Cpu size={13} />Restart</button></div>
          </div>
          <div className="dtp-setting-line"><span><strong>Imports at once</strong><small>For measuring installs that run together.</small></span><Segmented label="Imports at once" value={imports} onChange={setImports} options={[1, 2].map(v => ({ value: v, label: String(v) }))} /></div>
          <div className="dtp-setting-line"><span><strong>Install measurements</strong><small className="dtp-mono">Last of 10: 3 sources · 2 at once · 14.2 s</small></span><span className="dtp-debug-actions"><button className="dtp-btn small" onClick={() => notify('Measurements copied')}><Copy size={13} />Copy</button><button className="dtp-btn small" onClick={() => notify('Measurements cleared')}><Trash2 size={13} />Clear</button></span></div>
        </section>}
      </div>
    </div>
  </main>;
}

/* ---------------------------- Key bindings ---------------------------- */

function KeyBindingsEditor({ bindings, onBindings }: { bindings: KeyBindings; onBindings: (next: KeyBindings) => void }) {
  const [recording, setRecording] = useState<KeyAction | null>(null);
  const [message, setMessage] = useState('');
  const [conflict, setConflict] = useState<{ action: KeyAction; combo: string; other: KeyAction } | null>(null);
  const labelOf = (id: KeyAction) => keyActions.find(a => a.id === id)?.label ?? id;
  useEffect(() => {
    if (!recording) return;
    // Capture phase on window, so the app's own shortcuts do not fire while a binding is recorded.
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'Escape') { setRecording(null); setMessage(''); return; }
      const combo = comboFromEvent(e);
      if (!combo) return;
      if (!hasCommandModifier(combo)) { setMessage('Use ⌘ or ⌥ with a key, so typing is never captured.'); return; }
      const other = keyActions.find(a => a.id !== recording && bindings[a.id] === combo)?.id;
      if (other) setConflict({ action: recording, combo, other });
      else onBindings({ ...bindings, [recording]: combo });
      setRecording(null); setMessage('');
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [recording, bindings, onBindings]);
  const changed = keyActions.some(a => bindings[a.id] !== defaultBindings[a.id]);
  return <>
    <div className="dtp-keys-head"><h2>Key bindings</h2>{changed && <button className="dtp-btn small" onClick={() => { onBindings(defaultBindings); setConflict(null); }}><RefreshCcw size={13} />Reset all</button>}</div>
    <p className="dtp-muted">Select a binding and press the new keys. Esc cancels. Esc also closes dialogs and the roster summary; that key is fixed.</p>
    {conflict && <div className="dtp-notice warn" role="alert"><AlertTriangle size={16} /><span><strong>{formatCombo(conflict.combo)} is already used by {labelOf(conflict.other)}</strong><small>Replace it, and {labelOf(conflict.other)} has no binding until you set one.</small></span><span className="dtp-row-actions"><button className="dtp-btn small" onClick={() => { onBindings({ ...bindings, [conflict.action]: conflict.combo, [conflict.other]: '' }); setConflict(null); }}>Replace</button><button className="dtp-btn small" onClick={() => setConflict(null)}>Cancel</button></span></div>}
    {(['General', 'Roster editor'] as const).map(group => <div key={group} className="dtp-keys-group"><h3>{group}</h3><div className="dtp-rows">{keyActions.filter(a => a.group === group).map(a => <div className="dtp-collection-row" key={a.id}>
      <span><strong>{a.label}</strong>{recording === a.id && message && <small className="dtp-key-error">{message}</small>}</span>
      <span className="dtp-row-actions">
        {bindings[a.id] !== defaultBindings[a.id] && <button className="dtp-icon" aria-label={`Reset ${a.label} to ${formatCombo(defaultBindings[a.id])}`} title={`Reset to ${formatCombo(defaultBindings[a.id])}`} onClick={() => onBindings({ ...bindings, [a.id]: defaultBindings[a.id] })}><RefreshCcw size={13} /></button>}
        <button className={`dtp-key ${recording === a.id ? 'recording' : ''}`} aria-label={`${a.label}: ${bindings[a.id] ? formatCombo(bindings[a.id]) : 'no binding'}. Change binding`} onClick={() => { setRecording(recording === a.id ? null : a.id); setMessage(''); setConflict(null); }}>{recording === a.id ? 'Press keys…' : bindings[a.id] ? <kbd>{formatCombo(bindings[a.id])}</kbd> : <span className="dtp-faint">Not set</span>}</button>
      </span>
    </div>)}</div></div>)}
  </>;
}

/* ------------------------- Welcome: first run ------------------------- */

/** Right side of Welcome while there is no game data, or data but no rosters yet. */
export function WelcomeStart({ jobs, onCreate, onImport, onAddData, onOpenJobs, onInstallFile }: { jobs: WorkspaceJobs; onCreate: () => void; onImport: () => void; onAddData: () => void; onOpenJobs: () => void; onInstallFile?: () => void }) {
  // DEC-059 (R0-09): a build with no default collection fetches nothing on first run; the note points to adding a link.
  const { noPreset } = useFlowStore();
  if (jobs.sources.length) return <section className="dt-recents dt-start">
    <header><h2>Ready when you are</h2><span>{jobs.sources.map(s => s.name).join(' · ')} installed</span></header>
    <div className="dtp-empty left"><Layers3 size={22} /><strong>No rosters yet</strong><p>Your first roster takes a minute: choose a faction, a force and a points limit.</p><span className="dtp-row-actions"><button className="dtp-btn primary" onClick={onCreate}><Plus size={15} />Create your first roster</button><button className="dtp-btn" onClick={onImport}><FileUp size={15} />Import a roster</button></span></div>
  </section>;
  return <section className="dt-recents dt-start">
    {/* DEC-069 (approved 2026-11-17), local data first: the hero body and two actions, Install from a file (primary) and Add
        from a link (secondary, opens Sources › Add game data). No collection rows: the app does not point to a data source. */}
    <header><h2>Start with game data</h2><span>{NO_DATA.homeHero}</span></header>
    <span className="dtp-row-actions dt-first-run-actions"><button className="dtp-btn primary" onClick={onInstallFile} title={INSTALL_FILE.sub}><FileArchive size={15} />{INSTALL_FILE.short}</button><button className="dtp-btn" onClick={onAddData}><Link2 size={15} />{ADD_FROM_LINK}</button></span>
  </section>;
}
