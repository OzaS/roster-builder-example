import { ArrowDownLeft, Check, ChevronRight, FileText, Files, Hash, Import, Plus, Search, Table2, X } from "lucide-react";
import type { ReactNode } from "react";
import { DiagIcon, KindIcon } from "../../glyphs";
import { useWindowKeys, type Mode } from "../editor/shell";
import { emberGuild, importChoices, sgSources } from "./data";
import { RefPicker } from "./picker";
import { keyOf, SgEditor, type Platform } from "./shell";

/**
 * SG2b-D item 2 (A5; Proposal, 2026-11-28): a module's own page shows its header facts as a properties block, like an
 * entry page's: Kind and key, Name (the text pack's `module:`), System (the system it belongs to and the revision it
 * declares), Revision, Imports (each imported module with `roots` when it has it; Add import… and a remove per row),
 * the files. Under it the module's root entries, and the top level's `/` (Profile type and Root use among its rows).
 * Drawn on Ember Guild of the Lantern Marches dataset.
 */
export type ModulePageState = "page" | "add-import" | "import-added" | "remove-import" | "top-slash" | "root-use" | "large";
export const modulePageStates: { id: ModulePageState; title: string }[] = [
  { id: "page", title: "Ember Guild’s page: the header facts" },
  { id: "add-import", title: "Add import…: the dataset’s libraries and catalogues" },
  { id: "import-added", title: "Siege Works imported, unsaved" },
  { id: "remove-import", title: "Removing an import that references use" },
  { id: "top-slash", title: "The top level’s / menu: Profile type, Root use" },
  { id: "root-use", title: "Root use…: the picker at the top level" },
  { id: "large", title: "Large text" },
];

const ROOTS: [string, string][] = [["Forge Master", "commander"], ["Levy Band", "core"], ["Hearth Wardens", "core"], ["Shield Line", "core"], ["Sellsword Band", "core"], ["Scout Riders", "scout"]];

/** The top level's `/` menu: the declarations a module file takes (`TOP` in page-templates.ts), Root use and Profile type added. */
const TOP_ITEMS: { kind: Parameters<typeof KindIcon>[0]["kind"] | "use"; name: string; syntax: string; added?: boolean }[] = [
  { kind: "use", name: "Root use", syntax: "root use ref", added: true },
  { kind: "unit", name: "Unit", syntax: "unit key" },
  { kind: "upgrade", name: "Upgrade", syntax: "upgrade key" },
  { kind: "model", name: "Model", syntax: "model key" },
  { kind: "group", name: "Group", syntax: "group key" },
  { kind: "category", name: "Category", syntax: "category key" },
  { kind: "force", name: "Force", syntax: "force key" },
  { kind: "rule", name: "Rule", syntax: "rule key" },
  { kind: "profile-type", name: "Profile", syntax: "profile key: type | values" },
  { kind: "catalogue", name: "Info group", syntax: "infogroup key" },
  { kind: "cost-type", name: "Cost type", syntax: "cost-type key" },
  { kind: "profile-type", name: "Profile type", syntax: "profile-type key", added: true },
];

export function TopSlashMenu({ selected, file = "ember-guild/module.dkl" }: { selected: string; file?: string }) {
  return (
    <div className="d-slashmenu cg-pe-slashmenu cg-sg-topmenu" role="menu" aria-label="Insert at the top level">
      <p>Top level of <span className="mono">{file}</span></p>
      {TOP_ITEMS.map((item) => (
        <button type="button" role="menuitem" key={item.name} className={item.name === selected ? "sel" : ""}>
          {item.kind === "use" ? <Import size={15} /> : <KindIcon kind={item.kind} size={15} />}
          <span><strong>{item.name}</strong><small className="mono">{item.syntax}</small></span>
          {item.added ? <em className="cg-sg-newtag" title="Added by this proposal">new</em> : null}
          {item.name === selected ? <kbd>↵</kbd> : null}
        </button>
      ))}
    </div>
  );
}

