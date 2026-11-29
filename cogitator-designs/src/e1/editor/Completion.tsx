import { Code2, Focus, Plus, SearchX, X } from "lucide-react";
import type { ReactNode } from "react";
import { WinCaption } from "../../frames";
import { KindIcon } from "../../glyphs";
import type { Kind } from "../../sample";
import { sourceById } from "../../directions/direction-d-content";
import { layout } from "../../language/layout";
import { allDiagnostics, frostWardens, ironWardens, lineOf, place, type ModuleText } from "./data";
import { CodeHead, CodeStatus, CodeView, type CodeMark } from "./code";
import { flagsFrom, LinkedPage } from "./page";
import { Pill } from "./parts";
import { BackForward, Sidebar, SourceList, Win, type Mode } from "./shell";
import { PageTools } from "./toolbar";
import "./feedback.css";
import "./completion.css";

/**
 * SG2b-D Proposal (H5, Q5): reference completion. Typing a key where a reference goes opens a list under the typed key:
 * the keys a reference may name there, nearest first (this module, then the system, then the modules this one imports),
 * qualified (`module:key`) when the key is in another module that has to be named, each with its name from the text
 * pack and its kind icon, the typed letters marked. ↑ ↓ move, ↵ or Tab accept, Esc closes. The selected row's detail
 * line says which module it is in and what it is. The same list completes page fields that take a reference (Q5).
 * Static starting states, no focus on mount.
 */

export type CompletionItem = {
  kind: Kind;
  /** The module part written before the key (another module's key, qualified), drawn muted. */
  prefix?: string;
  key: string;
  /** Indexes in `key` of the typed letters (matched in order, word starts first). */
  marks: number[];
  name: string;
  /** Where the key lives, nearest first: this module, the system, an imported module. */
  where: string;
  /** Shown but not offered (already set on this entry), with the reason. */
  unavailable?: string;
};

const keysFor = (platform: "mac" | "windows") => (platform === "windows" ? { accept: "Enter", tab: "Tab", esc: "Esc" } : { accept: "↵", tab: "Tab", esc: "Esc" });

function Marked({ text, marks }: { text: string; marks: number[] }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < text.length; i += 1) out.push(marks.includes(i) ? <mark key={i}>{text[i]}</mark> : text[i]);
  return <>{out}</>;
}

/**
 * The completion list (a new primitive): a floating list (menu elevation) under the typed key. A head line says what the
 * position takes; rows are kind icon, the key in mono (another module's part muted, the typed letters marked), the name
 * from the text pack and where it lives; the selected row has the selection tint and a detail line under the list; a
 * foot with the keys and how many keys are in scope. With no match it says so and how many keys there are in scope.
 */
export function CompletionList({ head, items, selected = 0, detail, scope, empty, platform = "mac", inCode = true, label, create }: {
  head: ReactNode; items: CompletionItem[]; selected?: number; detail?: ReactNode; scope: ReactNode; empty?: ReactNode;
  platform?: "mac" | "windows"; inCode?: boolean; label: string;
  /**
   * SG2b-D round 2 (SB3b, Proposal): with no match, a create row under the "no key" line, as the fix menu offers
   * (Create <kind> <typed key> in <this module>…). Selected, so ↵ runs it; Tab doesn't (Tab only accepts a key that exists).
   * `detail` then says what ↵ writes.
   */
  create?: ReactNode;
}) {
  const k = keysFor(platform);
  if (create && !items.length) {
    return (
      <div className={`cg-cmp cg-cmp-hascreate${inCode ? " in-code" : ""}`} role="listbox" aria-label={label}>
        <p className="cg-cmp-head">{head}</p>
        <div className="cg-cmp-empty" role="status"><SearchX size={15} /><span>{empty}</span></div>
        <div role="option" aria-selected className="cg-cmp-row cg-cmp-create sel"><Plus size={14} /><span className="cg-cmp-createlabel">{create}</span><kbd>{k.accept}</kbd></div>
        {detail ? <div className="cg-cmp-detail">{detail}</div> : null}
        <p className="cg-cmp-foot">
          <kbd>{k.accept}</kbd><span>create</span><kbd>{k.esc}</kbd><span>close, keep the text</span>
          <span className="cg-cmp-scope">{scope}</span>
        </p>
      </div>
    );
  }
  return (
    <div className={`cg-cmp${inCode ? " in-code" : ""}`} role="listbox" aria-label={label}>
      <p className="cg-cmp-head">{head}</p>
      {items.length ? items.map((item, index) => (
        <div key={`${item.prefix ?? ""}${item.key}`} role="option" aria-selected={index === selected} aria-disabled={item.unavailable ? true : undefined}
          className={`cg-cmp-row${index === selected ? " sel" : ""}${item.unavailable ? " off" : ""}`} title={item.unavailable}>
          <KindIcon kind={item.kind} size={14} />
          <span className="cg-cmp-key">{item.prefix ? <span className="cg-cmp-prefix">{item.prefix}:</span> : null}<Marked text={item.key} marks={item.marks} /></span>
          <span className="cg-cmp-name">{item.name}</span>
          <span className="cg-cmp-where">{item.unavailable ?? item.where}</span>
        </div>
      )) : <div className="cg-cmp-empty" role="status"><SearchX size={15} /><span>{empty}</span></div>}
      {items.length && detail ? <div className="cg-cmp-detail">{detail}</div> : null}
      <p className="cg-cmp-foot">
        {items.length ? <><kbd>↑</kbd><kbd>↓</kbd><span>move</span><kbd>{k.accept}</kbd><kbd>{k.tab}</kbd><span>accept</span></> : null}
        <kbd>{k.esc}</kbd><span>close</span>
        <span className="cg-cmp-scope">{scope}</span>
      </p>
    </div>
  );
}

