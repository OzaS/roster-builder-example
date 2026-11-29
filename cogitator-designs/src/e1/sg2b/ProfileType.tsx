import { ArrowDown, ArrowDownLeft, ArrowUp, Check, ChevronDown, ChevronRight, FileText, GripVertical, PenLine, Plus, Table2, Trash2, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { KindIcon } from "../../glyphs";
import { useWindowKeys, type Mode } from "../editor/shell";
import { FIGHTER_USES, fighterColumns, fighterProfiles, lanternMarches, sgSources, type Column } from "./data";
import { keyOf, SgEditor, type Platform } from "./shell";

/**
 * SG2b-D item 3 (F1, Q10; Proposal, 2026-11-28): the page of a profile type. Its columns as an aligned table (no grid):
 * a drag handle, the key, the name from the text pack, the value type, the flags (`text`, `hidden`, `kind`), the default
 * and format rules; an Add column row; a column's menu (right-click or ⇧F10) with Move up / Move down, Rename key… and
 * Remove column…; a line saying every profile of the type is kept in step, with how many. Adding a column appends an
 * empty cell to every row; removing one that profiles fill asks first, naming the count. Drawn on Lantern Marches'
 * `fighter`, with value types set as an author would (X0 writes none).
 */
export type ProfileTypeState = "page" | "adding" | "column-menu" | "remove" | "large";
export const profileTypeStates: { id: ProfileTypeState; title: string }[] = [
  { id: "page", title: "Fighter’s page: the columns as a table" },
  { id: "adding", title: "Add column: a new row being edited" },
  { id: "column-menu", title: "A column’s menu" },
  { id: "remove", title: "Removing a column that 32 profiles fill" },
  { id: "large", title: "Large text" },
];

const TYPE_TIPS: Record<Column["type"], string> = {
  str: "Any text (the default, not written)", num: "A number", roll: "A roll like 3+", dice: "Dice like D6+1", dist: "A distance like 6\"", list: "A comma list",
};

export function ColumnRow({ column, selected, menu }: { column: Column; selected?: boolean; menu?: ReactNode }) {
  return (
    <div className={`cg-sg-colrow${selected ? " selected" : ""}`} role="row" aria-selected={selected}>
      <span className="cg-sg-grip" title="Drag to move the column (or ⌥↑ ⌥↓): every row's cells move with it"><GripVertical size={14} /></span>
      <span className="mono cg-sg-colkey" role="cell">{column.key}</span>
      <span role="cell">{column.name}</span>
      <span role="cell"><span className={`cg-sg-vtype${column.type === "str" ? " dflt" : ""}`} title={TYPE_TIPS[column.type]}>{column.type}</span></span>
      <span role="cell" className="cg-sg-flags">{column.flags?.length ? column.flags.map((f) => <span key={f} className="d-tag t3">{f}</span>) : <span className="d-muted">–</span>}</span>
      <span role="cell" className="d-muted">{column.extra ?? "–"}</span>
      {menu}
    </div>
  );
}

function ColumnMenu({ platform }: { platform: Platform }) {
  const k = (mac: string, win: string) => keyOf(platform, mac, win);
  return (
    <div className="cg-menu cg-sg-colmenu" role="menu" aria-label="column toughness">
      <p className="cg-menu-label mono">column toughness</p>
      <button type="button" role="menuitem" className="cg-menu-item"><ArrowUp size={15} />Move up<span className="cg-menu-key">⌥↑</span></button>
      <button type="button" role="menuitem" className="cg-menu-item is-hover"><ArrowDown size={15} />Move down<span className="cg-menu-key">⌥↓</span></button>
      <button type="button" role="menuitem" className="cg-menu-item"><PenLine size={15} />Rename key…<span className="cg-menu-key">F2</span></button>
      <div className="cg-menu-sep" role="separator" />
      <button type="button" role="menuitem" className="cg-menu-item danger"><Trash2 size={15} />Remove column…<span className="cg-menu-key">{k("⌘⌫", "Del")}</span></button>
      <p className="cg-menu-label cg-sg-colmenu-foot">Moving or removing changes all 32 profiles’ rows</p>
    </div>
  );
}

/** Add column: the new row in the selection tint, its fields in the table's columns, then the help and the actions. */
function NewColumnRow({ platform }: { platform: Platform }) {
  const enter = keyOf(platform, "↵", "Enter");
  return (
    <div className="cg-sg-colnew" role="group" aria-label="New column">
      <div className="cg-sg-colrow cg-sg-colrow-new">
        <span className="cg-sg-grip"><Plus size={14} /></span>
        <span className="cg-tl-field mono focus"><input defaultValue="keywords" aria-label="Key of the new column" /><span className="cg-caret" aria-hidden /></span>
        <span className="cg-tl-field"><input defaultValue="Keywords" aria-label="Name, en" /></span>
        <button type="button" className="cg-select cg-sg-typesel" aria-haspopup="listbox" title="Value type: a comma list">list<ChevronDown size={12} /></button>
        <span className="cg-sg-flags">
          <button type="button" role="checkbox" aria-checked className="cg-check" title="text: the values are text, kept in the text pack"><i><Check size={10} strokeWidth={3} /></i>text</button>
          <button type="button" role="checkbox" aria-checked={false} className="cg-check" title="hidden: not shown in rosters"><i />hidden</button>
        </span>
        <span className="d-muted">–</span>
      </div>
      <p className="cg-sg-colnew-help">Adds <span className="mono">keywords list text</span> after <span className="mono">wounds</span>: each of the 32 profiles gets an empty cell at the end of its row, and the name Keywords goes in <span className="mono">lantern-marches/text/en.dkl</span>.</p>
      <p className="cg-newrow-actions">
        <button type="button" className="d-btn sm primary">Add column<kbd>{enter}</kbd></button>
        <button type="button" className="d-btn sm">Cancel<kbd>Esc</kbd></button>
      </p>
    </div>
  );
}

function RemoveSheet({ platform }: { platform: Platform }) {
  const remove = <button key="remove" type="button" className="d-btn cg-sg-danger">Remove column<kbd>{keyOf(platform, "⌘↵", "Ctrl+Enter")}</kbd></button>;
  const cancel = <button key="cancel" type="button" className="d-btn">Cancel<kbd>Esc</kbd></button>;
  return (
    <div className={`cg-dialog cg-sg-rmsheet${platform === "mac" ? " sheet" : ""}`} role="alertdialog" aria-modal="true" aria-label="Remove the column toughness">
      <div className="cg-dialog-main">
        <span className="cg-dialog-icon warn" aria-hidden><TriangleAlert size={18} /></span>
        <div>
          <h2>Remove the column Toughness?</h2>
          <p className="cg-dialog-target">lantern-marches:fighter · toughness</p>
          <div className="cg-dialog-body">
            <p><strong>32 profiles fill it</strong>, in 5 modules. Their toughness values go with the column: the third cell of each row is removed, so the other cells stay under their columns.</p>
            <ul className="cg-dialog-list cg-sg-rmlist" aria-label="Where it changes">
              <li><FileText size={13} /><span>Common Kit <small>2 profiles</small></span></li>
              <li><FileText size={13} /><span>Ember Guild <small>10 profiles</small></span></li>
              <li><FileText size={13} /><span>Tide Compact <small>9 profiles</small></span></li>
              <li><FileText size={13} /><span>Moss Covenant <small>8 profiles</small></span></li>
              <li><FileText size={13} /><span>Ash Lodge <small>3 profiles</small></span></li>
            </ul>
            <p>No effect or condition names <span className="mono">toughness</span>. The name Toughness leaves the text pack. One undo step; 8 files change.</p>
          </div>
        </div>
      </div>
      <footer className="cg-dialog-actions">{platform === "mac" ? [cancel, remove] : [remove, cancel]}</footer>
    </div>
  );
}

export function ProfileTypePage({ state, platform }: { state: ProfileTypeState; platform: Platform }) {
  const adding = state === "adding";
  const heads = ["Move", "Skill", "Toughness", "Wounds", ...(adding ? ["Keywords"] : [])];
  return (
    <article className="d-page cg-sg-ptpage">
      <div className="d-pageicon"><Table2 size={28} /></div>
      <h1>Fighter</h1>
      <p className="d-backlinks"><ArrowDownLeft size={14} /><button type="button" className="cg-backlinks-btn" title="List every profile of this type (⇧F12)">32 profiles<kbd>⇧F12</kbd></button><span className="d-muted">in Common Kit, Ember Guild, Tide Compact, Moss Covenant and Ash Lodge</span></p>
      <dl className="d-props">
        <div><dt><KindIcon kind="profile-type" size={14} />Kind</dt><dd>Profile type<span className="d-muted"><span className="mono">lantern-marches:fighter</span></span></dd></div>
        <div><dt><FileText size={14} />Name</dt><dd>Fighter<span className="cg-lang-tag">en</span><span className="d-muted">from <span className="mono">lantern-marches/text/en.dkl</span></span></dd></div>
      </dl>
      <div className="d-blocks">
        <h2 className="d-h">Columns <span className="d-muted cg-sg-count">{adding ? 5 : 4}</span></h2>
        <p className="cg-sg-instep">Every profile of this type is kept in step: adding, removing or moving a column changes all {FIGHTER_USES.profiles} profiles’ rows with it.</p>
        <div className="cg-sg-coltable" role="table" aria-label="Columns of fighter">
          <div className="cg-sg-colrow cg-sg-colheads" role="row"><span /><span role="columnheader">Key</span><span role="columnheader">Name · en</span><span role="columnheader">Value</span><span role="columnheader">Flags</span><span role="columnheader">Default, format</span></div>
          {fighterColumns.map((c) => (
            <ColumnRow key={c.key} column={c} selected={(state === "column-menu" || state === "remove") && c.key === "toughness"}
              menu={state === "column-menu" && c.key === "toughness" ? <ColumnMenu platform={platform} /> : null} />
          ))}
          {adding ? <NewColumnRow platform={platform} /> : (
            <button type="button" className="cg-sg-addcol"><Plus size={14} />Add column<span className="d-muted">at the end; drag it where it goes</span></button>
          )}
        </div>
        <h2 className="d-h">Profiles <span className="d-muted cg-sg-count">32</span></h2>
        <div className="d-block i0 d-tableblock cg-sg-ptprev">
          <table>
            <thead><tr><th>Profile</th><th>In</th>{heads.map((h) => <th key={h} className={h === "Keywords" ? "cg-sg-newcell" : undefined}>{h}</th>)}</tr></thead>
            <tbody>
              {fighterProfiles.map((p) => (
                <tr key={p.name}><td>{p.name}</td><td className="d-muted">{p.where}</td>{p.cells.map((c, i) => <td key={i} className={`num${state === "remove" && i === 2 ? " cg-sg-gonecell" : ""}`}>{c}</td>)}{adding ? <td className="cg-sg-newcell d-muted">–</td> : null}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="d-block i0 cg-sg-fold"><ChevronRight size={13} />29 more · Show all in a table view</button>
      </div>
    </article>
  );
}

export function ProfileTypeScreen({ mode, platform = "mac", state = "page", interactive }: { mode: Mode; platform?: Platform; state?: string; interactive: boolean }) {
  const s = (profileTypeStates.some((x) => x.id === state) ? state : "page") as ProfileTypeState;
  const claim = useWindowKeys(interactive, () => undefined);
  return (
    <SgEditor mode={mode} platform={platform} large={s === "large"} interactive={interactive} onClaim={claim} sources={sgSources} listSource={lanternMarches} entry="lantern-marches:fighter"
      crumbs={<>Lantern Marches<span>/</span>Fighter</>} back="Master"
      page={<div className="d-scroll helper-collapsed"><div className="d-doc"><ProfileTypePage state={s} platform={platform} /></div></div>}
      overlay={s === "remove" ? <div className={`cg-scrim cg-tl-scrim cg-sg-scrim${platform === "windows" ? " center" : ""}`}><RemoveSheet platform={platform} /></div> : undefined} />
  );
}