/** The Add import… picker: the dataset's modules this one may import, libraries first; what can't be imported says why. */
function ImportPicker({ platform }: { platform: Platform }) {
  const enter = keyOf(platform, "↵", "Enter");
  const groups: [string, typeof importChoices][] = [["Libraries", importChoices.filter((c) => c.kind === "library")], ["Catalogues", importChoices.filter((c) => c.kind === "catalogue")]];
  return (
    <div className="cg-menu wide cg-sg-imppick" role="dialog" aria-label="Add import">
      <div className="cg-sg-imppick-in"><Search size={14} /><input defaultValue="" placeholder="Filter modules" aria-label="Filter modules" /></div>
      {groups.map(([label, rows]) => (
        <div key={label} role="group" aria-label={label}>
          <p className="cg-menu-label section">{label}</p>
          {rows.map((c) => (
            <button key={c.key} type="button" role="menuitem" className={`cg-menu-item two${c.key === "siege-works" ? " selected" : ""}`} disabled={c.state !== undefined}
              title={c.state === "imported" ? "Ember Guild imports it already" : c.state === "cycle" ? "Ash Lodge imports Ember Guild with its roots: importing it back makes a cycle, which the closure ignores" : `Adds import ${c.key} to the header`}>
              <KindIcon kind="catalogue" size={15} />
              <span><span><strong>{c.name}</strong> <span className="mono">{c.key}</span></span><small>{c.kind} · {c.note}</small></span>
              {c.state === "imported" ? <span className="cg-menu-key"><Check size={13} /> imported</span> : c.key === "siege-works" ? <span className="cg-menu-key">{enter}</span> : null}
            </button>
          ))}
        </div>
      ))}
      <p className="cg-menu-label cg-sg-imppick-foot">{enter} adds <span className="mono">import siege-works</span> · {keyOf(platform, "⌥↵", "Alt+Enter")} with roots</p>
    </div>
  );
}

/** One import of the header: the module as a mention, what it is, roots (its root entries offered here too), remove on hover. */
export function ImportRow({ name, kind, roots, hover, added, children }: { name: string; kind: string; roots?: boolean; hover?: boolean; added?: boolean; children?: ReactNode }) {
  return (
    <span className={`cg-sg-imp${hover ? " is-hover" : ""}${added ? " cg-sg-added" : ""}`}>
      <span className="d-mention">{name}</span><span className="d-muted">{kind}</span>
      <button type="button" role="checkbox" aria-checked={Boolean(roots)} className="cg-check cg-sg-roots" title="roots: its root entries are offered in this catalogue’s forces too (import … roots)"><i>{roots ? <Check size={10} strokeWidth={3} /> : null}</i>roots</button>
      <button type="button" className="d-icon sm cg-sg-imp-x" aria-label={`Remove the import of ${name}`} title={`Remove import (the line import ${name.toLowerCase().replace(/\s+/g, "-")})`}><X size={13} /></button>
      {children}
    </span>
  );
}

function RemoveConfirm({ platform }: { platform: Platform }) {
  return (
    <div className="cg-menu wide cg-sg-confirm" role="alertdialog" aria-label="Remove the import of Common Kit">
      <div className="cg-sg-confirm-in">
        <DiagIcon kind="error" size={14} />
        <p><strong>Remove import common-kit?</strong> 17 references in Ember Guild name <span className="mono">common-kit:</span> (Great Blade, Spear, Wargear and 14 more). Without the import they resolve to nothing: 17 errors.</p>
      </div>
      <p className="cg-sg-confirm-actions">
        <button type="button" className="d-btn sm">Show them<kbd>⇧F12</kbd></button>
        <span className="d-spacer" />
        <button type="button" className="d-btn sm">Cancel<kbd>Esc</kbd></button>
        <button type="button" className="d-btn sm cg-sg-danger">Remove import<kbd>{keyOf(platform, "⌘⌫", "Ctrl+Del")}</kbd></button>
      </p>
    </div>
  );
}