/* ---------- Text view states (e1-editor-source) ---------- */

export type CompletionState = "complete-open" | "complete-qualified" | "complete-none" | "complete-large" | "complete-windows" | "complete-none-create";
export const completionStates: { id: CompletionState; title: string }[] = [
  { id: "complete-open", title: "SG2b-D: completion while typing a key" },
  { id: "complete-qualified", title: "SG2b-D: another module's key, written qualified" },
  { id: "complete-none", title: "SG2b-D: no key matches" },
  { id: "complete-large", title: "SG2b-D: completion, large text" },
  { id: "complete-windows", title: "SG2b-D: completion, Windows" },
  { id: "complete-none-create", title: "Round 2 (SB3b): no key matches, the list offers to create it" },
];

/** Warden Captain, a new unit-level line being typed after its cost: `use l`. A unit's `use` names an upgrade or a rule. Near the editor's foot, so the list opens above the line. */
const CAPTAIN_COST = lineOf(ironWardens, "cost pts 45");
const captainTyping: ModuleText = { ...ironWardens, lines: [...ironWardens.lines.slice(0, CAPTAIN_COST), "  use l", ...ironWardens.lines.slice(CAPTAIN_COST)] };
/** Ice Guard's weapon group, a new line after `use rime-blade`: a group's `use` names an upgrade. */
const RIME = lineOf(frostWardens, "use rime-blade");
const frostTyping = (typed: string): ModuleText => ({ ...frostWardens, lines: [...frostWardens.lines.slice(0, RIME), `      use ${typed}`, ...frostWardens.lines.slice(RIME)] });

export const openItems: CompletionItem[] = [
  { kind: "upgrade", key: "longbow", marks: [0], name: "Longbow", where: "this module" },
  { kind: "upgrade", key: "halberd", marks: [2], name: "Halberd", where: "this module" },
  { kind: "rule", key: "shield-wall", marks: [4], name: "Shield Wall", where: "system" },
];
export const qualifiedItems: CompletionItem[] = [
  { kind: "upgrade", key: "rime-blade", marks: [5], name: "Rime Blade", where: "this module" },
  { kind: "upgrade", prefix: "iron-wardens", key: "halberd", marks: [3], name: "Halberd", where: "Iron Wardens" },
  { kind: "upgrade", prefix: "iron-wardens", key: "longbow", marks: [4], name: "Longbow", where: "Iron Wardens" },
];

