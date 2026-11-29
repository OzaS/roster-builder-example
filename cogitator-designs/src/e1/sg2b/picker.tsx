import { ChevronRight, CircleAlert, Link2, Search } from "lucide-react";
import type { ReactNode } from "react";
import { KindIcon } from "../../glyphs";
import type { Kind } from "../../sample";
import type { Platform } from "./shell";

/**
 * SG2b-D item 4 (G2; Proposal, 2026-11-28): the reference picker. Opens from the `/` menu's Use row (in a block: `use`;
 * at the top level: `root use`) and lists what may be linked there: the entries and rules in scope (this module, the
 * system, the imported modules), searched by name and key, grouped by module, each with its name from the text pack,
 * its key as it will be written (qualified `module:key` when it is from another module) and its cost. Matches in a
 * module that isn't imported fold into one line that offers the import. The key the link takes is the target's last
 * segment; "as" gives it another (`use … as k`), and is asked for when the block already has that key.
 */
export type PickRow = { name: string; kind: Kind | "profile"; written: string; end?: string; note?: string; off?: string };
export type PickGroup = { module: string; role: string; rows: PickRow[] };

const icon = (kind: PickRow["kind"]) => <KindIcon kind={kind === "profile" ? "profile-type" : kind} size={15} />;

/** One result row: the kind icon, the name (the matched part bold), the key as written, then the cost or a note. */
export function PickRowView({ row, query, selected, interactive = true }: { row: PickRow; query: string; selected?: boolean; interactive?: boolean }) {
  const at = query ? row.name.toLowerCase().indexOf(query.toLowerCase()) : -1;
  const name = at >= 0 ? <>{row.name.slice(0, at)}<mark>{row.name.slice(at, at + query.length)}</mark>{row.name.slice(at + query.length)}</> : row.name;
  return (
    <button type="button" role="option" aria-selected={selected} className={`cg-pal-row cg-sg-pick-row${selected ? " selected" : ""}${row.off ? " is-off" : ""}`} tabIndex={interactive ? 0 : -1} title={row.off}>
      {icon(row.kind)}<strong>{name}</strong><span className="mono">{row.written}</span>
      <span className="cg-pal-end">{row.note ? <span className="cg-sg-pick-note">{row.note}</span> : null}{row.end ? <span className="num">{row.end}</span> : null}</span>
    </button>
  );
}

export function RefPicker({ platform, verb, where, query, groups, selected = "", more, as, writes, interactive = true, className = "" }: {
  platform: Platform;
  /** The statement the row inserts: `use` in a block, `root use` at the top level. */
  verb: "use" | "root use";
  /** Where it inserts (the block or the file's top level), for the head line. */
  where: ReactNode;
  query: string; groups: PickGroup[];
  /** The `written` of the selected row. */
  selected?: string;
  /** Matches in modules this one doesn't import: folded into one line that offers the import. */
  more?: { count: number; module: string; from: string };
  /** The "as" field: the default key (the target's last segment) or a typed one; `needed` when the block has that key. */
  as: { value?: string; placeholder: string; needed?: string; focus?: boolean };
  writes: string;
  interactive?: boolean; className?: string;
}) {
  const enter = platform === "windows" ? "Enter" : "↵";
  return (
    <div className={`cg-sg-picker ${className}`} role="dialog" aria-label={`${verb === "use" ? "Use" : "Root use"}: choose what to link`}>
      <div className="cg-pal-input cg-sg-pick-input">
        <Link2 size={15} /><span className="cg-sg-pick-verb mono">{verb}</span>
        <input defaultValue={query} aria-label="Search entries and rules in scope" readOnly={!interactive} placeholder="Search entries and rules by name or key" />
        <Search size={14} />
      </div>
      <p className="cg-sg-pick-where">{where}</p>
      <div className="cg-pal-body cg-sg-pick-body" role="listbox" aria-label="In scope">
        {groups.map((g) => (
          <div key={g.module} role="group" aria-label={g.module}>
            <div className="cg-pal-group">{g.module}<span className="cg-sg-pick-role">{g.role}</span></div>
            {g.rows.map((row) => <PickRowView key={row.written} row={row} query={query} selected={row.written === selected} interactive={interactive} />)}
          </div>
        ))}
        {more ? (
          <button type="button" className="cg-sg-pick-more" tabIndex={interactive ? 0 : -1} title={`Adds import ${more.module.toLowerCase().replace(/\s+/g, "-")} to ${more.from}'s header, then lists them`}>
            <ChevronRight size={13} /><span>{more.count} more in <strong>{more.module}</strong>, which {more.from} doesn’t import</span><span className="cg-linkbtn">Import {more.module}…</span>
          </button>
        ) : null}
      </div>
      <div className={`cg-sg-pick-as${as.needed ? " needed" : ""}`}>
        <label>
          <span className="mono">as</span>
          <span className={`cg-tl-field mono cg-sg-asfield${as.focus ? " focus" : ""}${as.needed && !as.value ? " bad" : ""}`}>
            <input className="mono" defaultValue={as.value} placeholder={as.placeholder} aria-label="Key of the link (as)" readOnly={!interactive} />
            {as.focus ? <span className="cg-caret" aria-hidden /> : null}
          </span>
        </label>
        <span className="cg-sg-pick-ashelp">{as.needed ? <><CircleAlert size={12} />{as.needed}</> : <>optional; by default the key is <span className="mono">{as.placeholder}</span></>}</span>
      </div>
      <div className="cg-pal-foot cg-sg-pick-foot">
        <span className="cg-sg-pick-writes">Writes <span className="mono">{writes}</span></span>
        <span className="cg-sg-pick-keys"><kbd>{enter}</kbd><span>insert</span><kbd>Tab</kbd><span>as</span><kbd>Esc</kbd><span>back</span></span>
      </div>
    </div>
  );
}