export function ModulePage({ state, platform }: { state: ModulePageState; platform: Platform }) {
  const added = state === "import-added" || state === "root-use";
  /* With the top level's menu or the picker open, the root entries fold to their first three so both fit the window. */
  const inserting = state === "top-slash" || state === "root-use";
  const roots = inserting ? [] : ROOTS;
  return (
    <article className="d-page cg-sg-modpage">
      <div className="d-pageicon"><KindIcon kind="system" size={28} /></div>
      <h1>Ember Guild</h1>
      <p className="d-backlinks"><ArrowDownLeft size={14} /><span className="d-muted">Imported by</span><span className="d-mention">Ash Lodge</span><span className="d-muted">with roots</span></p>
      <dl className="d-props cg-sg-facts">
        <div><dt><KindIcon kind="catalogue" size={14} />Kind</dt><dd>Catalogue<span className="d-muted"><span className="mono">ember-guild</span></span></dd></div>
        <div><dt><FileText size={14} />Name</dt><dd>Ember Guild<span className="cg-lang-tag">en</span><span className="d-muted">from <span className="mono">ember-guild/text/en.dkl</span></span></dd></div>
        <div><dt><KindIcon kind="system" size={14} />System</dt><dd><span className="d-mention">Lantern Marches</span><span>revision <strong className="num">1</strong></span><span className="d-muted">the system is at revision 1</span></dd></div>
        <div><dt><Hash size={14} />Revision</dt><dd><strong className="num">1</strong><span className="d-muted">this module’s own</span></dd></div>
        <div className="cg-sg-imports"><dt><Import size={14} />Imports</dt>
          <dd>
            <ImportRow name="Common Kit" kind="library" hover={state === "remove-import"}>{state === "remove-import" ? <RemoveConfirm platform={platform} /> : null}</ImportRow>
            {added ? <ImportRow name="Siege Works" kind="library" added /> : null}
            <span className="cg-sg-addimp-at">
              <button type="button" className={`cg-linkbtn cg-sg-addimp${state === "add-import" ? " is-open" : ""}`} aria-haspopup="dialog" aria-expanded={state === "add-import"}><Plus size={13} />Add import…</button>
              {state === "add-import" ? <ImportPicker platform={platform} /> : null}
            </span>
          </dd>
        </div>
        <div><dt><Files size={14} />Files</dt><dd><span className="mono">module.dkl</span><span className="mono">entries.dkl</span><span className="mono">text/en.dkl</span></dd></div>
      </dl>
      <div className="d-blocks">
        <h2 className="d-h">Root entries <span className="d-muted cg-sg-count">11</span></h2>
        {roots.map(([name, cat]) => (
          <div key={name} className="d-block i0"><span className="d-tog-space" /><span className="d-kw">root use</span><span className="d-mention">{name}</span><span className="d-muted">primary</span><span className="d-tag t1">{cat}</span></div>
        ))}
        <button type="button" className="d-block i0 cg-sg-fold"><ChevronRight size={13} />{roots.length ? `${11 - roots.length} more root entries` : "11 root entries"}</button>
        {state === "root-use" ? (
          <div className="d-block i0 cg-sg-rootnew"><span className="d-tog-space" /><span className="d-kw">root use</span><span className="d-placeholder">choosing what to link…</span></div>
        ) : null}
        <div className="cg-sg-slash-at">
          <div className="d-block i0 typing cg-firstblock">
            <span className="d-tog-space" />
            <span className="d-slashbtn"><span className="d-slash">/</span>{state === "top-slash" ? <span className="d-caret" /> : null}<span className="d-placeholder">Type / to add at the top level: a root use, a unit, a rule, a profile type…</span></span>
          </div>
          {state === "top-slash" ? <TopSlashMenu selected="Profile type" /> : null}
          {state === "root-use" ? (
            <RefPicker platform={platform} verb="root use" className="cg-sg-picker-at" where={<>Top level of <span className="mono">ember-guild/module.dkl</span>: entries a force can offer</>}
              query="crew" selected="siege-works:siege-crew"
              groups={[
                { module: "Siege Works", role: "imported library (unsaved)", rows: [{ name: "Siege Crew", kind: "unit", written: "siege-works:siege-crew", end: "45 pts" }] },
                { module: "Common Kit", role: "imported library", rows: [{ name: "Sellsword Band", kind: "unit", written: "common-kit:sellsword-band", note: "a root entry here already", off: "Ember Guild offers it already (root use common-kit:sellsword-band)", end: "45 pts" }] },
              ]}
              as={{ placeholder: "siege-crew" }} writes="root use siege-works:siege-crew" />
          ) : null}
        </div>
        {inserting ? null : <h2 className="d-h">Declared here</h2>}
        {inserting ? null : <p className="cg-sg-declared"><KindIcon kind="unit" size={14} />7 units<KindIcon kind="upgrade" size={14} />2 upgrades<KindIcon kind="rule" size={14} />2 rules<Table2 size={14} />1 profile<span className="d-muted">in the list beside this page</span></p>}
      </div>
    </article>
  );
}

export function ModulePageScreen({ mode, platform = "mac", state = "page", interactive }: { mode: Mode; platform?: Platform; state?: string; interactive: boolean }) {
  const s = (modulePageStates.some((x) => x.id === state) ? state : "page") as ModulePageState;
  const claim = useWindowKeys(interactive, () => undefined);
  const unsaved = s === "import-added" || s === "root-use";
  return (
    <SgEditor mode={mode} platform={platform} large={s === "large"} interactive={interactive} onClaim={claim} sources={sgSources} listSource={emberGuild} entry="ember-guild:"
      crumbs={<>Ember Guild<span>/</span>Module</>} back="Forge Master" status={unsaved ? <span className="d-muted">Edited just now</span> : null}
      foot={unsaved ? <><span className="d-dot cg-dot-warn" />Unsaved · 1 file</> : undefined}
      page={<div className="d-scroll helper-collapsed"><div className="d-doc"><ModulePage state={s} platform={platform} /></div></div>} />
  );
}

