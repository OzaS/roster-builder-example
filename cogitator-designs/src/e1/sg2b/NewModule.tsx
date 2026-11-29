import { Check, CircleAlert, File, FilePen, PackagePlus, Plus, Search, X } from "lucide-react";
import { useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { KindIcon } from "../../glyphs";
import { layout } from "../../language/layout";
import { CodeView } from "../editor/code";
import { useWindowKeys, type Mode } from "../editor/shell";
import { keyFrom, keyProblem } from "../start/NewDataset";
import { emberGuild, saltReavers, sgSources, withSaltReavers } from "./data";
import { keyOf, SgEditor, type Platform } from "./shell";
import "../start/new-dataset.css";

/**
 * SG2b-D item 1 (A4, Q4; Proposal, 2026-11-28): the New module sheet. A catalogue or a library, never a second system.
 * Opens from File › New Module…, the ⌘K palette and the + on the sidebar's Sources heading; over the editor (a sheet
 * under the title row on macOS, the centred dialog with its footer band on Windows), in the New dataset sheet's look:
 * Kind (Catalogue / Library, one line each), Name (focused; the text pack's `module:` name) and Key (follows the name
 * until edited; the module key and its folder, Q4's proposal), Imports (optional: the libraries a catalogue imports;
 * for a library, the catalogues that import it), the system line, "Creates <key>/ with 2 files" and the files with what
 * each holds, Create ↵ (disabled until valid) and Cancel Esc. A key that a module or a folder already has turns Key red
 * and says which; nothing is written over. Create writes the two files and opens the new module empty (the
 * e1-editor-empty look); Edit › Undo New Module (⌘Z) removes them again, one undo step.
 */
export type ModuleKind = "catalogue" | "library";
export type NewModuleInit = { kind: ModuleKind; name: string; key?: string; taken?: "module" | "folder"; imports?: string[]; importedBy?: string[];
  /** SG2b-D round 2 (SA1b, Proposal): the key is the system's key, a hyphen and the part typed (`key` is then that part). */
  prefixed?: boolean };

/**
 * SG2b-D round 2 (SA1b, Proposal, 2026-11-28): a module's key derived from its parent's. A module never lives without its
 * system, so the Key field starts with the system's key and a hyphen, fixed and muted, and only the part after it is typed
 * (it follows the name until edited). The whole key is the header key and the folder (a module key must equal its
 * directory, `dklpo/module-dir`); other modules write `<whole key>:entry`. Only `-` joins them: `.`, `/` and `:` already
 * mean a property path, a child path and a qualified reference, and a KEY allows none of them.
 */
export const SYSTEM_KEY = "lantern-marches";
const PREFIX = `${SYSTEM_KEY}-`;

const KINDS: { id: ModuleKind; label: string; note: string }[] = [
  { id: "catalogue", label: "Catalogue", note: "A faction or list players pick. The system’s forces offer its root entries." },
  { id: "library", label: "Library", note: "A shared pool of entries, rules and profiles that catalogues import. Never picked on its own." },
];
const LIBRARIES = [
  { key: "common-kit", name: "Common Kit", note: "library · imported by all 4 catalogues now" },
  { key: "siege-works", name: "Siege Works", note: "library · imported by none" },
];
const CATALOGUES = [
  { key: "ember-guild", name: "Ember Guild" },
  { key: "tide-compact", name: "Tide Compact" },
  { key: "moss-covenant", name: "Moss Covenant" },
  { key: "ash-lodge", name: "Ash Lodge" },
];
/** Keys the dataset holds: module keys (with what they are) and folders that aren't modules. */
const TAKEN: Record<string, string> = {
  "lantern-marches": "the system Lantern Marches", "common-kit": "the library Common Kit", "siege-works": "the library Siege Works", "ember-guild": "the catalogue Ember Guild",
  "tide-compact": "the catalogue Tide Compact", "moss-covenant": "the catalogue Moss Covenant", "ash-lodge": "the catalogue Ash Lodge",
};
const FOLDERS: Record<string, string> = { test: "the test scenarios", roster: "saved rosters" };
/** SA1b, taken-prefixed: Salt Reavers was made earlier with the derived key (that state's dataset only). */
const TAKEN_PREFIXED: Record<string, string> = { ...TAKEN, [`${PREFIX}salt-reavers`]: "the catalogue Salt Reavers" };

/** The header line of the new module, as written. */
export function moduleLines(kind: ModuleKind, key: string, imports: string[]) {
  return [`${kind} ${key || "key"}`, "  revision 1", "  system lantern-marches 1", ...imports.map((k) => `  import ${k}`)];
}

function Box({ checked }: { checked: boolean }) {
  return <i>{checked ? <Check size={10} strokeWidth={3} /> : null}</i>;
}

export function NewModuleSheet({ platform, init, onCancel, onCreate }: { platform: Platform; init: NewModuleInit; onCancel: () => void; onCreate: (key: string) => void }) {
  const [kind, setKind] = useState<ModuleKind>(init.kind);
  const [name, setName] = useState(init.name);
  /* With a derived key (SA1b) this is the part after the system's key; the whole key is `full`. */
  const [part, setKey] = useState(init.key ?? keyFrom(init.name));
  const [follows, setFollows] = useState(init.key === undefined);
  const [imports, setImports] = useState<string[]>(init.imports ?? ["common-kit"]);
  const [importedBy, setImportedBy] = useState<string[]>(init.importedBy ?? []);
  const [hidden, setHidden] = useState(false);
  const prefixed = Boolean(init.prefixed);
  const key = prefixed && part !== "" ? `${PREFIX}${part}` : part;
  const takenBy = (prefixed && init.taken === "module" ? TAKEN_PREFIXED : TAKEN)[key];
  const folder = FOLDERS[key];
  const formatProblem = part !== "" ? keyProblem(part)?.replace("the dataset", "the module") : undefined;
  const problem = name.trim() === "" ? "Give the module a name." : part === "" ? "Give the module a key." : formatProblem ?? (takenBy ? `The key ${key} is taken.` : folder ? `The dataset has a folder ${key}/.` : undefined);
  const canCreate = problem === undefined;
  const files: [string, string][] = [
    [`${key || "key"}/module.dkl`, `the header: ${kind}, system${imports.length && kind === "catalogue" ? `, ${imports.length} import${imports.length > 1 ? "s" : ""}` : ""}`],
    [`${key || "key"}/text/en.dkl`, "the name, in the en text pack"],
  ];
  const changed = kind === "library" ? importedBy.map((k) => [`${k}/module.dkl`, `adds import ${key || "key"}`] as [string, string]) : [];
  const onKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onCancel(); }
    else if (event.key === "Enter" && (event.target as HTMLElement).tagName === "INPUT") { event.preventDefault(); event.stopPropagation(); if (canCreate) onCreate(key); }
  };
  const toggle = (list: string[], set: (v: string[]) => void, k: string) => set(list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);
  const enter = keyOf(platform, "↵", "Enter");
  const create = <button key="create" type="button" className="d-btn primary" disabled={!canCreate} title={canCreate ? `Write ${files.length + changed.length} files and open ${name.trim()}` : problem} onClick={() => onCreate(key)}>Create<kbd>{enter}</kbd></button>;
  const cancel = <button key="cancel" type="button" className="d-btn" onClick={onCancel} title="Close without writing anything">Cancel<kbd>Esc</kbd></button>;
  const bad = Boolean(formatProblem || takenBy || folder);
  return (
    <div className={`cg-dialog e1s-new cg-sg-new${platform === "mac" ? " sheet" : ""}`} role="dialog" aria-modal="true" aria-label="New module" onKeyDown={onKey}>
      <div className="cg-dialog-main">
        <span className="cg-dialog-icon info" aria-hidden><PackagePlus size={18} /></span>
        <div>
          <h2>New module</h2>
          <p className="cg-dialog-target">in Lantern Marches · {platform === "mac" ? "~/Datasets/lantern-marches/" : "C:\\Users\\you\\Datasets\\lantern-marches\\"}</p>
          <div className="cg-dialog-body">
            <section className="e1s-new-sec">
              <span className="e1s-new-h">Kind</span>
              <span className="cg-radios" role="radiogroup" aria-label="Kind">
                {KINDS.map((k) => (
                  <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} className="cg-radio" onClick={() => setKind(k.id)}><i /><span>{k.label}</span><small>{k.note}</small></button>
                ))}
              </span>
            </section>
            <section className="e1s-new-sec">
              <div className={`e1s-new-grid${prefixed ? " cg-sg-one" : ""}`}>
                <label><span>Name</span><span className="cg-tl-field focus"><input value={name} aria-label="Name" onChange={(event) => { setName(event.target.value); if (follows) setKey(keyFrom(event.target.value)); }} /></span></label>
                {prefixed ? null : <label><span>Key</span><span className={`cg-tl-field mono${bad ? " bad" : ""}`}><input value={key} aria-label="Key" spellCheck={false} onChange={(event) => { setKey(event.target.value); setFollows(false); }} /></span></label>}
              </div>
              {prefixed ? (
                <label className="cg-sg-keyrow"><span>Key <span className="cg-sg-opt">the system’s key, then this module’s part</span></span>
                  <span className={`cg-tl-field mono${bad ? " bad" : ""}`} title={`${PREFIX} comes from the system Lantern Marches and can’t be edited here`}>
                    <span className="cg-tl-prefix" aria-hidden>{PREFIX}</span>
                    <input value={part} aria-label={`Key, after ${PREFIX}`} spellCheck={false} onChange={(event) => { setKey(event.target.value); setFollows(false); }} />
                  </span>
                </label>
              ) : null}
              {formatProblem ? <p className="e1s-new-bad"><CircleAlert size={13} /><span>{formatProblem}</span></p>
                : takenBy ? <p className="e1s-new-bad"><CircleAlert size={13} /><span><span className="mono">{key}</span> is taken: {takenBy} has that key. {prefixed ? <>Change the part after <span className="mono">{PREFIX}</span></> : "Choose another key"}; nothing is written over.</span></p>
                : folder ? <p className="e1s-new-bad"><CircleAlert size={13} /><span>The dataset already has a folder <span className="mono">{key}/</span> ({folder}). Choose another key; nothing is written over.</span></p>
                : prefixed ? <p className="cg-sg-line">The whole key names the module and its folder; other modules write <span className="mono">{key || `${PREFIX}…`}:entry</span> (its own pages just <span className="mono">entry</span>).</p>
                : <p className="cg-sg-line">The key names the module and its folder; other modules write <span className="mono">{key || "key"}:entry</span>.</p>}
            </section>
            <section className="e1s-new-sec">
              {kind === "catalogue" ? (
                <>
                  <span className="e1s-new-h">Imports <span className="cg-sg-opt">optional</span></span>
                  <div className="cg-sg-checks" role="group" aria-label="Libraries it imports">
                    {LIBRARIES.map((l) => (
                      <button key={l.key} type="button" role="checkbox" aria-checked={imports.includes(l.key)} className="cg-check" onClick={() => toggle(imports, setImports, l.key)}>
                        <Box checked={imports.includes(l.key)} /><span>{l.name}</span><small className="mono">{l.key}</small><small>{l.note}</small>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <span className="e1s-new-h">Imported by <span className="cg-sg-opt">optional</span></span>
                  <div className="cg-sg-checks" role="group" aria-label="Catalogues that import it">
                    {CATALOGUES.map((c) => (
                      <button key={c.key} type="button" role="checkbox" aria-checked={importedBy.includes(c.key)} className="cg-check" onClick={() => toggle(importedBy, setImportedBy, c.key)}>
                        <Box checked={importedBy.includes(c.key)} /><span>{c.name}</span><small className="mono">{c.key}</small><small>{importedBy.includes(c.key) ? `adds import ${key || "key"} to its header` : "catalogue"}</small>
                      </button>
                    ))}
                  </div>
                </>
              )}
              <p className="cg-sg-line">System <span className="cg-sg-sys"><KindIcon kind="system" size={13} />Lantern Marches</span> revision 1: the dataset’s one system, written in the header.</p>
            </section>
            <section className="e1s-new-sec">
              {canCreate ? (
                <>
                  <p className="e1s-new-sum">Creates <span className="mono">{key}/</span> with 2 files{changed.length ? <>, changes {changed.length}</> : null}<button type="button" className="e1s-new-link" aria-expanded={!hidden} onClick={() => setHidden(!hidden)}>{hidden ? "Show files" : "Hide files"}</button></p>
                  {hidden ? null : (
                    <ul className={`cg-dialog-list e1s-new-files cg-sg-files${prefixed ? " cg-sg-longpaths" : ""}`} aria-label="Files Create writes">
                      {files.map(([path, note]) => <li key={path}><File size={13} /><span>{path}</span><small>{note}</small></li>)}
                      {changed.map(([path, note]) => <li key={path} className="cg-sg-changed"><FilePen size={13} /><span>{path}</span><small>{note}</small></li>)}
                    </ul>
                  )}
                </>
              ) : <p className="e1s-new-sum cg-sg-why">{problem} Create stays off until it is fixed.</p>}
            </section>
          </div>
        </div>
      </div>
      <footer className="cg-dialog-actions">{platform === "mac" ? [cancel, create] : [create, cancel]}</footer>
    </div>
  );
}

/** The File menu (the menu bar's, drawn in the window as the other screens draw menus) with New Module… after New Dataset…. */
function FileMenu({ platform }: { platform: Platform }) {
  const k = (mac: string, win: string) => keyOf(platform, mac, win);
  return (
    <div className="cg-menu cg-sg-appmenu" role="menu" aria-label="File menu">
      <p className="cg-menu-label">File (the menu bar’s menu, drawn here)</p>
      <button type="button" role="menuitem" className="cg-menu-item">New Dataset…<span className="cg-menu-key">{k("⇧⌘N", "Ctrl+Shift+N")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item sel cg-sg-new-item">New Module…<span className="cg-menu-key">a catalogue or a library</span></button>
      <div className="cg-menu-sep" role="separator" />
      <button type="button" role="menuitem" className="cg-menu-item">Open Folder…<span className="cg-menu-key">{k("⌘O", "Ctrl+O")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item">Open File…<span className="cg-menu-key">{k("⇧⌘O", "Ctrl+Shift+O")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item">Open the Sample Dataset</button>
      <button type="button" role="menuitem" className="cg-menu-item">Convert from XML Data…</button>
      <div className="cg-menu-sep" role="separator" />
      <button type="button" role="menuitem" className="cg-menu-item">Save<span className="cg-menu-key">{k("⌘S", "Ctrl+S")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item">Save All<span className="cg-menu-key">{k("⌥⌘S", "Ctrl+Alt+S")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item">Export…<span className="cg-menu-key">{k("⇧⌘E", "Ctrl+Shift+E")}</span></button>
      <div className="cg-menu-sep" role="separator" />
      <button type="button" role="menuitem" className="cg-menu-item">Close Dataset<span className="cg-menu-key">{k("⇧⌘W", "Ctrl+Shift+W")}</span></button>
    </div>
  );
}

/** The Edit menu after Create: the one undo step names what it undoes. */
function EditMenu({ platform }: { platform: Platform }) {
  const k = (mac: string, win: string) => keyOf(platform, mac, win);
  return (
    <div className="cg-menu cg-sg-appmenu cg-sg-editmenu" role="menu" aria-label="Edit menu">
      <p className="cg-menu-label">Edit (the menu bar’s menu, drawn here)</p>
      <button type="button" role="menuitem" className="cg-menu-item sel cg-sg-new-item" title="Removes salt-reavers/module.dkl and salt-reavers/text/en.dkl again">Undo New Module<span className="cg-menu-key">{k("⌘Z", "Ctrl+Z")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item" disabled title="Nothing to redo">Redo<span className="cg-menu-key">{k("⇧⌘Z", "Ctrl+Y")}</span></button>
      <div className="cg-menu-sep" role="separator" />
      <button type="button" role="menuitem" className="cg-menu-item" disabled>Cut<span className="cg-menu-key">{k("⌘X", "Ctrl+X")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item" disabled>Copy<span className="cg-menu-key">{k("⌘C", "Ctrl+C")}</span></button>
      <button type="button" role="menuitem" className="cg-menu-item" disabled>Paste<span className="cg-menu-key">{k("⌘V", "Ctrl+V")}</span></button>
    </div>
  );
}

/** The new module's empty list (the e1-editor-empty look): it says so and offers New entry. */
function EmptyList({ platform }: { platform: Platform }) {
  return (
    <section className="d-src" aria-label="Salt Reavers entries">
      <div className="d-src-in" style={{ width: layout.sourceList }}>
        <header className="d-src-head"><KindIcon kind="system" size={15} /><strong>Salt Reavers</strong><span className="d-muted">0</span><span className="d-layer">new</span><span className="d-spacer" /><button type="button" className="d-icon" aria-label="Close Salt Reavers"><X size={15} /></button></header>
        <div className="d-src-tools"><label className="d-filter"><Search size={13} /><input placeholder="Filter Salt Reavers" aria-label="Filter Salt Reavers" disabled title="Nothing to filter yet" /></label></div>
        <div className="d-rows">
          <div className="cg-listempty">
            <p><strong>No entries yet</strong></p>
            <p className="d-muted">Salt Reavers is an empty catalogue. Add a unit, a model or an upgrade; each becomes a page.</p>
            <button type="button" className="d-btn sm primary"><Plus size={13} />New entry<kbd>{keyOf(platform, "⌘N", "Ctrl+N")}</kbd></button>
          </div>
        </div>
        <footer className="d-src-foot"><kbd>{keyOf(platform, "⌘N", "Ctrl+N")}</kbd> new entry <span className="d-spacer" />Grouped by kind</footer>
      </div>
    </section>
  );
}

/** The page area of the new, empty module: the module text so far (the e1-editor-empty look) and where it stands. */
function EmptyModulePage() {
  return (
    <div className="d-scroll">
      <div className="cg-pageempty">
        <KindIcon kind="system" size={26} />
        <h2>Salt Reavers has no entries</h2>
        <p>Its pages appear here once it has entries. The module so far:</p>
        <div className="cg-ib-code"><CodeView lines={moduleLines("catalogue", "salt-reavers", ["common-kit"])} label="salt-reavers/module.dkl" compact /></div>
        <p className="d-muted">salt-reavers/module.dkl · fmt clean · imports Common Kit · the name “Salt Reavers” in salt-reavers/text/en.dkl</p>
      </div>
    </div>
  );
}

/** Ember Guild's Forge Master page under the sheet and the menus (quiet, as the other screens' backgrounds). */
function BackgroundPage() {
  return (
    <div className="d-scroll helper-collapsed">
      <div className="d-doc">
        <article className="d-page">
          <div className="d-pageicon"><KindIcon kind="unit" size={28} /></div>
          <h1>Forge Master</h1>
          <dl className="d-props">
            <div><dt><KindIcon kind="unit" size={14} />Kind</dt><dd>Unit<span className="d-muted"><span className="mono">ember-guild:forge-master</span></span></dd></div>
            <div><dt><KindIcon kind="category" size={14} />Categories</dt><dd><span className="d-tag t1">infantry</span></dd></div>
            <div><dt><KindIcon kind="cost-type" size={14} />Cost</dt><dd><strong className="num">80 pts</strong><span className="d-muted">1 cmd</span></dd></div>
          </dl>
          <div className="d-blocks">
            <h2 className="d-h">Rules</h2>
            <div className="d-block i0"><span className="d-tog-space" /><span className="d-kw">use</span><span className="d-mention">Rally</span></div>
            <div className="d-block i0"><span className="d-tog-space" /><span className="d-kw">use</span><span className="d-mention">Forge Oath</span></div>
            <h2 className="d-h">Models</h2>
            <div className="d-block i0"><span className="d-tog-space" /><span className="d-kw">model</span><strong>Master</strong><span className="d-muted">1 model</span></div>
            <div className="d-block i1"><span className="d-tog-space" /><span className="d-kw">use</span><span className="d-mention">Great Blade</span><span className="d-muted">1 · 5 pts</span></div>
            <div className="d-block i1"><span className="d-tog-space" /><span className="d-kw">use</span><span className="d-mention">Signal Horn</span><span className="d-muted">5 pts</span></div>
          </div>
        </article>
      </div>
    </div>
  );
}

export type NewModuleState = "opens" | "opens-palette" | "sheet" | "library" | "taken" | "taken-folder" | "created" | "undo" | "large" | "narrow" | "sheet-prefixed" | "taken-prefixed";
export const newModuleStates: { id: NewModuleState; title: string }[] = [
  { id: "opens", title: "File › New Module… and the sidebar’s +" },
  { id: "opens-palette", title: "⌘K: “module” finds New Module…" },
  { id: "sheet", title: "Sheet: a catalogue, its imports, the files" },
  { id: "library", title: "Sheet: a library and the catalogues that import it" },
  { id: "taken", title: "Sheet: a module has the key" },
  { id: "taken-folder", title: "Sheet: a folder has the key" },
  { id: "created", title: "Created: the new module open, empty" },
  { id: "undo", title: "Edit › Undo New Module" },
  { id: "large", title: "Sheet: large text" },
  { id: "narrow", title: "Sheet at the 960 px minimum window" },
  { id: "sheet-prefixed", title: "Round 2 (SA1b): the key derived from the system’s key" },
  { id: "taken-prefixed", title: "Round 2 (SA1b): a derived key a module has" },
];

const INITS: Partial<Record<NewModuleState, NewModuleInit>> = {
  sheet: { kind: "catalogue", name: "Salt Reavers" },
  library: { kind: "library", name: "Beast Lore", importedBy: ["ember-guild", "moss-covenant"] },
  taken: { kind: "catalogue", name: "Tide Compact" },
  "taken-folder": { kind: "catalogue", name: "Test" },
  large: { kind: "catalogue", name: "Salt Reavers" },
  narrow: { kind: "catalogue", name: "Salt Reavers" },
  "sheet-prefixed": { kind: "catalogue", name: "Salt Reavers", prefixed: true },
  "taken-prefixed": { kind: "catalogue", name: "Salt Reavers", prefixed: true, taken: "module" },
};
/** taken-prefixed: Salt Reavers was made earlier with the derived key, so the dataset lists it. */
const withPrefixedSaltReavers = withSaltReavers.map((src) => (src === saltReavers ? { ...saltReavers, id: `${PREFIX}salt-reavers`, tag: undefined } : src));

export function NewModuleScreen({ mode, platform = "mac", state = "sheet", interactive }: { mode: Mode; platform?: Platform; state?: string; interactive: boolean }) {
  const s = (newModuleStates.some((x) => x.id === state) ? state : "sheet") as NewModuleState;
  const [sheet, setSheet] = useState<NewModuleInit | null>(INITS[s] ?? null);
  const [created, setCreated] = useState(s === "created" || s === "undo");
  const claim = useWindowKeys(interactive, (event) => { if (event.key === "Escape") setSheet(null); });
  const k = (mac: string, win: string) => keyOf(platform, mac, win);

  const palette: ReactNode = s === "opens-palette" && !sheet ? (
    <div className="cg-scrim cg-tl-scrim cg-sg-scrim">
      <div className="cg-palette cg-ed-palette cg-sg-palette" role="dialog" aria-label="Go to an entry or run a command">
        <div className="cg-pal-input"><Search size={16} /><input defaultValue="module" aria-label="Entries and commands" readOnly={!interactive} /><span className="cg-pal-scope">All</span><kbd>Esc</kbd></div>
        <div className="cg-pal-body" role="listbox" aria-label="Results">
          <div className="cg-pal-group">Commands</div>
          <button type="button" role="option" aria-selected className="cg-pal-row selected" onClick={() => setSheet({ kind: "catalogue", name: "" })}><PackagePlus size={15} /><strong>New <mark>Module</mark>…</strong><span className="mono">a catalogue or a library</span><span className="cg-pal-end"><kbd>{k("↵", "Enter")}</kbd></span></button>
          <div className="cg-pal-group">Search</div>
          <button type="button" role="option" aria-selected={false} className="cg-pal-row"><Search size={15} /><strong>Search the dataset for “module”</strong><span className="cg-pal-end"><kbd>{k("⇧⌘F", "Ctrl+Shift+F")}</kbd></span></button>
        </div>
        <div className="cg-pal-foot"><kbd>↑</kbd><kbd>↓</kbd><span>move</span><kbd>{k("↵", "Enter")}</kbd><span>open or run</span><kbd>Esc</kbd><span>close</span></div>
      </div>
    </div>
  ) : null;

  const overlay = sheet ? (
    <div className={`cg-scrim cg-tl-scrim cg-sg-scrim${platform === "windows" ? " center" : ""}`}>
      <NewModuleSheet key={`${s}-${platform}`} platform={platform} init={sheet} onCancel={() => setSheet(null)} onCreate={() => { setSheet(null); setCreated(true); }} />
    </div>
  ) : palette;

  if (created) {
    return (
      <SgEditor mode={mode} platform={platform} interactive={interactive} onClaim={claim} sources={withSaltReavers} listSource={saltReavers} list={<EmptyList platform={platform} />} entry="salt-reavers:"
        crumbs={<>Salt Reavers</>} back="Forge Master" status={<span className="d-muted">Created just now</span>} tools={false}
        page={<EmptyModulePage />} menu={s === "undo" ? <EditMenu platform={platform} /> : null}
        toast={s === "created" ? <div className="e1s-toast cg-tl-toast" role="status"><span>Created Salt Reavers: 2 files</span><button type="button" onClick={() => setCreated(false)}>Undo <kbd>{k("⌘Z", "Ctrl+Z")}</kbd></button></div> : null} />
    );
  }
  return (
    <SgEditor mode={mode} platform={platform} large={s === "large"} width={s === "narrow" ? layout.windowMin : undefined} interactive={interactive} onClaim={claim}
      sources={s === "taken-prefixed" ? withPrefixedSaltReavers : sgSources} listSource={s === "narrow" ? undefined : emberGuild} list={s === "narrow" ? null : undefined} entry="ember-guild:forge-master"
      crumbs={<>Ember Guild<span>/</span>Forge Master</>} back="Levy Band" page={<BackgroundPage />}
      newModule={s === "opens" ? { hover: true } : {}} menu={s === "opens" ? <FileMenu platform={platform} /> : null} overlay={overlay} />
  );
}