export function CompletionScreen({ mode, state = "complete-open", interactive }: { mode: Mode; state?: string; interactive: boolean }) {
  const s = (completionStates.some((x) => x.id === state) ? state : "complete-open") as CompletionState;
  const platform = s === "complete-windows" ? "windows" : "mac";
  const iron = s === "complete-open" || s === "complete-large";
  const none = s === "complete-none" || s === "complete-none-create";
  const typed = none ? "glaive" : "b";
  const module = iron ? captainTyping : frostTyping(typed);
  const line = iron ? CAPTAIN_COST + 1 : RIME + 1;
  const col = iron ? 6 : 10;
  const caretCol = col + (iron ? 1 : typed.length);
  const k = keysFor(platform);

  const list = iron ? (
    <CompletionList label="Completions for l" platform={platform} head={<>A unit's <span className="mono">use</span> names an upgrade or a rule</>} items={openItems} selected={0} scope="3 of 4 keys in scope"
      detail={<><p><strong>Longbow</strong><span className="d-muted">upgrade in this module · 4 pts</span></p><p className="d-muted">profile longbow: Weapon | 24 | 3 · used by Warden Archers</p></>} />
  ) : s === "complete-none-create" ? (
    <CompletionList label="No completions for glaive; create it" platform={platform} head={<>A group's <span className="mono">use</span> names an upgrade</>} items={[]}
      empty={<><strong>No key named <span className="mono">glaive</span> here.</strong><span className="d-muted">4 upgrades in scope: 1 in this module, 3 in Iron Wardens.</span></>} scope="0 of 4 keys in scope"
      create={<>Create upgrade <span className="mono">glaive</span> in Frost Wardens…</>}
      detail={<><p className="d-muted">{k.accept} adds <span className="mono">upgrade glaive</span> after Frost Wardens' last upgrade (the name “Glaive” in text/en.dkl) and keeps <span className="mono">use glaive</span> here, now resolved; its lines open in a peek to fill in. One undo step ({platform === "windows" ? "Ctrl+Z" : "⌘Z"}) takes both back.</p></>} />
  ) : s === "complete-none" ? (
    <CompletionList label="No completions for glaive" platform={platform} head={<>A group's <span className="mono">use</span> names an upgrade</>} items={[]}
      empty={<><strong>No key named <span className="mono">glaive</span> here.</strong><span className="d-muted">4 upgrades in scope: 1 in this module, 3 in Iron Wardens.</span></>} scope="0 of 4 keys in scope" />
  ) : (
    <CompletionList label="Completions for b" platform={platform} head={<>A group's <span className="mono">use</span> names an upgrade</>} items={qualifiedItems} selected={1} scope="3 of 4 keys in scope"
      detail={<><p><strong>Halberd</strong><span className="d-muted">upgrade in Iron Wardens · 2 pts</span></p><p className="d-muted">This module imports iron-wardens, so {k.accept} writes <span className="mono">iron-wardens:halberd</span></p></>} />
  );

  const placed = allDiagnostics.map((d) => place(d, module.lines)).filter((p): p is NonNullable<typeof p> => Boolean(p && p.module === module.id));
  const marks: CodeMark[] = placed.map((p) => ({ id: p.id, line: p.line, from: p.from, to: p.to, kind: p.kind }));
  const counts = { error: marks.filter((m) => m.kind === "error").length, preservation: marks.filter((m) => m.kind === "preservation").length, suggestion: marks.filter((m) => m.kind === "suggestion").length };
  const source = sourceById(module.id);
  const entry = iron ? "iron-wardens:warden-captain" : "frost-wardens:ice-guard";
  const entryName = iron ? "Warden Captain" : "Ice Guard";

  return (
    <Win mode={mode} large={s === "complete-large"} interactive={interactive} platform={platform}>
      <div className="d-grid cg-fb-grid" style={{ gridTemplateColumns: `${layout.sidebar}px ${layout.sourceList}px minmax(${layout.pageMin}px, 1fr) 0px` }}>
        <Sidebar source={module.id} entry={entry} updates={allDiagnostics.length} platform={platform} foot={<><span className="d-dot cg-dot-warn" />Unsaved · 1 file</>} />
        {source ? <SourceList source={source} entry={entry} platform={platform} /> : <section className="d-src" aria-hidden />}
        <main className="d-main" aria-label="Entry">
          <header className={`d-top${platform === "windows" ? " cg-pin-top-win" : ""}`}>
            <BackForward />
            <span className="d-crumbs">{module.name}<span>/</span>{entryName}</span>
            <span className="d-spacer" />
            <span className="d-muted">Typing…</span>
            <button type="button" className="d-ghost" title="Focus mode: hide the sidebar (⌘.)"><Focus size={14} />Focus<kbd>{platform === "windows" ? "Ctrl+." : "⌘."}</kbd></button>
            <button type="button" className="d-ghost on" aria-pressed title="Hide the text (⌘⌥U)"><Code2 size={14} />Source<kbd>{platform === "windows" ? "Ctrl+Alt+U" : "⌘⌥U"}</kbd></button>
            {platform === "windows" ? <WinCaption /> : null}
          </header>
          <div className="cg-split text-only">
            <div className="cg-split-text" aria-label="Source text">
              <CodeHead path={module.path} where={`${module.lines.length} lines · typing in ${entryName}`}>
                <button type="button" className="d-icon sm" aria-label="Close the text" title="Close the text: page only (⌘⌥U)"><X size={14} /></button>
              </CodeHead>
              <CodeView lines={module.lines} marks={marks} caret={{ line, col: caretCol }} pop={{ line, col, node: list, above: s === "complete-open" }} label={`${module.path}, DKLPO text`} scrollTo={line} />
              <CodeStatus caret={{ line, col: caretCol }} fmt="clean" counts={counts} />
            </div>
          </div>
        </main>
        <aside className="d-panel" aria-hidden />
      </div>
    </Win>
  );
}

/* ---------- A page field that takes a reference (Q5, e1-editor-entry-page) ---------- */

const SQUAD = "iron-wardens:warden-squad";

/** Warden Squad's Categories field in place: `l` typed after its two categories, the list under the field. */
export function CompletionFieldScreen({ mode, interactive }: { mode: Mode; interactive: boolean }) {
  const placed = allDiagnostics.map((d) => place(d, ironWardens.lines)).filter((p): p is NonNullable<typeof p> => Boolean(p && p.module === "iron-wardens"));
  const pageIssues = allDiagnostics.filter((d) => d.where === SQUAD || d.where.startsWith(`${SQUAD}/`));
  const items: CompletionItem[] = [
    { kind: "category", key: "leader", marks: [0], name: "Leader", where: "system" },
    { kind: "category", key: "line", marks: [0], name: "Line", where: "system", unavailable: "set already" },
  ];
  const field = (
    <span className="cg-cmp-field">
      <span className="d-tag t1">infantry</span><span className="d-tag t2">line</span>
      <span className="cg-cmp-typed">l<span className="cg-caret" aria-hidden /></span>
      <span className="cg-cmp-anchor">
        <CompletionList inCode={false} label="Completions for the category l" head="A category of the system or this module" items={items} selected={0} scope="1 of 3 categories · 2 set already"
          detail={<><p><strong>Leader</strong><span className="d-muted">category in Demo Skirmish (the system)</span></p><p className="d-muted">{"↵ adds cat leader to Warden Squad · used by Warden Captain"}</p></>} />
      </span>
      <span className="d-muted cg-cmp-fieldhint">Esc closes the list</span>
    </span>
  );
  const list = sourceById("iron-wardens")!;
  return (
    <Win mode={mode} interactive={interactive}>
      <div className="d-grid cg-fb-grid" style={{ gridTemplateColumns: `${layout.sidebar}px ${layout.sourceList}px minmax(${layout.pageMin}px, 1fr) 0px` }}>
        <Sidebar source="iron-wardens" entry={SQUAD} updates={allDiagnostics.length} />
        <SourceList source={list} entry={SQUAD} />
        <main className="d-main" aria-label="Entry">
          <header className="d-top">
            <BackForward />
            <span className="d-crumbs">Iron Wardens<span>/</span>Warden Squad</span>
            <span className="d-spacer" />
            <PageTools interactive={false} />
          </header>
          <div className="d-scroll helper-collapsed">
            <div className="d-doc"><LinkedPage id={SQUAD} module={ironWardens} flags={flagsFrom(placed)} propEdit={{ Categories: field }} /></div>
          </div>
          {/* While the list is open the floating helper is its pill (as with the check run's popover). */}
          <Pill issues={pageIssues} />
        </main>
        <aside className="d-panel" aria-hidden />
      </div>
    </Win>
  );
}
